import { redirect } from "next/navigation";
import { getSupabaseServer } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LoginClient } from "@/components/app/LoginClient";

/**
 * 登入頁（Server Component 外殼）
 *
 * 【教學重點】已登入的人開 /login 直接導回首頁，
 * 這個判斷在 server 做，client 不需要先渲染再跳轉。
 *
 * 沒設定 Supabase 時沒辦法登入，導到 /setup 說明要填什麼。
 */
export default async function Page() {
  if (!isSupabaseConfigured()) {
    redirect("/setup");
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
