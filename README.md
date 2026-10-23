# 《智慧健康分身》｜打造專屬 AI 營養／健身／作息顧問

> 這是一門中文線上課的**完整教材包**：一個可以直接跑的 Next.js starter，
> 加上依 5 章 16 節排好的 Vibe Coding Prompts、九支 AI 功能 prompt、五份 SQL、
> 以及一份 Debug 對照表。
>
> 學員做完這門課，會得到一個**放在自己手機上、資料存在自己 Supabase 專案**的健康顧問 App。

---

> **這個 repo 是老師的展示版本。** 學員不 clone 它：從空資料夾開始，照 `docs/1-2`～`4-4`
> 用自己的話跟 AI 說需求，做出**自己版本**的健康 App，每個人長得不一樣是正常的。

## 30 秒看完這是什麼

```
拍照 → AI 辨識這一餐 → 預填表單 → 你確認數字 → 存進你的資料庫
                                        ↓
                          規則引擎 / AI 給你個人化建議
```

**三個領域**（飲食／運動／作息）共用一份個人檔案、一個資料庫、
一組 prompt，最後由「健康分身」整合成下週的**單一行動計畫**。

---

## 開始之前：你需要準備什麼

| 需求 | 說明 |
|---|---|
| Node.js 20+ | 建議用 22（專案的 `.nvmrc`） |
| pnpm | `npm i -g pnpm` |
| Supabase | 免費方案就夠（2-4 從 Vercel 的 Integrations 建立） |
| Google AI Studio Key | Gemini，免費額度即可（3-1 設定） |
| 手機 | 部署到 Vercel 後用手機開（2-3） |

> **這個 App 沒有假資料**。畫面上的每個數字都來自你自己的 Supabase，
> 所以 clone 下來第一次打開，會先看到「先接上 Supabase」的設定頁。
> 照 2-4（`docs/2-4_Supabase存資料.md`）建好資料庫、填好 `.env.local`，畫面就會出現。

---

## 快速開始

```bash
git clone <repo-url> health-twin
cd health-twin
pnpm install
pnpm dev
```

打開 http://localhost:3000，你會看到首頁。打開瀏覽器的手機模擬器
（430px 寬），畫面就是上課的樣子。

### 常用指令

| 指令 | 做什麼 |
|---|---|
| `pnpm dev` | 開發伺服器 |
| `pnpm build` | 正式建置（上線前跑一次） |
| `pnpm typecheck` | 型別檢查（改完 prompt 與 schema 後跑） |
| `pnpm test` | 單元測試（規則引擎） |
| `pnpm check-secrets` | **commit 前掃鑰匙有沒有外流** |
| `pnpm format` | Prettier 排版 |

---

## 設定到哪裡，App 就做到哪裡

```
有 Supabase + 有 AI Key
    → 完整功能：AI 辨識、AI 建議、資料永久儲存

有 Supabase，沒有 AI Key
    → 規則引擎給建議（可解釋、零成本、無幻覺）
    → 拍照頁可以手動填，資料照樣存進資料庫

沒有 Supabase（剛 clone）
    → 所有頁面導到 /setup，說明要填哪兩個環境變數
    → 沒有假資料：看到的數字一定是你自己的紀錄
```

AI Key 沒設不會讓 App 壞掉，只是退回規則版建議。
Supabase 則是必要的：沒登入會被導到 `/login`，沒設定會被導到 `/setup`。

---

## 教材地圖

### 上課順序（5 章 16 節）

課綱與時間表：`docs/00-課綱與時間表.md`。1-1 沒有操作文件（邊界表在課綱裡）；**第五章（5-1～5-4）由營養師設計教材，另行提供。**

| 節 | 文件 | 主題 | 你會學到 |
|---|---|---|---|
| 1-2 | `docs/1-2_工具準備與註冊.md` | 工具準備 | Vibe Coding、裝工具、註冊四個帳號 |
| 2-1 | `docs/2-1_做出第一版App.md` | 第一版 | 說出需求、形容畫面，做出五個分頁 |
| 2-2 | `docs/2-2_GitHub存檔上傳.md` | GitHub | 私人倉庫、commit／push、退回上一版、`.gitignore` |
| 2-3 | `docs/2-3_Vercel上線.md` | Vercel | 部署、手機主畫面、push 自動更新 |
| 2-4 | `docs/2-4_Supabase存資料.md` | Supabase | 從 Vercel 建資料庫、同步到本機、**RLS**、登入 |
| 3-1 | `docs/3-1_AI飲食顧問.md` | 飲食顧問 | 改版循環、金鑰安全、拍照預填、依目標給建議 |
| 3-2 | `docs/3-2_特殊情境.md` | 特殊情境 | 外食／聚餐／生理期／運動前後 |
| 4-1 | `docs/4-1_運動紀錄與目標.md` | 運動紀錄 | 運動種類與時間、訓練目標、截圖給 AI 讀 |
| 4-2 | `docs/4-2_AI訓練菜單.md` | 訓練菜單 | 客製化選單、個人化、**安全注意事項** |
| 4-3 | `docs/4-3_睡眠與精力.md` | 睡眠與精力 | 睡眠時數、品質、精力、截圖給 AI 讀 |
| 4-4 | `docs/4-4_每日每週回顧.md` | 回顧 | 三領域一起看、資料紀律、不腦補 |

### 九支 AI 功能 prompt（純文字版，不用 clone 也能讀）

| # | 文件 | prompt 原始碼 | 教學重點 |
|---|---|---|---|
| 01 | `docs/prompts/01-餐點拍照辨識.md` | `src/lib/prompts/analyze-meal.ts` | 多模態、信心度、情境處方 |
| 02 | `docs/prompts/02-運動菜單生成.md` | `src/lib/prompts/exercise.ts` | **型別強迫安全措辭** |
| 03 | `docs/prompts/03-每日回顧.md` | `src/lib/prompts/review-daily.ts` | 一個槓桿、引用數字、不檢討 |
| 04 | `docs/prompts/04-每週回顧.md` | `src/lib/prompts/review-weekly.ts` | **「資料不足」是合法輸出** |
| 05 | `docs/prompts/05-補水提醒.md` | `src/lib/prompts/hydration.ts` | 任務越小，prompt 越短 |
| 06 | `docs/prompts/06-睡眠與作息.md` | `src/lib/prompts/sleep.ts` | **schema 本身就是安全措施** |
| 07 | `docs/prompts/07-飲食問答.md` | `src/lib/prompts/nutrition-qna.ts` | 給具體選項，不說教 |
| 08 | `docs/prompts/08-健康分身總覽.md` | `src/lib/prompts/twin-overview.ts` | 三領域整合成**一個行動** |
| 09 | `docs/prompts/09-截圖讀取.md` | `src/lib/prompts/screenshot.ts` | **抄寫不是判斷**：看不到就留空 |

### 其他

- `docs/名詞小抄.md` — 看不懂的詞先查這裡（終端機、commit、RLS、環境變數…）
- `docs/Debug對照表.md` — 卡住時先查這裡（含跟不上進度、AI 額度用完）
- `docs/課後Challenge.md` — 課後七個延伸改造
- `supabase/migrations/001_init.sql` — 三張表 + RLS + 註冊 trigger（2-4）
- `supabase/migrations/002_exercise_sleep.sql` — 目標調整、運動紀錄表、睡眠與精力欄位、訓練目標（3-1、4-1、4-3）
- `supabase/migrations/003_keepalive.sql` — 給 Vercel Cron 每天喚醒用的函式，避免免費專案被暫停（2-4）
- `supabase/migrations/004_weekly_reviews.sql` — 每週回顧存起來，一週只叫 AI 一次（4-4）
- `supabase/migrations/005_daily_reviews.sql` — 今日回顧存起來，資料沒變就不重新叫 AI（4-4）
- **示範版依序跑 001 → 002 → 003 → 004 → 005**

---

## 專案結構

```
src/
├─ app/
│  ├─ (app)/              # 有 TabBar 的頁面（430px 手機殼）
│  │  ├─ page.tsx         # 首頁：今日概況 + 規則引擎建議
│  │  ├─ capture/         # 拍照 → AI 預填 → 確認 → 儲存
│  │  ├─ records/         # 紀錄 + 本週回顧卡
│  │  ├─ stats/          # 純 CSS 圖表 + 今日回顧卡
│  │  ├─ exercise/       # 運動顧問（cautions 置頂）
│  │  └─ profile/        # 個人檔案（AI 的 Context 原料）
│  ├─ login/             # 登入（在 (app) 之外，無 TabBar；帳號在 Supabase 後台建）
│  ├─ manifest.ts        # 加到手機主畫面：名字、圖示、全螢幕（圖示在 public/ 與 apple-icon.png）
│  └─ api/               # Route Handler：四支 AI（餐點、截圖、運動菜單、回顧）＋ cron/keepalive
├─ components/app/        # UI 元件（Client 與 Server 分清楚）
├─ lib/
│  ├─ ai.ts              # AI 模型設定（Demo 只接 Google）
│  ├─ schemas/           # zod schemas＝AI 輸出合約＝表單形狀
│  ├─ prompts/           # 九支 system prompt（截圖讀取分運動、睡眠兩段）
│  ├─ supabase/          # SSR clients（server / browser / proxy）
│  ├─ actions.ts         # Server Actions（寫資料 + revalidate）
│  ├─ suggestions.ts     # 規則引擎（無 AI 時的 fallback）
│  └─ types.ts           # 前後端共用的資料合約
└─ proxy.ts              # Next.js 16 的 middleware（session 刷新）
```

---

## 技術棧與「為什麼選它」

| 技術 | 選它的理由 |
|---|---|
| **Next.js 16 App Router** | Server Components 預設，金鑰不下瀏覽器 |
| **TypeScript** | prompt 與 UI 共用同一份型別 |
| **Tailwind v4** | 設計 token 寫在 CSS 裡，`@theme inline` |
| **Supabase SSR** | cookie-based session，RLS 是安全界線 |
| **Vercel AI SDK 7** | `generateObject()` + zod，換廠商只改 `ai.ts` |
| **zod 4** | schema 同時是 AI 合約、表單、驗證 |
| **vitest** | 只測規則引擎這種有明確對錯的東西 |

**刻意不用的東西**：recharts / chart.js（圖用細 CSS 畫）、
zustand（Server Components + Actions 就夠）。

---

## 關於「安全」這門課怎麼教的

這是整門課花最多力氣的部分，分三層：

1. **金鑰永遠不在瀏覽器**：所有 AI 呼叫都在 `src/app/api/`，
   供應商 Key 只在 server 讀。前端永遠只 `fetch("/api/...")`。
2. **anon key 公開沒關係，因為門後還有鎖**：
   那把鎖是 RLS。`docs/2-4` 的「做完檢查」有用第二個帳號親手驗證的實驗。
3. **commit 前自己掃一次**：`pnpm check-secrets` 會抓：
   程式碼裡的真鑰匙、錯誤的 `NEXT_PUBLIC_` 前綴、
   被 git 追蹤的 `.env.local`。

---

## 跑起來之後，照這個順序玩

1. **首頁**：看今日概況與規則引擎建議（這時是「規則版」標籤）
2. **拍照頁**：拍一張餐點，按「AI 幫我填」。
   沒設 Key 會顯示橘色提示，表單仍可手動填寫
3. **數據頁**：圖表全是純 CSS，今日回顧卡背景載入
4. **個人檔案**：改一個習慣（例如勾「常吃外食」），
   回首頁看建議有沒有變。個人化就是從這些欄位來的
5. **拍照頁 → 運動**：記一筆「重訓 45 分鐘」，或上傳運動 App 截圖讓 AI 讀（4-1）
6. **拍照頁 → 睡眠**：填幾點睡、幾點起，時數自動算；再點睡眠品質與精力（4-3）
7. **我的 → 你的運動**：設訓練目標、運動經驗，寫「膝蓋不好」
8. **運動頁**：把時間拉到 15 分鐘，看 cautions 卡片；菜單會照第 7 步的設定避開膝蓋

---

## 常見問題

**Q：為什麼 `middleware.ts` 不見了？**
A：Next.js 16 把它改名 `proxy.ts`，且不再支援 edge runtime。
見 `src/proxy.ts`。這是「框架會演進」的活教材。

**Q：為什麼 `cookies()` 要 `await`？**
A：Next.js 16 移除了所有同步的 request API。
`params`、`searchParams`、`headers()` 也一樣。

**Q：可以改用 OpenAI 或 Anthropic 嗎？**
A：Demo 版只接 Google。想換的話，請 AI 幫你改 `src/lib/ai.ts`
（例如：「把 AI 從 Google 換成 OpenAI」），其他檔案不用動。

**Q：一定要接 Supabase 嗎？**
A：要。資料全部存在 Supabase，沒接的話所有頁面都會導到設定頁。
免費方案就夠用，2-4 的 RLS 實驗也是整門課最值得做的一個。
免費專案一週沒有活動會自動暫停；示範版用 Vercel Cron 每天喚醒一次（`vercel.json` 的 `crons`，要先跑 `003_keepalive.sql`）。

**Q：圖表為什麼不用套件？**
A：長條圖本質就是「一排 div」。自己畫一次，
之後看任何圖表都會知道它是怎麼來的。

---

## 授權與內容

- 程式碼：MIT，隨意使用
- 教材文件（`docs/`）：課程內容，請勿轉售

---

## 卡住了

→ `docs/Debug對照表.md`
