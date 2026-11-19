/**
 * 《智慧健康分身》共用型別
 *
 * 這些型別是「資料合約」：前端表單、資料庫欄位、AI 輸出格式三者都對到它。
 * 課堂上會示範：先定 型別 → 寫 UI → 接 AI → 最後存資料庫，全程同一份形狀。
 */

export type MealType = "早餐" | "午餐" | "晚餐" | "點心";

/** useId() 產生；date/time 用字串是為了 JSON 序列化與資料庫 date 欄位對齊 */
export interface MealRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  type: MealType;
  name: string;
  calories: number;
  protein: number;
  photo?: string; // Supabase Storage 路徑或 data URL
  note?: string;
}

export interface DailyLog {
  date: string; // YYYY-MM-DD
  water: number; // ml
  steps: number;
  sleep: number; // hours
  // 4-3 睡眠細節（003_sleep.sql）。undefined 代表沒記
  bedTime?: string; // HH:MM
  wakeTime?: string; // HH:MM
  sleepQuality?: number; // 1-5
  energy?: number; // 1-5
}

export type ExerciseKind = "走路" | "跑步" | "重訓" | "瑜伽" | "其他";

export interface ExerciseLog {
  id: string;
  date: string; // YYYY-MM-DD
  kind: ExerciseKind;
  minutes: number;
  steps: number;
  calories: number;
}

export type Gender = "女" | "男" | "其他";
export type Goal = "減脂" | "增肌" | "維持" | "改善作息";
export type TrainingGoal = "減脂" | "增肌" | "體能提升";
export type Experience = "完全新手" | "偶爾運動" | "規律運動";

export interface Profile {
  name: string;
  age: number;
  height: number; // cm
  weight: number; // kg
  gender: Gender;
  goal: Goal;
  targetWeight: number;
  calorieTarget: number;
  proteinTarget: number; // g
  waterTarget: number; // ml
  stepTarget: number;
  habits: string[];
  // 4-1 訓練目標（002_exercise.sql）。0／undefined 代表未填
  trainingGoal?: TrainingGoal;
  experience?: Experience;
  weeklyDays: number;
  sessionMinutes: number;
}

export interface AppState {
  profile: Profile;
  meals: MealRecord[];
  logs: DailyLog[];
  exercises: ExerciseLog[];
}

/** 健康習慣清單：固定選項，避免自由輸入造成 AI 與統計的兜不住 */
export const HABIT_OPTIONS = [
  "常吃外食",
  "常跳過早餐",
  "晚睡",
  "久坐",
  "喝含糖飲料",
  "每週運動 3 次以上",
  "少喝水",
  "宵夜習慣",
] as const;

/** 拍照頁 AI 辨識回傳、進入表單前由使用者「確認」的預填結果 */
export interface MealRecognition {
  name: string;
  type: MealType;
  calories: number;
  protein: number;
  confidence: number; // 0-1
  items: string[]; // 辨識到的食材／品項
}
