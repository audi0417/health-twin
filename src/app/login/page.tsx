import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { LoginClient } from "@/components/app/LoginClient";

/**
 * 登入頁（Server Component 外殼）
 *
 * 【教學重點】已登入的人開 /login 直接導回首頁，
 * 這個判斷在 server 做，client 不需要先渲染再跳轉。
 *
 * 沒設定 Supabase 時，getSupabaseServer 會丟清楚的錯——
 * 這頁只在 Stage C 之後才該被開啟，沒開放時直接導回首頁。
 */
export default async function Page() {
  if (
    !process.env.NEXT_PUBLIC_SUPABASE_URL ||
    !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  ) {
    redirect("/");
  }

  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) redirect("/");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <LoginClient />
    </div>
  );
}
