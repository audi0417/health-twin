/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { addToLog, logFromRow, sleepHours } from "@/lib/daily-log";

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

describe("sleepHours", () => {
  it("跨過半夜要算對：23:30 睡、06:30 起是 7 小時，不是負的", () => {
    expect(sleepHours("23:30", "06:30")).toBe(7);
  });

  it("過了半夜才睡：00:30 睡、07:00 起是 6.5 小時", () => {
    expect(sleepHours("00:30", "07:00")).toBe(6.5);
  });

  it("午睡這種同一天內的也算得出來", () => {
    expect(sleepHours("13:00", "13:45")).toBe(0.8);
  });

  it("格式不對或兩個時間一樣時回 null，不要算出 0 或 24 小時", () => {
    expect(sleepHours("25:00", "07:00")).toBeNull();
    expect(sleepHours("", "07:00")).toBeNull();
    expect(sleepHours("07:00", "07:00")).toBeNull();
  });
});

describe("logFromRow", () => {
  it("snake_case 的睡眠欄位要讀進 camelCase（否則品質與精力永遠是空的）", () => {
    const log = logFromRow({
      date: "2026-09-24",
      water: 1200,
      steps: 5000,
      sleep: "6.5",
      bed_time: "00:30",
      wake_time: "07:00",
      sleep_quality: 3,
      energy: 2,
      sleep_note: "半夜醒一次",
    });
    expect(log).toMatchObject({ sleep: 6.5, bedTime: "00:30", sleepQuality: 3, energy: 2 });
  });

  it("沒記的品質與精力是 undefined，不是 0（0 分和沒記是兩回事）", () => {
    const log = logFromRow({ date: "2026-09-24", water: 0, steps: 0, sleep: 0 });
    expect(log.sleepQuality).toBeUndefined();
    expect(log.energy).toBeUndefined();
  });
});
