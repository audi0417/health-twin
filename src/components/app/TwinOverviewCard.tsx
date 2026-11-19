"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import type { TwinOverview } from "@/lib/schemas/twin-overview";

/**
 * 「健康分身總覽」卡片（5-1）。背景載入，AI 狀況只影響這張卡，下面的圖表照常顯示。
 */
type Overview =
  | { status: "loading" }
  | { status: "empty" }
  | { status: "needsKey" }
  | { status: "error"; message: string }
  | ({ status: "done" } & TwinOverview);

export function TwinOverviewCard() {
  const [overview, setOverview] = useState<Overview>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/twin-overview")
      .then(async (res) => {
        const data = (await res.json()) as Partial<TwinOverview> & {
          empty?: boolean;
          needsKey?: boolean;
          error?: string;
        };
        if (cancelled) return;
        if (data.empty) setOverview({ status: "empty" });
        else if (data.needsKey) setOverview({ status: "needsKey" });
        else if (!res.ok || !data.nextStep)
          setOverview({ status: "error", message: data.error ?? "總覽產生失敗" });
        else setOverview({ status: "done", ...(data as TwinOverview) });
      })
      .catch(
        () => !cancelled && setOverview({ status: "error", message: "網路問題，總覽暫時不可用" }),
      );
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="animate-rise px-5">
      <div className="card-surface p-4">
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" />
          健康分身總覽
        </p>
        {overview.status === "loading" && (
          <div className="mt-3 h-3.5 w-4/5 rounded-full bg-muted" aria-busy="true" />
        )}
        {overview.status === "empty" && (
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            這 7 天還沒有紀錄，先記幾天再來看。
          </p>
        )}
        {overview.status === "needsKey" && (
          <p className="mt-2 rounded-xl bg-clay/10 p-3 text-[11px] leading-relaxed text-clay">
            尚未設定 AI 金鑰，設定方式見{" "}
            <code className="font-mono">docs/3-1_AI拍照分析飲食.md</code>。
          </p>
        )}
        {overview.status === "error" && (
          <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">
            {overview.message}。圖表不受影響。
          </p>
        )}
        {overview.status === "done" && (
          <div className="mt-3 space-y-2 text-[12px] leading-relaxed">
            <p>✓ {overview.win}</p>
            <p className="text-muted-foreground">{overview.weakSpot}</p>
            <p className="rounded-xl bg-primary/10 p-3 font-semibold text-primary">
              下週一件事：{overview.nextStep}
            </p>
            {overview.missingData.length > 0 && (
              <p className="text-[10px] text-step">沒有資料：{overview.missingData.join("、")}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
