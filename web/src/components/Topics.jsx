import { useCallback, useEffect, useState } from "react";
import { addTopic, deleteTopic, getTopicItems, getTopicPresets, getTopics, searchTopic } from "../api";
import useSlow from "../useSlow";
import TopicAdd from "./TopicAdd";
import TopicDetail from "./TopicDetail";
import TopicList from "./TopicList";

const BUSY_TEXT = {
  init: "載入中…",
  load: "載入中…",
  add: "搜尋中…",
  search: "搜尋中…",
  delete: "刪除中…",
};

// fetch 連不上時丟的是 TypeError，訊息是英文，換成看得懂的說法。
const errorText = (e) => (e instanceof TypeError ? "連不上伺服器，請稍後再試" : e.message);

export default function Topics() {
  const [topics, setTopics] = useState([]);
  const [presets, setPresets] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  // null 代表這個主題的內容還沒拿到（跟「拿到了但是空的」分開）。
  const [items, setItems] = useState(null);
  const [result, setResult] = useState(null); // 最近一次搜尋的 { errors, cooldown }
  const [busy, setBusy] = useState("init"); // 同一時間只跑一個請求，進行中按鈕全部停用
  const [error, setError] = useState(null);
  const [ready, setReady] = useState(false);
  const slow = useSlow(busy !== null);
  const selected = topics.find((t) => t.id === selectedId);

  const fetchAll = useCallback(() => {
    return Promise.all([getTopics(), getTopicPresets()])
      .then(([list, presetList]) => {
        setTopics(list);
        setPresets(presetList);
        setReady(true);
        setError(null);
      })
      .catch((e) => setError(errorText(e)))
      .finally(() => setBusy(null));
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  function reload() {
    setBusy("init");
    setError(null);
    fetchAll();
  }

  // 所有操作共用：鎖住按鈕、清掉上一次的訊息、失敗時顯示原因。回傳是否成功。
  async function run(kind, task) {
    setBusy(kind);
    setError(null);
    setResult(null);
    try {
      await task();
      return true;
    } catch (e) {
      setError(errorText(e));
      return false;
    } finally {
      setBusy(null);
    }
  }

  // 新增與重新搜尋的回應格式相同：直接拿來更新畫面，不用再打一次 GET。
  function showResult(res) {
    const { topic } = res;
    setTopics((list) =>
      list.some((t) => t.id === topic.id) ? list.map((t) => (t.id === topic.id ? topic : t)) : [...list, topic]
    );
    setSelectedId(topic.id);
    setItems(res.items);
    setResult({ errors: res.errors, cooldown: res.cooldown });
  }

  function add(query, label) {
    // 先收起上一個主題，避免等待時看起來像是它的結果。
    setSelectedId(null);
    return run("add", async () => showResult(await addTopic(query, label)));
  }

  function select(id) {
    setSelectedId(id);
    setItems(null);
    run("load", async () => setItems(await getTopicItems(id)));
  }

  function research() {
    run("search", async () => showResult(await searchTopic(selectedId)));
  }

  function remove() {
    if (!window.confirm(`確定要刪除「${selected.label}」這個主題嗎？`)) return;
    run("delete", async () => {
      await deleteTopic(selectedId);
      setTopics((list) => list.filter((t) => t.id !== selectedId));
      setSelectedId(null);
    });
  }

  const disabled = busy !== null;
  const status = busy && (
    <div className="state-msg" role="status">
      {BUSY_TEXT[busy]}
      {slow && <span>伺服器喚醒中，第一次要等一下…</span>}
    </div>
  );
  const failure = error && (
    <div className="state-msg error" role="alert">
      {error}
    </div>
  );

  // 主題清單還沒拿到：只顯示載入狀態，失敗時可以重試。
  if (!ready)
    return (
      <div className="topics">
        {status}
        {failure}
        {!busy && (
          <button className="btn" onClick={reload}>
            重試
          </button>
        )}
      </div>
    );

  return (
    <div className="topics">
      <TopicAdd presets={presets} topics={topics} disabled={disabled} onAdd={add} />
      <TopicList topics={topics} selectedId={selectedId} disabled={disabled} onSelect={select} />
      {status}
      {failure}
      {selected && (
        <TopicDetail
          topic={selected}
          items={items}
          result={result}
          disabled={disabled}
          onSearch={research}
          onDelete={remove}
        />
      )}
    </div>
  );
}
