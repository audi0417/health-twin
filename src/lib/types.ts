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
  sleep: number; // hours（這一天的「昨晚」睡了多久）
  // 4-3 睡眠與精力：沒記就是 undefined，不要當成 0
  bedTime?: string; // HH:mm，昨晚幾點睡
  wakeTime?: string; // HH:mm，今天幾點起
  sleepQuality?: number; // 1-5，自評
  energy?: number; // 1-5，今天白天的精力，自評
  sleepNote?: string;
}

/** 4-1 運動紀錄：一天可以有好幾筆 */
export const WORKOUT_KINDS = ["快走", "慢跑", "重訓", "瑜伽", "游泳", "騎車"] as const;
export const WORKOUT_FEELINGS = ["輕鬆", "剛好", "很累"] as const;
export type WorkoutFeeling = (typeof WORKOUT_FEELINGS)[number];

export interface WorkoutRecord {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  kind: string; // WORKOUT_KINDS 之一，或使用者自己填
  minutes: number;
  feeling: WorkoutFeeling;
  calories?: number; // 運動 App 截圖讀到才有
}

export type Gender = "女" | "男" | "其他";
export type Goal = "減脂" | "增肌" | "維持" | "改善作息";
/** 4-1 訓練目標與運動經驗：AI 教練排菜單時讀這兩個 */
export type TrainingGoal = "減脂" | "增肌" | "體能提升";
export type ExerciseExperience = "新手" | "偶爾" | "規律";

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
  trainingGoal: TrainingGoal;
  experience: ExerciseExperience;
  bodyNotes: string; // 身體要注意的地方，例：膝蓋不好
}

export interface AppState {
  profile: Profile;
  meals: MealRecord[];
  logs: DailyLog[];
  workouts: WorkoutRecord[];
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
