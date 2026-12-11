import { motion } from "motion/react";
import { BookOpen, Compass, Radar, Search } from "lucide-react";

export const TABS = [
  { key: "today", label: "今日", Icon: Radar },
  { key: "explore", label: "探索", Icon: Compass },
  { key: "reading", label: "深讀", Icon: BookOpen },
  { key: "search", label: "搜尋", Icon: Search },
];

export default function BottomNav({ tab, onChange }) {
  return (
    <nav
      aria-label="主要導覽"
      className="grid shrink-0 grid-cols-4 border-t bg-card px-2 pt-1.5 pb-[calc(10px+env(safe-area-inset-bottom,0px))]"
    >
      {TABS.map(({ key, label, Icon }) => (
        <motion.button
          key={key}
          type="button"
          whileTap={{ scale: 0.92 }}
          aria-current={tab === key ? "page" : undefined}
          onClick={() => onChange(key)}
          className="relative flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-lg text-xs text-muted-foreground aria-[current=page]:font-semibold aria-[current=page]:text-primary"
        >
          {tab === key && <motion.span layoutId="nav-pill" className="absolute inset-x-3 inset-y-0 rounded-lg bg-muted" />}
          <Icon className="relative size-5" aria-hidden="true" />
          <span className="relative">{label}</span>
        </motion.button>
      ))}
    </nav>
  );
}
