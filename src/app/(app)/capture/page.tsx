import { CaptureClient } from "@/components/app/CaptureClient";
import { loadState } from "@/lib/actions";

/**
 * 拍照頁（Server Component 外殼）
 *
 * 課堂演進：
 *  B4：拍照/選圖 → 壓縮 → 手動填表 → 儲存（AI 尚未接上）
 *  D3：拍照 → POST /api/analyze-meal（多模態）→ 預填表單 → 使用者確認 → 儲存
 *
 * 「使用者確認」這一步是本課程的核心價值觀：
 * AI 幫你把格子填好，但按下儲存的是人——責任歸屬清楚。
 */
export default async function Page() {
  // 睡眠一天一筆：記過的那天要把舊資料帶出來改，所以要先讀紀錄
  const { logs } = await loadState();
  return (
    <div className="flex flex-1 flex-col">
      <CaptureClient logs={logs} />
    </div>
  );
}
