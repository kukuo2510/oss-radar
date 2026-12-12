import { createContext } from "react";

// 只有 arXiv 論文的 $…$ 是公式（和翻譯端的規則一致）；X 文章的 $ 是美元。
export const MathEnabled = createContext(false);
