"use client";

import { useEffect, useState } from "react";
import { Sparkles, Loader2 } from "lucide-react";
import { dateKey, shortDate } from "@/lib/date";

/**
 * AI 回顧卡片（Client Component）
 *
 * 【教學重點】這是整門課「AI 接到 UI」的最後一哩：
 *  - 初始顯示骨架（秒開，不等 AI）
 *  - 載入中顯示 spinner，載入完淡入
 *  - 沒設 Key（503 + needsKey）→ 顯示提示，頁面其他部分完全正常
 *  - 這張卡只負責「顯示」：每週回顧存不存、要不要重新產生，由 /api/review 決定
 *    （一週只產生一次，週日產生這一週、週一到週六看上一週）
 *
 * 課堂對比：把這段 fetch 換成 Server Component 直接 generateObject，
 * 會發生什麼？（答案：整頁被 AI 速度綁住，TTV 變慢）
 */
type Review =
  | { status: "loading" }
  | { status: "needsKey"; message: string }
  | { status: "error"; message: string }
  | {
      status: "done";
      summary: string;
      wins: string[];
      lever: string;
      metricsFocus: { metric: string; current: string; suggestion: string }[];
      // 每週回顧才有
      pattern?: string;
      nextWeekFocus?: string;
      weekStart?: string;
      weekEnd?: string;
    };

const SKELETON_ROW = "h-3.5 rounded-full bg-muted";

export function ReviewCard({ range }: { range: "daily" | "weekly" }) {
  const [review, setReview] = useState<Review>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;

    const run = async () => {
      try {
        // 「今天」用瀏覽器的日期：伺服器在 UTC，台灣早上 8 點前會差一天
        const res = await fetch(`/api/review?range=${range}&today=${dateKey()}`);
        const data = (await res.json()) as {
          error?: string;
          needsKey?: boolean;
          summary?: string;
          wins?: string[];
          lever?: string;
          metricsFocus?: { metric: string; current: string; suggestion: string }[];
          pattern?: string;
          nextWeekFocus?: string;
          weekStart?: string;
          weekEnd?: string;
        };

        if (cancelled) return;

        if (data.needsKey) {
          setReview({ status: "needsKey", message: data.error ?? "尚未設定 AI 金鑰" });
          return;
        }
        if (!res.ok || !data.summary) {
          setReview({ status: "error", message: data.error ?? "回顧產生失敗" });
          return;
        }
        setReview({
          status: "done",
          summary: data.summary,
          wins: data.wins ?? [],
          lever: data.lever ?? "",
          metricsFocus: data.metricsFocus ?? [],
          pattern: data.pattern,
          nextWeekFocus: data.nextWeekFocus,
          weekStart: data.weekStart,
          weekEnd: data.weekEnd,
        });
      } catch {
        if (!cancelled) {
          setReview({ status: "error", message: "網路問題，回顧暫時不可用" });
        }
      }
    };

    void run();
    return () => {
      cancelled = true;
    };
  }, [range]);

  return (
    <section className="animate-rise mt-4 px-5">
      <div className="card-surface p-4">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
            <Sparkles className="size-3.5 text-primary" />
            {range === "weekly" ? "每週回顧" : "今日回顧"}
          </p>
          <span className="text-[10px] text-step">
            {review.status === "done" && review.weekStart && review.weekEnd
              ? `${shortDate(review.weekStart)}–${shortDate(review.weekEnd)}`
              : "AI 教練"}
          </span>
        </div>

        {review.status === "loading" && (
          <div className="mt-3 space-y-2.5" aria-busy="true">
            <div className={`${SKELETON_ROW} w-4/5`} />
            <div className={`${SKELETON_ROW} w-3/5`} />
            <div className={`${SKELETON_ROW} w-2/3`} />
          </div>
        )}

        {review.status === "needsKey" && (
          <div className="mt-3 rounded-xl bg-clay/10 p-3 text-[11px] leading-relaxed text-clay">
            <strong className="font-semibold">{review.message}</strong>
            <br />
            設定方式見 <code className="font-mono">docs/3-1_AI飲食顧問.md</code>。
          </div>
        )}

        {review.status === "error" && (
          <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
            {review.message}。圖表與紀錄不受影響。
          </p>
        )}

        {review.status === "done" && (
          <div className="mt-3 space-y-3">
            <p className="font-display text-sm font-medium leading-relaxed">{review.summary}</p>

            {review.wins.length > 0 && (
              <ul className="space-y-1.5">
                {review.wins.map((w, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[11px] leading-relaxed text-muted-foreground"
                  >
                    <span className="mt-1.5 size-1 shrink-0 rounded-full bg-sage" />
                    {w}
                  </li>
                ))}
              </ul>
            )}

            {review.pattern && (
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                <span className="font-semibold text-foreground">這週的模式：</span>
                {review.pattern}
              </p>
            )}

            {range === "weekly"
              ? review.nextWeekFocus && (
                  <div className="rounded-xl bg-primary/8 p-2.5 text-[11px] leading-relaxed">
                    <span className="font-semibold text-primary">下週專心一件事：</span>
                    <span className="text-foreground">{review.nextWeekFocus}</span>
                  </div>
                )
              : review.lever && (
                  <div className="rounded-xl bg-primary/8 p-2.5 text-[11px] leading-relaxed">
                    <span className="font-semibold text-primary">明天的一件事：</span>
                    <span className="text-foreground">{review.lever}</span>
                  </div>
                )}

            {range === "weekly" && (
              <p className="text-[10px] leading-relaxed text-step">
                每週日產生一次並存起來，這一週之後打開都是同一份。
              </p>
            )}

            {review.metricsFocus.length > 0 && (
              <div className="grid grid-cols-1 gap-2">
                {review.metricsFocus.map((m, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-border/60 p-2.5 text-[11px] leading-relaxed"
                  >
                    <span className="font-semibold">{m.metric}</span>
                    <span className="text-muted-foreground"> 現在 {m.current}</span>
                    <p className="mt-0.5 text-muted-foreground">{m.suggestion}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

/** loading 時表頭旁的小 spinner，給 TabBar 之外需要的地方用 */
export function ReviewLoadingHint() {
  return <Loader2 className="size-3.5 animate-spin text-muted-foreground" />;
}
