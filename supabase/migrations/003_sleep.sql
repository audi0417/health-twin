-- ─────────────────────────────────────────────────────────────
-- 003：睡眠細節（對應 docs/4-3）
--
-- 加在原本的 daily_logs 上，所以 GRANT 和 RLS 都沿用 001 的設定，不用另外寫。
-- 貼兩次也不會壞：欄位用 add column if not exists。
-- ─────────────────────────────────────────────────────────────

alter table public.daily_logs
  add column if not exists bed_time time,
  add column if not exists wake_time time,
  add column if not exists sleep_quality smallint check (sleep_quality between 1 and 5),
  add column if not exists energy smallint check (energy between 1 and 5);
