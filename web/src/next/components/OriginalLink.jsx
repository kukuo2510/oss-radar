import { ExternalLink } from "lucide-react";

// 每張卡片都附原始連結：顯示去掉 https:// 的網址，另開分頁。
export default function OriginalLink({ url }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="flex min-h-11 min-w-0 items-center gap-1 font-mono text-xs text-primary"
    >
      <span className="truncate">{url.replace(/^https?:\/\//, "")}</span>
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}
