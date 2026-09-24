import { RecordsClient } from "@/components/app/RecordsClient";
import { ReviewCard } from "@/components/app/ReviewCard";
import { loadState } from "@/lib/actions";

/**
 * 紀錄頁（Server Component 外殼）
 *
 * 課堂重點：讀資料在 server 做完再傳給 client 元件，
 * 所以畫面上看到的數字永遠是「最新的」——revalidatePath 會清掉快取。
 *
 * 頁面下方放本週回顧：這一頁看的是「歷史」，回顧看的也是歷史，
 * 比起放在數據頁更順。
 */
export default async function Page() {
  const { state, source } = await loadState();

  return (
    <div className="flex flex-1 flex-col">
      {source === "demo" && (
        <div className="mx-5 mt-3 rounded-xl bg-clay/10 px-3 py-2 text-[11px] font-medium text-clay">
          Demo 資料模式：尚未登入或尚未連上 Supabase，重新整理後會還原。
        </div>
      )}
      <RecordsClient state={state} />
      <ReviewCard range="weekly" />
    </div>
  );
}
