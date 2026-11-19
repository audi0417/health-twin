/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { exerciseMinutesOn, validateWorkout, type WorkoutInput } from "@/lib/exercise";
import type { ExerciseLog } from "@/lib/types";

const ok: WorkoutInput = {
  date: "2026-11-19",
  kind: "跑步",
  minutes: 30,
  steps: 4000,
  calories: 280,
};

describe("validateWorkout", () => {
  it("合理的紀錄可以存", () => {
    expect(validateWorkout(ok)).toBeNull();
  });

  it("分鐘和步數都是 0 的紀錄沒有意義，不讓它存進去", () => {
    expect(validateWorkout({ ...ok, minutes: 0, steps: 0 })).not.toBeNull();
  });

  it("超過資料庫 check 範圍的數字先在這裡擋下，不要等存檔才失敗", () => {
    expect(validateWorkout({ ...ok, minutes: 601 })).not.toBeNull();
  });

  it("資料庫不認得的運動種類要擋下", () => {
    expect(validateWorkout({ ...ok, kind: "游泳" as WorkoutInput["kind"] })).not.toBeNull();
  });
});

describe("exerciseMinutesOn", () => {
  const logs: ExerciseLog[] = [
    { id: "1", date: "2026-11-19", kind: "走路", minutes: 20, steps: 2500, calories: 90 },
    { id: "2", date: "2026-11-19", kind: "重訓", minutes: 40, steps: 0, calories: 200 },
    { id: "3", date: "2026-11-18", kind: "跑步", minutes: 30, steps: 4000, calories: 280 },
  ];

  it("同一天的多筆運動要加總（首頁顯示今天運動了幾分鐘）", () => {
    expect(exerciseMinutesOn(logs, "2026-11-19")).toBe(60);
  });

  it("沒運動的日子是 0，不是 undefined", () => {
    expect(exerciseMinutesOn(logs, "2026-11-17")).toBe(0);
  });
});
