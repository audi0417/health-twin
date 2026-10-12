import type { Profile } from "@/lib/types";

/**
 * profiles 表的一列 ⇄ 程式裡的 Profile
 *
 * 【教學重點】資料庫慣例是 snake_case（calorie_target），
 * TypeScript 慣例是 camelCase（calorieTarget）。兩邊直接 `as Profile` 硬轉，
 * 型別檢查會過，但執行時 profile.calorieTarget 會是 undefined——
 * 目標值全錯，而且沒有任何錯誤訊息。轉換要寫在一個地方，並且有測試。
 *
 * 新帳號剛建好時，年齡、身高、體重等欄位是 null（trigger 只填了 name），
 * 這裡轉成 0，讓個人檔案頁顯示空白待填，而不是整頁壞掉。
 */

export interface ProfileRow {
  name: string;
  age: number | null;
  height: number | null;
  weight: number | null;
  gender: Profile["gender"] | null;
  goal: string | null; // 舊資料可能還是「維持」「改善作息」，讀進來時轉成「均衡」
  target_weight: number | null;
  calorie_target: number | null;
  protein_target: number | null;
  water_target: number | null;
  step_target: number | null;
  habits: string[] | null;
  // 4-1：002_exercise_sleep.sql 加的欄位；還沒跑 002 的專案讀到 undefined
  training_goal?: Profile["trainingGoal"] | null;
  experience?: Profile["experience"] | null;
  body_notes?: string | null;
}

// 與 supabase/migrations/001_init.sql 的欄位預設值一致
const DEFAULT_TARGETS = {
  calorieTarget: 2000,
  proteinTarget: 90,
  waterTarget: 2000,
  stepTarget: 8000,
};

const GOALS: readonly Profile["goal"][] = ["減脂", "增肌", "均衡"];

/** 課綱改成 減脂／增肌／均衡 之前存的「維持」「改善作息」，都當成「均衡」 */
const toGoal = (goal: string | null): Profile["goal"] =>
  (GOALS as readonly string[]).includes(goal ?? "") ? (goal as Profile["goal"]) : "均衡";

export function profileFromRow(row: ProfileRow): Profile {
  return {
    name: row.name,
    age: row.age ?? 0,
    height: row.height ?? 0,
    weight: row.weight ?? 0,
    gender: row.gender ?? "其他",
    goal: toGoal(row.goal),
    targetWeight: row.target_weight ?? 0,
    calorieTarget: row.calorie_target ?? DEFAULT_TARGETS.calorieTarget,
    proteinTarget: row.protein_target ?? DEFAULT_TARGETS.proteinTarget,
    waterTarget: row.water_target ?? DEFAULT_TARGETS.waterTarget,
    stepTarget: row.step_target ?? DEFAULT_TARGETS.stepTarget,
    habits: row.habits ?? [],
    trainingGoal: row.training_goal ?? "體能提升",
    // 沒填就當新手：AI 教練從保守開始
    experience: row.experience ?? "新手",
    bodyNotes: row.body_notes ?? "",
  };
}

const COLUMN: Record<keyof Profile, keyof ProfileRow> = {
  name: "name",
  age: "age",
  height: "height",
  weight: "weight",
  gender: "gender",
  goal: "goal",
  targetWeight: "target_weight",
  calorieTarget: "calorie_target",
  proteinTarget: "protein_target",
  waterTarget: "water_target",
  stepTarget: "step_target",
  habits: "habits",
  trainingGoal: "training_goal",
  experience: "experience",
  bodyNotes: "body_notes",
};

/** 只轉有傳進來的欄位：個人檔案頁每次只改一個欄位 */
export function profilePatchToRow(patch: Partial<Profile>): Partial<ProfileRow> {
  const row: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    row[COLUMN[key as keyof Profile]] = value;
  }
  return row as Partial<ProfileRow>;
}

/**
 * 編輯模式按「儲存」時，只送出真的有改的欄位。
 * 沒改任何東西就回空物件，呼叫端可以直接略過存檔。
 */
export function diffProfile(saved: Profile, draft: Profile): Partial<Profile> {
  const patch: Record<string, unknown> = {};
  for (const key of Object.keys(COLUMN) as (keyof Profile)[]) {
    const before = saved[key];
    const after = draft[key];
    const same =
      Array.isArray(before) && Array.isArray(after)
        ? before.length === after.length && before.every((v) => after.includes(v))
        : before === after;
    if (!same) patch[key] = after;
  }
  return patch as Partial<Profile>;
}
