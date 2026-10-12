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
}: {
  title: string;
  unit: string;
  color: string;
  rows: { label: string; value: number; today: boolean }[];
  target: number;
}) {
  const max = Math.max(target, ...rows.map((r) => r.value)) * 1.1;
  const targetPct = (target / max) * 100;

  return (
    <section className="animate-rise mt-4 px-5">
      <div className="card-surface p-4">
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-muted-foreground">{title}</p>
          <p className="text-[10px] text-step">
            目標 {target.toLocaleString()} {unit}
          </p>
        </div>
        <div className="relative mt-3 h-28">
          <div
            className="absolute inset-x-0 border-t border-dashed border-step/60"
            style={{ bottom: `${targetPct}%` }}
          />
          <div className="flex h-full items-end gap-2">
            {rows.map((r, i) => (
              <div key={i} className="flex h-full flex-1 flex-col justify-end">
                <div
                  className={`w-full rounded-t-md ${color} ${r.today ? "" : "opacity-55"} transition-all duration-700`}
                  style={{ height: `${Math.max(2, (r.value / max) * 100)}%` }}
                  title={`${r.value.toLocaleString()} ${unit}`}
                />
              </div>
            ))}
          </div>
        </div>
        <div className="mt-1.5 flex gap-2">
          {rows.map((r, i) => (
            <span
              key={i}
              className={`flex-1 text-center text-[10px] ${r.today ? "font-semibold text-primary" : "text-muted-foreground"}`}
            >
              {r.label}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * 睡眠：時數一條、品質與精力兩個小分數（4-3）
 * 沒記的一律顯示「–」，不畫成 0——0 分和沒記是兩回事。
 */
export function SleepRow({
  rows,
}: {
  rows: { label: string; hours: number; quality?: number; energy?: number }[];
}) {
  const score = (v?: number) => (v ? String(v) : "–");
  return (
    <div className="mt-3 flex items-end gap-1.5">
      {rows.map((r, i) => (
        <div key={i} className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[10px] text-muted-foreground">
            {r.hours ? r.hours.toFixed(1) : "–"}
          </span>
          <div className="h-1.5 w-full rounded-full bg-muted">
            <div
              className="h-1.5 rounded-full bg-primary"
              style={{ width: `${Math.min(100, (r.hours / 9) * 100)}%` }}
            />
          </div>
          <span className="font-display text-[11px] font-semibold text-primary">
            {score(r.quality)}
          </span>
          <span className="font-display text-[11px] font-semibold text-clay">
            {score(r.energy)}
          </span>
          <span className="text-[10px] text-muted-foreground">{r.label}</span>
        </div>
      ))}
    </div>
  );
}
