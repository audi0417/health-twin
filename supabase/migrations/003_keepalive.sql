-- ============================================
-- 智慧健康分身：每天喚醒一次，避免 Supabase 免費專案被暫停（2-4）
-- ============================================
--
-- 【為什麼需要】Supabase 免費專案一週內沒有資料庫活動，就會自動暫停。
--  Vercel 的 Cron 每天呼叫 /api/cron/keepalive 一次，
--  它再呼叫這裡的 keepalive()，真的寫一筆時間進資料庫——
--  只連線、不讀不寫，不一定算「活動」。
--
-- 【教學重點】為什麼不直接用 service_role 金鑰寫？
--  service_role 會繞過 RLS，這個專案刻意不讀它。
--  改成：開一張「誰都讀不到、寫不到」的小表（有開 RLS、沒有任何 policy），
--  再給一個只做一件事的函式（security definer），公開金鑰只能呼叫這個函式，
--  做不了別的事。這是「只開一扇剛好夠用的門」。
--
--  執行方式：001、002 跑過之後，貼到 SQL Editor → Run。可以重複執行。

create table if not exists public.keepalive (
  id int primary key check (id = 1),
  pinged_at timestamptz not null default now()
);

-- 開 RLS、不寫任何 policy：前端用公開金鑰讀不到也寫不進這張表
alter table public.keepalive enable row level security;

create or replace function public.keepalive()
returns timestamptz
language sql
security definer
set search_path = public
as $$
  insert into public.keepalive (id, pinged_at) values (1, now())
  on conflict (id) do update set pinged_at = excluded.pinged_at
  returning pinged_at;
$$;

-- 只有這個函式開放給公開金鑰（anon）呼叫
revoke all on function public.keepalive() from public;
grant execute on function public.keepalive() to anon, authenticated;
