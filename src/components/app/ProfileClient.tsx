"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { LogOut, Pencil, X } from "lucide-react";
import type { Profile } from "@/lib/types";
import { HABIT_OPTIONS } from "@/lib/types";
import { updateProfile } from "@/lib/actions";
import { diffProfile } from "@/lib/profile-row";
import { PageHeader } from "@/components/app/PageHeader";

const GOALS: Profile["goal"][] = ["減脂", "增肌", "維持", "改善作息"];
const GENDERS: Profile["gender"][] = ["女", "男", "其他"];
const TRAINING_GOALS: Profile["trainingGoal"][] = ["減脂", "增肌", "體能提升"];
const EXPERIENCES: { value: Profile["experience"]; hint: string }[] = [
  { value: "新手", hint: "很少運動" },
  { value: "偶爾", hint: "一週一兩次" },
  { value: "規律", hint: "一週三次以上" },
];

type NumKey =
  | "age"
  | "height"
  | "weight"
  | "targetWeight"
  | "calorieTarget"
  | "proteinTarget"
  | "waterTarget"
  | "stepTarget";

/** 數字欄位的合理範圍：與 001_init.sql 的 check 條件一致，儲存時夾進範圍內 */
const RANGES: Record<NumKey, [number, number]> = {
  age: [10, 100],
  height: [100, 230],
  weight: [30, 250],
  targetWeight: [30, 250],
  calorieTarget: [800, 5000],
  proteinTarget: [20, 300],
  waterTarget: [500, 5000],
  stepTarget: [1000, 30000],
};

const toText = (v: number) => (v ? String(v) : "");

/**
 * 個人檔案頁（Client Component）
 *
 * 平常是「檢視模式」：資料只能看、不能改。
 * 按右上角「編輯」才打開輸入框；改完按「儲存」才一次送出，按「取消」就還原。
 * 【為什麼】邊打字邊存檔，手滑點到的東西也會立刻寫進資料庫；
 *  而且輸入到一半的數字（例如體重打到「5」）會被當成正式資料。
 *
 * 【教學重點】這一頁改的資料，會直接進到 AI prompt 的 Context 段落——
 * 「常吃外食」這個標籤，就是 AI 建議裡「請店家少醬」的原因。
 */
export function ProfileClient({ profile: initial }: { profile: Profile }) {
  const [saved, setSaved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  const [nums, setNums] = useState<Record<NumKey, string>>(() => numTexts(initial));
  const [editing, setEditing] = useState(false);
  const [saving, startTransition] = useTransition();
  const [error, setError] = useState<string>();

  const startEdit = () => {
    setDraft(saved);
    setNums(numTexts(saved));
    setError(undefined);
    setEditing(true);
  };

  const cancel = () => {
    setDraft(saved);
    setNums(numTexts(saved));
    setError(undefined);
    setEditing(false);
  };

  const save = () => {
    const name = draft.name.trim();
    if (!name) {
      setError("暱稱不能是空的");
      return;
    }
    const next: Profile = { ...draft, name, bodyNotes: draft.bodyNotes.trim() };
    for (const key of Object.keys(RANGES) as NumKey[]) {
      const [min, max] = RANGES[key];
      const v = Number(nums[key]);
      // 空白或不是數字 → 保留原本的值；有填就夾進合理範圍
      next[key] =
        nums[key].trim() === "" || !Number.isFinite(v)
          ? saved[key]
          : Math.max(min, Math.min(max, v));
    }

    const patch = diffProfile(saved, next);
    if (Object.keys(patch).length === 0) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      try {
        await updateProfile(patch);
        setSaved(next);
        setDraft(next);
        setNums(numTexts(next));
        setError(undefined);
        setEditing(false);
      } catch {
        setError("存檔失敗，請檢查網路後再按一次儲存");
      }
    });
  };

  const num = (k: NumKey, label: string) => (
    <Num
      label={label}
      value={nums[k]}
      disabled={!editing}
      onChange={(v) => setNums((n) => ({ ...n, [k]: v }))}
    />
  );

  const toggleHabit = (h: string) =>
    setDraft((p) => ({
      ...p,
      habits: p.habits.includes(h) ? p.habits.filter((x) => x !== h) : [...p.habits, h],
    }));

  return (
    <div className="pb-6">
      <PageHeader
        eyebrow="Profile"
        title={<span>我的</span>}
        right={
          <div className="flex items-center gap-2">
            {editing ? (
              <button
                onClick={cancel}
                disabled={saving}
                className="btn-secondary !rounded-full !px-4 !py-2.5"
              >
                <X className="size-4" /> 取消
              </button>
            ) : (
              <button onClick={startEdit} className="btn-secondary !rounded-full !px-4 !py-2.5">
                <Pencil className="size-4" /> 編輯
              </button>
            )}
            <div className="grid size-11 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
              <span className="font-display text-base font-semibold">
                {saved.name.slice(0, 1) || "?"}
              </span>
            </div>
          </div>
        }
      />

      <p className="min-h-4 px-5 text-[10px] text-muted-foreground" aria-live="polite">
        {error ? (
          <span className="text-clay">{error}</span>
        ) : editing ? (
          "編輯中：改完按最下方的「儲存」才會送出"
        ) : (
          "按右上角「編輯」修改資料"
        )}
      </p>

      <Section step="01" title="你的資料">
        <input
          className="field disabled:opacity-100"
          placeholder="暱稱"
          maxLength={20}
          value={draft.name}
          disabled={!editing}
          onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
        />
        <div className="grid grid-cols-3 gap-2">
          {GENDERS.map((g) => (
            <Chip
              key={g}
              active={draft.gender === g}
              disabled={!editing}
              onClick={() => setDraft((p) => ({ ...p, gender: g }))}
            >
              {g}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-3 gap-2">
          {num("age", "年齡")}
          {num("height", "身高 cm")}
          {num("weight", "體重 kg")}
        </div>
      </Section>

      <Section step="02" title="你的目標">
        <div className="grid grid-cols-4 gap-2">
          {GOALS.map((g) => (
            <Chip
              key={g}
              active={draft.goal === g}
              disabled={!editing}
              onClick={() => setDraft((p) => ({ ...p, goal: g }))}
            >
              {g}
            </Chip>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-2">
          {num("targetWeight", "目標體重 kg")}
          {num("calorieTarget", "每日大卡")}
          {num("proteinTarget", "蛋白質 g")}
          {num("waterTarget", "飲水 ml")}
          {num("stepTarget", "步數")}
        </div>
      </Section>

      <Section step="03" title="你的習慣">
        <div className="flex flex-wrap gap-2">
          {HABIT_OPTIONS.map((h) => (
            <button
              key={h}
              disabled={!editing}
              onClick={() => toggleHabit(h)}
              className={
                draft.habits.includes(h)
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

      <Section step="04" title="你的運動">
        <p className="text-[11px] font-medium text-muted-foreground">訓練目標</p>
        <div className="grid grid-cols-3 gap-2">
          {TRAINING_GOALS.map((g) => (
            <Chip
              key={g}
              active={draft.trainingGoal === g}
              disabled={!editing}
              onClick={() => setDraft((p) => ({ ...p, trainingGoal: g }))}
            >
              {g}
            </Chip>
          ))}
        </div>
        <p className="text-[11px] font-medium text-muted-foreground">運動經驗</p>
        <div className="grid grid-cols-3 gap-2">
          {EXPERIENCES.map((x) => (
            <Chip
              key={x.value}
              active={draft.experience === x.value}
              disabled={!editing}
              onClick={() => setDraft((p) => ({ ...p, experience: x.value }))}
            >
              {x.value}
              <span className="block text-[10px] font-normal opacity-75">{x.hint}</span>
            </Chip>
          ))}
        </div>
        <input
          className="field disabled:opacity-100"
          placeholder={editing ? "身體要注意的地方（選填），例：膝蓋不好" : "身體注意事項：未填"}
          maxLength={40}
          value={draft.bodyNotes}
          disabled={!editing}
          onChange={(e) => setDraft((p) => ({ ...p, bodyNotes: e.target.value }))}
        />
        <p className="text-[11px] leading-relaxed text-muted-foreground">
          AI 教練排菜單時會讀這裡：新手從保守開始，有寫到的部位會避開。
        </p>
      </Section>

      {editing && (
        <div className="animate-rise mt-4 px-5">
          <button onClick={save} disabled={saving} className="btn-primary w-full">
            {saving ? "儲存中…" : "儲存"}
          </button>
        </div>
      )}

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

function numTexts(p: Profile): Record<NumKey, string> {
  return {
    age: toText(p.age),
    height: toText(p.height),
    weight: toText(p.weight),
    targetWeight: toText(p.targetWeight),
    calorieTarget: toText(p.calorieTarget),
    proteinTarget: toText(p.proteinTarget),
    waterTarget: toText(p.waterTarget),
    stepTarget: toText(p.stepTarget),
  };
}

function Section({
  step,
  title,
  children,
}: {
  step: string;
  title: string;
  children: React.ReactNode;
}) {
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

function Chip({
  active,
  disabled,
  onClick,
  children,
}: {
  active: boolean;
  disabled: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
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

/** 數字欄位：編輯模式下打字只改草稿，按「儲存」時才檢查範圍、送出 */
function Num({
  label,
  value,
  disabled,
  onChange,
}: {
  label: string;
  value: string;
  disabled: boolean;
  onChange: (v: string) => void;
}) {
  return (
    <label className="rounded-xl bg-background p-2.5 ring-1 ring-black/5">
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
      <input
        type="number"
        inputMode="decimal"
        placeholder="未填"
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="mt-0.5 w-full bg-transparent font-display text-lg font-semibold outline-none disabled:text-foreground"
      />
    </label>
  );
}
