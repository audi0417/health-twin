/**
 * Supabase session 刷新（proxy 專用）
 *
 * 【教學重點】JWT 有期限，過期後使用者會突然「被登出」。
 * 這支函式在每個請求經過 proxy 時，把過期的 token 換成新的、寫回 cookie，
 * 使用者就不會每幾分鐘被踢出去——這就是「無感刷新」。
 *
 * Next.js 16：middleware 已更名為 proxy（見 node_modules/next/dist/docs/
 * 01-app/02-guides/upgrading/version-16.md § middleware to proxy），
 * 而且 edge runtime 不再支援，所以這裡只能跑在 nodejs runtime。
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabasePublicKey, getSupabaseUrl } from "./env";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    getSupabaseUrl()!,
    getSupabasePublicKey()!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // 這一行不能省：getUser() 會順便觸發 token 刷新
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 已接上 Supabase 但沒登入：一律送去登入頁，不顯示 Demo 資料。
  // /api 不轉址——前端 fetch 拿到一頁 HTML 只會更難除錯，讓 route 自己回錯誤。
  const path = request.nextUrl.pathname;
  if (!user && !path.startsWith("/login") && !path.startsWith("/api")) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}
