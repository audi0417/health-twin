/**
 * Supabase SSR client（Server 端用）
 *
 * 【教學重點】為什麼 server 的 client 跟瀏覽器的不一樣？
 *  瀏覽器：把 session 放在 cookie，每次請求自動帶上。
 *  Server：要用 next/headers 的 cookies() 讀同一份 cookie，
 *          再用 Supabase 的 updateSession 寫回「刷新過的 session」。
 *  → 所以這份檔案只能在 async function 裡用（cookies() 是 async）。
 *
 * 這是 Stage C 的實作位置；Stage B 階段尚未有環境變數，
 * loadState()/actions 會自動 fallback 到 demo 資料，不會走到這裡。
 */
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSupabasePublicKey, getSupabaseUrl } from "./env";

export async function getSupabaseServer(): Promise<SupabaseClient> {
  const jar = await cookies();
  return createServerClient(
    getSupabaseUrl()!,
    getSupabasePublicKey()!,
    {
      cookies: {
        getAll() {
          return jar.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              jar.set(name, value, options),
            );
          } catch {
            /*
             * 這個 set 可能被 Next.js 攔下來（例如在渲染中呼叫、或此環境
             * 不允許寫 cookie）。不丟錯，讓流程繼續——刷新 session 的
             * 失敗不應該讓使用者看到整頁壞掉。
             */
          }
        },
      },
    },
  );
}
