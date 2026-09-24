"use client";

import { useState } from "react";
import { Droplets, Footprints } from "lucide-react";
import { dateKey } from "@/lib/date";
import { LOG_LIMITS } from "@/lib/daily-log";
import { addLogEntry } from "@/lib/actions";

/**
 * 飲水／運動（步數）的快速紀錄表單。
 *
 * 跟餐點不同，這兩種是「累加」：按 +250 就是今天多喝了 250ml。
 * 常用份量做成按鈕，一下就記好；不在按鈕裡的份量再自己打。
 */
const CONFIG = {
  water: {
    question: "喝了多少水？",
    unit: "ml",
    presets: [150, 250, 350, 500],
    Icon: Droplets,
    iconClass: "text-water",
    submit: "記下這杯水",
  },
  steps: {
    question: "走了多少步？",
    unit: "步",
    presets: [1000, 3000, 5000, 8000],
    Icon: Footprints,
    iconClass: "text-clay",
    submit: "記下步數",
  },
} as const;

export function QuickLogForm({
  kind,
  withDate = false,
  onSaved,
}: {
  kind: "water" | "steps";
  withDate?: boolean;
  onSaved: () => void;
}) {
  const c = CONFIG[kind];
  const [amount, setAmount] = useState("");
  const [date, setDate] = useState(dateKey());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  const value = Number(amount);
  const valid = Number.isFinite(value) && value > 0 && value <= LOG_LIMITS[kind];

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await addLogEntry(date, { [kind]: value });
      setAmount("");
      setError(undefined);
      onSaved();
    } catch {
      setError("存檔失敗，請檢查網路後再試一次");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <c.Icon className={`size-3.5 ${c.iconClass}`} />
        {c.question}
      </p>
      <div className="grid grid-cols-4 gap-2">
        {c.presets.map((p) => (
          <button
            key={p}
            onClick={() => setAmount(String(p))}
            className={
              String(p) === amount
                ? "rounded-xl bg-primary py-2 text-xs font-semibold text-primary-foreground"
                : "rounded-xl bg-background py-2 text-xs font-medium text-muted-foreground ring-1 ring-black/5"
            }
          >
            +{p.toLocaleString()}
          </button>
        ))}
      </div>
      <div className="relative">
        <input
          className="field pr-12"
          type="number"
          inputMode="numeric"
          min={1}
          max={LOG_LIMITS[kind]}
          placeholder={`或自己輸入（${c.unit}）`}
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
        />
        <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
          {c.unit}
        </span>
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
        會加到{date === dateKey() ? "今天" : ` ${date} `}的總量上。
      </p>
      {error && <p className="text-[11px] text-clay">{error}</p>}
      <button
        onClick={() => void submit()}
        disabled={!valid || busy}
        className="btn-primary w-full"
      >
        {busy ? "儲存中…" : c.submit}
      </button>
    </div>
  );
}
