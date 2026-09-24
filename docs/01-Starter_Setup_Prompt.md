# 01｜Starter 設定 Prompt：把專案跑起來

## 目標

把《智慧健康分身》starter clone 到本機、裝好依賴、跑起來，
並且搞懂「這個專案為什麼長這樣」。

學完這份，你應該能：
- 在本機打開 `http://localhost:3000`，看到「先接上 Supabase」的設定頁（第 3 堂接上資料庫後才會出現五頁）
- 說出「Server Component / Client Component / Server Action」三者的差別
- 知道 `.env.local` 裡哪些變數可以 `NEXT_PUBLIC_` 開頭、哪些**絕對不行**

---

## 前置準備

- [Node.js 20+](https://nodejs.org/)（`node -v` 確認）
- [pnpm](https://pnpm.io/)（`npm i -g pnpm`，或用 `corepack enable`）
- [Git](https://git-scm.com/)
- 一個 AI 編輯器（Claude Code / Cursor / Windsurf 皆可）

---

## 專案結構（先看地圖再開車）

```
health-twin/
├─ src/
│  ├─ app/
│  │  ├─ layout.tsx              # 唯一的 <html>/<body>，字體在這裡載
│  │  ├─ globals.css             # 設計系統（色彩/圓角/字體/工具類）
│  │  ├─ (app)/                  # 路由群組：有 TabBar 的頁面
│  │  │  ├─ layout.tsx           # 430px 手機殼 + TabBar
│  │  │  ├─ page.tsx             # 首頁（今日概況）
│  │  │  ├─ records/             # 紀錄（下方有本週回顧卡）
│  │  │  ├─ capture/             # 拍照（AI 預填表單）
│  │  │  ├─ stats/               # 數據（下方有今日回顧卡）
│  │  │  ├─ exercise/            # 運動顧問
│  │  │  └─ profile/             # 我的
│  │  ├─ login/                  # 登入（在 (app) 外，沒有 TabBar；不開放註冊）
│  │  └─ api/                    # Route Handlers（AI 在這裡）
│  │     ├─ analyze-meal/        #   拍照辨識
│  │     ├─ analyze-exercise/    #   運動菜單
│  │     └─ review/              #   每日／每週回顧
│  ├─ components/app/            # App 用的元件
│  ├─ lib/
│  │  ├─ types.ts                # 資料合約（前後端共用）
│  │  ├─ date.ts                 # 日期字串工具
│  │  ├─ mock-data.ts            # 單元測試用的假資料（App 不讀）
│  │  ├─ suggestions.ts          # 規則引擎（無 AI 時的建議）
│  │  ├─ image.ts                # 圖片壓縮
│  │  ├─ ai.ts                   # AI 供應商小帽子（換廠商不用改程式）
│  │  ├─ actions.ts              # Server Actions（讀寫資料）
│  │  ├─ schemas/                # zod schemas＝AI 的輸出合約
│  │  ├─ prompts/                # 8 支 AI system prompts
│  │  └─ supabase/               # Supabase clients
│  └─ proxy.ts                   # Next.js 16：middleware 已改名 proxy
├─ supabase/migrations/*.sql     # 上課時貼到 Supabase SQL Editor
├─ docs/                         # 教材（你現在在讀的東西）
│  └─ prompts/                   # 8 支 prompt 的純文字版（不用 clone 也能讀）
├─ scripts/check-secrets.mjs     # 交作業前掃鑰匙有沒有外流
└─ .env.example                  # 環境變數範本
```

### 三個你必須先記住的資料夾

| 資料夾 | 跑在哪裡 | 可以碰到什麼 |
|---|---|---|
| `src/app/**/page.tsx` | 伺服器（預設） | 資料庫、API Key |
| `src/components/**/*Client.tsx` | 瀏覽器（有 `"use client"`） | 使用者輸入、相機 |
| `src/app/api/**/route.ts` | 伺服器 | API Key、AI 模型 |

> 整門課的安全觀念都建立在這張表上。所有不能外流的東西（DB 連線、AI Key）
> 只會出現在第一格和第三格，瀏覽器只拿得到已經整理好的資料。

---

## 貼給 AI 的 Prompt（程式碼塊，可直接複製）

> 假設你已經 clone 了 starter。把這段貼給 AI，請它幫你跑完設定並檢查環境。

````
我剛 clone 了一個 Next.js 專案，請幫我完成本機設定。

步驟：
1. 確認 node 版本 >= 20，pnpm 已安裝（若無，提示我安裝）
2. 執行 pnpm install
3. 複製 .env.example 成 .env.local（先不填值，之後課堂會逐步填）
4. 執行 pnpm dev，確認 http://localhost:3000 會導到 /setup，而 /setup 回 200
5. 逐一打開 /、/records、/capture、/stats、/profile，確認每一頁都導到 /setup
   （還沒設定 Supabase 時這是正確行為，不是錯誤）
6. 執行 pnpm typecheck 與 pnpm test，兩個都要過

回報給我：
- Node / pnpm / Next 的版本號
- 有沒有任何 warning 或 error
- .env.local 目前缺哪些變數（列清單就好，不要幫我填）

限制：
- 不要幫我填任何 API Key 或資料庫連線
- 不要改 package.json 的版本
- 如果 pnpm install 失敗，把錯誤訊息原樣給我，不要自己換套件管理器
````

---

## 手動操作版（不想用 AI 也能跟著做）

```bash
git clone <starter-repo-url> health-twin
cd health-twin
pnpm install
cp .env.example .env.local
pnpm dev
```

打開瀏覽器到 `http://localhost:3000`，你應該看到「先接上 Supabase」的設定頁。

```bash
# 另開一個終端機
pnpm typecheck   # 應該無輸出（型別全過）
pnpm test        # 應該顯示全綠
```

---

## .env.local 變數對照表（哪個能公開、哪個不行）

| 變數 | 前綴 | 誰看得到 | 填什麼 |
|---|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `NEXT_PUBLIC_` | 瀏覽器也看得到 | Supabase 專案 URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | `NEXT_PUBLIC_` | 瀏覽器也看得到 | anon 公開金鑰 |
| `OPENAI_API_KEY` | 無 | **只有伺服器** | OpenAI API Key |
| `ANTHROPIC_API_KEY` | 無 | **只有伺服器** | Anthropic API Key |
| `GOOGLE_GENERATIVE_AI_API_KEY` | 無 | **只有伺服器** | Google AI Key |
| `AI_MODEL_PROVIDER` | 無 | 只有伺服器 | `openai` / `anthropic` / `google` |

> **關鍵觀念**：`NEXT_PUBLIC_` 前綴等於「這個值會被打包進前端 JS，
> 任何人按 F12 都看得到」。所以**只有 anon key 可以這樣命名**。
> 任何 `SERVICE_ROLE_KEY`、`API_KEY` 都**不能**加這個前綴。
>
> anon key 被看到不危險嗎？第 3 堂課的 Row Level Security 會回答這件事：
> 防線在資料庫，不在鑰匙。

---

## 驗收清單

- [ ] `pnpm dev` 起來後，打開任何頁面都會導到 `/setup`
- [ ] `pnpm typecheck` 無輸出
- [ ] `pnpm test` 全綠
- [ ] `.env.local` 存在，但**還沒填任何值**
- [ ] 設定頁列出要填的兩個變數：`NEXT_PUBLIC_SUPABASE_URL`、`NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] 你能指出 `src/app/(app)/page.tsx` 與 `src/components/app/DailySummary.tsx`
      哪一個是 Server Component、哪一個不是

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| `pnpm install` 卡住 | 公司網路或 pnpm store | `pnpm install --registry=https://registry.npmjs.org` |
| Port 3000 被佔 | 別的程式還在跑 | `lsof -ti:3000 \| xargs kill` |
| `next: not found` | 依賴沒裝好 | `pnpm install` 再跑一次 |
| 畫面全白 | 環境變數格式錯 | 開 DevTools Console 看錯誤 |
| 字型下載失敗 | 公司網路擋 fonts.googleapis.com | next/font 會自動 fallback，不影響功能 |
| Mac 上 `cp` 不認 `.env.example` | 可能在錯的資料夾 | 確認 `pwd` 在專案根目錄 |

---

## 下一步

環境 OK 了，接著把畫面的「長相」學起來：
[02 介面重現 Prompt](./02-介面重現_Prompt.md)

之後會依序接上：
[03 Supabase](./03-Supabase_Prompt.md) →
[04 AI 飲食分析](./04-AI飲食分析_Prompt.md)
