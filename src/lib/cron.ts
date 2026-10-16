/**
 * Vercel Cron 的身分檢查
 *
 * Vercel 呼叫 Cron 路徑時，如果專案有設 CRON_SECRET 環境變數，
 * 會自動帶上 `Authorization: Bearer <CRON_SECRET>`。
 * 有設就一定要對得上，擋掉路人亂打這支 API；沒設就放行（喚醒本身沒有副作用）。
 */
export function isCronAuthorized(authHeader: string | null, secret: string | undefined): boolean {
  if (!secret) return true;
  return authHeader === `Bearer ${secret}`;
}
