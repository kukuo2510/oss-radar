import ScreenHeader from "@/next/components/ScreenHeader";

const WEEKDAYS = ["週日", "週一", "週二", "週三", "週四", "週五", "週六"];

function todayLabel() {
  const d = new Date();
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} · ${WEEKDAYS[d.getDay()]}`;
}

// 畫面頁首：品牌、日期、h1 標題；action 是右側的按鈕（可省略）。
export default function ScreenTitle({ title, action }) {
  const eyebrow = (
    <>
      <img src="/icon.svg" alt="" className="mr-1.5 inline-block size-4 align-[-3px]" />
      OSS Radar · {todayLabel()}
    </>
  );
  return <ScreenHeader eyebrow={eyebrow} title={title} action={action} />;
}
