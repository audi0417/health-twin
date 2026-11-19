"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AppState, DailyLog, ExerciseLog, MealRecord, Profile } from "@/lib/types";
import type { SupabaseClient, User } from "@supabase/supabase-js";
import { dateKey } from "@/lib/date";
import { addToLog, type LogDelta } from "@/lib/daily-log";
import { validateWorkout, type WorkoutInput } from "@/lib/exercise";
import { logFromRow, type DailyLogRow } from "@/lib/sleep";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { getSupabaseServer } from "@/lib/supabase/server";
import { profileFromRow, profilePatchToRow, type ProfileRow } from "@/lib/profile-row";

/**
 * 資料讀寫（Server Actions）
 *
 * 為什麼用 Server Action 而不是 fetch /api/...？
 *  1. 不用自己寫 endpoint 跟打 JWT，Supabase SSR 的 cookie 自己會帶。
 *  2. 回呼 revalidatePath 讓畫面立刻拿到新資料，不用自己管快取。
 *  3. API key 與 service-role key 永遠不出現在瀏覽器——
 *     這是「為什麼 key 不能放在 NEXT_PUBLIC_」的活教材。
 *
 * 所有資料都在 Supabase：沒設定就導到 /setup，沒登入就導到 /login。
 * 不會退回任何假資料——畫面上的每個數字都是你自己的紀錄。
 */

/** 已登入的 Supabase client；沒設定或沒登入就導走 */
async function requireUser(): Promise<{ supabase: SupabaseClient; user: User }> {
  if (!isSupabaseConfigured()) redirect("/setup");
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  return { supabase, user };
}

function refresh(...paths: string[]) {
  for (const path of ["/", "/records", "/stats", ...paths]) revalidatePath(path);
}

/**
 * 把照片傳到 Supabase Storage，回傳可公開讀取的路徑。
 *
 * 【教學重點】為什麼不直接把 data URL 存進資料庫的 text 欄位？
 *  - 一張壓縮過的圖約 100-300KB，存成 text 會讓資料庫查詢變慢
 *  - Storage 的 RLS 與資料表的 RLS 是分開設定的，分開存才能分開管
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
  const { supabase, user } = await requireUser();

  // 照片有 data URL 才上傳 Storage；上傳成功就改存公開路徑
  const photoPath = input.photo
    ? ((await uploadMealPhoto(supabase, user.id, input.photo)) ?? input.photo)
    : null;

  const { error } = await supabase.from("meals").insert({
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
  if (error) throw new Error(`餐點存檔失敗：${error.message}`);
  refresh();
}

export async function removeMeal(id: string) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("meals").delete().eq("id", id).eq("user_id", user.id);
  if (error) throw new Error(`刪除餐點失敗：${error.message}`);
  refresh();
}

export async function upsertLog(log: DailyLog) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("daily_logs").upsert(
    {
      user_id: user.id,
      date: log.date,
      water: log.water,
      steps: log.steps,
      sleep: log.sleep,
    },
    { onConflict: "user_id,date" },
  );
  if (error) throw new Error(`生活紀錄存檔失敗：${error.message}`);
  refresh();
}

/** 記一筆飲水或步數：讀出當天那列、累加、再存回去 */
export async function addLogEntry(date: string, delta: LogDelta) {
  const { supabase, user } = await requireUser();
  const { data, error: readError } = await supabase
    .from("daily_logs")
    .select("date, water, steps, sleep")
    .eq("user_id", user.id)
    .eq("date", date)
    .maybeSingle();
  if (readError) throw new Error(`讀取生活紀錄失敗：${readError.message}`);
  await upsertLog(addToLog((data as DailyLog | null) ?? undefined, date, delta));
}

export type SleepEntry = Pick<
  DailyLog,
  "sleep" | "bedTime" | "wakeTime" | "sleepQuality" | "energy"
>;

/**
 * 存一晚的睡眠（4-3）。只寫睡眠相關欄位，同一天的飲水、步數不會被蓋掉。
 */
export async function saveSleep(date: string, entry: SleepEntry) {
  if (!(entry.sleep >= 0 && entry.sleep <= 16)) throw new Error("睡眠時數要在 0～16 之間");
  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("daily_logs").upsert(
    {
      user_id: user.id,
      date,
      sleep: entry.sleep,
      bed_time: entry.bedTime ?? null,
      wake_time: entry.wakeTime ?? null,
      sleep_quality: entry.sleepQuality ?? null,
      energy: entry.energy ?? null,
    },
    { onConflict: "user_id,date" },
  );
  if (error) throw new Error(`睡眠紀錄存檔失敗：${error.message}`);
  refresh();
}

/**
 * 記一筆運動（4-1）。步數同時累加到當天的 daily_logs，
 * 首頁的「今天走了幾步」才不會因為改用運動紀錄而斷掉。
 */
export async function addExercise(input: WorkoutInput) {
  const problem = validateWorkout(input);
  if (problem) throw new Error(problem);

  const { supabase, user } = await requireUser();
  const { error } = await supabase.from("exercise_logs").insert({ user_id: user.id, ...input });
  if (error) throw new Error(`運動紀錄存檔失敗：${error.message}`);
  if (input.steps > 0) await addLogEntry(input.date, { steps: input.steps });
  refresh("/exercise");
}

// 還沒在 Supabase 跑 002_exercise.sql 時，PostgREST 回的「找不到這張表」
const MISSING_TABLE = new Set(["PGRST205", "42P01"]);

export async function updateProfile(patch: Partial<Profile>) {
  const { supabase, user } = await requireUser();
  const { error } = await supabase
    .from("profiles")
    .update(profilePatchToRow(patch))
    .eq("id", user.id);
  if (error) throw new Error(`個人檔案存檔失敗：${error.message}`);
  refresh("/profile");
}

/** 供頁面與 API 讀資料：只讀已登入使用者自己的資料（RLS 保證） */
export async function loadState(): Promise<AppState> {
  const { supabase, user } = await requireUser();
  const [meals, logs, profile, exercises] = await Promise.all([
    supabase.from("meals").select("*").order("date", { ascending: false }),
    supabase.from("daily_logs").select("*"),
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("exercise_logs").select("id, date, kind, minutes, steps, calories"),
  ]);

  // 沒跑 002 只代表還沒有運動紀錄，其他頁面照常可用；其他錯誤（例如 RLS）照樣報出來
  const exerciseMissing = exercises.error && MISSING_TABLE.has(exercises.error.code);
  const failed =
    meals.error ?? logs.error ?? profile.error ?? (exerciseMissing ? null : exercises.error);
  if (failed) throw new Error(`讀取資料失敗：${failed.message}`);
  if (!profile.data) {
    throw new Error(
      "找不到這個帳號的個人檔案。請確認 001_init.sql 的 on_auth_user_created trigger 有建立，再重新建一次帳號。",
    );
  }

  return {
    profile: profileFromRow(profile.data as ProfileRow),
    meals: meals.data as MealRecord[],
    logs: (logs.data as DailyLogRow[]).map(logFromRow),
    exercises: exerciseMissing ? [] : (exercises.data as ExerciseLog[]),
  };
}
