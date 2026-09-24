/**
 * 分頁切換時的骨架畫面
 *
 * 【教學重點】每一頁都要先到 Supabase 讀資料，伺服器回應前畫面如果完全不動，
 * 使用者會以為「按了沒反應」。有了 loading.tsx，點下 TabBar 的瞬間就換成骨架，
 * TabBar 本身在 layout 裡不會重畫，資料到了再把內容換進來。
 */
export default function Loading() {
  return (
    <div className="flex flex-1 flex-col gap-4 px-5 pt-6" aria-busy="true" aria-label="載入中">
      <div className="h-7 w-32 animate-pulse rounded-lg bg-muted" />
      <div className="card-surface h-40 animate-pulse" />
      <div className="card-surface h-24 animate-pulse" />
      <div className="card-surface h-24 animate-pulse" />
    </div>
  );
}
