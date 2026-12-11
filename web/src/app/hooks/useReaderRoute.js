import { useCallback, useEffect, useRef, useState } from "react";

// 閱讀頁用瀏覽器歷史紀錄開啟，Android 的返回鍵／手勢才會回到清單，而不是直接離開 App。
// 重整頁面不還原閱讀頁（和舊版一樣，一律從清單開始）。
export default function useReaderRoute() {
  const [readingId, setReadingId] = useState(null);
  const closing = useRef(false);
  const opener = useRef(null);

  useEffect(() => {
    const onPop = () => {
      closing.current = false;
      setReadingId(null);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  // 返回清單後把焦點還給原本點的按鈕（不捲動畫面）。
  useEffect(() => {
    if (!readingId) opener.current?.focus({ preventScroll: true });
  }, [readingId]);

  const open = useCallback((id) => {
    opener.current = document.activeElement;
    closing.current = false;
    window.history.pushState({ reading: id }, "");
    setReadingId(id);
  }, []);

  // history.back() 是非同步的，連點兩下返回會多退一頁、離開網站，所以用旗標擋掉第二下。
  const close = useCallback(() => {
    if (closing.current) return;
    if (window.history.state?.reading) {
      closing.current = true;
      window.history.back();
    } else {
      setReadingId(null);
    }
  }, []);

  return { readingId, open, close };
}
