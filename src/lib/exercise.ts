import type { ExerciseKind, ExerciseLog } from "@/lib/types";

/**
 * 運動紀錄的種類與數值範圍（與 002_exercise.sql 的 check 一致）
 *
 * 表單與 Server Action 共用這一份：畫面擋得住的，資料庫也擋得住，
 * 不會出現「畫面說可以、存檔才失敗」。
 */
export const EXERCISE_KINDS: ExerciseKind[] = ["走路", "跑步", "重訓", "瑜伽", "其他"];

export const EXERCISE_LIMITS = { minutes: 600, steps: 100000, calories: 3000 } as const;

export type WorkoutInput = Omit<ExerciseLog, "id">;

/** 回傳錯誤訊息；沒問題回 null */
export function validateWorkout(w: WorkoutInput): string | null {
  if (!EXERCISE_KINDS.includes(w.kind)) return "請選一種運動";
  for (const key of ["minutes", "steps", "calories"] as const) {
    const v = w[key];
    if (!Number.isInteger(v) || v < 0 || v > EXERCISE_LIMITS[key]) {
      return `${key === "minutes" ? "分鐘" : key === "steps" ? "步數" : "大卡"}要在 0～${EXERCISE_LIMITS[key].toLocaleString()} 之間`;
    }
  }
  if (w.minutes === 0 && w.steps === 0) return "至少要填分鐘數或步數";
  return null;
}

/** 某一天的運動總分鐘數（首頁「今天運動了幾分鐘」） */
export function exerciseMinutesOn(exercises: ExerciseLog[], date: string): number {
  return exercises.filter((e) => e.date === date).reduce((a, e) => a + e.minutes, 0);
}
