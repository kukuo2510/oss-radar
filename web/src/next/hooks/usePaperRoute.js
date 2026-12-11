import { useCallback, useEffect, useRef, useState } from "react";

// 閱讀頁用瀏覽器歷史紀錄開關，返回鍵／手勢會回到清單而不是離開網站。
export default function usePaperRoute() {
  const [paperId, setPaperId] = useState(() => window.history.state?.protoPaper ?? null);
  const opener = useRef(null);

  useEffect(() => {
    const onPop = (e) => setPaperId(e.state?.protoPaper ?? null);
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

  const close = useCallback(() => window.history.back(), []);

  return { paperId, open, close };
}
