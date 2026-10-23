-- ============================================
-- 智慧健康分身：今日回顧存起來，資料沒變就不重新產生（4-4）
-- ============================================
--
-- 【為什麼要存】數據頁每打開一次就叫 AI 寫一次今日回顧，
--  一天看五次就用掉五次免費額度，而且每次內容都不一樣。
--  所以：每人每天存一份，連同「當時看到的資料指紋」（fingerprint）。
--  再打開時，資料一樣就直接讀這份；記了新的東西、指紋變了，才重新產生並覆蓋。
--
--  執行方式：001～004 跑過之後，貼到 SQL Editor → Run。可以重複執行。

create table if not exists public.daily_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  fingerprint text not null, -- 產生回顧時那份資料的雜湊值
  review jsonb not null,     -- AI 回的整份回顧（DailyReviewSchema）
  updated_at timestamptz default now(),
  unique (user_id, date)
);

-- 只能讀、寫自己的；資料變了要覆蓋，所以開 update
alter table public.daily_reviews enable row level security;

drop policy if exists "own daily reviews (select)" on public.daily_reviews;
drop policy if exists "own daily reviews (insert)" on public.daily_reviews;
drop policy if exists "own daily reviews (update)" on public.daily_reviews;

create policy "own daily reviews (select)" on public.daily_reviews
  for select using (auth.uid() = user_id);
create policy "own daily reviews (insert)" on public.daily_reviews
  for insert with check (auth.uid() = user_id);
create policy "own daily reviews (update)" on public.daily_reviews
  for update using (auth.uid() = user_id);
