"use client";

import { useState } from "react";
import { Moon, Star } from "lucide-react";
import type { DailyLog } from "@/lib/types";
import type { SleepRead } from "@/lib/schemas/screenshot";
import { saveSleep } from "@/lib/actions";
import { sleepHours } from "@/lib/sleep";
import { ScreenshotReader } from "@/components/app/ScreenshotReader";

/**
 * 紀錄頁的睡眠區塊（4-3）：截圖讓 AI 讀時間，品質與精神自己點星星。
 * 填了入睡、起床時間，時數會自動算（跨午夜也算對），仍可手動改。
 */
export function SleepForm({ log }: { log: DailyLog }) {
  const [bedTime, setBedTime] = useState(log.bedTime ?? "");
  const [wakeTime, setWakeTime] = useState(log.wakeTime ?? "");
  const [hours, setHours] = useState(log.sleep ? String(log.sleep) : "");
  const [quality, setQuality] = useState(log.sleepQuality);
  const [energy, setEnergy] = useState(log.energy);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string>();

  const setTimes = (bed: string, wake: string) => {
    setBedTime(bed);
    setWakeTime(wake);
    const h = sleepHours(bed, wake);
    if (h !== null) setHours(String(h));
  };

  const fill = (r: SleepRead) => {
    setTimes(r.bedTime ?? bedTime, r.wakeTime ?? wakeTime);
    if (r.hours !== null) setHours(String(r.hours));
  };

  const value = Number(hours);
  const valid = hours.trim() !== "" && value >= 0 && value <= 16;

  const save = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await saveSleep(log.date, {
        sleep: value,
        bedTime: bedTime || undefined,
        wakeTime: wakeTime || undefined,
        sleepQuality: quality,
        energy,
      });
      setMessage("已儲存");
    } catch {
      setMessage("存檔失敗，請檢查網路後再試一次");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card-surface space-y-3 p-4">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
        <Moon className="size-3.5 text-primary" />
        昨晚睡得怎麼樣？
      </p>
      <ScreenshotReader<SleepRead> kind="sleep" onRead={fill} />
      {/* 時間欄位在中文環境會顯示「下午 11:30」，三欄會被切掉，所以時數另起一列 */}
      <div className="grid grid-cols-2 gap-2">
        <label className="block">
          <span className="text-[10px] font-medium text-muted-foreground">入睡</span>
          <input
            className="field mt-1"
            type="time"
            value={bedTime}
            onChange={(e) => setTimes(e.target.value, wakeTime)}
          />
        </label>
        <label className="block">
          <span className="text-[10px] font-medium text-muted-foreground">起床</span>
          <input
            className="field mt-1"
            type="time"
            value={wakeTime}
            onChange={(e) => setTimes(bedTime, e.target.value)}
          />
        </label>
      </div>
      <label className="block">
        <span className="text-[10px] font-medium text-muted-foreground">
          時數（填了入睡、起床會自動算）
        </span>
        <input
          className="field mt-1"
          type="number"
          inputMode="decimal"
          step={0.5}
          min={0}
          max={16}
          placeholder="小時"
          value={hours}
          onChange={(e) => setHours(e.target.value)}
        />
      </label>
      <Stars label="睡眠品質" value={quality} onChange={setQuality} />
      <Stars label="白天精神" value={energy} onChange={setEnergy} />
      {message && <p className="text-[11px] text-muted-foreground">{message}</p>}
      <button onClick={() => void save()} disabled={!valid || busy} className="btn-primary w-full">
        {busy ? "儲存中…" : "記下睡眠"}
      </button>
    </div>
  );
}

function Stars({
  label,
  value,
  onChange,
}: {
  label: string;
  value?: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-xs text-muted-foreground">{label}</span>
      <div className="flex gap-1" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            role="radio"
            aria-checked={value === n}
            aria-label={`${label} ${n} 顆星`}
            onClick={() => onChange(n)}
            className="p-0.5"
          >
            <Star
              className={`size-5 ${value && n <= value ? "fill-clay text-clay" : "text-border"}`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
