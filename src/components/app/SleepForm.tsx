"use client";

import { useState } from "react";
import { Moon } from "lucide-react";
import type { DailyLog } from "@/lib/types";
import { dateKey } from "@/lib/date";
import { sleepHours } from "@/lib/daily-log";
import { saveSleep } from "@/lib/actions";
import { ScoreDots } from "@/components/app/ScoreDots";
import { ScreenshotButton } from "@/components/app/ScreenshotButton";

/**
 * 睡眠與精力表單（4-3）
 *
 * 三個數字就夠：睡了多久、睡得好不好、今天精神如何。
 * 幾點睡、幾點起填好，時數自動算（跨過半夜也算得對）；也可以只填時數。
 *
 * 一天一筆：選的日期已經記過，就把舊的帶出來改，不會多出第二筆。
 * 「日期」是起床的那天——今天記的是「昨晚」的睡眠。
 */
export function SleepForm({
  logs,
  withDate = false,
  onSaved,
}: {
  logs: DailyLog[];
  withDate?: boolean;
  onSaved: () => void;
}) {
  const [date, setDate] = useState(dateKey());
  const existing = logs.find((l) => l.date === date);

  const [bedTime, setBedTime] = useState(existing?.bedTime ?? "");
  const [wakeTime, setWakeTime] = useState(existing?.wakeTime ?? "");
  const [hours, setHours] = useState(existing?.sleep ? String(existing.sleep) : "");
  const [quality, setQuality] = useState(existing?.sleepQuality);
  const [energy, setEnergy] = useState(existing?.energy);
  const [note, setNote] = useState(existing?.sleepNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  /** 換日期時，把那天已經記的帶出來 */
  const changeDate = (d: string) => {
    const log = logs.find((l) => l.date === d);
    setDate(d);
    setBedTime(log?.bedTime ?? "");
    setWakeTime(log?.wakeTime ?? "");
    setHours(log?.sleep ? String(log.sleep) : "");
    setQuality(log?.sleepQuality);
    setEnergy(log?.energy);
    setNote(log?.sleepNote ?? "");
  };

  /** 兩個時間都有，就自動算時數 */
  const setTimes = (bed: string, wake: string) => {
    setBedTime(bed);
    setWakeTime(wake);
    const h = sleepHours(bed, wake);
    if (h !== null) setHours(String(h));
  };

  const h = Number(hours);
  const valid = (h > 0 && h <= 16) || quality !== undefined || energy !== undefined;

  const submit = async () => {
    if (!valid || busy) return;
    setBusy(true);
    try {
      await saveSleep(date, {
        sleep: h > 0 && h <= 16 ? h : 0,
        bedTime: bedTime || undefined,
        wakeTime: wakeTime || undefined,
        sleepQuality: quality,
        energy,
        sleepNote: note,
      });
      setError(undefined);
      onSaved();
    } catch {
      setError("存檔失敗，請檢查網路後再試一次");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <ScreenshotButton
        kind="sleep"
        onRead={(r) => {
          if (r.bedTime && r.wakeTime) setTimes(r.bedTime, r.wakeTime);
          else {
            if (r.bedTime) setBedTime(r.bedTime);
            if (r.wakeTime) setWakeTime(r.wakeTime);
          }
          // 截圖上直接寫了總時數，就以截圖為準（扣掉半夜醒來的時間，會比起訖時間短）
          if (r.hours > 0) setHours(String(Math.round(r.hours * 10) / 10));
        }}
      />

      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
          <Moon className="size-3.5 text-primary" />
          {date === dateKey() ? "昨晚" : `${date} 前一晚`}睡了多久？
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <label className="rounded-xl bg-background p-2.5 ring-1 ring-black/5">
            <span className="text-[10px] font-medium text-muted-foreground">幾點睡</span>
            <input
              type="time"
              value={bedTime}
              onChange={(e) => setTimes(e.target.value, wakeTime)}
              className="mt-0.5 w-full bg-transparent font-display text-lg font-semibold outline-none"
            />
          </label>
          <label className="rounded-xl bg-background p-2.5 ring-1 ring-black/5">
            <span className="text-[10px] font-medium text-muted-foreground">幾點起</span>
            <input
              type="time"
              value={wakeTime}
              onChange={(e) => setTimes(bedTime, e.target.value)}
              className="mt-0.5 w-full bg-transparent font-display text-lg font-semibold outline-none"
            />
          </label>
        </div>
        <div className="relative mt-2">
          <input
            className="field pr-12"
            type="number"
            inputMode="decimal"
            step={0.5}
            min={0}
            max={16}
            placeholder="睡眠時數（填好上面會自動算）"
            value={hours}
            onChange={(e) => setHours(e.target.value)}
          />
          <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
            小時
          </span>
        </div>
      </div>

      <ScoreDots
        label="睡得好不好？"
        hint={["很差", "很好"]}
        value={quality}
        onChange={setQuality}
      />
      <ScoreDots
        label="今天白天精神如何？"
        hint={["很想睡", "精神很好"]}
        value={energy}
        onChange={setEnergy}
      />

      <input
        className="field"
        placeholder="備註（選填），例：半夜醒來兩次"
        maxLength={40}
        value={note}
        onChange={(e) => setNote(e.target.value)}
      />

      {withDate && (
        <input
          className="field"
          type="date"
          value={date}
          max={dateKey()}
          onChange={(e) => changeDate(e.target.value)}
        />
      )}

      <p className="text-[11px] leading-relaxed text-muted-foreground">
        分數是你自己打的，不準沒關係，重點是跟自己比。
        {existing ? "這天已經記過，儲存會更新原本那筆。" : ""}
      </p>
      {error && <p className="text-[11px] text-clay">{error}</p>}
      <button onClick={() => void submit()} disabled={!valid || busy} className="btn-primary w-full">
        {busy ? "儲存中…" : "記下睡眠"}
      </button>
    </div>
  );
}
