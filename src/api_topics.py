"""API：訂閱領域（清單、現成領域、新增、立刻搜尋、刪除）。

這些端點只抓資料、不載入也不呼叫 embedding 模型（Render 只有 512MB）。
API 沒有登入機制，所以限制領域數量、關鍵字長度、單一領域冷卻時間與全站每小時抓取次數。
"""

import re
import threading
import time
from collections import deque
from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from db import (
    create_topic,
    delete_topic,
    find_topic_by_query,
    get_tags_for_keys,
    get_topic,
    get_topic_items,
    list_topics,
)
from ingest_topics import query_terms, refresh_topic

router = APIRouter()

MAX_TOPICS = 20
QUERY_MIN_LENGTH, QUERY_MAX_LENGTH = 2, 80
LABEL_MAX_LENGTH = 80
COOLDOWN_SECONDS = 10 * 60  # 同一個領域兩次即時抓取的最短間隔
MAX_FETCHES_PER_HOUR = 30  # 全站（每個行程）上限
ITEMS_LIMIT = 60

# 中日韓文字（含注音、假名、韓文與全形符號）。
CJK_RE = re.compile(r"[ᄀ-ᇿ　-ヿ㄀-ㇿ㐀-䶿一-鿿가-힯豈-﫿＀-￯𠀀-𯿿]")

# 現成領域：中文標籤、英文關鍵字，主題參考 classify.TOPICS。
PRESETS = [
    {"label": "大型語言模型", "query": "large language models"},
    {"label": "AI 代理與工具使用", "query": "LLM agents"},
    {"label": "檢索增強生成（RAG）", "query": "retrieval augmented generation"},
    {"label": "電腦視覺與影像生成", "query": "diffusion models"},
    {"label": "多模態", "query": "multimodal"},
    {"label": "語音與音訊", "query": "speech recognition"},
    {"label": "強化學習", "query": "reinforcement learning"},
    {"label": "機器人與具身智慧", "query": "robotics"},
    {"label": "推薦系統", "query": "recommender systems"},
    {"label": "模型部署與推論加速", "query": "LLM inference"},
    {"label": "資料集與評測", "query": "LLM benchmark"},
]

_lock = threading.Lock()  # 保護下面兩個狀態與「查重複／查上限再新增」
_fetch_times: deque = deque()  # 最近一小時內即時抓取的時間
_in_flight: set = set()  # 正在抓取中的領域 id，避免同一領域同時抓兩次


class TopicIn(BaseModel):
    query: str
    label: Optional[str] = None


def normalize_query(raw: str) -> str:
    """檢查關鍵字並去掉查詢語法字元；不合格丟 400。回傳值就是存進資料庫的關鍵字。"""
    text = raw.strip()
    if CJK_RE.search(text):
        raise HTTPException(400, "目前只支援英文關鍵字，或直接點上面的現成領域")
    if not QUERY_MIN_LENGTH <= len(text) <= QUERY_MAX_LENGTH:
        raise HTTPException(400, f"關鍵字長度要在 {QUERY_MIN_LENGTH} 到 {QUERY_MAX_LENGTH} 個字元之間")
    query = " ".join(query_terms(text))
    if len(query) < QUERY_MIN_LENGTH:
        raise HTTPException(400, "關鍵字裡沒有可以搜尋的英文字詞")
    return query


def _cooling_down(topic: dict) -> bool:
    if not topic["last_fetched_at"]:
        return False
    age = datetime.now(timezone.utc) - datetime.fromisoformat(topic["last_fetched_at"])
    return age.total_seconds() < COOLDOWN_SECONDS


def _reserve_fetch(topic_id: int) -> Optional[str]:
    """可以即時抓取就占一個名額並回傳關鍵字；冷卻中、抓取中或超過每小時上限回傳 None。"""
    with _lock:
        topic = get_topic(topic_id)
        if not topic or topic_id in _in_flight or _cooling_down(topic):
            return None
        now = time.monotonic()
        while _fetch_times and now - _fetch_times[0] >= 3600:
            _fetch_times.popleft()
        if len(_fetch_times) >= MAX_FETCHES_PER_HOUR:
            return None
        _fetch_times.append(now)
        _in_flight.add(topic_id)
        return topic["query"]


def _items_with_tags(topic_id: int) -> list[dict]:
    """領域的項目加上 tags，形狀跟 GET /items 的每一筆相同。"""
    items = get_topic_items(topic_id, ITEMS_LIMIT)
    tags = get_tags_for_keys([(item["source"], item["source_id"]) for item in items])
    for item in items:
        item["tags"] = tags.get((item["source"], item["source_id"]), [])
    return items


def _search(topic_id: int) -> dict:
    """能抓就立刻抓一次，最後回傳資料庫裡這個領域的內容。"""
    errors: list[str] = []
    query = _reserve_fetch(topic_id)
    if query:
        try:
            errors = refresh_topic(topic_id, query, immediate=True)[2]
        finally:
            _in_flight.discard(topic_id)
    topic = get_topic(topic_id)
    if not topic:
        raise HTTPException(404, "找不到這個領域")
    return {"topic": topic, "items": _items_with_tags(topic_id), "errors": errors, "cooldown": query is None}


def _require_topic(topic_id: int) -> None:
    if not get_topic(topic_id):
        raise HTTPException(404, "找不到這個領域")


@router.get("/topics")
def topic_list():
    return list_topics()


@router.get("/topics/presets")
def topic_presets():
    return PRESETS


@router.get("/topics/{topic_id}/items")
def topic_items(topic_id: int):
    _require_topic(topic_id)
    return _items_with_tags(topic_id)


@router.post("/topics")
def add_topic(payload: TopicIn):
    """新增領域並立刻抓一次；關鍵字已經訂閱過就回傳原本那個領域（一樣受冷卻限制）。"""
    query = normalize_query(payload.query)
    label = (payload.label or "").strip()[:LABEL_MAX_LENGTH] or query
    with _lock:
        topic = find_topic_by_query(query)
        if topic:
            topic_id = topic["id"]
        elif len(list_topics()) >= MAX_TOPICS:
            raise HTTPException(429, f"最多只能訂閱 {MAX_TOPICS} 個領域，先刪掉用不到的再加")
        else:
            topic_id = create_topic(label, query)
    return _search(topic_id)


@router.post("/topics/{topic_id}/search")
def search_topic(topic_id: int):
    _require_topic(topic_id)
    return _search(topic_id)


@router.delete("/topics/{topic_id}")
def remove_topic(topic_id: int):
    if not delete_topic(topic_id):
        raise HTTPException(404, "找不到這個領域")
    return {"status": "ok"}
