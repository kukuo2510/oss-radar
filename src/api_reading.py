"""API：深讀清單（收連結、清單、閱讀內容、進度、重試、封存、刪除、翻譯站狀態）。"""

from datetime import datetime, timezone

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

import reader_fetch
from db import (
    add_reading_item,
    count_pending_reading_items,
    delete_reading_item,
    get_reading_item,
    get_worker_status,
    list_reading_items,
    set_reading_archived,
    update_reading_item,
)

router = APIRouter()

# ---------------------------------------------------------------- 深讀
# API 只負責收連結、提供清單與閱讀內容；抓取和翻譯由使用者電腦上的 reader_worker.py 做。

MAX_PENDING_READING = 30  # 佇列上限：API 沒有登入機制，避免被大量塞連結時本機 worker 一直翻
WORKER_ONLINE_SECONDS = 2 * 3600  # 心跳在這段時間內，前端就顯示「翻譯站在線」


class ReadingIn(BaseModel):
    """可以直接是網址，也可以是手機分享時帶來的一整段文字（裡面含網址）。"""

    url: str


class ReadingPatch(BaseModel):
    read_progress: float


class ArchiveIn(BaseModel):
    archived: bool


def normalize_reading_url(raw: str) -> str:
    """從分享文字中找出支援的連結並正規化（去掉 ?s=20 這類追蹤參數），同一篇不會重複加入。"""
    m = reader_fetch.X_STATUS_RE.search(raw)
    if m:
        return f"https://x.com/{m.group(1) or 'i'}/status/{m.group(2)}"
    if "arxiv.org" in raw or reader_fetch.ARXIV_ID_RE.fullmatch(raw.strip()):
        m = reader_fetch.ARXIV_ID_RE.search(raw)
        if m:
            return f"https://arxiv.org/abs/{m.group(1)}"
    raise HTTPException(400, "目前只支援 X（x.com／twitter.com）貼文與 arXiv 論文連結")


@router.post("/reading")
def add_reading(payload: ReadingIn):
    url = normalize_reading_url(payload.url)
    if count_pending_reading_items() >= MAX_PENDING_READING:
        raise HTTPException(429, "待處理的文章太多了，等翻譯站消化一些再加")
    return add_reading_item(url)


@router.get("/reading")
def reading_list():
    return list_reading_items()


@router.get("/reading/worker")
def reading_worker_status():
    """翻譯站（使用者電腦上的 worker）最後一次回報的時間與模型。"""
    status = get_worker_status()
    if not status:
        return {"online": False, "last_seen": None, "model": None}
    age = (datetime.now(timezone.utc) - datetime.fromisoformat(status["last_seen"])).total_seconds()
    return {"online": age < WORKER_ONLINE_SECONDS, **status}


@router.get("/reading/{item_id}")
def reading_detail(item_id: int):
    item = get_reading_item(item_id, with_content=True)
    if not item:
        raise HTTPException(404, "reading item not found")
    return item


@router.patch("/reading/{item_id}")
def update_reading(item_id: int, payload: ReadingPatch):
    if not get_reading_item(item_id):
        raise HTTPException(404, "reading item not found")
    update_reading_item(item_id, read_progress=min(max(payload.read_progress, 0.0), 1.0))
    return {"status": "ok"}


@router.post("/reading/{item_id}/retry")
def retry_reading(item_id: int):
    item = get_reading_item(item_id)
    if not item:
        raise HTTPException(404, "reading item not found")
    if item["status"] != "failed":
        raise HTTPException(409, "只有失敗的項目可以重試")
    update_reading_item(item_id, status="queued", error=None)
    return {"status": "ok"}


@router.post("/reading/{item_id}/archive")
def archive_reading(item_id: int, payload: ArchiveIn):
    if not set_reading_archived(item_id, payload.archived):
        raise HTTPException(404, "reading item not found")
    return {"status": "ok"}


@router.delete("/reading/{item_id}")
def remove_reading(item_id: int):
    if not delete_reading_item(item_id):
        raise HTTPException(404, "reading item not found")
    return {"status": "ok"}
