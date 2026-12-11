import { useEffect, useRef, useState } from "react";
import { getReading, saveReadingProgress } from "../api";
import { ArrowLeftIcon, ExternalIcon, ExternalLinkIcon, TypeIcon } from "./Icons";
import Block from "./reader/ReaderBlock";
import SummaryCard from "./reader/SummaryCard";
import { MODES, THEMES, formatDate, loadSettings, saveSettings } from "./reader/readerSettings";

export default function Reader({ id, onBack }) {
  const [item, setItem] = useState(null);
  const [error, setError] = useState(null);
  const [settings, setSettings] = useState(loadSettings);
  const [showSettings, setShowSettings] = useState(false);
  const [progress, setProgress] = useState(0);
  const scrollRef = useRef(null);
  const saveTimer = useRef(null);
  const restored = useRef(false);

  useEffect(() => {
    getReading(id)
      .then(setItem)
      .catch((e) => setError(e.message));
  }, [id]);

  // 打開時捲回上次讀到的位置（只做一次）。
  useEffect(() => {
    const el = scrollRef.current;
    if (!item || !el || restored.current) return;
    restored.current = true;
    const target = item.read_progress < 0.98 ? item.read_progress : 0;
    requestAnimationFrame(() => {
      el.scrollTop = target * (el.scrollHeight - el.clientHeight);
    });
  }, [item]);

  function update(patch) {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  }

  function onScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const max = el.scrollHeight - el.clientHeight;
    const p = max > 0 ? el.scrollTop / max : 1;
    setProgress(p);
    // 停止捲動 1.5 秒後才存進度，不會每滑一下就打一次 API。
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      saveReadingProgress(id, p).catch(() => {});
    }, 1500);
  }

  useEffect(() => () => clearTimeout(saveTimer.current), []);

  const theme = settings.theme;
  const doc = item?.doc;
  const tr = item?.translation;
  const blocks = doc?.blocks || [];
  const trBlocks = tr?.blocks || {};
  const total = blocks.filter((b) => b.translate).length;
  const okCount = Object.values(trBlocks).filter((b) => b.status === "ok").length;
  const zhChars = Object.values(trBlocks).reduce((n, b) => n + (b.text?.length || 0), 0);
  const minutes = Math.max(1, Math.round(zhChars / 400));

  // 區塊 id → 它是第幾個重點的依據（一段可能同時支撐好幾個重點）。
  const keyMap = {};
  (tr?.summary?.key_points || []).forEach((p, i) =>
    (p.blocks || []).forEach((bid) => (keyMap[bid] = [...(keyMap[bid] || []), i + 1]))
  );

  function jumpTo(blockId) {
    const el = document.getElementById(`blk-${blockId}`);
    if (!el) return;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    el.classList.remove("r-flash");
    void el.offsetWidth; // 重新觸發閃爍動畫
    el.classList.add("r-flash");
  }

  return (
    <div className="reader" data-theme={theme} style={{ "--read-size": `${settings.fontSize}px` }}>
      <div className="reader-progress" aria-hidden="true">
        <div style={{ width: `${progress * 100}%` }} />
      </div>
      <header className="reader-bar">
        <button className="icon-btn" aria-label="返回深讀清單" onClick={onBack}>
          <ArrowLeftIcon />
        </button>
        <span className="reader-bar-title">{item?.title_zh || item?.title || ""}</span>
        <button
          className="icon-btn"
          aria-label="字級與主題"
          aria-expanded={showSettings}
          onClick={() => setShowSettings((v) => !v)}
        >
          <TypeIcon />
        </button>
        {item && (
          <a className="reader-source-btn" href={item.url} target="_blank" rel="noreferrer">
            原文
            <ExternalLinkIcon size={16} />
          </a>
        )}
      </header>

      {showSettings && (
        <div className="reader-settings">
          <div className="seg" role="group" aria-label="閱讀主題">
            {THEMES.map((t) => (
              <button
                key={t.key}
                className={theme === t.key ? "seg-on" : ""}
                aria-pressed={theme === t.key}
                onClick={() => update({ theme: t.key })}
              >
                {t.label}
              </button>
            ))}
          </div>
          <label className="size-row">
            <span>字級</span>
            <input
              type="range"
              min="16"
              max="22"
              step="1"
              value={settings.fontSize}
              onChange={(e) => update({ fontSize: Number(e.target.value) })}
            />
            <span className="mono">{settings.fontSize}px</span>
          </label>
        </div>
      )}

      <main className="reader-body" ref={scrollRef} onScroll={onScroll}>
        {error && <div className="state-msg error">載入失敗：{error}</div>}
        {!item && !error && <div className="state-msg">載入中…</div>}
        {item && !doc && <div className="state-msg">這篇還在處理中，翻譯完成後就能閱讀。</div>}

        {doc && (
          <article className="reader-article">
            <div className="reader-meta">
              <span className="mono">
                {[doc.source === "x" ? "X" : "arXiv", doc.authors?.slice(0, 2).join("、"), formatDate(doc.published_at)]
                  .filter(Boolean)
                  .join(" · ")}
              </span>
              <h1>{tr?.title_zh || doc.title}</h1>
              {tr?.title_zh && <p className="reader-title-en">{doc.title}</p>}
              <div className="chips">
                <span>約 {minutes} 分鐘</span>
                {tr?.model && <span>機器翻譯 · {tr.model}</span>}
                {tr?.glossary && <span>術語表 {tr.glossary.length} 條</span>}
              </div>
              {doc.warnings?.map((w) => (
                <p key={w} className="reader-warning">
                  {w}
                </p>
              ))}
            </div>

            <SummaryCard summary={tr?.summary} onJump={jumpTo} />

            <div className="seg seg-wide" role="group" aria-label="閱讀模式">
              {MODES.map((m) => (
                <button
                  key={m.key}
                  className={settings.mode === m.key ? "seg-on" : ""}
                  aria-pressed={settings.mode === m.key}
                  onClick={() => update({ mode: m.key })}
                >
                  {m.label}
                </button>
              ))}
            </div>
            {settings.mode === "zh" && <p className="reader-tip">點任一段落可展開該段原文。</p>}

            {blocks.map((b) => (
              <div key={b.id} id={`blk-${b.id}`} className={keyMap[b.id] ? "r-keyblock" : undefined}>
                {keyMap[b.id] && <span className="r-keytag">重點 {keyMap[b.id].join("、")}</span>}
                <Block block={b} tr={trBlocks[b.id]} mode={settings.mode} />
              </div>
            ))}

            <aside className="reader-credit">
              <span className="credit-label">出處</span>
              <span className="credit-title">{doc.title}</span>
              <span className="credit-meta">
                {[doc.authors?.join("、"), formatDate(doc.published_at)].filter(Boolean).join(" · ")}
              </span>
              <a href={doc.url} target="_blank" rel="noreferrer" className="source-link">
                {doc.url.replace(/^https?:\/\//, "")}
                <ExternalIcon />
              </a>
              {doc.shared_url && (
                <a href={doc.shared_url} target="_blank" rel="noreferrer" className="source-link">
                  分享來源：{doc.shared_url.replace(/^https?:\/\//, "")}
                  <ExternalIcon />
                </a>
              )}
              <span className="credit-note">
                翻譯由 AI 模型產生、僅供個人閱讀，可能有誤（{okCount}/{total} 段通過自動檢查）；著作權屬原作者。
              </span>
            </aside>
          </article>
        )}
      </main>
    </div>
  );
}
