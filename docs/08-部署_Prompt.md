# 08｜部署 Prompt：把你的健康分身放到網路上

## 目標

把本機跑得起來的 App，部署到 Vercel，並且**用手機打開**。

學完這份，你應該能：
- 從 GitHub 部署到 Vercel
- 設定環境變數，而且知道「為什麼 Vercel 那邊要再設一次」
- 處理「本機可以、線上不行」的常見狀況
- 在手機上加到主畫面，用起來像真的 App

---

## 為什麼是 Vercel

- Next.js 的官方平台，零設定
- 免費方案對這種個人專案綽綽有餘
- 環境變數有「本機／正式」分開的開關

> 你也可以用其他平台（Netlify、Cloudflare Pages、自架），
> 但要自己處理 Next.js 的 SSR runtime。課程以 Vercel 為準。

---

## 部署流程（三種路線選一個）

### 路線 A：GitHub → Vercel（推薦）

1. 把專案推到 GitHub（**建議用私有 repo**，見下方「為什麼建議私有」）。
   create-next-app 已經幫你 `git init` 過；先確認每一堂的成果都 commit 了：
   ```bash
   git status            # 應該是乾淨的
   git remote add origin git@github.com:你的帳號/health-twin.git
   git push -u origin main
   ```
2. 到 [vercel.com](https://vercel.com/) → New Project → Import 你的 repo
3. Framework Preset 會自動選 `Next.js`；Build Command 已經是 `next build`，不用改
4. **先別按 Deploy**，先去設環境變數（下一步）
5. 之後每次 `git push` 到 `main`，Vercel 自動重新部署

> **push 了但 Vercel 沒反應？** 自動部署要三件事同時成立：
> - Vercel 上真的有 Import 過這個 repo（只登入 Vercel 不算）
> - Vercel 的 GitHub App 有權限讀這個 repo。私有 repo 最常卡在這裡：
>   GitHub → Settings → Applications → Vercel → Configure，
>   Repository access 若是「Only select repositories」，要把這個 repo 加進去
> - 你 push 的分支是 Vercel 專案的 Production Branch（Settings → Git，預設 `main`）
>
> 三件都對，每次 push 後 GitHub 的 commit 旁邊會出現 Vercel 的狀態圖示。沒有圖示，代表 Vercel 根本沒收到通知。

> **為什麼建議私有 repo？**
> 雖然程式碼裡沒有鑰匙（都在環境變數），但 repo 公開等於把你的
> 資料庫 schema、prompt 原文、設計細節全部送人。個人工具沒必要公開。

> **`SPEC.md` 要不要一起推？** 要。它是你這個 App 的說明書，
> 之後改功能也是先改它（見 [09 Vibe 改造](./09-Vibe改造_Prompt.md)）。它裡面沒有任何鑰匙。

### 路線 B：Vercel CLI（不想用 GitHub）

```bash
npm i -g vercel
vercel        # 預覽部署
vercel --prod # 正式部署
```

CLI 會問你要不要 link 到現有專案，第一次都選 No。
環境變數一樣要到網頁後台設（CLI 也能 `vercel env add`，但網頁比較好操作）。

### 路線 C：下拉資料夾

Vercel 網頁上直接拖專案資料夾。不推薦，因為沒有版本控制，
而且之後更新只能重拖一次。

---

## 環境變數：這裡是最大陷阱

**本機的 `.env.local` 不會自動上傳。** 你在 Vercel 上必須**再設一次**。

> 先確認一次：`.env.local` 在 `.gitignore` 裡嗎？
> ```bash
> git check-ignore -v .env.local
> ```
> 有輸出（代表被忽略）才準備推 GitHub。沒輸出的話，你的鑰匙會直接推上去。

### 捷徑：Supabase × Vercel 整合（推薦）

Supabase 可以直接把變數寫進你的 Vercel 專案，不用一個一個貼：

1. Supabase → Project Settings → **Integrations** → Vercel → **Install Vercel integration**
2. 跳到 Vercel 的「Install Supabase」視窗。**預設選的是「Create New Supabase Account」，不要選**：
   那會透過 Vercel 另開一個新的 Supabase，帳單走 Vercel。改選 **Link Existing Supabase Account** → Continue
3. Vercel team 選你自己的；授權範圍選 **Specific Projects** → 只勾 `health-twin` → Connect Account
4. 在 Supabase 的彈出視窗：Organization 選這門課的組織 → Install integration
5. Supabase project 選 `health-twin`、Vercel project 選 `health-twin` → **Connect project**
6. 按完畫面可能卡住不動，這是正常的，直接關掉那個分頁，整合已經完成
7. Vercel → Settings → Environment Variables，會看到 Supabase 寫入的十幾個變數
8. Deployments → 最新一筆的「⋯」→ **Redeploy**。舊的部署不會自動讀到新變數

整合寫入的變數裡，App 只用到 `NEXT_PUBLIC_SUPABASE_URL` 和 `NEXT_PUBLIC_SUPABASE_ANON_KEY`
（或 `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`，程式兩個都認）。

> **整合也會寫入 `SUPABASE_SERVICE_ROLE_KEY`、`SUPABASE_SECRET_KEY` 和資料庫密碼。**
> 它們不是 `NEXT_PUBLIC_` 開頭，不會進到瀏覽器；但它們能繞過所有 RLS。
> 規則只有一條：程式碼永遠不引用它們。`pnpm check-secrets` 會擋下把它們加上 `NEXT_PUBLIC_` 的寫法。
>
> 整合寫入的變數只套用在 Production。AI 的 Key 整合不會幫你設，還是要照下面的表自己加。

### 手動設定（不想用整合時）

在 Vercel → Settings → Environment Variables：

| Key | Value | 勾選環境 |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | 你的 Supabase URL | ✅ Production + Preview |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key | ✅ Production + Preview |
| `OPENAI_API_KEY` | OpenAI key | ✅ Production + Preview |
| `AI_MODEL_PROVIDER` | `openai` | ✅ Production + Preview |

**你用哪家就設哪家**（三選一，不是全設）：

| 你選的供應商 | Key 名稱 | `AI_MODEL_PROVIDER` |
|---|---|---|
| OpenAI | `OPENAI_API_KEY` | `openai` |
| Anthropic | `ANTHROPIC_API_KEY` | `anthropic` |
| Google | `GOOGLE_GENERATIVE_AI_API_KEY` | `google` |

> `NEXT_PUBLIC_` 開頭的兩個值會被打包進前端 JS，**本來就是公開的**（anon key），
> 安全靠 RLS，不靠別人不知道這串字。反過來，AI 的 Key 絕對不能加 `NEXT_PUBLIC_`。

### 推上 GitHub 前：自己掃一次

```bash
pnpm check-secrets
```

這支腳本會抓：程式碼裡的真鑰匙、錯誤的 `NEXT_PUBLIC_` 前綴、
被 git 追蹤的 `.env.local`。看到 `✅` 再推。

### Supabase 那邊也要加 URL 白名單

Supabase Dashboard → Authentication → URL Configuration：

- **Site URL**：`https://你的專案.vercel.app`
- **Redirect URLs**：加上
  - `https://你的專案.vercel.app/**`
  - `http://localhost:3000/**`（本機開發還要用）

> 這個 App 用帳號密碼登入，登入本身不經過重新導向，所以沒設也能登入。
> 但 Supabase 寄出的信（重設密碼、確認信）會用 Site URL 當連結，
> 之後加 magic link 或 Google 登入也會用到白名單，趁部署時一起設好。

---

## 部署前檢查表（按順序跑一遍，五分鐘）

```bash
# 1. 環境變數沒被追蹤
git check-ignore -v .env.local

# 2. 鑰匙沒外流
pnpm check-secrets

# 3. 型別沒問題
pnpm typecheck

# 4. 測試有過
pnpm test

# 5. 建置能起來（Vercel 上跑的就是這個）
pnpm build
```

五項全綠再推。任何一項紅的，到 Vercel 上只會花更久時間才發現同樣的錯。

---

## 老師看這裡：第一次部署示範

課堂 demo 部署時，學生看的是「從本機到網址」的完整過程。
你自己的開發分支可能不是 `main`（例如這個 repo 的教材都在課程分支上），
示範時要先把成果放到 `main`：

```bash
# 確認目前分支的成果是你要的
git log --oneline | head

# 把目前分支的內容推到 GitHub 的 main
git push git@github.com:你的帳號/health-twin.git HEAD:main
```

> `HEAD:main` 的意思是「把現在這個分支的尖端，推成遠端的 main」。
> 這比 checkout 過去再 push 更安全——不用離開工作區。

**demo 的節奏建議**（一堂課 20 分鐘）：

| 步驟 | 時間 | 重點 |
|---|---|---|
| 跑五項檢查 | 3 分 | 「紅的在這裡修，比在 Vercel 上修快十倍」 |
| 建 GitHub repo 並推 | 4 分 | 私有 repo；順便秀 `.env.local` 有被 ignore |
| Vercel Import | 3 分 | Framework Preset 自動選 Next.js |
| 設環境變數 | 5 分 | **這裡是整段的重點**：講 anon key 為什麼可以公開 |
| 按 Deploy + 開網址 | 3 分 | 通常 build 要 1-2 分鐘，這時候講 Supabase URL 白名單 |
| 手機打開 | 2 分 | 加到主畫面 |

**學生最常在「環境變數」卡住**：他們會把 `OPENAI_API_KEY` 加上
`NEXT_PUBLIC_` 前綴（因為另外兩個長那樣）。這是很好的教學點——
當場展示「加錯前綴，打開 DevTools 就在 JS 裡看得到鑰匙」。

---

## 貼給 AI 的 Prompt（程式碼塊，可直接複製）

````
我要把這個 Next.js 專案部署到 Vercel，請幫我檢查部署前清單。

請依序檢查並回報：

1. next.config.ts 有沒有寫到只在 build 時需要的東西（不應有本機路徑）
2. 有沒有把任何 API Key 或 service_role key 寫死在程式碼裡
   （只准從 process.env 讀）
3. 有沒有任何變數用了 NEXT_PUBLIC_ 前綴但實際是秘密
4. 有沒有在 client component 裡直接 import 伺服器-only 的程式碼
   （src/lib/supabase/server.ts、src/lib/prompts/*、src/lib/ai.ts）
5. package.json 的 build script 能不能在本機跑起來
   （請執行 pnpm build，把結果給我）
6. public/ 裡的圖片是否必要，會不會增加 bundle

限制：
- 不要讀取或輸出 .env.local 的值
- 不要幫我 push 到 GitHub 或部署，只做檢查與報告
- 發現任何可能的秘密外洩，立刻標為「高風險」並告訴我哪一行
````

---

## 手機變成 App：PWA 與加到主畫面

部署完，在手機 Safari / Chrome 打開你的網址：

**iOS Safari**：分享 → 加入主畫面
**Android Chrome**：選單 → 新增至主畫面

這樣就有一個圖示、全螢幕、沒有瀏覽器列的「App」了。

如果要更完整（離線、推播），需要加 `manifest.json` 與 service worker——
這是課後 Challenge 的範圍，見 [課後 Challenge](./課後Challenge.md)。

---

## 驗收清單

- [ ] 五項部署前檢查（check-ignore / check-secrets / typecheck / test / build）全部綠燈
- [ ] Vercel 部署成功，Status 是 Ready
- [ ] 打開 `https://你的專案.vercel.app`，畫面不是錯誤頁
- [ ] **環境變數在 Vercel 上有設**（不是只靠 `.env.local`）
- [ ] Supabase 的 Site URL 與 Redirect URLs 有改
- [ ] 手機上能登入
- [ ] 手機上拍照 → AI 預填 → 儲存，整個流程跑得完
- [ ] Vercel 的 Build Logs 沒有紅字 error
- [ ] 手機上加到主畫面，打開是全螢幕
- [ ] 確認只有你能讀寫資料：開無痕視窗打開網址，應該**看不到**任何餐點紀錄
- [ ] 在 Vercel 上開 Runtime Logs，看不到任何 API Key

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| 本機 OK、線上 500 | 環境變數沒設 | Vercel → Settings → Environment Variables |
| 裝完整合，線上還是停在「先接上 Supabase」設定頁 | 部署沒讀到 Supabase 變數 | Deployments → 最新一筆「⋯」→ Redeploy |
| 按完 Connect project 畫面卡住 | 彈出視窗等著被關掉 | 直接關掉那個分頁，到 Vercel 的 Environment Variables 確認變數有寫入 |
| push 後 Vercel 沒有新部署 | Vercel 沒讀取這個 repo 的權限，或 push 的不是 Production Branch | 見上方「push 了但 Vercel 沒反應？」 |
| 線上登入失敗 | 帳號沒建或沒 Confirm；或 Supabase 兩個變數沒設 | 見 [03](./03-Supabase_Prompt.md) Step 3.5；Vercel 環境變數 |
| 重設密碼信的連結開到 localhost | Supabase Site URL 還是本機 | Authentication → URL Configuration 改 Site URL |
| 圖片上傳後不顯示 | Supabase Storage policy | 見 [Debug 對照表](./Debug對照表.md) |
| Build 失敗：Type error | 本機沒跑過 build | 本機先 `pnpm build` 修完再 push |
| 部署後字體不見 | next/font 的 fallback 有作用但你看不出來 | 檢查 Network 有沒有載到 font 檔 |
| AI 功能在線上沒回應 | Key 前綴錯或沒設 | 確認是 `OPENAI_API_KEY`，不是 `NEXT_PUBLIC_OPENAI_API_KEY` |
| 免費額度用完 | Supabase / AI 超額 | 到各自後台看 usage；必要時暫關 AI 功能 |

---

## 下一步

你的健康分身上線了。最後一份是課後延伸：
[09 Vibe 改造 Prompt](./09-Vibe改造_Prompt.md)
