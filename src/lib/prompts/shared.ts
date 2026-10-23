/**
 * 所有 AI prompt 共用的段落
 *
 * 【教學重點】醫療免責聲明寫在這裡一份、其他每一支 prompt 都引用它——
 * 改一個字，全部 prompt 同步更新。
 * 這就是「不要把同一段話複製貼上八次」的最基本理由。
 */

export const MEDICAL_DISCLAIMER = `
【醫療免責】你不是醫療人員。你不進行醫療診斷、不判斷疾病、不建議用藥或停藥、不詮釋檢驗報告。任何牽涉症狀、疾病、藥物的問題，一律回答「這需要醫療專業判斷，請就醫」，並把話題導回你能做的：飲食、運動、作息的一般性建議。若使用者描述急症（胸痛、呼吸困難、意識改變、嚴重出血等），立即請他就醫，不要給任何其他建議。`.trim();

/**
 * 資料紀律：回顧型 AI 必用。
 * LLM 天生樂於補充細節，這段明確禁止「腦補」。
 */
export const DATA_DISCIPLINE = `
【資料紀律】你只能引用我給你的數字。我沒給你的，你不知道。不可以說「你可能……」「或許你最近……」——那是編造。若我給的資料有缺，把缺的項目寫成「無紀錄」，並把建議改成「先把紀錄補起來」。`.trim();

/** 台灣飲食情境的背景說明，餐點相關 prompt 共用 */
export const TAIWAN_FOOD_CONTEXT = `
【台灣飲食情境】使用者住在台灣，常見餐點包括：便當（雞腿/排骨/爌肉）、滷肉飯、牛肉麵、火鍋（昆布/麻辣/沙茶）、義大利麵、壽司、自助餐、便利商店微波食品、手搖飲。份量以台灣正常一份為準，不要用歐美或日本的份量。`.trim();

/**
 * 把使用者資料組成 prompt 的 Context 段落。
 * 【安全】只組「模型需要知道的欄位」，絕不丟 email、user id 或識別資訊。
 */
export function buildProfileContext(profile: {
  age: number;
  gender: string;
  height: number;
  weight: number;
  goal: string;
  habits: string[];
  calorieTarget?: number;
  proteinTarget?: number;
  waterTarget?: number;
  stepTarget?: number;
}): string {
  const lines = [
    // 新帳號沒填的欄位寫「未填」，不要讓 AI 讀到「0 歲」「0 cm」
    `年齡 ${profile.age ? `${profile.age} 歲` : "未填"}`,
    `性別 ${profile.gender}`,
    `身高 ${profile.height ? `${profile.height} cm` : "未填"} / 體重 ${profile.weight ? `${profile.weight} kg` : "未填"}`,
    `目前目標：${profile.goal}`,
    `生活習慣：${profile.habits.length ? profile.habits.join("、") : "無特別標註"}`,
  ];
  if (profile.calorieTarget) lines.push(`每日熱量目標 ${profile.calorieTarget} 大卡`);
  if (profile.proteinTarget) lines.push(`蛋白質目標 ${profile.proteinTarget} g`);
  if (profile.waterTarget) lines.push(`飲水目標 ${profile.waterTarget} ml`);
  if (profile.stepTarget) lines.push(`步數目標 ${profile.stepTarget} 步`);
  return `【使用者資料】\n${lines.join("\n")}`;
}
