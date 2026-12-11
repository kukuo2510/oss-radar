export default function ScreenHeader({ eyebrow, title, action }) {
  return (
    <header className="flex items-end justify-between gap-3 px-4 pt-[calc(18px+env(safe-area-inset-top,0px))] pb-3">
      <div className="min-w-0">
        <p className="m-0 font-mono text-xs tracking-wide text-muted-foreground">{eyebrow}</p>
        <h1 className="font-heading text-[26px] leading-tight font-bold">{title}</h1>
      </div>
      {action}
    </header>
  );
}
