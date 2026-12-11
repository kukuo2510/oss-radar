import { useState } from "react";

// 用跟現有 App 不同的鍵，原型怎麼調都不會動到正式版的閱讀設定。
const KEY = "oss-radar-prototype-reader";
const DEFAULTS = { mode: "zh", theme: "auto", fontSize: 18 };

function load() {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || "{}") };
  } catch {
    return DEFAULTS;
  }
}

export default function useReaderPrefs() {
  const [prefs, setPrefs] = useState(load);

  function update(patch) {
    const next = { ...prefs, ...patch };
    setPrefs(next);
    try {
      localStorage.setItem(KEY, JSON.stringify(next));
    } catch {
      // 存不了就算了，下次用預設值
    }
  }

  return [prefs, update];
}
