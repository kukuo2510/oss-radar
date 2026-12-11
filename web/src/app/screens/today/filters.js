export const FILTERS = [
  { key: "all", label: "全部" },
  { key: "paper", label: "論文" },
  { key: "repo", label: "專案" },
  { key: "model", label: "模型" },
  { key: "article", label: "文章" },
];

export const isModel = (it) => it.source === "huggingface_models" || it.source === "huggingface_datasets";

// 每個篩選鍵對應的判斷式；新增來源時兩邊（FILTERS 與這裡）一起加。
export const MATCHES = {
  all: () => true,
  paper: (it) => it.source === "arxiv",
  repo: (it) => it.source === "github",
  model: isModel,
  article: (it) => it.source === "hackernews",
};
