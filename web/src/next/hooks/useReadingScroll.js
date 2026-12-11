import { useEffect, useLayoutEffect, useRef } from "react";
import { READ_DONE } from "../components/PaperCard";

// 閱讀頁的捲動：開啟時回到上次位置、停下來後回報進度、跳到指定段落。
export default function useReadingScroll(initial, onSave) {
  const ref = useRef(null);
  const start = useRef(initial);
  const pending = useRef(null);
  const timer = useRef(null);
  const save = useRef(onSave);

  useEffect(() => {
    save.current = onSave;
  });

  useLayoutEffect(() => {
    const el = ref.current;
    if (start.current < READ_DONE) el.scrollTop = start.current * (el.scrollHeight - el.clientHeight);
  }, []);

  function flush() {
    clearTimeout(timer.current);
    if (pending.current !== null) save.current(pending.current);
    pending.current = null;
  }

  // 返回得很快、計時器還沒到時，離開前補存一次。
  useEffect(() => flush, []);

  function onScroll() {
    const el = ref.current;
    const max = el.scrollHeight - el.clientHeight;
    pending.current = max > 0 ? Math.min(1, el.scrollTop / max) : 1;
    clearTimeout(timer.current);
    timer.current = setTimeout(flush, 400);
  }

  // 只捲閱讀頁自己的容器（scrollIntoView 會連外層一起捲）。
  function jumpTo(id, behavior) {
    const el = ref.current;
    const target = el.querySelector(`#blk-${id}`);
    if (!target) return;
    const top = target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 16;
    el.scrollTo({ top, behavior });
  }

  return { ref, onScroll, jumpTo };
}
