# 02｜介面重現 Prompt：用一段話讓 AI 長出同樣的畫面

## 目標

把《智慧健康分身》的介面**用文字描述給 AI**，讓 AI 看著這份 prompt，
就能產出風格一致的前端畫面。這份文件是「Vibe Coding」的核心練習：

> 你不需要會寫 CSS，但你要**會形容一個畫面**。

學完這份，你應該能：
- 用「顏色情緒＋間距＋圓角＋字體」四個維度形容任何介面
- 把設計 token 寫進 prompt，讓 AI 產出的結果穩定、不抽盲盒
- 看懂 AI 產出的 CSS，並且知道怎麼改一個字就換掉全站風格

---

## 前置準備

- 已完成 [01 建立專案骨架](./01-Starter_Setup_Prompt.md)，專案根目錄有 `SPEC.md`
- 一個 AI 編輯器（Claude Code / Cursor / Windsurf 皆可）

這一堂有兩段 prompt：
- **02-A 設計系統**：把「感覺」寫成 token（對應 SPEC.md §2）
- **02-B 五個頁面**：外框、TabBar、首頁／紀錄／拍照／數據／我的（對應 SPEC.md §3、§5.5、§6、§8），先用假資料

---

## 先看懂：這個介面的「四個維度」

在看 prompt 之前，先用 30 秒記住這套設計的骨架。之後 prompt 裡的每一句，
都是在描述這四件事：

### 維度一：色彩情緒

全部顏色用 `oklch()` 定義，不用 hex。oklch 的三個數字就是「亮度／飽和／色相」，
只動色相就能換色，亮度和飽和度不變，整組顏色看起來還是協調的。

| token | 值 | hex 近似 | 什麼時候用 |
|---|---|---|---|
| `--background` | `oklch(0.951 0.008 140)` | `#eef1ec` | 整頁底色（霧綠白） |
| `--foreground` | `oklch(0.25 0.012 150)` | `#232a25` | 主文字 |
| `--card` | `oklch(0.975 0.004 130)` | `#f7f8f5` | 卡片底 |
| `--primary` | `oklch(0.47 0.05 152)` | `#4a6a52` | 主按鈕、強調（深鼠尾草綠） |
| `--primary-foreground` | `oklch(0.951 0.008 140)` | `#eef1ec` | 主按鈕上的字 |
| `--muted` | `oklch(0.905 0.01 140)` | `#dfe4dc` | 分隔線、未填滿的進度 |
| `--muted-foreground` | `oklch(0.49 0.02 152)` | `#5f6b62` | 次要文字 |
| `--accent` | `oklch(0.6 0.05 152)` | `#6f8d74` | 強調（中鼠尾草綠） |
| `--ring` | `oklch(0.6 0.05 152)` | `#6f8d74` | 輸入框聚焦的外框 |
| `--destructive` | `oklch(0.577 0.245 27.325)` | — | 錯誤／刪除（課程少用） |

**語意自訂色**（之後每個畫面都靠這五個顏色表達意思）：

| token | 值 | hex 近似 | 情緒 |
|---|---|---|---|
| `--sage` | `oklch(0.6 0.05 152)` | `#6f8d74` | 健康、成長、放鬆 |
| `--clay` | `oklch(0.67 0.08 50)` | `#c98a6b` | 食物、溫度、提醒 |
| `--water` | `oklch(0.6 0.05 235)` | `#6b8aa0` | 補水、睡眠、冷靜 |
| `--stat` | `oklch(0.52 0.06 158)` | `#4f7a63` | 數據、強調數字 |
| `--step` | `oklch(0.71 0.015 150)` | `#9aa79c` | 未完成、placeholder、次要分隔 |

> 為什麼要有「語意色」？
> 如果今天要改「所有跟水有關的數字」的顏色，你只需要改 `--water` 一行。
> 這就是 token 存在的理由：**改一處，處處變**。

### 維度二：圓角

基準 `--radius: 1rem`，其他全部由它推導：

```
--radius-sm  = 12px   （輸入框、小標籤）
--radius-lg  = 16px   （按鈕）
--radius-xl  = 20px   （卡片）
--radius-2xl = 24px   （bottom sheet 頂部）
```

> 設計刻意全部用圓角，健康主題要的是柔和。
> 直角會讓畫面看起來像後台管理系統。

### 維度三：字體

```
--font-sans:    Manrope, Noto Sans TC, ui-sans-serif, system-ui, sans-serif
--font-display: Fraunces, Noto Serif TC, Noto Sans TC, serif
```

- `sans`：內文、按鈕、標籤（Manrope 給數字很清爽）
- `display`：**所有數字與標題**（Fraunces 是可變襯線體，數字會有「雜誌感」）
- 中文 fallback 一律是 Noto Sans TC / Noto Serif TC。
  英文用襯線、中文卻掉回黑體，標題會看起來拼湊，所以中文襯線也要準備好。

### 維度四：節奏

- 頁面左右 padding 固定 `px-5`（20px），所有頁面都一樣
- 卡片之間 `mt-4`（16px）；區塊之間 `mt-5`（20px）
- 進場動畫統一 `animate-rise`（0.5s 由下浮上），用 `[animation-delay:60ms]`
  讓區塊**依序出現**，而不是整頁一起跳出來

---

## 02-A 設計系統 Prompt（程式碼塊，可直接複製）

> 以下整塊複製到你的 AI 編輯器。它會產出 `globals.css` 與 `layout.tsx`。
> 這段 prompt 故意把四個維度用文字寫一遍（練習「形容畫面」），
> 最後再要求 AI 對照 SPEC.md，確保每個人的結果一樣。

````
我要做一個手機優先的健康 App，介面風格已經定好，請幫我產出對應的設計系統檔案。

## 技術

- Next.js App Router（TypeScript）
- Tailwind CSS v4（用 @theme inline 定義 token，不是 tailwind.config.js）
- next/font/google 載字體

## 整體氣氛

要的是「安靜、溫柔、不焦慮」的健康工具感，不是健身 App 那種激進的黑橘高對比。
參考畫面是霧綠色的、整體很會用圓角、數字用襯線體。

請用以下四個維度實作：

### 1. 色彩（全部用 oklch，不要 hex）

底層 token：

--background: oklch(0.951 0.008 140)   /* 整頁底，霧綠白 */
--foreground: oklch(0.25 0.012 150)   /* 主文字 */
--card: oklch(0.975 0.004 130)        /* 卡片底 */
--card-foreground: oklch(0.25 0.012 150)
--popover: oklch(0.975 0.004 130)
--popover-foreground: oklch(0.25 0.012 150)
--primary: oklch(0.47 0.05 152)       /* 深鼠尾草綠，主按鈕 */
--primary-foreground: oklch(0.951 0.008 140)
--secondary: oklch(0.975 0.004 130)
--secondary-foreground: oklch(0.25 0.012 150)
--muted: oklch(0.905 0.01 140)        /* 分隔線、未填滿進度 */
--muted-foreground: oklch(0.49 0.02 152) /* 次要文字 */
--accent: oklch(0.6 0.05 152)
--accent-foreground: oklch(0.951 0.008 140)
--destructive: oklch(0.577 0.245 27.325)
--destructive-foreground: oklch(0.984 0.003 247.858)
--border: oklch(0.905 0.01 140)
--input: oklch(0.905 0.01 140)
--ring: oklch(0.6 0.05 152)

再外加 5 個「語意色」（這是重點，之後每個畫面都會用它們來表達意思）：

--sage:  oklch(0.6 0.05 152)    /* 健康/成長/放鬆 */
--clay:  oklch(0.67 0.08 50)    /* 食物/溫度/提醒 */
--water: oklch(0.6 0.05 235)    /* 補水/睡眠/冷靜 */
--stat:  oklch(0.52 0.06 158)   /* 數據強調 */
--step:  oklch(0.71 0.015 150)  /* 未完成/placeholder/分隔 */

上述每一個都要在 @theme inline 裡對應到 Tailwind 的 color utility，
例如 --color-sage: var(--sage)，這樣才能寫 bg-sage / text-clay。

### 2. 圓角

--radius: 1rem 為基準，其他推導：
sm = -4px, md = -2px, lg = 基準, xl = +4px, 2xl = +8px, 3xl = +12px。

### 3. 字體

--font-sans:    Manrope, Noto Sans TC, ui-sans-serif, system-ui, sans-serif
--font-display: Fraunces, Noto Serif TC, Noto Sans TC, serif

用 next/font/google 載 Manrope / Fraunces / Noto_Sans_TC / Noto_Serif_TC，
把產生的 CSS variable 放在我的 --font-sans / --font-display 序列最前面，
這樣中文在字體下載完之前就有 fallback，不會先跳到 system-ui。
root layout 的 <html> 設 lang="zh-Hant"。

### 4. 三個複合工具類（用 @utility 打包一套樣式）

card-surface:
  background-color: var(--color-card)
  border-radius: 20px
  box-shadow: 0 0 0 1px color-mix(in oklab, black 5%, transparent)

btn-primary:
  flex / items-center / justify-center / gap: 0.5rem
  border-radius: 16px
  background-color: var(--color-primary); color: var(--color-primary-foreground)
  font-size: 0.875rem; font-weight: 600
  padding: 0.875rem 0.75rem
  transition: transform 0.15s ease
  active 時 scale(0.98)；disabled 時 opacity 0.5

btn-secondary:
  跟 btn-primary 一樣，但底色是 --color-card、字色是 --foreground，
  並用跟 card-surface 一樣的 box-shadow 取代填色

field（表單輸入框）:
  width: 100%
  border-radius: 12px
  background-color: var(--color-card)
  box-shadow: 0 0 0 1px color-mix(in oklab, black 6%, transparent)
  padding: 0.75rem 0.875rem
  font-size: 0.875rem; color: var(--color-foreground); outline: none
  focus 時 box-shadow: 0 0 0 2px var(--color-ring)
  placeholder 顏色是 var(--color-step)

### 5. 進場動畫

--animate-rise: rise 0.5s ease both
@keyframes rise: from { opacity 0; translateY(10px) } to { opacity 1; translateY(0) }

### 6. base layer

* { border-color: var(--color-border) }
html { -webkit-tap-highlight-color: transparent }
body { background-color: var(--color-background); color: var(--color-foreground);
       font-family: var(--font-sans); -webkit-font-smoothing: antialiased }

## 最後對照規格

做完後打開 SPEC.md §2.1 與 §2.2，把你產出的 globals.css、layout.tsx
逐段對照。有任何不一樣（token 數值、順序、註解以外的內容），以 SPEC.md 為準改掉，
並告訴我改了哪些地方。

## 限制

- 不要用 hex 定義任何顏色
- 不要引入 shadcn/ui 或任何 UI 套件，工具類自己寫
- 不要 dark mode（這套設計只有淺色）
- 不要用 tailwind.config.js，Tailwind v4 用 @theme inline
- 這一步只做設計系統，不要做頁面
````

---

## 02-B 五個頁面 Prompt（程式碼塊，可直接複製）

> 設計系統好了，接著把五個分頁長出來。資料庫第 3 堂才接，
> 這一步先讓 `loadState()` 回傳假資料，**畫面先完整**，重新整理會還原沒關係。

````
設計系統已經好了。請依 SPEC.md 把 App 的外框與五個頁面做出來，資料先用假資料。

## 要做的事（依序）

1. 資料合約：照抄 SPEC.md §3.1 types.ts、§3.2 date.ts、§3.3 daily-log.ts、
   §3.4 profile-row.ts、§3.5 image.ts；照 §3.6 寫 mock-data.ts（seedState）
2. 規則引擎：照 §8 寫 src/lib/suggestions.ts（dayTotals、weekTotals、buildSuggestions）
3. 暫時版 src/lib/actions.ts（開頭 "use server"）：
   - loadState() 先回傳 seedState()
   - addMeal、removeMeal、upsertLog、addLogEntry、updateProfile 先建好函式簽名
     （參數型別照 §7），內容只丟 new Error("第 3 堂接上 Supabase 後才能存")
4. 外框：照 §5.5 做 (app)/layout.tsx、(app)/loading.tsx、TabBar、PageHeader
5. 頁面：照 §6.1 首頁、§6.2 紀錄（含 UploadSheet）、§6.3 拍照、§6.4 數據、§6.6 我的，
   以及 §6.7 的 RecordKindTabs 與 QuickLogForm
   - 紀錄頁的 ReviewCard、數據頁的 ReviewCard、拍照頁的「AI 幫我填」先不要做
     （第 4、7 堂才做），版面上直接省略
   - 運動顧問 /exercise（§6.5）第 6 堂才做，首頁的按鈕先連過去沒關係
6. 把 create-next-app 產生的 src/app/page.tsx 刪掉（首頁改由 (app)/page.tsx 負責）
7. 照 §10 寫 suggestions.test.ts、profile-row.test.ts、daily-log.test.ts
8. 跑 pnpm typecheck 與 pnpm test

## 規則

- 中文文案、Tailwind class、數字範圍全部照 SPEC.md，不要自己潤飾
- page.tsx 是 Server Component 負責讀資料；有互動的部分放在 components/app/*Client.tsx
- 圖示只用 lucide-react
- SPEC.md 沒寫的東西不要加（例如 dark mode、動畫套件、UI 套件）

回報：建立了哪些檔案、typecheck 與 test 的結果、哪裡跟 SPEC.md 對不起來
````

---

## 驗收清單

**02-A 設計系統**

- [ ] 底色是霧綠白，不是純白 `#ffffff`（安靜感主要來自這裡）
- [ ] `bg-sage`、`text-clay`、`text-water`、`text-stat`、`text-step` 都能編譯
- [ ] 按下 btn-primary 用手機看會有 `scale(0.98)` 的微回饋
- [ ] 輸入框聚焦時外框是 2px 的 sage 色，不是瀏覽器預設藍
- [ ] 數字「1,850」是襯線體，中文「智慧健康分身」不是襯線體（中文襯線 fallback 有作用）
- [ ] 改 `--radius: 1rem` 成 `1.25rem`，全站圓角一起變大
- [ ] 改 `--sage` 的色相 `152` 成 `190`，所有 sage 色變成藍綠色（看完記得改回來）

**02-B 五個頁面**（瀏覽器開手機模擬器，寬度 430px）

- [ ] 首頁：「早安／午安／晚安，琳」、圓環、蛋白質／飲水／步數三列、三顆按鈕、深綠建議卡標「規則版」、六步驟
- [ ] 底部五個分頁，中間拍照鈕浮起來；點哪一頁，哪一頁變綠
- [ ] 紀錄頁按「上傳」跳出 sheet，上方有 餐點／飲水／運動 三個分頁
- [ ] 拍照頁上方同樣三個分頁，切到「飲水」標題變成「記一杯水」
- [ ] 數據頁四張長條圖都有虛線目標線，今天那根比較深
- [ ] 我的：一進來欄位都不能改，按「編輯」才能改，按「取消」會還原
- [ ] 按任何「儲存」會出現「第 3 堂接上 Supabase 後才能存」的錯誤（正常，下一堂接）
- [ ] `pnpm typecheck` 無輸出、`pnpm test` 全綠

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| `bg-sage` 沒生效，畫面無色 | 沒有在 `@theme inline` 裡加 `--color-sage` | Tailwind v4 只把 `--color-*` 視為可用的顏色 utility |
| 字體看起來沒變 | `@import "tailwindcss"` 之後才寫 `@theme`，順序錯 | `@theme inline` 要在 import 之後、`:root` 之前 |
| 中文還是系統字 | `--font-sans` 序列裡沒放 Noto Sans TC | 或是 next/font 沒把 variable 加到 `<html>` |
| 圓角改了沒變 | 有其他地方寫死了 `rounded-[20px]` | 全站圓角只准用 token，不要 hardcode |
| 顏色看起來「太鮮」 | AI 自己把飽和度調高了 | 飽和度（oklch 第二個數字）全部 ≤ 0.08，這是霧感的來源 |

---

## 下一步

畫面都出來了，接著讓它**存得了資料**：
[03 Supabase 串接 Prompt](./03-Supabase_Prompt.md)
