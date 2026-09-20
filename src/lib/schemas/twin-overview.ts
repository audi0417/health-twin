import { z } from "zod";

/**
 * 健康分身總覽的輸出合約（08 號 prompt）
 *
 * 【教學重點】這是整門課的「整合」schema——
 * 它不是三個顧問的拼接，而是「找出三個領域共通的弱點」。
 *
 * 注意 nextStep 只能有一個：人一次只能建立一個習慣。
 * 這是課堂上用型別強迫 AI「不要給五個建議」的範例。
 */

export const TwinOverviewSchema = z.object({
  win: z
    .string()
    .max(50)
    .describe("本週做對的一件事，必須引用真實數字（例：有 5 天飲水達標）"),

  weakSpot: z
    .string()
    .max(60)
    .describe(
      "飲食、運動、作息三者交會處的弱點。不是分別列三個缺點，而是找出那個「其實是同一件事」的模式，40 字以內",
    ),

  nextStep: z
    .string()
    .max(60)
    .describe("下週的單一行動計畫，40 字以內。只能有一個，而且要是下週做得到的"),

  missingData: z
    .array(z.string())
    .max(3)
    .describe("完全沒有資料的領域（例：本週沒有睡眠紀錄）。沒有就回空陣列，不要假裝看到"),
});

export type TwinOverview = z.infer<typeof TwinOverviewSchema>;
