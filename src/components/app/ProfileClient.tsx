"use client";

import { useTransition } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import type { Profile } from "@/lib/types";
import { HABIT_OPTIONS } from "@/lib/types";
import { updateProfile } from "@/lib/actions";
import { PageHeader } from "@/components/app/PageHeader";

const GOALS: Profile["goal"][] = ["減脂", "增肌", "維持", "改善作息"];
const GENDERS: Profile["gender"][] = ["女", "男", "其他"];

/**
 * 個人檔案頁（Client Component）
 *
 * 每改一個欄位就呼叫一次 updateProfile（Server Action）。
 * 用 useTransition 包起來，輸入時不會卡住鍵盤。
 *
 * 【教學重點】這一頁改的資料，會直接進到 AI prompt 的 Context 段落——
 * 「常吃外食」這個標籤，就是 AI 建議裡「請店家少醬」的原因。
 */
export function ProfileClient({ profile }: { profile: Profile }) {
  const [, startTransition] = useTransition();

  const set = (patch: Partial<Profile>) =>
    startTransition(() => void updateProfile(patch));

  const num =
    (k: keyof Profile, min: number, max: number) =>
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const v = Number(e.target.value);
      if (Number.isFinite(v)) set({ [k]: Math.max(min, Math.min(max, v)) } as Partial<Profile>);
    };

  const toggleHabit = (h: string) =>
    set({
      habits: profile.habits.includes(h)
        ? profile.habits.filter((x) => x !== h)
        : [...profile.habits, h],
    });

  return (
    <div className="pb-6">
      <PageHeader
        eyebrow="Profile"
        title={<span>我的</span>}
        right={
          <div className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
            <span className="font-display text-base font-semibold">
              {profile.name.slice(0, 1) || "?"}
            </span>
          </div>
        }
      />

      <Section step="01" title="你的資料">
        <input
          className="field"
          placeholder="暱稱"
          maxLength={20}
          value={profile.name}
          onChange={(e) => set({ name: e.target.value })}
        />
        <div className="grid grid-cols-3 gap-2">
          {GENDERS.map((g) => (
            <Chip key={g} active={profile.gender === g} onClick={() => set({ gender: g })}>
              {g}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Num label="年齡" value={profile.age} onChange={num("age", 10, 100)} />
          <Num label="身高 cm" value={profile.height} onChange={num("height", 100, 230)} />
          <Num label="體重 kg" value={profile.weight} onChange={num("weight", 30, 250)} />
        </div>
      </Section>

      <Section step="02" title="你的目標">
        <div className="grid grid-cols-4 gap-2">
          {GOALS.map((g) => (
            <Chip key={g} active={profile.goal === g} onClick={() => set({ goal: g })}>
              {g}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Num label="目標體重 kg" value={profile.targetWeight} onChange={num("targetWeight", 30, 250)} />
          <Num label="每日大卡" value={profile.calorieTarget} onChange={num("calorieTarget", 800, 5000)} />
          <Num label="蛋白質 g" value={profile.proteinTarget} onChange={num("proteinTarget", 20, 300)} />
          <Num label="飲水 ml" value={profile.waterTarget} onChange={num("waterTarget", 500, 5000)} />
          <Num label="步數" value={profile.stepTarget} onChange={num("stepTarget", 1000, 30000)} />
        </div>
      </Section>

      <Section step="03" title="你的習慣">
        <div className="flex flex-wrap gap-2">
          {HABIT_OPTIONS.map((h) => (
            <button
              key={h}
              onClick={() => toggleHabit(h)}
              className={
                profile.habits.includes(h)
                  ? "rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground"
                  : "rounded-full bg-card px-3 py-1.5 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
              }
            >
              {h}
            </button>
          ))}
        </div>
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          這些設定是你的 AI 顧問的「 Context」：改一個習慣，下一輪建議就會跟著不一樣。
        </p>
      </Section>

      <section className="mt-6 px-5">
        <Link
          href="/login"
          className="flex items-center justify-center gap-2 rounded-2xl border border-border py-3 text-[12px] font-medium text-muted-foreground"
        >
          <LogOut className="size-4" /> 登入／登出帳號
        </Link>
        <p className="mt-2 text-center text-[10px] text-step">
          連上 Supabase 後，紀錄會存在你自己的專案
        </p>
      </section>
    </div>
  );
}

function Section({ step, title, children }: { step: string; title: string; children: React.ReactNode }) {
  return (
    <section className="animate-rise mt-4 px-5">
      <div className="mb-2 flex items-center gap-2">
        <span className="font-display text-sm font-semibold text-step">{step}</span>
        <p className="text-xs font-semibold text-muted-foreground">{title}</p>
      </div>
      <div className="card-surface space-y-3 p-4">{children}</div>
    </section>
  );
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={
        active
          ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
          : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
      }
    >
      {children}
    </button>
  );
}

function Num({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}) {
  return (
    <label className="rounded-xl bg-background p-2.5 ring-1 ring-black/5">
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        value={value}
        onChange={onChange}
        className="mt-0.5 w-full bg-transparent font-display text-lg font-semibold outline-none"
      />
    </label>
  );
}
