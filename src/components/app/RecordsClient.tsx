"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2, Droplets, Footprints, Moon, Dumbbell } from "lucide-react";
import type { AppState, MealType } from "@/lib/types";
import { addDays, dateKey } from "@/lib/date";
import { removeMeal, removeWorkout, upsertLog } from "@/lib/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { UploadSheet } from "@/components/app/UploadSheet";

/**
 * 紀錄頁（Client Component）
 *
 * 為什麼這頁是 client？因為「即時輸入框」「刪除按鈕」「bottom sheet」
 * 都需要 useState 與 onClick——這些是互動，必須在瀏覽器跑。
 * 但「寫入資料庫」透過 Server Action，所以程式碼裡不會出現任何 API 網址。
 */
export function RecordsClient({ state, defaultOpen = false }: { state: AppState; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const [, startTransition] = useTransition();

  const t = dateKey();
  const todayLog =
    state.logs.find((l) => l.date === t) ?? { date: t, water: 0, steps: 0, sleep: 0 };

  // 只列最近 14 天：照片每張 100-300KB，全部列出來的話，用一年後每打開一次
  // 紀錄頁就要下載上百 MB，Supabase 免費方案每月的流量很快就用完
  const since = addDays(t, -(RECENT_DAYS - 1));
  const recentMeals = state.meals.filter((m) => m.date >= since);
  const olderCount = state.meals.length - recentMeals.length;

  // 依日期分組，再由新到舊排序
  const grouped = recentMeals.reduce<Record<string, typeof state.meals>>((acc, m) => {
    (acc[m.date] ??= []).push(m);
    return acc;
  }, {});
  const dates = Object.keys(grouped).sort((a, b) => (a < b ? 1 : -1));

  const todayWorkouts = state.workouts
    .filter((w) => w.date === t)
    .sort((a, b) => (a.time < b.time ? -1 : 1));
  const sleepBits = [
    todayLog.bedTime && todayLog.wakeTime ? `${todayLog.bedTime}–${todayLog.wakeTime}` : null,
    todayLog.sleepQuality ? `睡眠品質 ${todayLog.sleepQuality}/5` : null,
    todayLog.energy ? `精力 ${todayLog.energy}/5` : null,
  ].filter(Boolean);

  const closeSheet = () => setOpen(false);

  return (
    <div className="pb-6">
      <PageHeader
        eyebrow="Records"
        title={<span>你的紀錄</span>}
        right={
          <button
            onClick={() => setOpen(true)}
            className="btn-primary !rounded-full !px-4 !py-2.5"
            aria-label="新增紀錄"
          >
            <Plus className="size-4" /> 上傳
          </button>
        }
      />

      {/* 今日生活紀錄：飲水／步數／睡眠，三格直接改數字 */}
      <section className="animate-rise px-5">
        <div className="card-surface p-4">
          <p className="text-xs font-semibold text-muted-foreground">今日生活紀錄</p>
          <div className="mt-3 grid grid-cols-3 gap-2">
            <LogField
              icon={<Droplets className="size-3.5 text-water" />}
              label="飲水 ml"
              value={todayLog.water}
              step={100}
              onChange={(v) =>
                startTransition(() => void upsertLog({ ...todayLog, water: v }))
              }
            />
            <LogField
              icon={<Footprints className="size-3.5 text-clay" />}
              label="步數"
              value={todayLog.steps}
              step={500}
              onChange={(v) =>
                startTransition(() => void upsertLog({ ...todayLog, steps: v }))
              }
            />
            <LogField
              icon={<Moon className="size-3.5 text-primary" />}
              label="睡眠 hr"
              value={todayLog.sleep}
              step={0.5}
              onChange={(v) =>
                startTransition(() => void upsertLog({ ...todayLog, sleep: v }))
              }
            />
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {sleepBits.length
              ? `昨晚 ${sleepBits.join(" · ")}`
              : "睡眠品質與精力還沒記，按右上角「上傳」→「睡眠」"}
          </p>
        </div>
      </section>

      {/* 今天的運動：一天可以好幾筆（4-1） */}
      {todayWorkouts.length > 0 && (
        <section className="animate-rise mt-5 px-5">
          <div className="mb-2 flex items-baseline justify-between">
            <p className="text-xs font-semibold text-muted-foreground">今天的運動</p>
            <p className="font-display text-sm font-semibold text-clay">
              {todayWorkouts.reduce((a, w) => a + w.minutes, 0)} 分鐘
            </p>
          </div>
          <ul className="card-surface divide-y divide-border/70 overflow-hidden">
            {todayWorkouts.map((w) => (
              <li key={w.id} className="flex items-center gap-3 p-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-clay/10 text-clay">
                  <Dumbbell className="size-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">{w.kind}</p>
                  <p className="text-[11px] text-muted-foreground">
                    {w.time} · {w.feeling}
                    {w.calories ? ` · 消耗 ${w.calories} 大卡` : ""}
                  </p>
                </div>
                <p className="font-display text-sm font-semibold">{w.minutes} 分</p>
                <button
                  onClick={() => startTransition(() => void removeWorkout(w.id))}
                  className="grid size-8 place-items-center rounded-full text-step active:bg-muted"
                  aria-label="刪除"
                >
                  <Trash2 className="size-4" />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* 餐點列表：依日期分組 */}
      <section className="mt-5 space-y-5 px-5">
        {dates.map((d) => (
          <div key={d} className="animate-rise">
            <div className="mb-2 flex items-baseline justify-between">
              <p className="text-xs font-semibold text-muted-foreground">
                {d === t ? "今天" : d}
              </p>
              <p className="font-display text-sm font-semibold text-stat">
                {grouped[d].reduce((a, m) => a + m.calories, 0).toLocaleString()} 大卡
              </p>
            </div>
            <ul className="card-surface divide-y divide-border/70 overflow-hidden">
              {grouped[d]
                .slice()
                .sort((a, b) => (a.time < b.time ? -1 : 1))
                .map((m) => (
                  <li key={m.id} className="flex items-center gap-3 p-3">
                    {m.photo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={m.photo}
                        alt={m.name}
                        loading="lazy"
                        decoding="async"
                        className="size-12 shrink-0 rounded-xl object-cover"
                      />
                    ) : (
                      <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-sage/10 text-xs font-semibold text-primary">
                        {m.type}
                      </span>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{m.name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {m.time} · {m.type} · 蛋白質 {m.protein}g
                      </p>
                    </div>
                    <p className="font-display text-sm font-semibold">{m.calories}</p>
                    <button
                      onClick={() => startTransition(() => void removeMeal(m.id))}
                      className="grid size-8 place-items-center rounded-full text-step active:bg-muted"
                      aria-label="刪除"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </li>
                ))}
            </ul>
          </div>
        ))}
        {olderCount > 0 && (
          <p className="text-center text-[11px] text-step">
            只顯示最近 {RECENT_DAYS} 天。更早的 {olderCount} 餐都還在，數據頁與回顧照樣會用到。
          </p>
        )}
      </section>

      {open && <UploadSheet logs={state.logs} onClose={closeSheet} />}
    </div>
  );
}

function LogField({
  icon,
  label,
  value,
  step,
  onChange,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  step: number;
  onChange: (v: number) => void;
}) {
  return (
    <label className="rounded-xl bg-background p-2.5 ring-1 ring-black/5">
      <span className="flex items-center gap-1 text-[10px] font-medium text-muted-foreground">
        {icon}
        {label}
      </span>
      <input
        type="number"
        inputMode="decimal"
        step={step}
        min={0}
        defaultValue={value}
        key={`${label}-${value}`}
        onChange={(e) => onChange(Number(e.target.value) || 0)}
        className="mt-1 w-full bg-transparent font-display text-lg font-semibold outline-none"
      />
    </label>
  );
}

const RECENT_DAYS = 14;

export const MEAL_TYPES: MealType[] = ["早餐", "午餐", "晚餐", "點心"];
