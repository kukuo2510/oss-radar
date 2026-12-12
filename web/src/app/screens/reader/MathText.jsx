import { createContext, useContext } from "react";
import { renderMath } from "./mathRender";

// 只有 arXiv 論文的 $…$ 是公式（和翻譯端的規則一致）；X 文章的 $ 是美元。
export const MathEnabled = createContext(false);

const INLINE = /(\$[^$]+\$)/;

// 一段文字，裡面的 $…$ 排成公式。
export default function MathText({ children }) {
  const enabled = useContext(MathEnabled);
  if (!enabled || typeof children !== "string" || !INLINE.test(children)) return children ?? null;

  // split 帶括號時，公式固定落在奇數位置。
  return children.split(INLINE).map((part, i) => {
    const html = i % 2 ? renderMath(part.slice(1, -1)) : null;
    return html ? <span key={i} dangerouslySetInnerHTML={{ __html: html }} /> : part;
  });
}
