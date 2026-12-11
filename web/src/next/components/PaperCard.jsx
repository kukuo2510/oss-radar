import { motion } from "motion/react";
import { Button } from "@/next/components/ui/button";
import OriginalLink from "./OriginalLink";

export const READ_DONE = 0.98;

function statusText({ status, progress }) {
  if (status === "working") return "排隊中 · 等翻譯站處理";
  if (progress >= READ_DONE) return "已讀完";
  return progress > 0.01 ? `已讀 ${Math.round(progress * 100)}%` : "翻譯完成 · 尚未開始";
}

// 深讀清單的卡片：可閱讀的點標題區開啟，下面是閱讀進度。
export default function PaperCard({ paper, item, onOpen, onRetry, onRemove }) {
  const ready = item.status === "ready";
  const heading = (
    <>
      <span className="block text-base leading-snug font-semibold">{paper.titleZh}</span>
      <span className="mt-1 block text-sm text-muted-foreground">{paper.title}</span>
    </>
  );

  return (
    <article className="rounded-xl border bg-card p-4">
      <h2 className="font-sans">
        {ready ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpen(paper.id)}
            className="block w-full text-left text-foreground"
          >
            {heading}
          </motion.button>
        ) : (
          heading
        )}
      </h2>
      <OriginalLink url={paper.url} />
      {item.status === "failed" ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="m-0 flex-1 text-sm text-destructive">{item.error}</p>
          <Button variant="outline" className="h-11" onClick={() => onRetry(item.paperId)}>
            重試
          </Button>
          <Button variant="outline" className="h-11" onClick={() => onRemove(item.paperId)}>
            移除
          </Button>
        </div>
      ) : (
        <>
      <div
        role="progressbar"
        aria-label="閱讀進度"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(item.progress * 100)}
        className="h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={`h-full rounded-full ${item.progress >= READ_DONE ? "bg-amber" : "bg-primary"}`}
          style={{ width: `${item.progress * 100}%` }}
        />
      </div>
      <p className="m-0 mt-2 text-xs text-muted-foreground">{statusText(item)}</p>
        </>
      )}
    </article>
  );
}
