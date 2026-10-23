"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { dateKey } from "@/lib/date";
import { addMeal } from "@/lib/actions";
import { MEAL_TYPES } from "@/components/app/RecordsClient";
import { RecordKindTabs, type RecordKind } from "@/components/app/RecordKindTabs";
import { QuickLogForm } from "@/components/app/QuickLogForm";
import { WorkoutForm } from "@/components/app/WorkoutForm";
import { SleepForm } from "@/components/app/SleepForm";
import type { DailyLog, MealType } from "@/lib/types";

/**
 * 手動新增紀錄的 bottom sheet：上方切換 餐點／飲水／運動／睡眠。
 *
 * 課堂示範重點：
 *  - 表單驗證不靠任何套件，只用「可由使用一句話描述」的條件
 *    （valid = 有名字、名字不超過 60 字、大卡在 0-5000），
 *    因為這份表單之後要接 AI 預填，預填完同樣要走同一個 valid 檢查。
 *  - overlay 與 sheet 的 onClick 關係：外層點關、內層 stopPropagation。
 *
 * 這個元件會在 D3 之後被拍照頁「辨識完直接呼叫 addMeal」的路線共用。
 */
export function UploadSheet({ logs, onClose }: { logs: DailyLog[]; onClose: () => void }) {
  const [kind, setKind] = useState<RecordKind>("meal");
  const [name, setName] = useState("");
  const [type, setType] = useState<MealType>("午餐");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [date, setDate] = useState(dateKey());
  const [time, setTime] = useState(() => new Date().toTimeString().slice(0, 5));
  const [photo, setPhoto] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const onFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhoto(String(reader.result));
    reader.readAsDataURL(file);
  };

  const valid =
    name.trim().length > 0 &&
    name.length <= 60 &&
    Number(calories) >= 0 &&
    Number(calories) <= 5000;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await addMeal({
        date,
        time,
        type,
        name: name.trim(),
        calories: Number(calories) || 0,
        protein: Math.min(300, Number(protein) || 0),
        photo,
      });
      onClose();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-end justify-center bg-foreground/30"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-[430px] animate-rise overflow-y-auto rounded-t-[24px] bg-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="上傳紀錄"
      >
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl font-medium">上傳紀錄</h2>
          <button
            onClick={onClose}
            className="grid size-9 place-items-center rounded-full bg-card ring-1 ring-black/5"
            aria-label="關閉"
          >
            <X className="size-4" />
          </button>
        </div>

        <div className="mt-4">
          <RecordKindTabs value={kind} onChange={setKind} />
        </div>

        {kind !== "meal" ? (
          <div className="mt-4">
            {kind === "water" && <QuickLogForm kind="water" withDate onSaved={onClose} />}
            {kind === "exercise" && <WorkoutForm withDate onSaved={onClose} />}
            {kind === "sleep" && <SleepForm logs={logs} withDate onSaved={onClose} />}
          </div>
        ) : (
          <>
            <div className="mt-4 space-y-3">
              <div className="grid grid-cols-4 gap-2">
                {MEAL_TYPES.map((mt) => (
                  <button
                    key={mt}
                    onClick={() => setType(mt)}
                    className={
                      mt === type
                        ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
                        : "rounded-xl bg-card py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
                    }
                  >
                    {mt}
                  </button>
                ))}
              </div>
              <input
                className="field"
                placeholder="吃了什麼？例：雞腿便當"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  placeholder="大卡"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                />
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  placeholder="蛋白質 g"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="field"
                  type="date"
                  value={date}
                  max={dateKey()}
                  onChange={(e) => setDate(e.target.value)}
                />
                <input
                  className="field"
                  type="time"
                  value={time}
                  onChange={(e) => setTime(e.target.value)}
                />
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-xl bg-card p-3 ring-1 ring-black/5">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={photo} alt="" className="size-12 rounded-lg object-cover" />
                ) : (
                  <span className="grid size-12 place-items-center rounded-lg bg-sage/10 text-primary">
                    <Plus className="size-5" />
                  </span>
                )}
                <span className="text-sm text-muted-foreground">
                  {photo ? "更換照片" : "附上照片（選填）"}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => onFile(e.target.files?.[0])}
                />
              </label>
            </div>

            <button onClick={submit} disabled={!valid || busy} className="btn-primary mt-4 w-full">
              {busy ? "儲存中…" : "儲存紀錄"}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
