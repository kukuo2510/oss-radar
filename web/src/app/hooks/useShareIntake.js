import { useEffect } from "react";
import { toast } from "sonner";
import { addReading } from "../../api";

// 手機「分享」到這個 PWA 時（manifest 的 share_target），網址會帶 ?url=…&text=…。
// X App 通常把連結放在 text 裡，所以兩個都看。
export function sharedText() {
  const params = new URLSearchParams(window.location.search);
  return [params.get("url"), params.get("text"), params.get("title")].filter(Boolean).join(" ");
}

// 開啟時若帶著分享內容就加入深讀清單。onSettled 不論成敗都會呼叫；
// 失敗時 onFailed 拿到分享內容裡的網址（沒有網址就給整段文字）和原因，讓使用者不必回原 App 重找。
export default function useShareIntake(onSettled, onFailed) {
  useEffect(() => {
    // 網址要在這裡現讀並立刻清掉：StrictMode 會把 effect 跑兩次，第二次讀到空的才不會重複送出。
    const shared = sharedText();
    if (!shared) return;
    window.history.replaceState(null, "", "/");
    addReading(shared)
      .then(() => toast("已加入深讀清單，雲端翻譯站每小時處理一次", { duration: 4000 }))
      .catch((e) => {
        toast(`沒有加入：${e.message}`, { duration: 4000 });
        onFailed({ url: shared.match(/https?:\/\/\S+/)?.[0] ?? shared, error: e.message });
      })
      .finally(onSettled);
  }, [onSettled, onFailed]);
}
