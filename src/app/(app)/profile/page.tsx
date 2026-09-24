import { ProfileClient } from "@/components/app/ProfileClient";
import { loadState } from "@/lib/actions";

/**
 * 個人檔案頁（Server Component 外殼）
 *
 * 課堂重點：這一頁的資料就是 AI prompt 裡的「Context」。
 * 改一個習慣，下一輪 AI 建議就會不同——這就是「個人化」的原料。
 */
export default async function Page() {
  const state = await loadState();

  return (
    <div className="flex flex-1 flex-col">
      <ProfileClient profile={state.profile} />
    </div>
  );
}
