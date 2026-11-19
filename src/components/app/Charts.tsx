/**
 * 純 CSS 圖表元件
 *
 * 【教學重點】這些圖「沒有用任何圖表套件」。
 * 長條圖 = 一排 flex div，高度設成百分比；
 * 目標線 = 一條絕對定位的虛線，位置是 target 佔 max 的比例。
 * 自己把資料映射成寬高一次，之後看任何圖表都會知道它是怎麼來的。
 *
 * 課堂討論：為什麼 max 要 *1.1？
 *  → 讓最高的柱子永遠不會頂到卡片頂端，目標線也才塞得進去。
 */

export function Kpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="card-surface p-3">
      <p className="text-[10px] font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-xl font-semibold leading-none">{value}</p>
      <p className="mt-1 text-[10px] text-step">{sub}</p>
    </div>
  );
}

export function BarChart({
  title,
  unit,
  color,
  rows,
  target,
  targetLabel = "目標",
  average,
  change,
  digits = 0,
}: {
  title: string;
  unit: string;
  color: string;
  /** value 是 null 代表那天沒記：留白，不畫成 0 */
  rows: { label: string; value: number | null; today: boolean }[];
  target?: number;
  targetLabel?: string;
  average: number | null;
  /** 跟上一段期間比的百分比；null 代表沒得比 */
  change: number | null;
  digits?: number;
}) {
  const max = Math.max(target ?? 0, ...rows.map((r) => r.value ?? 0), 1) * 1.1;
  // 30／90 天的柱子很密：間距縮小，標籤每隔幾根才放一個
  const dense = rows.length > 7;
  const labelEvery = Math.ceil(rows.length / 7);
  const fmt = (v: number) => v.toLocaleString(undefined, { maximumFractionDigits: digits });

  return (
    <section className="animate-rise mt-4 px-5">
      <div className="card-surface p-4">
        <div className="flex items-baseline justify-between">
          <p className="text-xs font-semibold text-muted-foreground">{title}</p>
          <p className="font-display text-sm font-semibold">
            {average === null ? "沒有資料" : `平均 ${fmt(average)} ${unit}`}
            {change !== null && (
              <small className={`ml-1.5 text-[10px] ${change >= 0 ? "text-sage" : "text-clay"}`}>
                {change >= 0 ? "▲" : "▼"} {Math.abs(change)}%
              </small>
            )}
          </p>
        </div>
        <p className="mt-0.5 text-right text-[10px] text-step">
          {target ? `${targetLabel} ${fmt(target)} ${unit}・` : ""}
          {change === null ? "上一段沒有資料可比" : "跟上一段期間比"}
        </p>
        <div className="relative mt-2 h-28">
          {target ? (
            <div
              className="absolute inset-x-0 border-t border-dashed border-step/60"
              style={{ bottom: `${(target / max) * 100}%` }}
            />
          ) : null}
          <div className={`flex h-full items-end ${dense ? "gap-px" : "gap-2"}`}>
            {rows.map((r, i) => (
              <div key={i} className="flex h-full flex-1 flex-col justify-end">
                {r.value !== null && (
                  <div
                    className={`w-full ${dense ? "rounded-t-sm" : "rounded-t-md"} ${color} ${r.today ? "" : "opacity-55"} transition-all duration-700`}
                    style={{ height: `${Math.max(2, (r.value / max) * 100)}%` }}
                    title={`${fmt(r.value)} ${unit}`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
        <div className={`mt-1.5 flex ${dense ? "gap-px" : "gap-2"}`}>
          {rows.map((r, i) => (
            <span
              key={i}
              className={`flex-1 overflow-visible whitespace-nowrap text-center text-[10px] ${r.today ? "font-semibold text-primary" : "text-muted-foreground"}`}
            >
              {(rows.length - 1 - i) % labelEvery === 0 ? r.label : ""}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
