import { ExternalLink } from "lucide-react";
import { formatDate } from "../../../components/reader/readerSettings";

function SourceLink({ url, prefix = "" }) {
  return (
    <a href={url} target="_blank" rel="noreferrer" className="flex min-h-11 items-center gap-1 font-mono text-xs text-primary">
      <span className="min-w-0 break-all">
        {prefix}
        {url.replace(/^https?:\/\//, "")}
      </span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}

// 文末出處：原標題、作者、原文與分享來源連結、翻譯聲明。
export default function Credit({ doc, translation }) {
  const total = (doc.blocks || []).filter((b) => b.translate).length;
  const okCount = Object.values(translation?.blocks || {}).filter((b) => b.status === "ok").length;

  return (
    <aside className="mt-3 flex flex-col gap-2 rounded-xl border p-3.5">
      <span className="text-xs font-semibold tracking-wide text-muted-foreground">出處</span>
      <span className="r-credit-title">{doc.title}</span>
      <span className="text-xs leading-relaxed text-muted-foreground">
        {[doc.authors?.join("、"), formatDate(doc.published_at)].filter(Boolean).join(" · ")}
      </span>
      <SourceLink url={doc.url} />
      {doc.shared_url && <SourceLink url={doc.shared_url} prefix="分享來源：" />}
      <span className="text-xs leading-relaxed text-muted-foreground">
        翻譯由 AI 模型產生、僅供個人閱讀，可能有誤（{okCount}/{total} 段通過自動檢查）；著作權屬原作者。
      </span>
    </aside>
  );
}
