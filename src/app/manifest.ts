import type { MetadataRoute } from "next";

/**
 * PWA manifest（輸出成 /manifest.webmanifest）
 *
 * 【教學重點】「加到主畫面」要像 App，靠的就是這份檔案：
 *  - name / short_name：主畫面圖示下面的名字
 *  - display: "standalone"：打開時沒有瀏覽器網址列
 *  - icons：Android 用；iOS 讀 src/app/apple-icon.png
 * 推播與離線不在這裡，那是課後 Challenge 第 6 題的 service worker。
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "智慧健康分身",
    short_name: "健康分身",
    description: "拍照記錄飲食、AI 營養分析、運動與作息建議。",
    start_url: "/",
    display: "standalone",
    background_color: "#eef1ec",
    theme_color: "#4a6a52",
    lang: "zh-Hant",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
