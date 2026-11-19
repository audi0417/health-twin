import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { ExercisePlanSchema } from "@/lib/schemas/exercise";
import { EXERCISE_SYSTEM } from "@/lib/prompts/exercise";
import { loadState } from "@/lib/actions";
import { dateKey, lastNDays } from "@/lib/date";
import { exerciseMinutesOn } from "@/lib/exercise";
import { dayTotals } from "@/lib/suggestions";
import { buildProfileContext } from "@/lib/prompts/shared";
import type { ExercisePlan } from "@/lib/schemas/exercise";

/**
 * POST /api/analyze-exercise
 *
 * body: { minutes?: number, focus?: string }
 *
 * 【教學重點】這支 API 示範「AI 建議類應用的安全設計」：
 *  - 前端只傳「有多少時間、想練哪裡」，不傳任何醫療資訊
 *  - 模型看到的是資料庫摘出來的數字（近 7 天睡眠＝疲勞指標），
 *    不是使用者的原始資料
 *  - cautions 是 schema 強制的（至少兩條），不是模型心情好才寫
 *  - 沒設 Key 一樣回 503 + needsKey，前端不崩
 *
 * 疲勞判斷：近 3 天平均睡眠 < 6 小時 → 在 prompt 裡告訴模型
 * 「睡眠不足」，它會主動安排休息或低強度。這是「資料→情境→建議」的範例。
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  let body: { minutes?: number; focus?: string } = {};

  // body 可以是空的（全部用預設值），所以解析失敗不直接退
  try {
    const parsed = (await request.json()) as { minutes?: number; focus?: string };
    body = {
      minutes: typeof parsed.minutes === "number" ? parsed.minutes : undefined,
      focus: typeof parsed.focus === "string" ? parsed.focus : undefined,
    };
  } catch {
    // 空 body：用預設值
  }

  const minutes = Math.min(120, Math.max(10, body.minutes ?? 30));

  // 使用者的近期資料＝疲勞指標
  const state = await loadState();
  const { profile } = state;
  const last3 = lastNDays(3).map((d) => dayTotals(state, d));
  const sleepAvg = last3.reduce((a, d) => a + d.sleep, 0) / 3;
  const stepsToday = dayTotals(state, dateKey()).steps;

  const contextLines = [
    buildProfileContext(profile),
    "",
    "【今日與近期狀態】",
    `今天步數 ${stepsToday} 步`,
    `近 3 天平均睡眠 ${sleepAvg.toFixed(1)} 小時${sleepAvg < 6 ? "（睡眠不足，請安排低強度或休息）" : ""}`,
    `近 7 天運動：${lastNDays(7).map((d) => exerciseMinutesOn(state.exercises, d)).reduce((a, m) => a + m, 0)} 分鐘`,
    `這次訓練可用時間：${minutes} 分鐘`,
    "",
    "【訓練目標】",
    `目標：${profile.trainingGoal ?? "未填"}／運動經驗：${profile.experience ?? "未填（請當作完全新手）"}`,
    `每週想運動：${profile.weeklyDays ? `${profile.weeklyDays} 天` : "未填"}，每次約 ${profile.sessionMinutes ? `${profile.sessionMinutes} 分鐘` : "未填"}`,
  ];
  if (body.focus) {
    contextLines.push(`使用者想加強的部位：${body.focus}`);
  }

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: ExercisePlanSchema,
      system: EXERCISE_SYSTEM,
      messages: [
        {
          role: "user",
          content:
            "請依以下資料設計今天的一份訓練菜單。\n\n" + contextLines.join("\n"),
        },
      ],
    });

    return NextResponse.json(object satisfies ExercisePlan);
  } catch (err) {
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json(
        { error: "尚未設定 AI 金鑰", needsKey: true },
        { status: 503 },
      );
    }

    console.error(
      "[analyze-exercise] 生成失敗",
      err instanceof Error ? err.name : err,
    );
    return NextResponse.json(
      { error: "AI 菜單生成失敗，請稍後再試" },
      { status: 500 },
    );
  }
}
