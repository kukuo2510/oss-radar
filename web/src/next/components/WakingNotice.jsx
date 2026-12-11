import { LoaderCircle } from "lucide-react";

export default function WakingNotice() {
  return (
    <div role="status" className="flex items-start gap-3 rounded-xl border border-amber bg-card p-4">
      <LoaderCircle className="mt-0.5 size-5 shrink-0 animate-spin text-amber" aria-hidden="true" />
      <p className="m-0 text-sm">
        <strong className="block">伺服器喚醒中</strong>
        <span className="text-muted-foreground">閒置一陣子後第一次開啟大約要一分鐘，之後就很快。</span>
      </p>
    </div>
  );
}
