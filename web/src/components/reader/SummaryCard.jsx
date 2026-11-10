// 重點整理：本機模型依原文整理的一句話＋幾個重點，每點附上依據的原文段落；點重點跳到那段。
export default function SummaryCard({ summary, onJump }) {
  if (!summary?.key_points?.length) return null;
  return (
    <section className="r-summary" aria-label="重點整理">
      <div className="r-summary-head">
        <span className="r-summary-title">重點整理</span>
        <span className="r-summary-note">本機 AI 依原文整理，可能有誤</span>
      </div>
      {summary.one_line && <p className="r-summary-line">{summary.one_line}</p>}
      <ol className="r-summary-points">
        {summary.key_points.map((p, i) => (
          <li key={i}>
            {p.blocks?.length ? (
              <button onClick={() => onJump(p.blocks[0])}>
                <span>{p.text}</span>
                <span className="r-summary-jump">看原段落 ↓</span>
              </button>
            ) : (
              <span>{p.text}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
