# 03｜Supabase 串接 Prompt：讓資料真的存下來

## 目標

建一個**屬於你自己的** Supabase 專案，讓 App 從「先接上 Supabase」的設定頁，
變成真的能登入、能記錄、重新整理也不會消失的健康 App。

學完這份，你應該能：
- 建立自己的 Supabase 專案並貼上 SQL schema
- **在後台手動建立你的登入帳號**（App 不開放註冊）
- 說出 anon key / service_role key 的差別與「為什麼 anon 可以公開」
- 解釋 Row Level Security（RLS）在做什麼，並且會自己加一條 policy
- 知道為什麼 API Key 永遠不能放在 `NEXT_PUBLIC_` 開頭的變數裡
- 說出密碼在這個架構裡是**怎麼被雜湊、存在哪裡**

---

## 前置準備

- 完成 [02 介面重現](./02-介面重現_Prompt.md)：五個頁面都看得到（目前是假資料）
- 註冊 [Supabase](https://supabase.com/) 帳號（GitHub 登入即可，免費方案夠用）
- 打開 Supabase Dashboard，準備建專案

---

## 觀念先修：三把鑰匙與一道防線

| 名字 | 在哪裡 | 可以做什麼 |
|---|---|---|
| **anon key** | 前端 JS 也看得到 | 只能通過 RLS policy 的檢查；等於「匿名訪客識別證」 |
| **service_role key** | 只有伺服器 | 繞過所有 RLS；等於「管理員鑰匙」 |
| **JWT（使用者登入後）** | cookie | 通過 RLS 的 `auth.uid() = user_id` 檢查 |

> **本課程的鐵律：service_role key 絕對不出現在前端。**
> 它一旦進了 `NEXT_PUBLIC_` 變數，等於把整個資料庫交給所有人。

「防線」就是 RLS。沒有 RLS 的話，anon key 雖然是「匿名訪客」，
還是可以 `select * from profiles` 把所有人的資料撈走。
有了 RLS + policy，同樣的查詢只會回傳**你自己那一列**。

---

## Step 0：讓 AI 把資料層寫好（03-A Prompt）

先讓 AI 把「連資料庫、登入、存資料」的程式碼寫好。寫完之後，因為你還沒填
`.env.local`，打開任何頁面都會被導到「先接上 Supabase」的設定頁——這是對的，
接著 Step 1～4 就是去拿那兩個值。

````
五個頁面目前用假資料。請依 SPEC.md 把 App 接上 Supabase。

## 要做的事（依序）

1. 照抄 SPEC.md §4 成 supabase/migrations/001_init.sql
2. 照 §5.1 建 src/lib/supabase/ 的 env.ts、server.ts、browser.ts、middleware.ts
3. 照 §5.2 建 src/proxy.ts（Next.js 16 的 middleware 已改名 proxy）
4. 照 §5.3 做 /setup、照 §5.4 做 /login 與 LoginClient（沒有註冊功能）
5. 把 src/lib/actions.ts 換成 §7 的正式版：
   loadState 改讀 Supabase，addMeal／removeMeal／upsertLog／addLogEntry／updateProfile
   真的寫進資料庫；照片照 §7 上傳到 meal-photos bucket
6. 照 §10 補上 supabase-env.test.ts
7. 跑 pnpm typecheck、pnpm test

## 安全規則（這一堂的重點）

- 只用 anon（publishable）key，程式碼裡不准出現 service_role 或 secret key
- 每一個寫入與刪除都要帶登入者的 user_id，不能相信前端傳來的 id
- 錯誤訊息不能包含任何金鑰

回報：改了哪些檔案、typecheck／test 結果、
以及「還沒填 .env.local 時打開 http://localhost:3000 會看到什麼」
````

驗收這一步：`pnpm dev` 打開任何頁面，都被導到 `/setup`，
畫面寫著「先接上 Supabase」，列出兩個要填的變數。

---

## Step 1：建立 Supabase 專案

1. 到 [supabase.com](https://supabase.com/) → New Project
2. 名字打 `health-twin`（或任何你喜歡的）
   - 同一頁的 **GitHub (optional)** 選你的 `health-twin` repo（下一步會用到）
3. Database Password：**產生一組強密碼並存到密碼管理器**（之後課程不會再用到）
4. Region 選最近的（台灣通常選 `Northeast Asia (Tokyo)` 或 `Southeast Asia (Singapore)`）
5. 等 1-2 分鐘建好

> 組織（Organization）的方案要是 **Free**。免費方案一個組織最多 2 個進行中的專案，
> 已經用完的話，另開一個新組織給這門課。

---

## Step 1.5：讓 GitHub 自動建資料表（推薦）

repo 裡的 `supabase/migrations/001_init.sql` 就是下一步要貼的 SQL。
接上 GitHub 整合之後，每次 push 到 `main`，Supabase 會自己把還沒跑過的 migration 套用上去，不用手動貼。

1. Project Settings → **Integrations** → GitHub
2. 確認 repo 是你的 `health-twin`，Working directory 填 `.`（`supabase/` 資料夾在 repo 根目錄）
3. 打開 **Deploy to production**，Production branch name 填 `main`，按 **Save changes**
4. push 一次到 `main`（任何 commit 都可以）
5. 到 Database → **Migrations** 看到 `001 init`，Database → **Tables** 看到三張表，就成功了

> 同一頁的「Branching / Automatic branching」要 Pro 方案才能開，Free 方案不會產生預覽分支的費用。
>
> 之後要改資料表結構，請新增一支 migration 檔案（例如 `002_add_mood.sql`）再 push，
> 不要只在 SQL Editor 裡改：只在介面改的話，repo 和資料庫會不同步，下一個人 clone 下來拿到的是舊結構。
> SQL Editor 適合做實驗和查資料，例如 Step 4 的 RLS 測試。

走了這條路，Step 2 的「貼 SQL」可以跳過，但下面關於照片與 Storage 的解說還是要讀。

---

## Step 2：貼 SQL（手動路線；走了 Step 1.5 可跳過）

打開 Dashboard 左邊的 **SQL Editor** → New query，把下面整段貼進去執行。

這份 SQL 就是 `supabase/migrations/001_init.sql` 的內容（拿掉了教學註解）。

```sql
-- ============================================
-- 智慧健康分身：資料表 + Row Level Security
-- ============================================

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

alter table public.profiles   enable row level security;
alter table public.meals      enable row level security;
alter table public.daily_logs enable row level security;

-- profiles：只能存取自己
create policy "own profile (select)" on public.profiles
  for select using (auth.uid() = id);
create policy "own profile (upsert)" on public.profiles
  for insert with check (auth.uid() = id);
create policy "own profile (update)" on public.profiles
  for update using (auth.uid() = id);

-- meals：只能存取自己
create policy "own meals (select)" on public.meals
  for select using (auth.uid() = user_id);
create policy "own meals (insert)" on public.meals
  for insert with check (auth.uid() = user_id);
create policy "own meals (update)" on public.meals
  for update using (auth.uid() = user_id);
create policy "own meals (delete)" on public.meals
  for delete using (auth.uid() = user_id);

-- daily_logs：只能存取自己
create policy "own logs (select)" on public.daily_logs
  for select using (auth.uid() = user_id);
create policy "own logs (upsert)" on public.daily_logs
  for insert with check (auth.uid() = user_id);
create policy "own logs (update)" on public.daily_logs
  for update using (auth.uid() = user_id);

-- ============================================
-- 照片 Storage：bucket 與資料夾層級的 RLS
-- ============================================

insert into storage.buckets (id, name, public)
values ('meal-photos', 'meal-photos', true)
on conflict (id) do nothing;

-- 只有自己能上傳到自己的資料夾
create policy "own photos (upload)" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 只有自己能列出自己的檔案（不然別人可以列舉你的資料夾）
create policy "own photos (list)" on storage.objects
  for select to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- 只有自己能刪自己的照片
create policy "own photos (delete)" on storage.objects
  for delete to authenticated
  using (bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text);

-- ============================================
-- 帳號建立時自動建一列 profile（帳號在後台手動建，見 Step 3.5）
-- ============================================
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
```

執行完應該看到 `Success. No rows returned.`。

執行完之後，到 Dashboard 左邊 **Storage** 看一眼：你會有一個 `meal-photos` bucket。
它也是上面那段 SQL 建的（`insert into storage.buckets`），不是手動建的。

### 為什麼照片不直接存進資料庫

一張壓縮過的圖大約 100-300KB。如果存成 `meals.photo` 的 text：

- 查「今天的餐點」時，會把幾百 KB 的圖一起撈出來，查詢變慢
- 資料庫的備份與流量都變大

所以架構是：**圖存在 Storage，資料庫只存指向它的路徑**。
只要是使用者上傳檔案的應用，幾乎都這樣分工。

```ts
// src/lib/actions.ts 裡的流程
const path = await uploadMealPhoto(supabase, user.id, dataUrl);
//  ↑ 把圖傳到 Storage，拿回公開路徑
await supabase.from("meals").insert({ ..., photo: path });
//  ↑ 資料庫只存路徑
```

### Storage 的 RLS 跟資料表不一樣

Storage 的 policy 不是「每一列」，是**每一個檔案路徑**。所以路徑長這樣：

```
{user_id}/meals/2026-09-20-1695234567890.jpg
```

開頭一定要是 `user_id`，policy 才有東西可比對：

- **上傳**：`storage.foldername(name)[1] = auth.uid()` → 只能傳到自己的資料夾
- **列出清單**：同上 → 別人無法列舉你的資料夾
- **刪除**：同上
- **讀取**：bucket 是 public，所以**知道確切檔名**才拿得到圖

> **為什麼 bucket 設成 public？**
> 因為前端 `<img>` 要直接用網址顯示圖片。public 只代表「能猜到檔名就能讀那一張」，
> 別人**列不出你有哪些圖**（list policy 擋住了），而路徑裡有 user id 與時間戳，
> 猜中的機率接近零。
>
> **課堂討論**：如果這些照片是病歷等級的敏感資料，你會怎麼改？
> （答案：bucket 改成 private，讀圖改用 `createSignedUrl()` 產生有期限的連結。）

---

## Step 3：拿環境變數

Dashboard 左下 **Project Settings** → **API**，複製這兩個：

| 欄位 | 貼到 `.env.local` 的哪裡 |
|---|---|
| Project URL | `NEXT_PUBLIC_SUPABASE_URL` |
| anon public | `NEXT_PUBLIC_SUPABASE_ANON_KEY` |

**不要**複製 `service_role`。這門課用不到它，不複製就不可能外流。

> 部署時如果走 [08](./08-部署_Prompt.md) 的 Supabase × Vercel 整合，
> Vercel 那邊的變數會自動設好；但本機開發仍然要自己填 `.env.local`。

---

## Step 3.5：建立你的登入帳號（App 不開放註冊）

這是個人用的 App，**App 裡沒有註冊流程**。少一個對外開放的入口，就少一個被濫用的地方。
帳號直接在 Supabase 後台建一次就好：

1. Dashboard 左邊 **Authentication** → **Users**
2. 右上 **Add user**
3. 填你的 email 與密碼，**勾選「Auto Confirm User」**（不然它會等你收確認信）
4. **Add user**

之後在 App 的登入頁輸入這組帳密即可。

### 密碼是怎麼被存的（這裡要想清楚）

你會發現：**你的 App 程式碼裡完全沒有「存密碼」這一步。**

```
使用者輸入帳密
   ↓ HTTPS
Supabase 的 Auth 服務（不是你的資料庫）
   ↓ bcrypt 雜湊（不可逆、加鹽）
auth.users.password_hash  ← 存的是這個
```

幾個重點：

- **明文密碼從不落地**。前端呼叫 `signInWithPassword()`，密碼走 HTTPS 送到
  Supabase 的 Auth 服務，**雜湊在那一側做完**才寫進 `auth.users`。
  你的 App 從頭到尾沒看過明文，也沒有自己寫入密碼。
- **`auth.users` 不是你建的表**。它在 Supabase 的 `auth` schema 裡，
  你貼的 SQL 只動到 `public` schema。
- **為什麼不自己雜湊？** 因為自己寫容易寫錯（用 MD5、鹽太短、重複用鹽）。
  交給 Auth 服務，雜湊、加鹽、鎖定濫用都在那一側，你沒有機會錯。

> **課堂討論**：如果有人問你「密碼可以解開嗎」，答案是**不能**。
> bcrypt 是單向的。登入時是把你輸入的密碼再雜湊一次，
> 比對兩個 hash 是否相同，不是把存的東西解密。

---

## Step 4：測試 RLS 是否真的有效

SQL Editor 預設用 `postgres` 角色執行，這個角色會**繞過 RLS**，用它測永遠看得到全部資料。
所以先把 SQL Editor 的角色選單從 `postgres` 切到 `anon`（未登入的匿名訪客），再執行：

```sql
-- 這是「未登入的匿名訪客」看到的結果
select * from public.meals;
```

**預期：0 列**（因為沒有登入，`auth.uid()` 是 null，policy 全部擋下）。

如果回得出資料，代表 RLS 沒生效，回到 Step 2 檢查 `enable row level security`。

> 這是整堂課最重要的實驗：鑰匙公開沒關係，因為門後還有鎖，鎖就是 RLS。
> 測完記得把角色切回 `postgres`，不然之後貼 SQL 會因為權限不足失敗。

---

## 03-B 安全檢查 Prompt（程式碼塊，可直接複製）

> 資料存得進去之後，讓 AI 當一次資安審查員，檢查剛剛寫的程式碼：

````
我已經建好 Supabase 專案，.env.local 裡填了 NEXT_PUBLIC_SUPABASE_URL
與 NEXT_PUBLIC_SUPABASE_ANON_KEY。請幫我檢查：

1. src/lib/supabase/server.ts 與 src/lib/supabase/browser.ts 的寫法
   是否符合 @supabase/ssr 的官方推薦（cookie-based session）
2. session 刷新是否在 proxy.ts 裡（Next.js 16 的 middleware 已改名 proxy）
3. src/lib/actions.ts 裡所有寫入資料庫的動作，是否都有確保
   user_id 落在 auth.uid() 上（不能讓使用者改別人的資料）
4. 有沒有任何地方把 service_role key 或 API key 放進 NEXT_PUBLIC_ 變數

回報：
- 任何安全問題，依嚴重程度排序
- 不要幫我改程式碼，先告訴我問題在哪裡、為什麼是問題

限制：
- 不要讀取或輸出 .env.local 的值
- 不要建議我把 service_role key 放到前端
````

---

## 驗收清單

- [ ] SQL Editor 執行成功，三張表出現在 Table Editor
- [ ] Storage 頁面出現 `meal-photos` bucket
- [ ] RLS 三張表都是 `Enabled`
- [ ] 角色切到 `anon` 後，`select * from meals` 回 0 列
- [ ] `.env.local` 填了 URL 與 anon key，**沒有** service_role key
- [ ] 重啟 `pnpm dev` 後打開首頁，會從設定頁變成**導到登入頁**
- [ ] 在後台 **Step 3.5** 建好帳號，App 登入頁能登入
- [ ] 登入後，「我的」按「編輯」改暱稱、按「儲存」，重新整理還在
- [ ] 在紀錄頁新增一餐，重新整理後還在
- [ ] 拍照頁切到「飲水」記 +250，首頁飲水**增加** 250（不是變成 250）
- [ ] 新增一餐有附照片，重新整理後**照片還在**（代表 Storage 路徑存對了）
- [ ] 你能說出「密碼存在哪、為什麼不能解開」

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| 登入出現 Invalid credentials | 帳號沒建好，或沒勾 Auto Confirm | 回 Step 3.5 重檢；Users 列表看 confirmed 欄位 |
| 登入成功但 profile 是空的 | trigger 沒建成功 | 重跑 Step 2 最後一段；到 Table Editor 看 `profiles` |
| 填了 `.env.local` 還是停在設定頁 | `.env.local` 沒重讀 | 重啟 dev server（Ctrl-C 再 `pnpm dev`） |
| `select * from meals` 回出資料 | 角色還是 `postgres`，或 RLS 沒 enable | 角色切到 `anon` 再跑；仍有資料就執行 `alter table public.meals enable row level security;` |
| 一直被登出 | session 沒刷新 | 確認 `proxy.ts` 有呼叫 `updateSession` |
| 前端報 `supabase is not defined` | 環境變數名打錯 | 檢查拼字：`NEXT_PUBLIC_SUPABASE_URL` |
| 登入顯示 Email not confirmed | 建帳號時沒勾 Auto Confirm | 到 Authentication → Users 找到該帳號，手動 Confirm |

---

## 下一步

資料會存了，接著讓它變聰明：
[04 AI 飲食分析 Prompt](./04-AI飲食分析_Prompt.md)
