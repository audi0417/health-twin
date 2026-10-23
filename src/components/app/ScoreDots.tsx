"use client";

/**
 * 1-5 分的自評圓圈（4-3 睡眠品質、白天精力）
 *
 * 再點一次同一個分數就取消——「沒記」和「1 分」是兩回事，要能回到沒記。
 */
export function ScoreDots({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: [string, string]; // 1 分、5 分各代表什麼
  value?: number;
  onChange: (v: number | undefined) => void;
}) {
  return (
    <div>
      <p className="text-xs font-semibold text-muted-foreground">{label}</p>
      <div className="mt-2 flex items-center justify-between gap-2">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-label={`${label} ${n} 分`}
            aria-pressed={value === n}
            onClick={() => onChange(value === n ? undefined : n)}
            className={
              value !== undefined && n <= value
                ? "grid size-11 place-items-center rounded-full bg-primary font-display text-sm font-semibold text-primary-foreground"
                : "grid size-11 place-items-center rounded-full bg-background font-display text-sm font-medium text-muted-foreground ring-1 ring-black/5"
            }
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-step">
        <span>{hint[0]}</span>
        <span>{hint[1]}</span>
      </div>
    </div>
  );
}
