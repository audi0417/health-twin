import { type NextRequest, NextResponse } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";

/**
 * proxy.ts（Next.js 16 的 middleware）
 *
 * 【教學重點】Next.js 16 把 middleware 改名為 proxy，
 * 且不再支援 edge runtime——所以這裡跑在 nodejs runtime。
 * 這是「框架會演進、你的程式碼要跟著改」的活教材。
 *
 * 這支只做兩件事：
 *  1. 刷新 Supabase session（無感刷新 token）
 *  2. 還沒設定 Supabase 時直接放行——
 *     學員在 Stage B（還沒建 Supabase 專案）時 App 也要能跑。
 *     這是「fallback 鏈」的第一層。
 */

export async function proxy(request: NextRequest) {
  // 還沒設定 Supabase：直接放行，不要讓整個站 500
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    return NextResponse.next();
  }

  return await updateSession(request);
}

/**
 * matcher：只跑在 app 路由，不跑靜態資源。
 * 沒設 matcher 會連 CSS/JS/圖片都攔到，登入邏輯會把頁面弄壞。
 */
export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
