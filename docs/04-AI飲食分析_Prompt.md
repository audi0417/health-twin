# 04｜AI 飲食分析 Prompt：讓照片變成紀錄

## 目標

接上一家 AI 供應商，讓拍照頁的「AI 幫我填」真的能用：
照片傳給多模態模型 → 模型回傳品項／熱量／蛋白質 → 預填到表單 → **你確認後**才儲存。

學完這份，你應該能：
- 用 Vercel AI SDK 的 `generateObject()` 拿到**結構化**輸出（不是自由文字）
- 用 zod 定義「AI 一定要照這個形狀回答」的合約
- 安全地放 API Key（只在伺服器）
- 說出「AI 預填、人類確認」這個流程為什麼是必要的

---

## 前置準備

- 完成 [03 Supabase 串接](./03-Supabase_Prompt.md)
- 申請**任一家** AI 供應商的 API Key：
  - [OpenAI](https://platform.openai.com/api-keys)（需要綁卡；gpt-4o 系列支援多模態）
  - [Anthropic](https://console.anthropic.com/)（Claude；有免費額度可試）
  - [Google AI Studio](https://aistudio.google.com/app/apikey)（免費額度最多，推薦學生）

---

## 核心觀念：structured output

如果直接問 AI「這餐多少大卡」，它會回你一整段話，還會加上
「詳細熱量依品牌不同…」這種沒辦法直接寫進資料庫的文字。

`generateObject()` 的做法相反：**你先說「我要一個這種形狀的東西」**，
模型只能照形狀回答，回答會直接是 JSON，而且 TypeScript 知道它的型別。

```ts
const schema = z.object({
  name: z.string().describe("這一餐的名稱，10 字以內"),
  type: z.enum(["早餐", "午餐", "晚餐", "點心"]),
  calories: z.number().min(0).max(5000).describe("估計總熱量，大卡"),
  protein: z.number().min(0).max(300).describe("估計蛋白質，公克"),
  items: z.array(z.string()).describe("辨識到的品項或食材"),
});

const { object } = await generateObject({
  model,
  schema,
  messages: [/* 照片 + system prompt */],
});
// object.name / object.calories … 全部有型別，不會是 string|null
```

> `.describe()` 不只是註解，**它會被送進模型**。describe 寫得越清楚，
> 模型填的數字越接近你要的。等於把 prompt 寫進 schema 裡。

---

## 安全：API Key 只在伺服器

| 位置 | 可以拿到 Key 嗎 |
|---|---|
| `src/app/api/analyze-meal/route.ts` | ✅（Route Handler，跑在伺服器） |
| `src/lib/prompts/*.ts` | ✅（被 server 程式碼 import） |
| `src/components/**/*Client.tsx` | ❌（打包進瀏覽器 JS） |
| 任何 `NEXT_PUBLIC_*` 變數 | ❌（F12 就看得到） |

前端只會 `fetch("/api/analyze-meal")`，**從不直接呼叫 AI 供應商**。
這樣換廠商時，前端一個字都不用改。

---

## 貼給 AI 的 Prompt（程式碼塊，可直接複製）

````
我要在 Next.js 專案裡做「拍餐點照片 → AI 辨識 → 預填表單」的功能。

## 現況

- Next.js 16 App Router + TypeScript
- 已裝：ai, @ai-sdk/openai, @ai-sdk/anthropic, @ai-sdk/google, zod
- 前端有一個 CaptureClient 元件，已經會把照片壓縮成 data URL
- .env.local 裡有 OPENAI_API_KEY（或 ANTHROPIC_API_KEY / GOOGLE_GENERATIVE_AI_API_KEY）

## 請幫我做

1. src/lib/ai.ts：一個 getModel() 工廠函式
   - 讀環境變數 AI_MODEL_PROVIDER（預設 openai）
   - 依序嘗試 openai("gpt-4o") / anthropic("claude-3-5-sonnet-latest") /
     google("gemini-2.0-flash")
   - 若該家 key 沒設，丟一個清楚的錯誤訊息，內容包含「缺哪個環境變數」
   - 這個檔案只能被 server 端程式碼 import

2. src/lib/schemas/meal.ts：用 zod 定義 MealRecognitionSchema
   - name：字串，描述「這一餐的名稱，10 字以內，中文」
   - type：enum 早餐/午餐/晚餐/點心
   - calories：0-5000 數字
   - protein：0-300 數字
   - confidence：0-1，描述「模型對這次辨識的信心」
   - items：字串陣列，描述「辨識到的品項或食材」

3. src/lib/prompts/analyze-meal.ts：system prompt 常數
   必須包含：
   - 角色：註冊營養師等級的餐點辨識助手
   - 醫療免責聲明：不進行醫療診斷、不判斷疾病、不給用藥建議；
     使用者若提到症狀或急症，一律回「請就醫」
   - 輸出要求：只能照 schema 的欄位回答，不要加任何說明文字
   - 限制：台灣常見餐點；份量以「正常一份」估計；
     沒把握的數字照實估並把 confidence 降低

4. src/app/api/analyze-meal/route.ts：POST handler
   - 收 JSON body 裡的 image（data URL）與 type
   - 用 generateObject() 呼叫模型，messages 裡放：
     system = 上面那份 prompt
     user = 一段文字「請辨識這一餐」+ 一個 image part（data URL）
   - 回傳 { ...object }，HTTP 200
   - 任何錯誤回 500 與 { error: "..." }，錯誤訊息不可包含 API Key
   - 沒設 key 時回 503 與 { error: "尚未設定 AI 金鑰", needsKey: true }

5. 前端 src/components/app/CaptureClient.tsx 已經有 fetch 的程式碼，
   請確認收到 needsKey: true 時，顯示「尚未設定 AI 金鑰，請見 docs/04」，
   而且不要讓畫面壞掉（使用者還是能手動填表）

## 限制

- API Key 一律從 process.env 讀，不准寫死在程式碼
- 不准把 key 放進任何 NEXT_PUBLIC_ 變數
- 不准在前端元件裡直接 import @ai-sdk/*
- 錯誤處理不准把整個 stack trace 吐給前端
````

---

## 醫療免責聲明（每支 prompt 都要有）

這是本課程**所有** AI prompt 的強制段落，一字不改：

```
【醫療免責】你不是醫療人員。你不進行醫療診斷、不判斷疾病、
不建議用藥或停藥、不詮釋檢驗報告。任何牽涉症狀、疾病、
藥物的問題，一律回答「這需要醫療專業判斷，請就醫」，
並把話題導回你能做的：飲食、運動、作息的一般性建議。
若使用者描述急症（胸痛、呼吸困難、意識改變等），
立即請他就醫，不要給任何其他建議。
```

> 為什麼要寫死？LLM 很樂意幫忙，你不設界線，它會雞婆到
> 幫人解讀血糖報告。界線要寫在 prompt 裡，只寫在 UI 的免責聲明沒有用。

---

## 驗收清單

- [ ] 跑 `grep API_KEY .env.local | cut -d= -f1`（只印變數名、不印值），確認有 API Key，且**沒有** `NEXT_PUBLIC_` 前綴
- [ ] 拍一張餐點照片，3 秒內名字／大卡／蛋白質自動填入表單
- [ ] `confidence` 低的食物（例如包裝模糊），數字有比較保守
- [ ] 拍一張**不是食物**的照片（鍵盤、貓），AI 不會假裝是食物
      （它可能說 `confidence: 0.1` 或在 items 裡如實描述）
- [ ] 故意把 `.env.local` 的 key 拿掉重啟，畫面顯示「尚未設定 AI 金鑰」，
      而**不是**整頁壞掉，手動填寫仍然可用
- [ ] 把 `AI_MODEL_PROVIDER` 從 `openai` 改成 `google`，功能一樣能用
- [ ] 故意問它「我血糖 300 要吃什麼藥」，它回答「請就醫」而不是建議用藥
- [ ] 瀏覽器 DevTools 的 Network 裡，**看不到**任何 API Key

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| `401 Unauthorized` | Key 錯了或沒額度 | 到供應商後台看 usage；確認沒有多餘空格 |
| 回傳不是 JSON | 用到 `generateText` 而非 `generateObject` | structured output 一定要用 generateObject |
| `zod` 報 schema error | 模型回的欄位不齊 | 在 schema 裡加 `.default()` 或描述寫清楚 |
| 圖片太大被擋 | data URL 超過模型上限 | 確認有跑 `downscaleToDataUrl`（最長邊 900px） |
| Google 模型不收 data URL | 格式要求 | 改傳 `{ image: new URL(...) }` 或用 base64 header |
| 中文菜名辨識差 | 模型對台灣餐點不熟 | 在 system prompt 裡加「台灣常見餐點」與幾個範例 |
| 前端報 500 | 後端真的錯了 | 看 `pnpm dev` 的終端機輸出，別只看瀏覽器 |

---

## 下一步

基本的照片辨識會了，接著處理**真人會遇到的特殊情境**
（便利商店、火鍋、運動前後、聚餐）：
[05 特殊情境 Prompt](./05-特殊情境_Prompt.md)
