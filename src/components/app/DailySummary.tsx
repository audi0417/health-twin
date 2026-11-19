import Link from "next/link";
import { Camera, Upload, Sparkles, Check, Dumbbell } from "lucide-react";
import type { AppState } from "@/lib/types";
import { dateKey, weekdayZh } from "@/lib/date";
import { dayTotals } from "@/lib/suggestions";
import { exerciseMinutesOn } from "@/lib/exercise";

/**
 * AI 分析流程：把「給出個人化建議」這件事拆成 6 個看得見的步驟。
 * 課堂上這條管線就是 AI prompt 的骨架——每一步對應 prompt 裡的一個段落：
 *
 *   你的資料   → Context（個人檔案）
 *   你的目標   → Constraints（目標與醫療免責）
 *   你的習慣   → Context（習慣）
 *   你的歷史   → User Data（7 天紀錄）
 *   AI        → 呼叫 generateObject()
 *   個人化建議 → Output Format
 */
const PIPELINE = [
  { label: "你的資料", key: "profile" },
  { label: "你的目標", key: "goal" },
  { label: "你的習慣", key: "habits" },
  { label: "你的歷史紀錄", key: "history" },
  { label: "AI", key: "ai" },
  { label: "個人化建議", key: "advice" },
] as const;

function Stat({
  label,
  value,
  unit,
  color,
  border,
}: {
  label: string;
  value: number | string;
  unit?: string;
  color: string;
  border?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between py-2 first:pt-0 last:pb-0 ${border ? "border-b border-border/70" : ""}`}
    >
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className={`font-display text-lg font-semibold ${color}`}>
        {value}
        {unit && (
          <small className="ml-0.5 text-[10px] font-medium text-muted-foreground">{unit}</small>
        )}
      </span>
    </div>
  );
}

export function DailySummary({
  state,
  suggestions,
  source,
}: {
  state: AppState;
  suggestions: string[];
  /** 建議來源：rule=規則引擎（無 AI key）、ai=AI 生成 */
  source?: "rule" | "ai";
}) {
  const { profile } = state;
  const today = dayTotals(state, dateKey());

  const pct = Math.min(100, Math.round((today.calories / profile.calorieTarget) * 100));
  const now = new Date();
  const dateLabel = `週${weekdayZh(dateKey(now))} · ${now.getMonth() + 1}月${now.getDate()}日`;
  const hour = now.getHours();
  const greet = hour < 11 ? "早安" : hour < 18 ? "午安" : "晚安";

  const doneCount =
    2 + (profile.habits.length > 0 ? 1 : 0) + (state.meals.length >= 5 ? 1 : 0);

  return (
    <div className="pb-6">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 px-5 pb-3 pt-5">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
            {dateLabel}
          </p>
          <h1 className="mt-1 font-display text-[26px] font-medium leading-tight text-balance">
            {greet}，{profile.name}
            <br />
            今天也慢慢來
          </h1>
        </div>
        <Link
          href="/profile"
          aria-label="個人檔案"
          className="grid size-11 shrink-0 place-items-center rounded-full bg-card ring-1 ring-black/5"
        >
          <span className="font-display text-base font-semibold text-primary">
            {profile.name.slice(0, 1)}
          </span>
        </Link>
      </header>

      {/* 今日概況：conic-gradient 圓環 + 三項數據 */}
      <section className="animate-rise px-5">
        <div className="card-surface p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground">今日概況</p>
            <span className="rounded-full bg-sage/10 px-2.5 py-1 text-[11px] font-medium text-primary">
              已完成 {pct}%
            </span>
          </div>
          <div className="mt-4 grid grid-cols-[auto_1fr] gap-5">
            <div className="relative grid size-[104px] place-items-center">
              <div
                className="size-full rounded-full transition-all duration-700"
                style={{
                  background: `conic-gradient(var(--color-sage) 0 ${pct}%, var(--color-muted) ${pct}% 100%)`,
                }}
              />
              <div className="absolute grid size-[84px] place-items-center rounded-full bg-card">
                <div className="text-center">
                  <p className="font-display text-2xl font-semibold leading-none">
                    {today.calories.toLocaleString()}
                  </p>
                  <p className="mt-1 text-[10px] font-medium tracking-wide text-muted-foreground">
                    大卡 / {profile.calorieTarget.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex flex-col justify-between py-1">
              <Stat
                label="蛋白質"
                value={today.protein}
                unit={`/${profile.proteinTarget}g`}
                color="text-stat"
                border
              />
              <Stat
                label="飲水"
                value={today.water.toLocaleString()}
                unit={`/${profile.waterTarget.toLocaleString()}ml`}
                color="text-water"
                border
              />
              <Stat label="步數" value={today.steps.toLocaleString()} color="text-clay" border />
              <Stat
                label="運動"
                value={exerciseMinutesOn(state.exercises, dateKey())}
                unit="分鐘"
                color="text-sage"
              />
            </div>
          </div>
        </div>
      </section>

      {/* CTA：拍飲食 / 上傳紀錄 / 運動菜單 */}
      <section className="animate-rise mt-4 grid grid-cols-2 gap-3 px-5 [animation-delay:60ms]">
        <Link href="/capture" className="btn-primary">
          <Camera className="size-4" /> 拍飲食
        </Link>
        <Link href="/records?new=1" className="btn-secondary">
          <Upload className="size-4" /> 上傳紀錄
        </Link>
        <Link href="/exercise" className="btn-secondary col-span-2">
          <Dumbbell className="size-4" /> 今天的運動菜單
        </Link>
      </section>

      {/* AI 個人化建議卡片 */}
      <section className="animate-rise mt-4 px-5 [animation-delay:120ms]">
        <div className="rounded-[20px] bg-primary p-5 text-primary-foreground ring-1 ring-black/5">
          <div className="flex items-center gap-2">
            <span className="grid size-7 place-items-center rounded-full bg-primary-foreground/15">
              <Sparkles className="size-3.5" />
            </span>
            <p className="text-sm font-semibold">
              {source === "ai" ? "AI 個人化建議" : "個人化建議"}
            </p>
            {source !== "ai" && (
              <span className="rounded-full bg-primary-foreground/15 px-2 py-0.5 text-[10px] font-medium">
                規則版
              </span>
            )}
          </div>
          <ul className="mt-4 space-y-3">
            {suggestions.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 font-display text-sm font-semibold text-primary-foreground/60">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-[13px] leading-relaxed text-pretty text-primary-foreground/90">
                  {s}
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* AI 分析流程：步驟進度 */}
      <section className="animate-rise mt-5 px-5 [animation-delay:180ms]">
        <p className="mb-3 text-xs font-semibold text-muted-foreground">AI 分析流程</p>
        <ol>
          {PIPELINE.map((s, i) => {
            const done = i < doneCount;
            const active = i === doneCount;
            const last = i === PIPELINE.length - 1;
            return (
              <li key={s.key}>
                <div className="flex items-center gap-3">
                  <span
                    className={
                      done
                        ? "grid size-6 shrink-0 place-items-center rounded-full bg-primary text-[10px] font-semibold text-primary-foreground"
                        : active
                          ? "grid size-6 shrink-0 place-items-center rounded-full bg-sage text-[10px] font-semibold text-primary-foreground"
                          : "grid size-6 shrink-0 place-items-center rounded-full bg-card text-[10px] font-semibold text-step ring-1 ring-border"
                    }
                  >
                    {done ? <Check className="size-3" strokeWidth={3} /> : s.key === "ai" ? "✦" : i + 1}
                  </span>
                  <span
                    className={
                      done || active
                        ? "text-[13px] font-medium text-foreground"
                        : "text-[13px] font-medium text-muted-foreground"
                    }
                  >
                    {s.label}
                  </span>
                </div>
                {!last && <div className="ml-3 h-4 w-px bg-border" />}
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}
