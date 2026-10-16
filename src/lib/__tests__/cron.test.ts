/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { isCronAuthorized } from "@/lib/cron";

describe("isCronAuthorized", () => {
  it("有設 CRON_SECRET 時，Vercel 帶來的 Bearer 對得上才放行", () => {
    expect(isCronAuthorized("Bearer s3cret", "s3cret")).toBe(true);
  });

  it("有設 CRON_SECRET 時，沒帶或帶錯都擋掉", () => {
    expect(isCronAuthorized(null, "s3cret")).toBe(false);
    expect(isCronAuthorized("Bearer wrong", "s3cret")).toBe(false);
    expect(isCronAuthorized("s3cret", "s3cret")).toBe(false);
  });

  it("沒設 CRON_SECRET 時放行（喚醒沒有副作用）", () => {
    expect(isCronAuthorized(null, undefined)).toBe(true);
    expect(isCronAuthorized(null, "")).toBe(true);
  });
});
