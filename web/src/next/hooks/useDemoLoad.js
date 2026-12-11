import { useCallback, useEffect, useState } from "react";

const DURATION = { loading: 700, waking: 4000 };

// 假裝在載入資料，用來展示骨架畫面與「伺服器喚醒中」的狀態。
export default function useDemoLoad() {
  const [phase, setPhase] = useState("loading");

  useEffect(() => {
    if (phase === "ready") return undefined;
    const t = setTimeout(() => setPhase("ready"), DURATION[phase]);
    return () => clearTimeout(t);
  }, [phase]);

  const wake = useCallback(() => setPhase("waking"), []);

  return { phase, wake };
}
