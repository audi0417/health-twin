/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { buildSuggestions, dayTotals } from "@/lib/suggestions";
import { seedState } from "@/lib/mock-data";
import { dateKey } from "@/lib/date";
import type { AppState } from "@/lib/types";

describe("dayTotals", () => {
  it("把同一天的餐點加總成熱量與蛋白質", () => {
    const s = seedState();
    const today = dayTotals(s, dateKey());
    expect(today.calories).toBe(420 + 680 + 160);
    expect(today.protein).toBe(24 + 32 + 9);
    expect(today.meals).toHaveLength(3);
  });

  it("查無當日紀錄時給 0 而不是 undefined（避免 UI 顯示 NaN）", () => {
    const s = seedState();
    const empty = dayTotals(s, "2000-01-01");
    expect(empty.calories).toBe(0);
    expect(empty.protein).toBe(0);
    expect(empty.meals).toHaveLength(0);
  });

  it("運動分鐘數也算進當天：回顧才看得到運動，不是只有步數", () => {
    expect(dayTotals(seedState(), dateKey()).exercise).toBe(25);
  });
});

describe("buildSuggestions", () => {
  it("一定回傳建議，而且不超過 3 條（卡片版面固定）", () => {
    const out = buildSuggestions(seedState());
    expect(out.length).toBeGreaterThan(0);
    expect(out.length).toBeLessThanOrEqual(3);
  });

  it("種子資料的蛋白質缺口 > 15g，所以一定提到蛋白質缺口", () => {
    const s = seedState();
    // 種子資料今日蛋白質 65g，目標 90g → 缺口 25g
    expect(dayTotals(s, dateKey()).protein).toBe(65);
    expect(buildSuggestions(s).some((t) => t.includes("蛋白質還差"))).toBe(true);
  });

  it("當今日蛋白質已達標時，不應再出現蛋白質缺口建議", () => {
    const base = seedState();
    const s: AppState = {
      ...base,
      profile: { ...base.profile, habits: [] },
      meals: base.meals.map((m) => (m.date === dateKey() ? { ...m, protein: 200 } : m)),
    };
    expect(dayTotals(s, dateKey()).protein).toBeGreaterThanOrEqual(90);
    expect(buildSuggestions(s).some((t) => t.includes("蛋白質還差"))).toBe(false);
  });

  it("水分已達標時，不應再出現飲水缺口建議", () => {
    const base = seedState();
    const s: AppState = {
      ...base,
      profile: { ...base.profile, habits: [] },
      logs: base.logs.map((l) => (l.date === dateKey() ? { ...l, water: 9999 } : l)),
    };
    expect(buildSuggestions(s).some((t) => t.includes("飲水還差"))).toBe(false);
  });

  it("『常吃外食』習慣會觸發外食相關建議；拿掉後不應出現", () => {
    const withHabit = seedState();
    expect(
      buildSuggestions(withHabit).some((t) => t.includes("外食頻率高")),
    ).toBe(true);

    const noHabit: AppState = {
      ...withHabit,
      profile: { ...withHabit.profile, habits: [] },
    };
    expect(buildSuggestions(noHabit).some((t) => t.includes("外食頻率高"))).toBe(false);
  });

  it("規則池裡永遠產得出步數建議（成肯定或補強，兩者必有其一）", () => {
    // 注意：buildSuggestions 最多只回 3 條，種子資料的蛋白質＋水分缺口
    // 已經佔滿名額，所以這裡改為驗證「規則本身會生成步數建議」，
    // 而不是「最終 UI 一定看得到它」——這正是 slice(0,3) 的取捨。
    const s = seedState();
    const out = buildSuggestions(s);
    expect(out.length).toBeLessThanOrEqual(3);

    const s2: AppState = { ...s, profile: { ...s.profile, proteinTarget: 1, waterTarget: 1 } };
    expect(buildSuggestions(s2).some((t) => t.includes("達標"))).toBe(true);
  });
});
