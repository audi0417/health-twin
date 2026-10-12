import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * proxy.ts（Next.js 16 的 middleware）
 *
 * 【教學重點】Next.js 16 把 middleware 改名為 proxy，
 * 且不再支援 edge runtime——所以這裡跑在 nodejs runtime。
 * 這是「框架會演進、你的程式碼要跟著改」的活教材。
 *
 * 這支只做兩件事：
 *  1. 刷新 Supabase session（無感刷新 token），沒登入就導到 /login
 *  2. 還沒設定 Supabase 時，把頁面導到 /setup 說明要填什麼——
 *     這個 App 沒有假資料，沒接資料庫就沒有畫面可看。
 */

export async function proxy(request: NextRequest) {
  // 還沒設定 Supabase：頁面一律導到 /setup；API 放行，讓 route 自己回錯誤
  if (!isSupabaseConfigured()) {
    const path = request.nextUrl.pathname;
    if (path.startsWith("/setup") || path.startsWith("/api")) return NextResponse.next();
    const url = request.nextUrl.clone();
    url.pathname = "/setup";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return await updateSession(request);
}

/**
 * matcher：只跑在 app 路由，不跑靜態資源。
 * 沒設 matcher 會連 CSS/JS/圖片都攔到，登入邏輯會把頁面弄壞。
 * manifest.webmanifest 也要放行：手機在「加到主畫面」時讀它，還沒登入也要讀得到。
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
