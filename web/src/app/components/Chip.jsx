import { Button } from "@/next/components/ui/button";

// 圓角小按鈕（標籤、主題）。pressed 有給值時是可選取的開關。
export default function Chip({ pressed, children, ...props }) {
  return (
    <Button
      type="button"
      variant={pressed ? "default" : "outline"}
      className="h-10 shrink-0 rounded-full px-3"
      aria-pressed={pressed}
      {...props}
    >
      {children}
    </Button>
  );
}
