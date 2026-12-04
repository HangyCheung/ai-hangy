#!/usr/bin/env node
// 生成 List 交互 Demo 的静态资源与静态 HTML。
//
// 内容区 #list 的 4 个基础元素模块共用同一套 React 组件。为了让「预览 Demo」与
// 「下载资源包 demo/」和内容区逐字一致，这里不另写一份 HTML/CSS 复刻，而是：
//   1. 用 vite lib 模式把 src/list-demo.jsx 打包成 app.js / app.css；
//   2. 用同一份 list-demo.jsx 做 SSR 预渲染，得到 5 个范围的静态 HTML；
//   3. 把结果写入 generated/list-demo/，由 scripts/build-tokens.mjs 复制进各子包
//      的 demo/ 目录（app.js / app.css / icons/），HTML 由 demo-shell.json 提供。
//
// 产物：
//   generated/list-demo/app.js
//   generated/list-demo/app.css
//   generated/list-demo/icons/figma/*.svg
//   generated/list-demo/index.html          （scope=all 的总览预览）
//   generated/list-demo/demo-shell.json     （5 个 scope 的完整 HTML，供打包复用）
//
// stdout 输出一行 JSON 供调用方解析。

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MOTION } from "../src/layout-rules.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* 深浅切换的渐显样式与站点同源。 */
const themeFadeCss = fs.readFileSync(path.join(projectRoot, "src", "theme-fade.css"), "utf8");
const bundleDir = path.join(projectRoot, "generated", "list-demo");
const iconsSourceDir = path.join(projectRoot, "icons", "figma");
const publicIconsDir = path.join(projectRoot, "public", "icons", "figma");
const appDataFile = path.join(projectRoot, "generated", "data", "accessory-apps.json");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "list-demo-bundle-"));

// 与内容区一致：List 只取统一应用数据源的前 14 条占位记录。
const APP_RECORD_LIMIT = 14;

const SCOPES = [
  {
    scope: "all",
    title: "List 交互预览",
    note: "内容区 #list 母版：基础元素 / 变体两块一次看完",
  },
  { scope: "app-collection", title: "AppCollection · M / S", note: "基础元素 01" },
  {
    scope: "list-item-app",
    title: "ListItemApp · Page / Card",
    note: "基础元素 02 · Page 5 个变体 + Card",
  },
  {
    scope: "list-ite-text",
    title: "ListIteText · M / S",
    note: "基础元素 03 · M / S + 7 个变体",
  },
  {
    scope: "section-title-bar",
    title: "SectionTitleBar M / S",
    note: "基础元素 04 · 无尾缀 / 仅 Icon / Icon + 文字",
  },
];

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

// —— 1) 客户端包：与内容区同源的 app.js / app.css ——
await build({
  root: projectRoot,
  configFile: false,
  base: "./",
  logLevel: "warn",
  plugins: [react()],
  // vite 的 lib 模式不会替换 process.env.NODE_ENV（官方约定：留给使用方的打包器处理），
  // 但这份 app.js 会被复制进下载资源包、解压后以静态文件直接打开，没有打包器兜底，
  // 必须在这里显式替换，否则运行时报 `process is not defined`，React 也不会挂载。
  define: {
    "process.env.NODE_ENV": JSON.stringify("production"),
  },
  build: {
    outDir: tempDir,
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    minify: true,
    target: "es2020",
    lib: {
      entry: path.join(projectRoot, "src", "list-demo.jsx"),
      formats: ["es"],
      fileName: () => "app.js",
      cssFileName: "app",
    },
  },
});

// Demo 既可能由站点根目录引用，也可能解压后直接打开，统一改写为相对路径。
const toRelative = (source) =>
  source
    .split("../icons/figma/").join("./icons/figma/")
    .split('"/icons/figma/').join('"./icons/figma/')
    .split("'/icons/figma/").join("'./icons/figma/")
    .split("(/icons/figma/").join("(./icons/figma/");

const appJs = toRelative(fs.readFileSync(path.join(tempDir, "app.js"), "utf8"));
const appCss = toRelative(fs.readFileSync(path.join(tempDir, "app.css"), "utf8"));

// ListIteText 的 leading icon 在组件内以绝对路径引用，必须显式收集。
const iconNames = new Set(["icon-leading.svg"]);
for (const source of [appJs, appCss]) {
  for (const rest of source.split("./icons/figma/").slice(1)) {
    const name = rest.match(/^[A-Za-z0-9_.-]+[.]svg/);
    if (name) iconNames.add(name[0]);
  }
}

fs.rmSync(bundleDir, { recursive: true, force: true });
fs.mkdirSync(path.join(bundleDir, "icons", "figma"), { recursive: true });
fs.writeFileSync(path.join(bundleDir, "app.js"), appJs);
fs.writeFileSync(path.join(bundleDir, "app.css"), appCss);

const copiedIcons = [];
const missingIcons = [];
for (const name of [...iconNames].sort()) {
  const source = [path.join(iconsSourceDir, name), path.join(publicIconsDir, name)].find(
    (candidate) => fs.existsSync(candidate),
  );
  if (!source) {
    missingIcons.push(name);
    continue;
  }
  fs.copyFileSync(source, path.join(bundleDir, "icons", "figma", name));
  copiedIcons.push(name);
}

// 归一化后不应再残留站点根绝对路径。
const absoluteMarkers = ['"/icons/', "'/icons/", "(/icons/", "../icons/"];
const leftoverRefs = absoluteMarkers.filter(
  (marker) => appJs.includes(marker) || appCss.includes(marker),
);
fs.rmSync(tempDir, { recursive: true, force: true });

// —— 2) SSR 预渲染：同一份组件产出 5 个范围的静态 HTML ——
const records = JSON.parse(fs.readFileSync(appDataFile, "utf8")).records.slice(
  0,
  APP_RECORD_LIMIT,
);

const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});

const bodies = {};
try {
  const demoModule = await server.ssrLoadModule("/src/list-demo.jsx");
  for (const { scope } of SCOPES) {
    bodies[scope] = renderToStaticMarkup(
      React.createElement(demoModule.ListDemo, { scope, apps: records }),
    );
  }
} finally {
  await server.close();
}

// —— 3) Demo 外壳：只补内容区之外的页面级样式，视觉全部来自 app.css ——
const demoHtml = ({ scope, title, note, body }) => `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)} Demo</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    ${themeFadeCss}
    /* 只复刻内容区外壳（body / main-column / page-content），
       组件本身的外观全部来自与内容区同源的 app.css。 */
    /* scrollbar-gutter: 内容区页面始终纵向滚动（占滚动条宽度），Demo 的短页面
       若不预留这条 gutter，可用宽度会比内容区多出滚动条宽，卡片随之偏大。 */
    html { min-width: 360px; scroll-behavior: smooth; scrollbar-gutter: stable; }
    /* 不覆盖 font-family：内容区 body 继承 :root 的应用字体栈（DM Sans …），
       Demo 必须一致，否则中文回落到 HYQiHei / 微软雅黑，与内容区明显不同。 */
    body { margin: 0; background: var(--page); color: var(--ink); font-size: 14px; }
    *, *::before, *::after { box-sizing: border-box; }
    /* 复刻内容区 .workspace 的左右栏占位，使同一窗口宽度下 Demo 与内容区
       .page-content 宽度完全一致（内容区被侧边栏 238 / 检查器 288 挤窄，
       Demo 若不占位就会比内容区宽 590px，卡片尺寸随之偏大）。 */
    .list-demo-chrome { display: grid; width: 100%; min-height: 100vh; grid-template-columns: 238px minmax(0, 1fr) 288px; }
    @media (min-width: 1800px) { .list-demo-chrome { grid-template-columns: 250px minmax(0, 1fr) 300px; } }
    @media (max-width: 1300px) { .list-demo-chrome { grid-template-columns: 220px minmax(0, 1fr) 260px; } }
    @media (max-width: 1050px) { .list-demo-chrome { grid-template-columns: 190px minmax(0, 1fr) 240px; } }
    @media (max-width: 760px) { .list-demo-chrome { display: block; } }
    .list-demo-theme { position: fixed; right: 16px; bottom: 16px; z-index: 40; display: inline-flex; gap: 2px; border: 1px solid var(--line); border-radius: 999px; background: var(--color-ui-basic-bg-base-1); padding: 2px; box-shadow: 0 6px 18px rgba(0, 0, 0, .14); }
    .list-demo-theme button { border: 0; border-radius: 999px; background: transparent; color: var(--ink-muted); padding: 6px 12px; font: inherit; font-size: 12px; cursor: pointer; }
    .list-demo-theme button[aria-pressed="true"] { background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
  </style>
</head>
<body data-list-demo-scope="${escapeHtml(scope)}">
  <div class="list-demo-chrome">
    <div aria-hidden="true"></div>
    <main class="main-column">
      <div class="page-content">
        <div id="list-demo-root">${body}</div>
      </div>
    </main>
    <div aria-hidden="true"></div>
  </div>
  <div class="list-demo-theme" role="group" aria-label="主题">
    <button type="button" data-list-demo-theme="light" aria-pressed="true">Light</button>
    <button type="button" data-list-demo-theme="dark" aria-pressed="false">Dark</button>
  </div>
  <script>window.__LIST_DEMO_APPS__ = ${JSON.stringify(records)};</script>
  <script type="module" src="./app.js"></script>
  <script>
    /* 深浅切换与站点同源：挂 .theme-fade 让颜色按 MOTION.base 插值，再换 data-theme。 */
    var applyListDemoTheme = function (theme) {
      var root = document.documentElement;
      if (!root || root.dataset.theme === theme) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        root.dataset.theme = theme;
      } else {
        root.classList.add("theme-fade");
        void root.offsetWidth;
        root.dataset.theme = theme;
        window.clearTimeout(window.themeFadeTimer);
        window.themeFadeTimer = window.setTimeout(function () { root.classList.remove("theme-fade"); }, ${MOTION.base.duration + 60});
      }
      document.querySelectorAll("[data-list-demo-theme]").forEach(function (button) {
        button.setAttribute("aria-pressed", String(button.dataset.listDemoTheme === theme));
      });
    };
    document.querySelectorAll("[data-list-demo-theme]").forEach(function (button) {
      button.addEventListener("click", function () { applyListDemoTheme(button.dataset.listDemoTheme); });
    });
  </script>
</body>
</html>
`;

// SSR 出来的 HTML 里同样带 /icons/figma/… 的站点根绝对路径（组件里的 <img src>，
// 以及 React 19 SSR 自动补的 <link rel="preload" as="image">），必须和 app.js / app.css
// 一样改写成相对路径，否则资源包解压后按站点根去取图标会 404。
const scopeHtml = Object.fromEntries(
  SCOPES.map((entry) => [
    entry.scope,
    toRelative(demoHtml({ ...entry, body: bodies[entry.scope] })),
  ]),
);

fs.writeFileSync(path.join(bundleDir, "index.html"), scopeHtml.all);
fs.writeFileSync(
  path.join(bundleDir, "demo-shell.json"),
  `${JSON.stringify({ generatedAt: new Date().toISOString(), records, scopes: Object.fromEntries(SCOPES.map((entry) => [entry.scope, { title: entry.title, note: entry.note, html: scopeHtml[entry.scope] }])) }, null, 2)}\n`,
);
// Demo 与内容区共用同一份主题变量，直接复用本次基础变量构建产出的 tokens.css。
fs.copyFileSync(
  path.join(projectRoot, "generated", "tokens.css"),
  path.join(bundleDir, "tokens.css"),
);

process.stdout.write(
  JSON.stringify({
    dir: bundleDir,
    appJs: fs.statSync(path.join(bundleDir, "app.js")).size,
    appCss: fs.statSync(path.join(bundleDir, "app.css")).size,
    icons: copiedIcons.length,
    missingIcons,
    leftoverRefs,
    scopes: Object.keys(scopeHtml),
    bodyLengths: Object.fromEntries(
      Object.entries(bodies).map(([scope, body]) => [scope, body.length]),
    ),
  }) + "\n",
);
