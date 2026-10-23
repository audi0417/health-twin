"use client";

import { useRef, useState } from "react";
import { ImageUp, Loader2 } from "lucide-react";
import { downscaleToDataUrl } from "@/lib/image";
import type { SleepScreenshot, WorkoutScreenshot } from "@/lib/schemas/screenshot";

type Result<K> = K extends "workout" ? WorkoutScreenshot : SleepScreenshot;

type Status =
  | { status: "idle" }
  | { status: "thinking" }
  | { status: "done"; note: string }
  | { status: "error"; message: string }
  | { status: "needsKey" };

/**
 * 「上傳截圖讓 AI 讀」按鈕（4-1 運動、4-3 睡眠共用）
 *
 * 流程跟拍餐點一樣：選圖 → 壓縮 → POST /api/analyze-screenshot → 把讀到的數字交給表單預填。
 * 這個元件只負責「讀」，不負責存；表單拿到數字後，由使用者看過再按儲存。
 */
export function ScreenshotButton<K extends "workout" | "sleep">({
  kind,
  onRead,
}: {
  kind: K;
  onRead: (result: Result<K>) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [s, setS] = useState<Status>({ status: "idle" });

  const onFile = async (file?: File) => {
    if (!file) return;
    setS({ status: "thinking" });
    try {
      const image = await downscaleToDataUrl(file, 1600);
      const res = await fetch("/api/analyze-screenshot", {
        method: "POST",
        body: JSON.stringify({ image, kind }),
      });
      const data = (await res.json()) as Result<K> & { error?: string; needsKey?: boolean };
      if (data.needsKey) return setS({ status: "needsKey" });
      if (!res.ok) return setS({ status: "error", message: data.error ?? "截圖讀取失敗" });

      const relevant =
        "isWorkoutScreenshot" in data ? data.isWorkoutScreenshot : data.isSleepScreenshot;
      if (!relevant) {
        return setS({
          status: "error",
          message: `這張看起來不是${kind === "workout" ? "運動" : "睡眠"}紀錄的截圖，換一張試試，或直接手動填。`,
        });
      }
      onRead(data);
      setS({ status: "done", note: data.note || "已讀出截圖上的數字。" });
    } catch {
      setS({ status: "error", message: "截圖讀取暫時不可用，請先手動填寫。" });
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void onFile(e.target.files?.[0])}
      />
      <button
        onClick={() => inputRef.current?.click()}
        disabled={s.status === "thinking"}
        className="btn-secondary w-full"
      >
        {s.status === "thinking" ? (
          <>
            <Loader2 className="size-4 animate-spin" /> AI 讀取中…
          </>
        ) : (
          <>
            <ImageUp className="size-4" /> 上傳{kind === "workout" ? "運動" : "睡眠"} App 截圖，讓 AI 讀
          </>
        )}
      </button>
      {s.status === "done" && (
        <p className="mt-2 text-[11px] leading-relaxed text-primary">
          {s.note} 請確認數字無誤再儲存。
        </p>
      )}
      {s.status === "error" && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{s.message}</p>
      )}
      {s.status === "needsKey" && (
        <p className="mt-2 rounded-xl bg-clay/10 p-3 text-[11px] leading-relaxed text-clay">
          <strong className="font-semibold">尚未設定 AI 金鑰。</strong>
          下面的格子一樣可以手動填。設定步驟見
          <code className="font-mono">docs/3-1_AI飲食顧問.md</code>。
        </p>
      )}
    </div>
  );
}
