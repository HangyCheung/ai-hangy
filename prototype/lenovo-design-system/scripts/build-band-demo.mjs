#!/usr/bin/env node
// 构建探索频道嵌入页：band-demo/ → public/band-demo。
//
// 这个页面以前是另一个仓库（Cursor/二期改版）做好的 band demo，靠 public/band-demo
// 符号链接 + 跨仓库 vite build 同步进来；现在源码就放在本仓库 band-demo/ 下，
// 产物仍然落在 public/band-demo —— 这样 dev 由 Vite 的 publicDir 原样提供，
// build 时随 public 一起拷进 dist/band-demo，再交给 fix-band-demo-entry.mjs 补前缀。
//
// 用法：
//   npm run build:band-demo   一次性构建并校验产物
//   npm run dev:band-demo     监听源码变化持续重建（dev 时由 scripts/dev.mjs 启动）

import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bandDir = path.join(projectRoot, "band-demo");
const outDir = path.join(projectRoot, "public", "band-demo");
const entry = path.join(outDir, "index.html");
const watch = process.argv.includes("--watch");

const log = (message) => process.stdout.write(message + "\n");
const fail = (message) => {
  process.stderr.write("[band-demo] " + message + "\n");
  process.exit(1);
};

/* 旧布局留下的符号链接指向已冻结的二期仓库 dist：不清掉的话，构建会把产物写回那个仓库。 */
function clearLegacyLink() {
  let stat;
  try {
    stat = fs.lstatSync(outDir);
  } catch {
    return;
  }
  if (!stat.isSymbolicLink()) return;
  const target = fs.readlinkSync(outDir);
  fs.unlinkSync(outDir);
  log("[band-demo] 已移除指向旧仓库的符号链接：" + target);
}

/* 产物校验：入口存在，且打包脚本里有 ?embed=1 的嵌入逻辑，否则真机预览会拿到一版空白页。 */
function verify() {
  if (!fs.existsSync(entry)) fail("构建产物缺少 public/band-demo/index.html");
  const html = fs.readFileSync(entry, "utf8");
  const asset = html.match(/assets\/index-[A-Za-z0-9_-]+\.js/);
  if (!asset) fail("入口 HTML 里没找到打包脚本，构建可能不完整。");
  const bundle = fs.readFileSync(path.join(outDir, asset[0]), "utf8");
  if (!bundle.includes("embed")) {
    fail("产物里没有 embed 支持（?embed=1 逻辑缺失），真机预览的探索频道会空白。");
  }
  const size = fs.readdirSync(outDir).length;
  log("[band-demo] 产物就绪：public/band-demo（入口 " + asset[0] + "，目录 " + size + " 项）");
}

if (!fs.existsSync(path.join(bandDir, "index.html"))) fail("缺少 band-demo/index.html，源码没搬全。");

const viteBin = path.join(projectRoot, "node_modules", ".bin", "vite");
if (!fs.existsSync(viteBin)) fail("找不到本地 vite，先在本项目根目录 npm install。");

clearLegacyLink();

if (watch) {
  const child = spawn(viteBin, ["build", "--watch"], {
    cwd: bandDir,
    stdio: "inherit",
    /* 让 vite.config.ts 知道这是监听构建：不清空 public/band-demo，避免重建瞬间读到空目录。 */
    env: { ...process.env, BAND_DEMO_WATCH: "1" },
  });
  child.on("exit", (code) => process.exit(code ?? 0));
  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
} else {
  const startedAt = Date.now();
  execFileSync(viteBin, ["build"], { cwd: bandDir, stdio: ["ignore", "inherit", "inherit"] });
  verify();
  log("[band-demo] 构建耗时 " + ((Date.now() - startedAt) / 1000).toFixed(1) + "s");
}

