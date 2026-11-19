/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { logFromRow, sleepHours, sleepContextLines } from "@/lib/sleep";
import type { DailyLog } from "@/lib/types";

describe("sleepHours", () => {
  it("23:30 睡、07:00 起是 7.5 小時：跨午夜不能算成負的（4-3 常見錯誤）", () => {
    expect(sleepHours("23:30", "07:00")).toBe(7.5);
  });

  it("凌晨才睡也算對", () => {
    expect(sleepHours("01:15", "08:45")).toBe(7.5);
  });

  it("少填一個時間就不算，讓使用者自己填時數", () => {
    expect(sleepHours("23:30", undefined)).toBeNull();
  });
});

describe("logFromRow", () => {
  it("資料庫的 time 欄位（23:20:00）轉成 HH:MM，星等轉成 camelCase", () => {
    const log = logFromRow({
      date: "2026-11-19",
      water: 1500,
      steps: 6000,
      sleep: 7,
      bed_time: "23:20:00",
      wake_time: "06:50:00",
      sleep_quality: 4,
      energy: 3,
    });
    expect([log.bedTime, log.wakeTime, log.sleepQuality, log.energy]).toEqual([
      "23:20",
      "06:50",
      4,
      3,
    ]);
  });

  it("還沒跑 003 的資料庫沒有這些欄位：當成未填，不讓頁面壞掉", () => {
    const log = logFromRow({ date: "2026-11-19", water: 0, steps: 0, sleep: 0 });
    expect([log.bedTime, log.sleepQuality]).toEqual([undefined, undefined]);
  });

  it("sleep 是 numeric，PostgREST 可能回字串；要轉回數字才能畫圖、加總", () => {
    expect(logFromRow({ date: "2026-11-19", water: 0, steps: 0, sleep: "6.5" }).sleep).toBe(6.5);
  });
});

describe("sleepContextLines", () => {
  const logs: DailyLog[] = [
    {
      date: "2026-11-18",
      water: 0,
      steps: 0,
      sleep: 6.5,
      bedTime: "00:30",
      wakeTime: "07:00",
      sleepQuality: 2,
    },
    { date: "2026-11-17", water: 1200, steps: 3000, sleep: 0 },
  ];

  it("只把有記睡眠的日子交給 AI：沒記的那天不能變成「睡了 0 小時」", () => {
    const lines = sleepContextLines(logs, ["2026-11-17", "2026-11-18"]);
    expect(lines).toEqual(["11/18 睡 6.5 小時，入睡 00:30，起床 07:00，品質 2/5"]);
  });
});
