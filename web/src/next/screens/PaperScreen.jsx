import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/next/components/ui/button";
import OriginalLink from "../components/OriginalLink";
import PaperBody from "../components/reader/PaperBody";
import ReaderSettings from "../components/reader/ReaderSettings";
import SummaryGrid from "../components/reader/SummaryGrid";
import Segmented from "../components/Segmented";
import useReaderPrefs from "../hooks/useReaderPrefs";
import useReadingScroll from "../hooks/useReadingScroll";

const MODES = [
  { key: "zh", label: "中文" },
  { key: "both", label: "對照" },
  { key: "en", label: "原文" },
];

// 論文閱讀頁：疊在清單上面，清單維持原狀，返回時自然停在原本的位置。
export default function PaperScreen({ paper, progress, onProgress, onBack }) {
  const [prefs, setPrefs] = useReaderPrefs();
  const [highlight, setHighlight] = useState(null);
  const { ref: scrollRef, onScroll, jumpTo } = useReadingScroll(progress, onProgress);
  const reduced = useReducedMotion();

  useEffect(() => {
    if (!highlight) return undefined;
    const t = setTimeout(() => setHighlight(null), 2000);
    return () => clearTimeout(t);
  }, [highlight]);

  function jump(blockId) {
    jumpTo(blockId, reduced ? "auto" : "smooth");
    setHighlight(blockId);
  }

  return (
    <motion.div
      data-theme={prefs.theme}
      style={{ "--read-size": `${prefs.fontSize}px` }}
      initial={{ opacity: 0, x: 32 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: 32 }}
      transition={{ duration: 0.22, ease: "easeOut" }}
      className="fixed inset-0 z-40 mx-auto flex max-w-[720px] flex-col bg-card text-foreground"
    >
      <header className="flex shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top,0px)]">
        <Button variant="ghost" className="size-11" aria-label="返回" onClick={onBack} autoFocus>
          <ArrowLeft className="size-5" aria-hidden="true" />
        </Button>
        <span className="min-w-0 flex-1 truncate text-sm text-muted-foreground">{paper.titleZh}</span>
        <ReaderSettings prefs={prefs} onChange={setPrefs} />
      </header>

      <main ref={scrollRef} onScroll={onScroll}className="flex-1 overflow-x-hidden overflow-y-auto">
        <article className="px-5 pt-5 pb-[calc(48px+env(safe-area-inset-bottom,0px))]">
          <p className="m-0 font-mono text-xs text-muted-foreground">
            {paper.authors} · 約 {paper.minutes} 分鐘
          </p>
          <h1 className="mt-2 font-serif text-2xl leading-normal font-bold">{paper.titleZh}</h1>
          <p className="m-0 mt-1 text-sm text-muted-foreground">{paper.title}</p>
          <OriginalLink url={paper.url} />
          <SummaryGrid cells={paper.summary} onJump={jump} />
          <Segmented label="閱讀模式" options={MODES} value={prefs.mode} onChange={(mode) => setPrefs({ mode })} />
          {prefs.mode === "zh" && <p className="m-0 mt-2 text-xs text-muted-foreground">點任一段落可展開該段原文。</p>}
          <PaperBody blocks={paper.blocks} highlight={highlight} mode={prefs.mode} cells={paper.summary} />
          <p className="mt-8 border-t pt-4 text-xs text-muted-foreground">這是原型示意用的虛構論文與翻譯。</p>
        </article>
      </main>
    </motion.div>
  );
}
