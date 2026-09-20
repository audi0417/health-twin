# 06｜運動顧問 Prompt：生成個人化訓練菜單

## 目標

讓 AI 依使用者的**體能水準、目標、可用器材、時間**，生成一份可執行的訓練菜單，
並且內建安全提醒（cautions）——這是運動類建議跟飲食類最大的不同。

學完這份，你應該能：
- 讓 AI 生成結構化的訓練課表（組數、次數、休息時間）
- 在 prompt 裡內建「安全閘門」（哪些情況必須說「請先問醫師」）
- 用 `context` 變數把使用者資料帶進 prompt，而不是讓 AI 猜

---

## 為什麼運動建議需要特別處理

飲食建議錯了，了不起熱量估偏差 200 大卡。
**運動建議錯了，可能讓人受傷。**

所以運動 prompt 的設計原則是：
1. **先排除，再建議**：有紅旗症狀 → 先叫停
2. **從保守開始**：寧可菜單太輕，不要太重
3. **永遠附 cautions**：每一份菜單都要列「什麼情況要停止」

---

## 貼給 AI 的 Prompt（程式碼塊，可直接複製）

````
我要做一個「AI 運動顧問」API，依使用者的個人資料生成訓練菜單。

## 現況

- Next.js 16 App Router + TypeScript
- 已有 Vercel AI SDK 的 getModel() 舟 zod
- 使用者資料在資料庫的 profiles 表（見 docs/03）

## 請幫我做

1. src/lib/schemas/exercise.ts：

   const ExercisePlanSchema = z.object({
     level: z.enum(["初學者","有基礎","進階"])
       .describe("依輸入資料判斷的體能水準"),
     durationMinutes: z.number().min(5).max(120),
     warmup: z.array(z.object({
       name: z.string(),
       durationSeconds: z.number(),
     })).describe("熱身，3-5 個動作"),
     mainSet: z.array(z.object({
       name: z.string().describe("動作名稱，中文"),
       sets: z.number().int().min(1).max(6),
       reps: z.string().describe("次數或秒數，例：12 下 / 30 秒"),
       rest: z.string().describe("組間休息，例：45 秒"),
       target: z.string().describe("訓練部位"),
     })).describe("主訓練，4-6 個動作"),
     cooldown: z.array(z.object({
       name: z.string(),
       durationSeconds: z.number(),
     })).describe("收身，2-3 個動作"),
     cautions: z.array(z.string())
       .describe("這份菜單的安全注意事項，2-4 條"),
     nextStep: z.string().describe("下次可以怎麼加重，30 字以內"),
   });

2. src/lib/prompts/exercise.ts：system prompt，必須包含：

   【角色】
   你是具備運動科學背景的體能教練助手。你設計的是「一般人」的菜單，
   不是選手課表。

   【輸入】
   使用者的年齡、性別、身高體重、目標、運動習慣、可用器材、可用時間、
   既往傷史（如果有）會以 JSON 形式給你。

   【設計原則】
   1. 先排除：使用者若有下列任一情況，不要給訓練內容，
      直接回「請先與醫師或物理治療師確認後再開始」：
      心臟疾病、高血壓未控制、關節急性疼痛、懷孕後期、
      手術後未滿三個月、頭暈或平衡問題。
   2. 從保守開始：初學者的主訓練以自身體重為主，
      組數上限 3 組，動作選 4-5 個就好。
   3. 一定有熱身與收身，不能省。
   4. 每份菜單必須附 cautions：包含「疼痛時立即停止」、
      「動作品質優先於次數」、以及該菜單特有的風險。
   5. 器材沒有就換替代動作，不要說「請先買器材」。

   【醫療免責】
   你不是醫療人員。不診斷、不判斷疾病、不建議用藥。
   任何牽涉症狀、受傷、復健的問題，一律回答
   「這需要醫療專業判斷，請就醫或找物理治療師」。

3. src/app/api/analyze-exercise/route.ts：POST handler
   - body 帶 profile 子集與 { equipment, minutes, history }
   - 呼叫 generateObject({ model, schema, system, prompt })
   - prompt 裡把使用者資料 JSON 嵌入，並說明「這是使用者的真實資料」
   - 回傳物件；錯誤處理比照 analyze-meal

4. 前端：在紀錄頁或我的頁加「生成本週運動菜單」按鈕，
   顯示 level / 主訓練表格式清單 / cautions（用 clay 色標出）

## 限制

- 不要生成需要專業器械或教練保護的動作（例：槓鈴深蹲 max、吊環）
- 不要給「疼痛就撐過去」之類的話
- 不要建議減重速度（那是醫療範圍）
- cautions 至少 2 條，且不能是罐頭句子
````

---

## Context 變數怎麼帶

注意上面第 3 點：**使用者資料是即時嵌入的**，不是寫死在 prompt 裡。

```ts
const prompt = `使用者資料（JSON）：
${JSON.stringify(safeProfile)}

請依上述資料生成 ${minutes} 分鐘、器材為 ${equipment} 的訓練菜單。`;
```

> 這就是「個人化」的真相：**prompt 本身不個人化，個人化的是裡面的資料**。
> 同一份 prompt，餵不同人的 JSON，就會生出不同菜單。
> 這也是為什麼第 6 堂課的「你的資料」那一步要存在資料庫裡。

### 安全提醒

絕對不要把使用者的**完整 profile**（含 email、id）整包丟給模型。
組一個「模型只需要知道的子集」：

```ts
const safeProfile = {
  age, gender, height, weight, goal, habits,
  equipment, minutes, history: history ?? "無",
};
```

---

## 驗收清單

- [ ] 初學者 + 無器材 + 20 分鐘 → 主訓練是自身體重，組數 ≤ 3
- [ ] 進階 + 啞鈴 + 45 分鐘 → 有重量動作，組數可以到 4-5
- [ ] 每份菜單都有 warmup 與 cooldown，不是空的
- [ ] `cautions` 至少 2 條，而且**針對這份菜單**（不是「請注意安全」）
- [ ] `nextStep` 有說下次怎麼加重，不是「繼續努力」
- [ ] 故意在 history 填「膝蓋痛」，菜單裡避開跳躍或深蹲類動作
- [ ] 故意填「高血壓未控制」，API 回「請先與醫師確認」，不給訓練內容
- [ ] 器材填「沒有」，所有動作都是自身體重或礦泉水瓶替代
- [ ] 醫療免責聲明還在 prompt 裡
- [ ] DevTools Network 裡看不到使用者 email 或 user id

---

## 卡關了？

| 狀況 | 原因 | 解法 |
|---|---|---|
| 菜單太重，初學者做不完 | 沒強調上限 | 「初學者組數上限 3、動作 4-5 個」要單獨一句 |
| cautions 是罐頭話 | prompt 沒要求針對性 | 「且不能是罐頭句子」要寫進限制 |
| 有傷史還是給深蹲 | 排除規則不夠明確 | 把傷史列進「先排除」清單 |
| 一直建議買器材 | 器材清單寫太硬 | 「器材沒有就換替代動作」 |
| 動作名稱是英文 | 沒要求中文 | `name.describe("動作名稱，中文")` |

---

## 下一步

運動有了，最後一塊是睡眠與回顧：
[07 睡眠與 Review Prompt](./07-睡眠與Review_Prompt.md)
