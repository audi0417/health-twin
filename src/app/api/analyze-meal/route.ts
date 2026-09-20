import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { MealRecognitionSchema, MEAL_TYPES } from "@/lib/schemas/meal";
import { ANALYZE_MEAL_SYSTEM } from "@/lib/prompts/analyze-meal";

/**
 * POST /api/analyze-meal
 *
 * 收一張餐點照片（data URL），回傳辨識結果給前端預填表單。
 *
 * 【教學重點】
 *  - 照片以 multimodal content part 送給模型（文字 + 圖片一起）
 *  - generateObject 強迫輸出符合 schema 的 JSON
 *  - 沒設 Key → 503 + needsKey，前端顯示提示，不讓流程中斷
 *  - 錯誤訊息絕對不能包含 API Key（所以錯誤一律只回固定文案）
 *
 * 這支 API 本身不存資料——存是前端按「儲存」之後，
 * 透過 addMeal Server Action 做的。職責分離。
 */

// 圖片可能很大，不要被快取、也不要在 build 時預先跑
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8MB，模型上限通常在 20MB，這裡更保守

export async function POST(request: Request) {
  let body: { image?: string; type?: string };

  try {
    body = (await request.json()) as { image?: string; type?: string };
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const { image, type } = body;

  if (!image || !image.startsWith("data:image/")) {
    return NextResponse.json({ error: "需要 data:image/ 格式的圖片" }, { status: 400 });
  }

  // 粗估大小：base64 長度 * 0.75
  const approxBytes = Math.round(image.length * 0.75);
  if (approxBytes > MAX_IMAGE_BYTES) {
    return NextResponse.json(
      { error: "圖片太大，請先壓縮（前端應已壓到 900px 內）" },
      { status: 413 },
    );
  }

  // 使用者指定的餐別，只當 hint；schema 裡的 enum 不變
  const typeHint =
    type && (MEAL_TYPES as readonly string[]).includes(type) ? type : undefined;

  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: MealRecognitionSchema,
      system: ANALYZE_MEAL_SYSTEM,
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              text:
                "請辨識這一餐，估計熱量與蛋白質，並判斷用餐情境。" +
                (typeHint ? `使用者指定的餐別是「${typeHint}」。` : ""),
            },
            { type: "image", image },
          ],
        },
      ],
    });

    return NextResponse.json(object);
  } catch (err) {
    // 缺 Key：這是可預期的、前端要處理的狀態
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json(
        { error: "尚未設定 AI 金鑰", needsKey: true },
        { status: 503 },
      );
    }

    // 其他錯誤：只回固定文案，不回傳 stack trace（可能含 Key）
    console.error("[analyze-meal] 辨識失敗", err instanceof Error ? err.name : err);
    return NextResponse.json(
      { error: "AI 辨識失敗，請稍後再試，或先手動填寫" },
      { status: 500 },
    );
  }
}
