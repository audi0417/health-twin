import type { ReactNode } from "react";

/**
 * 頁面標題列：eyebrow（小標籤）＋ title（主標題）＋ 右側自訂內容（right）。
 *
 * 課程示範重點：把「編號小標籤＋主標題」這組排法封裝成一個元件，
 * 之後每一頁都呼叫同一個，介面就會長得一致。
 *
 * 排版用 grid 而不是 flex，是為了讓 right（例如設定按鈕）對齊頂端，
 * 而且不會把 title 擠到變形。
 */
export function PageHeader({
  eyebrow,
  title,
  right,
}: {
  eyebrow: string;
  title: ReactNode;
  right?: ReactNode;
}) {
  return (
    <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-5 pb-3 pt-5">
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
          {eyebrow}
        </p>
        <h1 className="mt-1 font-display text-[26px] font-medium leading-tight text-balance">
          {title}
        </h1>
      </div>
      {right}
    </header>
  );
}
