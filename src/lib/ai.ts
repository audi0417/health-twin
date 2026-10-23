import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * AI 模型設定（Demo 版只接 Google Gemini）
 *
 * 【教學重點】
 *  - 前端永遠只 fetch("/api/...")，不知道後面是哪家模型
 *  - API Key 從 process.env 讀，不寫進程式碼
 *  - 沒設 Key 時丟清楚的錯，訊息告訴你「缺哪個環境變數」
 *  - 想換 OpenAI / Anthropic？請 AI 幫你改這個檔案就好，其他地方不用動
 *
 * 這個檔案只能被 server 端程式碼 import
 * （src/app/api/**、src/lib/prompts/*）。
 * 千萬不要從任何 client component 引用它——
 * 那會把 @ai-sdk/* 打包進瀏覽器。
 */

// 用 Google 維護的「最新 Flash」別名，模型改版時不用跟著改程式
const MODEL = "gemini-flash-latest";
const ENV_KEY = "GOOGLE_GENERATIVE_AI_API_KEY";

/**
 * 缺 Key 時丟這個錯。route handler 會把它轉成
 * HTTP 503 + { needsKey: true }，前端顯示「尚未設定 AI 金鑰」，
 * 而不是讓整頁壞掉。
 */
export class MissingAiKeyError extends Error {
  constructor() {
    super(
      `尚未設定 AI 金鑰：環境變數 ${ENV_KEY} 沒有值。` +
        `請到 .env.local 補上 Google AI Studio 的金鑰（教學文件 docs/3-1）。`,
    );
    this.name = "MissingAiKeyError";
  }
}

/** 給 route handler 用的 model 物件 */
export function getModel(): LanguageModel {
  if (!process.env[ENV_KEY]) throw new MissingAiKeyError();
  return google(MODEL);
}

/** 前端除錯用：目前用哪個模型（不回傳 Key） */
export function describeModel(): { provider: "google"; model: string } {
  return { provider: "google", model: MODEL };
}
