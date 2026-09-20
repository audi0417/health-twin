import { openai } from "@ai-sdk/openai";
import { anthropic } from "@ai-sdk/anthropic";
import { google } from "@ai-sdk/google";
import type { LanguageModel } from "ai";

/**
 * AI 供應商小帽子（Provider Router）
 *
 * 【教學重點】這是整門課「換廠商不用改程式」的關鍵：
 *  - 前端永遠只 fetch("/api/...")，不知道你用哪家模型
 *  - 換廠商 = 改 .env 一個變數，API Key 從 process.env 讀
 *  - 沒設 Key 時丟清楚的錯，訊息告訴你「缺哪個環境變數」
 *
 * 這個檔案只能被 server 端程式碼 import
 * （src/app/api/**、src/lib/prompts/*）。
 * 千萬不要從任何 client component 引用它——
 * 那會把 @ai-sdk/* 打包進瀏覽器。
 */

export type ProviderId = "openai" | "anthropic" | "google";

const MODELS: Record<ProviderId, string> = {
  openai: "gpt-4o",
  anthropic: "claude-3-5-sonnet-latest",
  google: "gemini-2.0-flash",
};

const ENV_KEYS: Record<ProviderId, string> = {
  openai: "OPENAI_API_KEY",
  anthropic: "ANTHROPIC_API_KEY",
  google: "GOOGLE_GENERATIVE_AI_API_KEY",
};

/**
 * 缺 Key 時丟這個錯。route handler 會把它轉成
 * HTTP 503 + { needsKey: true }，前端顯示「尚未設定 AI 金鑰」，
 * 而不是讓整頁壞掉。
 */
export class MissingAiKeyError extends Error {
  constructor(provider: ProviderId) {
    super(
      `尚未設定 AI 金鑰：目前 provider 是「${provider}」，` +
        `但環境變數 ${ENV_KEYS[provider]} 沒有值。` +
        `請到 .env.local 補上（教學文件 docs/04），或改 AI_MODEL_PROVIDER 換一家。`,
    );
    this.name = "MissingAiKeyError";
  }
}

/**
 * 現在要用哪家？優先讀 AI_MODEL_PROVIDER，
 * 沒設就依序找「哪家有 Key 就用哪家」，一家都沒有就丟錯。
 */
export function resolveProvider(): ProviderId {
  const configured = process.env.AI_MODEL_PROVIDER as ProviderId | undefined;

  if (configured && configured in MODELS) {
    if (process.env[ENV_KEYS[configured]]) return configured;
    throw new MissingAiKeyError(configured);
  }

  // 沒指定，找第一家有 Key 的
  const found = (Object.keys(MODELS) as ProviderId[]).find(
    (p) => process.env[ENV_KEYS[p]],
  );
  if (found) return found;

  throw new MissingAiKeyError(configured && configured in MODELS ? configured : "openai");
}

/** 給 route handler 用的 model 物件 */
export function getModel(): LanguageModel {
  const provider = resolveProvider();
  const factories = { openai, anthropic, google };
  return factories[provider](MODELS[provider]);
}

/** 前端除錯用：目前用哪家（不回傳 Key） */
export function describeModel(): { provider: ProviderId; model: string } {
  const provider = resolveProvider();
  return { provider, model: MODELS[provider] };
}
