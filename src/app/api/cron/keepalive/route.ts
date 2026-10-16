import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/env";
import { isCronAuthorized } from "@/lib/cron";

/**
 * GET /api/cron/keepalive
 *
 * 由 Vercel Cron 每天呼叫一次（排程寫在 vercel.json），
 * 讓 Supabase 免費專案每天都有資料庫活動，不會因為閒置一週被暫停。
 *
 * 【教學重點】
 *  - 用的是公開金鑰，不是 service_role：它只能呼叫 keepalive() 這個函式，
 *    別的資料一筆都碰不到（見 supabase/migrations/003_keepalive.sql）
 *  - 不需要登入，所以不用 cookie，直接建一個不存 session 的 client
 */

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get("authorization"), process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ error: "尚未設定 Supabase" }, { status: 503 });
  }

  const supabase = createClient(getSupabaseUrl()!, getSupabasePublicKey()!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("keepalive");

  if (error) {
    // 最常見：還沒跑 003_keepalive.sql
    console.error("[keepalive] 失敗", error.message);
    return NextResponse.json(
      { error: "喚醒失敗，請確認已執行 supabase/migrations/003_keepalive.sql" },
      { status: 500 },
    );
  }
  return NextResponse.json({ ok: true, pingedAt: data });
}
