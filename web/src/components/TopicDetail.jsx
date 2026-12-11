import ItemCard from "./ItemCard";

const SOURCE_NAMES = { arxiv: "arXiv", github: "GitHub", hackernews: "Hacker News" };

// 單一主題：重新搜尋、刪除、抓取狀況提示與項目清單。
export default function TopicDetail({ topic, items, result, disabled, onSearch, onDelete }) {
  return (
    <section className="feed-section">
      <div className="section-head">
        <h2>{topic.label}</h2>
        <span>
          {topic.query}
          {topic.last_fetched_at && ` · ${new Date(topic.last_fetched_at).toLocaleDateString("zh-TW")} 更新`}
        </span>
      </div>
      <div className="topic-actions">
        <button className="btn btn-sm" disabled={disabled} onClick={onSearch}>
          重新搜尋
        </button>
        <button className="btn btn-sm topic-delete" disabled={disabled} onClick={onDelete}>
          刪除主題
        </button>
      </div>

      {result?.cooldown && (
        <p className="topic-notice" role="status">
          每個主題 10 分鐘內只抓一次，這次沒有重新抓取，顯示的是現有結果。
        </p>
      )}
      {result?.errors?.length > 0 && (
        <p className="topic-notice" role="status">
          部分來源抓取失敗：{result.errors.map((s) => SOURCE_NAMES[s] || s).join("、")}
        </p>
      )}

      {items?.length === 0 && <div className="state-msg">這個主題目前沒有項目</div>}
      {items?.length > 0 && (
        <div className="item-list">
          {items.map((item) => (
            <ItemCard key={`${item.source}:${item.source_id}`} item={item} compact />
          ))}
        </div>
      )}
    </section>
  );
}
