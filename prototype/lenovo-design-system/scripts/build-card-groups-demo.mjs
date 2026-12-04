#!/usr/bin/env node
// 生成 Card Groups 交互 Demo 的静态 HTML 与样式。
//
// 与 scripts/build-list-demo.mjs 同一思路：不另写一份卡片 HTML/CSS，而是
//   1. 用 vite SSR 加载 src/card-groups-demo.jsx（内部直接引用 main.jsx 的母版组件），
//      预渲染成静态 HTML；
//   2. 样式取 src/styles.css 与 generated/card-gradients.css，和内容区共用同一份规则；
//   3. 产物写入 generated/card-groups-demo/，由 scripts/build-tokens.mjs 复制进
//      card-groups 子包的 demo/ 目录。
//
// 产物：
//   generated/card-groups-demo/index.html
//   generated/card-groups-demo/app.css

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BANNER_COVERS } from "../src/banner-covers.js";
import { MOTION } from "../src/layout-rules.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* 深浅切换的渐显样式与站点同源。 */
const themeFadeCss = fs.readFileSync(path.join(projectRoot, "src", "theme-fade.css"), "utf8");
const outDir = path.join(projectRoot, "generated", "card-groups-demo");
const appDataFile = path.join(projectRoot, "generated", "data", "accessory-apps.json");
const iconsSourceDir = path.join(projectRoot, "icons", "figma");
const publicIconsDir = path.join(projectRoot, "public", "icons", "figma");
const bannerSourceDir = path.join(projectRoot, "public", "banner");

// 榜单卡组需要 15 条才能铺满 5 个三行组（与组件页同一门槛）。
const APP_RECORD_LIMIT = 15;

// 多应用卡的图标缺数据时的本地兜底素材（沿用资源包内既有文件）。
const cardGroupAssets = [
  "editor-app-1.png",
  "editor-app-2.png",
  "editor-app-3.png",
  "editor-app-4.png",
];

const readText = (relativePath) =>
  fs.readFileSync(path.join(projectRoot, relativePath), "utf8");

const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const payload = JSON.parse(fs.readFileSync(appDataFile, "utf8"));
const records = (Array.isArray(payload) ? payload : payload.records || []).slice(
  0,
  APP_RECORD_LIMIT,
);

// 封面与组件页同源：取 banner 常规池的前四张。静态页不执行组件里的
// useEffect 取色，所以在构建期用同一个算法把主色烘焙进 HTML。
const bannerFiles = BANNER_COVERS.regular
  .slice(0, 4)
  .map((entry) => entry.split("/").pop());

const sampleCovers = () => {
  const script = path.join(projectRoot, "scripts", "sample-card-gradients.py");
  try {
    const raw = execFileSync("python3", [script, "--json", ...bannerFiles], {
      cwd: projectRoot,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    const sampled = JSON.parse(raw.trim().split("\n").pop() || "{}");
    return bannerFiles.map((file) => {
      const rgb = sampled[file];
      return Array.isArray(rgb) && rgb.length === 3 ? rgb.join(" ") : null;
    });
  } catch (error) {
    // 取色只影响首屏渐变底色，失败时继续用 card-gradients.css 的兜底值。
    process.stderr.write(
      `card-groups demo: 封面取色失败，沿用 card-gradients.css 兜底 (${error.message})\n`,
    );
    return bannerFiles.map(() => null);
  }
};

const coverTones = sampleCovers();

// —— 1) SSR：与内容区共用同一份母版组件 ——
const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});

let body;
let moduleBodies = {};
/* 交付包按模块拆分：同一份 CardGroupsDemo 只渲染其中一张卡。 */
const PLAY_MODULES = ["immersive", "editorMulti", "rankingThree", "rankingCard"];
try {
  const demoModule = await server.ssrLoadModule("/src/card-groups-demo.jsx");
  body = renderToStaticMarkup(
    React.createElement(demoModule.CardGroupsDemo, { apps: records, coverTones }),
  );
  moduleBodies = Object.fromEntries(
    PLAY_MODULES.map((only) => [
      only,
      renderToStaticMarkup(
        React.createElement(demoModule.CardGroupsDemo, { apps: records, coverTones, only }),
      ),
    ]),
  );
} finally {
  await server.close();
}

// —— 2) 样式：styles.css 去掉 @import（tokens 由 tokens.css 提供，Google Fonts 离线不加载）——
// 按行取走文件开头的 @import（Google Fonts 的 URL 里本身带分号，不能按分号切）。
const stripLeadingImports = (css) => {
  const lines = css.split("\n");
  let index = 0;
  while (index < lines.length && lines[index].trim().startsWith("@import")) {
    index += 1;
  }
  return lines.slice(index).join("\n");
};

// styles.css 里的图标引用是相对站点源码目录的 ../icons/figma/…；
// Demo 把 icons/figma/ 放在同级，因此统一改成 ./icons/figma/…。
const toRelativeIcons = (source) =>
  source.split("../icons/figma/").join("./icons/figma/");

const appCss = toRelativeIcons(
  [
    "/* Card Groups Demo · 与内容区共用 src/styles.css，请勿手改 */",
    readText("generated/card-gradients.css"),
    stripLeadingImports(readText("src/styles.css")),
  ].join("\n"),
);

// —— 3) 资源路径：SSR 里组件用站点根绝对路径，资源包内改写成 demo/assets/ ——
const rewriteAssets = (html) =>
  html
    .split('"/player/oic_player_triangle_right_fill_s.svg"')
    .join('"./assets/player_s.svg"')
    .split('"/icons/figma/')
    .join('"./icons/figma/')
    .split("(/icons/figma/")
    .join("(./icons/figma/");

// 收集 app.css / SSR HTML 里实际引用到的图标，复制进 Demo 的 icons/figma/。
const iconNames = new Set();
for (const source of [appCss, body, ...Object.values(moduleBodies)]) {
  for (const rest of source.split("./icons/figma/").slice(1)) {
    const name = rest.match(/^[A-Za-z0-9_./-]+?[.]svg/);
    if (name) iconNames.add(name[0]);
  }
}

const demoHtml = (content, { title = "Card Groups Demo", heading = "卡片组 Demo" } = {}) => `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    ${themeFadeCss}
    /* 只提供 Demo 外壳（工具条 / 画布），卡片视觉全部来自同源的 app.css。 */
    body { margin: 0; min-width: 320px; }
    .cg-shell { min-height: 100vh; padding: var(--android-size-24); }
    .cg-toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--android-g-list-item-4); max-width: 1128px; margin: 0 auto var(--android-size-20); }
    .cg-toolbar h1 { margin: 0; font-size: var(--android-size-24); color: var(--color-ui-basic-text-1); }
    .cg-controls { display: flex; gap: var(--android-size-8); }
    .cg-controls button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-g-list-item-4); font: inherit; cursor: pointer; }
    .cg-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .cg-frame { width: min(100%, 1128px); min-height: 420px; margin: 0 auto; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-l1); background: var(--color-ui-basic-bg-base-1); padding: var(--android-size-24); overflow-x: auto; }
    .cg-stage { display: grid; justify-items: center; gap: var(--android-size-24); min-height: 300px; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: var(--android-size-24); }
    .cg-demo { display: grid; width: 100%; justify-items: center; gap: var(--android-size-40); }
    /* 静态预渲染不执行组件内的 useEffect 取色：用构建期采样值补上封面主色，
       未采样时回落到 card-gradients.css 的 :root 值。浏览器里的内容区仍按
       组件自身采样，这两条规则只在 Demo 壳里生效。 */
    .cg-demo { --cg-cover-0: var(--card-gradient-immersive-rgb, 0 0 0); --cg-cover-2: var(--card-gradient-single-rgb, 0 0 0); --cg-cover-3: var(--card-gradient-multi-rgb, 0 0 0); }
    .cg-demo .card-group-immersive { --card-gradient-immersive-rgb: var(--cg-cover-0); }
    .cg-demo .card-group-editor-single { --card-gradient-single-rgb: var(--cg-cover-2); }
    .cg-demo .card-group-editor-multi { --card-gradient-multi-rgb: var(--cg-cover-3); }
    .cg-demo-section { display: grid; width: 100%; justify-items: center; gap: var(--android-g-list-item-4); }
    .cg-demo-section h2 { margin: 0; color: var(--color-ui-basic-text-1); font-size: var(--android-style-type-title1-bold-font-size); }
    .cg-demo-section p { margin: 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-subtitle-12); }
    .cg-meta { max-width: 1128px; margin: var(--android-size-16) auto 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    /* 窄屏只收紧 Demo 外壳的留白，卡片本体仍是 328dp 定宽。 */
    @media (max-width: 480px) {
      .cg-shell { padding: var(--android-size-8); }
      .cg-toolbar { gap: var(--android-size-8); }
      .cg-frame,
      .cg-stage { padding: var(--android-size-8); }
    }
  </style>
</head>
<body>
  <main class="cg-shell">
    <div class="cg-toolbar">
      <h1>${heading}</h1>
      <div class="cg-controls">
        <button type="button" data-theme="light" class="active">Light</button>
        <button type="button" data-theme="dark">Dark</button>
      </div>
    </div>
    <section class="cg-frame"><div class="cg-stage">${content}</div></section>
    <p class="cg-meta">本页由 src/card-groups-demo.jsx 预渲染，卡片结构、间距与 colors 全部来自内容区母版。</p>
  </main>
  <script>
    /* 深浅切换与站点同源：挂 .theme-fade 让颜色插值，再换 data-theme。 */
    function applyDemoTheme(next) {
      var root = document.documentElement;
      if (!root || root.dataset.theme === next) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { root.dataset.theme = next; return; }
      root.classList.add('theme-fade');
      void root.offsetWidth;
      root.dataset.theme = next;
      window.clearTimeout(window.themeFadeTimer);
      window.themeFadeTimer = window.setTimeout(function () { root.classList.remove('theme-fade'); }, ${MOTION.base.duration + 60});
    }
    document.querySelectorAll('.cg-controls [data-theme]').forEach(function (button) {
      button.addEventListener('click', function () {
        applyDemoTheme(button.dataset.theme);
        document.querySelectorAll('.cg-controls [data-theme]').forEach(function (item) {
          item.classList.toggle('active', item === button);
        });
      });
    });
  </script>
</body>
</html>
`;

const html = rewriteAssets(demoHtml(body));
const leftoverRefs = ['"/player/', '"/icons/', "../icons/"].filter(
  (marker) => html.includes(marker) || appCss.includes(marker),
);

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "app.css"), appCss);
fs.writeFileSync(path.join(outDir, "index.html"), html);

// 秒玩 · 小游戏的交付包按模块拆分：每个模块一份可离线打开的 Demo。
const playDemoRoot = path.join(projectRoot, "generated", "play-modules-demo");
const playDemoMeta = {
  immersive: { dir: "card-group-immersive", title: "重点内容突出卡 · 沉浸式", name: "重点内容突出卡 · 沉浸式" },
  editorMulti: { dir: "card-group-editor-multi", title: "小编推荐 · 多应用", name: "小编推荐 · 多应用" },
  rankingThree: { dir: "card-group-ranking-three", title: "榜单卡组 · 3行组", name: "榜单卡组 · 3行组" },
  rankingCard: { dir: "card-group-ranking-card", title: "榜单卡组 · 排行卡", name: "榜单卡组 · 排行卡" },
};
fs.rmSync(playDemoRoot, { recursive: true, force: true });
for (const only of PLAY_MODULES) {
  const meta = playDemoMeta[only];
  const target = path.join(playDemoRoot, meta.dir);
  fs.mkdirSync(target, { recursive: true });
  fs.writeFileSync(
    path.join(target, "index.html"),
    rewriteAssets(demoHtml(moduleBodies[only], { title: meta.title, heading: meta.name })),
  );
  fs.copyFileSync(path.join(outDir, "app.css"), path.join(target, "app.css"));
}

// 主题变量与内容区共用本次基础变量构建产物。
fs.copyFileSync(
  path.join(projectRoot, "generated", "tokens.css"),
  path.join(outDir, "tokens.css"),
);

// 卡片封面与应用图标走 body 内已有的 demo/assets/ 相对路径。
const assetsDir = path.join(outDir, "assets");
fs.mkdirSync(assetsDir, { recursive: true });
for (const file of cardGroupAssets) {
  fs.copyFileSync(
    path.join(projectRoot, "public", "card-groups", file),
    path.join(assetsDir, file),
  );
}
fs.copyFileSync(
  path.join(projectRoot, "public", "player", "oic_player_triangle_right_fill_s.svg"),
  path.join(assetsDir, "player_s.svg"),
);
for (const file of bannerFiles) {
  fs.copyFileSync(path.join(bannerSourceDir, file), path.join(assetsDir, file));
}

const copiedIcons = [];
const missingIcons = [];
fs.mkdirSync(path.join(outDir, "icons", "figma"), { recursive: true });
for (const name of [...iconNames].sort()) {
  const source = [path.join(iconsSourceDir, name), path.join(publicIconsDir, name)].find(
    (candidate) => fs.existsSync(candidate),
  );
  if (!source) {
    missingIcons.push(name);
    continue;
  }
  fs.copyFileSync(source, path.join(outDir, "icons", "figma", name));
  copiedIcons.push(name);
}

// 每个模块 Demo 都要能离线打开：把 tokens / assets / icons 一并复制过去。
const copyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
};
for (const only of PLAY_MODULES) {
  const target = path.join(playDemoRoot, playDemoMeta[only].dir);
  fs.copyFileSync(path.join(outDir, "tokens.css"), path.join(target, "tokens.css"));
  copyTree(path.join(outDir, "assets"), path.join(target, "assets"));
  copyTree(path.join(outDir, "icons"), path.join(target, "icons"));
}

process.stdout.write(
  JSON.stringify({
    dir: outDir,
    playDemoRoot,
    html: fs.statSync(path.join(outDir, "index.html")).size,
    css: fs.statSync(path.join(outDir, "app.css")).size,
    records: records.length,
    coverTones,
    icons: copiedIcons.length,
    missingIcons,
    leftoverRefs,
  }) + "\n",
);
