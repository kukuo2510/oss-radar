import { motion } from "motion/react";

// 分頁容器（也是各畫面的捲動容器）。
// 和原型的差別：停用的分頁「立刻」隱藏，不等淡出，畫面上不會同時有兩個分頁的按鈕或卡片。
// 用 visibility 而不是 display:none，捲動位置才不會被瀏覽器丟掉。
export default function TabPanel({ active, label, children }) {
  return (
    <motion.section
      aria-label={label}
      inert={!active}
      initial={false}
      animate={active ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
      transition={{ duration: active ? 0.2 : 0, ease: "easeOut" }}
      className={`absolute inset-0 overflow-x-hidden overflow-y-auto ${active ? "" : "invisible"}`}
    >
      {children}
    </motion.section>
  );
}
