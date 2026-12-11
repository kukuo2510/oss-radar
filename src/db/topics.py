"""訂閱領域的資料存取：領域本身（topics）與領域抓到的項目連結（topic_items）。"""

from datetime import datetime, timezone

from psycopg.rows import dict_row

from .connection import get_connection

# 領域清單與單一領域共用的查詢：多帶一欄 item_count（這個領域目前連到幾筆項目）。
_TOPIC_SELECT = """
SELECT topics.id, topics.label, topics.query, topics.created_at, topics.last_fetched_at,
       (SELECT COUNT(*) FROM topic_items WHERE topic_items.topic_id = topics.id) AS item_count
FROM topics
"""


def list_topics() -> list[dict]:
    """所有訂閱領域，依建立順序排列。"""
    with get_connection() as conn:
        conn.row_factory = dict_row
        return conn.execute(_TOPIC_SELECT + " ORDER BY topics.id").fetchall()


def get_topic(topic_id: int) -> dict | None:
    with get_connection() as conn:
        conn.row_factory = dict_row
        return conn.execute(_TOPIC_SELECT + " WHERE topics.id = %s", (topic_id,)).fetchone()


def find_topic_by_query(query: str) -> dict | None:
    """依關鍵字找領域，不分大小寫。"""
    with get_connection() as conn:
        conn.row_factory = dict_row
        return conn.execute(_TOPIC_SELECT + " WHERE lower(topics.query) = lower(%s)", (query,)).fetchone()


def create_topic(label: str, query: str) -> int:
    """新增領域並回傳 id。呼叫端要先用 find_topic_by_query 確認沒有重複（資料表另有唯一索引保底）。"""
    with get_connection() as conn:
        return conn.execute(
            "INSERT INTO topics (label, query, created_at) VALUES (%s, %s, %s) RETURNING id",
            (label, query, datetime.now(timezone.utc).isoformat()),
        ).fetchone()[0]


def delete_topic(topic_id: int) -> bool:
    """刪除領域；topic_items 的連結跟著刪（ON DELETE CASCADE），items 裡的項目保留。"""
    with get_connection() as conn:
        return conn.execute("DELETE FROM topics WHERE id = %s", (topic_id,)).rowcount > 0


def touch_topic(topic_id: int) -> None:
    """記下這個領域最後一次成功抓取的時間（冷卻時間以此為準）。"""
    with get_connection() as conn:
        conn.execute(
            "UPDATE topics SET last_fetched_at = %s WHERE id = %s",
            (datetime.now(timezone.utc).isoformat(), topic_id),
        )


def link_topic_items(topic_id: int, keys: list[tuple[str, str]]) -> int:
    """把項目連到領域，回傳新增的連結數。抓取途中領域已被刪掉的話什麼都不寫。"""
    if not keys:
        return 0
    sources, ids = [k[0] for k in keys], [k[1] for k in keys]
    with get_connection() as conn:
        return conn.execute(
            """
            INSERT INTO topic_items (topic_id, source, source_id, added_at)
            SELECT topics.id, k.source, k.source_id, %s
            FROM topics, unnest(%s::text[], %s::text[]) AS k(source, source_id)
            WHERE topics.id = %s
            ON CONFLICT (topic_id, source, source_id) DO NOTHING
            """,
            (datetime.now(timezone.utc).isoformat(), sources, ids, topic_id),
        ).rowcount


def get_topic_items(topic_id: int, limit: int = 60) -> list[dict]:
    """領域底下的項目，發表時間新的在前。"""
    with get_connection() as conn:
        conn.row_factory = dict_row
        return conn.execute(
            """
            SELECT items.* FROM topic_items
            JOIN items ON items.source = topic_items.source AND items.source_id = topic_items.source_id
            WHERE topic_items.topic_id = %s
            ORDER BY items.published_at DESC NULLS LAST LIMIT %s
            """,
            (topic_id, limit),
        ).fetchall()
