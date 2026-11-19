"use client";

import { useState } from "react";
import { Footprints } from "lucide-react";
import type { ExerciseKind } from "@/lib/types";
import { dateKey } from "@/lib/date";
import { EXERCISE_KINDS, validateWorkout } from "@/lib/exercise";
import type { WorkoutRead } from "@/lib/schemas/screenshot";
import { addExercise } from "@/lib/actions";
import { ScreenshotReader } from "@/components/app/ScreenshotReader";

/**
 * 運動紀錄表單（4-1）：截圖讓 AI 讀，或自己選種類、填分鐘。
 * 拍照頁與紀錄頁的「上傳」sheet 共用。
 */
export function ExerciseForm({
  withDate = false,
  onSaved,
}: {
  withDate?: boolean;
  onSaved: () => void;
}) {
  const [kind, setKind] = useState<ExerciseKind>("走路");
  const [minutes, setMinutes] = useState("");
  const [steps, setSteps] = useState("");
  const [calories, setCalories] = useState("");
  const [date, setDate] = useState(dateKey());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const input = {
    date,
    kind,
    minutes: Number(minutes || 0),
    steps: Number(steps || 0),
    calories: Number(calories || 0),
  };
  const problem = validateWorkout(input);

  const fill = (r: WorkoutRead) => {
    if (r.kind) setKind(r.kind as ExerciseKind);
    if (r.minutes !== null) setMinutes(String(r.minutes));
    if (r.steps !== null) setSteps(String(r.steps));
    if (r.calories !== null) setCalories(String(r.calories));
  };

  const submit = async () => {
    if (problem || busy) return;
    setBusy(true);
    try {
      await addExercise(input);
      setError(undefined);
      onSaved();
    } catch {
      setError("存檔失敗，請檢查網路後再試一次");
    } finally {
      setBusy(false);
    }
  };

  const num = (label: string, value: string, set: (v: string) => void, unit: string) => (
    <label className="relative block">
      <span className="text-[10px] font-medium text-muted-foreground">{label}</span>
      <input
        className="field mt-1 pr-10"
        type="number"
        inputMode="numeric"
        min={0}
        placeholder="0"
        value={value}
        onChange={(e) => set(e.target.value)}
      />
      <span className="pointer-events-none absolute bottom-3 right-3 text-xs text-muted-foreground">
        {unit}
      </span>
    </label>
  );

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Footprints className="size-3.5 text-clay" />
        今天做了什麼運動？
      </p>
      <ScreenshotReader<WorkoutRead> kind="workout" onRead={fill} />
      <div className="grid grid-cols-5 gap-1.5">
        {EXERCISE_KINDS.map((k) => (
          <button
            key={k}
            onClick={() => setKind(k)}
            className={
              k === kind
                ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
                : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
            }
          >
            {k}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2">
        {num("分鐘", minutes, setMinutes, "分")}
        {num("步數", steps, setSteps, "步")}
        {num("消耗", calories, setCalories, "大卡")}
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
      <p className="text-[11px] leading-relaxed text-muted-foreground">
        {problem ?? "步數會一起加到當天的總步數。"}
      </p>
      {error && <p className="text-[11px] text-clay">{error}</p>}
      <button
        onClick={() => void submit()}
        disabled={!!problem || busy}
        className="btn-primary w-full"
      >
        {busy ? "儲存中…" : "記下這次運動"}
      </button>
    </div>
  );
}
