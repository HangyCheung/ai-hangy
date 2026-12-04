#!/usr/bin/env node
// 把 generated/ 复制进 dist/，让 `npm run preview`（vite preview）也能提供
// 「预览 Demo」「下载资源包」等站点根路径资源。
//
// 背景：页面里的 Demo（/generated/list-demo/…）、资源包 ZIP
// (/generated/packages/*.zip)、包内 demo 与 Android 资源都挂在 /generated/… 下。
// 开发服务器（vite dev / python http.server 指向项目根）能直接读到真实目录，
// 但 `vite build` 只会把 public/ 拷进 dist/，因此生产预览会 404。
// 这里在 vite build 之后补齐同一个目录，保证 dev 与 dist 行为一致。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(projectRoot, "generated");
const targetDir = path.join(projectRoot, "dist", "generated");

if (!fs.existsSync(sourceDir)) {
  console.error("generated/ 不存在，请先运行 npm run build:tokens");
  process.exit(1);
}

const countFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) =>
      total + (entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1),
    0,
  );

fs.rmSync(targetDir, { recursive: true, force: true });
fs.cpSync(sourceDir, targetDir, { recursive: true });

const total = countFiles(targetDir);
process.stdout.write("Copied generated/ -> dist/generated (" + total + " files)\n");

