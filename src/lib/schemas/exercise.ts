import { z } from "zod";

/**
 * 運動菜單的輸出合約
 *
 * 【教學重點】運動類的 schema 有兩個地方特別嚴格：
 *  1. cautions 是「必填且至少兩條」——它是安全閘門，不是裝飾
 *  2. 每個動作都有 rest（組間休息）與 target（部位），
 *     因為初學者最常犯的錯就是「一直做、不休息、代償」
 *
 * 這份合約對應的是 docs/4-2 的 prompt。
 */

export const EXERCISE_LEVELS = ["初學者", "有基礎", "進階"] as const;

export const ExercisePlanSchema = z.object({
  level: z
    .enum(EXERCISE_LEVELS)
    .describe("依輸入資料判斷的體能水準。沒把握就抓初學者"),

  durationMinutes: z.number().min(5).max(120).describe("整份菜單含熱身收身的總分鐘"),

  warmup: z
    .array(
      z.object({
        name: z.string().describe("熱身動作名稱，中文"),
        durationSeconds: z.number().min(20).max(600),
      }),
    )
    .min(3)
    .max(5)
    .describe("熱身，3-5 個動作"),

  mainSet: z
    .array(
      z.object({
        name: z.string().describe("動作名稱，中文"),
        sets: z.number().int().min(1).max(6).describe("組數。初學者上限 3"),
        reps: z.string().describe("次數或秒數，例：12 下 / 30 秒"),
        rest: z.string().describe("組間休息，例：45 秒"),
        target: z.string().describe("訓練部位，例：臀部 / 核心"),
      }),
    )
    .min(3)
    .max(6)
    .describe("主訓練，4-6 個動作"),

  cooldown: z
    .array(
      z.object({
        name: z.string().describe("收身動作名稱，中文"),
        durationSeconds: z.number().min(20).max(600),
      }),
    )
    .min(2)
    .max(3)
    .describe("收身，2-3 個動作"),

  cautions: z
    .array(z.string())
    .min(2)
    .max(4)
    .describe(
      "這份菜單的安全注意事項，2-4 條。必須針對這份菜單的動作與對象，不能是罐頭句子。永遠要包含「疼痛時立即停止」",
    ),

  nextStep: z
    .string()
    .max(40)
    .describe("下次可以怎麼加重一點，30 字以內，具體可執行"),
});

export type ExercisePlan = z.infer<typeof ExercisePlanSchema>;

/** 4-2 客製化選單：固定選項，前端顯示、後端驗證都用這份，不讓任意文字進 prompt */
export const FOCUS_OPTIONS = ["全身", "下肢", "上半身", "核心"] as const;
export const EQUIPMENT_OPTIONS = ["什麼都沒有", "水瓶", "彈力帶", "啞鈴"] as const;
export const LOCATION_OPTIONS = ["在家", "辦公室", "戶外"] as const;
