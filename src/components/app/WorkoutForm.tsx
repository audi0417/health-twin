"use client";

import { useState } from "react";
import { Footprints } from "lucide-react";
import { WORKOUT_FEELINGS, WORKOUT_KINDS, type WorkoutFeeling } from "@/lib/types";
import { dateKey } from "@/lib/date";
import { LOG_LIMITS } from "@/lib/daily-log";
import { addLogEntry, addWorkout } from "@/lib/actions";
import { ScreenshotButton } from "@/components/app/ScreenshotButton";

const MINUTE_PRESETS = [15, 30, 45, 60];

const chip = (active: boolean) =>
  active
    ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
    : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5";

/**
 * 運動紀錄表單（4-1）
 *
 * 記三件事：做了什麼、做了多久、感覺如何。步數選填，會「加到」當天的總步數上。
 * 只填步數也可以存——沒特別運動的日子，記步數就好。
 *
 * 運動 App 的截圖可以讓 AI 讀出來預填；讀到的數字一樣由使用者確認後才存。
 */
export function WorkoutForm({
  withDate = false,
  onSaved,
}: {
  withDate?: boolean;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState("");
  const [minutes, setMinutes] = useState("");
  const [feeling, setFeeling] = useState<WorkoutFeeling>("剛好");
  const [steps, setSteps] = useState("");
  const [calories, setCalories] = useState<number>();
  const [date, setDate] = useState(dateKey());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const min = Number(minutes);
  const stepNum = Number(steps);
  const hasWorkout = kind.trim().length > 0 && min > 0 && min <= 600;
  const hasSteps = stepNum > 0 && stepNum <= LOG_LIMITS.steps;
  const workoutHalfFilled = (kind.trim().length > 0) !== (min > 0);
  const valid = (hasWorkout || hasSteps) && !workoutHalfFilled;
  const isPreset = (WORKOUT_KINDS as readonly string[]).includes(kind);

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      if (hasWorkout) {
        await addWorkout({
          date,
          time: new Date().toTimeString().slice(0, 5),
          kind: kind.trim().slice(0, 20),
          minutes: Math.round(min),
          feeling,
          calories,
        });
      }
      if (hasSteps) await addLogEntry(date, { steps: stepNum });
      setError(undefined);
      onSaved();
    } catch {
      setError("存檔失敗，請檢查網路後再試一次");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ScreenshotButton
        kind="workout"
        onRead={(r) => {
          if (r.kind) setKind(r.kind.slice(0, 20));
          if (r.minutes > 0) setMinutes(String(Math.round(r.minutes)));
          if (r.steps > 0) setSteps(String(Math.round(r.steps)));
          setCalories(r.calories > 0 ? Math.round(r.calories) : undefined);
        }}
      />

      <div>
        <p className="text-xs font-semibold text-muted-foreground">做了什麼運動？</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {WORKOUT_KINDS.map((k) => (
            <button key={k} onClick={() => setKind(kind === k ? "" : k)} className={chip(kind === k)}>
              {k}
            </button>
          ))}
        </div>
        <input
          className="field mt-2"
          placeholder="其他運動，自己填（例：羽球）"
          maxLength={20}
          value={isPreset ? "" : kind}
          onChange={(e) => setKind(e.target.value)}
        />
      </div>

      <div>
        <p className="text-xs font-semibold text-muted-foreground">做了多久？</p>
        <div className="mt-2 grid grid-cols-4 gap-2">
          {MINUTE_PRESETS.map((m) => (
            <button key={m} onClick={() => setMinutes(String(m))} className={chip(String(m) === minutes)}>
              {m} 分
            </button>
          ))}
        </div>
        <div className="relative mt-2">
          <input
            className="field pr-14"
            type="number"
            inputMode="numeric"
            min={1}
            max={600}
            placeholder="或自己輸入"
            value={minutes}
            onChange={(e) => setMinutes(e.target.value)}
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            分鐘
          </span>
        </div>
      </div>

      <div>
        <p className="text-xs font-semibold text-muted-foreground">感覺如何？</p>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {WORKOUT_FEELINGS.map((f) => (
            <button key={f} onClick={() => setFeeling(f)} className={chip(feeling === f)}>
              {f}
            </button>
          ))}
        </div>
      </div>

      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Footprints className="size-3.5 text-clay" />
          步數（選填）
        </p>
        <div className="relative mt-2">
          <input
            className="field pr-10"
            type="number"
            inputMode="numeric"
            min={1}
            max={LOG_LIMITS.steps}
            placeholder="會加到當天的總步數上"
            value={steps}
            onChange={(e) => setSteps(e.target.value)}
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            步
          </span>
        </div>
        {calories !== undefined && (
          <p className="mt-2 text-[11px] text-muted-foreground">
            截圖上的消耗熱量：{calories} 大卡（一起存起來，供回顧參考）
          </p>
        )}
      </div>

      {withDate && (
        <input
          className="field"
          type="date"
          value={date}
          max={dateKey()}
          onChange={(e) => setDate(e.target.value)}
        />
      )}

      {workoutHalfFilled && (
        <p className="text-[11px] text-clay">運動種類和時間要一起填，才能存成一筆運動。</p>
      )}
      {error && <p className="text-[11px] text-clay">{error}</p>}
      <button onClick={() => void submit()} disabled={!valid || busy} className="btn-primary w-full">
        {busy ? "儲存中…" : hasWorkout ? "記下這次運動" : "記下步數"}
      </button>
    </div>
  );
}
