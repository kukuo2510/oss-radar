import Block from "./Block";

// 內文。每個段落帶 id，文末重點整理的「看原段落」靠它定位。
export default function ArticleBody({ blocks, translation, mode }) {
  const trBlocks = translation?.blocks || {};

  return blocks.map((b) => (
    <div key={b.id} id={`blk-${b.id}`}>
      <Block block={b} tr={trBlocks[b.id]} mode={mode} />
    </div>
  ));
}
