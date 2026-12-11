// 中英對照內文：中文在上、原文在下。
export default function PaperBody({ blocks, highlight }) {
  return (
    <div className="paper-prose">
      {blocks.map((b) =>
        b.heading ? (
          <h2 key={b.id}>{b.heading}</h2>
        ) : (
          <div key={b.id} id={`blk-${b.id}`} className="paper-block" data-highlight={highlight === b.id}>
            <p className="zh">{b.zh}</p>
            <p className="en" lang="en">
              {b.en}
            </p>
          </div>
        )
      )}
    </div>
  );
}
