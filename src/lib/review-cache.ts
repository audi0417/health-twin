import { createHash } from "node:crypto";

/**
 * 今日回顧的「資料指紋」（4-4）
 *
 * 把送給 AI 的那段資料算成一串雜湊值。資料一個字都沒變，指紋就一樣，
 * 可以直接用上次存的回顧；記了新的一餐、喝了一杯水，指紋就變了，才重新產生。
 * 只在 server 用（node:crypto）。
 */
export function reviewFingerprint(context: string): string {
  return createHash("sha256").update(context).digest("hex");
}
