import { z } from "zod";

/**
 * 拍照辨識的輸出合約
 *
 * 【教學重點】zod 的 schema 不只是「型別」，它會被送給模型。
 * 每個欄位的 .describe() 就是給模型看的指令——
 * 描述越具體，模型回的數字越穩。
 *
 * 這份 schema 同時是：
 *  - AI 的輸出格式（generateObject）
 *  - 前端表單預填的資料形狀（MealRecognition）
 *  - 之後存進資料庫前的檢查
 * 三者共用一份，所以改一個地方全部同步。
 */

export const MEAL_TYPES = ["早餐", "午餐", "晚餐", "點心"] as const;

export const MEAL_SITUATIONS = [
  "日常",
  "便利商店",
  "火鍋",
  "運動前",
  "運動後",
  "聚餐",
] as const;

export const MealRecognitionSchema = z.object({
  name: z
    .string()
    .min(1)
    .max(30)
    .describe("這一餐的名稱，10 字以內，繁體中文，例：雞腿便當"),

  type: z
    .enum(MEAL_TYPES)
    .describe("餐別。若照片或上下文無法判斷，用使用者提供的餐別"),

  calories: z
    .number()
    .min(0)
    .max(5000)
    .describe("估計總熱量（大卡）。以台灣常見份量為準，正常一份"),

  protein: z
    .number()
    .min(0)
    .max(300)
    .describe("估計總蛋白質（公克）"),

  confidence: z
    .number()
    .min(0)
    .max(1)
    .describe(
      "對這次辨識的信心（0-1）。光線差、包裝背面沒拍到、品項太雜時要降到 0.5 以下，不要裝得很確定",
    ),

  items: z
    .array(z.string())
    .describe("辨識到的品項或食材（只列有把握的，不確定不要寫）"),

  situation: z
    .enum(MEAL_SITUATIONS)
    .describe("從照片內容判斷的用餐情境"),

  situationNote: z
    .string()
    .max(40)
    .describe("這個情境下最該注意的一件事，30 字以內"),

  advice: z
    .string()
    .max(60)
    .describe(
      "依使用者的目標與今天已經吃的量，給這一餐一句建議，40 字以內。只講一件最重要的事，要引用數字，不說教、不用「你應該」。照片不是食物時寫「這張照片沒有餐點」",
    ),
});

export type MealRecognition = z.infer<typeof MealRecognitionSchema>;
