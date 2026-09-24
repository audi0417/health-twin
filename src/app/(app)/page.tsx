import { DailySummary } from "@/components/app/DailySummary";
import { loadState } from "@/lib/actions";
import { buildSuggestions } from "@/lib/suggestions";

/**
 * 首頁（Server Component）
 *
 * 課堂版本演進：
 *  B2：讀 mock 種子資料 → 畫面已完整，但重整會還原（還沒接資料庫）
 *  C4：改讀 Supabase；沒登入時 fallback 回 demo cookie，並顯示「Demo 資料模式」
 *  D4：建議改優先呼叫 AI；沒 AI key 時 fallback 回 buildSuggestions 規則版
 *
 * 為什麼首頁的建議還是先用規則版，不直接打 /api/review？
 *  首頁要求「秒開」。AI 建議放 ReviewCard 那種 client 元件背景載入就好，
 *  首頁如果也等 AI，TTV 會被模型速度綁住。
 *  課堂討論：哪些數字必須即時、哪些建議可以等三秒？
 */
export default async function Page() {
  const { state, source } = await loadState();
  const suggestions = buildSuggestions(state);

  return (
    <div className="flex flex-1 flex-col">
      {source === "demo" && (
        <div className="mx-5 mt-4 rounded-xl bg-clay/10 px-3 py-2 text-[11px] font-medium text-clay">
          Demo 資料模式：尚未登入或尚未連上 Supabase，重新整理後會還原。
        </div>
      )}
      <DailySummary state={state} suggestions={suggestions} source="rule" />
    </div>
  );
}
