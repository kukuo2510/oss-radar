import { displayTex, renderMath } from "./mathRender";

// 獨立公式，右邊放編號。排不出來就照原始碼顯示。
export default function MathBlock({ block }) {
  const html = renderMath(displayTex(block.text), true);
  return (
    <div className="r-math">
      {html ? <div className="r-math-body" dangerouslySetInnerHTML={{ __html: html }} /> : <code>{block.text}</code>}
      {block.label && <span className="r-math-label">{block.label}</span>}
    </div>
  );
}
