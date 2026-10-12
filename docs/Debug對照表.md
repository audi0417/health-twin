# Debug 對照表：卡住時先看這裡

> 使用方式：**先找到你的症狀，照著「優先檢查」的順序做**，
> 大部分問題在前兩步就能解決。找不到症狀再往下看「通用除錯路線」。
>
> 表裡的檔名與函式名（`actions.ts`、`uploadMealPhoto`、`meal-photos`…）是**老師示範版**的。
> 你的 App 是 AI 幫你寫的，名字可能不一樣：把症狀和「優先檢查」那段貼給 AI，
> 請它「對照我的程式，告訴我該檢查哪個檔案」就好。

---

## 症狀索引

| # | 症狀 | 最可能的原因 | 詳情 |
|---|---|---|---|
| 1 | 登入不了 / 一直轉圈 | 帳號沒建好或環境變數 | [→](#1-登入不了--一直轉圈) |
| 2 | 資料讀不到（空白頁） | RLS policy | [→](#2-資料讀不到空白頁) |
| 3 | 照片上傳失敗 / 不顯示 | Storage bucket policy | [→](#3-照片上傳失敗--不顯示) |
| 4 | AI 沒回覆 / 500 | Google API Key | [→](#4-ai-沒回覆--500) |
| 5 | 本機可以、線上不行 | Vercel 環境變數 | [→](#5-本機可以線上不行) |
| 6 | 部署失敗 | Build / type error | [→](#6-部署失敗) |
| 7 | 畫面全白 | 前端 JS error | [→](#7-畫面全白) |
| 8 | 圖片不顯示（已上傳） | Storage RLS / URL | [→](#8-圖片不顯示已上傳) |
| 9 | 重新整理資料就不見 | 寫入失敗或沒 revalidate | [→](#9-重新整理資料就不見) |
| 10 | 中文變方塊 / 字體怪 | 字體 fallback | [→](#10-中文變方塊--字體怪) |

---

## 1. 登入不了 / 一直轉圈

這個 App 用帳號密碼登入（`signInWithPassword`），不經過重新導向。
所以先查帳號與環境變數，redirect 白名單放最後。

**優先檢查**：帳號有沒有建好、有沒有 Confirm

- Supabase Dashboard → Authentication → Users，看帳號在不在、
  有沒有 `Confirmed at`（沒 confirm 就登不進去；
  後台手動建的記得勾 Auto Confirm User）
- 登入頁的錯誤訊息：`Invalid login credentials` 是帳密錯，
  `Email not confirmed` 是沒 Confirm

**再檢查環境變數**：
```bash
# 兩個變數名都要完整出現，而且 = 後面有值
grep -E "^NEXT_PUBLIC_SUPABASE_(URL|ANON_KEY)=" .env.local | cut -d= -f1
```
線上環境則到 Vercel → Settings → Environment Variables 看這兩個有沒有設。

**還是不行**：
- DevTools → Application → Cookies，看有沒有 `sb-*-auth-token`
- DevTools → Network，找到 auth 的請求，看 response 的錯誤訊息
- 重設密碼信或確認信的連結開錯網址：Supabase Dashboard →
  Authentication → URL Configuration，Site URL 改成你現在用的網址
  （本機 `http://localhost:3000`，部署後 `https://你的專案.vercel.app`）

---

## 2. 資料讀不到（空白頁）

**優先檢查**：RLS policy

**最快的測試**：Supabase SQL Editor 跑

```sql
-- SQL Editor 預設的 postgres 角色會繞過 RLS，
-- 先把角色選單切到 authenticated，並選你自己的帳號，再跑：
select * from public.meals;

-- 預期：只看得到你自己的資料
-- 若回 0 列但你確定有存：見下面 A
-- 若回全部人的資料：RLS 沒開，這是安全漏洞，見 B
```

**A. 回 0 列但你有存資料**：
```sql
-- 檢查 RLS 有沒有開
select relname, relrowsecurity
from pg_class
where relname in ('profiles','meals','daily_logs');

-- 預期 relrowsecurity = true。若 false：
alter table public.meals enable row level security;
```

**B. 回出別人的資料**：
你的 policy 寫錯了。對照 `supabase/migrations/001_init.sql` 的
policy，特別注意 `using (auth.uid() = user_id)` 有沒有寫。

**確認前端有登入**：
DevTools → Application → Cookies，有 `sb-*-auth-token` 代表 session 在。
沒有的話，是登入問題，回到 #1。

---

## 3. 照片上傳失敗 / 不顯示

**優先檢查**：Storage bucket 是否存在、policy 是否允許

1. Supabase Dashboard → Storage
2. 確認有 `meal-photos` bucket（**它由 `001_init.sql` 建立**；
   沒有的話代表那段 SQL 沒跑完，回 [03](./03-Supabase_Prompt.md) 重貼一次）
3. bucket 的 Policies（要三條都在）：
   - `own photos (upload)` INSERT：`bucket_id = 'meal-photos' and (storage.foldername(name))[1] = auth.uid()::text`
   - `own photos (list)` SELECT：同上
   - `own photos (delete)` DELETE：同上
4. 檢查上傳的路徑是不是 `{user_id}/meals/2026-09-20-xxx.jpg`
   （**user_id 在最前面**，policy 才比對得到）

**檢查指令**：
```bash
# 直接開資料庫裡存的那個 photo 值，看回 200 還是 400
# select photo from meals order by created_at desc limit 1;
# https://你的專案.supabase.co/storage/v1/object/public/meal-photos/{user_id}/meals/xxx.jpg
```

**上傳失敗的症狀**：照片沒了，但**餐點紀錄還在**。
這是刻意的：`uploadMealPhoto` 失敗時回 null，不讓照片害整筆紀錄存不進去。
所以照片不見時先查：紀錄在不在？在的話就是 Storage 的問題，不是寫入的問題。

**常見坑**：
- bucket 名字打錯（`meals` ≠ `meal-photos`）
- 路徑第一層不是 user_id → policy 擋住，上傳回 403
- 圖片太大 → 確認有跑 `downscaleToDataUrl`（最長邊 900px）
- 檔名有中文或空格 → 這裡產的檔名是 `{date}-{timestamp}.jpg`，不會有中文

---

## 4. AI 沒回覆 / 500

**優先檢查**：Google API Key

```bash
# 只印變數名、不印值。= 後面是空的不算有設
grep -E "^GOOGLE_GENERATIVE_AI_API_KEY=.+" .env.local | cut -d= -f1
```
注意 `.env.local` 只有 Next.js 會讀，終端機的 shell 讀不到，
所以別用 `echo $GOOGLE_GENERATIVE_AI_API_KEY` 檢查，那永遠是空的。

**常見狀況**：

| 訊息 | 原因 | 解法 |
|---|---|---|
| `401 Unauthorized` | Key 錯或沒額度 | 後台看 usage 與 key 字首 |
| `403` 地區不支援 | Google 地區限制 | 換網路環境，或請 AI 幫你改用其他家 |
| `429 Too Many Requests` | 超過速率限制 | 等一下；或快取常見結果 |
| `RESOURCE_EXHAUSTED` | 免費額度用完 | 等額度重置，或到 AI Studio 開啟付費 |
| `503 尚未設定 AI 金鑰` | 我們程式裡的善意錯誤 | 設 Key，或繼續用規則版建議 |

**看後端錯誤**：
```bash
pnpm dev
# 觸發一次 AI 請求，看終端機輸出（錯誤訊息在這裡，不在瀏覽器）
```

> **注意**：錯誤訊息**不准**包含 API Key。如果你的程式把整個 error
> 吐到前端，立刻去 `route.ts` 改成只回 `{ error: "..." }`。

---

## 5. 本機可以、線上不行

**優先檢查**：Vercel 環境變數

`.env.local` **不會**自動上傳。Vercel → Settings →
Environment Variables，要再設一次。

**檢查方式**：
- Supabase：確認 Vercel → 專案 → **Integrations** 有接上 Supabase 整合，
  整合會自動帶入 `NEXT_PUBLIC_SUPABASE_URL` 等變數，**不用自己設**
- Google：Vercel Dashboard → Settings → Environment Variables 要手動加
  `GOOGLE_GENERATIVE_AI_API_KEY`，名字要跟 `.env.example` 一字不差
- 改完環境變數要到 Deployments 按 Redeploy，舊的部署不會自動拿到新值
- 部署後到 Runtime Logs 看有沒有 `undefined` 相關錯誤

**其他差異**：

| 本機 | 線上 | 影響 |
|---|---|---|
| `http://localhost:3000` | `https://...vercel.app` | Supabase redirect 白名單 |
| 有 `.env.local` | 只有 Vercel 上的 | Key 沒設 |
| Node 版本隨你 | Vercel 固定 | 少數語法可能不同 |
| 沒有 CDN | 有 | 快取行為不同 |

---

## 6. 部署失敗

**優先檢查**：Build error（不是 runtime error）

```bash
# 在本機模擬 Vercel 的 build
pnpm build

# 常見錯誤：
# - Type error: ... → 先 pnpm typecheck 修完
# - Module not found → import 路徑錯，或用了沒裝的套件
# - 'X' is not defined → 用了瀏覽器-only 的 API 在 server 端
```

**檢查指令**：
```bash
pnpm typecheck   # 必過
pnpm test        # 必過
pnpm build       # 必過
```

> 本機 build 過了，Vercel 才有可能是「環境差異」（見 #5）。

**push 了，Vercel 卻完全沒有新部署**（連失敗紀錄都沒有）：
問題不在程式，而是 Vercel 沒收到通知。依序檢查：
1. Vercel 上有沒有 Import 過這個 repo
2. GitHub → Settings → Applications → Vercel → Configure，
   Repository access 有沒有包含這個 repo（私有 repo 最常卡這裡）
3. Vercel 專案 Settings → Git 的 Production Branch 是不是你 push 的分支

詳見 [08 部署](./08-部署_Prompt.md)。

---

## 7. 畫面全白

**優先檢查**：DevTools Console 的 JS error

**常見原因**：

| 錯誤 | 原因 | 解法 |
|---|---|---|
| `Cannot read property of undefined` | 讀到 null 資料 | 加 `?.` 與 `?? 預設值` |
| `localStorage is not defined` | server 端用到瀏覽器 API | 加 `typeof window !== "undefined"` |
| `usePathname` 在 server 元件用 | 元件缺 `"use client"` | 加上 `"use client"` |
| `Hydration mismatch` | server 與 client 畫的不一樣 | 通常是日期或 `Date.now()`，改用固定值 |

**檢查指令**：
```bash
# 看是 server 還是 client 的錯
pnpm dev
# 終端機有錯 = server 端
# 瀏覽器 Console 有錯 = client 端
```

---

## 8. 圖片不顯示（已上傳）

**優先檢查**：Storage 的 RLS 與 URL

1. 直接開那個 URL，看回什麼
2. 若回 `400` 或 `Not Found`：路徑錯
3. 若回 `403`：bucket 不是 public，或路徑第一層不是你的 user_id
4. 若回圖片但 `<img>` 不顯示：`next.config.ts` 的 `images.remotePatterns` 沒加

**檢查指令**：
```bash
# 確認 next.config.ts 有允許 supabase 網域
grep -A4 remotePatterns next.config.ts
```

---

## 9. 重新整理資料就不見

**優先檢查**：寫入有沒有真的成功

- 看 `pnpm dev` 的終端機（或 Vercel Runtime Logs）：寫入失敗會丟出
  「餐點存檔失敗：...」這類錯誤，後面接的是 Supabase 回的原因（通常是 RLS 或欄位名稱）
- Supabase → Table Editor 看那張表：有資料但畫面沒更新，是 `revalidatePath` 沒呼叫

**檢查方式**：
```bash
# 確認 actions.ts 每個寫入都有 revalidatePath
grep -n "revalidatePath" src/lib/actions.ts
```

---

## 10. 中文變方塊 / 字體怪

**優先檢查**：`globals.css` 的 font 序列與 `layout.tsx`

```bash
# 確認 layout.tsx 有載四個字體
grep "Noto_" src/app/layout.tsx

# 確認 globals.css 的 --font-sans 有放中文 fallback
grep -A2 "font-sans" src/app/globals.css
```

**常見狀況**：

| 狀況 | 原因 |
|---|---|
| 中文是系統字，英文是 Manrope | 正常（Noto 還在下載），等一下會換 |
| 中文一直是方塊 | `--font-sans` 序列裡沒放 Noto Sans TC |
| 數字不是襯線體 | 用到 `font-sans` 而不是 `font-display` |
| 公司網路下載不到字體 | fonts.googleapis.com 被擋；next/font 會 fallback |

---

## 通用除錯路線（不知道症狀時用）

```
1. 瀏覽器 DevTools → Console：有錯誤嗎？
   ├─ 有 → 先讀完錯誤訊息（不要跳過）
   └─ 沒有 → 下一層
2. 瀏覽器 DevTools → Network：哪個請求失敗？
   ├─ 4xx/5xx → 點開看 response，對照上表
   └─ 全部 200 → 下一層
3. 終端機（pnpm dev 的輸出）：server 端有錯嗎？
   ├─ 有 → 通常是環境變數或資料庫
   └─ 沒有 → 下一層
4. Supabase Dashboard：
   ├─ Authentication → Users：有沒有你的帳號？
   ├─ Table Editor → meals：有沒有資料？
   └─ Storage：檔案在不在？
5. Vercel（若已部署）：
   ├─ Settings → Environment Variables：齊全嗎？
   ├─ Deployments → Build Logs：有紅字嗎？
   └─ Runtime Logs：線上跑的時候錯在哪？
```

---

## 把問題問給 AI 的正確方式

卡住時，把**這三樣**一起貼給 AI，不要只說「不能用」：

1. **你做什麼操作**（例：在拍照頁按 AI 幫我填）
2. **你期待什麼**（例：3 秒後表單自動填好）
3. **實際發生什麼**（例：轉圈 10 秒後顯示「尚未設定 AI 金鑰」）
4. **外加**：Console 或終端機的**錯誤原文**

```
貼給 AI 的範例：

我在拍照頁按「AI 幫我填」，
期待 3 秒內表單自動填好，
實際上轉圈 10 秒後顯示「尚未設定 AI 金鑰」。

我檢查過：
- .env.local 有 GOOGLE_GENERATIVE_AI_API_KEY（確認存在，不印值）
- pnpm dev 的終端機沒有錯誤
- DevTools Network 看到 /api/analyze-meal 回 503

請幫我找出為什麼後端讀不到環境變數。
不要幫我改程式碼，先告訴我可能的原因與檢查步驟。
```

> **為什麼要「先告訴我原因，不要改程式碼」**：
> 直接讓 AI 改，它通常會改到你不知道的地方。先聽診斷，
> 你判斷合理，再讓它動手。

---

## 一句話原則

> **先看錯誤訊息，再懷疑你的假設。**
> 九成的 Debug 時間，都花在「我以為是 A 的問題，其實是 B」。
