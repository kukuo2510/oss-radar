import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, MotionConfig } from "motion/react";
import { toast } from "sonner";
import BottomNav, { TABS } from "@/next/components/BottomNav";
import { Toaster } from "@/next/components/ui/sonner";
import TabPanel from "./components/TabPanel";
import useReaderRoute from "./hooks/useReaderRoute";
import useShareIntake, { sharedText } from "./hooks/useShareIntake";
import useTabs from "./hooks/useTabs";
import ExploreScreen from "./screens/ExploreScreen";
import ReaderScreen from "./screens/ReaderScreen";
import ReadingListScreen from "./screens/ReadingListScreen";
import SearchScreen from "./screens/SearchScreen";
import TodayScreen from "./screens/TodayScreen";

// 外殼：分頁、底部導覽、閱讀頁的開關、分享接收、提示。各畫面的內容與資料在 screens/ 裡。
export default function App() {
  // 從分享進來就直接開在「深讀」分頁。
  const { tab, visited, change } = useTabs(() => (sharedText() ? "reading" : "today"));
  const { readingId, open, close } = useReaderRoute();
  // 深讀清單要重新載入時加一。
  const [listVersion, setListVersion] = useState(0);
  const reloadList = useCallback(() => setListVersion((v) => v + 1), []);
  // 分享加入失敗的內容，交給清單的「貼上網址」欄。
  const [failedShare, setFailedShare] = useState(null);
  useShareIntake(reloadList, setFailedShare);

  // 離開閱讀頁（返回鈕或系統返回）就更新清單上的進度。
  const wasReading = useRef(false);
  useEffect(() => {
    if (readingId) wasReading.current = true;
    else if (wasReading.current) {
      wasReading.current = false;
      reloadList();
    }
  }, [readingId, reloadList]);

  function changeTab(key) {
    // 回到開過的深讀分頁時重新抓清單（第一次開由畫面掛載時自己抓）。
    if (key === "reading" && tab !== "reading" && visited.has("reading")) reloadList();
    change(key);
  }

  // 清單上的提示不帶進閱讀頁，避免蓋住內文和設定面板。
  function openReading(id) {
    toast.dismiss();
    open(id);
  }

  const isActive = (key) => tab === key && !readingId;
  const screens = {
    today: <TodayScreen active={isActive("today")} />,
    explore: <ExploreScreen active={isActive("explore")} />,
    reading: (
      <ReadingListScreen
        active={isActive("reading")}
        listVersion={listVersion}
        failedShare={failedShare}
        onOpen={openReading}
      />
    ),
    search: <SearchScreen active={isActive("search")} />,
  };

  return (
    <MotionConfig reducedMotion="user">
      {/* 閱讀頁蓋在上面時，底下的畫面不可操作、也不出現在可及性樹裡。 */}
      <div
        inert={!!readingId}
        aria-hidden={readingId ? true : undefined}
        className="mx-auto flex h-svh max-w-[560px] flex-col overflow-hidden"
      >
        <div className="relative flex-1">
          {TABS.filter((t) => visited.has(t.key)).map((t) => (
            <TabPanel key={t.key} active={tab === t.key} label={t.label}>
              {screens[t.key]}
            </TabPanel>
          ))}
        </div>
        <BottomNav tab={tab} onChange={changeTab} />
      </div>

      <AnimatePresence>
        {readingId && (
          <ReaderScreen key={readingId} id={readingId} onBack={close} onProgressSaved={reloadList} />
        )}
      </AnimatePresence>
      {/* 放在底部導覽上方，才不會蓋住按鈕。 */}
      <Toaster position="bottom-center" offset={{ bottom: 88 }} mobileOffset={{ bottom: 88 }} />
    </MotionConfig>
  );
}
