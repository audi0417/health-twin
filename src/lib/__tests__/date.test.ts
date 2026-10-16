/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { addDays, daysBetween, parseClientToday, weekStartOf, weeklyReviewTarget } from "@/lib/date";

// 2026-10-12 是週一、2026-10-18 是週日
describe("weeklyReviewTarget（每週回顧看哪一週）", () => {
  it("週日打開：回顧這一週（週一到今天）", () => {
    expect(weeklyReviewTarget("2026-10-18")).toEqual({ weekStart: "2026-10-12", weekEnd: "2026-10-18" });
  });

  it("週一打開：這週才剛開始，看上一週", () => {
    expect(weeklyReviewTarget("2026-10-12")).toEqual({ weekStart: "2026-10-05", weekEnd: "2026-10-11" });
  });

  it("週六打開：這週還沒走完，一樣看上一週", () => {
    expect(weeklyReviewTarget("2026-10-17")).toEqual({ weekStart: "2026-10-05", weekEnd: "2026-10-11" });
  });

  it("跨月、跨年也算得對", () => {
    expect(weeklyReviewTarget("2027-01-03")).toEqual({ weekStart: "2026-12-28", weekEnd: "2027-01-03" });
    expect(weekStartOf("2026-11-01")).toBe("2026-10-26");
  });
});

describe("日期工具", () => {
  it("addDays 跨月", () => {
    expect(addDays("2026-10-31", 1)).toBe("2026-11-01");
    expect(addDays("2026-03-01", -1)).toBe("2026-02-28");
  });

  it("daysBetween 含頭尾", () => {
    expect(daysBetween("2026-10-12", "2026-10-14")).toEqual(["2026-10-12", "2026-10-13", "2026-10-14"]);
  });
});

describe("parseClientToday（伺服器在 UTC，台灣早上 8 點前會差一天）", () => {
  it("差一天以內就用瀏覽器傳來的日期", () => {
    expect(parseClientToday("2026-10-18", "2026-10-17")).toBe("2026-10-18");
  });

  it("格式不對或差太多就用伺服器的日期，不讓人亂指定", () => {
    expect(parseClientToday("2026-10-25", "2026-10-17")).toBe("2026-10-17");
    expect(parseClientToday("hello", "2026-10-17")).toBe("2026-10-17");
    expect(parseClientToday(null, "2026-10-17")).toBe("2026-10-17");
  });
});
