import { ExternalLink } from "lucide-react";

// 每張卡片都附原始連結（使用者明確要求）：顯示去掉 https:// 的完整網址，點了另開分頁。
function displayUrl(url) {
  return url.replace(/^https?:\/\//, "").replace(/\/$/, "");
}

export default function SourceLink({ url }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className="inline-flex min-h-11 max-w-full items-center gap-1 self-start font-mono text-xs break-all text-primary"
    >
      {displayUrl(url)}
      <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
    </a>
  );
}
