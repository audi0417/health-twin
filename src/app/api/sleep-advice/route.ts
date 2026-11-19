import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { SleepSchema } from "@/lib/schemas/sleep";
import { SLEEP_SYSTEM } from "@/lib/prompts/sleep";
import { loadState } from "@/lib/actions";
import { lastNDays, shortDate } from "@/lib/date";
import { sleepContextLines } from "@/lib/sleep";

/**
 * GET /api/sleep-advice
 *
 * 「今晚的建議」（4-3）：看最近 7 天的睡眠紀錄與晚餐時間，建議今晚幾點上床。
 * 一筆睡眠都沒有就不叫 AI（回 empty），沒有資料的建議只會是腦補。
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET() {
  const state = await loadState();
  const days = lastNDays(7);
  const sleepLines = sleepContextLines(state.logs, days);
  if (sleepLines.length === 0) return NextResponse.json({ empty: true });

  const dinners = days.flatMap((d) => {
    const dinner = state.meals.find((m) => m.date === d && m.type === "晚餐");
    return dinner ? [`${shortDate(d)} 晚餐 ${dinner.time}`] : [];
  });

  const prompt = [
    "【最近 7 天睡眠】",
    ...sleepLines,
    "",
    "【晚餐時間】",
    ...(dinners.length ? dinners : ["沒有紀錄"]),
    "",
    "請建議今晚的入睡時間與睡前儀式。",
  ].join("\n");

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: SleepSchema,
      system: SLEEP_SYSTEM,
      prompt,
    });
    return NextResponse.json(object);
  } catch (err) {
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json({ error: "尚未設定 AI 金鑰", needsKey: true }, { status: 503 });
    }
    console.error("[sleep-advice] 產生失敗", err instanceof Error ? err.name : err);
    return NextResponse.json({ error: "今晚的建議暫時無法產生" }, { status: 500 });
  }
}
