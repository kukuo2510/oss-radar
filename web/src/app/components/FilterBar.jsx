// 單選的分段按鈕。刻意用一般按鈕＋aria-pressed（原型的 Segmented 會變成 radio，輔助工具的說法不同）。
export default function FilterBar({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex w-full gap-1 rounded-lg bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className="h-10 flex-1 rounded-md px-1 text-sm font-medium whitespace-nowrap text-muted-foreground transition-transform active:scale-95 aria-pressed:bg-primary aria-pressed:text-primary-foreground aria-pressed:shadow-sm"
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
