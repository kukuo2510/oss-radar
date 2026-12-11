// 翻譯站狀態。原型固定顯示在線。
export default function WorkerCard() {
  return (
    <div className="flex items-center gap-3 rounded-xl border bg-card p-3">
      <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-hidden="true" />
      <p className="m-0 min-w-0 text-sm">
        <strong className="block">翻譯站在線</strong>
        <span className="text-xs text-muted-foreground">雲端 · 示意模型 · 12 分鐘前回報</span>
      </p>
    </div>
  );
}
