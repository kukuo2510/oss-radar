import { useState } from "react";

// 一個段落：中文模式點一下展開原文，對照模式中英並列，原文模式只顯示英文。
export default function PaperBlock({ block, mode, tag, highlighted }) {
  const [open, setOpen] = useState(false);
  const english = (
    <p className="en" lang="en">
      {block.en}
    </p>
  );

  return (
    <div id={`blk-${block.id}`} className="paper-block" data-highlight={highlighted}>
      {tag && <span className="mb-1 block text-xs font-bold text-amber">重點：{tag}</span>}
      {mode === "en" && english}
      {mode === "both" && (
        <>
          <p className="zh">{block.zh}</p>
          {english}
        </>
      )}
      {mode === "zh" && (
        <>
          <button type="button" className="block w-full text-left" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
            <span className="zh block">{block.zh}</span>
          </button>
          {open && english}
        </>
      )}
    </div>
  );
}
