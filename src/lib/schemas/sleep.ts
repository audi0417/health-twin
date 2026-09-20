import { z } from "zod";

/**
 * 睡眠建議的輸出合約（06 號 prompt）
 *
 * 【教學重點】睡眠是最容易被 AI「腦補原因」的主題
 * （「你最近可能焦慮」），所以這份 schema 刻意**沒有**「原因分析」欄位——
 * 型別不允許它寫，它就不會寫。
 */

export const SleepSchema = z.object({
  bedTime: z
    .string()
    .describe("建議今晚入睡時間，HH:MM 格式（24 小時制）"),

  wakeTime: z
    .string()
    .describe("明天的起床時間，HH:MM 格式。這是固定的基準，由它回推入睡時間"),

  hours: z
    .number()
    .min(0)
    .max(12)
    .describe("建議的睡眠時數（小時）。成年人以 7-8 小時為基準"),

  ritual: z
    .string()
    .max(60)
    .describe("睡前 30 分鐘的建議儀式，40 字以內。必須是行為（例：21:30 後只開暖光）"),

  note: z
    .string()
    .max(60)
    .describe("給使用者的提醒，40 字以內。若睡眠已足夠，這裡寫「目前睡眠時數足夠」"),
});

export type Sleep = z.infer<typeof SleepSchema>;
