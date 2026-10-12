/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { buildMealContext } from "@/lib/prompts/analyze-meal";
import { seedState } from "@/lib/mock-data";

const profile = { ...seedState().profile, calorieTarget: 2000, proteinTarget: 90 };

describe("buildMealContext（3-1 依目標給建議）", () => {
  it("AI 讀得到目標，才能依目標給建議", () => {
    expect(buildMealContext({ ...profile, goal: "增肌" }, { calories: 0, protein: 0, mealCount: 0 })).toContain(
      "目前目標：增肌",
    );
  });

  it("給 AI 今天已經吃的量和剩下的額度，它才能引用數字", () => {
    const ctx = buildMealContext(profile, { calories: 1200, protein: 50, mealCount: 2 });
    expect(ctx).toContain("已記 2 餐：熱量 1200 大卡、蛋白質 50 g");
    expect(ctx).toContain("距離熱量目標還有 800 大卡");
    expect(ctx).toContain("蛋白質還差 40 g");
  });

  it("已經超過目標時說超過多少，不會出現「還有 -300 大卡」", () => {
    const ctx = buildMealContext(profile, { calories: 2300, protein: 120, mealCount: 3 });
    expect(ctx).toContain("已經超過熱量目標 300 大卡");
    expect(ctx).toContain("蛋白質已達標");
  });

  it("今天還沒記任何一餐時直接說，不寫「已記 0 餐」", () => {
    expect(buildMealContext(profile, { calories: 0, protein: 0, mealCount: 0 })).toContain(
      "今天還沒有記任何一餐",
    );
  });
});
