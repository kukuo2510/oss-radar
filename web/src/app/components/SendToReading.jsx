import { useState } from "react";
import { BookOpen, Check } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/next/components/ui/button";
import { addReading } from "../../api";
import useIsSent, { markSent } from "../hooks/useSentPapers";

// 論文卡片上的按鈕：看完簡介再決定要不要送去翻譯。
export default function SendToReading({ url }) {
  const sent = useIsSent(url);
  const [sending, setSending] = useState(false);

  async function send() {
    setSending(true);
    try {
      await addReading(url);
      markSent(url);
      toast("已加入深讀，翻好會出現在「待讀」", { duration: 4000 });
    } catch (e) {
      toast(`沒有加入：${e.message}`, { duration: 4000 });
    } finally {
      setSending(false);
    }
  }

  return (
    <Button variant="outline" className="h-11 self-start" disabled={sent || sending} onClick={send}>
      {sent ? <Check aria-hidden="true" /> : <BookOpen aria-hidden="true" />}
      {sent ? "已在深讀" : "送去翻譯"}
    </Button>
  );
}
