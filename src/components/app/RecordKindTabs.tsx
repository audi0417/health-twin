"use client";

import { Utensils, Droplets, Footprints, Moon } from "lucide-react";

/**
 * 紀錄種類切換：餐點／飲水／運動／睡眠。
 *
 * 拍照頁和紀錄頁的「上傳」sheet 共用這一組，
 * 兩個入口能記的東西才會一樣，不會一邊能記水、一邊不行。
 */
export type RecordKind = "meal" | "water" | "exercise" | "sleep";

export const RECORD_KINDS = [
  { kind: "meal", label: "餐點", Icon: Utensils },
  { kind: "water", label: "飲水", Icon: Droplets },
  { kind: "exercise", label: "運動", Icon: Footprints },
  { kind: "sleep", label: "睡眠", Icon: Moon },
] as const;

export function RecordKindTabs({
  value,
  onChange,
}: {
  value: RecordKind;
  onChange: (kind: RecordKind) => void;
}) {
  return (
    <div role="tablist" className="grid grid-cols-4 gap-1 rounded-2xl bg-muted p-1">
      {RECORD_KINDS.map(({ kind, label, Icon }) => (
        <button
          key={kind}
          role="tab"
          aria-selected={kind === value}
          onClick={() => onChange(kind)}
          className={
            kind === value
              ? "flex items-center justify-center gap-1.5 rounded-xl bg-card py-2 text-xs font-semibold text-foreground ring-1 ring-black/5"
              : "flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-medium text-muted-foreground"
          }
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  );
}
