/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { comparePeriods, periodDays, recordedAverage, trendSeries } from "@/lib/trend";
import { seedState } from "@/lib/mock-data";
import { dateKey, daysAgoKey } from "@/lib/date";

describe("periodDays", () => {
  it("這段期間是最近 n 天，上一段是再往前的 n 天，兩段不重疊", () => {
    const { current, previous } = periodDays(7);
    expect([current.length, previous.length, current[6], previous[6], previous[0]]).toEqual([
      7,
      7,
      dateKey(),
      daysAgoKey(7),
      daysAgoKey(13),
    ]);
  });
});

describe("trendSeries", () => {
  it("沒記錄的日子是 null（圖上留白），不是 0，不補假數字", () => {
    const series = trendSeries(seedState(), ["2000-01-01", dateKey()], "water");
    expect(series).toEqual([null, 1500]);
  });

  it("運動分鐘從運動紀錄加總", () => {
    expect(trendSeries(seedState(), [dateKey()], "exercise")).toEqual([25]);
  });
});

describe("recordedAverage", () => {
  it("平均只算有記錄的日子：沒記的那天不能把平均拉低", () => {
    expect(recordedAverage([null, 6, 8, null])).toBe(7);
  });

  it("整段都沒記錄時回 null，畫面顯示「沒有資料」而不是 0", () => {
    expect(recordedAverage([null, null])).toBeNull();
  });
});

describe("comparePeriods", () => {
  it("跟上一段比的變化百分比", () => {
    expect(comparePeriods(1100, 1000)).toBe(10);
  });

  it("上一段沒有資料時不比較，避免除以零或顯示誤導的 +100%", () => {
    expect(comparePeriods(1100, null)).toBeNull();
  });
});
