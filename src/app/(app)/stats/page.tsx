import Link from "next/link";
import { PageHeader } from "@/components/app/PageHeader";
import { BarChart, Kpi } from "@/components/app/Charts";
import { ReviewCard } from "@/components/app/ReviewCard";
import { TwinOverviewCard } from "@/components/app/TwinOverviewCard";
import { loadState } from "@/lib/actions";
import { dateKey, shortDate, weekdayZh } from "@/lib/date";
import { RANGES, comparePeriods, periodDays, recordedAverage, trendSeries, type Metric, type Range } from "@/lib/trend";

/**
 * 數據頁（Server Component）
 *
 * 【教學重點】圖表全部用純 CSS 畫（div 寬度/高度 = 數值比例），
 * 不用 chart.js / recharts —— 這些長條圖本質就是「一排 div」，
 * 自己畫一次，學員才知道資料怎麼變成視覺。
 *
 * 7／30／90 天切換放在網址（?range=30），頁面仍是 Server Component，
 * 分享網址或重新整理都停在同一段期間。
 */
export default async function Page({ searchParams }: PageProps<"/stats">) {
  const [state, { range: rangeParam }] = await Promise.all([loadState(), searchParams]);
  const range: Range = RANGES.find((r) => String(r) === rangeParam) ?? 7;
  const { profile } = state;
  const { current, previous } = periodDays(range);
  const today = dateKey();

  const chart = (metric: Metric) => {
    const values = trendSeries(state, current, metric);
    const average = recordedAverage(values);
    return {
      rows: current.map((d, i) => ({
        label: range === 7 ? weekdayZh(d) : shortDate(d),
        value: values[i],
        today: d === today,
      })),
      average,
      change: comparePeriods(average, recordedAverage(trendSeries(state, previous, metric))),
    };
  };

  const calories = chart("calories");
  const protein = chart("protein");

  // BMI 只當參考指標，不在課堂上做任何診斷
  // 新帳號還沒填身高體重時不算，避免顯示 NaN / Infinity
  const bmi =
    profile.height > 0 && profile.weight > 0
      ? profile.weight / Math.pow(profile.height / 100, 2)
      : null;
  const bmiLabel =
    bmi === null ? "先到「我的」填身高體重" : bmi < 18.5 ? "偏輕" : bmi < 24 ? "正常" : bmi < 27 ? "過重" : "肥胖";

  return (
    <div className="flex flex-1 flex-col pb-6">
      <PageHeader eyebrow={`Last ${range} days`} title={<span>你的數據</span>} />

      <TwinOverviewCard />

      {/* AI 回顧：骨架秒開，背景 fetch /api/review。
          沒設 AI Key 時顯示提示，下面的圖表完全不受影響。 */}
      <ReviewCard range="daily" />

      <nav className="animate-rise mt-4 grid grid-cols-3 gap-2 px-5" aria-label="期間">
        {RANGES.map((r) => (
          <Link
            key={r}
            href={`/stats?range=${r}`}
            aria-current={r === range ? "page" : undefined}
            className={
              r === range
                ? "rounded-xl bg-primary py-2 text-center text-xs font-semibold text-primary-foreground"
                : "rounded-xl bg-card py-2 text-center text-xs font-medium text-muted-foreground ring-1 ring-black/5"
            }
          >
            {r} 天
          </Link>
        ))}
      </nav>

      <section className="animate-rise mt-4 grid grid-cols-3 gap-2 px-5">
        <Kpi
          label="平均大卡"
          value={calories.average === null ? "—" : Math.round(calories.average).toLocaleString()}
          sub={`目標 ${profile.calorieTarget.toLocaleString()}`}
        />
        <Kpi
          label="平均蛋白質"
          value={protein.average === null ? "—" : `${Math.round(protein.average)}g`}
          sub={`目標 ${profile.proteinTarget}g`}
        />
        <Kpi label="BMI" value={bmi === null ? "—" : bmi.toFixed(1)} sub={bmiLabel} />
      </section>

      <BarChart title="熱量攝取" unit="大卡" color="bg-sage" target={profile.calorieTarget} {...calories} />
      <BarChart title="蛋白質" unit="g" color="bg-stat" target={profile.proteinTarget} {...protein} />
      <BarChart title="飲水" unit="ml" color="bg-water" target={profile.waterTarget} {...chart("water")} />
      <BarChart title="步數" unit="步" color="bg-clay" target={profile.stepTarget} {...chart("steps")} />
      <BarChart
        title="運動"
        unit="分鐘"
        color="bg-sage"
        target={profile.sessionMinutes || undefined}
        targetLabel="每次目標"
        {...chart("exercise")}
      />
      {/* 睡眠沒有個人目標欄位，用睡眠說明書裡成年人 7 小時的基準 */}
      <BarChart
        title="睡眠"
        unit="小時"
        color="bg-primary"
        target={7}
        targetLabel="建議"
        digits={1}
        {...chart("sleep")}
      />
    </div>
  );
}
