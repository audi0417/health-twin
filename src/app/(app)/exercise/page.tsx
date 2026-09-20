import { ExerciseClient } from "@/components/app/ExerciseClient";

/**
 * 運動顧問頁（Server Component 外殼）
 *
 * 這頁本身不讀資料——疲勞指標（近 3 天睡眠）在 API route 裡讀，
 * 這裡只負責把表單與結果渲染出來。職責分離。
 */
export default function Page() {
  return (
    <div className="flex flex-1 flex-col">
      <ExerciseClient />
    </div>
  );
}
