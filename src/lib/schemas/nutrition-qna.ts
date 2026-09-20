import { z } from "zod";

/**
 * 飲食問答的輸出合約（07 號 prompt）
 *
 * 【教學重點】這支吃「文字」、01 號吃「照片」。
 * 課堂用它對比：同一個領域，兩種輸入模式，共用同一份台灣飲食情境。
 *
 * options 是這份 schema 的核心——它強迫 AI 給「具體可選的選項」，
 * 而不是「你要注意均衡」這種沒有資訊量的話。
 */

export const NutritionQaSchema = z.object({
  answer: z
    .string()
    .max(300)
    .describe("回答本體，200 字以內。先回答問題本身，不要先說教"),

  options: z
    .array(
      z.object({
        label: z.string().max(20).describe("選項名稱，例：超商茶葉蛋＋無糖豆漿"),
        detail: z
          .string()
          .max(40)
          .describe("這個選項的細節，要含數字（例：約 20g 蛋白質、250 大卡）"),
      }),
    )
    .max(3)
    .describe("0-3 個具體選項，依取得成本排序（便利商店 / 自助餐 / 餐廳各一個）"),

  caution: z
    .string()
    .max(60)
    .nullable()
    .describe("這個問題需要注意的地方，40 字以內。沒有就回 null"),
});

export type NutritionQa = z.infer<typeof NutritionQaSchema>;
