/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { addToLog } from "@/lib/daily-log";

const today = { date: "2026-09-24", water: 800, steps: 3000, sleep: 7 };

describe("addToLog", () => {
  it("記一杯水是加到今天的總量上，不是覆蓋（否則今天的飲水會越記越少）", () => {
    expect(addToLog(today, today.date, { water: 250 }).water).toBe(1050);
  });

  it("記步數時不動到飲水與睡眠", () => {
    const next = addToLog(today, today.date, { steps: 2000 });
    expect([next.steps, next.water, next.sleep]).toEqual([5000, 800, 7]);
  });

  it("當天還沒有紀錄時從 0 開始算", () => {
    expect(addToLog(undefined, "2026-09-24", { water: 500 })).toEqual({
      date: "2026-09-24",
      water: 500,
      steps: 0,
      sleep: 0,
    });
  });

  it("多打一個 0 也不會超過單日上限", () => {
    expect(addToLog(today, today.date, { water: 25000 }).water).toBe(10000);
  });
});
