import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { getModel, MissingAiKeyError } from "@/lib/ai";
import { SleepReadSchema, WorkoutReadSchema } from "@/lib/schemas/screenshot";
import { READ_SLEEP_SYSTEM, READ_WORKOUT_SYSTEM } from "@/lib/prompts/read-screenshot";

/**
 * POST /api/read-screenshot
 *
 * body: { image: data URL, kind: "workout" | "sleep" }
 *
 * 讀運動（4-1）或睡眠（4-3）截圖上的數字，回給前端預填表單。
 * 跟 /api/analyze-meal 一樣：這支只讀不存，存檔由使用者確認後按「儲存」。
 */
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

const KINDS = {
  workout: {
    schema: WorkoutReadSchema,
    system: READ_WORKOUT_SYSTEM,
    ask: "請讀出這張運動截圖的數字。",
  },
  sleep: { schema: SleepReadSchema, system: READ_SLEEP_SYSTEM, ask: "請讀出這張睡眠截圖的數字。" },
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
    return NextResponse.json({ error: "圖片太大，請先壓縮" }, { status: 413 });
  }

  const { schema, system, ask } = KINDS[kind];
  try {
    const { object } = await generateObject({
      model: getModel(),
      schema,
      system,
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: ask },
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
    console.error("[read-screenshot] 辨識失敗", err instanceof Error ? err.name : err);
    return NextResponse.json({ error: "AI 讀取失敗，請先手動填寫" }, { status: 500 });
  }
}
