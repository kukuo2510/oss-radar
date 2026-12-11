// 「全部／我的領域」切換。
export default function ViewTabs({ label, views, value, onChange }) {
  return (
    <div role="tablist" aria-label={label} className="flex gap-1 border-b">
      {views.map((v) => (
        <button
          key={v.key}
          type="button"
          role="tab"
          aria-selected={value === v.key}
          onClick={() => onChange(v.key)}
          className="-mb-px h-11 flex-1 border-b-2 border-transparent font-heading text-base text-muted-foreground transition-colors aria-selected:border-primary aria-selected:font-bold aria-selected:text-foreground"
        >
          {v.label}
        </button>
      ))}
    </div>
  );
}
