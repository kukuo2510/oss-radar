import { ArrowLeft, ExternalLink } from "lucide-react";
import { motion } from "motion/react";
import { Button } from "@/next/components/ui/button";
import ReaderSettingsSheet from "./ReaderSettingsSheet";

// 頂端：閱讀進度條、返回、標題、字級與主題、原文連結。
export default function ReaderHeader({ item, progress, settings, onSettings, onBack }) {
  return (
    <>
      <div className="h-[3px] shrink-0 bg-border" aria-hidden="true">
        <motion.div className="h-full origin-left bg-amber" style={{ scaleX: progress }} />
      </div>
      <header className="flex shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top,0px)]">
        <Button variant="ghost" className="size-11" aria-label="返回深讀清單" onClick={onBack} autoFocus>
          <ArrowLeft className="size-5" aria-hidden="true" />
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
          {item?.title_zh || item?.title || ""}
        </span>
        <ReaderSettingsSheet settings={settings} onChange={onSettings} />
        {item && (
          <a
            className="inline-flex min-h-11 items-center gap-1 px-2.5 text-[13px] font-medium text-primary"
            href={item.url}
            target="_blank"
            rel="noreferrer"
          >
            原文
            <ExternalLink className="size-4" aria-hidden="true" />
          </a>
        )}
      </header>
    </>
  );
}
