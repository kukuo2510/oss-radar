"""深讀抓取：arXiv 論文（HTML 版優先，沒有就退回 PDF，再不行只留摘要）。"""

import io
import re
from urllib.parse import urljoin

import feedparser
from bs4 import BeautifulSoup, NavigableString, Tag
from pdfminer.high_level import extract_text as pdf_extract_text
from pdfminer.layout import LAParams

from reader_common import Blocks, _arxiv_get, _clean, _now

ARXIV_ID_RE = re.compile(r"(\d{4}\.\d{4,5})(v\d+)?")


def parse_arxiv_id(ref: str) -> str:
    m = ARXIV_ID_RE.search(ref)
    if not m:
        raise ValueError(f"看不出 arXiv ID：{ref}")
    return m.group(1) + (m.group(2) or "")


def arxiv_metadata(arxiv_id: str) -> dict:
    """從 arXiv 官方 API 拿標題、作者、日期、摘要（HTML 版跟 PDF 版共用，PDF 本身抽不準這些）。"""
    resp = _arxiv_get(f"https://export.arxiv.org/api/query?id_list={arxiv_id}")
    resp.raise_for_status()
    feed = feedparser.parse(resp.text)
    if not feed.entries:
        raise ValueError(f"arXiv 查無此 ID：{arxiv_id}")
    e = feed.entries[0]
    return {
        "title": _clean(e.title),
        "authors": [a.name for a in e.get("authors", [])],
        "published_at": e.get("published"),
        "abstract": _clean(e.summary),
    }


def _inline_text(el: Tag) -> str:
    """段落內文：公式換成 $LaTeX$（翻譯時原樣保留），拿掉註腳，其餘取純文字。"""
    el = BeautifulSoup(str(el), "html.parser")
    for note in el.select(".ltx_note"):
        note.decompose()
    for math in el.find_all("math"):
        tex = math.get("alttext", "").strip()
        math.replace_with(NavigableString(f" ${tex}$ " if tex else ""))
    return _clean(el.get_text())


def _walk_arxiv(el: Tag, out: Blocks, base: str) -> None:
    for child in el.children:
        if not isinstance(child, Tag):
            continue
        classes = child.get("class", [])
        name = child.name

        if "ltx_bibliography" in classes:
            out.add("heading", "References", level=1)
            out.add("paragraph", f"（共 {len(child.select('li.ltx_bibitem'))} 筆參考文獻，未展開）")
            out.items[-1]["translate"] = False
            continue
        if "ltx_authors" in classes or "ltx_title_document" in classes or "ltx_dates" in classes:
            continue
        if name in {"h2", "h3", "h4", "h5", "h6"} and "ltx_title" in classes:
            level = 1 if "ltx_title_abstract" in classes else {"h2": 1, "h3": 2, "h4": 3}.get(name, 4)
            out.add("heading", _inline_text(child), level=level)
            continue
        if name == "p" and "ltx_p" in classes:
            out.add("paragraph", _inline_text(child))
            continue
        if "ltx_equation" in classes or "ltx_equationgroup" in classes:
            tex = " \\\\ ".join(m.get("alttext", "").strip() for m in child.find_all("math") if m.get("alttext"))
            tag = child.select_one(".ltx_tag_equation")
            out.add("math", tex, label=_clean(tag.get_text()) if tag else None)
            continue
        if name == "figure" and "ltx_table" in classes:
            cap = child.find("figcaption")
            rows = [[_inline_text(td) for td in tr.find_all(["td", "th"])] for tr in child.find_all("tr")]
            out.add("table", _inline_text(cap) if cap else "", rows=[r for r in rows if any(r)])
            continue
        if name == "figure" and "ltx_figure" in classes:
            cap = child.find("figcaption", recursive=False) or child.find("figcaption")
            srcs = [urljoin(base, img["src"]) for img in child.find_all("img") if img.get("src")]
            out.add("image", _inline_text(cap) if cap else "", src=srcs[0] if srcs else None, extra_src=srcs[1:])
            continue
        if name in {"ul", "ol"} and ("ltx_itemize" in classes or "ltx_enumerate" in classes):
            out.add("list", items=[_inline_text(li) for li in child.find_all("li", recursive=False)], ordered=name == "ol")
            continue
        if "ltx_listing" in classes:
            out.add("code", child.get_text("\n").strip())
            continue
        _walk_arxiv(child, out, base)


def _arxiv_from_html(arxiv_id: str, html: str, base: str) -> tuple[list[dict], list[str]]:
    soup = BeautifulSoup(html, "html.parser")
    article = soup.select_one("article.ltx_document") or soup.select_one("article")
    if article is None:
        raise ValueError("HTML 版沒有找到正文")
    out = Blocks()
    _walk_arxiv(article, out, base)
    return out.items, []


HEADING_RE = re.compile(r"^(\d{1,2}(?:\.\d{1,2}){0,2})\.?\s+([A-Z][A-Za-z][^.]{1,80})$")
MAX_PARAGRAPH = 1500  # PDF 偶爾會把好幾段黏在一起，太長就在句號處切開，免得一段翻譯塞太多


def _split_long(text: str) -> list[str]:
    if len(text) <= MAX_PARAGRAPH:
        return [text]
    parts, cur = [], ""
    for sentence in re.split(r"(?<=[.!?])\s+(?=[A-Z])", text):
        if cur and len(cur) + len(sentence) > MAX_PARAGRAPH:
            parts.append(cur)
            cur = sentence
        else:
            cur = f"{cur} {sentence}".strip()
    return parts + ([cur] if cur else [])


def _pdf_heading(line: str) -> int | None:
    """「1 Introduction」「3.2 Filtered Q-Gradients as a Trust Region」這類行回傳層級，否則 None。
    限制編號最多兩位數、標題要以英文字開頭且大多是字母，排除「10 Wall-clock (hours)」這種圖表標籤。"""
    m = HEADING_RE.match(line)
    if not m or len(line) > 90:
        return None
    title = m.group(2)
    if sum(ch.isalpha() or ch == " " for ch in title) < len(title) * 0.85:
        return None
    return min(m.group(1).count(".") + 1, 3)


def _arxiv_from_pdf(pdf_bytes: bytes) -> tuple[list[dict], list[str]]:
    """PDF 備援：只能拿到純文字。用 pdfminer（pypdf 實測會把英文單字間的空格吃掉），
    它會用空行分出文字框，大致等於段落；章節標題常跟段落第一行黏在同一個文字框，要先拆出來。"""
    text = pdf_extract_text(io.BytesIO(pdf_bytes), laparams=LAParams())
    out = Blocks()
    dropped = 0
    for chunk in re.split(r"\n\s*\n", text):
        lines = [ln.strip() for ln in chunk.splitlines() if ln.strip()]
        if not lines:
            continue
        if re.fullmatch(r"(references|bibliography)", lines[0], re.I):
            # 參考文獻之後通常是附錄；PDF 模式抽不準附錄的版面，到這裡就停。
            out.add("heading", "References", level=1)
            break
        level = _pdf_heading(lines[0])
        if level:
            out.add("heading", lines[0], level=level)
            lines = lines[1:]
            if not lines:
                continue
        joined = _clean(re.sub(r"(\w)-\s+(\w)", r"\1\2", " ".join(lines)))  # 行尾連字號斷字
        # 很短、字母很少的文字框多半是頁碼、圖表座標軸標籤、公式碎片，不是正文。
        letters = sum(ch.isalpha() for ch in joined)
        if len(joined) < 40 or letters < len(joined) * 0.5:
            dropped += 1
            continue
        # 跨頁、跨欄的段落會被切成兩個文字框：上一段沒有句尾標點、這段又是小寫開頭，就接回去。
        prev = out.items[-1] if out.items else None
        if prev and prev["type"] == "paragraph" and joined[0].islower() and not re.search(r"[.!?:]$", prev["text"]):
            joined = prev["text"] + " " + joined
            out.items.pop()
        for part in _split_long(joined):
            out.add("paragraph", part)
    warnings = [
        "這篇沒有 arXiv HTML 版，改從 PDF 抽文字：公式、表格、圖片會遺失，段落切分可能不準，參考文獻之後的附錄不收。",
        f"略過 {dropped} 個疑似頁碼／圖表標籤／公式碎片的短文字框。",
    ]
    return out.items, warnings


def fetch_arxiv(ref: str) -> dict:
    arxiv_id = parse_arxiv_id(ref)
    meta = arxiv_metadata(arxiv_id)
    doc = {
        "schema": 1,
        "source": "arxiv",
        "source_id": arxiv_id,
        "url": f"https://arxiv.org/abs/{arxiv_id}",
        "title": meta["title"],
        "authors": meta["authors"],
        "published_at": meta["published_at"],
        "fetched_at": _now(),
    }

    resp = _arxiv_get(f"https://arxiv.org/html/{arxiv_id}")
    if resp.status_code == 200 and "ltx_document" in resp.text:
        base = resp.url  # 圖片路徑是相對於這頁網址的，用 urljoin 解析，不能自己接字串
        blocks, warnings = _arxiv_from_html(arxiv_id, resp.text, base)
        return {**doc, "extraction": "arxiv-html", "full_text": True, "warnings": warnings, "blocks": blocks}

    pdf = _arxiv_get(f"https://arxiv.org/pdf/{arxiv_id}")
    if pdf.status_code == 200 and pdf.content.startswith(b"%PDF"):
        blocks, warnings = _arxiv_from_pdf(pdf.content)
        return {**doc, "extraction": "arxiv-pdf", "full_text": True, "warnings": warnings, "blocks": blocks}

    out = Blocks()
    out.add("heading", "Abstract", level=1)
    out.add("paragraph", meta["abstract"])
    return {**doc, "extraction": "arxiv-abstract", "full_text": False,
            "warnings": ["HTML 與 PDF 都抓不到，只有摘要。"], "blocks": out.items}
