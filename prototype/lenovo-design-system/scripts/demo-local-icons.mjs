#!/usr/bin/env node
/* Demo 离线化：把 HTML 里指向线上 CDN 的图标落到包内 demo/assets/app-icons/，
 * 引用改成本地相对路径。AGENTS.md §8：Demo 必须能 file:// 直接打开，
 * 脚本、样式、矢量、遮罩及图片自包含，禁止依赖外部网络。
 *
 * 缓存放在 generated/demo-icon-cache/，同一张图只下载一次；
 * 落盘前压到 160px（Demo 里图标最大 56dp，160px 足够 3x）。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const REMOTE_IMAGE = /https?:\/\/[^"')\s]+\.(?:png|jpe?g|webp)/g;
const ICON_MAX_EDGE = "160";
const FONT_FACE_CSS = [
  '/* Demo 字体：与站点 src/styles.css 的 7 条 @font-face 同源，路径改为包内相对位置。 */',
  '@font-face{font-family:"DM Sans";src:url("./DM-Sans-400.woff2") format("woff2");font-weight:400;font-style:normal;font-display:swap}',
  '@font-face{font-family:"DM Sans";src:url("./DM-Sans-600.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}',
  '@font-face{font-family:"DM Mono";src:url("./DM-Mono-400.woff2") format("woff2");font-weight:400;font-style:normal;font-display:swap}',
  '/* 本地只有 400 / 500 两个 mono 字面，500 作为 600 档使用。 */',
  '@font-face{font-family:"DM Mono";src:url("./DM-Mono-500.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}',
  '@font-face{font-family:"HYQiHei";src:url("./HYQiHei-55S-7.woff2") format("woff2");font-weight:400;font-style:normal;font-display:swap}',
  '@font-face{font-family:"HYQiHei";src:url("./HYQiHei-70S-10.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}',
  '@font-face{font-family:"D-DIN Exp";src:url("./D-DIN-Exp-Bold.woff2") format("woff2");font-weight:600;font-style:normal;font-display:swap}',
  '',
].join("\n");
/* 随包只复制 @font-face 实际引用到的字体，避免 demo 里再出现 500 / 700 字面。 */
const DEMO_FONT_FILES = [...FONT_FACE_CSS.matchAll(/url\("\.\/([^"]+)"\)/g)].map((match) => match[1]);

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

const cacheName = (url) =>
  crypto.createHash("sha1").update(url).digest("hex").slice(0, 12) +
  (url.match(/\.(png|jpe?g|webp)$/i) || [, ".png"])[0].toLowerCase().replace(/^jpeg$/, "jpg");

async function ensureCached(url, cacheDir) {
  fs.mkdirSync(cacheDir, { recursive: true });
  const target = path.join(cacheDir, cacheName(url));
  if (fs.existsSync(target)) return target;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Demo 图标下载失败 " + url + "（HTTP " + response.status + "）");
  const raw = Buffer.from(await response.arrayBuffer());
  const temp = target + ".tmp";
  fs.writeFileSync(temp, raw);
  execFileSync("sips", ["-Z", ICON_MAX_EDGE, temp, "--out", target], { stdio: "ignore" });
  fs.rmSync(temp, { force: true });
  return target;
}

/* 把某个包 demo/ 下的外链图标落盘并改写引用；没有外链时原样返回。 */
export async function localizePackageDemo(packageDir, cacheDir) {
  const demoRoot = path.join(packageDir, "demo");
  if (!fs.existsSync(demoRoot)) return { assets: 0 };
  const htmlFiles = walk(demoRoot).filter((file) => file.endsWith(".html"));
  const urls = new Set();
  for (const file of htmlFiles) {
    for (const match of fs.readFileSync(file, "utf8").matchAll(REMOTE_IMAGE)) urls.add(match[0]);
  }
  if (urls.size === 0) return { assets: 0 };

  const assetDir = path.join(demoRoot, "assets", "app-icons");
  fs.mkdirSync(assetDir, { recursive: true });
  const mapping = new Map();
  for (const url of urls) {
    const cached = await ensureCached(url, cacheDir);
    const name = path.basename(cached);
    fs.copyFileSync(cached, path.join(assetDir, name));
    mapping.set(url, "./assets/app-icons/" + name);
  }
  for (const file of htmlFiles) {
    const text = fs.readFileSync(file, "utf8");
    let next = text;
    for (const [url, local] of mapping) next = next.split(url).join(local);
    if (next !== text) fs.writeFileSync(file, next);
  }
  return { assets: mapping.size };
}

/* 清单必须列出包内全部文件；落盘图标后按实际内容重算一次。 */
/* Demo 字体随包：把 public/fonts 的 9 个 woff2 复制到 demo/assets/fonts/，
   并注入一份相对路径的 @font-face 样式，保证离线打开不掉字型。 */
export function localizeDemoFonts(packageDir, fontsDir) {
  const demoRoot = path.join(packageDir, "demo");
  if (!fs.existsSync(demoRoot)) return { fonts: 0 };
  const htmlFiles = walk(demoRoot).filter((file) => file.endsWith(".html"));
  if (htmlFiles.length === 0) return { fonts: 0 };
  const targetDir = path.join(demoRoot, "assets", "fonts");
  fs.mkdirSync(targetDir, { recursive: true });
  let copied = 0;
  for (const file of DEMO_FONT_FILES) {
    const source = path.join(fontsDir, file);
    if (!fs.existsSync(source)) throw new Error("Demo 字体缺失 " + file);
    fs.copyFileSync(source, path.join(targetDir, file));
    copied += 1;
  }
  fs.writeFileSync(path.join(targetDir, "fonts.css"), FONT_FACE_CSS);
  /* 组件 Demo 的 app.css 里保留了站点原 @font-face，路径是 ../fonts/ 或 /fonts/，
     包内并不存在，改指到随包的 demo/assets/fonts/。 */
  for (const css of walk(demoRoot).filter((file) => file.endsWith(".css"))) {
    if (css === path.join(targetDir, "fonts.css")) continue;
    const text = fs.readFileSync(css, "utf8");
    const next = text
      .replace(/url\((["']?)(?:\.\.\/|\/)fonts\//g, (match, quote) => `url(${quote}./assets/fonts/`);
    if (next !== text) fs.writeFileSync(css, next);
  }
  for (const file of htmlFiles) {
    const html = fs.readFileSync(file, "utf8");
    if (html.includes("assets/fonts/fonts.css")) continue;
    const link = '<link rel="stylesheet" href="./assets/fonts/fonts.css" />';
    const head = html.match(/[ \t]*<link rel="stylesheet"[^>]*>/);
    const next = head
      ? html.replace(head[0], link + "\n  " + head[0].trim())
      : html.replace("</head>", "  " + link + "\n</head>");
    fs.writeFileSync(file, next);
  }
  return { fonts: copied };
}

/* Demo CSS 里还有 url() 指向包外（站点 ../fonts、../device-preview，或未随包的
   icons/figma 子目录）。逐个解析：能找到源文件就复制到 demo/assets/local/ 并改写，
   保证解压后不出现缺图。 */
export function localizeDemoCssAssets(packageDir, projectRoot) {
  const demoRoot = path.join(packageDir, "demo");
  if (!fs.existsSync(demoRoot)) return { fixed: 0 };
  const targetDir = path.join(demoRoot, "assets", "local");
  const candidatesFor = (ref) => {
    const name = path.basename(ref);
    return [
      path.join(projectRoot, ref),
      path.join(projectRoot, "public", ref.replace(/^\.\//, "")),
      path.join(projectRoot, "icons", "figma", name),
      path.join(projectRoot, "public", "icons", "figma", name),
    ];
  };
  let fixed = 0;
  for (const css of walk(demoRoot).filter((file) => file.endsWith(".css"))) {
    const text = fs.readFileSync(css, "utf8");
    const next = text.replace(/url\(\s*(["']?)([^"')]+)\1\s*\)/g, (whole, quote, ref) => {
      if (/^(data:|https?:|#)/.test(ref)) return whole;
      const bare = ref.split("#")[0].split("?")[0];
      if (fs.existsSync(path.resolve(path.dirname(css), bare))) return whole;
      const found = candidatesFor(bare).find((candidate) => fs.existsSync(candidate));
      if (!found) return whole;
      fs.mkdirSync(targetDir, { recursive: true });
      const name = path.basename(found);
      fs.copyFileSync(found, path.join(targetDir, name));
      fixed += 1;
      const depth = path.relative(demoRoot, path.dirname(css)).split(path.sep).filter(Boolean).length;
      const prefix = depth ? "../".repeat(depth) : "./";
      return `url(${quote}${prefix}assets/local/${name}${quote})`;
    });
    if (next !== text) fs.writeFileSync(css, next);
  }
  return { fixed };
}

export function refreshManifestFiles(packageDir) {
  const manifestFile = path.join(packageDir, "DELIVERY_MANIFEST.json");
  if (!fs.existsSync(manifestFile)) return false;
  const manifest = JSON.parse(fs.readFileSync(manifestFile, "utf8"));
  manifest.files = walk(packageDir)
    .map((file) => path.relative(packageDir, file).split(path.sep).join("/"))
    .sort();
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2) + "\n");
  return true;
}

/* 内容变了就重新打包，避免 zip 里还是改写前的 HTML。 */
export function rezipPackage(parentDir, folderName) {
  const zipFile = path.join(parentDir, folderName + ".zip");
  fs.rmSync(zipFile, { force: true });
  execFileSync("zip", ["-qr", folderName + ".zip", folderName], { cwd: parentDir });
  return zipFile;
}

