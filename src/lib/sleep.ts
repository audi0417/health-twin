import type { DailyLog } from "@/lib/types";
import { shortDate } from "@/lib/date";

/** daily_logs 一列的樣子；bed_time 等欄位要跑過 003_sleep.sql 才有 */
export interface DailyLogRow {
  date: string;
  water: number;
  steps: number;
  sleep: number | string;
  bed_time?: string | null;
  wake_time?: string | null;
  sleep_quality?: number | null;
  energy?: number | null;
}

const hhmm = (t?: string | null) => (t ? t.slice(0, 5) : undefined);

export function logFromRow(row: DailyLogRow): DailyLog {
  return {
    date: row.date,
    water: row.water,
    steps: row.steps,
    sleep: Number(row.sleep),
    bedTime: hhmm(row.bed_time),
    wakeTime: hhmm(row.wake_time),
    sleepQuality: row.sleep_quality ?? undefined,
    energy: row.energy ?? undefined,
  };
}

const toMinutes = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

/** 由入睡、起床時間算時數；起床時間比入睡早，代表跨過午夜 */
export function sleepHours(bed?: string, wake?: string): number | null {
  if (!bed || !wake) return null;
  let diff = toMinutes(wake) - toMinutes(bed);
  if (diff <= 0) diff += 24 * 60;
  return Math.round((diff / 60) * 10) / 10;
}

/** 給「今晚的建議」AI 看的每日一行；沒記睡眠的日子不放，避免 AI 讀成睡 0 小時 */
export function sleepContextLines(logs: DailyLog[], days: string[]): string[] {
  return days.flatMap((d) => {
    const l = logs.find((x) => x.date === d);
    if (!l || l.sleep <= 0) return [];
    const parts = [`${shortDate(d)} 睡 ${l.sleep} 小時`];
    if (l.bedTime) parts.push(`入睡 ${l.bedTime}`);
    if (l.wakeTime) parts.push(`起床 ${l.wakeTime}`);
    if (l.sleepQuality) parts.push(`品質 ${l.sleepQuality}/5`);
    if (l.energy) parts.push(`白天精神 ${l.energy}/5`);
    return [parts.join("，")];
  });
}
