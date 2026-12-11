import { useState } from "react";
import { Check, Copy, SquareTerminal } from "lucide-react";
import { Button } from "@/next/components/ui/button";

function CopyButton({ text }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  }
  return (
    // 不用 outline 樣式：它的 dark: 類別跟系統走，手動選主題時會配錯色。
    <Button variant="ghost" size="sm" className="ml-auto h-9 border bg-card text-[13px] text-primary" onClick={copy}>
      {copied ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
      {copied ? "已複製" : "複製"}
    </Button>
  );
}

// 提示詞與程式碼：保留原文不翻譯，附複製鈕。
export default function CodeBlock({ block }) {
  const isPrompt = block.type === "prompt";
  return (
    <figure className="r-code">
      <figcaption>
        {isPrompt && <SquareTerminal className="size-4 shrink-0" aria-hidden="true" />}
        <span className="r-code-label">{isPrompt ? "提示詞" : "程式碼"}</span>
        <span className="r-code-note">保留原文，不翻譯</span>
        <CopyButton text={block.text} />
      </figcaption>
      <pre>{block.text}</pre>
    </figure>
  );
}
