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
