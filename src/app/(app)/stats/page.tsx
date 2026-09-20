import { PageHeader } from "@/components/app/PageHeader";
import { BarChart, Kpi, SleepRow } from "@/components/app/Charts";
import { ReviewCard } from "@/components/app/ReviewCard";
import { loadState } from "@/lib/actions";
import { dateKey, lastNDays, weekdayZh } from "@/lib/date";
import { dayTotals } from "@/lib/suggestions";

/**
 * 數據頁（Server Component）
 *
 * 【教學重點】圖表全部用純 CSS 畫（div 寬度/高度 = 數值比例），
 * 不用 chart.js / recharts —— 這些長條圖本質就是「一排 div」，
 * 自己畫一次，學員才知道資料怎麼變成視覺。
 */
export default async function Page() {
  const { state, source } = await loadState();
  const { profile } = state;
  const days = lastNDays(7);
  const rows = days.map((d) => ({ date: d, ...dayTotals(state, d) }));
  const today = dateKey();

  const avg = (k: "calories" | "protein" | "water" | "steps" | "sleep") =>
    rows.reduce((a, r) => a + r[k], 0) / rows.length;

  // BMI 只當參考指標，不在課堂上做任何診斷
  const bmi = profile.weight / Math.pow(profile.height / 100, 2);
  const bmiLabel = bmi < 18.5 ? "偏輕" : bmi < 24 ? "正常" : bmi < 27 ? "過重" : "肥胖";

  return (
    <div className="flex flex-1 flex-col pb-6">
      <PageHeader eyebrow="Last 7 days" title={<span>你的數據</span>} />

      {source === "demo" && (
        <div className="mx-5 mb-3 rounded-xl bg-clay/10 px-3 py-2 text-[11px] font-medium text-clay">
          Demo 資料模式
        </div>
      )}

      {/* AI 回顧：骨架秒開，背景 fetch /api/review。
          沒設 AI Key 時顯示提示，下面的圖表完全不受影響。 */}
      <ReviewCard range="daily" />

      <section className="animate-rise grid grid-cols-3 gap-2 px-5">
        <Kpi
          label="平均大卡"
          value={Math.round(avg("calories")).toLocaleString()}
          sub={`目標 ${profile.calorieTarget.toLocaleString()}`}
        />
        <Kpi
          label="平均蛋白質"
          value={`${Math.round(avg("protein"))}g`}
          sub={`目標 ${profile.proteinTarget}g`}
        />
        <Kpi label="BMI" value={bmi.toFixed(1)} sub={bmiLabel} />
      </section>

      <BarChart
        title="熱量攝取"
        unit="大卡"
        color="bg-sage"
        rows={rows.map((r) => ({
          label: weekdayZh(r.date),
          value: r.calories,
          today: r.date === today,
        }))}
        target={profile.calorieTarget}
      />
      <BarChart
        title="蛋白質"
        unit="g"
        color="bg-stat"
        rows={rows.map((r) => ({
          label: weekdayZh(r.date),
          value: r.protein,
          today: r.date === today,
        }))}
        target={profile.proteinTarget}
      />
      <BarChart
        title="飲水"
        unit="ml"
        color="bg-water"
        rows={rows.map((r) => ({
          label: weekdayZh(r.date),
          value: r.water,
          today: r.date === today,
        }))}
        target={profile.waterTarget}
      />
      <BarChart
        title="步數"
        unit="步"
        color="bg-clay"
        rows={rows.map((r) => ({
          label: weekdayZh(r.date),
          value: r.steps,
          today: r.date === today,
        }))}
        target={profile.stepTarget}
      />

      <section className="animate-rise mt-4 px-5">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold text-muted-foreground">睡眠</p>
            <p className="font-display text-sm font-semibold">
              平均 {avg("sleep").toFixed(1)} 小時
            </p>
          </div>
          <SleepRow
            rows={rows.map((r) => ({
              label: weekdayZh(r.date),
              hours: r.sleep,
            }))}
          />
        </div>
      </section>
    </div>
  );
}
