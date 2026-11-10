"""深讀共用小工具：抓取各來源（arXiv、X）都會用到的區塊容器、時間戳、HTTP 標頭與 arXiv 節流請求。"""

import re
import time
from datetime import datetime, timezone

import requests

HEADERS = {"User-Agent": "oss-radar-reader/0.1 (personal reading tool; https://github.com/kukuo2510/oss-radar)"}

# arXiv 的使用規範：同一時間一條連線、每次請求間隔至少 3 秒。
ARXIV_MIN_INTERVAL = 3.0
_last_arxiv_request = 0.0


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _clean(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _arxiv_get(url: str) -> requests.Response:
    global _last_arxiv_request
    wait = ARXIV_MIN_INTERVAL - (time.time() - _last_arxiv_request)
    if wait > 0:
        time.sleep(wait)
    try:
        return requests.get(url, headers=HEADERS, timeout=60)
    finally:
        _last_arxiv_request = time.time()


class Blocks:
    """依序收集區塊並自動編號，順便把空白區塊擋掉。"""

    TRANSLATABLE = {"heading", "paragraph", "quote", "list", "image", "table"}

    def __init__(self):
        self.items: list[dict] = []

    def add(self, type_: str, text: str = "", **fields) -> None:
        if type_ in {"heading", "paragraph", "quote", "code", "prompt", "math"} and not text.strip():
            return
        if type_ == "list" and not fields.get("items"):
            return
        block = {"id": f"b{len(self.items)}", "type": type_, "translate": type_ in self.TRANSLATABLE}
        if text:
            block["text"] = text
        block.update({k: v for k, v in fields.items() if v not in (None, [], "")})
        if type_ in {"image", "table"} and not block.get("text"):
            block["translate"] = False  # 沒有圖說就沒東西可翻
        self.items.append(block)
