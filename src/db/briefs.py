"""論文中文簡介用的資料存取：找出還沒有簡介的 arXiv 論文、寫回簡介。"""

from psycopg.rows import dict_row

from .connection import get_connection


def papers_missing_brief(extra_ids: list[str], latest: int, limit: int) -> list[dict]:
    """範圍限定在「最新 latest 篇」加上 extra_ids（目前推薦到的論文），最多回傳 limit 筆，
    不會一口氣把資料庫裡的舊論文全部補完。"""
    with get_connection() as conn:
        conn.row_factory = dict_row
        return conn.execute(
            """
            SELECT source_id, title, description FROM items
            WHERE source = 'arxiv' AND description_zh IS NULL
              AND (source_id = ANY(%s) OR source_id IN (
                  SELECT source_id FROM items WHERE source = 'arxiv' ORDER BY published_at DESC LIMIT %s
              ))
            ORDER BY published_at DESC
            LIMIT %s
            """,
            (extra_ids, latest, limit),
        ).fetchall()


def save_paper_brief(source_id: str, brief: str) -> None:
    with get_connection() as conn:
        conn.execute(
            "UPDATE items SET description_zh = %s WHERE source = 'arxiv' AND source_id = %s",
            (brief, source_id),
        )
