"""深讀抓取：X（Twitter）貼文與長文，透過 fxtwitter。"""

import re

import requests

from reader_common import HEADERS, Blocks, _clean, _now

X_STATUS_RE = re.compile(r"(?:x|twitter)\.com/(?:(\w+)|i)/status(?:es)?/(\d+)")

# 「提示詞」與「程式碼」都保留原文不翻，但閱讀頁的呈現不同（提示詞附複製鈕）。
# X 長文裡的 code fence 語言標籤不可靠（純英文提示詞也常被標成 python），所以改看內容。
CODE_LINE_RE = re.compile(
    r"[;{}]\s*$|=>|==|\w\(.*\)|^\s*(import|from|const|let|var|def|class|function|export|return|async|await|try|except)\b"
    r"|^\s*(npm|npx|pip|brew|apt|ffmpeg|mkdir|cd|node|python3?|git|curl|source|export)\b|^\s*//|^\s*<\w+"
    r"|^\s*[\w.]+\s*=\s*\S|^\s*\w+=|^\s*[)\]}]+,?\s*$|\($"
)
# 第一行就是 import／賦值／函式呼叫，幾乎一定是程式碼（裡面就算夾著很長的提示詞字串也一樣）。
CODE_FIRST_LINE_RE = re.compile(r"^\s*(import |from \S+ import |def |class |const |let |async |[\w.]+\s*=\s*[\w.]+\()")


def _classify_fence(body: str) -> str:
    lines = [ln for ln in body.splitlines() if ln.strip()]
    if not lines:
        return "code"
    if CODE_FIRST_LINE_RE.match(lines[0]):
        return "code"
    code_like = sum(1 for ln in lines if CODE_LINE_RE.search(ln))
    return "code" if code_like / len(lines) >= 0.3 else "prompt"


def _parse_fence(markdown: str) -> tuple[str, str]:
    m = re.match(r"^```([\w+-]*)\n(.*?)\n?```\s*$", markdown.strip(), re.S)
    return (m.group(1), m.group(2)) if m else ("", markdown.strip())


def parse_x_status(ref: str) -> str:
    m = X_STATUS_RE.search(ref)
    if m:
        return m.group(2)
    if re.fullmatch(r"\d{10,25}", ref):
        return ref
    raise ValueError(f"看不出推文 ID：{ref}")


def _fxtwitter(status_id: str) -> dict:
    # fxtwitter 是非官方服務，隨時可能失效；只用來抓使用者主動分享的單篇連結。
    resp = requests.get(f"https://api.fxtwitter.com/status/{status_id}", headers=HEADERS, timeout=30)
    resp.raise_for_status()
    data = resp.json()
    if data.get("code") != 200 or "tweet" not in data:
        raise ValueError(f"fxtwitter 回應異常：{data.get('message')}")
    return data["tweet"]


def _x_article_blocks(article: dict) -> list[dict]:
    content = article["content"]
    entities = {str(e["key"]): e["value"] for e in content.get("entityMap", [])}
    media = {
        str(m.get("media_id")): (m.get("media_info") or {}).get("original_img_url")
        for m in article.get("media_entities") or []
    }
    out = Blocks()
    cover = (article.get("cover_media") or {}).get("media_info", {}).get("original_img_url")
    if cover:
        out.add("image", src=cover)

    list_buf: list[str] = []
    list_ordered = False

    def flush_list():
        if list_buf:
            out.add("list", items=list(list_buf), ordered=list_ordered)
            list_buf.clear()

    for b in content["blocks"]:
        btype, text = b["type"], b.get("text", "")
        if btype in {"unordered-list-item", "ordered-list-item"}:
            ordered = btype == "ordered-list-item"
            if list_buf and ordered != list_ordered:
                flush_list()
            list_ordered = ordered
            if text.strip():
                list_buf.append(text.strip())
            continue
        flush_list()

        links = []
        for r in b.get("entityRanges", []):
            ent = entities.get(str(r["key"]), {})
            if ent.get("type") == "LINK":
                links.append({"text": text[r["offset"]: r["offset"] + r["length"]], "url": ent["data"].get("url")})
        marks = [{"offset": s["offset"], "length": s["length"], "style": s["style"]} for s in b.get("inlineStyleRanges", [])]

        if btype == "atomic":
            for r in b.get("entityRanges", []):
                ent = entities.get(str(r["key"]), {})
                etype, data = ent.get("type"), ent.get("data", {})
                if etype == "MARKDOWN":
                    # X 長文編輯器的語言標籤不可靠（JS、shell 也常被標成 python），所以不保留。
                    _, body = _parse_fence(data.get("markdown", ""))
                    out.add(_classify_fence(body), body)
                elif etype == "MEDIA":
                    for mi in data.get("mediaItems", []):
                        out.add("image", src=media.get(str(mi.get("mediaId"))))
                elif etype == "TWEET":
                    out.add("embed", url=f"https://x.com/i/status/{data.get('tweetId')}")
                elif etype == "DIVIDER":
                    out.add("divider")
        elif btype in {"header-one", "header-two", "header-three"}:
            out.add("heading", text.strip(), level={"header-one": 1, "header-two": 2}.get(btype, 3))
        elif btype == "blockquote":
            out.add("quote", text.strip(), links=links, marks=marks)
        else:
            # 一個 Draft.js 區塊裡可能用空行分成好幾段，拆開來翻譯比較準。
            parts = [p.strip() for p in re.split(r"\n\s*\n", text) if p.strip()]
            for part in parts:
                own_links = [lk for lk in links if lk["text"] and lk["text"] in part]
                out.add("paragraph", part, links=own_links, marks=marks if len(parts) == 1 else None)
    flush_list()
    return out.items


def _x_post_blocks(tweet: dict) -> list[dict]:
    out = Blocks()
    for part in re.split(r"\n\s*\n", tweet.get("text") or ""):
        part = re.sub(r"\s*https://t\.co/\w+$", "", part.strip())
        out.add("paragraph", part)
    for photo in (tweet.get("media") or {}).get("photos", []):
        out.add("image", src=photo.get("url"))
    quote = tweet.get("quote")
    if quote:
        out.add("embed", url=quote.get("url"))
    return out.items


def fetch_x(ref: str) -> dict:
    status_id = parse_x_status(ref)
    tweet = _fxtwitter(status_id)
    # 分享的貼文常常只是「引用一篇 X 長文」的引子，真正要讀的是被引用的那篇長文。
    target = tweet
    if not tweet.get("article") and (tweet.get("quote") or {}).get("article"):
        target = tweet["quote"]
    author = target.get("author") or {}
    doc = {
        "schema": 1,
        "source": "x",
        "source_id": str(target.get("id")),
        "url": target.get("url"),
        "shared_url": tweet.get("url") if target is not tweet else None,
        "authors": [f"{author.get('name')} (@{author.get('screen_name')})"],
        "published_at": target.get("created_at"),
        "fetched_at": _now(),
        "full_text": True,
        "warnings": [],
    }
    article = target.get("article")
    if article:
        return {**doc, "title": _clean(article.get("title") or ""), "extraction": "x-article",
                "blocks": _x_article_blocks(article)}
    first_line = _clean((target.get("text") or "").split("\n")[0])
    return {**doc, "title": first_line[:80] or f"@{author.get('screen_name')} 的貼文", "extraction": "x-post",
            "warnings": ["一般貼文：fxtwitter 不提供整串討論串，只有這一則。"],
            "blocks": _x_post_blocks(target)}
