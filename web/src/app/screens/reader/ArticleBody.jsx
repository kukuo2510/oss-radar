import Block from "./Block";

// 內文。重點整理引用到的段落加上「重點 N」標籤與左側色線。
export default function ArticleBody({ blocks, translation, mode }) {
  // 區塊 id → 它是第幾個重點的依據（一段可能同時支撐好幾個重點）。
  const keyMap = {};
  (translation?.summary?.key_points || []).forEach((p, i) =>
    (p.blocks || []).forEach((bid) => (keyMap[bid] = [...(keyMap[bid] || []), i + 1]))
  );
  const trBlocks = translation?.blocks || {};

  return blocks.map((b) => (
    <div key={b.id} id={`blk-${b.id}`} className={keyMap[b.id] ? "r-keyblock" : undefined}>
      {keyMap[b.id] && <span className="r-keytag">重點 {keyMap[b.id].join("、")}</span>}
      <Block block={b} tr={trBlocks[b.id]} mode={mode} />
    </div>
  ));
}
