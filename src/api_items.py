"""API：項目瀏覽、標籤、熱門、推薦、語意搜尋、按讚／略過（資料查詢類端點）。"""

from typing import Optional

import numpy as np
from fastapi import APIRouter, HTTPException, Query
from fastembed import TextEmbedding
from pydantic import BaseModel

from db import (
    get_all_embeddings,
    get_item,
    get_item_tags,
    get_items,
    get_items_by_keys,
    get_narrations_map,
    get_tags_for_keys,
    get_tags_with_counts,
    get_top_trend_scores,
    record_interaction,
)
from embed import load_model
from recommend import cosine_sim, recommend as compute_recommendations

router = APIRouter()

# 語意搜尋用的 embedding 模型是延遲載入（lazy load）的單例：
# 第一次呼叫 /search 時才真正建立，避免每次啟動 API 都要付出載入模型的成本。
_search_model: Optional[TextEmbedding] = None


def get_search_model() -> TextEmbedding:
    """回傳搜尋用的 embedding 模型；第一次呼叫時才真正建立並快取起來。"""
    global _search_model
    if _search_model is None:
        _search_model = load_model()
    return _search_model


class InteractionIn(BaseModel):
    """使用者對某個項目按讚/略過時，前端送進來的請求內容。"""

    source: str
    source_id: str
    action: str  # "like" 或 "skip"


def hydrate(source: str, source_id: str, extra: dict | None = None) -> dict | None:
    """把資料庫裡的單一項目補上標籤（tags），必要時再併入額外欄位（例如分數、推薦理由）。

    這個函式被 /trending、/recommendations、/search 共用，
    是因為這三個端點都需要「先拿到項目基本資料，再補上 tags 和各自的分數/理由」這個相同的流程。
    """
    item = get_item(source, source_id)
    if not item:
        return None
    item["tags"] = get_item_tags(source, source_id)
    if extra:
        item.update(extra)
    return item


def hydrate_many(rows: list[tuple[str, str, dict]]) -> list[dict]:
    """hydrate() 的批次版：(source, source_id, extra) 清單一次查完項目與標籤，保留原本順序，
    已不存在的項目直接略過。清單型端點都用這個——資料庫在 Neon 上，逐筆查詢的網路往返
    會讓一頁 20 筆的推薦要等 20 秒以上。"""
    keys = [(source, source_id) for source, source_id, _ in rows]
    items = get_items_by_keys(keys)
    tags = get_tags_for_keys(keys)
    results = []
    for source, source_id, extra in rows:
        item = items.get((source, source_id))
        if not item:
            continue
        item["tags"] = tags.get((source, source_id), [])
        item.update(extra)
        results.append(item)
    return results


@router.get("/items")
def list_items(
    source: Optional[str] = None,
    tag: Optional[str] = None,
    limit: int = Query(20, le=100),
    offset: int = 0,
):
    """依來源（source）/標籤（tag）分頁列出項目清單，每筆都會補上 tags。"""
    items = get_items(source=source, tag=tag, limit=limit, offset=offset)
    tags = get_tags_for_keys([(item["source"], item["source_id"]) for item in items])
    for item in items:
        item["tags"] = tags.get((item["source"], item["source_id"]), [])
    return items


@router.get("/items/{source}/{source_id:path}")
def item_detail(source: str, source_id: str):
    """取得單一項目的完整資料；查無此項目回傳 404。"""
    item = hydrate(source, source_id)
    if not item:
        raise HTTPException(404, "item not found")
    return item


@router.get("/tags")
def list_tags():
    """列出所有標籤與各自出現的次數，給前端做篩選用的標籤雲。"""
    return get_tags_with_counts()


@router.get("/trending")
def trending(limit: int = Query(20, le=100)):
    """取得目前熱門排行榜，附上每個項目的分數、判斷依據（basis）與 LLM 生成的解說文字。"""
    rows = get_top_trend_scores(limit=limit)
    narrations = get_narrations_map()
    return hydrate_many([
        (r["source"], r["source_id"], {
            "score": r["score"], "basis": r["basis"],
            "narration": narrations.get((r["source"], r["source_id"])),
        })
        for r in rows
    ])


@router.get("/recommendations")
def recommendations(limit: int = Query(20, le=100)):
    """依照使用者過去的按讚/略過紀錄，計算個人化推薦清單。"""
    rows = compute_recommendations(top_n=limit)
    narrations = get_narrations_map()
    return hydrate_many([
        (r["source"], r["source_id"], {
            "score": r["score"], "basis": r["basis"],
            "narration": narrations.get((r["source"], r["source_id"])),
        })
        for r in rows
    ])


@router.get("/search")
def search(q: str, limit: int = Query(20, le=100)):
    """語意搜尋：把查詢字串轉成向量，跟資料庫裡所有項目的向量算 cosine 相似度後排序。

    目前是把全部 embedding 讀進記憶體逐一比對（線性掃描），
    在項目數量還不大的情況下夠用；之後如果資料量變大，
    才需要考慮换成向量資料庫或近似最近鄰（ANN）索引。
    """
    if not q.strip():
        raise HTTPException(400, "q must not be empty")

    model = get_search_model()
    query_vector = next(model.embed([q]))

    scored = []
    for row in get_all_embeddings():
        vec = np.frombuffer(row["vector"], dtype="float32")
        scored.append((row["source"], row["source_id"], cosine_sim(query_vector, vec)))
    scored.sort(key=lambda t: t[2], reverse=True)

    return hydrate_many([(source, source_id, {"score": score}) for source, source_id, score in scored[:limit]])


@router.post("/interactions")
def create_interaction(payload: InteractionIn):
    """記錄使用者的按讚/略過行為，作為之後 /recommendations 計算推薦分數的依據。"""
    if payload.action not in ("like", "skip"):
        raise HTTPException(400, "action must be 'like' or 'skip'")
    record_interaction(payload.source, payload.source_id, payload.action)
    return {"status": "ok"}
