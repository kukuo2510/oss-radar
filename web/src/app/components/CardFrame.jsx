// 卡片外框。用 article，測試靠這個角色找卡片。
export default function CardFrame({ className = "", children, ...props }) {
  return (
    <article className={`rounded-xl border bg-card p-4 ${className}`} {...props}>
      {children}
    </article>
  );
}
