import { ExternalLink } from "lucide-react";
import Bilingual from "./Bilingual";
import CodeBlock from "./CodeBlock";

// 依區塊類型畫出內文的一塊。tr 是這塊的翻譯（可能沒有）。
export default function Block({ block, tr, mode }) {
  const ok = tr?.status === "ok";
  const zhText = ok ? tr.text : null;
  const badge = block.translate && !ok ? <span className="r-badge">未翻譯</span> : null;
  const caption = block.text && (
    <figcaption>
      <Bilingual zh={zhText} en={block.text} mode={mode} />
    </figcaption>
  );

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
          {caption}
        </figure>
      );
    case "table":
      return (
        <figure className="r-figure">
          {caption}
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
      return <CodeBlock block={block} />;
    case "embed":
      return (
        <a className="r-embed" href={block.url} target="_blank" rel="noreferrer">
          引用的貼文
          <ExternalLink className="size-4" aria-hidden="true" />
        </a>
      );
    case "divider":
      return <hr className="r-divider" />;
    default:
      return null;
  }
}
