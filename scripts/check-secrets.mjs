#!/usr/bin/env node
/**
 * check-secrets.mjs
 *
 * 【教學重點】這支腳本不是「給老師用的安全掃描」——
 * 它是讓學員在交作業／部署前，自己先檢查自己有沒有把鑰匙外流。
 *
 * 三個檢查：
 *  1. 程式碼裡有沒有出現「真的」API Key（不是 sk-... 這種範本佔位符）
 *  2. 有沒有把敏感變數標成 NEXT_PUBLIC_（anon key 除外，它本來就公開）
 *  3. .env.local 有沒有被 git 追蹤到
 *
 * 使用：pnpm check-secrets
 * 退出碼：0 = 乾淨，1 = 有問題（列出來）
 */
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import process from "node:process";

const ROOT = process.cwd();

// 有值才算「真的鑰匙」的 pattern。範本佔位符（sk-...、YOUR-PROJECT）不算。
const SECRET_PATTERNS = [
  { name: "OpenAI API Key", re: /sk-[A-Za-z0-9]{20,}/ },
  { name: "Anthropic API Key", re: /sk-ant-[A-Za-z0-9-]{20,}/ },
  { name: "Google API Key", re: /AIza[A-Za-z0-9_-]{30,}/ },
  { name: "Supabase service_role JWT", re: /eyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/ },
  { name: "Supabase secret key", re: /sb_secret_[A-Za-z0-9_-]{20,}/ },
  { name: "Supabase 連線字串（含密碼）", re: /postgres:\/\/[^:\s]+:[^@\s]+@/ },
];

// 這些變數「可以」是 NEXT_PUBLIC_；anon key 本來就設計成公開的
const PUBLIC_OK = new Set([
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", // Vercel × Supabase 整合寫入的名字
]);

// 嚴格禁止出現在 NEXT_PUBLIC_ 的敏感字眼
const SENSITIVE_WORDS = [
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "SUPABASE_SERVICE_ROLE",
  "SERVICE_ROLE",
  "SUPABASE_SECRET_KEY", // 整合寫入的新版 service_role
];

let problems = [];
let checked = 0;

/** 掃單一檔案內容 */
function scanFile(file, content) {
  checked += 1;
  for (const { name, re } of SECRET_PATTERNS) {
    if (re.test(content)) {
      problems.push(`🚨 ${file}：看起來包含真的 ${name}（不是範本佔位符）`);
    }
  }
}

/** 掃所有被 git 追蹤的檔案（不掃 .gitignore 裡的東西） */
function trackedFiles() {
  try {
    return execSync("git ls-files", { cwd: ROOT, encoding: "utf8" })
      .split("\n")
      .filter((f) => f.length > 0);
  } catch {
    // 不是 git repo：退回掃 src 與 docs
    return [
      ...listAll(path.join(ROOT, "src")),
      ...listAll(path.join(ROOT, "docs")),
    ];
  }
}

function listAll(dir) {
  let out = [];
  try {
    for (const entry of execSync(`ls -1 "${dir}"`, { encoding: "utf8" }).split("\n").filter(Boolean)) {
      const full = path.join(dir, entry);
      try {
        if (readFileSync(full).length >= 0 && entry.endsWith(".md")) out.push(full);
        else if (!entry.includes(".")) out = out.concat(listAll(full));
      } catch { /* 跳過目錄與二進位 */ }
    }
  } catch { /* 目錄不存在 */ }
  return out;
}

// ── 1. 掃程式碼與文件 ──────────────────────────────
for (const rel of trackedFiles()) {
  const full = path.join(ROOT, rel);
  // 只掃文字：程式碼、文件、設定
  if (!/\.(ts|tsx|js|mjs|json|md|css|sh|sql|yml|yaml)$/.test(rel)) continue;
  let content;
  try {
    content = readFileSync(full, "utf8");
  } catch {
    continue;
  }
  scanFile(rel, content);

  // 敏感變數被標成 NEXT_PUBLIC_
  for (const word of SENSITIVE_WORDS) {
    if (new RegExp(`NEXT_PUBLIC_.*${word}`).test(content)) {
      problems.push(
        `🚨 ${rel}：把 ${word} 標成 NEXT_PUBLIC_——這會被打包進瀏覽器，所有人都看得到`,
      );
    }
  }
}

// ── 2. .env 檔有沒有被 git 追蹤 ──────────────────────
const envFiles = [".env", ".env.local", ".env.production", ".env.development"];
for (const f of envFiles) {
  let isTracked = false;
  try {
    const out = execSync(`git ls-files --error-unmatch "${f}"`, {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    });
    isTracked = out.trim().length > 0;
  } catch {
    isTracked = false;
  }
  if (isTracked) {
    problems.push(`🚨 ${f} 被 git 追蹤了！請 git rm --cached "${f}" 並加進 .gitignore`);
  }
}

// ── 3. 確認 .env.example 裡的敏感變數沒有 NEXT_PUBLIC_ 前綴 ──
try {
  const example = readFileSync(path.join(ROOT, ".env.example"), "utf8");
  for (const line of example.split("\n")) {
    const key = line.split("=")[0]?.trim();
    if (!key || key.startsWith("#")) continue;
    if (key.startsWith("NEXT_PUBLIC_") && !PUBLIC_OK.has(key)) {
      problems.push(`🚨 .env.example：${key} 不該是 NEXT_PUBLIC_`);
    }
  }
} catch {
  problems.push("⚠️ 找不到 .env.example（複製 .env.example 應該要存在）");
}

// ── 報告 ──────────────────────────────────────────
console.log(`\n🔍 掃描完成：${checked} 個檔案\n`);

if (problems.length === 0) {
  console.log("✅ 沒有發現外流的鑰匙。可以 commit / 部署。\n");
  process.exit(0);
}

console.log(`❌ 發現 ${problems.length} 個問題：\n`);
for (const p of problems) console.log(`  ${p}\n`);
console.log("修正後再跑一次：pnpm check-secrets\n");
process.exit(1);
