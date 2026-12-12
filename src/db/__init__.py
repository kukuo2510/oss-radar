"""Postgres 資料存取層（套件）：整個 pipeline 共用同一份 Neon 資料庫。

拆檔後的對照：connection（連線池、init_db）、schema（資料表定義）、pipeline（項目／embedding／標籤／趨勢）、
reading（深讀清單）、topics（訂閱領域）。這裡把所有名稱重新匯出，`import db; db.x` 與 `from db import x` 的寫法照舊可用。
"""

from . import connection as _connection
from .connection import (  # noqa: F401
    _reset,
    _get_pool,
    get_connection,
    init_db,
)
from .schema import (  # noqa: F401
    SCHEMA,
)
from .pipeline import (  # noqa: F401
    upsert_items,
    record_snapshots,
    get_items_missing_embeddings,
    upsert_embeddings,
    get_all_embeddings,
    upsert_tags,
    upsert_trend_scores,
    get_all_trend_scores,
    record_interaction,
    get_latest_interactions,
    get_item,
    get_items_by_keys,
    get_tags_for_keys,
    get_items,
    get_item_tags,
    get_tags_with_counts,
    get_top_trend_scores,
    upsert_narrations,
    get_narrations_map,
)
from .reading import (  # noqa: F401
    READING_LIST_COLUMNS,
    READING_UPDATABLE,
    READING_JSON_FIELDS,
    _utcnow,
    add_reading_item,
    count_pending_reading_items,
    list_reading_items,
    get_reading_item,
    update_reading_item,
    set_reading_archived,
    delete_reading_item,
    save_reading_doc,
    save_reading_translation,
    get_reading_doc,
    claim_next_reading_item,
    requeue_interrupted_reading_items,
    worker_heartbeat,
    get_worker_status,
    reading_ids_missing_summary,
)
from .briefs import (  # noqa: F401
    papers_missing_brief,
    save_paper_brief,
)
from .topics import (  # noqa: F401
    list_topics,
    get_topic,
    find_topic_by_query,
    create_topic,
    delete_topic,
    touch_topic,
    link_topic_items,
    get_topic_items,
)


def __getattr__(name):
    # _pool 是會被重新指派的連線池狀態，只存在於 db.connection；這裡即時轉過去，避免複製出過期的值。
    if name == "_pool":
        return _connection._pool
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")
