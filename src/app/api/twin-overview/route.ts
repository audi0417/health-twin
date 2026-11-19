import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { TwinOverviewSchema } from "@/lib/schemas/twin-overview";
import { TWIN_OVERVIEW_SYSTEM } from "@/lib/prompts/twin-overview";
import { loadState } from "@/lib/actions";
import { lastNDays, shortDate } from "@/lib/date";
import { dayTotals } from "@/lib/suggestions";
import { buildProfileContext } from "@/lib/prompts/shared";

/**
 * GET /api/twin-overview
 *
 * 「健康分身總覽」（5-1）：同時看最近 7 天的飲食、運動、睡眠與個人目標，
 * 只給下週一個行動。7 天都沒記錄就不叫 AI（回 empty）。
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const state = await loadState();
  const days = lastNDays(7);
  const week = days.map((d) => ({ date: d, ...dayTotals(state, d) }));
  const recorded = week.filter(
    (d) => d.meals.length > 0 || d.sleep > 0 || d.exercise > 0 || d.water > 0,
  );
  if (recorded.length === 0) return NextResponse.json({ empty: true });

  const workouts = state.exercises
    .filter((e) => days.includes(e.date))
    .map((e) => `${shortDate(e.date)} ${e.kind} ${e.minutes} 分鐘`);

  const prompt = [
    buildProfileContext(state.profile),
    "",
    "【最近 7 天每日紀錄】（沒寫到的項目就是沒記錄）",
    ...recorded.map(
      (d) =>
        `${shortDate(d.date)}：熱量 ${d.calories} 大卡 / 蛋白質 ${d.protein} g / 飲水 ${d.water} ml / 步數 ${d.steps} / 睡眠 ${d.sleep} 小時`,
    ),
    `（7 天中有 ${recorded.length} 天有記錄）`,
    "",
    "【本週運動紀錄】",
    ...(workouts.length ? workouts : ["這週沒有運動紀錄"]),
  ].join("\n");

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: TwinOverviewSchema,
      system: TWIN_OVERVIEW_SYSTEM,
      prompt,
    });
    return NextResponse.json(object);
  } catch (err) {
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json({ error: "尚未設定 AI 金鑰", needsKey: true }, { status: 503 });
    }
    console.error("[twin-overview] 產生失敗", err instanceof Error ? err.name : err);
    return NextResponse.json({ error: "總覽暫時無法產生" }, { status: 500 });
  }
}
