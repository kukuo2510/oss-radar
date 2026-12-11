import { useCallback, useEffect, useRef, useState } from "react";

// 閱讀頁用瀏覽器歷史紀錄開關，返回鍵／手勢會回到清單而不是離開網站。
export default function usePaperRoute() {
  const [paperId, setPaperId] = useState(() => window.history.state?.protoPaper ?? null);
  const opener = useRef(null);
  const closing = useRef(false);

  useEffect(() => {
    const onPop = (e) => {
      closing.current = false;
      setPaperId(e.state?.protoPaper ?? null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // 返回清單後把焦點還給原本點的按鈕（不捲動畫面）。
  useEffect(() => {
    if (!paperId) opener.current?.focus({ preventScroll: true });
  }, [paperId]);

  const open = useCallback((id) => {
    opener.current = document.activeElement;
    window.history.pushState({ protoPaper: id }, "");
    setPaperId(id);
  }, []);

  // history.back() 是非同步的，關閉動畫期間按鈕也還在：連點兩下會多退一頁、離開網站。
  const close = useCallback(() => {
    if (closing.current || !window.history.state?.protoPaper) return;
    closing.current = true;
    window.history.back();
  }, []);

  return { paperId, open, close };
}
