import { CaptureClient } from "@/components/app/CaptureClient";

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
export default function Page() {
  return (
    <div className="flex flex-1 flex-col">
      <CaptureClient />
    </div>
  );
}
