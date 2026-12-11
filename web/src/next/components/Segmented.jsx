import { ToggleGroup, ToggleGroupItem } from "@/next/components/ui/toggle-group";

// 單選的分段按鈕（篩選、清單狀態、閱讀主題共用）。
export default function Segmented({ label, options, value, onChange }) {
  return (
    <ToggleGroup
      type="single"
      aria-label={label}
      value={value}
      // 再點一次已選的項目時 Radix 會回傳空字串，這裡忽略，保持一定有選取。
      onValueChange={(next) => next && onChange(next)}
      className="w-full rounded-lg bg-muted p-1"
    >
      {options.map((o) => (
        <ToggleGroupItem
          key={o.key}
          value={o.key}
          className="h-10 flex-1 rounded-md! px-1 text-muted-foreground transition-transform active:scale-95 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground data-[state=on]:shadow-sm"
        >
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
