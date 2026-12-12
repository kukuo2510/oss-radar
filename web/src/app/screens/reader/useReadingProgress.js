import { useCallback, useEffect, useRef } from "react";
import { useMotionValue, useReducedMotion } from "motion/react";
import { saveReadingProgress } from "../../../api";

const SAVE_DELAY = 1500; // 停止捲動這麼久才存進度，不會每滑一下就打一次 API
const READ_DONE = 0.98; // 讀到這裡以上算讀完，下次從頭開始

// 閱讀頁的捲動：開啟時回到上次位置、停下來後存進度、離開前補送、跳到指定段落。
export default function useReadingProgress(id, item, onSaved) {
  const ref = useRef(null);
  const progress = useMotionValue(0);
  const pending = useRef(null);
  const timer = useRef(null);
  const restored = useRef(false);
  const reachedEnd = useRef(false); // 這次開啟有沒有讀到底
  const saved = useRef(onSaved);
  const reduced = useReducedMotion();

  useEffect(() => {
    saved.current = onSaved;
  });

  // 把還沒送出的進度送掉；沒有就什麼都不做，所以返回與卸載各呼叫一次也只會送一筆。
  const flush = useCallback((keepalive = false) => {
    clearTimeout(timer.current);
    const value = pending.current;
    if (value === null) return;
    pending.current = null;
    saveReadingProgress(id, value, { keepalive })
      .then(() => saved.current?.())
      .catch(() => {});
  }, [id]);

  // 系統返回鍵造成的卸載不會經過返回鈕，離開時補送。
  useEffect(() => () => flush(), [flush]);

  // 切到別的 App 或關掉分頁時不會卸載，要另外補送（帶 keepalive，讓頁面關掉後請求仍能送完）。
  useEffect(() => {
    const onHide = () => document.visibilityState === "hidden" && flush(true);
    const onPageHide = () => flush(true);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("pagehide", onPageHide);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("pagehide", onPageHide);
    };
  }, [flush]);

  // 打開時捲回上次讀到的位置（只做一次）。
  useEffect(() => {
    const el = ref.current;
    if (!item || !el || restored.current) return;
    restored.current = true;
    const target = item.read_progress < READ_DONE ? item.read_progress : 0;
    requestAnimationFrame(() => {
      el.scrollTop = target * (el.scrollHeight - el.clientHeight);
    });
  }, [item]);

  function onScroll() {
    const el = ref.current;
    const max = el.scrollHeight - el.clientHeight;
    const value = max > 0 ? Math.min(1, Math.max(0, el.scrollTop / max)) : 1;
    progress.set(value);
    // 讀到底之後往回翻（例如點文末重點看原段落）仍算讀完；進度條照實際位置顯示。
    if (value >= READ_DONE) reachedEnd.current = true;
    pending.current = reachedEnd.current ? Math.max(value, READ_DONE) : value;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => flush(), SAVE_DELAY);
  }

  // 捲到指定段落並閃一下。只捲閱讀頁自己的容器（scrollIntoView 會連外層一起捲）。
  function jumpTo(blockId) {
    const el = ref.current;
    const target = el?.querySelector(`#${CSS.escape(`blk-${blockId}`)}`);
    if (!target) return;
    const top = target.getBoundingClientRect().top - el.getBoundingClientRect().top + el.scrollTop - 16;
    el.scrollTo({ top, behavior: reduced ? "auto" : "smooth" });
    target.classList.remove("r-flash");
    void target.offsetWidth; // 重新觸發閃爍動畫
    target.classList.add("r-flash");
  }

  return { ref, progress, onScroll, flush, jumpTo };
}
