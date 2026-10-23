"use client";

import { useState } from "react";
import { Dumbbell, Loader2, AlertTriangle } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import {
  EQUIPMENT_OPTIONS,
  FOCUS_OPTIONS,
  LOCATION_OPTIONS,
  type ExercisePlan,
} from "@/lib/schemas/exercise";

/**
 * 運動顧問（Client Component）
 *
 * 【教學重點】這一頁是「AI 建議類應用的安全設計」完整範例：
 *  - cautions 永遠顯示在最顯眼的地方（陶土橘卡片），不是折疊起來
 *  - 使用者可以改時間與部位，AI 會依「疲勞指標」調整強度
 *  - 沒設 Key → 503 + needsKey，顯示提示，不崩
 *
 * 課堂對比：把 cautions 換成「我同意免責聲明」的 checkbox，
 * 體驗差在哪？（答案：沒人會看 checkbox；置頂卡片迫使人看見）
 */
type State =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "needsKey"; message: string }
  | { status: "error"; message: string }
  | { status: "done"; plan: ExercisePlan };

type Equipment = (typeof EQUIPMENT_OPTIONS)[number];

const chip = (active: boolean) =>
  active
    ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
    : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5";

export function ExerciseClient() {
  const [minutes, setMinutes] = useState(30);
  const [focus, setFocus] = useState<(typeof FOCUS_OPTIONS)[number]>("全身");
  const [equipment, setEquipment] = useState<Equipment[]>(["什麼都沒有"]);
  const [location, setLocation] = useState<(typeof LOCATION_OPTIONS)[number]>("在家");

  /** 「什麼都沒有」跟其他器材互斥；全部取消時回到「什麼都沒有」 */
  const toggleEquipment = (e: Equipment) =>
    setEquipment((cur) => {
      if (e === "什麼都沒有") return ["什麼都沒有"];
      const rest = cur.filter((x) => x !== "什麼都沒有");
      const next = rest.includes(e) ? rest.filter((x) => x !== e) : [...rest, e];
      return next.length ? next : ["什麼都沒有"];
    });
  const [state, setState] = useState<State>({ status: "idle" });

  const generate = async () => {
    if (state.status === "loading") return;
    setState({ status: "loading" });
    try {
      const res = await fetch("/api/analyze-exercise", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ minutes, focus, equipment, location }),
      });
      const data = (await res.json()) as ExercisePlan & {
        error?: string;
        needsKey?: boolean;
      };

      if (data.needsKey) {
        setState({ status: "needsKey", message: data.error ?? "尚未設定 AI 金鑰" });
        return;
      }
      if (!res.ok || !data.mainSet) {
        setState({ status: "error", message: data.error ?? "菜單生成失敗" });
        return;
      }
      setState({ status: "done", plan: data });
    } catch {
      setState({ status: "error", message: "網路問題，請稍後再試" });
    }
  };

  return (
    <div className="pb-6">
      <PageHeader eyebrow="Coach" title={<span>今日訓練菜單</span>} />

      <section className="animate-rise px-5">
        <div className="card-surface space-y-4 p-4">
          <div>
            <p className="text-xs font-medium text-muted-foreground">
              可用時間：{minutes} 分鐘
            </p>
            <input
              type="range"
              min={15}
              max={90}
              step={5}
              value={minutes}
              onChange={(e) => setMinutes(Number(e.target.value))}
              className="mt-2 w-full accent-primary"
              aria-label="可用時間"
            />
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground">想加強的部位</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {FOCUS_OPTIONS.map((f) => (
                <button key={f} onClick={() => setFocus(f)} className={chip(f === focus)}>
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground">手邊有什麼（可複選）</p>
            <div className="mt-2 grid grid-cols-4 gap-2">
              {EQUIPMENT_OPTIONS.map((e) => (
                <button
                  key={e}
                  onClick={() => toggleEquipment(e)}
                  className={chip(equipment.includes(e))}
                >
                  {e}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="text-xs font-medium text-muted-foreground">在哪裡運動</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {LOCATION_OPTIONS.map((l) => (
                <button key={l} onClick={() => setLocation(l)} className={chip(l === location)}>
                  {l}
                </button>
              ))}
            </div>
          </div>

          <button
            onClick={() => void generate()}
            disabled={state.status === "loading"}
            className="btn-primary w-full"
          >
            {state.status === "loading" ? (
              <>
                <Loader2 className="size-4 animate-spin" /> AI 排課中…
              </>
            ) : (
              <>
                <Dumbbell className="size-4" /> 幫我排今天的菜單
              </>
            )}
          </button>
        </div>
      </section>

      {state.status === "needsKey" && (
        <section className="mt-4 px-5">
          <div className="rounded-2xl bg-clay/10 p-4 text-[11px] leading-relaxed text-clay">
            <strong className="font-semibold">{state.message}</strong>
            <br />
            在 <code className="font-mono">.env.local</code> 補上任一家 API Key，
            重開 <code className="font-mono">pnpm dev</code>。步驟見
            <code className="font-mono"> docs/4-2_AI訓練菜單.md</code>。
          </div>
        </section>
      )}

      {state.status === "error" && (
        <section className="mt-4 px-5">
          <div className="rounded-2xl bg-clay/10 p-4 text-[11px] leading-relaxed text-clay">
            {state.message}，請稍後再試。
          </div>
        </section>
      )}

      {state.status === "done" && <ExercisePlanCard plan={state.plan} />}
    </div>
  );
}

function ExercisePlanCard({ plan }: { plan: ExercisePlan }) {
  return (
    <>
      {/* 安全注意事項：永遠置頂，因為它比菜單本身重要 */}
      <section className="animate-rise mt-4 px-5">
        <div className="rounded-2xl bg-clay/10 p-4">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-clay">
            <AlertTriangle className="size-3.5" /> 安全注意事項
          </p>
          <ul className="mt-2 space-y-1.5">
            {plan.cautions.map((c, i) => (
              <li
                key={i}
                className="flex items-start gap-2 text-[11px] leading-relaxed text-foreground/80"
              >
                <span className="mt-1.5 size-1 shrink-0 rounded-full bg-clay" />
                {c}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="animate-rise mt-4 px-5 [animation-delay:40ms]">
        <div className="card-surface p-4">
          <div className="flex items-center justify-between">
            <p className="font-display text-sm font-semibold">{plan.level}菜單</p>
            <span className="text-[11px] text-muted-foreground">
              約 {plan.durationMinutes} 分鐘
            </span>
          </div>

          <Block title="熱身" rows={plan.warmup.map((w) => `${w.name} · ${w.durationSeconds} 秒`)} />
          <Block
            title="主訓練"
            rows={plan.mainSet.map(
              (m) => `${m.name} · ${m.sets} 組 × ${m.reps} · 休息 ${m.rest}（${m.target}）`,
            )}
          />
          <Block
            title="收身"
            rows={plan.cooldown.map((c) => `${c.name} · ${c.durationSeconds} 秒`)}
          />

          <div className="mt-4 rounded-xl bg-primary/8 p-3 text-[11px] leading-relaxed">
            <span className="font-semibold text-primary">下次升級：</span>
            <span className="text-foreground">{plan.nextStep}</span>
          </div>
        </div>
      </section>
    </>
  );
}

function Block({ title, rows }: { title: string; rows: string[] }) {
  return (
    <div className="mt-4">
      <p className="text-[11px] font-semibold text-muted-foreground">{title}</p>
      <ul className="mt-2 space-y-2">
        {rows.map((r, i) => (
          <li
            key={i}
            className="flex items-start gap-2 text-[12px] leading-relaxed"
          >
            <span className="mt-1.5 size-1 shrink-0 rounded-full bg-sage" />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
