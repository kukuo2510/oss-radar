// LaTeX 排版。KaTeX 只在打開 arXiv 論文時才下載，一般頁面不受影響。
let katex = null;

export async function loadMath() {
  if (katex) return;
  try {
    const [lib] = await Promise.all([import("katex"), import("katex/dist/katex.min.css")]);
    katex = lib.default;
  } catch {
    // 下載失敗就照原始碼顯示，不擋住文章。
  }
}

// 回傳排版好的 HTML；排不出來回傳 null，由呼叫端顯示原始碼。
export function renderMath(tex, display = false) {
  if (!katex || !tex) return null;
  try {
    return katex.renderToString(tex, { displayMode: display, throwOnError: true, strict: "ignore" });
  } catch {
    return null;
  }
}

// 獨立公式的多行是用 " \\ " 接起來的；以等號開頭的那行併回上一行，其餘各自置中。
export function displayTex(source) {
  const rows = [];
  for (const row of source.split(" \\\\ ")) {
    if (rows.length && /^(\\displaystyle)?\s*(=|\\leq|\\geq|\\approx)/.test(row)) rows[rows.length - 1] += ` ${row}`;
    else rows.push(row);
  }
  return rows.length > 1 ? `\\begin{gathered}${rows.join(" \\\\[4pt] ")}\\end{gathered}` : source;
}
