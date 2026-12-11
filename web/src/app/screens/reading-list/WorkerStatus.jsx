import { Monitor } from "lucide-react";
import { timeAgo } from "./readingStatus";

// 翻譯站狀態卡。worker 是 GET /reading/worker 的回應（還沒載入時為 null）。
export default function WorkerStatus({ worker }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
      <Monitor className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
      <p className="m-0 min-w-0 flex-1 text-sm">
        <strong className="block">{worker?.online ? "翻譯站在線" : "翻譯站離線"}</strong>
        <span className="text-xs text-muted-foreground">
          {worker?.last_seen
            ? `雲端 · ${worker.model} · ${timeAgo(worker.last_seen)}回報`
            : "還沒有回報過，雲端翻譯站每小時執行一次"}
        </span>
      </p>
      <span
        className={`size-2.5 shrink-0 rounded-full ${worker?.online ? "bg-primary" : "bg-muted-foreground/40"}`}
        aria-hidden="true"
      />
    </div>
  );
}
