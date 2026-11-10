import { useState } from "react";
import { CheckIcon, CopyIcon, ExternalIcon, PromptIcon } from "../Icons";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }
  return (
    <button className="copy-btn" onClick={copy}>
      {copied ? <CheckIcon /> : <CopyIcon />}
      {copied ? "已複製" : "複製"}
    </button>
  );
}

// 一個可翻譯的文字區塊：中文模式下點一下展開原文，對照模式中英並列，原文模式只顯示英文。
function Bilingual({ zh, en, mode, as: Tag = "p", className = "" }) {
  const [open, setOpen] = useState(false);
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
      <button className="r-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <span className="r-zh r-block">{zh}</span>
      </button>
      {open && <p className="r-en">{en}</p>}
    </div>
  );
}

export default function Block({ block, tr, mode }) {
  const ok = tr?.status === "ok";
  const zhText = ok ? tr.text : null;
  const untranslated = block.translate && !ok;
  const badge = untranslated ? <span className="r-badge">未翻譯</span> : null;

  switch (block.type) {
    case "heading": {
      const Tag = block.level <= 1 ? "h2" : block.level === 2 ? "h3" : "h4";
      return <Bilingual zh={zhText} en={block.text} mode={mode} as={Tag} className="r-heading" />;
    }
    case "paragraph":
    case "quote":
      return (
        <div className={block.type === "quote" ? "r-quote" : ""}>
          {badge}
          <Bilingual zh={zhText} en={block.text} mode={mode} />
        </div>
      );
    case "list": {
      const Tag = block.ordered ? "ol" : "ul";
      const zhItems = ok ? tr.items : null;
      return (
        <Tag className="r-list">
          {block.items.map((en, i) => (
            <li key={i}>
              <Bilingual zh={zhItems?.[i] ?? null} en={en} mode={mode} as="span" />
            </li>
          ))}
        </Tag>
      );
    }
    case "image":
      return (
        <figure className="r-figure">
          {block.src && <img src={block.src} alt={block.text ? block.text.slice(0, 120) : ""} loading="lazy" />}
          {block.text && (
            <figcaption>
              <Bilingual zh={zhText} en={block.text} mode={mode} />
            </figcaption>
          )}
        </figure>
      );
    case "table":
      return (
        <figure className="r-figure">
          {block.text && (
            <figcaption>
              <Bilingual zh={zhText} en={block.text} mode={mode} />
            </figcaption>
          )}
          <div className="r-table-wrap">
            <table>
              <tbody>
                {(block.rows || []).map((row, i) => (
                  <tr key={i}>
                    {row.map((cell, j) => (
                      <td key={j}>{cell}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </figure>
      );
    case "math":
      return (
        <div className="r-math">
          <code>{block.text}</code>
          {block.label && <span className="r-math-label">{block.label}</span>}
        </div>
      );
    case "prompt":
    case "code":
      return (
        <figure className="r-code">
          <figcaption>
            {block.type === "prompt" && <PromptIcon />}
            <span className="r-code-label">{block.type === "prompt" ? "提示詞" : "程式碼"}</span>
            <span className="r-code-note">保留原文，不翻譯</span>
            <CopyButton text={block.text} />
          </figcaption>
          <pre>{block.text}</pre>
        </figure>
      );
    case "embed":
      return (
        <a className="r-embed" href={block.url} target="_blank" rel="noreferrer">
          引用的貼文
          <ExternalIcon />
        </a>
      );
    case "divider":
      return <hr className="r-divider" />;
    default:
      return null;
  }
}
