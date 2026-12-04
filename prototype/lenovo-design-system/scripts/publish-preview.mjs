#!/usr/bin/env node
/**
 * 一键发布真机预览到妙搭（同一个链接，覆盖发布）。
 *
 * 用法：npm run publish:preview
 *
 * 做四件事：
 *   1. 重建 band-demo / tokens / 真机预览 / vite 产物（不走 build:featured-modules，
 *      交付包与真机预览无关，且该步骤目前会因新模块缺 xmlSpec 中断）；
 *   2. 组发布目录：剔除组件页专用产物，保留 generated/data（minigames.json 必需）；
 *   3. 压图 / 字体子集 / 改写子路径 / 注入 __PREVIEW_ONLY__，并检查包体 ≤20MB；
 *   4. 调 lark-cli 覆盖发布到 app_17f2dkv1ge0，输出访问链接。
 *
 * 依赖：python3（Pillow、fontTools）、lark-cli（用户身份已授权）。
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PROJECT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP_ID = "app_17f2dkv1ge0";
const LIMIT_BYTES = 20 * 1024 * 1024;

const run = (command, args, extraEnv = {}) => {
  process.stdout.write("\n$ " + [command, ...args].join(" ") + "\n");
  execFileSync(command, args, {
    cwd: PROJECT,
    stdio: "inherit",
    env: { ...process.env, ...extraEnv },
  });
};

const npm = (script) =>
  run(process.platform === "win32" ? "npm.cmd" : "npm", ["run", script]);
const node = (script, ...args) => run(process.execPath, [script, ...args]);
const python = (script, ...args) => run("python3", [script, ...args]);

const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 12);
const outDir = path.join(PROJECT, "output", "publish-" + stamp);
/* lark-cli 只接受工作目录内的相对路径，统一用它。 */
const outRel = path.relative(PROJECT, outDir);

process.stdout.write("== 1/4 重建产物 ==\n");
npm("build:band-demo");
npm("build:tokens");
npm("build:preview");
run(process.platform === "win32" ? "npx.cmd" : "npx", ["vite", "build"]);
node("scripts/fix-band-demo-entry.mjs");
node("scripts/copy-generated-to-dist.mjs");

process.stdout.write("\n== 2/4 组发布目录：" + outRel + " ==\n");
run("rsync", [
  "-a",
  "dist/",
  outRel + "/",
  "--exclude",
  "generated/packages",
  "--exclude",
  "generated/card-groups-source",
  "--exclude",
  "generated/play-packages",
  "--exclude",
  "generated/figma-app-icons",
  "--exclude",
  "generated/featured-*",
  "--exclude",
  "generated/play-modules-demo",
]);

fs.rmSync(path.join(outDir, "card-groups"), { recursive: true, force: true });
for (const dir of ["list-demo", "card-groups-demo", "specs", "styles", "android"]) {
  fs.rmSync(path.join(outDir, "generated", dir), { recursive: true, force: true });
}
const previewDir = path.join(outDir, "generated", "device-preview");
for (const file of fs.readdirSync(previewDir)) {
  if (file.endsWith(".html")) fs.rmSync(path.join(previewDir, file), { force: true });
}

process.stdout.write("\n== 3/4 压图 / 字体 / 路径 ==\n");
python("scripts/compress-preview-assets.py", "--root", outDir, "--json");
python("scripts/optimize-publish-images.py", path.join(outDir, "band-demo/assets"), "800", "40");
python("scripts/optimize-publish-images.py", path.join(outDir, "banner"), "900", "50");
python("scripts/optimize-publish-images.py", path.join(outDir, "device-preview"), "700", "50");
python("scripts/optimize-publish-images.py", path.join(outDir, "shortage-demo"), "700", "50");
python("scripts/optimize-publish-images.py", path.join(outDir, "generated/device-preview/media/apps"), "256", "55");
python("scripts/optimize-publish-images.py", path.join(outDir, "generated/device-preview/media/games"), "256", "55");
python("scripts/convert-shots-to-avif.py", outDir, "320", "18");
/* PNG 转 WebP：妙搭 tar.gz ≤20MB，预览素材以 PNG 为主；转换同时改写包内引用，
   外链 URL 与同名多份的图片不动。 */
python("scripts/convert-png-to-webp.py", outDir, "82");
python("scripts/subset-publish-fonts.py", outDir);
node("scripts/rewrite-publish-paths.mjs", outDir);

const indexPath = path.join(outDir, "index.html");
let indexHtml = fs.readFileSync(indexPath, "utf8");
if (!indexHtml.includes("__PREVIEW_ONLY__")) {
  indexHtml = indexHtml.replace(
    '<script type="module"',
    '<script>window.__PREVIEW_ONLY__ = true;</script>\n    <script type="module"',
  );
  fs.writeFileSync(indexPath, indexHtml);
}

const tarball = path.join(PROJECT, "output", ".publish-check.tgz");
run("tar", ["czf", tarball, "-C", outDir, "."]);
const size = fs.statSync(tarball).size;
fs.rmSync(tarball, { force: true });
process.stdout.write(
  "包体 " + (size / 1024 / 1024).toFixed(2) + "MB（限制 20MB）\n",
);
if (size > LIMIT_BYTES) {
  process.stderr.write("包体超限，已停止发布；请先调低压图质量或再裁剪资源。\n");
  process.exit(1);
}

process.stdout.write("\n== 4/4 发布到妙搭 ==\n");
run("lark-cli", [
  "apps",
  "+html-publish",
  "--app-id",
  APP_ID,
  "--path",
  outRel,
  "--as",
  "user",
]);
process.stdout.write("\n发布完成：https://fcw63oyllq.feishu.link/app/" + APP_ID + "\n");
