import { Toaster as Sonner } from "sonner";

// 改自 shadcn 的版本：拿掉 next-themes，直接跟隨系統，顏色用筆記本變數。
const Toaster = (props) => (
  <Sonner
    theme="system"
    className="toaster group"
    style={{
      "--normal-bg": "var(--surface)",
      "--normal-text": "var(--ink)",
      "--normal-border": "var(--line-strong)",
      "--border-radius": "14px",
    }}
    {...props}
  />
);

export { Toaster };
