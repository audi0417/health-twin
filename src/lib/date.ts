/**
 * 日期工具：只用「日期字串 YYYY-MM-DD」，不在型別裡用 Date 物件。
 * 原因：Date 序列化成 JSON 會變字串、跨時區會錯一天，教學上直接用字串最單純。
 */
export const dateKey = (d = new Date()): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const daysAgoKey = (n: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return dateKey(d);
};

/** 最近 n 天（含今天）的日期陣列，由舊到新，畫折線圖時直接 map */
export const lastNDays = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => daysAgoKey(n - 1 - i));

/** YYYY-MM-DD → M/D（週報表用） */
export const shortDate = (key: string): string => {
  const [, m, d] = key.split("-");
  return `${Number(m)}/${Number(d)}`;
};

/** YYYY-MM-DD → 星期幾，統計頁的 X 軸標籤 */
export const weekdayZh = (key: string): string => {
  const [, m, d] = key.split("-");
  const date = new Date(Number(key.slice(0, 4)), Number(m) - 1, Number(d));
  return ["日", "一", "二", "三", "四", "五", "六"][date.getDay()];
};
