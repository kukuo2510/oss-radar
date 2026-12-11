import OriginalLink from "./OriginalLink";

// 今日頁的一筆：標題、原始連結、一句評語；children 放該類型專屬的按鈕。
export default function FeedCard({ meta, title, url, comment, children }) {
  return (
    <article className="rounded-xl border bg-card p-4">
      {meta && <p className="m-0 mb-1 font-mono text-xs text-muted-foreground">{meta}</p>}
      <h3 className="text-base leading-snug font-semibold [overflow-wrap:anywhere]">{title}</h3>
      <OriginalLink url={url} />
      <p className="m-0 border-l-2 border-amber pl-3 text-sm text-muted-foreground">{comment}</p>
      {children}
    </article>
  );
}
