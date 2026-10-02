"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Mail, Lock } from "lucide-react";
import { getSupabaseBrowser } from "@/lib/supabase/browser";

/**
 * 登入頁（Client Component）
 *
 * 【教學重點】這頁是整門課「Server / Client 分工」最清楚的範例：
 *  - 外層 page.tsx（Server Component）先判斷「已登入就轉走」
 *  - 這層只負責「送出表單 → 顯示錯誤 → 成功後轉頁」
 *  - 錯誤訊息只用 Supabase 回的，不自己猜原因
 *
 * 【為什麼沒有「註冊」按鈕】
 *  這是個人用的 App：帳號在 Supabase 後台手動建一次就好（見
 *  docs/2-4 的「建立你的登入帳號」），App 裡不開放註冊。
 *  少一個對外開放的入口，就少一個被濫用的面——
 *  「需要註冊才能用」對個人工具來說是沒必要的攻擊面。
 *
 * 【密碼怎麼存的】
 *  這支檔案裡沒有任何「存密碼」的程式碼。密碼走 HTTPS 送到
 *  Supabase 的 Auth 服務，雜湊（bcrypt）在那一側做完才寫進
 *  auth.users.password_hash。你的 App 從頭到尾沒看過明文。
 */
export function LoginClient() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(undefined);

    const supabase = getSupabaseBrowser();
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (signInError) {
      // 直接用 Supabase 回的訊息。常見的「Invalid credentials」
      // 不多做解釋——不告訴來亂的人「這個 email 有沒有註冊」。
      setError(signInError.message);
      setBusy(false);
      return;
    }

    router.replace("/");
    router.refresh();
  };

  return (
    <div>
      <h1 className="font-display text-2xl font-semibold">登入</h1>
      <p className="mt-1.5 text-[12px] leading-relaxed text-muted-foreground">
        登入後，紀錄會存在你自己的 Supabase 專案。
      </p>

      <form onSubmit={(e) => void submit(e)} className="mt-6 space-y-3">
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            className="field pl-10"
            type="email"
            required
            placeholder="email@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
        </div>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <input
            className="field pl-10"
            type="password"
            required
            minLength={6}
            placeholder="密碼"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="current-password"
          />
        </div>

        {error && (
          <p className="rounded-xl bg-clay/10 p-2.5 text-[11px] leading-relaxed text-clay">
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary w-full">
          {busy ? (
            <>
              <Loader2 className="size-4 animate-spin" /> 處理中…
            </>
          ) : (
            "登入"
          )}
        </button>
      </form>

      <p className="mt-4 text-center text-[11px] leading-relaxed text-step">
        帳號在 Supabase 後台建立，App 不開放註冊。
        <br />
        步驟見 <code className="font-mono">docs/2-4_Supabase資料永久保存.md</code>。
      </p>
    </div>
  );
}
