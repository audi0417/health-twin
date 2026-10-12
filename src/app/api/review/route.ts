import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { DailyReviewSchema, WeeklyReviewSchema } from "@/lib/schemas/review";
import { REVIEW_DAILY_SYSTEM } from "@/lib/prompts/review-daily";
import { REVIEW_WEEKLY_SYSTEM } from "@/lib/prompts/review-weekly";
import { loadState } from "@/lib/actions";
import { dateKey, lastNDays, shortDate } from "@/lib/date";
import { avgOf, dayTotals } from "@/lib/suggestions";
import { buildProfileContext } from "@/lib/prompts/shared";
import type { AppState } from "@/lib/types";

/**
 * GET /api/review?range=daily  → 今日回顧
 * GET /api/review?range=weekly → 本週回顧
 *
 * 【教學重點】
 *  - 把「使用者的資料」組成 prompt 的【資料】段落送給模型——
 *    模型只能看到這些數字，不能看到資料庫
 *  - daily 與 weekly 共用同一支 route、同一個 loadState，
 *    只是組的資料範圍與 schema 不同
 *  - 沒設 Key → 503 + needsKey；前端顯示提示，頁面仍可用規則版建議
 */

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** 把某一天的紀錄壓成給模型看的一行 */
function dayLine(d: {
  date: string;
  calories: number;
  protein: number;
  water: number;
  steps: number;
  sleep: number;
  sleepQuality?: number;
  energy?: number;
  exerciseMinutes: number;
}) {
  // 0 代表沒記，寫成「未記」，免得模型把沒記讀成「沒喝水、沒睡覺」
  const or = (v: number, text: string) => (v > 0 ? text : "未記");
  const score = (v: number | undefined) => (v ? `${v}/5` : "未記");
  return (
    `${shortDate(d.date)}：熱量 ${d.calories} 大卡 / 蛋白質 ${d.protein} g / 飲水 ${or(d.water, `${d.water} ml`)}` +
    ` / 步數 ${or(d.steps, `${d.steps}`)} / 運動 ${or(d.exerciseMinutes, `${d.exerciseMinutes} 分鐘`)}` +
    ` / 睡眠 ${or(d.sleep, `${d.sleep} 小時`)} / 睡眠品質 ${score(d.sleepQuality)} / 白天精力 ${score(d.energy)}`
  );
}

/** 組【資料】段落。數字以外的欄位（email、id）一律不送給模型 */
function buildDataContext(state: AppState, range: "daily" | "weekly") {
  const today = dateKey();
  const todayTotals = dayTotals(state, today);
  const week = lastNDays(7).map((d) => ({ date: d, ...dayTotals(state, d) }));
  const loggedDays = week.filter(
    (d) => d.meals.length > 0 || d.sleep > 0 || d.workouts.length > 0,
  ).length;

  const lines = [
    buildProfileContext(state.profile),
    "",
    "【今日紀錄】",
    dayLine({ date: today, ...todayTotals }),
    "",
    "【本週紀錄（近 7 天，含今天）】",
    ...week.map((d) => `${dayLine(d)}${d.meals.length ? "" : "（無餐點紀錄）"}`),
    "",
    `本週有紀錄的天數：${loggedDays} / 7`,
  ];

  if (range === "weekly") {
    // 本週 vs 上週的比較數字——這是 weekly 回顧的核心
    // 平均只算有記的天；一天都沒記就明說，不給模型假的 0
    const prevWeek = lastNDays(14).slice(0, 7).map((d) => dayTotals(state, d));
    const mealDays = prevWeek.filter((d) => d.meals.length > 0);
    const fmt = (v: number | null, unit: string, digits = 0) =>
      v === null ? "未記" : `${v.toFixed(digits)} ${unit}`;
    lines.push(
      "",
      "【上週紀錄（前 7 天）】",
      `上週有餐點紀錄的天數：${mealDays.length} / 7`,
      `平均熱量 ${fmt(avgOf(mealDays.map((d) => d.calories)), "大卡")} / 平均蛋白質 ${fmt(
        avgOf(mealDays.map((d) => d.protein)),
        "g",
      )} / 步數達標天數 ${prevWeek.filter((d) => d.steps >= state.profile.stepTarget).length} 天 / 平均睡眠 ${fmt(
        avgOf(prevWeek.map((d) => d.sleep).filter((h) => h > 0)),
        "小時",
        1,
      )}`,
    );
  }

  return lines.join("\n");
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const range = searchParams.get("range") === "weekly" ? "weekly" : "daily";

  // 讀已登入使用者自己的資料（沒登入會被導到 /login）
  const state = await loadState();

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: range === "weekly" ? WeeklyReviewSchema : DailyReviewSchema,
      system: range === "weekly" ? REVIEW_WEEKLY_SYSTEM : REVIEW_DAILY_SYSTEM,
      messages: [
        {
          role: "user",
          content: `請依以下資料做${range === "weekly" ? "本週" : "今日"}回顧。\n\n${buildDataContext(
            state,
            range,
          )}`,
        },
      ],
    });

    return NextResponse.json({ ...object, source: "ai" });
  } catch (err) {
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json(
        { error: "尚未設定 AI 金鑰", needsKey: true },
        { status: 503 },
      );
    }

    console.error("[review] 產生失敗", err instanceof Error ? err.name : err);
    return NextResponse.json(
      { error: "AI 回顧產生失敗，請稍後再試" },
      { status: 500 },
    );
  }
}
