// 待讀／處理中／已讀的切換。要用 tab 角色（Radix ToggleGroup 是 radio），所以不用共用的 Segmented。
export default function StatusTabs({ options, value, onChange }) {
  return (
    <div role="tablist" aria-label="深讀狀態" className="flex w-full gap-1 rounded-lg bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          role="tab"
          aria-selected={value === o.key}
          onClick={() => onChange(o.key)}
          className="h-10 flex-1 rounded-md px-1 text-sm font-medium text-muted-foreground transition-transform active:scale-95 aria-selected:bg-primary aria-selected:text-primary-foreground aria-selected:shadow-sm"
        >
          {o.label} <span className="font-mono">{o.count}</span>
        </button>
      ))}
    </div>
  );
}
