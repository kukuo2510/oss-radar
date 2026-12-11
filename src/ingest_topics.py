"""訂閱領域的抓取：依每個領域的關鍵字到 arXiv、GitHub、Hacker News 找項目，寫入資料庫並連到領域。

兩種用法：API 的即時搜尋呼叫 refresh_topic(..., immediate=True)（短逾時、arXiv 依相關度排序）；
每日流程直接執行這支腳本（main），把所有領域各抓一次最新的。這裡只抓資料，不算 embedding。
"""

import html
import re
import sys
import time
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone

import requests

from db import (
    init_db,
    link_topic_items,
    list_topics,
    record_snapshots,
    touch_topic,
    upsert_items,
)
from ingest_arxiv import fetch_arxiv
from ingest_github import fetch_github
from reader_llm import PUBLIC_LOG

HN_API_URL = "https://hn.algolia.com/api/v1"
HN_ITEM_URL = "https://news.ycombinator.com/item?id="

PER_SOURCE_IMMEDIATE = 20  # 三個來源合計正好是領域頁一次顯示的 60 筆
PER_SOURCE_DAILY = 30
IMMEDIATE_TIMEOUT = 10  # 即時搜尋有人在畫面前等
DAILY_TIMEOUT = 30
GITHUB_CREATED_DAYS = 365  # 只找近一年建立的 repo，避免幾十萬星的老專案洗掉熱門榜
HN_IMMEDIATE_DAYS = 365
HN_DAILY_DAYS = 7
HN_DAILY_MIN_POINTS = 5  # 每日抓最新文章時，濾掉幾乎沒人理的投稿
TOPIC_PAUSE_SECONDS = 3  # arXiv 要求兩次請求間隔 3 秒；也避免撞到 GitHub 搜尋的速率限制

# 只保留字母、數字與少數無害符號，冒號、引號、括號這些查詢語法字元一律換成空白。
UNSAFE_CHARS_RE = re.compile(r"[^A-Za-z0-9 .+#-]")
BOOLEAN_WORDS = {"and", "or", "not", "andnot"}
HTML_TAG_RE = re.compile(r"<[^>]+>")


def query_terms(query: str) -> list[str]:
    """把使用者的關鍵字拆成安全的詞：去掉查詢語法字元、開頭的 -（排除語法）和布林運算子。"""
    words = (word.lstrip("-") for word in UNSAFE_CHARS_RE.sub(" ", query).split())
    return [word for word in words if re.search(r"[A-Za-z0-9]", word) and word.lower() not in BOOLEAN_WORDS]


def search_arxiv(terms: list[str], immediate: bool) -> list[dict]:
    return fetch_arxiv(
        None,
        PER_SOURCE_IMMEDIATE if immediate else PER_SOURCE_DAILY,
        search_query=" AND ".join(f'all:"{term}"' for term in terms),
        sort_by="relevance" if immediate else "submittedDate",
        timeout=IMMEDIATE_TIMEOUT if immediate else DAILY_TIMEOUT,
    )


def search_github(terms: list[str], immediate: bool) -> list[dict]:
    return fetch_github(
        " ".join(terms),
        PER_SOURCE_IMMEDIATE if immediate else PER_SOURCE_DAILY,
        date_field="created",
        lookback_days=GITHUB_CREATED_DAYS,
        timeout=IMMEDIATE_TIMEOUT if immediate else DAILY_TIMEOUT,
    )


def search_hackernews(terms: list[str], immediate: bool) -> list[dict]:
    """即時搜尋找近一年相關度高的文章；每日流程找近一週、有一定分數的新文章。"""
    days = HN_IMMEDIATE_DAYS if immediate else HN_DAILY_DAYS
    since = int((datetime.now(timezone.utc) - timedelta(days=days)).timestamp())
    filters = [f"created_at_i>{since}"]
    if not immediate:
        filters.append(f"points>{HN_DAILY_MIN_POINTS}")
    resp = requests.get(
        f"{HN_API_URL}/{'search' if immediate else 'search_by_date'}",
        params={
            "query": " ".join(terms),
            "tags": "story",
            "numericFilters": ",".join(filters),
            "hitsPerPage": PER_SOURCE_IMMEDIATE if immediate else PER_SOURCE_DAILY,
        },
        timeout=IMMEDIATE_TIMEOUT if immediate else DAILY_TIMEOUT,
    )
    resp.raise_for_status()

    fetched_at = datetime.now(timezone.utc).isoformat()
    return [_hn_item(hit, fetched_at) for hit in resp.json().get("hits", []) if hit.get("title")]


def _hn_item(hit: dict, fetched_at: str) -> dict:
    url = hit.get("url") or ""
    # Ask HN 這類沒有外部連結的投稿，改連到 HN 的討論頁。
    if not url.startswith(("http://", "https://")):
        url = HN_ITEM_URL + hit["objectID"]
    text = html.unescape(HTML_TAG_RE.sub(" ", hit.get("story_text") or ""))
    return {
        "source": "hackernews",
        "source_id": hit["objectID"],
        "title": hit["title"],
        "description": " ".join(text.split()),
        "url": url,
        "author": hit.get("author") or "",
        "category": "",
        "metric": hit.get("points") or 0,
        "published_at": hit.get("created_at") or "",
        "fetched_at": fetched_at,
    }


# 來源名稱 -> 抓取函式；名稱同時是 API 回傳的 errors 內容。
SOURCES = {"arxiv": search_arxiv, "github": search_github, "hackernews": search_hackernews}
SNAPSHOT_SOURCES = {"github", "hackernews"}  # 有熱門度指標的來源才記快照


def fetch_topic(query: str, immediate: bool) -> tuple[dict[str, list[dict]], list[str]]:
    """三個來源平行抓，回傳（來源 -> 項目清單, 失敗的來源名稱）。一個來源失敗不影響其他來源。"""
    terms = query_terms(query)
    results, errors = {}, []
    with ThreadPoolExecutor(max_workers=len(SOURCES)) as pool:
        futures = {name: pool.submit(search, terms, immediate) for name, search in SOURCES.items()}
        for name, future in futures.items():
            try:
                results[name] = future.result()
            except Exception as e:
                # 只印例外類型：requests 的錯誤訊息含完整網址（裡面有關鍵字）。
                print(f"[{name}] fetch failed: {type(e).__name__}")
                errors.append(name)
    return results, errors


def refresh_topic(topic_id: int, query: str, immediate: bool) -> tuple[int, int, list[str]]:
    """抓一次並寫入資料庫，回傳（抓到幾筆, 全新幾筆, 失敗的來源）。

    至少一個來源成功才更新 last_fetched_at，全部失敗的話不必等冷卻就能重試。
    """
    results, errors = fetch_topic(query, immediate)
    fetched = new = 0
    for source, items in results.items():
        if not items:
            continue
        new += upsert_items(items)
        if source in SNAPSHOT_SOURCES:
            record_snapshots(items)
        link_topic_items(topic_id, [(item["source"], item["source_id"]) for item in items])
        fetched += len(items)
    if results:
        touch_topic(topic_id)
    return fetched, new, errors


def main() -> None:
    """每日流程：所有領域各抓一次。單一領域出錯只記下來，繼續抓下一個。"""
    init_db()
    topics = list_topics()
    print(f"Fetching {len(topics)} subscribed topics...")
    failed = 0
    for index, topic in enumerate(topics):
        if index:
            time.sleep(TOPIC_PAUSE_SECONDS)
        # 公開紀錄只放領域 id 和筆數。
        name = f"topic {topic['id']}" if PUBLIC_LOG else f"topic {topic['id']} {topic['query']!r}"
        try:
            fetched, new, errors = refresh_topic(topic["id"], topic["query"], immediate=False)
        except Exception as e:
            failed += 1
            print(f"[{name}] failed: {type(e).__name__}")
            continue
        print(f"[{name}] fetched {fetched}, {new} new, {len(errors)} sources failed {errors}")
    print(f"Done. {failed} topics failed.")
    if failed:
        sys.exit(1)


if __name__ == "__main__":
    try:
        main()
    except Exception as e:
        if not PUBLIC_LOG:
            raise
        # 公開紀錄不印 traceback，避免錯誤訊息帶出網址。
        print(f"ingest_topics failed: {type(e).__name__}")
        sys.exit(1)
