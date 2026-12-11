// 已訂閱的主題；點一個看它的內容。
export default function TopicList({ topics, selectedId, disabled, onSelect }) {
  return (
    <section className="feed-section">
      <div className="section-head">
        <h2>我的主題</h2>
      </div>
      {topics.length === 0 ? (
        <div className="state-msg">還沒有主題，從上面挑一個開始</div>
      ) : (
        <div className="chip-row" role="group" aria-label="我的主題">
          {topics.map((t) => (
            <button
              key={t.id}
              className={`chip ${selectedId === t.id ? "chip-active" : ""}`}
              aria-pressed={selectedId === t.id}
              disabled={disabled}
              onClick={() => onSelect(t.id)}
            >
              {t.label} <span className="mono">{t.item_count}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
