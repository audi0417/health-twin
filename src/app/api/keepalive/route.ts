import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabasePublicKey, getSupabaseUrl, isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * GET /api/keepalive —— 給 Vercel Cron 每天呼叫一次（排程寫在 vercel.json）
 *
 * 【教學重點】Supabase 免費專案連續 7 天沒有資料庫活動就會被暫停。
 * 這裡用公開金鑰對 profiles 做一次 count 查詢：查詢真的打到 Postgres，
 * 但 RLS 擋住了未登入的請求，所以拿不到任何人的資料。
 */

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isSupabaseConfigured()) {
    return NextResponse.json({ ok: false, error: "Supabase 還沒設定" }, { status: 503 });
  }

  const supabase = createClient(getSupabaseUrl()!, getSupabasePublicKey()!);
  const { error, status } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true });

  if (error) {
    // 只數筆數的查詢沒有回應內容，權限不足時 message 是空的，只剩狀態碼
    const message =
      error.message || `查詢失敗（HTTP ${status}），常見原因是 profiles 沒有 GRANT 給 anon`;
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
