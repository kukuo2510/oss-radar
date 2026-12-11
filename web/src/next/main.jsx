// 新版介面原型的入口（prototype.html）。只用假資料，不呼叫任何 API，也不註冊 Service Worker。
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import PrototypeApp from "./PrototypeApp";
import "./styles/theme.css";
import "./styles/prose.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PrototypeApp />
  </StrictMode>
);
