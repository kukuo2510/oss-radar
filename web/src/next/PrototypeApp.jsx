import { useState } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import { toast } from "sonner";
import { Toaster } from "@/next/components/ui/sonner";
import BottomNav, { TABS } from "./components/BottomNav";
import TabPanel from "./components/TabPanel";
import { PAPERS } from "./data/papers";
import useDeepReadList from "./hooks/useDeepReadList";
import usePaperRoute from "./hooks/usePaperRoute";
import DeepReadScreen from "./screens/DeepReadScreen";
import PaperScreen from "./screens/PaperScreen";
import PlaceholderScreen from "./screens/PlaceholderScreen";
import TodayScreen from "./screens/TodayScreen";

export default function PrototypeApp() {
  const [tab, setTab] = useState("today");
  const { paperId, open, close } = usePaperRoute();
  const { queue, add, addUrl, retry, remove, setProgress } = useDeepReadList();
  const paper = PAPERS[paperId];

  // 清單上的提示不帶進閱讀頁，避免蓋住內文和設定面板。
  function openPaper(id) {
    toast.dismiss();
    open(id);
  }

  const screens = {
    today: <TodayScreen queue={queue} onAdd={add} />,
    explore: <PlaceholderScreen title="探索" />,
    reading: <DeepReadScreen queue={queue} onOpen={openPaper} onAddUrl={addUrl} onRetry={retry} onRemove={remove} />,
    search: <PlaceholderScreen title="搜尋" />,
  };

  return (
    <MotionConfig reducedMotion="user">
      <div inert={!!paper} className="mx-auto flex h-svh max-w-[560px] flex-col overflow-hidden">
        <div className="relative flex-1">
          {TABS.map((t) => (
            <TabPanel key={t.key} active={tab === t.key} label={t.label}>
              {screens[t.key]}
            </TabPanel>
          ))}
        </div>
        <BottomNav tab={tab} onChange={setTab} />
      </div>

      <AnimatePresence>
        {paper && (
          <PaperScreen
            key={paper.id}
            paper={paper}
            progress={queue.find((it) => it.paperId === paper.id)?.progress ?? 0}
            onProgress={(p) => setProgress(paper.id, p)}
            onBack={close}
          />
        )}
      </AnimatePresence>
      {/* 放在底部導覽上方，才不會蓋住頁首和分段按鈕。 */}
      <Toaster position="bottom-center" offset={{ bottom: 88 }} mobileOffset={{ bottom: 88 }} />
    </MotionConfig>
  );
}
