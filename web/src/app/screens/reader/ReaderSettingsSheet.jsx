import { Type } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/next/components/ui/sheet";
import { THEMES } from "../../../components/reader/readerSettings";
import SegmentedButtons from "./SegmentedButtons";

// 字級與主題，從底部滑出。
// - Sheet 掛在 body 上，不在閱讀頁的 data-theme 範圍內，所以自己帶 data-theme。
// - 非 modal：不蓋遮罩，改主題和字級時看得到內文；背後的閱讀頁仍在可及性樹裡。
export default function ReaderSettingsSheet({ settings, onChange }) {
  return (
    <Sheet modal={false}>
      <SheetTrigger asChild>
        <Button variant="ghost" className="size-11" aria-label="字級與主題">
          <Type className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent
        side="bottom"
        data-theme={settings.theme}
        className="mx-auto max-w-[720px] rounded-t-xl border bg-card pb-[calc(20px+env(safe-area-inset-bottom,0px))] text-foreground"
      >
        <SheetHeader>
          <SheetTitle>閱讀設定</SheetTitle>
          <SheetDescription>只存在這台裝置。</SheetDescription>
        </SheetHeader>
        <div className="flex flex-col gap-5 px-4">
          <SegmentedButtons
            label="閱讀主題"
            options={THEMES}
            value={settings.theme}
            onChange={(theme) => onChange({ theme })}
          />
          <label className="flex items-center gap-4">
            <span className="shrink-0 text-sm">字級</span>
            {/* 用原生 range：鍵盤、觸控、無障礙都內建，顏色跟著主題。 */}
            <input
              type="range"
              min="16"
              max="22"
              step="1"
              value={settings.fontSize}
              onChange={(e) => onChange({ fontSize: Number(e.target.value) })}
              className="h-11 min-w-0 flex-1 accent-primary"
            />
            <span className="w-10 font-mono text-sm">{settings.fontSize}px</span>
          </label>
        </div>
      </SheetContent>
    </Sheet>
  );
}
