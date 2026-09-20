import { z } from "zod";

/**
 * 補水提醒的輸出合約（05 號 prompt）
 *
 * 【教學重點】這是最小的 schema——只有三個欄位。
 * 課堂用它示範「任務越小，schema 越小」：它不需要 wins、不需要趨勢，
 * 因為它的工作只是「告訴你接下來喝多少」。
 */

export const HydrationSchema = z.object({
  status: z
    .enum(["已達標", "偏低", "嚴重不足"])
    .describe("依今日累計飲水量與目標判斷。已達標就誠實說已達標，不要為了給建議而說偏低"),

  suggestion: z
    .string()
    .max(40)
    .describe("一句話的補水建議，25 字以內，要具體（例：未來兩小時內分次喝 400ml）"),

  amount: z
    .number()
    .min(0)
    .max(2000)
    .describe("建議補充的水量（ml）。已達標時為 0"),
});

export type Hydration = z.infer<typeof HydrationSchema>;
