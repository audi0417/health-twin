import type { AppState } from "@/lib/types";
import { daysAgoKey } from "@/lib/date";
import { dayTotals } from "@/lib/suggestions";

/**
 * 長期趨勢（5-1）：7／30／90 天的每日數列、期間平均、跟上一段比較。
 *
 * 規則只有一條：沒記錄就是 null。0 在這裡等於「那天沒記」，
 * 畫圖時留白、算平均時跳過，不讓沒記的日子變成假的 0。
 */
export const RANGES = [7, 30, 90] as const;
export type Range = (typeof RANGES)[number];

export type Metric = "calories" | "protein" | "water" | "steps" | "exercise" | "sleep";

/** 由舊到新：current 是最近 n 天（含今天），previous 是再往前的 n 天 */
export function periodDays(n: number) {
  const span = (offset: number) =>
    Array.from({ length: n }, (_, i) => daysAgoKey(offset + n - 1 - i));
  return { current: span(0), previous: span(n) };
}

export function trendSeries(state: AppState, days: string[], metric: Metric): (number | null)[] {
  return days.map((d) => {
    const v = dayTotals(state, d)[metric];
    return v > 0 ? v : null;
  });
}

export function recordedAverage(values: (number | null)[]): number | null {
  const recorded = values.filter((v): v is number => v !== null);
  return recorded.length ? recorded.reduce((a, v) => a + v, 0) / recorded.length : null;
}

/** 變化百分比（整數）；任一段沒有資料就不比較 */
export function comparePeriods(current: number | null, previous: number | null): number | null {
  if (current === null || previous === null || previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
