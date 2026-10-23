import type { AppState } from "@/lib/types";
import { dateKey, lastNDays } from "@/lib/date";

/**
 * 資料 → 目標 → 習慣 → 歷史 → 建議 的「推導」工具
 *
 * 【教學重點】這份函式是「規則版健康分身」：完全不用 AI，只用國中數學。
 * 課程 3-1 接上 AI 之後，它會變成「沒有 AI key 時的自動 fallback」——
 * 讓學員在還沒申請 AI 供應商之前，App 就已經能給出像樣的建議。
 *
 * 規則是透明、可解釋的：每一條 if 都對應一個「如果…就建議…」的假設。
 * 課堂討論：規則版與 AI 版的差別在哪？什麼情況規則反而更好？（答案：可除錯、零成本、無幻覺）
 */

export const dayTotals = (s: AppState, date: string) => {
  const meals = s.meals.filter((m) => m.date === date);
  const log = s.logs.find((l) => l.date === date);
  const workouts = s.workouts.filter((w) => w.date === date);
  return {
    calories: meals.reduce((a, m) => a + m.calories, 0),
    protein: meals.reduce((a, m) => a + m.protein, 0),
    water: log?.water ?? 0,
    steps: log?.steps ?? 0,
    sleep: log?.sleep ?? 0,
    // 自評分數沒記就是 undefined，不補 0
    sleepQuality: log?.sleepQuality,
    energy: log?.energy,
    exerciseMinutes: workouts.reduce((a, w) => a + w.minutes, 0),
    meals,
    workouts,
  };
};

/**
 * 平均只算「有記的天」：沒記的那天加總是 0，算進去會把平均拉成假數字
 * （新帳號只記一天，除以 7 就會變成「平均蛋白質 4g」）。一天都沒記回 null。
 */
export const avgOf = (values: number[]): number | null =>
  values.length ? values.reduce((a, v) => a + v, 0) / values.length : null;

export const weekTotals = (s: AppState) =>
  lastNDays(7).map((d) => ({ date: d, ...dayTotals(s, d) }));

/**
 * 規則引擎：看今日缺口、一週平均、目標與習慣，取最重要三條建議。
 * 回傳字串陣列（不是 JSX），是為了 AI 版能用同一個回傳形狀接上 UI。
 */
export const buildSuggestions = (s: AppState): string[] => {
  const { profile } = s;
  const today = dayTotals(s, dateKey());
  const week = lastNDays(7).map((d) => dayTotals(s, d));
  const mealDays = week.filter((d) => d.meals.length > 0);
  const avgCal = avgOf(mealDays.map((d) => d.calories));
  const avgProtein = avgOf(mealDays.map((d) => d.protein));
  const stepLoggedDays = week.filter((d) => d.steps > 0).length;
  const stepDays = week.filter((d) => d.steps >= profile.stepTarget).length;
  const out: string[] = [];

  // 1. 今日缺口：蛋白質
  const proteinGap = profile.proteinTarget - today.protein;
  if (proteinGap > 15)
    out.push(`今日蛋白質還差 ${proteinGap}g，晚餐可加一份烤雞胸或無糖豆漿，補足每日目標。`);

  // 2. 今日缺口：水分
  const waterGap = profile.waterTarget - today.water;
  if (waterGap > 300)
    out.push(`今天飲水還差 ${waterGap}ml，建議每小時補充 200ml，晚上 9 點前完成。`);

  // 3. 一週平均 vs 目標（依目標不同給不同建議）；一天都沒記就不評論
  const span = `近 7 天有記錄的 ${mealDays.length} 天`;
  if (profile.goal === "減脂" && avgCal !== null && avgCal > profile.calorieTarget)
    out.push(
      `${span}平均攝取 ${Math.round(avgCal)} 大卡，略高於目標 ${profile.calorieTarget}，可從主食減量 1/4 開始。`,
    );
  else if (profile.goal === "增肌" && avgProtein !== null && avgProtein < profile.proteinTarget)
    out.push(
      `${span}平均蛋白質 ${Math.round(avgProtein)}g，增肌建議每餐至少 30g，早餐先加一顆蛋。`,
    );

  // 4. 習慣：外食、跳餐、晚睡宵夜
  if (profile.habits.includes("常吃外食"))
    out.push("外食頻率高，點餐時優先選蒸、烤、滷，並請店家少醬，能省下約 150 大卡。");
  if (profile.habits.includes("常跳過早餐"))
    out.push("你常跳過早餐，試試前一晚準備隔夜燕麥，10 點前補到 20g 蛋白質。");
  if (profile.habits.includes("晚睡") || profile.habits.includes("宵夜習慣"))
    out.push("晚睡與宵夜會提高隔日食慾，建議 22:30 後只喝溫水或無糖茶。");

  // 5. 步數達標天數（成肯定或補強）；這週完全沒記步數就不評論
  if (stepLoggedDays === 0) {
    // 沒資料不算「沒達標」
  } else if (stepDays >= 4)
    out.push(`本週已有 ${stepDays} 天步行達標，可加入 10 分鐘晚餐後散步鞏固習慣。`);
  else out.push(`本週僅 ${stepDays} 天步數達標，午休後走 15 分鐘就能補上約 1,500 步。`);

  return out.slice(0, 3);
};
