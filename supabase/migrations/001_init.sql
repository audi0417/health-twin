-- ============================================
-- 智慧健康分身：資料表 + Row Level Security
-- ============================================
--
-- 【教學重點】這份 SQL 是 2-4 節分享給學員的代碼。
--  你可以不執行它、只看 Dashboard，但建議照著做一次：
--  「親手貼一次、看到 Success」與「只看文件」的理解深度差很多。
--
--  執行方式：Supabase Dashboard → SQL Editor → New query
--  → 把整段貼進去 → Run。
--  或本地端：supabase db push。
--
--  這支檔案只有「建立」沒有「銷毀」——它設計成可以重複執行
--  （idempotent），貼兩次也不會壞。

-- 1. 個人檔案（一個使用者一列）
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '我',
  age int check (age between 10 and 100),
  height numeric check (height between 100 and 230),
  weight numeric check (weight between 30 and 250),
  gender text check (gender in ('女','男','其他')),
  goal text check (goal in ('減脂','增肌','維持','改善作息')),
  target_weight numeric,
  calorie_target int default 2000,
  protein_target int default 90,
  water_target int default 2000,
  step_target int default 8000,
  habits text[] default '{}',
  created_at timestamptz default now()
);

-- 2. 餐點紀錄
create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  time text not null,
  type text not null check (type in ('早餐','午餐','晚餐','點心')),
  name text not null,
  calories int not null default 0 check (calories between 0 and 5000),
  protein int not null default 0 check (protein between 0 and 300),
  photo text,
  note text,
  created_at timestamptz default now()
);

-- 3. 每日生活紀錄（水、步數、睡眠）
create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  water int not null default 0,
  steps int not null default 0,
  sleep numeric not null default 0,
  unique (user_id, date)
);

-- ============================================
-- RLS：每個人只能看到、改自己的資料
-- ============================================
--
-- 【教學重點】這九行 policy 是整門課「安全」的核心。
--  前端用的是 anon key（公開的沒錯），但 anon key 最多只能
--  「通過大門」；進來之後，每一列資料還要再過 RLS 這一關。
--  using() 是「讀得到嗎」，with check() 是「寫得進去嗎」。

alter table public.profiles   enable row level security;
alter table public.meals      enable row level security;
alter table public.daily_logs enable row level security;

-- 大門（GRANT）：2026 年 5 月起，Supabase 新專案不會自動把新表開放給 App，
--  沒有這幾行，App 會出現 permission denied（42501）。
--  只開給登入後的使用者；能看到哪幾列，還是由下面的 RLS 決定。
grant select, insert, update on public.profiles to authenticated;
grant select, insert, update, delete on public.meals to authenticated;
grant select, insert, update on public.daily_logs to authenticated;
-- 防休眠排程（/api/keepalive）沒登入，只數 profiles 的筆數；RLS 讓它永遠看到 0 筆
grant select on public.profiles to anon;

-- profiles：只能存取自己
drop policy if exists "own profile (select)" on public.profiles;
create policy "own profile (select)" on public.profiles
  for select using (auth.uid() = id);
drop policy if exists "own profile (upsert)" on public.profiles;
create policy "own profile (upsert)" on public.profiles
  for insert with check (auth.uid() = id);
drop policy if exists "own profile (update)" on public.profiles;
create policy "own profile (update)" on public.profiles
  for update using (auth.uid() = id);

-- meals：只能存取自己
drop policy if exists "own meals (select)" on public.meals;
create policy "own meals (select)" on public.meals
  for select using (auth.uid() = user_id);
drop policy if exists "own meals (insert)" on public.meals;
create policy "own meals (insert)" on public.meals
  for insert with check (auth.uid() = user_id);
drop policy if exists "own meals (update)" on public.meals;
create policy "own meals (update)" on public.meals
  for update using (auth.uid() = user_id);
drop policy if exists "own meals (delete)" on public.meals;
create policy "own meals (delete)" on public.meals
  for delete using (auth.uid() = user_id);

-- daily_logs：只能存取自己
drop policy if exists "own logs (select)" on public.daily_logs;
create policy "own logs (select)" on public.daily_logs
  for select using (auth.uid() = user_id);
drop policy if exists "own logs (upsert)" on public.daily_logs;
create policy "own logs (upsert)" on public.daily_logs
  for insert with check (auth.uid() = user_id);
drop policy if exists "own logs (update)" on public.daily_logs;
create policy "own logs (update)" on public.daily_logs
  for update using (auth.uid() = user_id);

-- ============================================
-- 照片 Storage：bucket 與資料夾層級的 RLS
-- ============================================
--
-- 【教學重點】Storage 的安全模型與資料表不同：
--  資料表是「每一列」一條 policy，Storage 是「每一個檔案路徑」。
--  所以路徑一定要以 user_id 開頭（例：{user_id}/meals/2026-09-20-xxx.jpg），
--  policy 才有東西可比對。
--
-- bucket 設成 public（可匿名讀取單一檔案），
-- 但「上傳」與「列出檔案清單」只有自己能做——
-- 別人猜不到你檔名的話，就拿不到你的圖。

insert into storage.buckets (id, name, public)
values ('meal-photos', 'meal-photos', true)
on conflict (id) do nothing;

-- 只有自己能上傳到自己的資料夾
drop policy if exists "own photos (upload)" on storage.objects;
create policy "own photos (upload)" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 只有自己能列出自己的檔案（不然別人可以列舉你的資料夾）
drop policy if exists "own photos (list)" on storage.objects;
create policy "own photos (list)" on storage.objects
  for select to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 只有自己能刪自己的照片
drop policy if exists "own photos (delete)" on storage.objects;
create policy "own photos (delete)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================
-- 新使用者註冊時自動建一列 profile
-- ============================================
--
-- 【教學重點】沒有這個 trigger，新註冊的人 profiles 是空的，
--  App 讀不到檔案會壞。資料庫的 trigger 讓「註冊」與
--  「初始化檔案」這兩件事不可能不一致——這是 single source of truth。

create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', '我'));
  return new;
end;
$$ language plpgsql security definer;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
