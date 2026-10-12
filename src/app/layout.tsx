import type { Metadata, Viewport } from "next";
import { Manrope, Fraunces, Noto_Sans_TC, Noto_Serif_TC } from "next/font/google";
import "./globals.css";

/*
 * 字體系統：
 *   --font-sans    Manrope（英文／數字）＋ Noto Sans TC（中文）
 *   --font-display Fraunces（襯線，數字與標題）＋ Noto Serif TC（中文襯線）
 * next/font 會自動把字體檔下載到本地、產生 CSS variable，不再需要 <link> 到 Google。
 */
const manrope = Manrope({
  variable: "--font-manrope",
  subsets: ["latin"],
  display: "swap",
});

const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const notoSansTC = Noto_Sans_TC({
  variable: "--font-noto-sans-tc",
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
});

const notoSerifTC = Noto_Serif_TC({
  variable: "--font-noto-serif-tc",
  subsets: ["latin"],
  weight: ["400", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "智慧健康分身｜專屬 AI 營養・運動・作息顧問",
  description:
    "用 Vibe Coding 打包你的健康教練：拍照記錄飲食、AI 營養分析、運動與作息建議。",
  // iOS「加入主畫面」後全螢幕開啟、圖示下方顯示的名字（Android 讀 manifest.ts）
  appleWebApp: { capable: true, title: "健康分身", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#eef1ec",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="zh-Hant"
      className={`${manrope.variable} ${fraunces.variable} ${notoSansTC.variable} ${notoSerifTC.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
