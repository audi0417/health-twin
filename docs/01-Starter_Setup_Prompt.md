# 01｜從空資料夾開始：建立專案骨架

## 目標

從一個**空資料夾**開始，讓 AI 幫你建好《智慧健康分身》的專案骨架。
這門課不讓你 clone 現成程式碼。你拿到的是一份規格和 9 份 prompt，照順序貼，
最後會長出一個跟老師**一模一樣**的 App。

學完這份，你應該能：
- 在本機打開 `http://localhost:3000`，看到 Next.js 起始頁
- 說出「Server Component／Client Component／Server Action」三者的差別
- 知道 `.env.local` 裡哪些變數可以 `NEXT_PUBLIC_` 開頭、哪些**絕對不行**

---

## 前置準備

- [Node.js 22](https://nodejs.org/)（`node -v` 確認，20 以上也能跑）
- [pnpm](https://pnpm.io/)（`npm i -g pnpm`，或 `corepack enable`）
- [Git](https://git-scm.com/)
- 一個 AI 編輯器（Claude Code／Cursor／Windsurf 皆可）
- 本課的規格檔：[00-完整規格.md](./00-完整規格.md)

---

## 這門課怎麼運作：一份規格，九份 prompt

```
SPEC.md（完整規格：每個畫面、每個欄位、每段 AI prompt）
   │
   ├─ 01 建專案骨架         → 空專案、套件、設定檔
   ├─ 02 介面重現           → 設計系統 + 五個頁面（先用假資料）
   ├─ 03 Supabase           → 資料庫、登入、真資料
   ├─ 04 AI 飲食分析        → 拍照 AI 預填
   ├─ 05 特殊情境           → 情境判斷
   ├─ 06 運動顧問           → AI 訓練菜單
   ├─ 07 睡眠與 Review      → AI 每日／每週回顧
   ├─ 08 部署               → Vercel + 手機
   └─ 09 Vibe 改造          → 做出你自己的版本
```

每一份 prompt 都寫「依 SPEC.md §N 實作」。**prompt 講清楚要做什麼、為什麼；
SPEC.md 管文案、顏色、數字這些細節。** 兩個一起給，AI 產出的東西才會每個人都一樣。

> 為什麼不直接 clone？因為這門課要練的就是「把需求講清楚」。
> 你會發現：規格寫得越具體，AI 越不會自己發揮；
> 規格沒寫到的地方，每個人的 AI 都會長出不一樣的東西。

---

## Step 1：建空專案

```bash
pnpm create next-app@latest health-twin --ts --tailwind --app --src-dir --import-alias "@/*" --no-eslint
cd health-twin
```

## Step 2：把規格放進專案

把 [00-完整規格.md](./00-完整規格.md) 的內容整份複製，存成專案根目錄的 `SPEC.md`。

```
health-twin/
├─ SPEC.md      ← 新增這個
├─ src/
└─ package.json
```

> AI 編輯器讀得到專案裡的檔案。把規格放進來，之後每份 prompt 只要寫
> 「依 SPEC.md §2」，AI 就會自己去讀那一節。

---

## 貼給 AI 的 Prompt（程式碼塊，可直接複製）

````
我用 create-next-app 建了一個空的 Next.js 專案，根目錄有 SPEC.md。
請依 SPEC.md §1 把專案骨架設定好。

步驟：
1. 確認 node >= 20、pnpm 已安裝（沒有就提示我安裝，不要自己換套件管理器）
2. 安裝 §1 表格裡的所有套件（dependencies 與 devDependencies 分開）
3. package.json 的 scripts 改成 §1 給的那一組
4. 建立 §1 列出的設定檔，內容照抄：.prettierrc、vitest.config.ts、next.config.ts、
   vercel.json、.env.example、.nvmrc
5. 照 §1 的說明寫 scripts/check-secrets.mjs
6. 複製 .env.example 成 .env.local，先不要填任何值
7. 確認 .gitignore 有擋 .env*.local
8. 執行 pnpm dev，確認 http://localhost:3000 回 200
9. 執行 pnpm typecheck 與 pnpm check-secrets，兩個都要過

回報給我：
- Node／pnpm／Next 的版本號
- 裝了哪些套件（名稱＋版本）
- 有沒有任何 warning 或 error
- .env.local 目前缺哪些變數（列清單就好，不要幫我填）

限制：
- 這一步只做 §1，不要開始寫頁面
- 不要幫我填任何 API Key 或資料庫連線
- 不要安裝 SPEC.md 沒列的套件
- pnpm install 失敗就把錯誤訊息原樣給我，不要自己想辦法繞過
````

---

## 專案結構（先看地圖再開車）

做完整門課，專案會長成 SPEC.md §1 的「檔案結構」那張圖。現在只有骨架，
但你可以先記住這三個資料夾：

| 資料夾 | 跑在哪裡 | 可以碰到什麼 |
|---|---|---|
| `src/app/**/page.tsx` | 伺服器（預設） | 資料庫、API Key |
| `src/components/**/*Client.tsx` | 瀏覽器（有 `"use client"`） | 使用者輸入、相機 |
| `src/app/api/**/route.ts` | 伺服器 | API Key、AI 模型 |

> 整門課的安全觀念都建立在這張表上。所有不能外流的東西（DB 連線、AI Key）
> 只會出現在第一格和第三格，瀏覽器只拿得到已經整理好的資料。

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

- [ ] 專案根目錄有 `SPEC.md`
- [ ] `pnpm dev` 起得來，`http://localhost:3000` 看得到 Next.js 起始頁
- [ ] `pnpm typecheck` 無輸出
- [ ] `pnpm check-secrets` 顯示乾淨
- [ ] `.env.local` 存在，但**還沒填任何值**，而且 `git status` 看不到它
- [ ] `package.json` 的 scripts 跟 SPEC.md §1 一模一樣

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| `pnpm install` 卡住 | 公司網路或 pnpm store | `pnpm install --registry=https://registry.npmjs.org` |
| Port 3000 被佔 | 別的程式還在跑 | `lsof -ti:3000 \| xargs kill` |
| `next: not found` | 依賴沒裝好 | `pnpm install` 再跑一次 |
| AI 說讀不到 SPEC.md | 檔案不在專案根目錄，或檔名不同 | `ls` 確認就在 `package.json` 旁邊、檔名是 `SPEC.md` |
| AI 自己多裝了套件 | prompt 沒擋 | 叫它移除，並把「不要安裝 SPEC.md 沒列的套件」再貼一次 |
| create-next-app 問一堆問題 | 沒帶旗標 | 照 Step 1 的完整指令，或全部選預設後再手動補 |

---

## 下一步

骨架好了，接著把畫面長出來：
[02 介面重現 Prompt](./02-介面重現_Prompt.md)
