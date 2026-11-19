-- ─────────────────────────────────────────────────────────────
-- 002：運動紀錄 ＋ 訓練目標（對應 docs/4-1）
--
-- 寫法照 001_init.sql：每張表都開 RLS，每個人只能看到、改自己的資料。
-- 貼兩次也不會壞：表用 if not exists、欄位用 add column if not exists，
-- policy 先 drop 再 create。
-- ─────────────────────────────────────────────────────────────

create table if not exists public.exercise_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  kind text not null check (kind in ('走路','跑步','重訓','瑜伽','其他')),
  minutes int not null default 0 check (minutes between 0 and 600),
  steps int not null default 0 check (steps between 0 and 100000),
  calories int not null default 0 check (calories between 0 and 3000),
  created_at timestamptz default now()
);

alter table public.exercise_logs enable row level security;

-- 大門：新表要明確開放給登入後的使用者（同 001 的說明）
grant select, insert, update, delete on public.exercise_logs to authenticated;

drop policy if exists "own exercise (select)" on public.exercise_logs;
drop policy if exists "own exercise (insert)" on public.exercise_logs;
drop policy if exists "own exercise (update)" on public.exercise_logs;
drop policy if exists "own exercise (delete)" on public.exercise_logs;

create policy "own exercise (select)" on public.exercise_logs
  for select using (auth.uid() = user_id);
create policy "own exercise (insert)" on public.exercise_logs
  for insert with check (auth.uid() = user_id);
create policy "own exercise (update)" on public.exercise_logs
  for update using (auth.uid() = user_id);
create policy "own exercise (delete)" on public.exercise_logs
  for delete using (auth.uid() = user_id);

-- 訓練目標：4-2 排運動菜單時給 AI 參考
alter table public.profiles
  add column if not exists training_goal text check (training_goal in ('減脂','增肌','體能提升')),
  add column if not exists experience text check (experience in ('完全新手','偶爾運動','規律運動')),
  add column if not exists weekly_days int check (weekly_days between 1 and 7),
  add column if not exists session_minutes int check (session_minutes between 10 and 180);
