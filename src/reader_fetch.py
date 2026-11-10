"""深讀功能 M1：把一篇內容（arXiv 論文、X 貼文／長文）抓下來，轉成統一的「區塊」格式。

後續的翻譯 agent 跟閱讀頁都只認這個格式，不需要知道內容原本來自哪裡。

文件格式（dict，存成 JSON）：
    schema       格式版本（目前 1）
    source       "arxiv" | "x"
    source_id    arXiv ID 或推文 ID
    url          原文連結（閱讀頁的「原文」按鈕跟出處區塊都用這個）
    title, authors, published_at, fetched_at
    extraction   用哪種方式抽出來的：arxiv-html / arxiv-pdf / x-article / x-post
    full_text    是否拿到全文（失敗退回只有摘要時為 False）
    warnings     抽取過程中值得讓讀者知道的事（例如 PDF 模式公式會遺失）
    blocks       區塊清單，每個區塊：
        id         "b0"、"b1"…，翻譯結果靠它對回原文
        type       heading / paragraph / quote / list / code / prompt / math / image / table / embed / divider
        translate  這個區塊要不要翻譯（程式碼、提示詞、公式一律 False）
        text       區塊文字（list 用 items；image/table 的 text 是圖說）
        其他依類型：level（heading）、items/ordered（list）、lang（code）、src（image）、
                    url（embed）、links（文字裡的超連結）、marks（粗斜體，Draft.js 原始 offset）

用法（在 src/ 底下）：
    python reader_fetch.py <arXiv ID 或網址> [<X 網址> ...]
    python reader_fetch.py --testset          # 跑 reader_testset.txt 裡的測試文章
"""

import io  # noqa: F401  （下面這批 import 與名稱是拆檔前 reader_fetch 的公開介面，維持相容）
import json
import re  # noqa: F401
import sys
import time  # noqa: F401
from datetime import datetime, timezone  # noqa: F401
from pathlib import Path
from urllib.parse import urljoin  # noqa: F401

import feedparser  # noqa: F401
import requests  # noqa: F401
from bs4 import BeautifulSoup, NavigableString, Tag  # noqa: F401
from pdfminer.high_level import extract_text as pdf_extract_text  # noqa: F401
from pdfminer.layout import LAParams  # noqa: F401

from reader_arxiv import (  # noqa: F401
    ARXIV_ID_RE,
    HEADING_RE,
    MAX_PARAGRAPH,
    _arxiv_from_html,
    _arxiv_from_pdf,
    _inline_text,
    _pdf_heading,
    _split_long,
    _walk_arxiv,
    arxiv_metadata,
    fetch_arxiv,
    parse_arxiv_id,
)
from reader_common import (  # noqa: F401
    ARXIV_MIN_INTERVAL,
    HEADERS,
    Blocks,
    _arxiv_get,
    _clean,
    _last_arxiv_request,
    _now,
)
from reader_x import (  # noqa: F401
    CODE_FIRST_LINE_RE,
    CODE_LINE_RE,
    X_STATUS_RE,
    _classify_fence,
    _fxtwitter,
    _parse_fence,
    _x_article_blocks,
    _x_post_blocks,
    fetch_x,
    parse_x_status,
)

OUT_DIR = Path(__file__).resolve().parent.parent / "data" / "reader"
TESTSET_PATH = Path(__file__).resolve().parent / "reader_testset.txt"


# ---------------------------------------------------------------- 入口

def fetch(ref: str) -> dict:
    if X_STATUS_RE.search(ref):
        return fetch_x(ref)
    if "arxiv.org" in ref or ARXIV_ID_RE.fullmatch(ref.strip()):
        return fetch_arxiv(ref)
    raise ValueError(f"不支援的來源：{ref}")


def save(doc: dict) -> Path:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / f"{doc['source']}_{doc['source_id'].replace('/', '_')}.json"
    path.write_text(json.dumps(doc, ensure_ascii=False, indent=1), encoding="utf-8")
    return path


def summarize(doc: dict) -> str:
    counts: dict[str, int] = {}
    for b in doc["blocks"]:
        counts[b["type"]] = counts.get(b["type"], 0) + 1
    chars = sum(len(b.get("text", "")) + sum(len(i) for i in b.get("items", [])) for b in doc["blocks"] if b["translate"])
    kinds = " ".join(f"{k}={v}" for k, v in sorted(counts.items(), key=lambda kv: -kv[1]))
    return f"{doc['extraction']:<14} {len(doc['blocks']):>4} 區塊  待翻 {chars:>6} 字元  {kinds}"


def main(argv: list[str]) -> int:
    refs = argv
    if argv[:1] == ["--testset"]:
        refs = [ln.split("#")[0].strip() for ln in TESTSET_PATH.read_text(encoding="utf-8").splitlines()]
        refs = [r for r in refs if r]
    if not refs:
        print(__doc__)
        return 1
    failed = 0
    for ref in refs:
        try:
            doc = fetch(ref)
            save(doc)
            print(f"[OK]   {ref:<58} {summarize(doc)}")
            for w in doc["warnings"]:
                print(f"       ! {w}")
        except Exception as e:  # 測試集要跑完全部，單篇失敗只記錄
            failed += 1
            print(f"[FAIL] {ref:<58} {type(e).__name__}: {e}")
    print(f"\n{len(refs) - failed}/{len(refs)} 成功，輸出在 {OUT_DIR}")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
