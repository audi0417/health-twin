# 《智慧健康分身》｜打造專屬 AI 營養／健身／作息顧問

> 這是一門中文線上課的**完整教材包**：一個可以直接跑的 Next.js starter，
> 加上 16 節依序上課的教材（每節標明分享 Prompt／代碼／操作）、八支 AI 功能 prompt、一份 SQL、
> 以及一份 Debug 對照表。
>
> 學員做完這門課，會得到一個**放在自己手機上、資料存在自己 Supabase 專案**的健康顧問 App。

---

> **這個 repo 是老師的展示版本。** 學員不 clone 它：從空資料夾開始，照 `docs/1-1`～`5-4`
> 的順序用自己的話跟 AI 說需求，做出**自己版本**的健康 App，每個人長得不一樣是正常的。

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
| Supabase 帳號 | 免費方案就夠（2-4 節建立） |
| Google AI Studio Key | Gemini，免費額度即可（3-1 節設定） |
| 手機 | 部署到 Vercel 後用手機開（2-3 節） |

> **這個 App 沒有假資料**。畫面上的每個數字都來自你自己的 Supabase，
> 所以 clone 下來第一次打開，會先看到「先接上 Supabase」的設定頁。
> 照 2-4 節（`docs/2-4`）建好資料庫、填好 `.env.local`，畫面就會出現。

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

### 上課順序（16 節）

完整說明（時間、為什麼這樣排、教師注意事項）見 `docs/00-課綱與時間表.md`。

分享方式：🗣 分享 Prompt ／ 📄 分享代碼（原樣複製）／ 🖱 照步驟操作 ／ 🎬 老師示範

| 小節 | 文件 | 分享方式 |
|---|---|---|
| **第一章** | **認識健康分身與 Vibe Coding** | |
| 1-1 | `docs/1-1_認識健康分身.md` | 🎬 |
| 1-2 | `docs/1-2_VibeCoding與工具準備.md` | 🖱 🗣 |
| **第二章** | **做出第一版並上線** | |
| 2-1 | `docs/2-1_做出第一版App.md` | 🗣 |
| 2-2 | `docs/2-2_GitHub存檔上傳.md` | 🖱 🗣 |
| 2-3 | `docs/2-3_Vercel放上網路.md` | 🖱 🗣 |
| 2-4 | `docs/2-4_Supabase資料永久保存.md` | 📄 `001_init.sql` 🖱 🗣 |
| **第三章** | **改版①：打造飲食顧問** | |
| 3-1 | `docs/3-1_AI拍照分析飲食.md` | 📄 prompts/01 🗣 🖱 |
| 3-2 | `docs/3-2_特殊情境.md` | 🗣 |
| **第四章** | **改版②：運動與作息顧問** | |
| 4-1 | `docs/4-1_運動紀錄與目標.md` | 🗣 |
| 4-2 | `docs/4-2_AI訓練菜單.md` | 📄 prompts/02 🗣 |
| 4-3 | `docs/4-3_睡眠與精力追蹤.md` | 📄 prompts/06 🗣 |
| 4-4 | `docs/4-4_每日每週回顧.md` | 📄 prompts/03、04 🗣 |
| **第五章** | **整合為專屬健康分身系統** | |
| 5-1 | `docs/5-1_長期追蹤儀表板.md` | 📄 prompts/08 🗣 |
| 5-2 | `docs/5-2_營養師給建議.md` | 🎬 📄 prompts/07 🗣 |
| 5-3 | `docs/5-3_使用邊界.md` | 🎬 |
| 5-4 | `docs/5-4_課後延伸.md` | 🗣（📄 prompts/05 選用） |

### 八支 AI 功能 prompt（📄 分享給學員複製的說明書，不用 clone 也能讀）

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

### 其他

- `docs/Debug對照表.md` — 卡住時先查這裡
- `docs/課後Challenge.md` — 課後五個延伸改造
- `supabase/migrations/001_init.sql` — 三張表 + RLS + 註冊 trigger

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
│  └─ api/               # 三支 Route Handler，AI 在這裡呼叫
├─ components/app/        # UI 元件（Client 與 Server 分清楚）
├─ lib/
│  ├─ ai.ts              # AI 模型設定（Demo 只接 Google）
│  ├─ schemas/           # zod schemas＝AI 輸出合約＝表單形狀
│  ├─ prompts/           # 八支 system prompt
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
   那把鎖是 RLS。`docs/2-4` 的「安全實驗」可以親手驗證。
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
5. **運動頁**：把時間拉到 15 分鐘，看 cautions 卡片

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
免費方案就夠用，2-4 節的 RLS 安全實驗也是整門課最值得做的一個。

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
