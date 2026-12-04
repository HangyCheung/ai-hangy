#!/usr/bin/env node
// 分类页内容区 · 独立交付包。
//
// 只导出分类页的内容区：左侧 Sidebar + 右侧 Chips Tab S Responsive 与
// ListItemAppPage 应用列表。组件、数据、样式全部复用时站点与真机预览的同一份：
//   - 组件：src/device-preview.jsx 的 CategoryPage（与真机分类页同源）；
//   - 数据：generated/device-preview/data/apps.json + src/screens/bands.js 的分类带；
//   - 样式：styles.css + shell-components.css + device-preview.css 的 Vite 构建结果。
//
// 产物：
//   generated/packages/category-content/demo/index.html
//   generated/packages/category-content/demo/app.js / app.css / tokens.css
//   generated/packages/category-content/demo/assets/apps/*.png
//   generated/packages/category-content.zip

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { build, createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FRAMES, normalizePool } from "../src/layout-rules.js";
import { BANDS } from "../src/screens/bands.js";
import { writeCategoryDelivery } from "./category-content-delivery.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packageId = "category-content";
const packageRoot = path.join(projectRoot, "generated", "packages", packageId);
const zipFile = path.join(projectRoot, "generated", "packages", packageId + ".zip");
const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), "category-content-"));
const themeFadeCss = fs.readFileSync(path.join(projectRoot, "src", "theme-fade.css"), "utf8");

const readJson = (rel) => JSON.parse(fs.readFileSync(path.join(projectRoot, rel), "utf8"));

// —— 1) 数据：与真机分类页同一份应用池与分类带 ——
const categoryBand = (BANDS.category || []).find((band) => band.type === "categoryPage");
if (!categoryBand) throw new Error("缺少分类页内容带（categoryPage）");

const rawPool = readJson("generated/device-preview/data/apps.json");
const apps = normalizePool(Array.isArray(rawPool) ? rawPool : rawPool.apps || []);

/* 分类页只用到图标的字段；截图等其它站点素材不进包：
   既能把 HTML 里的数据压小，也不会留下指向站点根目录的失效路径。 */
const appRecord = (app) => ({
  id: app.id,
  appId: app.appId,
  bundleId: app.bundleId,
  name: app.name,
  iconUrl: app.iconUrl,
  tagline: app.tagline,
  description: app.description,
  category: app.category,
  genres: app.genres,
});

/* 图标改成包内相对路径：SSR 与客户端拿到同一个字符串，hydrate 不会产生属性差。
   池里每条应用都可能被某个 Sidebar / Chips 组合选中，因此整池图标都随包。 */
const iconFiles = [];
apps.forEach((app, index) => {
  const source = String(app.iconUrl || "");
  if (!source) return;
  const fileName = path.basename(source);
  if (!iconFiles.includes(fileName)) iconFiles.push(fileName);
  app.iconUrl = "./assets/apps/" + fileName;
});

// —— 2) 画板：内容区高度按真机壳层从整机高度里扣掉 ——
const manifest = readJson("generated/device-preview/index.json");
const shellMetrics = manifest.shellMetrics || {};
const contentHeight = (frame) => {
  const metrics = shellMetrics[frame.kind] || {};
  /* Phone 顶栏下还有一行频道 Tab；Pad 的二级 Tab 与搜索框同处 ShellPadTitleBar，
     不再额外占一行，不能扣 tabRow。 */
  const tabRowHeight = frame.kind === "pad" ? 0 : metrics.tabRow?.height || 0;
  const total = frame.height
    - (metrics.statusBar?.height || 0)
    - (metrics.titleBar?.height || 0)
    - tabRowHeight
    - (metrics.segmentedTab?.height || 0)
    - (metrics.bottomNav?.height || 0);
  return Math.max(1, Math.round(total));
};

const demoApps = apps.map(appRecord);

const boards = FRAMES.map((frame) => ({
  ...frame,
  contentHeight: contentHeight(frame),
}));

// —— 3) 客户端包：与内容区同源的组件与样式 ——
await build({
  root: projectRoot,
  configFile: false,
  base: "./",
  logLevel: "warn",
  plugins: [react()],
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  build: {
    outDir: tempDir,
    emptyOutDir: true,
    copyPublicDir: false,
    cssCodeSplit: false,
    minify: true,
    target: "es2020",
    lib: {
      entry: path.join(projectRoot, "src", "category-content-demo.jsx"),
      /* classic IIFE：解压后双击 index.html 也不会被浏览器的 ES module 跨源策略拦住。 */
      formats: ["iife"],
      name: "CategoryContentDemo",
      fileName: () => "app.js",
      cssFileName: "app",
    },
  },
});

const toRelative = (source) =>
  source
    .split("../icons/figma/").join("./icons/figma/")
    .split('"/icons/figma/').join('"./icons/figma/')
    .split("'/icons/figma/").join("'./icons/figma/")
    .split('"/generated/device-preview/media/apps/').join('"./assets/apps/')
    .split("'/generated/device-preview/media/apps/").join("'./assets/apps/")
    .split("(/generated/device-preview/media/apps/").join("(./assets/apps/");

/* 展开 / 收起按钮的箭头是 CSS mask，file:// 下浏览器会按跨源请求拦截本地 SVG。
   转成 data URI 后，双击 index.html 也不会再发外部图片请求。 */
const maskIconData = (name) => {
  const roots = [
    path.join(projectRoot, "icons", "figma"),
    path.join(projectRoot, "public", "icons", "figma"),
  ];
  const file = roots.map((root) => path.join(root, name)).find((candidate) => fs.existsSync(candidate));
  if (!file) throw new Error("缺图标：" + name);
  return "data:image/svg+xml;base64," + fs.readFileSync(file).toString("base64");
};
const chevronIcons = {
  up: maskIconData("ic_chevron-up_outline.svg"),
  down: maskIconData("ic_chevron-down_outline.svg"),
};
const inlineMaskIcons = (source) =>
  source
    .split("./icons/figma/ic_chevron-up_outline.svg").join(chevronIcons.up)
    .split("./icons/figma/ic_chevron-down_outline.svg").join(chevronIcons.down);

/* 打包后箭头图标是「路径前缀 + 文件名」拼出来的，上面的字面量替换抓不到。
   这里把构建产物里的图标解析函数补上两个 chevron 的 data URI 分支。
   压缩后的函数名 / 变量名每次构建都可能变（ts→cs、Vr→Tr），因此按形状匹配，
   不写死标识符，否则替换会静默失效、file:// 下箭头图又变成跨源请求。 */
const inlineChevronResolver = (source) => {
  return source.replace(
    /(\b[A-Za-z_$][\w$]*\s*=\s*)e\s*=>\s*([A-Za-z_$][\w$]*)\(`\/icons\/figma\/`\s*\+\s*e\)/g,
    (match, head, resolver) =>
      head +
      "e=>e===`ic_chevron-up_outline.svg`?`" + chevronIcons.up +
      "`:e===`ic_chevron-down_outline.svg`?`" + chevronIcons.down +
      "`:" + resolver + "(`/icons/figma/`+e)",
  );
};

const appJs = inlineChevronResolver(inlineMaskIcons(toRelative(fs.readFileSync(path.join(tempDir, "app.js"), "utf8"))));
const appCss = inlineMaskIcons(toRelative(fs.readFileSync(path.join(tempDir, "app.css"), "utf8")));
/* 箭头没内联成功时 file:// 下会被跨源拦截，展开按钮就成了空白；直接让构建失败。 */
if (!appJs.includes("ic_chevron-up_outline.svg`?`data:image/svg+xml;base64,")) {
  throw new Error("chevron 图标未内联为 data URI，file:// 打开会被跨源拦截");
}

// —— 4) SSR：同一份 CategoryPage 预渲染三种画板 ——
const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});

let markup = {};
try {
  const demoModule = await server.ssrLoadModule("/src/category-content-demo.jsx");
  for (const frame of boards) {
    markup[frame.id] = renderToStaticMarkup(
      React.createElement(demoModule.CategoryContentBoard, {
        band: categoryBand,
        apps: { app: demoApps },
        frameId: frame.id,
        kind: frame.kind,
      }),
    );
  }
} finally {
  await server.close();
}

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const escapeInlineJson = (value) =>
  JSON.stringify(value).replace(/</g, "\\u003c");

const board = (frame) => `      <article class="cc-board">
        <header class="cc-board-head">
          <strong>${escapeHtml(frame.label)}</strong>
          <span>${frame.width} × ${frame.contentHeight}dp · 内容区（Sidebar + Chips + 应用列表）</span>
        </header>
        <div class="cc-board-body" data-category-board="${frame.id}" style="--dp-frame-width:${frame.width}px;--dp-frame-height:${frame.contentHeight}px">
${markup[frame.id]}
        </div>
      </article>`;

/* SSR 里的图标要按包内相对路径输出：解压后直接双击 index.html 也能显示。 */
const rewriteAssets = (html) =>
  inlineMaskIcons(toRelative(html))
    .split('"/icons/figma/').join('"./icons/figma/')
    .split("'/icons/figma/").join("'./icons/figma/")
    .split("(/icons/figma/").join("(./icons/figma/")
    .split("../icons/figma/").join("./icons/figma/");

/* React 19 会把 <img> 的图片预加载写成 <link rel="preload">。
   renderToStaticMarkup 没有 document 可提升，只能把这些节点留在画板内部；
   浏览器水合时再提升到 <head>，React 就会判成 DOM 不一致（#418）。
   图片本身在画板里，去掉这些预加载链接不影响显示。 */
const stripPreloads = (html) =>
  html.replace(/<link rel="preload" as="image"[^>]*\/?>/g, "");

/* 设备入口：总览与三个单设备页互相可跳，Pad 横屏不用在长页里找。 */
const deviceNav = (current) => {
  const entries = [
    { id: "all", label: "总览", href: "./index.html" },
    ...boards.map((frame) => ({
      id: frame.id,
      label: frame.label,
      href: "./" + frame.id + ".html",
    })),
  ];
  return entries
    .map((entry) => `<a href="${entry.href}"${entry.id === current ? ' class="active"' : ""}>${escapeHtml(entry.label)}${
      entry.id === current ? "（当前）" : ""}</a>`)
    .join("");
};

/* 页面外壳：总览页放全部画板；单设备页只放一块，方便直接看 Pad 横屏。 */
const renderPage = ({ frames, title, navCurrent, boardMarkup }) => stripPreloads(rewriteAssets(`<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(title)}</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%23000'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    /* Demo 外壳只负责画板标题与深浅切换，画板内的视觉全部来自 app.css。 */
    html, body { margin: 0; }
    body { min-width: 320px; background: var(--color-ui-basic-bg-base-2); color: var(--color-ui-basic-text-1); font-family: var(--font-system); }
    .cc-shell { min-height: 100vh; padding: var(--android-size-24); }
    .cc-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--android-size-12); max-width: 1440px; margin: 0 auto var(--android-size-20); }
    .cc-toolbar h1 { margin: 0; font-size: var(--android-size-24); }
    .cc-toolbar p { margin: var(--android-size-8) 0 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    .cc-controls { display: flex; gap: var(--android-size-8); }
    .cc-controls button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-size-16); font: inherit; cursor: pointer; }
    .cc-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .cc-devices { display: flex; flex-wrap: wrap; gap: var(--android-size-8); max-width: 1440px; margin: 0 auto var(--android-size-20); }
    .cc-devices a { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-size-16); font-size: var(--android-size-12); text-decoration: none; }
    .cc-devices a.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .cc-canvas { display: grid; gap: var(--android-size-24); max-width: 1440px; margin: 0 auto; overflow-x: auto; }
    .cc-board { display: grid; gap: var(--android-size-8); justify-items: start; }
    .cc-board-head { display: flex; align-items: baseline; gap: var(--android-size-12); }
    .cc-board-head strong { font-size: var(--android-size-16); }
    .cc-board-head span { color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    /* 内容区画板：宽度取真机宽度，高度为扣掉壳层后的可用高度。
       用 inset 阴影画边界，不占内容宽度。 */
    .cc-board-body.dp-frame { box-shadow: inset 0 0 0 1px var(--color-ui-basic-line-2); border-radius: var(--android-r-l1); }
    .cc-board-body .dp-category-page { height: 100%; }
    @media (max-width: 480px) {
      .cc-shell { padding: var(--android-size-8); }
    }
  </style>
</head>
<body>
  <main class="cc-shell">
    <div class="cc-toolbar">
      <div>
        <h1>${escapeHtml(title)}</h1>
        <p>左侧 Sidebar + 右侧 Chips Tab S Responsive / ListItemAppPage 应用列表 · 展开后点选 Chips，会自动收起并立即定位到选中项</p>
      </div>
      <div class="cc-controls">
        <button type="button" data-theme="light" class="active">Light</button>
        <button type="button" data-theme="dark">Dark</button>
      </div>
    </div>
    <nav class="cc-devices">${deviceNav(navCurrent)}</nav>
    <section class="cc-canvas">
${boardMarkup ?? boards.map(board).join("\n")}
    </section>
  </main>
  <script>window.__CATEGORY_DEMO__ = ${escapeInlineJson({ band: categoryBand, apps: { app: demoApps }, frames })};</script>
  <script src="./app.js"></script>
  <script>
    function applyTheme(next) {
      var root = document.documentElement;
      if (!root || root.dataset.theme === next) return;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { root.dataset.theme = next; return; }
      root.classList.add("theme-fade");
      void root.offsetWidth;
      root.dataset.theme = next;
      window.clearTimeout(window.themeFadeTimer);
      window.themeFadeTimer = window.setTimeout(function () { root.classList.remove("theme-fade"); }, 310);
    }
    document.querySelectorAll(".cc-controls [data-theme]").forEach(function (button) {
      button.addEventListener("click", function () {
        applyTheme(button.dataset.theme);
        document.querySelectorAll(".cc-controls [data-theme]").forEach(function (item) {
          item.classList.toggle("active", item === button);
        });
      });
    });
  </script>
</body>
</html>
`));

const html = renderPage({
  frames: boards,
  title: "分类页 · 内容区",
  navCurrent: "all",
  boardMarkup: boards.map(board).join("\n"),
});

/* 单设备页：一块画板占满视口宽度可用区，Pad 横屏可以单独打开对照。 */
const devicePages = Object.fromEntries(
  boards.map((frame) => [
    frame.id,
    renderPage({
      frames: boards,
      title: "分类页 · 内容区 · " + frame.label,
      navCurrent: frame.id,
      boardMarkup: board(frame),
    }),
  ]),
);

// —— 5) 组装交付包 ——
fs.rmSync(packageRoot, { recursive: true, force: true });
fs.rmSync(zipFile, { force: true });
const demoDir = path.join(packageRoot, "demo");
fs.mkdirSync(path.join(demoDir, "assets", "apps"), { recursive: true });
fs.mkdirSync(path.join(demoDir, "icons", "figma"), { recursive: true });

fs.writeFileSync(path.join(demoDir, "index.html"), html);
for (const frame of boards) {
  fs.writeFileSync(path.join(demoDir, frame.id + ".html"), devicePages[frame.id]);
}
fs.writeFileSync(path.join(demoDir, "app.js"), appJs);
fs.writeFileSync(path.join(demoDir, "app.css"), appCss + "\n" + themeFadeCss);
fs.copyFileSync(path.join(projectRoot, "generated", "tokens.css"), path.join(demoDir, "tokens.css"));

const appsMediaDir = path.join(projectRoot, "generated", "device-preview", "media", "apps");
for (const file of iconFiles) {
  fs.copyFileSync(path.join(appsMediaDir, file), path.join(demoDir, "assets", "apps", file));
}

/* 收集 HTML / CSS / JS 实际引用到的图标，只带这一份包用得到的。 */
const iconNames = new Set();
for (const source of [appCss, appJs, html]) {
  for (const rest of source.split("./icons/figma/").slice(1)) {
    const name = rest.match(/^[A-Za-z0-9_./-]+?[.]svg/);
    if (name) iconNames.add(name[0]);
  }
}
const iconRoots = [
  path.join(projectRoot, "icons", "figma"),
  path.join(projectRoot, "public", "icons", "figma"),
];
const missingIcons = [];
for (const name of [...iconNames].sort()) {
  const source = iconRoots.map((root) => path.join(root, name)).find((file) => fs.existsSync(file));
  if (!source) {
    missingIcons.push(name);
    continue;
  }
  const target = path.join(demoDir, "icons", "figma", name);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

const leftoverRefs = ['"/generated/', '"/icons/', "../icons/", "../generated/"].filter(
  (marker) => html.includes(marker) || appCss.includes(marker) || appJs.includes(marker),
);

fs.writeFileSync(
  path.join(packageRoot, "spec.json"),
  JSON.stringify({
    id: packageId,
    name: "Category Content",
    cnName: "分类页 · 内容区",
    description:
      "分类页内容区：左侧 Sidebar + 右侧 Chips Tab S Responsive 与 ListItemAppPage 应用列表。",
    moduleDescription:
      "定义分类页内容区（Sidebar、Chips Tab S Responsive、应用列表）的样式与使用规范，用于应用分类浏览与筛选。",
    moduleComposition: [
      "Sidebar ×2：定义分类栏 Phone 88dp / Pad 屏宽 1/6 的样式与使用规范。",
      "Chips Tab S Responsive ×2：定义 Chip 筛选条在 Phone / Pad 下的自适应样式与使用规范。",
      "ListItemAppPage Element ×3：定义 72dp 应用行在 Phone 单列、Pad 竖屏 2 列 / 横屏 3 列的样式与使用规范。",
    ],
    source: {
      screen: "category",
      figma:
        "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=269-59337",
      components: ["sidebar", "tabs-chips", "list-item-app"],
    },
    demo: {
      entry: "demo/index.html",
      pages: {
        overview: "demo/index.html",
        ...Object.fromEntries(boards.map((frame) => [frame.id, "demo/" + frame.id + ".html"])),
      },
      modes: [
        "light-phone",
        "light-pad-portrait",
        "light-pad-landscape",
        "dark-phone",
        "dark-pad-portrait",
        "dark-pad-landscape",
      ],
    },
    boards: boards.map((frame) => ({
      frame: frame.id,
      label: frame.label,
      width: frame.width,
      contentHeight: frame.contentHeight,
    })),
    files: ["demo/index.html", "demo/phone.html", "demo/pad-portrait.html", "demo/pad-landscape.html", "demo/app.js", "demo/app.css", "demo/tokens.css", "demo/assets/", "demo/icons/"],
    iconFiles: [...iconNames].sort(),
    missingIcons,
  }, null, 2) + "\n",
);

fs.writeFileSync(
  path.join(packageRoot, "README.md"),
  [
    "# 分类页 · 内容区",
    "",
    "**组件说明**：定义分类页内容区（Sidebar、Chips Tab S Responsive、应用列表）的样式与使用规范，用于应用分类浏览与筛选。",
    "",
    "**模块构成**：",
    "",
    "- Sidebar ×2：定义分类栏 Phone 88dp / Pad 屏宽 1/6 的样式与使用规范。",
    "- Chips Tab S Responsive ×2：定义 Chip 筛选条在 Phone / Pad 下的自适应样式与使用规范。",
    "- ListItemAppPage Element ×3：定义 72dp 应用行在 Phone 单列、Pad 竖屏 2 列 / 横屏 3 列的样式与使用规范。",
    "",
    "左侧 Sidebar + 右侧 Chips Tab S Responsive 与应用列表，组件与真机预览同源。",
    "",
    "## 交互",
    "",
    "- 点击 Sidebar 切换分类，选中底色滑到新行，应用列表同步换数据。",
    "- Chips 展开后点选某一项：点下的同时收起，并定位到已选项；应用列表同步换一批数据并回到顶部。",
    "- 收起后整排仍可横向滑动；Phone 只在显示不完时出现展开按钮。",
    "",
    "## 画板",
    "",
    "总览：demo/index.html",
    "",
    ...boards.map((frame) => "- " + frame.label + "：" + frame.width + " × " + frame.contentHeight + "dp（demo/" + frame.id + ".html）"),
    "",
    "解压后直接双击 demo/index.html 查看总览；也可以直接打开对应设备页，例如 demo/pad-landscape.html 看 Pad 横屏。Light / Dark 在右上角切换。",
    "",
  ].join("\n"),
);

/* 标准交付结构：在 Demo 之外补 Android 布局、依赖资源、基础变量与四份说明文档。
   文档里的尺寸、交互与 Demo 使用同一份 boards / 分类带数据。 */
writeCategoryDelivery({
  projectRoot,
  packageRoot,
  boards,
  categoryBand,
  apps: demoApps,
});

execFileSync("zip", ["-qr", zipFile, packageId], {
  cwd: path.join(projectRoot, "generated", "packages"),
});
fs.rmSync(tempDir, { recursive: true, force: true });

process.stdout.write(
  JSON.stringify({
    ok: true,
    dir: path.join(packageRoot, "demo"),
    zip: zipFile,
    zipBytes: fs.statSync(zipFile).size,
    boards: boards.map((frame) => [frame.id, frame.width, frame.contentHeight]),
    apps: apps.length,
    icons: iconNames.size,
    missingIcons,
    leftoverRefs,
    appBytes: Buffer.byteLength(appJs, "utf8"),
    cssBytes: Buffer.byteLength(appCss, "utf8"),
  }) + "\n",
);
