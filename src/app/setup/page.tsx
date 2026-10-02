import { redirect } from "next/navigation";
import { isSupabaseConfigured } from "@/lib/supabase/env";

/**
 * 還沒接 Supabase 時看到的頁面
 *
 * 【教學重點】這個 App 沒有假資料：畫面上的每個數字都來自你自己的資料庫。
 * 所以第一次 clone 下來，proxy 會把所有頁面導到這裡，
 * 告訴你「缺什麼、去哪裡拿」，而不是給一個看起來能用、其實是假的畫面。
 */
export default function Page() {
  if (isSupabaseConfigured()) redirect("/");

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <h1 className="font-display text-2xl font-semibold">先接上 Supabase</h1>
      <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
        這個 App 的資料全部存在你自己的 Supabase 專案，還沒設定前沒有畫面可以看。
      </p>

      <div className="card-surface mt-6 space-y-2 p-4 text-[12px] leading-relaxed">
        <p className="font-semibold">在 .env.local 填這兩個值，然後重啟 pnpm dev：</p>
        <pre className="overflow-x-auto rounded-xl bg-muted/60 p-3 font-mono text-[11px]">
          {"NEXT_PUBLIC_SUPABASE_URL=\nNEXT_PUBLIC_SUPABASE_ANON_KEY="}
        </pre>
        <p className="text-muted-foreground">
          值在 Supabase → Project Settings → API。
          <br />
          已經部署到 Vercel 的話，改到 Vercel 的 Environment Variables 設定，再 Redeploy。
        </p>
      </div>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-step">
        完整步驟見 <code className="font-mono">docs/2-4_Supabase資料永久保存.md</code>。
      </p>
    </div>
  );
}
