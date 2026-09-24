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
export default async function Page({ searchParams }: PageProps<"/records">) {
  const [state, { new: openNew }] = await Promise.all([loadState(), searchParams]);

  return (
    <div className="flex flex-1 flex-col">
      {/* 首頁「上傳紀錄」連到 /records?new=1：一進來就打開上傳 sheet */}
      <RecordsClient state={state} defaultOpen={openNew === "1"} />
      <ReviewCard range="weekly" />
    </div>
  );
}
