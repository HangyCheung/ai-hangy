#!/usr/bin/env node
/*
 * 把交付契约写进每个交付包。
 *
 * 产出（每个 generated/packages/<id>/ 下）：
 *   verify/verify.mjs        校验器本体，离线可跑，无依赖
 *   verify/guardrail.json    token / 资源白名单 + 变体清单
 *   verify/baseline.json     公共层文件指纹（冻结）
 *   AGENT_CONTRACT.md        给研发侧 Agent 的短契约，含提交命令
 *
 * 设计侧出包时执行一次；研发侧每次提交前执行 verify。
 */
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const packagesDir = path.join(root, "generated", "packages");
const baseDir = path.join(root, "generated", "android");
const verifier = path.join(__dirname, "verify-delivery.mjs");

/* 冻结哪些公共层：基础变量 + 组件布局 + drawable。
 * 只读范围就是「研发不该动的那一层」。 */
const FROZEN_ROOTS = ["base-colors", "color", "public-control-colors", "components", "drawable", "responsive"];

const packages = fs
  .readdirSync(packagesDir, { withFileTypes: true })
  .filter((e) => e.isDirectory() && fs.existsSync(path.join(packagesDir, e.name, "spec.json")))
  .map((e) => e.name)
  .sort();

const summary = [];
for (const id of packages) {
  const pkgDir = path.join(packagesDir, id);
  const verifyDir = path.join(pkgDir, "verify");
  fs.mkdirSync(verifyDir, { recursive: true });
  fs.copyFileSync(verifier, path.join(verifyDir, "verify.mjs"));
  try {
    execFileSync(
      process.execPath,
      [verifier, "--from-package", pkgDir, "--base", baseDir,
        "--write-contract", path.join(verifyDir, "guardrail.json"),
        "--write-agent-contract", path.join(pkgDir, "AGENT_CONTRACT.md")],
      { stdio: "pipe" },
    );
    const androidDir = path.join(pkgDir, "android");
    if (!fs.existsSync(androidDir)) {
      summary.push([id, "无 android/ 目录，仅 token 契约"]);
      continue;
    }
    execFileSync(
      process.execPath,
      [verifier, "--write-frozen", androidDir,
        "--out", path.join(verifyDir, "baseline.json"),
        "--root", "android", "--only", ...FROZEN_ROOTS],
      { stdio: "pipe" },
    );
    const frozen = JSON.parse(fs.readFileSync(path.join(verifyDir, "baseline.json"), "utf8"));
    summary.push([id, Object.keys(frozen.files).length]);
  } catch (error) {
    process.stderr.write(`失败 ${id}: ${error.message}\n`);
    process.exitCode = 1;
  }
}

process.stdout.write(`已写入 ${summary.length} 个交付包\n`);
for (const [id, count] of summary) {
  process.stdout.write(`  ${id.padEnd(28)} ${typeof count === "number" ? `冻结 ${count} 个公共文件` : count}\n`);
}
