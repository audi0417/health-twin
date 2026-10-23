/* @vitest-environment node */
import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabasePublicKey, isSupabaseConfigured } from "@/lib/supabase/env";

const URL = "https://example.supabase.co";

afterEach(() => {
  vi.unstubAllEnvs();
});

function setEnv(env: Record<string, string>) {
  for (const key of [
    "NEXT_PUBLIC_SUPABASE_URL",
    "NEXT_PUBLIC_SUPABASE_ANON_KEY",
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
  ]) {
    vi.stubEnv(key, env[key] ?? "");
  }
}

describe("Supabase 公開設定", () => {
  it("手動設定 ANON_KEY 的學員：視為已設定（手動填 .env.local 的路線）", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    expect(isSupabaseConfigured()).toBe(true);
  });

  it("走 Vercel 整合、只有 PUBLISHABLE_KEY 的學員：也要脫離 Demo 模式", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub" });
    expect(getSupabasePublicKey()).toBe("pub");
  });

  it("兩個都有時用 ANON_KEY：學員手動設的值優先於整合自動寫入的值", () => {
    setEnv({
      NEXT_PUBLIC_SUPABASE_URL: URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon",
      NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "pub",
    });
    expect(getSupabasePublicKey()).toBe("anon");
  });

  it("只有 URL 沒有金鑰：維持 Demo 模式，而不是讓整站 500", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: URL });
    expect(isSupabaseConfigured()).toBe(false);
  });

  it("值是空字串（Vercel 上建了變數但忘了填）：當作沒設定", () => {
    setEnv({ NEXT_PUBLIC_SUPABASE_URL: "", NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon" });
    expect(isSupabaseConfigured()).toBe(false);
  });
});
