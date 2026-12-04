#!/usr/bin/env node
// 一次性压缩 band-demo 的演示素材：把 png / jpg 转成 webp，把两个 OTF 中文字体转成 WOFF2。
//
// 为什么压缩：探索频道是嵌入页，卡片封面 / 壁纸 / 详情图共 195 张、原图 106MB，
// 全部由 import.meta.glob(mode='eager') 打进产物，仓库和 dist 都会同比膨胀。
// 卡片内实际展示宽度最大约 1600px（Pad 横屏 3 列），因此最长边 1600、质量 82
// 视觉上无损（实测 106MB → 约 14MB）。字体走 WOFF2 是无损的容器转换（6.6MB → 4.4MB）。
//
// 用法：node scripts/optimize-band-demo-assets.mjs
// 幂等：已经是 webp / woff2 的文件会跳过；输出反而更大时保留原文件并打印。

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const bandDir = path.join(projectRoot, "band-demo");
const assetDir = path.join(bandDir, "src", "assets");
const fontDir = path.join(assetDir, "fonts");

/* sharp 由宿主 devDependencies 提供；从项目根解析，保证在任意 cwd 下都能跑。 */
const require = createRequire(path.join(projectRoot, "package.json"));
const sharp = require("sharp");

const MAX_EDGE = 1600;
const QUALITY = 82;
const RASTER = /\.(png|jpe?g)$/i;
const OTFS = ["HYQiHei-55S-7.otf", "HYQiHei-70S-10.otf"];

const log = (message) => process.stdout.write(message + "\n");

function walk(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, acc);
    else acc.push(full);
  }
  return acc;
}

const files = walk(assetDir);
let rasterBefore = 0;
let rasterAfter = 0;
let converted = 0;
let skipped = 0;

for (const file of files) {
  if (!RASTER.test(file)) continue;
  const target = file.replace(/\.(png|jpe?g)$/i, ".webp");
  if (fs.existsSync(target)) {
    log("[skip] 已存在同名 webp：" + path.relative(projectRoot, target));
    skipped += 1;
    continue;
  }
  const before = fs.statSync(file).size;
  const meta = await sharp(file).metadata();
  const buffer = await sharp(file)
    .resize({
      width: Math.min(MAX_EDGE, meta.width || MAX_EDGE),
      height: MAX_EDGE,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: QUALITY })
    .toBuffer();
  if (buffer.length >= before) {
    log("[keep] 压缩后更大，保留原图：" + path.relative(projectRoot, file));
    skipped += 1;
    continue;
  }
  fs.writeFileSync(target, buffer);
  fs.unlinkSync(file);
  rasterBefore += before;
  rasterAfter += buffer.length;
  converted += 1;
}

log(
  "[raster] 转换 " + converted + " 张，" + skipped + " 张跳过；" +
    (rasterBefore / 1048576).toFixed(1) + "MB → " + (rasterAfter / 1048576).toFixed(1) + "MB",
);

/* 字体：WOFF2 是无损容器，字形与字重都不变；只作用于两个 6.6MB 的中文字体，
   D-DIN Exp Bold.ttf 只有 38KB，留原格式。 */
for (const name of OTFS) {
  const source = path.join(fontDir, name);
  const target = source.replace(/\.otf$/i, ".woff2");
  if (!fs.existsSync(source)) {
    log("[font] 跳过（已转换或缺失）：" + name);
    continue;
  }
  if (fs.existsSync(target)) {
    log("[font] 跳过（woff2 已存在）：" + path.basename(target));
    continue;
  }
  const before = fs.statSync(source).size;
  execFileSync(
    "python3",
    [
      "-c",
      [
        "import sys",
        "from fontTools.ttLib import TTFont",
        "font = TTFont(sys.argv[1])",
        "font.flavor = 'woff2'",
        "font.save(sys.argv[2])",
      ].join("\n"),
      source,
      target,
    ],
    { stdio: ["ignore", "ignore", "inherit"] },
  );
  const after = fs.statSync(target).size;
  if (after >= before) {
    fs.unlinkSync(target);
    log("[font] 转换后更大，保留 OTF：" + name);
    continue;
  }
  fs.unlinkSync(source);
  log("[font] " + name + " " + (before / 1048576).toFixed(1) + "MB → " + (after / 1048576).toFixed(1) + "MB");
}

