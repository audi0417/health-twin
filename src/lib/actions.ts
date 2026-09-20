"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import type { DailyLog, MealRecord, Profile } from "@/lib/types";
import type { SupabaseClient } from "@supabase/supabase-js";
import { seedState } from "@/lib/mock-data";
import { dateKey } from "@/lib/date";

/**
 * 資料寫入動作（Server Actions）
 *
 * 為什麼用 Server Action 而不是 fetch /api/...？
 *  1. 不用自己寫 endpoint 跟打 JWT，Supabase SSR 的 cookie 自己會帶。
 *  2. 回呼 revalidatePath 讓畫面立刻拿到新資料，不用自己管快取。
 *  3. API key 與 service-role key 永遠不出現在瀏覽器——
 *     這是「為什麼 key 不能放在 NEXT_PUBLIC_」的活教材。
 *
 * 還沒接資料庫（Stage B）時：所有動作只更新 in-memory 種子資料，
 * 因此「重新整理會還原」——這正是 Stage C 要解決的問題。
 */

const DEMO_COOKIE = "health-twin-demo-v1";

type SeedState = ReturnType<typeof seedState>;

/** 把 demo 資料存在 cookie，讓 Stage B 也有「暫存」效果可示範 */
async function loadDemoState(): Promise<SeedState> {
  const jar = await cookies();
  const raw = jar.get(DEMO_COOKIE)?.value;
  if (raw) {
    try {
      return JSON.parse(raw) as SeedState;
    } catch {
      /* cookie 損壞就重置 */
    }
  }
  return seedState();
}

async function saveDemoState(state: SeedState): Promise<void> {
  const jar = await cookies();
  jar.set(DEMO_COOKIE, JSON.stringify(state), {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 7,
    path: "/",
  });
}

const isSupabaseConfigured = (): boolean =>
  Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

/**
 * 把照片傳到 Supabase Storage，回傳可公開讀取的路徑。
 *
 * 【教學重點】為什麼不直接把 data URL 存進資料庫的 text 欄位？
 *  - 一張壓縮過的圖約 100-300KB，存成 text 會讓資料庫查詢變慢
 *  - Storage 的 RLS 與資料表的 RLS 是分開設定的，分開存才能分開管
 *  - demo 模式（沒接 Supabase）時這函式不會被呼叫，照片留在 data URL
 *
 * 【安全】路徑一定要包含 user_id，而且設成只有自己能讀。
 * 這裡的 bucket 是「公開讀取」沒錯，但路徑裡有 user_id，
 * Supabase Storage 的 RLS policy 會擋住別人列舉你的資料夾。
 *
 * 上傳失敗時回 null，不丟錯——照片是附屬品，
 * 不該因為它上傳失敗就讓整筆餐點紀錄存不進去。
 */
async function uploadMealPhoto(
  supabase: SupabaseClient,
  userId: string,
  dataUrl: string,
): Promise<string | null> {
  try {
    const { dataUrlToFile } = await import("@/lib/image");
    const path = `${userId}/meals/${dateKey()}-${Date.now()}.jpg`;
    const file = dataUrlToFile(dataUrl, path.split("/").pop()!);

    const { error } = await supabase.storage
      .from("meal-photos")
      .upload(path, file, { contentType: file.type, upsert: false });

    if (error) return null;

    // 拿到可公開讀取的 URL，存進資料庫的是「路徑」不是圖片本身
    const { data } = supabase.storage.from("meal-photos").getPublicUrl(path);
    return data.publicUrl;
  } catch {
    return null;
  }
}

export async function addMeal(input: Omit<MealRecord, "id">) {
  "use server";
  if (isSupabaseConfigured()) {
    const { getSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      // 照片有 data URL 才上傳 Storage；上傳成功就改存公開路徑
      const photoPath = input.photo
        ? (await uploadMealPhoto(supabase, user.id, input.photo)) ?? input.photo
        : null;

      await supabase.from("meals").insert({
        user_id: user.id,
        date: input.date,
        time: input.time,
        type: input.type,
        name: input.name,
        calories: input.calories,
        protein: input.protein,
        photo: photoPath,
        note: input.note ?? null,
      });
      revalidatePath("/");
      revalidatePath("/records");
      revalidatePath("/stats");
      return;
    }
  }

  // Demo 模式：暫存進 cookie
  const state = await loadDemoState();
  await saveDemoState({
    ...state,
    meals: [
      { ...input, id: `demo-${Date.now()}` },
      ...state.meals,
    ],
  });
  revalidatePath("/");
  revalidatePath("/records");
  revalidatePath("/stats");
}

export async function removeMeal(id: string) {
  "use server";
  if (isSupabaseConfigured()) {
    const { getSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("meals").delete().eq("id", id).eq("user_id", user.id);
      revalidatePath("/");
      revalidatePath("/records");
      revalidatePath("/stats");
      return;
    }
  }

  const state = await loadDemoState();
  await saveDemoState({ ...state, meals: state.meals.filter((m) => m.id !== id) });
  revalidatePath("/");
  revalidatePath("/records");
  revalidatePath("/stats");
}

export async function upsertLog(log: DailyLog) {
  "use server";
  if (isSupabaseConfigured()) {
    const { getSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("daily_logs").upsert(
        {
          user_id: user.id,
          date: log.date,
          water: log.water,
          steps: log.steps,
          sleep: log.sleep,
        },
        { onConflict: "user_id,date" },
      );
      revalidatePath("/");
      revalidatePath("/records");
      revalidatePath("/stats");
      return;
    }
  }

  const state = await loadDemoState();
  await saveDemoState({
    ...state,
    logs: [log, ...state.logs.filter((l) => l.date !== log.date)],
  });
  revalidatePath("/");
  revalidatePath("/records");
  revalidatePath("/stats");
}

export async function updateProfile(patch: Partial<Profile>) {
  "use server";
  if (isSupabaseConfigured()) {
    const { getSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase.from("profiles").update(patch).eq("id", user.id);
      revalidatePath("/");
      revalidatePath("/profile");
      revalidatePath("/records");
      revalidatePath("/stats");
      return;
    }
  }

  const state = await loadDemoState();
  await saveDemoState({ ...state, profile: { ...state.profile, ...patch } });
  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/records");
  revalidatePath("/stats");
}

/** 供頁面讀資料用：有 DB client 且已登入 → DB；不然 → demo cookie 種子資料 */
export async function loadState(): Promise<{
  state: SeedState;
  source: "db" | "demo";
}> {
  if (isSupabaseConfigured()) {
    const { getSupabaseServer } = await import("@/lib/supabase/server");
    const supabase = await getSupabaseServer();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const [meals, logs, profiles] = await Promise.all([
        supabase.from("meals").select("*").order("date", { ascending: false }),
        supabase.from("daily_logs").select("*"),
        supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
      ]);
      if (meals.data && logs.data && profiles.data) {
        return {
          state: {
            profile: profiles.data as Profile,
            meals: meals.data as MealRecord[],
            logs: logs.data as DailyLog[],
          },
          source: "db",
        };
      }
    }
  }

  const state = await loadDemoState();
  return { state, source: "demo" };
}
