import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { SleepScreenshotSchema, WorkoutScreenshotSchema } from "@/lib/schemas/screenshot";
import { SLEEP_SCREENSHOT_SYSTEM, WORKOUT_SCREENSHOT_SYSTEM } from "@/lib/prompts/screenshot";

/**
 * POST /api/analyze-screenshot
 *
 * body: { image: dataURL, kind: "workout" | "sleep" }
 *
 * 【教學重點】跟 /api/analyze-meal 幾乎一樣——同一套「照片 → 結構化資料 → 預填」，
 * 只換了 schema 和 prompt。學會一次，運動、睡眠、血壓計都能照抄。
 * 這支一樣不存資料，存是使用者按「儲存」之後的 Server Action。
 */

export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const TASKS = {
  workout: {
    schema: WorkoutScreenshotSchema,
    system: WORKOUT_SCREENSHOT_SYSTEM,
    ask: "請讀出這張運動紀錄截圖上的運動種類、時間、步數與消耗熱量。",
  },
  sleep: {
    schema: SleepScreenshotSchema,
    system: SLEEP_SCREENSHOT_SYSTEM,
    ask: "請讀出這張睡眠紀錄截圖上的入睡時間、起床時間與總睡眠時數。",
  },
} as const;

export async function POST(request: Request) {
  let body: { image?: string; kind?: string };
  try {
    body = (await request.json()) as { image?: string; kind?: string };
  } catch {
    return NextResponse.json({ error: "請求格式錯誤" }, { status: 400 });
  }

  const { image, kind } = body;
  if (kind !== "workout" && kind !== "sleep") {
    return NextResponse.json({ error: "kind 只能是 workout 或 sleep" }, { status: 400 });
  }
  if (!image || !image.startsWith("data:image/")) {
    return NextResponse.json({ error: "需要 data:image/ 格式的圖片" }, { status: 400 });
  }
  if (Math.round(image.length * 0.75) > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "圖片太大，請換一張" }, { status: 413 });
  }

  const task = TASKS[kind];
  try {
    const { object } = await generateObject({
      model: getModel(),
      schema: task.schema,
      system: task.system,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: task.ask },
            { type: "image", image },
          ],
        },
      ],
    });
    return NextResponse.json(object);
  } catch (err) {
    if (err instanceof MissingAiKeyError) {
      return NextResponse.json({ error: "尚未設定 AI 金鑰", needsKey: true }, { status: 503 });
    }
    // 只回固定文案，不回 stack trace（可能含 Key）
    console.error("[analyze-screenshot] 讀取失敗", err instanceof Error ? err.name : err);
    return NextResponse.json({ error: "截圖讀取失敗，請稍後再試，或先手動填寫" }, { status: 500 });
  }
}
