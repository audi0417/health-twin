import { z } from "zod";
import { EXERCISE_KINDS } from "@/lib/exercise";

/**
 * 截圖辨識的輸出合約（4-1 運動截圖、4-3 睡眠截圖）
 *
 * 【教學重點】每個數字都允許 null：null 代表「截圖上讀不到」。
 * 不給 null 這個選項，模型就只能猜一個數字填進去——
 * 這就是提示詞裡「看不清楚要老實說，不要猜」在程式裡的樣子。
 */

const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const WorkoutReadSchema = z.object({
  kind: z
    .enum(EXERCISE_KINDS as [string, ...string[]])
    .nullable()
    .describe("運動種類。截圖上看不出來就回 null"),
  minutes: z.number().int().min(0).max(600).nullable().describe("運動總分鐘數，讀不到回 null"),
  steps: z.number().int().min(0).max(100000).nullable().describe("步數，讀不到回 null"),
  calories: z.number().int().min(0).max(3000).nullable().describe("消耗大卡，讀不到回 null"),
  unreadable: z.array(z.string()).max(4).describe("讀不到的欄位，用中文列出，例如「步數」"),
});

export const SleepReadSchema = z.object({
  bedTime: z.string().regex(HHMM).nullable().describe("入睡時間 HH:MM（24 小時制），讀不到回 null"),
  wakeTime: z
    .string()
    .regex(HHMM)
    .nullable()
    .describe("起床時間 HH:MM（24 小時制），讀不到回 null"),
  hours: z.number().min(0).max(16).nullable().describe("總睡眠時數，可到小數一位，讀不到回 null"),
  unreadable: z.array(z.string()).max(3).describe("讀不到的欄位，用中文列出，例如「入睡時間」"),
});

export type WorkoutRead = z.infer<typeof WorkoutReadSchema>;
export type SleepRead = z.infer<typeof SleepReadSchema>;
