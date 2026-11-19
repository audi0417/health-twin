/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { diffProfile, profileFromRow, profilePatchToRow, type ProfileRow } from "@/lib/profile-row";

const fullRow: ProfileRow = {
  name: "琳",
  age: 28,
  height: 162,
  weight: 56,
  gender: "女",
  goal: "減脂",
  target_weight: 52,
  calorie_target: 2100,
  protein_target: 95,
  water_target: 2200,
  step_target: 9000,
  habits: ["少喝水"],
};

describe("profileFromRow", () => {
  it("資料庫的 snake_case 目標值要讀進 camelCase 欄位（否則首頁進度與建議全錯）", () => {
    const p = profileFromRow(fullRow);
    expect([p.calorieTarget, p.proteinTarget, p.waterTarget, p.stepTarget, p.targetWeight]).toEqual(
      [2100, 95, 2200, 9000, 52],
    );
  });

  it("剛建好的帳號只有 name：目標值用資料庫預設，頁面不因 null 壞掉", () => {
    const p = profileFromRow({
      ...fullRow,
      age: null,
      height: null,
      weight: null,
      gender: null,
      goal: null,
      target_weight: null,
      calorie_target: null,
      protein_target: null,
      water_target: null,
      step_target: null,
      habits: null,
    });
    expect(p).toMatchObject({ age: 0, calorieTarget: 2000, stepTarget: 8000, habits: [] });
  });
});

describe("profilePatchToRow", () => {
  it("改目標值時寫入資料庫的欄位名是 snake_case（camelCase 會讓更新靜默失敗）", () => {
    expect(profilePatchToRow({ stepTarget: 10000, targetWeight: 50 })).toEqual({
      step_target: 10000,
      target_weight: 50,
    });
  });

  it("只寫有改的欄位，不會把其他欄位蓋成 undefined", () => {
    expect(profilePatchToRow({ age: 30, name: undefined })).toEqual({ age: 30 });
  });
});

describe("diffProfile", () => {
  const saved = profileFromRow(fullRow);

  it("按儲存時只送出有改的欄位，沒動的欄位不會被覆寫", () => {
    expect(diffProfile(saved, { ...saved, weight: 55, goal: "增肌" })).toEqual({
      weight: 55,
      goal: "增肌",
    });
  });

  it("什麼都沒改就不需要存檔", () => {
    expect(diffProfile(saved, { ...saved, habits: [...saved.habits] })).toEqual({});
  });

  it("習慣多勾一個也算有改", () => {
    expect(diffProfile(saved, { ...saved, habits: ["少喝水", "晚睡"] })).toEqual({
      habits: ["少喝水", "晚睡"],
    });
  });
});

describe("訓練目標欄位（002_exercise.sql）", () => {
  it("snake_case 的訓練目標要讀進 camelCase，AI 排菜單才看得到", () => {
    const p = profileFromRow({
      ...fullRow,
      training_goal: "增肌",
      experience: "偶爾運動",
      weekly_days: 3,
      session_minutes: 40,
    });
    expect([p.trainingGoal, p.experience, p.weeklyDays, p.sessionMinutes]).toEqual([
      "增肌",
      "偶爾運動",
      3,
      40,
    ]);
  });

  it("還沒跑 002 的資料庫沒有這些欄位：當成未填，不讓頁面壞掉", () => {
    const p = profileFromRow(fullRow);
    expect([p.trainingGoal, p.experience, p.weeklyDays, p.sessionMinutes]).toEqual([
      undefined,
      undefined,
      0,
      0,
    ]);
  });

  it("存檔時寫回資料庫的 snake_case 欄位名稱", () => {
    expect(profilePatchToRow({ trainingGoal: "體能提升", weeklyDays: 4 })).toEqual({
      training_goal: "體能提升",
      weekly_days: 4,
    });
  });
});
