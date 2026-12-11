import ScreenHeader from "../components/ScreenHeader";

export default function PlaceholderScreen({ title }) {
  return (
    <>
      <ScreenHeader eyebrow="原型" title={title} />
      <p className="mx-4 rounded-xl border border-dashed p-8 text-center text-sm text-muted-foreground">
        這一頁還沒做，原型先放佔位。
      </p>
    </>
  );
}
