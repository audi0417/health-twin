/* @vitest-environment node */
import { describe, expect, it } from "vitest";
import { reviewFingerprint } from "@/lib/review-cache";

describe("reviewFingerprint（今日回顧要不要重新產生）", () => {
  it("資料一樣，指紋一樣：直接用存好的回顧，不叫 AI", () => {
    expect(reviewFingerprint("飲水 1200 ml")).toBe(reviewFingerprint("飲水 1200 ml"));
  });

  it("多喝一杯水，指紋就變：重新產生", () => {
    expect(reviewFingerprint("飲水 1200 ml")).not.toBe(reviewFingerprint("飲水 1450 ml"));
  });
});
