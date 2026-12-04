#!/usr/bin/env node
// 真机预览生成器。
//
// 目的：把「真机预览」需要的整屏页面在构建期从同一份登记数据里生成出来，
// 让组件一改、预览跟着变，且不给运行期增加任何负担。
//
// 三条来源约束（对应 AGENTS.md「组件变量必须来自本站」）：
//   1. 屏数据只引用 src/screens/index.js，槽位白名单与组件 key 来自
//      src/layout-rules.js 与 src/component-registry.js，缺 key 直接失败退出。
//   2. 壳层尺寸从 generated/packages/<组件>/spec.json 解析（resolveShell），
//      不在这里写死任何像素。
//   3. 组件本体一律渲染 src/main.jsx 导出的真实站点组件（device-preview.jsx 里做），
//      这里只负责编排与产出，不另写一份实现。
//
// 产物：
//   generated/device-preview/device-preview.css        （59 个产物共用一份，唯一）
//   generated/device-preview/<屏>--<画板>.html          （每屏 × 每画板一个静态页）
//   generated/device-preview/index.json                 （产物清单，供页面层读取）
//
// stdout 输出一行 JSON 供调用方解析。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(projectRoot, "generated", "device-preview");
const packagesDir = path.join(projectRoot, "generated", "packages");
const dataDir = path.join(outDir, "data");

const importLocal = (rel) => import(pathToFileURL(path.join(projectRoot, rel)).href);
const readText = (rel) => fs.readFileSync(path.join(projectRoot, rel), "utf8");

// ---- 1) 读取登记数据（纯数据模块，Node 可直接 import）----
const registry = await importLocal("src/component-registry.js");
const layout = await importLocal("src/layout-rules.js");
const screensModule = await importLocal("src/screens/index.js");

const { FRAMES, resolveShell, validateScreen } = layout;
const { SCREENS } = screensModule;

// ---- 2) 从组件交付包解析壳层尺寸（不写死像素）----
const specs = {};
for (const name of fs.readdirSync(packagesDir)) {
  const specPath = path.join(packagesDir, name, "spec.json");
  if (!fs.existsSync(specPath)) continue;
  try {
    specs[name] = JSON.parse(fs.readFileSync(specPath, "utf8"));
  } catch (error) {
    process.stderr.write("spec.json 解析失败: " + name + " / " + error.message + "\n");
  }
}

// 已登记组件 key 集合 = 导航登记的组件 + 全部带 spec.json 的交付包
// （list 的四个子元素是独立交付包，不在导航编号里，但同样是站点既有组件）。
const knownKeys = new Set([...Object.keys(registry.componentNumbers), ...Object.keys(specs)]);

const shellMetrics = {};
const errors = [];
for (const kind of ["phone", "pad"]) {
  const resolved = resolveShell(kind, specs);
  shellMetrics[kind] = resolved.metrics;
  for (const missing of resolved.missing) errors.push("壳层缺失 " + kind + ": " + missing);
}

// ---- 3) 构建期校验：屏数据只能引用已登记槽位与组件 key ----
for (const screen of SCREENS) {
  for (const error of validateScreen(screen, knownKeys)) errors.push(error);
}
if (errors.length > 0) {
  process.stderr.write(JSON.stringify({ ok: false, errors }, null, 2) + "\n");
  process.exit(1);
}

// ---- 4) 内容数据池：优先用 Apple 官方取数产物，缺失则回退站点数据源 ----
/* 池的字段归一与浏览器层共用同一份实现（layout-rules.js 的 normalizePool）。
   两边各写一份映射时，SSR 归档产物与页面里的预览会读到不同字段（历史上就出现过
   SSR 侧只有 desc、页面侧只有 description，详情页简介在归档里是空的）。 */
const readApplePool = (file) => {
  const full = path.join(dataDir, file);
  if (!fs.existsSync(full)) return null;
  const json = JSON.parse(fs.readFileSync(full, "utf8"));
  const list = Array.isArray(json.apps) ? json.apps : [];
  return layout.normalizePool(list);
};

const mapStationRecord = (record, index) => ({
  id: record.packageName || "station-" + index,
  name: record.appName || "应用",
  iconUrl: record.iconUrl || "",
  tagline: record.intro || "",
  desc: record.description || "",
  category: record.category || "",
  rating: 0,
  screenshots: { phone: [], pad: [] },
});

const loadPool = () => {
  let app = readApplePool("apps.json");
  let game = readApplePool("games.json");
  let source = "apple";
  if (!app || !game) {
    source = "station-fallback";
    const stationFile = path.join(projectRoot, "generated", "data", "accessory-apps.json");
    const station = JSON.parse(fs.readFileSync(stationFile, "utf8"));
    const mapped = (station.records || []).map(mapStationRecord);
    if (!app) app = mapped;
    if (!game) game = mapped.slice(0, 20);
  }
  /* 小游戏池与 #app-data 同源：generated/data/minigames.json（Figma 4343:27231）。
     该文件由 build-tokens.mjs 生成，缺失时降级为空池，不阻断构建。 */
  const minigameFile = path.join(projectRoot, "generated", "data", "minigames.json");
  const minigame = fs.existsSync(minigameFile)
    ? layout.normalizePool(
        (JSON.parse(fs.readFileSync(minigameFile, "utf8")).records || []).map(
          mapStationRecord,
        ),
      )
    : [];
  return { app, game, minigame, source };
};

const pool = loadPool();

// ---- 5) 单一共享样式：tokens + card-gradients + styles + content-modules + device-preview ----
// styles.css 顶部有两行 @import：一行是 Google Fonts（保留，提到最前），
// 一行是 generated/tokens.css（本文件已直接内联，去掉避免重复请求）。
// 按行取走文件开头的 @import（不能用正则按分号切：Google Fonts 的 URL 里本身带分号）。
const stripLeadingImports = (css) => {
  const lines = css.split("\n");
  const imports = [];
  let index = 0;
  while (index < lines.length && lines[index].trim().indexOf("@import") === 0) {
    imports.push(lines[index].trim());
    index += 1;
  }
  return { imports, body: lines.slice(index).join("\n") };
};

const stylesCss = stripLeadingImports(readText("src/styles.css"));
const banner = "/* 真机预览 · 单一共享样式（真机预览 59 个产物共用这一份） */";
const cssBundle = [
  banner,
  stylesCss.imports.filter((line) => line.indexOf("tokens.css") === -1).join("\n"),
  readText("generated/tokens.css"),
  readText("generated/card-gradients.css"),
  stylesCss.body,
  readText("src/component-content-modules.css"),
  // 壳层样式与站点组件 Demo 同源：真机预览的壳层（shell-components.jsx）与
  // 浏览器里的真机页读的是同一个文件，静态产物也必须带上它，否则屏只有内容、没有壳层。
  readText("src/shell-components.css"),
  readText("src/device-preview.css"),
  // 小编推荐二级页（页面内卡片）与浮窗同源：真机预览与静态产物共用这一份。
  readText("src/editor-detail.css"),
]
  .join("\n")
  // 站点源码里的相对资源路径按 src/ 解析，产物在 generated/device-preview/ 下，
  // 统一改写成站点根绝对路径，随站点一起发布时解析一致。
  .split('url("../icons/')
  .join('url("/icons/');

// ---- 6) SSR 预渲染：同一份 device-preview.jsx 产出全屏矩阵 ----
const escapeHtml = (value) =>
  String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const htmlDocument = ({ screen, frame, body }) => {
  const vars = "--dp-frame-width:" + frame.width + "px;--dp-frame-height:" + frame.height + "px";
  return [
    "<!doctype html>",
    '<html lang="zh-CN" data-theme="light">',
    "<head>",
    '<meta charset="utf-8" />',
    '<meta name="viewport" content="width=device-width, initial-scale=1" />',
    "<title>" + escapeHtml(screen.no + " " + screen.title + " · " + frame.label) + "</title>",
    // ?direct 让 vite dev 以 text/css 原样返回这份产物（默认会被当作 JS 模块，
    // 浏览器按严格 MIME 检查会拒绝加载）；静态托管时 query 被忽略，不影响。
    '<link rel="stylesheet" href="./device-preview.css?direct" />',
    "<style>html,body{margin:0;height:100%}</style>",
    "</head>",
    "<body>",
    '<div class="dp-body" style="' + vars + '">',
    body,
    "</div>",
    "</body>",
    "</html>",
    "",
  ].join("\n");
};

fs.mkdirSync(outDir, { recursive: true });
const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});

const products = [];
try {
  const module = await server.ssrLoadModule("/src/device-preview.jsx");
  for (const screen of SCREENS) {
    for (const frame of FRAMES) {
      if (screen.padOnly && frame.kind !== "pad") continue;
      const body = renderToStaticMarkup(
        React.createElement(module.DeviceScreen, {
          screen,
          frameId: frame.id,
          pool,
          interactive: false,
        }),
      );
      const file = screen.id + "--" + frame.id + ".html";
      fs.writeFileSync(path.join(outDir, file), htmlDocument({ screen, frame, body }));
      products.push({
        screen: screen.id,
        no: screen.no,
        title: screen.title,
        padOnly: Boolean(screen.padOnly),
        frame: frame.id,
        kind: frame.kind,
        file,
      });
    }
  }
} finally {
  await server.close();
}

fs.writeFileSync(path.join(outDir, "device-preview.css"), cssBundle);

const manifest = {
  generatedAt: new Date().toISOString(),
  source: pool.source,
  frames: FRAMES,
  shellMetrics,
  poolSize: {
    app: pool.app.length,
    game: pool.game.length,
    minigame: pool.minigame.length,
  },
  products,
};
fs.writeFileSync(path.join(outDir, "index.json"), JSON.stringify(manifest, null, 2) + "\n");

process.stdout.write(
  JSON.stringify({
    ok: true,
    dir: outDir,
    products: products.length,
    frames: FRAMES.map((frame) => frame.id),
    cssBytes: Buffer.byteLength(cssBundle, "utf8"),
    source: pool.source,
    poolSize: manifest.poolSize,
    screens: [...new Set(products.map((item) => item.screen))].length,
  }) + "\n",
);

