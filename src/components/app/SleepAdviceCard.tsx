"use client";

import { useEffect, useState } from "react";
import { BedDouble } from "lucide-react";
import type { Sleep } from "@/lib/schemas/sleep";

/**
 * 「今晚的建議」卡片（4-3）。跟 ReviewCard 一樣背景載入，
 * 沒設金鑰、沒有睡眠紀錄、AI 失敗，都只影響這張卡，不影響整頁。
 */
type Advice =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "needsKey" }
  | { status: "error"; message: string }
  | ({ status: "done" } & Sleep);

export function SleepAdviceCard() {
  const [advice, setAdvice] = useState<Advice>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/sleep-advice")
      .then(async (res) => {
        const data = (await res.json()) as Partial<Sleep> & {
          empty?: boolean;
          needsKey?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (data.empty) setAdvice({ status: "empty" });
        else if (data.needsKey) setAdvice({ status: "needsKey" });
        else if (!res.ok || !data.bedTime)
          setAdvice({ status: "error", message: data.error ?? "建議產生失敗" });
        else setAdvice({ status: "done", ...(data as Sleep) });
      })
      .catch(
        () => !cancelled && setAdvice({ status: "error", message: "網路問題，建議暫時不可用" }),
      );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="card-surface p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <BedDouble className="size-3.5 text-primary" />
        今晚的建議
      </p>
      {advice.status === "loading" && (
        <div className="mt-3 h-3.5 w-3/4 rounded-full bg-muted" aria-busy="true" />
      )}
      {advice.status === "empty" && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          先記幾天睡眠，AI 才有依據給建議。
        </p>
      )}
      {advice.status === "needsKey" && (
        <p className="mt-2 rounded-xl bg-clay/10 p-3 text-[11px] leading-relaxed text-clay">
          尚未設定 AI 金鑰，設定方式見 <code className="font-mono">docs/3-1_AI拍照分析飲食.md</code>
          。
        </p>
      )}
      {advice.status === "error" && (
        <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
          {advice.message}。紀錄不受影響。
        </p>
      )}
      {advice.status === "done" && (
        <div className="mt-3 space-y-2">
          <p className="font-display text-lg font-semibold">
            {advice.bedTime} 前上床
            <small className="ml-2 text-[11px] font-medium text-muted-foreground">
              {advice.wakeTime} 起床・睡 {advice.hours} 小時
            </small>
          </p>
          <p className="text-[12px] leading-relaxed">{advice.ritual}</p>
          <p className="text-[11px] leading-relaxed text-muted-foreground">{advice.note}</p>
        </div>
      )}
    </div>
  );
}
