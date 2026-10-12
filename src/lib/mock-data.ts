import type { AppState } from "@/lib/types";
import { dateKey, daysAgoKey } from "@/lib/date";

/**
 * 測試用假資料（只給 src/lib/__tests__ 用，App 本身不讀它）
 *
 * App 的資料全部來自 Supabase；這份資料讓規則引擎的單元測試
 * 有一組固定、可預期的輸入。
 *
 * 課堂討論：為什麼日期要「相對於今天」動態算，而不寫死 2026-09-19？
 *  → 寫死的話，學員 clone 下來打開首頁，「今日」永遠是空的。
 */
export const seedState = (): AppState => {
  const t = dateKey();
  return {
    profile: {
      name: "琳",
      age: 28,
      height: 162,
      weight: 56,
      gender: "女",
      goal: "減脂",
      targetWeight: 52,
      calorieTarget: 2100,
      proteinTarget: 90,
      waterTarget: 2000,
      stepTarget: 8000,
      habits: ["常吃外食", "少喝水"],
      trainingGoal: "減脂",
      experience: "偶爾",
      bodyNotes: "",
    },
    meals: [
      { id: "s1", date: t, time: "08:10", type: "早餐", name: "鮪魚蛋三明治＋無糖豆漿", calories: 420, protein: 24 },
      { id: "s2", date: t, time: "12:30", type: "午餐", name: "雞腿便當（半飯）", calories: 680, protein: 32 },
      { id: "s3", date: t, time: "15:20", type: "點心", name: "無糖優格＋藍莓", calories: 160, protein: 9 },
      { id: "s4", date: daysAgoKey(1), time: "08:00", type: "早餐", name: "燕麥牛奶", calories: 350, protein: 14 },
      { id: "s5", date: daysAgoKey(1), time: "12:40", type: "午餐", name: "鮭魚丼", calories: 720, protein: 35 },
      { id: "s6", date: daysAgoKey(1), time: "19:00", type: "晚餐", name: "牛肉麵", calories: 780, protein: 38 },
      { id: "s7", date: daysAgoKey(2), time: "12:00", type: "午餐", name: "自助餐（三菜一肉）", calories: 650, protein: 30 },
      { id: "s8", date: daysAgoKey(2), time: "19:30", type: "晚餐", name: "蔬菜火鍋", calories: 560, protein: 28 },
      { id: "s9", date: daysAgoKey(3), time: "13:00", type: "午餐", name: "義大利麵", calories: 760, protein: 22 },
      { id: "s10", date: daysAgoKey(3), time: "19:00", type: "晚餐", name: "烤雞胸沙拉", calories: 430, protein: 40 },
      { id: "s11", date: daysAgoKey(4), time: "12:30", type: "午餐", name: "滷肉飯＋燙青菜", calories: 620, protein: 20 },
      { id: "s12", date: daysAgoKey(5), time: "12:00", type: "午餐", name: "壽司 8 貫", calories: 540, protein: 26 },
      { id: "s13", date: daysAgoKey(5), time: "19:00", type: "晚餐", name: "炒飯", calories: 690, protein: 18 },
      { id: "s14", date: daysAgoKey(6), time: "12:10", type: "午餐", name: "雞肉捲餅", calories: 580, protein: 30 },
    ],
    logs: [
      { date: t, water: 1500, steps: 6240, sleep: 7.2, bedTime: "23:40", wakeTime: "06:50", sleepQuality: 4, energy: 4 },
      { date: daysAgoKey(1), water: 1800, steps: 8900, sleep: 6.5, sleepQuality: 3, energy: 3 },
      { date: daysAgoKey(2), water: 1200, steps: 5400, sleep: 7.8 },
      { date: daysAgoKey(3), water: 2100, steps: 10200, sleep: 7.0 },
      { date: daysAgoKey(4), water: 1600, steps: 7300, sleep: 6.2 },
      { date: daysAgoKey(5), water: 1400, steps: 4800, sleep: 7.5 },
      { date: daysAgoKey(6), water: 1900, steps: 9100, sleep: 6.9 },
    ],
    workouts: [
      { id: "w1", date: t, time: "07:00", kind: "快走", minutes: 30, feeling: "剛好" },
      { id: "w2", date: daysAgoKey(1), time: "19:30", kind: "重訓", minutes: 40, feeling: "很累" },
      { id: "w3", date: daysAgoKey(3), time: "18:00", kind: "瑜伽", minutes: 25, feeling: "輕鬆" },
    ],
  };
};
