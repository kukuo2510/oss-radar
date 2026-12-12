import { useContext } from "react";
import { MathEnabled } from "./mathContext";
import { renderMath } from "./mathRender";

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
