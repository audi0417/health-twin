import type { ReactNode } from "react";
import { TabBar } from "@/components/app/TabBar";

/**
 * App 路由群組 (app) 的共用外框：430px 手機殼 ＋ 底部 TabBar。
 *
 * 課程示範重點：
 *  - 用「路由群組」(app) 把「有 TabBar 的頁面」跟「沒有 TabBar 的頁面」
 *    （登入頁、登出後的導引頁）分開，兩種版型共用同一個 root layout，
 *    因為 <html>/<body> 只能有一份。
 *  - max-w-[430px]：讓桌面瀏覽器看起來也像手機 App，而不是被拉寬的網頁。
 *  - 外層用 grid 讓 TabBar 的 sticky bottom-0 只在手機殼「裡面」生效。
 */
export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[430px] flex-col border-x border-border bg-background">
      <main className="flex flex-1 flex-col">{children}</main>
      <TabBar />
    </div>
  );
}
