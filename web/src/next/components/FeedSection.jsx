export default function FeedSection({ title, note, children }) {
  return (
    <section className="flex flex-col gap-3" aria-label={title}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 className="font-heading text-lg font-bold">{title}</h2>
        {note && <span className="text-xs text-amber">{note}</span>}
      </div>
      {children}
    </section>
  );
}
