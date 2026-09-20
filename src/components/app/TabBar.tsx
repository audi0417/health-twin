"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, NotebookText, Camera, BarChart3, CircleUser } from "lucide-react";

/**
 * 底部 5 分頁列：首頁／紀錄／拍照／數據／我的，中間拍照鈕浮起來（FAB）。
 *
 * 課程示範重點：
 *  1. 「active 狀態」不寫死，而是用 usePathname() 讀當前網址自動算出來。
 *  2. 路由清單只寫一次（tabs 陣列），新增分頁只要加一行；這就是「資料驅動 UI」。
 *  3. 底部留白用 max(1rem, env(safe-area-inset-bottom))，iPhone 劉海機種的
 *     Home Indicator 就不會蓋到按鈕。
 */

const tabs = [
  { href: "/", label: "首頁", Icon: Home },
  { href: "/records", label: "紀錄", Icon: NotebookText },
  { href: "/capture", label: "拍照", Icon: Camera, center: true },
  { href: "/stats", label: "數據", Icon: BarChart3 },
  { href: "/profile", label: "我的", Icon: CircleUser },
] as const;

export function TabBar() {
  const pathname = usePathname();

  return (
    <nav className="sticky bottom-0 z-20 border-t border-border bg-background/95 px-2 pb-[max(1rem,env(safe-area-inset-bottom))] pt-2 backdrop-blur">
      <div className="grid grid-cols-5 items-end">
        {tabs.map(({ href, label, Icon, ...rest }) => {
          // 首頁要用精確比對（exact），否則 /records 也會被當成命中 "/"
          const active = href === "/" ? pathname === "/" : pathname.startsWith(href);

          return "center" in rest ? (
            <Link key={href} href={href} className="-mt-6 flex flex-col items-center">
              <span className="grid size-14 place-items-center rounded-full bg-primary text-primary-foreground ring-4 ring-background transition-transform active:scale-95">
                <Icon className="size-6" strokeWidth={2.2} />
              </span>
              <span className="mt-1 text-[10px] font-semibold text-primary">{label}</span>
            </Link>
          ) : (
            <Link
              key={href}
              href={href}
              aria-current={active ? "page" : undefined}
              className={
                active
                  ? "flex flex-col items-center gap-1 py-1 text-primary"
                  : "flex flex-col items-center gap-1 py-1 text-muted-foreground"
              }
            >
              <Icon className="size-5" strokeWidth={2} />
              <span className="text-[10px] font-medium">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
