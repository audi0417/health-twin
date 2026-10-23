import type { DailyLog } from "@/lib/types";

/**
 * 飲水與步數是「累加」的：喝一杯水就 +250，不是把今天總量改成 250。
 *
 * 【為什麼獨立成一支純函式】
 *  累加寫錯（例如把 +250 當成覆蓋）不會報錯，只會讓今天的總量悄悄變少。
 *  抽出來就能寫測試，Server Action 只負責讀資料庫、存資料庫。
 */

export type LogDelta = { water?: number; steps?: number };

/** 單日上限：擋掉手滑多打一個 0 的輸入 */
export const LOG_LIMITS = { water: 10000, steps: 100000 } as const;

const clamp = (v: number, max: number) => Math.max(0, Math.min(max, Math.round(v)));

export function addToLog(existing: DailyLog | undefined, date: string, delta: LogDelta): DailyLog {
  const base = existing ?? { date, water: 0, steps: 0, sleep: 0 };
  return {
    ...base,
    date,
    water: clamp(base.water + (delta.water ?? 0), LOG_LIMITS.water),
    steps: clamp(base.steps + (delta.steps ?? 0), LOG_LIMITS.steps),
  };
}

/**
 * daily_logs 表的一列 ⇄ DailyLog
 *
 * water / steps / sleep 是單字欄位，以前直接 `as DailyLog` 也對得上；
 * 4-3 加了 bed_time、sleep_quality 這些 snake_case 欄位，就得轉一次。
 * null（沒記）轉成 undefined，不轉成 0——「沒記」和「0 分」是兩回事。
 */
export interface LogRow {
  date: string;
  water: number | null;
  steps: number | null;
  sleep: number | string | null; // numeric 欄位，supabase-js 可能回字串
  bed_time?: string | null;
  wake_time?: string | null;
  sleep_quality?: number | null;
  energy?: number | null;
  sleep_note?: string | null;
}

export function logFromRow(row: LogRow): DailyLog {
  return {
    date: row.date,
    water: row.water ?? 0,
    steps: row.steps ?? 0,
    sleep: Number(row.sleep ?? 0),
    bedTime: row.bed_time ?? undefined,
    wakeTime: row.wake_time ?? undefined,
    sleepQuality: row.sleep_quality ?? undefined,
    energy: row.energy ?? undefined,
    sleepNote: row.sleep_note ?? undefined,
  };
}

const toMinutes = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h > 23 || min > 59) return null;
  return h * 60 + min;
};

/**
 * 幾點睡、幾點起 → 睡了幾小時（四捨五入到小數一位）。
 *
 * 跨過半夜是常態：23:30 睡、06:30 起 = 7 小時，不是 -17 小時。
 * 起床時間比入睡早就當作隔天起床。格式不對、或兩個時間一樣，回 null。
 */
export function sleepHours(bedTime: string, wakeTime: string): number | null {
  const bed = toMinutes(bedTime);
  const wake = toMinutes(wakeTime);
  if (bed === null || wake === null || bed === wake) return null;
  const diff = (wake - bed + 24 * 60) % (24 * 60);
  return Math.round((diff / 60) * 10) / 10;
}
