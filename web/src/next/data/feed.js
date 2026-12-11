// 原型用的假動態。專案名稱、帳號、貼文與數字全部是虛構的。
export const REPOS = [
  {
    id: "repo-1",
    title: "demo-org/notebook-agent",
    url: "https://example.com/repos/notebook-agent",
    meta: "今日 +320 星",
    comment: "把代理的步驟存成可重播的筆記本，除錯時很直覺。",
  },
  {
    id: "repo-2",
    title: "demo-org/tiny-eval",
    url: "https://example.com/repos/tiny-eval",
    meta: "今日 +145 星",
    comment: "一個檔案就能跑的評測小工具，適合快速比較提示詞。",
  },
  {
    id: "repo-3",
    title: "demo-org/offline-search-kit",
    url: "https://example.com/repos/offline-search-kit",
    meta: "今日 +88 星",
    comment: "離線語意搜尋的範例，文件比程式本身有用。",
  },
];

export const POSTS = [
  {
    id: "post-1",
    title: "示範帳號甲：把長任務拆成可驗收的小步之後，重跑次數少很多",
    url: "https://example.com/posts/1",
    meta: "X · 虛構貼文",
    comment: "經驗談，沒有數據，當作點子清單看。",
  },
  {
    id: "post-2",
    title: "示範帳號乙：整理了五種提示詞回歸測試的寫法",
    url: "https://example.com/posts/2",
    meta: "X · 虛構貼文",
    comment: "有範例可抄，第三種和自己的流程最接近。",
  },
];

// 「為你推薦」：type 對應上方篩選（paper／repo／model／article）。
export const RECS = [
  {
    id: "rec-1",
    type: "repo",
    title: "demo-org/context-trimmer",
    url: "https://example.com/repos/context-trimmer",
    meta: "專案 · 契合 87%",
    comment: "跟你按過讚的代理記憶主題接近。",
  },
  {
    id: "rec-2",
    type: "paper",
    title: "示範論文：檢索結果排序為什麼不穩定",
    url: "https://example.com/papers/demo-ranking",
    meta: "論文 · 契合 81%",
    comment: "有可重做的小實驗，適合拿來比較。",
  },
  {
    id: "rec-3",
    type: "article",
    title: "示範文章：本機模型的部署筆記",
    url: "https://example.com/articles/local-models",
    meta: "文章 · 契合 74%",
    comment: "實作踩坑整理，沒有評測數字。",
  },
];

export const MODELS = [
  {
    id: "model-1",
    title: "demo-org/small-embed-zh",
    url: "https://example.com/models/small-embed-zh",
    meta: "下載 1.2 萬",
    comment: "中文向量模型，體積小，適合本機試。",
  },
  {
    id: "model-2",
    title: "demo-org/rerank-lite",
    url: "https://example.com/models/rerank-lite",
    meta: "下載 8,400",
    comment: "重排序小模型，可接在現有搜尋後面。",
  },
];
