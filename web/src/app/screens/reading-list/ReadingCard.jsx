import { motion } from "motion/react";
import { CircleAlert, Trash2 } from "lucide-react";
import OriginalLink from "@/next/components/OriginalLink";
import { Button } from "@/next/components/ui/button";
import CardFrame from "../../components/CardFrame";
import { READ_DONE, progressPct, statusText, timeAgo } from "./readingStatus";

const SOURCE_LABEL = { x: "X", arxiv: "arXiv" };

// 清單上的一篇文章。處理完成的點標題開啟；失敗的顯示原因與重試、移除，其他狀態可刪除。
export default function ReadingCard({ item, onOpen, onRetry, onRemove, onDelete }) {
  const title = item.title_zh || item.title || item.url;
  const meta = [SOURCE_LABEL[item.source] || "等待抓取", item.authors?.[0], timeAgo(item.created_at) + "加入"]
    .filter(Boolean)
    .join(" · ");

  return (
    <CardFrame className="wrap-anywhere">
      <p className="m-0 mb-1 font-mono text-xs text-muted-foreground">{meta}</p>
      <h2 className="font-sans text-base leading-snug font-semibold">
        {item.status === "ready" ? (
          <motion.button
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => onOpen(item.id)}
            className="block w-full text-left text-foreground"
          >
            {title}
          </motion.button>
        ) : (
          title
        )}
      </h2>
      {item.title_zh && item.title && <p className="m-0 mt-1 text-sm text-muted-foreground">{item.title}</p>}
      {item.one_line && <p className="m-0 mt-2 text-sm">{item.one_line}</p>}
      <OriginalLink url={item.url} />

      {item.status === "failed" ? (
        <div className="flex flex-wrap items-center gap-2">
          <p className="m-0 flex min-w-0 flex-1 basis-40 items-start gap-1.5 text-sm text-destructive">
            <CircleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{item.error || "處理失敗"}</span>
          </p>
          <Button variant="outline" className="h-11" onClick={() => onRetry(item.id)}>
            重試
          </Button>
          <Button variant="outline" className="h-11" onClick={() => onRemove(item.id)}>
            移除
          </Button>
        </div>
      ) : (
        <>
          <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            <div
              className={`h-full rounded-full ${item.read_progress >= READ_DONE ? "bg-amber" : "bg-primary"}`}
              style={{ width: `${progressPct(item)}%` }}
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <p className="m-0 text-xs text-muted-foreground">{statusText(item)}</p>
            <Button variant="ghost" className="size-11 shrink-0 text-muted-foreground" aria-label="刪除文章" onClick={() => onDelete(item)}>
              <Trash2 aria-hidden="true" />
            </Button>
          </div>
        </>
      )}
    </CardFrame>
  );
}
