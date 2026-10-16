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

/** YYYY-MM-DD 加減 n 天（用當地日期算，不受時區影響） */
export const addDays = (key: string, n: number): string => {
  const [y, m, d] = key.split("-").map(Number);
  return dateKey(new Date(y, m - 1, d + n));
};

/** 0 = 週日 … 6 = 週六 */
const weekdayOf = (key: string): number => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d).getDay();
};

/** 這一週的週一（台灣習慣一週從週一開始、週日結束） */
export const weekStartOf = (key: string): string => addDays(key, -((weekdayOf(key) + 6) % 7));

/** 從 start 到 end（含頭尾）的每一天，由舊到新 */
export const daysBetween = (start: string, end: string): string[] => {
  const out: string[] = [];
  for (let d = start; d <= end; d = addDays(d, 1)) out.push(d);
  return out;
};

/**
 * 每週回顧要看「哪一週」（4-4）
 *
 * 一週只產生一次、產生後存起來：
 *  - 週日：這一週剛走完，回顧這一週（週一到今天）
 *  - 週一到週六：這週還沒走完，看的是上一週（已經存好的那份）
 */
export const weeklyReviewTarget = (today: string): { weekStart: string; weekEnd: string } => {
  const thisMonday = weekStartOf(today);
  const weekStart = weekdayOf(today) === 0 ? thisMonday : addDays(thisMonday, -7);
  return { weekStart, weekEnd: addDays(weekStart, 6) };
};

/** 前端傳來的「今天」：格式對、而且跟伺服器的日期差不到一天才採用（時區最多差一天） */
export const parseClientToday = (value: string | null, serverToday = dateKey()): string => {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return serverToday;
  const ok = [addDays(serverToday, -1), serverToday, addDays(serverToday, 1)].includes(value);
  return ok ? value : serverToday;
};
