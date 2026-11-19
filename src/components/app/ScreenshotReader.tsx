"use client";

import { useRef, useState } from "react";
import { ImagePlus, Loader2, Sparkles } from "lucide-react";
import { downscaleToDataUrl } from "@/lib/image";

/**
 * 「上傳截圖 → AI 幫我讀」按鈕（4-1 運動、4-3 睡眠共用）
 *
 * AI 讀到的數字交給 onRead 預填表單；讀不到的欄位會列出來，
 * 使用者看過、改過，再自己按儲存。沒設金鑰或 AI 失敗時，表單照樣能手動填。
 */
export function ScreenshotReader<T extends { unreadable: string[] }>({
  kind,
  onRead,
}: {
  kind: "workout" | "sleep";
  onRead: (data: T) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [image, setImage] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  const pick = async (file?: File) => {
    if (!file) return;
    try {
      setImage(await downscaleToDataUrl(file));
      setMessage(undefined);
    } catch {
      setMessage("圖片處理失敗，請換一張試試。");
    }
  };

  const read = async () => {
    if (!image || busy) return;
    setBusy(true);
    try {
      const res = await fetch("/api/read-screenshot", {
        method: "POST",
        body: JSON.stringify({ image, kind }),
      });
      const data = (await res.json()) as T & { error?: string; needsKey?: boolean };
      if (!res.ok) {
        setMessage(
          data.needsKey
            ? "還沒設定 AI 金鑰，請先手動填寫。"
            : (data.error ?? "AI 讀取失敗，請先手動填寫。"),
        );
        return;
      }
      onRead(data);
      setMessage(
        data.unreadable.length
          ? `讀不到：${data.unreadable.join("、")}，請自己補上`
          : "AI 已預填，請確認數字。",
      );
    } catch {
      setMessage("AI 暫時不可用，請先手動填寫。");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-2">
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => void pick(e.target.files?.[0])}
      />
      <div className="grid grid-cols-2 gap-2">
        <button onClick={() => fileRef.current?.click()} className="btn-secondary text-xs">
          <ImagePlus className="size-4" /> {image ? "換一張截圖" : "上傳截圖"}
        </button>
        <button
          onClick={() => void read()}
          disabled={!image || busy}
          className="btn-secondary text-xs"
        >
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />} AI
          幫我讀
        </button>
      </div>
      {message && <p className="text-[11px] leading-relaxed text-muted-foreground">{message}</p>}
    </div>
  );
}
