import { motion } from "motion/react";

// 分頁容器：一直掛著不卸載，各自捲動。
// 隱藏用 visibility 而不是 display:none，捲動位置才不會被瀏覽器丟掉。
export default function TabPanel({ active, label, children }) {
  return (
    <motion.section
      aria-label={label}
      inert={!active}
      initial={false}
      animate={
        active
          ? { opacity: 1, y: 0, visibility: "visible" }
          : { opacity: 0, y: 10, transitionEnd: { visibility: "hidden" } }
      }
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="absolute inset-0 overflow-x-hidden overflow-y-auto"
    >
      {children}
    </motion.section>
  );
}
