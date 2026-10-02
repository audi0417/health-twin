import { z } from "zod";

/**
 * 回顧（每日／每週）的輸出合約
 *
 * 【教學重點】回顧型 AI 最容易犯的錯是「檢討」與「編造」。
 * 這份 schema 用型別強迫它：
 *  - wins 一定要有（先肯定，而且只能引用真實數字）
 *  - lever 只能一個（人一次只能改一件事）
 *  - trend 有「資料不足」這個選項，不夠就不准硬擠出趨勢
 *
 * 對應 docs/4-4 的 prompt。
 */

export const REVIEW_METRICS = ["熱量", "蛋白質", "飲水", "步數", "睡眠"] as const;
export const REVIEW_MOODS = ["穩定", "提醒", "鼓勵"] as const;
export const WEEK_TRENDS = ["上升", "穩定", "下降", "資料不足"] as const;

export const DailyReviewSchema = z.object({
  summary: z
    .string()
    .max(40)
    .describe("用一句話總結今天，30 字以內，語氣溫和，只能引用我給你的數字"),

  wins: z
    .array(z.string())
    .min(0)
    .max(3)
    .describe("今天做到的事，0-3 項。必須引用真實數字（例：飲水 1800ml 已達標），不可以是鼓勵空話"),

  lever: z
    .string()
    .max(40)
    .describe("明天最值得做的一件事，30 字以內。只能有一個，而且必須是明天具體做得到的行動"),

  metricsFocus: z
    .array(
      z.object({
        metric: z.enum(REVIEW_METRICS),
        current: z.string().describe("現在的值，從我給你的資料裡讀"),
        suggestion: z.string().describe("一句建議，不超過 25 字"),
      }),
    )
    .max(2)
    .describe("0-2 項。沒有缺口就回空陣列，不要為了湊數而找毛病"),

  mood: z
    .enum(REVIEW_MOODS)
    .describe("依今天狀態選擇語氣。全達標=穩定、有小缺口=提醒、落差大=鼓勵（不是責備）"),
});

export const WeeklyReviewSchema = DailyReviewSchema.extend({
  trend: z
    .enum(WEEK_TRENDS)
    .describe("整體趨勢。紀錄天數 < 4 天時一律回「資料不足」，不准硬判趨勢"),

  pattern: z
    .string()
    .max(50)
    .describe("這週資料裡最明顯的一個模式，40 字以內。必須是資料裡真的看到的（例：週末步數比平日少 3000），不准寫「你可能壓力大」這種沒有資料支撐的推測"),

  nextWeekFocus: z
    .string()
    .max(40)
    .describe("下週的單一重點，30 字以內。每週只能有一個"),

  dayHighlight: z
    .object({
      date: z.string().describe("YYYY-MM-DD"),
      reason: z.string().describe("為什麼這天最值得，25 字以內"),
    })
    .nullable()
    .describe("這週最值得的一天。真的沒有就回 null，不要隨便挑一天"),
});

export type DailyReview = z.infer<typeof DailyReviewSchema>;
export type WeeklyReview = z.infer<typeof WeeklyReviewSchema>;
