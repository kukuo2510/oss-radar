import { Type } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/next/components/ui/sheet";
import { Slider } from "@/next/components/ui/slider";
import Segmented from "../Segmented";

const THEMES = [
  { key: "auto", label: "系統" },
  { key: "light", label: "淺色" },
  { key: "dark", label: "深色" },
  { key: "soft", label: "柔光" },
];

// 字級與主題，從底部滑出。Sheet 掛在 body 上，所以要自己帶 data-theme 才會跟閱讀頁同色。
export default function ReaderSettings({ prefs, onChange }) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" className="size-11" aria-label="字級與主題">
          <Type className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        data-theme={prefs.theme}
        className="mx-auto max-w-[720px] rounded-t-xl bg-card pb-[calc(20px+env(safe-area-inset-bottom,0px))] text-foreground"
      >
        <SheetHeader>
          <SheetTitle>閱讀設定</SheetTitle>
          <SheetDescription>只存在這台裝置。</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4">
          <Segmented label="閱讀主題" options={THEMES} value={prefs.theme} onChange={(theme) => onChange({ theme })} />
          <div className="flex items-center gap-4">
            <span className="shrink-0 text-sm">字級</span>
            <Slider
              thumbLabel="字級"
              min={16}
              max={22}
              step={1}
              value={[prefs.fontSize]}
              onValueChange={([fontSize]) => onChange({ fontSize })}
              className="h-11"
            />
            <span className="w-10 font-mono text-sm">{prefs.fontSize}px</span>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
