import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { DailyReviewSchema, WeeklyReviewSchema } from "@/lib/schemas/review";
import { REVIEW_DAILY_SYSTEM } from "@/lib/prompts/review-daily";
import { REVIEW_WEEKLY_SYSTEM } from "@/lib/prompts/review-weekly";
import { loadState } from "@/lib/actions";
import { addDays, daysBetween, parseClientToday, shortDate, weeklyReviewTarget } from "@/lib/date";
import { getSupabaseServer } from "@/lib/supabase/server";
import { reviewFingerprint } from "@/lib/review-cache";
import { avgOf, dayTotals } from "@/lib/suggestions";
import { buildProfileContext } from "@/lib/prompts/shared";
import type { AppState } from "@/lib/types";

/**
 * GET /api/review?range=daily&today=YYYY-MM-DD  → 今日回顧（資料沒變就用存好的，存在 daily_reviews）
 * GET /api/review?range=weekly&today=YYYY-MM-DD → 每週回顧（一週只產生一次，存在 weekly_reviews）
 *
 * today 由瀏覽器帶來：伺服器在 UTC，台灣早上 8 點前會差一天。
 *
 * 每週回顧：週日產生「這一週」、週一到週六看「上一週」（weeklyReviewTarget）。
 * 那一週已經存過就直接回傳，不叫 AI；還沒存才產生一次並存起來。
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

/**
 * 組【資料】段落。數字以外的欄位（email、id）一律不送給模型
 *
 * daily：今天＋近 7 天；weekly：指定的那一週（週一到週日）＋前一週的平均
 */
function buildDataContext(
  state: AppState,
  range: "daily" | "weekly",
  today: string,
  week: { weekStart: string; weekEnd: string },
) {
  const days =
    range === "weekly"
      ? daysBetween(week.weekStart, week.weekEnd)
      : daysBetween(addDays(today, -6), today);
  const rows = days.map((d) => ({ date: d, ...dayTotals(state, d) }));
  const loggedDays = rows.filter(
    (d) => d.meals.length > 0 || d.sleep > 0 || d.workouts.length > 0,
  ).length;

  const lines = [buildProfileContext(state.profile), ""];
  if (range === "daily") {
    lines.push("【今日紀錄】", dayLine({ date: today, ...dayTotals(state, today) }), "");
  }
  lines.push(
    range === "weekly"
      ? `【這一週的紀錄（${shortDate(week.weekStart)}–${shortDate(week.weekEnd)}，週一到週日）】`
      : "【本週紀錄（近 7 天，含今天）】",
    ...rows.map((d) => `${dayLine(d)}${d.meals.length ? "" : "（無餐點紀錄）"}`),
    "",
    `這一週有紀錄的天數：${loggedDays} / 7`,
  );

  if (range === "weekly") {
    // 這一週 vs 前一週的比較數字——這是 weekly 回顧的核心
    // 平均只算有記的天；一天都沒記就明說，不給模型假的 0
    const prevWeek = daysBetween(addDays(week.weekStart, -7), addDays(week.weekStart, -1)).map(
      (d) => dayTotals(state, d),
    );
    const mealDays = prevWeek.filter((d) => d.meals.length > 0);
    const fmt = (v: number | null, unit: string, digits = 0) =>
      v === null ? "未記" : `${v.toFixed(digits)} ${unit}`;
    lines.push(
      "",
      "【前一週紀錄】",
      `前一週有餐點紀錄的天數：${mealDays.length} / 7`,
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
  const today = parseClientToday(searchParams.get("today"));
  const week = weeklyReviewTarget(today);

  // 讀已登入使用者自己的資料（沒登入會被導到 /login）
  const state = await loadState();
  const supabase = await getSupabaseServer();

  // 每週回顧：這一週存過了就直接回傳，不叫 AI
  if (range === "weekly") {
    const { data: saved, error } = await supabase
      .from("weekly_reviews")
      .select("review, created_at")
      .eq("week_start", week.weekStart)
      .maybeSingle();
    if (error) {
      console.error("[review] 讀取已存的每週回顧失敗", error.message);
      return NextResponse.json(
        { error: "讀不到已存的每週回顧，請確認已執行 supabase/migrations/004_weekly_reviews.sql" },
        { status: 500 },
      );
    }
    if (saved) {
      return NextResponse.json({ ...saved.review, ...week, savedAt: saved.created_at, source: "saved" });
    }
  }

  const context = buildDataContext(state, range, today, week);

  // 今日回顧：今天存過、而且資料一個字都沒變，就直接回傳，不叫 AI。
  // 讀不到（例如還沒跑 005）就照舊重新產生，不讓數據頁壞掉。
  const fingerprint = reviewFingerprint(context);
  if (range === "daily") {
    const { data: saved, error } = await supabase
      .from("daily_reviews")
      .select("review, fingerprint")
      .eq("date", today)
      .maybeSingle();
    if (error) console.error("[review] 讀取已存的今日回顧失敗（還沒跑 005？）", error.message);
    if (saved && saved.fingerprint === fingerprint) {
      return NextResponse.json({ ...saved.review, source: "saved" });
    }
  }

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: range === "weekly" ? WeeklyReviewSchema : DailyReviewSchema,
      system: range === "weekly" ? REVIEW_WEEKLY_SYSTEM : REVIEW_DAILY_SYSTEM,
      messages: [
        {
          role: "user",
          content: `請依以下資料做${range === "weekly" ? "這一週的" : "今日"}回顧。\n\n${context}`,
        },
      ],
    });

    const { data: user } = await supabase.auth.getUser();
    if (range === "weekly") {
      // 存起來，這一週之後都讀這份。兩個分頁同時打開時，只有第一份會存進去
      const { error } = await supabase.from("weekly_reviews").upsert(
        { user_id: user.user?.id, week_start: week.weekStart, review: object },
        { onConflict: "user_id,week_start", ignoreDuplicates: true },
      );
      if (error) console.error("[review] 每週回顧存檔失敗", error.message);
      return NextResponse.json({ ...object, ...week, source: "ai" });
    }

    // 今日回顧：覆蓋今天那份，連同這次的資料指紋
    const { error } = await supabase.from("daily_reviews").upsert(
      {
        user_id: user.user?.id,
        date: today,
        fingerprint,
        review: object,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,date" },
    );
    if (error) console.error("[review] 今日回顧存檔失敗", error.message);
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
