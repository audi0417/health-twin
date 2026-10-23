import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import {
  EQUIPMENT_OPTIONS,
  ExercisePlanSchema,
  FOCUS_OPTIONS,
  LOCATION_OPTIONS,
} from "@/lib/schemas/exercise";
import { EXERCISE_SYSTEM } from "@/lib/prompts/exercise";
import { loadState } from "@/lib/actions";
import { dateKey, lastNDays } from "@/lib/date";
import { avgOf, dayTotals } from "@/lib/suggestions";
import { buildProfileContext } from "@/lib/prompts/shared";
import type { ExercisePlan } from "@/lib/schemas/exercise";

/**
 * POST /api/analyze-exercise
 *
 * body: { minutes?: number, focus?: string, equipment?: string[], location?: string }
 *
 * 部位、器材、地點只接受固定選項（schemas/exercise.ts），其他值直接丟掉，
 * 不讓任意文字被塞進 prompt。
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
  let body: { minutes?: number; focus?: string; equipment: string[]; location?: string } = {
    equipment: [],
  };
  const pick = (v: unknown, options: readonly string[]) =>
    typeof v === "string" && options.includes(v) ? v : undefined;

  // body 可以是空的（全部用預設值），所以解析失敗不直接退
  try {
    const parsed = (await request.json()) as Record<string, unknown>;
    body = {
      minutes: typeof parsed.minutes === "number" ? parsed.minutes : undefined,
      focus: pick(parsed.focus, FOCUS_OPTIONS),
      equipment: Array.isArray(parsed.equipment)
        ? parsed.equipment.filter((e): e is string => !!pick(e, EQUIPMENT_OPTIONS))
        : [],
      location: pick(parsed.location, LOCATION_OPTIONS),
    };
  } catch {
    // 空 body：用預設值
  }

  const minutes = Math.min(120, Math.max(10, body.minutes ?? 30));

  // 使用者的近期資料＝疲勞指標
  const state = await loadState();
  const { profile } = state;
  const last3 = lastNDays(3).map((d) => dayTotals(state, d));
  // 沒記的那天 sleep 是 0，不能算進平均，否則新帳號永遠被當成「睡眠不足」
  const sleepAvg = avgOf(last3.map((d) => d.sleep).filter((h) => h > 0));
  const stepsToday = dayTotals(state, dateKey()).steps;
  // 4-1 的運動紀錄：近 3 天做了什麼、累不累，讓 AI 避開昨天練過的、累的就排輕一點
  const recentWorkouts = last3
    .flatMap((d) => d.workouts)
    .map((w) => `${w.date} ${w.kind} ${w.minutes} 分鐘（感覺${w.feeling}）`);

  const contextLines = [
    buildProfileContext(profile),
    "",
    "【運動設定】",
    `訓練目標：${profile.trainingGoal}`,
    `運動經驗：${profile.experience}`,
    `身體要注意的地方：${profile.bodyNotes || "無"}`,
    "",
    "【今日與近期狀態】",
    `今天步數 ${stepsToday} 步`,
    `近 3 天運動紀錄：${recentWorkouts.length ? recentWorkouts.join("；") : "無紀錄"}`,
    sleepAvg === null
      ? "近 3 天沒有睡眠紀錄"
      : `近 3 天平均睡眠 ${sleepAvg.toFixed(1)} 小時${sleepAvg < 6 ? "（睡眠不足，請安排低強度或休息）" : ""}`,
    `這次訓練可用時間：${minutes} 分鐘`,
  ];
  if (body.focus) {
    contextLines.push(`使用者想加強的部位：${body.focus}`);
  }
  const gear = body.equipment.filter((e) => e !== "什麼都沒有");
  contextLines.push(
    `手邊的器材：${gear.length ? `${gear.join("、")}（只能用這些，其他器材一律換成替代動作）` : "沒有器材，只用自身體重與家具"}`,
  );
  if (body.location) {
    contextLines.push(
      `運動地點：${body.location}${body.location === "辦公室" ? "（空間小、不能流汗太多、不要有跳躍與趴地動作）" : ""}`,
    );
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
