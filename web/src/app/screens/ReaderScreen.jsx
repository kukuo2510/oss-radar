// 閱讀頁（舊版 components/Reader.jsx）。資料直接呼叫 src/api.js（getReading、saveReadingProgress）。
// props:
//   id                       文章 id（App 以它當 key，換文章會重新掛載）。
//   onBack(): void           返回清單。連點防護與 history 都在外殼，這裡直接呼叫即可。
//   onProgressSaved(): void  進度 PATCH 成功後呼叫，讓清單重新載入。
// 進度：1500ms 防抖；按返回時先送出未送的進度再呼叫 onBack，系統返回造成的卸載也會送。
// 子元件、進度邏輯與樣式放在 screens/reader/。
import { useState } from "react";
import { motion } from "motion/react";
import { MODES, loadSettings, saveSettings } from "../../components/reader/readerSettings";
import ArticleBody from "./reader/ArticleBody";
import ArticleMeta from "./reader/ArticleMeta";
import Credit from "./reader/Credit";
import { MathEnabled } from "./reader/mathContext";
import ReaderHeader from "./reader/ReaderHeader";
import SegmentedButtons from "./reader/SegmentedButtons";
import SummaryList from "./reader/SummaryList";
import useReading from "./reader/useReading";
import useReadingProgress from "./reader/useReadingProgress";
import "./reader/theme.css";
import "./reader/prose.css";

function StateMessage({ error, children }) {
  return (
    <p className={`m-0 px-5 py-10 text-center text-sm ${error ? "text-destructive" : "text-muted-foreground"}`}>
      {children}
    </p>
  );
}

export default function ReaderScreen({ id, onBack, onProgressSaved }) {
  const { item, error } = useReading(id);
  const [settings, setSettings] = useState(loadSettings);
  const { ref, progress, onScroll, flush, jumpTo } = useReadingProgress(id, item, onProgressSaved);
  const doc = item?.doc;
  const translation = item?.translation;

  function update(patch) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  function back() {
    flush();
    onBack();
  }

  return (
    <motion.div
      data-theme={settings.theme}
      style={{ "--read-size": `${settings.fontSize}px` }}
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-0 z-40 mx-auto flex max-w-[720px] flex-col bg-card text-foreground"
    >
      <ReaderHeader item={item} progress={progress} settings={settings} onSettings={update} onBack={back} />

      <main ref={ref} onScroll={onScroll} className="flex-1 overflow-x-hidden overflow-y-auto">
        {error && <StateMessage error>載入失敗：{error}</StateMessage>}
        {!item && !error && <StateMessage>載入中…</StateMessage>}
        {item && !doc && <StateMessage>這篇還在處理中，翻譯完成後就能閱讀。</StateMessage>}

        {doc && (
          <MathEnabled.Provider value={doc.source === "arxiv"}>
            <article className="r-article flex flex-col gap-[18px] px-[22px] pt-[22px] pb-[calc(40px+env(safe-area-inset-bottom,0px))]">
              <ArticleMeta doc={doc} translation={translation} />
              <SegmentedButtons label="閱讀模式" options={MODES} value={settings.mode} onChange={(mode) => update({ mode })} />
              {settings.mode === "zh" && <p className="-mt-2 mb-0 text-xs text-muted-foreground">點任一段落可展開該段原文。</p>}
              <ArticleBody blocks={doc.blocks || []} translation={translation} mode={settings.mode} />
              <SummaryList summary={translation?.summary} onJump={jumpTo} />
              <Credit doc={doc} translation={translation} />
            </article>
          </MathEnabled.Provider>
        )}
      </main>
    </motion.div>
  );
}
