import { useState } from "react";

// 新增主題：點預設主題，或自己輸入英文關鍵字；兩種都會立刻搜尋。
export default function TopicAdd({ presets, topics, disabled, onAdd }) {
  const [q, setQ] = useState("");
  const added = new Set(topics.map((t) => t.query.toLowerCase()));
  const available = presets.filter((p) => !added.has(p.query.toLowerCase()));

  async function submit(e) {
    e.preventDefault();
    const query = q.trim();
    if (!query || disabled) return;
    // 失敗時保留輸入的字，方便修改後再試。
    if (await onAdd(query)) setQ("");
  }

  return (
    <section className="feed-section">
      <form onSubmit={submit} className="search-form">
        <label htmlFor="topic-q" className="visually-hidden">
          主題的英文關鍵字
        </label>
        <input
          id="topic-q"
          type="text"
          autoCapitalize="none"
          placeholder="英文關鍵字，例如 robotics"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <button className="btn btn-primary" type="submit" disabled={disabled || !q.trim()}>
          搜尋
        </button>
      </form>
      <p className="topic-hint">關鍵字請用英文。主題每天自動更新，新項目在下一次每日更新後也會進入「為你推薦」。</p>

      {available.length > 0 && (
        <div className="chip-row" role="group" aria-label="預設主題">
          {available.map((p) => (
            <button key={p.query} className="chip chip-sm" disabled={disabled} onClick={() => onAdd(p.query, p.label)}>
              + {p.label}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
