/**
 * Supabase SSR client（瀏覽器用）
 *
 * 【教學重點】瀏覽器版的 client 一樣透過 cookie 帶 session，
 * 差別是它用瀏覽器 document.cookie 的 getter/setter。
 * anon key 是「公開」的沒錯，但「公開 ≠ 不安全」——
 * 真正的安全界線在資料庫的 RLS（Row Level Security），
 * 這是 2-4 節的主題。
 */
import { createBrowserClient } from "@supabase/ssr";
import { getSupabasePublicKey, getSupabaseUrl } from "./env";

export function getSupabaseBrowser() {
  return createBrowserClient(
    getSupabaseUrl()!,
    getSupabasePublicKey()!,
  );
}
