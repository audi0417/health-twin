/* @vitest-environment node */
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// Supabase 免費專案 7 天沒活動會暫停；Vercel Hobby 的 cron 一天最多跑一次，
// 排程寫得比這更頻繁，部署會直接失敗。
const vercel = JSON.parse(readFileSync("vercel.json", "utf8"));
const cron = vercel.crons?.find((c: { path: string }) => c.path === "/api/keepalive");

describe("防休眠排程", () => {
  it("vercel.json 有排程呼叫 /api/keepalive", () => {
    expect(cron).toBeDefined();
  });

  it("排程指到的 route 真的存在", () => {
    expect(existsSync("src/app/api/keepalive/route.ts")).toBe(true);
  });

  it("一天只跑一次（固定分、時），符合 Vercel Hobby 限制", () => {
    const [minute, hour, dom] = cron.schedule.split(" ");
    expect([minute, hour, dom]).toEqual([
      expect.stringMatching(/^\d+$/),
      expect.stringMatching(/^\d+$/),
      "*",
    ]);
  });
});
