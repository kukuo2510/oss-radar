import { useEffect, useState } from "react";

// 後端閒置後要花最多約 70 秒喚醒：請求超過幾秒還沒回來就回傳 true，讓畫面說明原因。
export default function useSlow(active, delay = 4000) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!active) return undefined;
    const t = setTimeout(() => setSlow(true), delay);
    return () => {
      clearTimeout(t);
      setSlow(false);
    };
  }, [active, delay]);

  return slow;
}
