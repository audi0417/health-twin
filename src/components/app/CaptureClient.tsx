"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Camera, ImagePlus, RotateCcw, Sparkles, Loader2 } from "lucide-react";
import type { DailyLog, MealType } from "@/lib/types";
import { dateKey } from "@/lib/date";
import { downscaleToDataUrl } from "@/lib/image";
import { addMeal } from "@/lib/actions";
import { PageHeader } from "@/components/app/PageHeader";
import { RecordKindTabs, type RecordKind } from "@/components/app/RecordKindTabs";
import { QuickLogForm } from "@/components/app/QuickLogForm";
import { WorkoutForm } from "@/components/app/WorkoutForm";
import { SleepForm } from "@/components/app/SleepForm";

const MEAL_TYPES: MealType[] = ["早餐", "午餐", "晚餐", "點心"];

const HEADERS: Record<RecordKind, { eyebrow: string; title: string }> = {
  meal: { eyebrow: "Snap a meal", title: "拍下這一餐" },
  water: { eyebrow: "Log water", title: "記一杯水" },
  exercise: { eyebrow: "Log a workout", title: "記下今天的運動" },
  sleep: { eyebrow: "Log sleep", title: "記下昨晚的睡眠" },
};

/** 依現在時間猜餐別：這是「常識」，AI 會做得更好，但先有基本款 */
const guessType = (): MealType => {
  const h = new Date().getHours();
  if (h < 10) return "早餐";
  if (h < 14) return "午餐";
  if (h < 17) return "點心";
  return "晚餐";
};

type AiState =
  | { status: "idle" }
  | { status: "thinking" }
  | {
      status: "done";
      name: string;
      calories: string;
      protein: string;
      note: string;
      advice?: string;
      goal?: string;
      situation?: string;
      situationNote?: string;
    }
  | { status: "error"; message: string }
  | { status: "needsKey"; message: string };

/**
 * 拍照頁（Client Component）
 *
 * 上方切換 餐點／飲水／運動／睡眠。餐點走拍照流程；飲水用快速紀錄表單；
 * 運動（4-1）與睡眠（4-3）各有自己的表單，也都能上傳截圖讓 AI 讀。
 *
 * 餐點流程：拍照/選圖 → 壓縮 → （D3 後）AI 辨識預填 → 使用者確認 → 儲存
 *
 * AI 區塊的設計刻意做成「漸進增強」：
 *  沒設 AI key → analyzeMeal() 回 fallback，表單照樣能手動填；
 *  有設 key   → 按下去三秒內自動填好名字/大卡/蛋白質，使用者檢查後儲存。
 * 這樣課堂示範時，前後兩種狀態都能 Live Demo，不用改程式碼。
 */
export function CaptureClient({ logs }: { logs: DailyLog[] }) {
  const router = useRouter();
  const [kind, setKind] = useState<RecordKind>("meal");
  const camRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);
  const [photo, setPhoto] = useState<string>();
  const [type, setType] = useState<MealType>(guessType);
  const [name, setName] = useState("");
  const [calories, setCalories] = useState("");
  const [protein, setProtein] = useState("");
  const [ai, setAi] = useState<AiState>({ status: "idle" });
  const [saving, setSaving] = useState(false);

  const onFile = async (file?: File) => {
    if (!file) return;
    try {
      setPhoto(await downscaleToDataUrl(file));
      setAi({ status: "idle" });
    } catch {
      setAi({ status: "error", message: "圖片處理失敗，請換一張試試。" });
    }
  };

  const analyze = async () => {
    if (!photo || ai.status === "thinking") return;
    setAi({ status: "thinking" });
    try {
      const res = await fetch("/api/analyze-meal", {
        method: "POST",
        body: JSON.stringify({ image: photo, type }),
      });
      const data = (await res.json()) as {
        name?: string;
        calories?: number;
        protein?: number;
        items?: string[];
        advice?: string;
        goal?: string;
        situation?: string;
        situationNote?: string;
        error?: string;
        needsKey?: boolean;
      };

      // 沒設 AI Key：後端回 503 + needsKey。
      // 這不是「壞掉」，是「還沒設定」——提示學員去 docs/3-1 設定，
      // 同時下方表單完全可用，先手動填也能儲存。
      if (data.needsKey) {
        setAi({
          status: "needsKey",
          message: data.error ?? "尚未設定 AI 金鑰，請見 docs/3-1。",
        });
        return;
      }
      if (!res.ok || !data.name) {
        setAi({
          status: "error",
          message: data.error ?? "AI 辨識失敗，請先手動填寫下方欄位。",
        });
        return;
      }
      setName(data.name);
      setCalories(String(data.calories ?? 0));
      setProtein(String(data.protein ?? 0));
      setAi({
        status: "done",
        name: data.name,
        calories: String(data.calories ?? 0),
        protein: String(data.protein ?? 0),
        note: data.items?.length ? `辨識品項：${data.items.join("、")}` : "AI 已預填，請確認。",
        advice: data.advice,
        goal: data.goal,
        situation: data.situation,
        situationNote: data.situationNote,
      });
    } catch {
      // 網路斷了或 API 還沒部署 → fallback 成手動填寫，不讓流程中斷
      setAi({
        status: "error",
        message: "AI 辨識暫時不可用，請先手動填寫下方欄位。",
      });
    }
  };

  const valid = name.trim().length > 0 && name.length <= 60;

  const save = async () => {
    if (!valid || saving) return;
    setSaving(true);
    try {
      await addMeal({
        date: dateKey(),
        time: new Date().toTimeString().slice(0, 5),
        type,
        name: name.trim(),
        calories: Math.min(5000, Number(calories) || 0),
        protein: Math.min(300, Number(protein) || 0),
        photo,
      });
      router.push("/records");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pb-6">
      <PageHeader eyebrow={HEADERS[kind].eyebrow} title={<span>{HEADERS[kind].title}</span>} />

      <div className="px-5 pb-4">
        <RecordKindTabs value={kind} onChange={setKind} />
      </div>

      {kind !== "meal" ? (
        <section className="animate-rise px-5">
          <div className="card-surface p-4">
            {kind === "water" && (
              <QuickLogForm kind="water" onSaved={() => router.push("/records")} />
            )}
            {kind === "exercise" && <WorkoutForm onSaved={() => router.push("/records")} />}
            {kind === "sleep" && <SleepForm logs={logs} onSaved={() => router.push("/records")} />}
          </div>
        </section>
      ) : (
        <>
          <input
            ref={camRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />
          <input
            ref={galleryRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void onFile(e.target.files?.[0])}
          />

          <section className="animate-rise px-5">
            {photo ? (
              <div className="relative overflow-hidden rounded-[20px] ring-1 ring-black/5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="這一餐" className="aspect-[4/3] w-full object-cover" />
                <button
                  onClick={() => {
                    setPhoto(undefined);
                    setName("");
                    setCalories("");
                    setProtein("");
                    setAi({ status: "idle" });
                  }}
                  className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-background/90 px-3 py-1.5 text-xs font-semibold backdrop-blur"
                >
                  <RotateCcw className="size-3.5" /> 重拍
                </button>
              </div>
            ) : (
              <button
                onClick={() => camRef.current?.click()}
                className="card-surface flex aspect-[4/3] w-full flex-col items-center justify-center gap-3 border-2 border-dashed border-border bg-transparent active:scale-[0.99]"
              >
                <span className="grid size-16 place-items-center rounded-full bg-primary text-primary-foreground">
                  <Camera className="size-7" />
                </span>
                <span className="text-sm font-semibold">點擊開啟相機</span>
                <span className="text-xs text-muted-foreground">對準餐點，拍一張就好</span>
              </button>
            )}
            <div className="mt-3 grid grid-cols-2 gap-3">
              <button onClick={() => camRef.current?.click()} className="btn-secondary">
                <Camera className="size-4" /> 拍照
              </button>
              <button onClick={() => galleryRef.current?.click()} className="btn-secondary">
                <ImagePlus className="size-4" /> 從相簿選
              </button>
            </div>
          </section>

          {photo && (
            <section className="animate-rise mt-4 px-5 [animation-delay:40ms]">
              <button
                onClick={() => void analyze()}
                disabled={ai.status === "thinking"}
                className="btn-primary w-full"
              >
                {ai.status === "thinking" ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> AI 辨識中…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" /> AI 幫我填
                  </>
                )}
              </button>
              {ai.status === "done" && (
                <p className="mt-2 flex items-start gap-2 text-[11px] leading-relaxed text-primary">
                  <Sparkles className="mt-0.5 size-3 shrink-0" />
                  {ai.note} 請確認數字無誤再儲存。
                </p>
              )}
              {/* 3-1 依目標給建議、3-2 情境提醒：AI 讀了「我的」頁面（長期記憶）才寫得出來 */}
              {ai.status === "done" && (ai.advice || ai.situationNote) && (
                <div className="mt-3 space-y-2 rounded-2xl bg-primary p-4 text-primary-foreground">
                  {ai.advice && (
                    <div>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-primary-foreground/70">
                        給你的建議{ai.goal ? `｜目標：${ai.goal}` : ""}
                      </p>
                      <p className="mt-1 text-[13px] leading-relaxed text-pretty">{ai.advice}</p>
                    </div>
                  )}
                  {ai.situationNote && (
                    <p className="text-[11px] leading-relaxed text-primary-foreground/80">
                      {ai.situation && ai.situation !== "日常" ? `${ai.situation}：` : ""}
                      {ai.situationNote}
                    </p>
                  )}
                </div>
              )}
              {ai.status === "error" && (
                <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
                  {ai.message}
                </p>
              )}
              {ai.status === "needsKey" && (
                <div className="mt-2 rounded-xl bg-clay/10 p-3 text-[11px] leading-relaxed text-clay">
                  <strong className="font-semibold">{ai.message}</strong>
                  <br />
                  在專案根目錄的 <code className="font-mono">.env.local</code> 補上
                  <code className="font-mono">GOOGLE_GENERATIVE_AI_API_KEY</code>，重開
                  <code className="font-mono">pnpm dev</code> 即可。設定步驟見
                  <code className="font-mono">docs/3-1_AI飲食顧問.md</code>。
                </div>
              )}
            </section>
          )}

          <section className="animate-rise mt-5 px-5 [animation-delay:80ms]">
            <div className="card-surface space-y-3 p-4">
              <div className="grid grid-cols-4 gap-2">
                {MEAL_TYPES.map((mt) => (
                  <button
                    key={mt}
                    onClick={() => setType(mt)}
                    className={
                      mt === type
                        ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
                        : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
                    }
                  >
                    {mt}
                  </button>
                ))}
              </div>
              <input
                className="field"
                placeholder="這一餐是什麼？"
                maxLength={60}
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  placeholder="大卡（估）"
                  value={calories}
                  onChange={(e) => setCalories(e.target.value)}
                />
                <input
                  className="field"
                  type="number"
                  inputMode="numeric"
                  placeholder="蛋白質 g（估）"
                  value={protein}
                  onChange={(e) => setProtein(e.target.value)}
                />
              </div>
              <p className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground">
                <Sparkles className="mt-0.5 size-3 shrink-0 text-primary" />
                拍照只是把格子填好；數字由你確認，儲存前都可以改。
              </p>
            </div>
          </section>

          <div className="mt-4 px-5">
            <button
              onClick={() => void save()}
              disabled={!valid || saving}
              className="btn-primary w-full"
            >
              {saving ? "儲存中…" : "儲存這一餐"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
