/**
 * Supabase 公開設定（URL + 公開金鑰）的唯一讀取點
 *
 * 【教學重點】公開金鑰有兩種名字，指的是同一種「可以放前端」的鑰匙：
 *  - NEXT_PUBLIC_SUPABASE_ANON_KEY：手動設定時用的名字（.env.example、docs/03）
 *  - NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY：Vercel × Supabase 整合自動寫入的名字
 * 兩個都接受，學員走哪條路都能直接跑。
 *
 * 整合還會寫入 SUPABASE_SECRET_KEY（等同 service_role，會繞過 RLS）。
 * 這個專案刻意不讀它——只要程式碼沒引用，它就只是躺在 Vercel 裡的一個值。
 *
 * 注意：process.env.NEXT_PUBLIC_* 必須照字面寫出來，
 * Next.js 才會在 build 時把值嵌進前端 bundle。
 */

export function getSupabaseUrl(): string | undefined {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || undefined;
}

export function getSupabasePublicKey(): string | undefined {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    undefined
  );
}

/** 沒設定時 proxy 把頁面導到 /setup，不要 500 */
export function isSupabaseConfigured(): boolean {
  return Boolean(getSupabaseUrl() && getSupabasePublicKey());
}
