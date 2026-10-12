/**
 * 圖片壓縮工具（瀏覽器端）
 *
 * 【教學重點】為什麼要壓縮？
 *  一張 4032×3024 的手機原圖是 4-6MB，直接存會：
 *   - 拖慢上傳、吃 Storage 流量
 *  縮到最長邊 900px、JPEG q=0.8，視覺幾乎一樣，檔案只剩 100-300KB。
 *  這是「在使用者按送出之前，先幫他把資料弄小」的典型例子。
 */
const MAX_SIDE = 900;
const QUALITY = 0.8;

/**
 * 截圖上的字比餐點細，縮太小 AI 會讀錯數字，所以截圖用 maxSide = 1600。
 */
export const downscaleToDataUrl = (file: File, maxSide = MAX_SIDE): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      try {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement("canvas");
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        const ctx = c.getContext("2d");
        if (!ctx) {
          URL.revokeObjectURL(url);
          return reject(new Error("no 2d context"));
        }
        ctx.drawImage(img, 0, 0, c.width, c.height);
        URL.revokeObjectURL(url);
        resolve(c.toDataURL("image/jpeg", QUALITY));
      } catch (err) {
        URL.revokeObjectURL(url);
        reject(err);
      }
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("image decode failed"));
    };
    img.src = url;
  });

/** data URL → File，上傳 Storage 時要用 File 型別 */
export const dataUrlToFile = (dataUrl: string, filename: string): File => {
  const [meta, base64] = dataUrl.split(",");
  const mime = /data:(.*?);/.exec(meta)?.[1] ?? "image/jpeg";
  const bytes = atob(base64);
  const arr = new Uint8Array(bytes.length);
  for (let i = 0; i < bytes.length; i++) arr[i] = bytes.charCodeAt(i);
  return new File([arr], filename, { type: mime });
};
