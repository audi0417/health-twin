-- ============================================
-- 智慧健康分身：目標調整（3-1）＋ 運動紀錄（4-1）＋ 睡眠與精力（4-3）
-- ============================================
--
-- 【教學重點】這份 SQL 示範「App 長大時，資料庫怎麼跟著長」：
--  - 新功能要存新東西 → 加欄位（alter table ... add column）或開新表
--  - 新表一樣要開 RLS、一樣要寫 policy，不然就是新的安全漏洞
--
--  執行方式：先跑過 001_init.sql，再把這整段貼到
--  Supabase Dashboard → SQL Editor → New query → Run。
--
--  跟 001 一樣可以重複執行，貼兩次也不會壞。

-- 0. 個人檔案的目標改成 減脂／增肌／均衡（3-1）
--  舊的「維持」「改善作息」先轉成「均衡」，再換上新的 check 條件。
alter table public.profiles drop constraint if exists profiles_goal_check;
update public.profiles set goal = '均衡' where goal in ('維持','改善作息');
alter table public.profiles
  add constraint profiles_goal_check check (goal in ('減脂','增肌','均衡'));

-- 1. 個人檔案：訓練目標、運動經驗、身體注意事項（4-1）
alter table public.profiles
  add column if not exists training_goal text
    check (training_goal in ('減脂','增肌','體能提升')),
  add column if not exists experience text
    check (experience in ('新手','偶爾','規律')),
  add column if not exists body_notes text;

-- 2. 每日紀錄：幾點睡、幾點起、睡眠品質、白天精力（4-3）
--  品質與精力是 1-5 的自評分數；沒記就是 null，不是 0。
alter table public.daily_logs
  add column if not exists bed_time text,
  add column if not exists wake_time text,
  add column if not exists sleep_quality int check (sleep_quality between 1 and 5),
  add column if not exists energy int check (energy between 1 and 5),
  add column if not exists sleep_note text;

-- 3. 運動紀錄：一天可以有好幾筆，所以是獨立一張表（4-1）
create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  time text not null,
  kind text not null check (char_length(kind) between 1 and 20),
  minutes int not null check (minutes between 1 and 600),
  feeling text not null check (feeling in ('輕鬆','剛好','很累')),
  calories int check (calories between 0 and 5000),
  created_at timestamptz default now()
);

-- workouts：只能存取自己（跟 meals 一樣的四條）
alter table public.workouts enable row level security;

drop policy if exists "own workouts (select)" on public.workouts;
drop policy if exists "own workouts (insert)" on public.workouts;
drop policy if exists "own workouts (update)" on public.workouts;
drop policy if exists "own workouts (delete)" on public.workouts;

create policy "own workouts (select)" on public.workouts
  for select using (auth.uid() = user_id);
create policy "own workouts (insert)" on public.workouts
  for insert with check (auth.uid() = user_id);
create policy "own workouts (update)" on public.workouts
  for update using (auth.uid() = user_id);
create policy "own workouts (delete)" on public.workouts
  for delete using (auth.uid() = user_id);
