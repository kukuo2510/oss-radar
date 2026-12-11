// 原型用的假論文。標題、作者、內容、數字全部是虛構的，不是任何真實研究。

// 小標題寫成「中文|English」。
function toHeading(row, i) {
  const [heading, en] = row.split("|");
  return { id: `h${i}`, heading, headingEn: en ?? heading };
}

// 把 [中文, 英文] 的段落清單攤成區塊；字串代表小標題。
function toBlocks(rows) {
  return rows.map((row, i) =>
    typeof row === "string" ? toHeading(row, i) : { id: `p${i}`, zh: row[0], en: row[1] }
  );
}

const memoryBlocks = toBlocks([
  "1 引言|1 Introduction",
  [
    "長時間執行的代理程式常常忘記自己稍早做過什麼決定。把整段歷史塞進上下文雖然直接，成本卻會隨步數一路增加，重要的事實也容易被大量細節淹沒。",
    "Long-running agents often forget decisions they made earlier. Stuffing the whole history into the context is simple, but the cost grows with every step and key facts drown in detail.",
  ],
  [
    "本文研究一個更窄的問題：在固定的記憶預算下，哪些紀錄值得留下來。",
    "We study a narrower question: under a fixed memory budget, which records are worth keeping.",
  ],
  "2 方法|2 Method",
  [
    "我們把每一步的紀錄分成「事實」、「決定」與「過程」三類。事實與決定寫進可檢索的便條，過程只保留一行摘要。",
    "Each step is split into facts, decisions, and process. Facts and decisions go into searchable notes, while process is reduced to a one-line summary.",
  ],
  [
    "便條不是越多越好。每張便條有一個使用分數，長時間沒被取用就降級為摘要，需要時再從原始紀錄找回來。",
    "More notes are not always better. Each note carries a usage score; unused notes are demoted to summaries and recovered from the raw log when needed.",
  ],
  [
    "檢索時先比對目前的子目標，再比對最近的錯誤訊息，兩者分開排序後交錯合併。",
    "Retrieval matches the current sub-goal first and recent error messages second, then interleaves the two ranked lists.",
  ],
  "3 實驗|3 Experiments",
  [
    "在我們自建的 120 個虛構多步任務上，完成率從 41% 提升到 58%，平均每個任務使用的 token 減少約三分之一。",
    "On 120 synthetic multi-step tasks, completion rose from 41% to 58%, and tokens per task fell by about one third.",
  ],
  [
    "拿掉降級機制之後，完成率幾乎沒有變化，但成本回到接近基準線，表示降級主要是省錢而不是變聰明。",
    "Removing demotion barely changed completion but pushed cost back near the baseline, so demotion mainly saves money rather than adding ability.",
  ],
  "4 限制|4 Limitations",
  [
    "任務是人工合成的，步驟之間的相依關係比真實工作單純。分類紀錄也需要額外呼叫一次模型，短任務反而不划算。",
    "The tasks are synthetic and their dependencies are simpler than real work. Classifying records needs an extra model call, which does not pay off on short tasks.",
  ],
  [
    "目前沒有處理互相矛盾的便條：舊的決定被推翻後，仍可能被檢索出來。",
    "Contradicting notes are not handled yet: an overturned decision may still be retrieved.",
  ],
]);

export const PAPERS = {
  "demo-memory": {
    id: "demo-memory",
    titleZh: "有限預算下的代理記憶：留什麼、丟什麼",
    title: "Budgeted Memory for Agents: What to Keep and What to Drop",
    authors: "示範作者甲、示範作者乙",
    url: "https://example.com/papers/demo-memory",
    comment: "做法很樸素，但把「省錢」和「變準」分開量，值得看實驗那節。",
    minutes: 8,
    summary: [
      { key: "問題", text: "歷史越長越貴，重要事實被淹沒。", block: "p1" },
      { key: "方法", text: "分成事實、決定、過程；久未使用就降級。", block: "p4" },
      { key: "結果", text: "完成率 41% 到 58%（虛構數字）。", block: "p8" },
      { key: "限制", text: "任務是合成的；短任務不划算。", block: "p11" },
    ],
    blocks: memoryBlocks,
  },
  "demo-router": {
    id: "demo-router",
    titleZh: "小模型當分流器：什麼時候該叫大模型",
    title: "Small Routers, Large Models: Deciding When to Escalate",
    authors: "示範作者丙",
    url: "https://example.com/papers/demo-router",
    comment: "分流門檻怎麼校準講得清楚，適合拿來對照自己的做法。",
    minutes: 5,
    summary: [
      { key: "問題", text: "全部用大模型太貴。", block: "p1" },
      { key: "方法", text: "小模型先答，信心不足才升級。", block: "p3" },
      { key: "結果", text: "費用降四成（虛構數字）。", block: "p5" },
      { key: "限制", text: "信心分數會隨資料漂移。", block: "p7" },
    ],
    blocks: toBlocks([
      "1 問題|1 Problem",
      [
        "多數請求其實很簡單，把每一個都交給最大的模型是浪費。",
        "Most requests are easy, so sending all of them to the largest model is wasteful.",
      ],
      "2 方法|2 Method",
      [
        "小模型先回答並估計自己的信心，低於門檻才升級給大模型。",
        "A small model answers first and estimates its confidence; only low-confidence cases escalate.",
      ],
      "3 結果|3 Results",
      [
        "在虛構的客服資料上，費用下降四成，正確率幾乎持平。",
        "On synthetic support data, cost fell by forty percent with nearly unchanged accuracy.",
      ],
      "4 限制|4 Limitations",
      [
        "資料分布改變時，信心門檻需要重新校準。",
        "The confidence threshold must be recalibrated when the data distribution shifts.",
      ],
    ]),
  },
  "demo-eval": {
    id: "demo-eval",
    titleZh: "評測分數為什麼對不起實際使用感受",
    title: "Why Benchmark Scores Disagree with Daily Use",
    authors: "示範作者丁",
    url: "https://example.com/papers/demo-eval",
    comment: "偏觀點整理，想找評測設計的盲點可以翻一下。",
  },
};

export const TODAY_PAPERS = ["demo-eval", "demo-memory", "demo-router"].map((id) => PAPERS[id]);

// 深讀清單的起始內容；status: "ready" 可閱讀、"working" 處理中。
export const INITIAL_QUEUE = [
  {
    paperId: "demo-failed",
    status: "failed",
    progress: 0,
    title: "示範：抓取失敗的論文",
    url: "https://example.com/papers/demo-failed",
    error: "抓不到全文（示意）",
  },
  { paperId: "demo-memory", status: "ready", progress: 0.35 },
  { paperId: "demo-router", status: "ready", progress: 1 },
];
