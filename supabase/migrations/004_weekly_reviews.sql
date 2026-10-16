-- ============================================
-- 智慧健康分身：每週回顧存起來，一週只產生一次（4-4）
-- ============================================
--
-- 【為什麼要存】每週回顧看的是「已經過完的一週」，結果不會再變。
--  每打開一次紀錄頁就叫 AI 重寫一次，既浪費免費額度，每次看到的內容也不一樣。
--  所以：週日產生這一週的回顧並存起來，之後打開都直接讀這裡。
--
--  執行方式：001～003 跑過之後，貼到 SQL Editor → Run。可以重複執行。

create table if not exists public.weekly_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  week_start date not null, -- 這一週的週一
  review jsonb not null,    -- AI 回的整份回顧（WeeklyReviewSchema）
  created_at timestamptz default now(),
  unique (user_id, week_start)
);

-- 只能讀、寫自己的；存好就不改，所以不開 update
alter table public.weekly_reviews enable row level security;

drop policy if exists "own weekly reviews (select)" on public.weekly_reviews;
drop policy if exists "own weekly reviews (insert)" on public.weekly_reviews;

create policy "own weekly reviews (select)" on public.weekly_reviews
  for select using (auth.uid() = user_id);
create policy "own weekly reviews (insert)" on public.weekly_reviews
  for insert with check (auth.uid() = user_id);
