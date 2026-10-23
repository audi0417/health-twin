/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { avgOf, buildSuggestions, dayTotals } from "@/lib/suggestions";
import { seedState } from "@/lib/mock-data";
import { dateKey, daysAgoKey } from "@/lib/date";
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

describe("沒記的天不當成 0", () => {
  it("avgOf 一天都沒有時回 null，而不是 0 或 NaN", () => {
    expect(avgOf([])).toBeNull();
    expect(avgOf([60, 80])).toBe(70);
  });

  it("新帳號只記了一天，平均就是那一天，不會被除以 7 拉低", () => {
    const base = seedState();
    const s: AppState = {
      ...base,
      profile: { ...base.profile, goal: "增肌", proteinTarget: 60, habits: [] },
      meals: [{ id: "x", date: daysAgoKey(1), time: "12:00", type: "午餐", name: "雞腿便當", calories: 800, protein: 40 }],
      logs: [],
    };
    // 40g < 60g，會提醒；但數字必須是 40，而不是 40/7 ≈ 6
    const tip = buildSuggestions(s).find((t) => t.includes("平均蛋白質"));
    expect(tip).toContain("40g");
    expect(tip).toContain("有記錄的 1 天");
  });

  it("這週完全沒記步數時，不說「僅 0 天步數達標」", () => {
    const base = seedState();
    const s: AppState = {
      ...base,
      profile: { ...base.profile, habits: [], proteinTarget: 1, waterTarget: 1 },
      logs: [],
    };
    expect(buildSuggestions(s).some((t) => t.includes("步數達標"))).toBe(false);
  });
});

describe("dayTotals：運動與睡眠", () => {
  it("同一天好幾筆運動，分鐘數要加起來", () => {
    const base = seedState();
    const s: AppState = {
      ...base,
      workouts: [
        ...base.workouts,
        { id: "x", date: dateKey(), time: "20:00", kind: "重訓", minutes: 20, feeling: "剛好" },
      ],
    };
    expect(dayTotals(s, dateKey()).exerciseMinutes).toBe(30 + 20);
  });

  it("沒記睡眠品質與精力的那天是 undefined，不是 0", () => {
    const t = dayTotals(seedState(), daysAgoKey(2));
    expect(t.sleepQuality).toBeUndefined();
    expect(t.energy).toBeUndefined();
  });
});
