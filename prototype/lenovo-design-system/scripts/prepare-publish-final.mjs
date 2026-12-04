#!/usr/bin/env node
// 生成发布目录：沿用已压缩的 band 图片，只替换入口与新 bundle，
// 并把 bundle 中引用的 .jpg/.png 映射到发布目录里同名的 .webp/.avif 压缩文件。
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(projectRoot, "dist");
const finalRoot = path.join(projectRoot, "output/publish-dist-1020-final");

fs.copyFileSync(path.join(dist, "index.html"), path.join(finalRoot, "index.html"));
for (const file of fs.readdirSync(path.join(dist, "assets"))) {
  fs.copyFileSync(path.join(dist, "assets", file), path.join(finalRoot, "assets", file));
}
fs.copyFileSync(path.join(dist, "band-demo/index.html"), path.join(finalRoot, "band-demo/index.html"));

/* band-demo 的样式与脚本同名固定为 index-<hash>，两者必须同批替换：
   只换 JS 会让新类名落到旧 CSS 上，详情页退回旧排版。 */
const newBandAssets = path.join(dist, "band-demo/assets");
for (const file of fs.readdirSync(newBandAssets)) {
  if (!/^index-.*\.css$/.test(file)) continue;
  fs.copyFileSync(path.join(newBandAssets, file), path.join(finalRoot, "band-demo/assets", file));
}

const newAssets = path.join(dist, "band-demo/assets");
const publishedAssets = path.join(finalRoot, "band-demo/assets");
const bundleName = fs.readdirSync(newAssets).find((file) => /^index-.*\.js$/.test(file));
let bundle = fs.readFileSync(path.join(newAssets, bundleName), "utf8");
const publishedFiles = fs.readdirSync(publishedAssets);
const refs = [
  ...new Set([...bundle.matchAll(/new URL\(`([^`]+)`,\s*__BAND_ASSET_BASE__\)/g)].map((m) => m[1])),
];

let remapped = 0;
for (const ref of refs) {
  if (publishedFiles.includes(ref)) continue;
  const stem = ref.replace(/\.[^.]+$/, "");
  const candidates = publishedFiles.filter((file) => file.replace(/\.[^.]+$/, "") === stem);
  if (candidates.length !== 1) {
    throw new Error(`无法唯一映射资源 ${ref}: ${candidates.join(", ")}`);
  }
  bundle = bundle.split(`\`${ref}\``).join(`\`${candidates[0]}\``);
  remapped += 1;
}

const missing = refs.filter((ref) => {
  const stem = ref.replace(/\.[^.]+$/, "");
  return !publishedFiles.some((file) => file === ref || file.replace(/\.[^.]+$/, "") === stem);
});
if (missing.length) throw new Error(`发布目录缺少资源: ${missing.join(", ")}`);

fs.writeFileSync(path.join(publishedAssets, bundleName), bundle);
process.stdout.write(
  JSON.stringify({ bundle: bundleName, refs: refs.length, remapped, missing: 0 }) + "\n",
);
