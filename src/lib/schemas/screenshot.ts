import { z } from "zod";

/**
 * 截圖讀取的輸出合約（4-1 運動、4-3 睡眠）
 *
 * 【教學重點】跟拍餐點同一招：AI 只負責「把格子填好」，存不存由人決定。
 * 不同的是，截圖上的數字是「讀」出來的，不是「估」出來的——
 * 看不到就留空（0 或空字串），絕對不能自己補一個看起來合理的數字。
 *
 * 為什麼用 0／空字串代表「看不到」，而不是 null？
 *  有些模型對 nullable 的 JSON Schema 支援不穩；用約定好的值比較保險，
 *  前端再把 0 當成「沒讀到」，不填進格子。
 */

export const WorkoutScreenshotSchema = z.object({
  isWorkoutScreenshot: z
    .boolean()
    .describe("這張圖是不是運動或健康 App 的運動紀錄截圖。風景、餐點、聊天畫面都是 false"),
  kind: z
    .string()
    .max(10)
    .describe("運動種類，繁體中文，例：快走、慢跑、重訓、瑜伽、游泳、騎車。看不到就填空字串"),
  minutes: z
    .number()
    .min(0)
    .max(600)
    .describe("運動時間（分鐘）。截圖上寫 1:05:00 就是 65。看不到填 0"),
  steps: z.number().min(0).max(100000).describe("步數。看不到填 0"),
  calories: z.number().min(0).max(5000).describe("消耗熱量（大卡）。看不到填 0"),
  note: z
    .string()
    .max(40)
    .describe("給使用者的一句話：讀到了什麼、哪些看不清楚。30 字以內"),
});

export const SleepScreenshotSchema = z.object({
  isSleepScreenshot: z
    .boolean()
    .describe("這張圖是不是睡眠紀錄的截圖（手錶、手環、健康 App）。其他圖片都是 false"),
  bedTime: z
    .string()
    .describe("入睡時間，24 小時制 HH:mm，例：23:40、00:15。注意上午下午。看不到填空字串"),
  wakeTime: z
    .string()
    .describe("起床時間，24 小時制 HH:mm，例：06:50。看不到填空字串"),
  hours: z
    .number()
    .min(0)
    .max(16)
    .describe("總睡眠時數（小時，小數一位）。截圖上寫 6 小時 30 分就是 6.5。看不到填 0"),
  note: z
    .string()
    .max(40)
    .describe("給使用者的一句話：讀到了什麼、哪些看不清楚。30 字以內。不能提到任何睡眠疾病"),
});

export type WorkoutScreenshot = z.infer<typeof WorkoutScreenshotSchema>;
export type SleepScreenshot = z.infer<typeof SleepScreenshotSchema>;
