import { cn } from "cn";

// 單選分段按鈕。用 button + aria-pressed（不用 ToggleGroup：它的單選項目是 radio 角色）。
export default function SegmentedButtons({ label, options, value, onChange }) {
  return (
    <div role="group" aria-label={label} className="flex w-full gap-1 rounded-lg bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={cn(
            "h-10 flex-1 rounded-md px-1 text-sm font-medium transition-transform active:scale-95",
            value === o.key ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
