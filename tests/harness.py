"""重構安全網：重構前後行為必須一致。純離線，不連資料庫、不呼叫 Ollama／arXiv／fxtwitter。

用法（必須在 src/ 底下執行，用專案 venv 的 python）：
    python ../tests/harness.py --update   # 在「重構前」的程式碼產生 golden（只做一次）
    python ../tests/harness.py            # 比對目前程式碼與 golden，不一致就非 0 結束
"""

import ast
import contextlib
import hashlib
import inspect
import io
import json
import os
import subprocess
import sys
from pathlib import Path

SRC = Path.cwd()
ROOT = SRC.parent
GOLDEN = ROOT / "tests" / "golden.json"

assert "DATABASE_URL" not in os.environ, "DATABASE_URL 不可設定"
assert not (ROOT / ".env").exists(), "worktree 根目錄不可有 .env"
assert SRC.name == "src", "請在 src/ 底下執行"
sys.path.insert(0, str(SRC))

MODULES = ["db", "reader_fetch", "reader_translate", "api"]


def own_names(modname: str) -> list[str]:
    """用原始碼的 AST 找出模組頂層「自己定義」的名稱（def／class／賦值），不含 import 進來的。
    只在 --update（重構前、還是單一檔案時）使用。"""
    tree = ast.parse((SRC / f"{modname}.py").read_text(encoding="utf-8"))
    names = set()
    for node in tree.body:
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef, ast.ClassDef)):
            names.add(node.name)
        elif isinstance(node, ast.Assign):
            for t in node.targets:
                names.update(n.id for n in ast.walk(t) if isinstance(n, ast.Name))
        elif isinstance(node, ast.AnnAssign) and isinstance(node.target, ast.Name):
            names.add(node.target.id)
    return sorted(names)


def _flatten(routes):
    """FastAPI 新版的 include_router 是惰性的（app.routes 裡是 _IncludedRouter），
    這裡遞迴展開成實際生效的路由，順序與比對用的順序一致。"""
    for r in routes:
        if hasattr(r, "effective_candidates"):
            yield from _flatten(r.effective_candidates())
        else:
            yield r


def route_table(api) -> list[list]:
    out = []
    for r in _flatten(api.app.routes):
        out.append([sorted(getattr(r, "methods", None) or []), r.path, getattr(r, "name", None)])
    return out


RESOLVE_PROBES = [
    ("GET", "/reading/worker"), ("GET", "/reading/5"), ("PATCH", "/reading/5"), ("POST", "/reading/5/retry"),
    ("DELETE", "/reading/5"), ("POST", "/reading"), ("GET", "/reading"), ("GET", "/items"), ("GET", "/items/arxiv/a/b/c"),
    ("GET", "/tags"), ("GET", "/trending"), ("GET", "/recommendations"), ("GET", "/search"), ("POST", "/interactions"),
    ("POST", "/admin/run-step/embed"), ("GET", "/admin/run-step/embed"), ("GET", "/openapi.json"), ("GET", "/docs"),
    ("PUT", "/reading/worker"), ("GET", "/nothing")]


def resolve(table: list[list]) -> list:
    """依「路由表的順序」模擬比對：第一個路徑與方法都符合的路由名稱；沒有完全符合就找路徑符合的（405）。"""
    from starlette.routing import compile_path
    compiled = [(set(m), compile_path(p)[0], n) for m, p, n in table]
    out = []
    for method, path in RESOLVE_PROBES:
        full = next((n for m, rx, n in compiled if rx.match(path) and method in m), None)
        partial = next((n for m, rx, n in compiled if rx.match(path)), None)
        out.append([method, path, full, partial if full is None else None])
    return out


# ---------------------------------------------------------------- 離線 golden（純函式）

ARXIV_HTML = """
<html><body><article class="ltx_document">
<h1 class="ltx_title ltx_title_document">Doc Title</h1>
<div class="ltx_authors">A. Author</div>
<section>
<h2 class="ltx_title ltx_title_section">1 Introduction</h2>
<div class="ltx_para"><p class="ltx_p">We study <math alttext="x^2">x2</math> growth.<span class="ltx_note">footnote</span> Next sentence.</p></div>
<h3 class="ltx_title ltx_title_subsection">1.1 Details</h3>
<div class="ltx_equation"><span class="ltx_tag_equation">(1)</span><math alttext="E=mc^2">E</math></div>
<figure class="ltx_figure"><img src="fig/a.png"><img src="fig/b.png"><figcaption>Figure 1: A figure</figcaption></figure>
<figure class="ltx_table"><figcaption>Table 1: T</figcaption><table><tr><th>h1</th><th>h2</th></tr><tr><td>1</td><td>2</td></tr></table></figure>
<ul class="ltx_itemize"><li>first</li><li>second <math alttext="y">y</math></li></ul>
<ol class="ltx_enumerate"><li>one</li><li>two</li></ol>
<div class="ltx_listing">print(1)
print(2)</div>
</section>
<section class="ltx_bibliography"><ul><li class="ltx_bibitem">r1</li><li class="ltx_bibitem">r2</li></ul></section>
</article></body></html>
"""

X_ARTICLE = {
    "title": "T",
    "cover_media": {"media_info": {"original_img_url": "https://img/cover.png"}},
    "media_entities": [{"media_id": 7, "media_info": {"original_img_url": "https://img/7.png"}}],
    "content": {
        "entityMap": [
            {"key": 0, "value": {"type": "LINK", "data": {"url": "https://example.com/x"}}},
            {"key": 1, "value": {"type": "MARKDOWN", "data": {"markdown": "```python\nimport os\nprint(os.name)\n```"}}},
            {"key": 2, "value": {"type": "MARKDOWN", "data": {"markdown": "```\nYou are a helpful assistant. Please write a story about a cat.\n```"}}},
            {"key": 3, "value": {"type": "MEDIA", "data": {"mediaItems": [{"mediaId": 7}]}}},
            {"key": 4, "value": {"type": "TWEET", "data": {"tweetId": "123"}}},
            {"key": 5, "value": {"type": "DIVIDER", "data": {}}},
        ],
        "blocks": [
            {"type": "header-one", "text": "Heading One"},
            {"type": "unstyled", "text": "Para with link here.\n\nSecond part.", "entityRanges": [{"key": 0, "offset": 10, "length": 4}],
             "inlineStyleRanges": [{"offset": 0, "length": 4, "style": "BOLD"}]},
            {"type": "unordered-list-item", "text": "a"},
            {"type": "unordered-list-item", "text": "b"},
            {"type": "ordered-list-item", "text": "c"},
            {"type": "blockquote", "text": "quoted", "entityRanges": [], "inlineStyleRanges": []},
            {"type": "atomic", "text": " ", "entityRanges": [{"key": 1, "offset": 0, "length": 1}]},
            {"type": "atomic", "text": " ", "entityRanges": [{"key": 2, "offset": 0, "length": 1}]},
            {"type": "atomic", "text": " ", "entityRanges": [{"key": 3, "offset": 0, "length": 1}]},
            {"type": "atomic", "text": " ", "entityRanges": [{"key": 4, "offset": 0, "length": 1}]},
            {"type": "atomic", "text": " ", "entityRanges": [{"key": 5, "offset": 0, "length": 1}]},
            {"type": "header-three", "text": "H3"},
        ],
    },
}

LONG_TEXT = " ".join(f"Sentence number {i} is here and it keeps going on." for i in range(80))


def _raises(fn, *a):
    try:
        fn(*a)
    except Exception as e:
        return [type(e).__name__, str(e)]
    return None


def reader_fetch_goldens(rf) -> dict:
    from bs4 import BeautifulSoup
    g = {}
    g["pdf_heading"] = {s: rf._pdf_heading(s) for s in [
        "1 Introduction", "3.2 Filtered Q-Gradients as a Trust Region", "10 Wall-clock (hours)",
        "1.2.3 Deep", "Introduction", "99 Abc", "2. Related Work", "4 x" * 30]}
    fences = ["import os\nprint(1)", "You are a helpful assistant.\nWrite a poem.", "const a = 1;\nlet b = 2;", "",
              "npm install x\ncd foo", "Please summarize the text below in a friendly tone."]
    g["classify_fence"] = [rf._classify_fence(f) for f in fences]
    g["parse_fence"] = [rf._parse_fence(m) for m in ["```python\nprint(1)\n```", "```\nplain\n```", "no fence", "```js\nx\n\n```  "]]
    g["parse_x_status"] = [rf.parse_x_status(s) for s in [
        "https://x.com/foo/status/1234567890123", "https://twitter.com/i/status/99", "1234567890123456"]]
    g["parse_x_status_err"] = _raises(rf.parse_x_status, "nope")
    g["parse_arxiv_id"] = [rf.parse_arxiv_id(s) for s in ["https://arxiv.org/abs/2401.12345v2", "2401.1234", "arXiv:1706.03762"]]
    g["parse_arxiv_id_err"] = _raises(rf.parse_arxiv_id, "hello")
    g["split_long"] = [rf._split_long("short"), rf._split_long(LONG_TEXT)]
    blocks, warns = rf._arxiv_from_html("2401.00001", ARXIV_HTML, "https://arxiv.org/html/2401.00001v1/")
    g["arxiv_from_html"] = [blocks, warns]
    out = rf.Blocks()
    rf._walk_arxiv(BeautifulSoup(ARXIV_HTML, "html.parser").article, out, "https://b/")
    g["walk_arxiv"] = out.items
    g["x_article_blocks"] = rf._x_article_blocks(X_ARTICLE)
    g["x_post_blocks"] = rf._x_post_blocks({"text": "hello https://t.co/abc\n\nsecond", "media": {"photos": [{"url": "u1"}]}, "quote": {"url": "q"}})
    g["clean"] = rf._clean("  a \n b\t c ")
    b = rf.Blocks()
    b.add("heading", "  ")
    b.add("paragraph", "p", links=[], extra=None)
    b.add("image")
    b.add("list", items=["a"], ordered=False)
    g["blocks"] = b.items
    g["summarize"] = rf.summarize({"extraction": "x-post", "blocks": [
        {"type": "paragraph", "translate": True, "text": "abc"}, {"type": "list", "translate": True, "items": ["x", "yz"]},
        {"type": "code", "translate": False, "text": "zzz"}]})
    g["consts"] = [rf.ARXIV_MIN_INTERVAL, rf.ARXIV_ID_RE.pattern, rf.X_STATUS_RE.pattern, rf.HEADERS,
                   str(rf.OUT_DIR.resolve().relative_to(ROOT.resolve())), str(rf.TESTSET_PATH.resolve().relative_to(ROOT.resolve()))]
    g["doc"] = rf.__doc__
    g["fetch_unsupported"] = _raises(rf.fetch, "https://example.com")
    g["fetch_routes"] = _fetch_routes(rf)
    g["arxiv_get_throttle"] = _arxiv_throttle(rf)
    return g


def _fetch_routes(rf):
    """把 fetch_x / fetch_arxiv 換成假的，確認 fetch() 分派一樣（每個可能被引用的位置都換掉）。"""
    calls = []
    mods = [m for n, m in list(sys.modules.items()) if n in ("reader_fetch", "reader_arxiv", "reader_x")]
    saved = []
    for m in mods:
        for n in ("fetch_x", "fetch_arxiv"):
            if hasattr(m, n):
                saved.append((m, n, getattr(m, n)))
                setattr(m, n, (lambda tag: (lambda ref: calls.append((tag, ref)) or {"tag": tag}))(n))
    try:
        r = [rf.fetch("https://x.com/a/status/12345678901"), rf.fetch("2401.00001"), rf.fetch("https://arxiv.org/abs/2401.00001")]
    finally:
        for m, n, v in saved:
            setattr(m, n, v)
    return [r, calls]


def _arxiv_throttle(rf):
    """_arxiv_get：模擬 requests.get 與 time，驗證節流邏輯（不連網路）。"""
    log = []
    clock = [1000.0]

    class FakeResp:
        status_code = 200

    class FakeRequests:
        @staticmethod
        def get(url, headers=None, timeout=None):
            log.append(("get", url, headers, timeout))
            return FakeResp()

    class FakeTime:
        @staticmethod
        def time():
            return clock[0]

        @staticmethod
        def sleep(s):
            log.append(("sleep", round(s, 3)))
            clock[0] += s

    target = sys.modules.get("reader_common") or rf
    saved = (target.requests, target.time)
    saved_last = target._last_arxiv_request
    target.requests, target.time = FakeRequests, FakeTime
    try:
        target._last_arxiv_request = 0.0
        target._arxiv_get("u1")
        clock[0] += 1.0
        target._arxiv_get("u2")
        r = [log, target._last_arxiv_request]
    finally:
        target.requests, target.time = saved
        target._last_arxiv_request = saved_last
    return r


def reader_translate_goldens(rt) -> dict:
    g = {}
    srcs = ["Cost is $4 per million and 1,200 users at 95%.", "We use `seek(t)` and $x^2$ at https://a.b/c?d=1 for 22 runs.",
            "call track() in lib/motion.js now", ""]
    rt.MATH_RE = rt.LATEX_RE
    g["protected_latex"] = [rt._protected(s) for s in srcs]
    rt.MATH_RE = rt.NO_MATCH_RE
    g["protected_nomatch"] = [rt._protected(s) for s in srcs]
    rt.MATH_RE = rt.LATEX_RE
    g["unwrap"] = [rt.unwrap_spurious("use $x$ and `f` ok 30", "用 `30` 與 $9$ 和 $x$ 與 `f`"), rt.unwrap_spurious("a", "`b` $c$")]
    g["to_taiwan"] = [rt.to_taiwan(s) for s in ["这个软件的文档和文件，默认运行", "渐变居中扩展信息通过反馈流水线优化", "質量 菜單", ""]]
    g["cn_to_int"] = {s: rt._cn_to_int(s) for s in ["二十二", "十二", "二零二六", "兩百", "三千五百", "九", "十", "二十x"]}
    pairs = [
        ("We use $x^2$ in the model for fast training today.", "我們在模型中使用 $x^2$ 進行快速訓練。"),
        ("We use $x^2$ in the model for fast training today.", "我們在模型中使用 x 進行快速訓練。"),
        ("Hello there general Kenobi, nice to see you.", "Hello there general Kenobi, nice to see you."),
        ("Cost is $4 per million.", "費用是每百萬 4 元"),
        ("22 runs", "第二十二次執行"),
        ("Some words here that are enough text.", ""),
        ("Some words here that are enough text.", "以下是翻譯：一些文字 with the 日本語かな"),
        ("x " * 40, "短"),
        ("short text ok yes", "這是一段非常非常非常非常非常非常非常非常非常非常非常非常非常非常非常長的譯文喔喔喔喔喔喔喔喔喔喔喔喔喔喔喔喔喔喔喔"),
        ("Visit https://a.b/c and run foo(1) with 3,000 items.", "造訪 https://a.b/c 並執行 foo(1) 處理 3000 個項目。"),
    ]
    g["check_latex"] = [rt.check(s, o) for s, o in pairs]
    rt.MATH_RE = rt.NO_MATCH_RE
    g["check_nomatch"] = [rt.check(s, o) for s, o in pairs]
    rt.MATH_RE = rt.LATEX_RE
    gl = [{"en": "agent", "zh": "代理", "keep_english": False}, {"en": "token", "zh": "token", "keep_english": True}]
    g["prompt"] = [rt._prompt("An agent uses tokens.", gl, "prev text", False), rt._prompt("[1] a\n[2] b", gl, "", True),
                   rt._prompt("nothing", gl, "", False)]
    g["terms_in"] = rt._terms_in("agents and a token", gl)
    valid = {"b1", "b2", "b3"}
    raws = [
        json.dumps({"one_line": "一句話說明", "key_points": [{"text": "重點一", "blocks": ["b1", "[b2]", "zz"]}, {"text": "重點二", "blocks": ["b3"]}]}, ensure_ascii=False),
        "not json",
        json.dumps({"one_line": "english only", "key_points": [{"text": "pt", "blocks": []}]}),
        json.dumps({"one_line": "好", "key_points": [{"text": "點一", "blocks": []}, {"text": "點二", "blocks": []}]}, ensure_ascii=False),
        json.dumps({"one_line": "好", "key_points": "x"}),
    ]
    g["parse_summary"] = [rt._parse_summary(r, valid) for r in raws]
    g["hash"] = [rt._hash({"text": "a"}), rt._hash({"items": ["x", "y"]})]
    g["consts"] = [rt.MAX_ATTEMPTS, rt.DEFAULT_MODEL, rt.OLLAMA_URL, rt.LATEX_RE.pattern, rt.NO_MATCH_RE.pattern, rt.MATH_RE.pattern,
                   rt.SYSTEM_PROMPT, rt.GLOSSARY_PROMPT, rt.SUMMARY_PROMPT, rt.REDUCE_PROMPT, rt.TAIWAN_FIXES, rt.__doc__]
    g["summary_src"] = rt._summary_source_blocks({"blocks": [
        {"id": "b0", "type": "paragraph", "text": "hello"}, {"id": "b1", "type": "heading", "text": "References"},
        {"id": "b2", "type": "list", "items": ["a", "b"]}, {"id": "b3", "type": "code", "text": "x"},
        {"id": "b4", "type": "paragraph", "text": "（共 3 筆參考文獻，未展開）"}]})
    return g


def _reader_modules_with(name):
    return [m for n, m in list(sys.modules.items()) if n.startswith("reader_") and hasattr(m, name)]


def global_state_test() -> dict:
    """translate() 會 `global MATH_RE`：驗證檢查函式看得到 translate 設定的值，
    以及 reader_worker 的寫法（直接指派 reader_translate.MATH_RE）一樣有效。全程用假的 chat。"""
    import reader_translate as rt

    def fake_chat(model, messages, json_mode=False, num_predict=2048):
        if json_mode:
            if "挑出文中反覆出現" in messages[0]["content"]:
                return json.dumps({"terms": [{"en": "model", "zh": "模型", "keep_english": False}]}, ensure_ascii=False)
            return json.dumps({"one_line": "一句話", "key_points": [{"text": "重點一", "blocks": ["b0"]}, {"text": "重點二", "blocks": ["b0"]}]}, ensure_ascii=False)
        user = messages[-1]["content"]
        if "$x^2$" in user:
            return "我們在此使用 $x^2$ 與模型。"
        if "$4" in user:
            return "費用為 $4 與 $20 總共。"
        return "測試"

    saved = [(m, m.chat) for m in _reader_modules_with("chat")]
    for m, _ in saved:
        m.chat = fake_chat
    out = {}
    try:
        def run(doc):
            with contextlib.redirect_stdout(io.StringIO()):
                return rt.translate(doc, "fake-model", name="t")

        arxiv_doc = {"source": "arxiv", "title": "A model", "blocks": [
            {"id": "b0", "type": "paragraph", "translate": True, "text": "We use $x^2$ in the model here."}]}
        x_doc = {"source": "x", "title": "A model", "blocks": [
            {"id": "b0", "type": "paragraph", "translate": True, "text": "It costs $4 and $20 in the model total."}]}
        r = run(arxiv_doc)
        out["arxiv_is_latex"] = rt.MATH_RE is rt.LATEX_RE
        out["arxiv_block"] = {k: v for k, v in r["blocks"]["b0"].items() if k != "seconds"}
        out["arxiv_title_zh"] = r["title_zh"]
        out["arxiv_summary"] = r["summary"]
        out["arxiv_glossary"] = r["glossary"]
        out["arxiv_check_sees"] = rt.check("We use $x^2$ in the model for fast training today.", "我們在模型中使用 x 進行快速訓練。")
        r = run(x_doc)
        out["x_is_nomatch"] = rt.MATH_RE is rt.NO_MATCH_RE
        out["x_block"] = {k: v for k, v in r["blocks"]["b0"].items() if k != "seconds"}
        out["x_check_sees"] = rt.check("Cost is $4 per million.", "費用是每百萬 4 元")
        out["x_protected_sees"] = rt._protected("a $x$ 5")
        # reader_worker 的寫法：直接在 reader_translate 上指派
        rt.MATH_RE = rt.LATEX_RE
        out["worker_assign_latex"] = rt._protected("a $x$ 5")
        out["worker_assign_check"] = rt.check("We use $x^2$ in the model for fast training today.", "我們在模型中使用 x 進行快速訓練。")
        rt.MATH_RE = rt.NO_MATCH_RE
        out["worker_assign_nomatch"] = rt._protected("a $x$ 5")
        out["unwrap_sees"] = rt.unwrap_spurious("a $x$", "b $x$ `c`")
        rt.MATH_RE = rt.LATEX_RE
        with contextlib.redirect_stdout(io.StringIO()):
            tb = rt.translate_block({"type": "paragraph", "text": "We use $x^2$ in the model here."}, [], "", "m")
        out["translate_block"] = dict(tb)
        # MATH_RE 只能有一份：其他 reader_* 模組不可再有自己的 MATH_RE
        out["math_re_other_modules"] = sorted(m.__name__ for m in _reader_modules_with("MATH_RE") if m.__name__ != "reader_translate")
    finally:
        for m, f in saved:
            m.chat = f
        rt.MATH_RE = rt.LATEX_RE
    return out


# ---------------------------------------------------------------- db

def db_checks(dbmod, own_db) -> dict:
    out = {}
    out["no_db_env"] = "DATABASE_URL" not in os.environ
    out["pool_defined_in"] = sorted(n for n, m in list(sys.modules.items()) if (n == "db" or n.startswith("db.")) and "_pool" in vars(m))
    out["pool_is_none"] = getattr(dbmod, "_pool", "missing")
    out["get_pool_raises_without_url"] = _raises(dbmod._get_pool)
    out["schema_sha"] = hashlib.sha1(dbmod.SCHEMA.encode()).hexdigest()
    out["func_sigs"] = {n: str(inspect.signature(getattr(dbmod, n))) for n in own_db
                        if inspect.isfunction(getattr(dbmod, n, None))}
    out["constants"] = {n: repr(getattr(dbmod, n)) for n in ("READING_LIST_COLUMNS", "READING_UPDATABLE", "READING_JSON_FIELDS") if n in own_db}
    for n in ("READING_UPDATABLE", "READING_JSON_FIELDS"):
        out["constants"][n] = sorted(getattr(dbmod, n))
    return out


def admin_probe() -> dict:
    """子行程執行（環境變數 ADMIN_TOKEN 由外面決定）：驗證 /admin/run-step 的行為與回應形狀。"""
    import api
    from fastapi.testclient import TestClient
    steps = list(api.PIPELINE_STEPS)
    out = {"steps": steps}
    api.PIPELINE_STEPS["embed"] = lambda: 7
    api.PIPELINE_STEPS["trend"] = lambda: (_ for _ in ()).throw(RuntimeError("boom"))
    for k in steps:
        if k not in ("embed", "trend"):
            api.PIPELINE_STEPS[k] = lambda: None
    c = TestClient(api.app)
    res = {}
    for label, step, hdr in [("noheader", "arxiv", {}), ("wrong", "arxiv", {"x-admin-token": "wrong"}),
                              ("good", "arxiv", {"x-admin-token": "tok"}), ("remaining", "embed", {"x-admin-token": "tok"}),
                              ("boom", "trend", {"x-admin-token": "tok"}), ("unknown", "nope", {"x-admin-token": "tok"})]:
        r = c.post(f"/admin/run-step/{step}", headers=hdr)
        res[label] = [r.status_code, r.json()]
    out["results"] = res
    out["has_admin_token_attr"] = hasattr(api, "ADMIN_TOKEN")
    out["normalize"] = []
    for raw in ["https://x.com/foo/status/123456789012?s=20", "look https://twitter.com/i/status/99999999999 yo",
                "https://arxiv.org/pdf/2401.12345v2", "2401.12345"]:
        out["normalize"].append(api.normalize_reading_url(raw))
    try:
        api.normalize_reading_url("https://example.com")
    except Exception as e:
        out["normalize"].append([type(e).__name__, getattr(e, "status_code", None), getattr(e, "detail", None)])
    return out


def _probe_subprocess(token):
    env = {k: v for k, v in os.environ.items() if k != "ADMIN_TOKEN"}
    if token:
        env["ADMIN_TOKEN"] = token
    p = subprocess.run([sys.executable, str(Path(__file__).resolve()), "--admin-probe"], cwd=SRC, env=env,
                       capture_output=True, text=True, encoding="utf-8")
    if p.returncode != 0:
        return {"error": p.stderr[-2000:]}
    return json.loads(p.stdout.strip().splitlines()[-1])


def collect() -> dict:
    import importlib
    cur = {}
    mods = {m: importlib.import_module(m) for m in MODULES}
    cur["dir"] = {m: sorted(n for n in dir(mod) if not n.startswith("__")) for m, mod in mods.items()}
    cur["routes"] = route_table(mods["api"])
    cur["pipeline_steps"] = list(mods["api"].PIPELINE_STEPS)
    cur["reader_fetch"] = reader_fetch_goldens(mods["reader_fetch"])
    cur["reader_translate"] = reader_translate_goldens(mods["reader_translate"])
    cur["global_state"] = global_state_test()
    cur["admin_unset"] = _probe_subprocess(None)
    cur["admin_set"] = _probe_subprocess("tok")
    return cur


def norm(o):
    return json.loads(json.dumps(o, ensure_ascii=False))


def main() -> int:
    if "--admin-probe" in sys.argv:
        print(json.dumps(admin_probe(), ensure_ascii=False))
        return 0
    import importlib
    import db as dbmod
    cur = norm(collect())
    if "--update" in sys.argv:
        cur["own"] = {m: own_names(m) for m in MODULES}
        cur["db_checks"] = norm(db_checks(dbmod, cur["own"]["db"]))
        GOLDEN.write_text(json.dumps(cur, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"golden 已寫入 {GOLDEN}")
        return 0
    golden = json.loads(GOLDEN.read_text(encoding="utf-8"))
    fails = []

    def eq(label, actual, expected):
        if actual != expected:
            fails.append(label)
            print(f"[FAIL] {label}")
            print("  expected:", json.dumps(expected, ensure_ascii=False)[:700])
            print("  actual:  ", json.dumps(actual, ensure_ascii=False)[:700])
        else:
            print(f"[ OK ] {label}")

    for m in MODULES:
        mod = importlib.import_module(m)
        eq(f"old own names still present: {m} ({len(golden['own'][m])} names)",
           [n for n in golden["own"][m] if not hasattr(mod, n)], [])
        gone = sorted(set(golden["dir"][m]) - set(dir(mod)))
        print(f"       info: {m} dir() names no longer listed (imports/_pool): {gone}")
    eq("route table (method, path, name; order included)", cur["routes"], golden["routes"])
    eq("route resolution probes (golden table vs current table)", resolve(cur["routes"]), resolve(golden["routes"]))
    eq("PIPELINE_STEPS keys", cur["pipeline_steps"], golden["pipeline_steps"])
    for k in ("reader_fetch", "reader_translate"):
        for name in golden[k]:
            eq(f"{k} golden: {name}", cur[k].get(name), golden[k][name])
    eq("global MATH_RE state", cur["global_state"], golden["global_state"])
    eq("admin run-step (ADMIN_TOKEN unset)", cur["admin_unset"], golden["admin_unset"])
    eq("admin run-step (ADMIN_TOKEN set)", cur["admin_set"], golden["admin_set"])
    dbc = norm(db_checks(dbmod, golden["own"]["db"]))
    for name in ("no_db_env", "pool_is_none", "get_pool_raises_without_url", "schema_sha", "func_sigs", "constants"):
        eq(f"db: {name}", dbc[name], golden["db_checks"][name])
    eq("db: exactly one _pool definition", len(dbc["pool_defined_in"]), 1)
    print("db: _pool defined in", dbc["pool_defined_in"])
    print("\nRESULT:", f"FAIL ({len(fails)})" if fails else "ALL PASS")
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
