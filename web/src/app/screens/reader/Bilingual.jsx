import { useState } from "react";
import MathText from "./MathText";

// 一個可翻譯的文字區塊：中文模式下點一下展開原文，對照模式中英並列，原文模式只顯示英文。
export default function Bilingual({ zh: zhText, en: enText, mode, as: Tag = "p", className = "" }) {
  const [open, setOpen] = useState(false);
  const zh = zhText == null ? null : <MathText>{zhText}</MathText>;
  const en = <MathText>{enText}</MathText>;
  if (zh == null || mode === "en") return <Tag className={`r-en-only ${className}`}>{en}</Tag>;
  if (mode === "both")
    return (
      <div className={`r-pair ${className}`}>
        <Tag className="r-zh">{zh}</Tag>
        <p className="r-en">{en}</p>
      </div>
    );
  // 標題不做點擊展開（<button> 裡不能放標題元素）；段落用 span 顯示成區塊，才能放進按鈕。
  if (typeof Tag === "string" && Tag.startsWith("h")) return <Tag className={`r-zh ${className}`}>{zh}</Tag>;
  return (
    <div className={`r-pair ${className}`}>
      <button type="button" className="r-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="r-zh r-block">{zh}</span>
      </button>
      {open && <p className="r-en">{en}</p>}
    </div>
  );
}
