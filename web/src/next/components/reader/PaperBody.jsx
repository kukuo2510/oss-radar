import PaperBlock from "./PaperBlock";

// 內文。四格整理引用到的段落會標上「重點：哪一格」。
export default function PaperBody({ blocks, highlight, mode, cells }) {
  const tags = {};
  for (const c of cells) tags[c.block] = tags[c.block] ? `${tags[c.block]}、${c.key}` : c.key;

  return (
    <div className="paper-prose mt-4">
      {blocks.map((b) =>
        b.heading ? (
          <h2 key={b.id}>{mode === "en" ? b.headingEn : b.heading}</h2>
        ) : (
          <PaperBlock key={b.id} block={b} mode={mode} tag={tags[b.id]} highlighted={highlight === b.id} />
        )
      )}
    </div>
  );
}
