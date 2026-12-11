// 載入中、空清單、錯誤等整塊的狀態訊息。children 放文字與（可省略的）按鈕。
export default function StateMessage({ tone = "plain", children, ...props }) {
  return (
    <div
      className={`flex flex-col items-center gap-3 rounded-xl border border-dashed p-6 text-center text-sm ${
        tone === "error" ? "text-destructive" : "text-muted-foreground"
      }`}
      {...props}
    >
      {children}
    </div>
  );
}
