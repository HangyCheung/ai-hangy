#!/usr/bin/env node
/* 打包「重点内容卡 / 排行卡 / 游戏预约 / 常规卡」四模块交付包。
 * 交付结构与组件 DEMO zip 一致：demo/ 可直接打开，README / 适配规则 / spec
 * 与 Android 资源并存，便于研发按同一份规则落地。 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { BANNER_COVERS } from "../src/banner-covers.js";
import { MODULE_GROUPS } from "../src/module-groups.js";
import { MOTION } from "../src/layout-rules.js";
import { localizeDemoCssAssets, localizeDemoFonts, localizePackageDemo, rezipPackage } from "./demo-local-icons.mjs";
import { writeScopedGlobalRule } from "./page-delivery-demo.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
if (process.argv[2] === "--page-states") {
  execFileSync("python3", [path.join(projectRoot, "scripts/build-page-states-delivery.py"), ...process.argv.slice(3)], { stdio: "inherit" });
  process.exit(0);
}
const repoRoot = path.resolve(projectRoot, "../..");
const outRoot = path.join(projectRoot, "generated");
const packagesDir = path.join(outRoot, "packages");
const packageName = "featured-modules";
const packageRoot = path.join(packagesDir, packageName);
const demoRoot = path.join(packageRoot, "demo");
const demoSourceDir = path.join(outRoot, "featured-modules-demo");

const read = (relative) => fs.readFileSync(path.join(projectRoot, relative), "utf8");
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};
const copyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
};
const stripLeadingImports = (css) => {
  const lines = css.split("\n");
  let index = 0;
  while (index < lines.length && lines[index].trim().startsWith("@import")) index += 1;
  return lines.slice(index).join("\n");
};

const appData = JSON.parse(
  fs.readFileSync(path.join(outRoot, "data", "accessory-apps.json"), "utf8"),
);
const apps = (appData.records || appData).slice(0, 15);
const gamesPayload = JSON.parse(
  fs.readFileSync(path.join(outRoot, "device-preview", "data", "games.json"), "utf8"),
);
const games = (gamesPayload.apps || gamesPayload).slice(0, 5).map((game) => ({
  ...game,
  iconUrl: `./assets/games/${path.basename(game.iconLocal || "01.png")}`,
}));
/* 小编推荐二级页复用真机预览的 Apple 官方应用池：图标随包拷到 assets/apps/，
   页面内不再引用外链，离线打开也不会出现空图标。 */
const editorPoolPayload = JSON.parse(
  fs.readFileSync(path.join(outRoot, "device-preview", "data", "apps.json"), "utf8"),
);
const editorApps = (editorPoolPayload.apps || []).map((app) => ({
  ...app,
  iconUrl: `./assets/apps/${path.basename(app.iconLocal || "01.png")}`,
}));

const regularCovers = BANNER_COVERS.regular.slice(0, 5).map((entry) => `./assets/${path.basename(entry)}`);
const gameCovers = BANNER_COVERS.game.slice(0, 5).map((entry) => `./assets/${path.basename(entry)}`);

/* 静态 Demo 不会执行 React 的 useEffect 取色；构建期用同一份采样脚本
   把封面主色烘焙进卡片 CSS 变量，保证渐变遮罩生效。 */
const regularBannerFiles = BANNER_COVERS.regular.slice(0, 5).map((entry) => path.basename(entry));
const sampleCoverTones = () => {
  try {
    const raw = execFileSync(
      "python3",
      [path.join(projectRoot, "scripts", "sample-card-gradients.py"), "--json", ...regularBannerFiles],
      { cwd: projectRoot, encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
    const sampled = JSON.parse(raw.trim().split("\n").pop() || "{}");
    return regularBannerFiles.map((file) => (
      Array.isArray(sampled[file]) && sampled[file].length === 3 ? sampled[file].join(" ") : null
    ));
  } catch (error) {
    process.stderr.write(`featured modules: 封面取色失败，沿用兜底色 (${error.message})\n`);
    return regularBannerFiles.map(() => null);
  }
};
const coverTones = sampleCoverTones();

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
try {
  const demoModule = await server.ssrLoadModule("/src/featured-modules-demo.jsx");
  body = renderToStaticMarkup(
    React.createElement(demoModule.FeaturedModulesDemo, {
      apps,
      games,
      regularCovers,
      gameCovers,
      editorApps,
      coverTones,
    }),
  );
  moduleBodies = Object.fromEntries(
    MODULE_GROUPS.map((group) => [
      group.id,
      renderToStaticMarkup(
        React.createElement(demoModule.FeaturedModulesDemo, {
          apps,
          games,
          regularCovers,
          gameCovers,
          editorApps,
          coverTones,
          only: group.id,
          editorPages: ["v2_editor_app", "v2_editor_text", "v2_editor_one_app"].includes(group.id),
        }),
      ),
    ]),
  );
} finally {
  await server.close();
}

const toRelativeIcons = (source) => source.split("../icons/figma/").join("./icons/figma/");
const rewriteAssets = (html) => html
  .split('data-icon-source="icons/figma/player/oic_player_triangle_right_fill_s.svg"')
  .join('data-icon-source="assets/player_s.svg"')
  .split('src="/player/oic_player_triangle_right_fill_s.svg"')
  .join('src="./assets/player_s.svg"')
  .split('href="/player/oic_player_triangle_right_fill_s.svg"')
  .join('href="./assets/player_s.svg"')
  .split('src="/icons/figma/')
  .join('src="./icons/figma/')
  .split('&quot;/icons/figma/')
  .join('&quot;./icons/figma/')
  .split("(/icons/figma/")
  .join("(./icons/figma/");

const customCss = `
/* 四模块交付 Demo 外壳。卡片本体样式来自同源 styles.css / device-preview.css。 */
:root {
  --dp-motion-press: ${MOTION.press.duration}ms;
  --dp-ease-press: ${MOTION.press.easing};
}
body { margin: 0; min-width: 320px; background: var(--color-ui-basic-bg-base-2); }
.md-shell { min-height: 100vh; padding: var(--android-size-24); }
.md-top { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--android-g-list-item-4); max-width: 1360px; margin: 0 auto var(--android-size-20); }
.md-top h1 { margin: 0 0 var(--android-size-8); color: var(--color-ui-basic-text-1); font-size: var(--android-size-24); }
.md-top p { margin: 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
.md-controls { display: flex; flex-wrap: wrap; gap: var(--android-size-8); }
.md-controls button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-g-list-item-4); font: inherit; cursor: pointer; }
.md-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
.md-mode-note { max-width: 1360px; margin: 0 auto var(--android-size-12); color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
.md-board { display: flex; justify-content: center; max-width: 100%; overflow-x: auto; padding-bottom: var(--android-size-24); }
.md-demo {
  --md-width: 360px;
  --md-screen: var(--android-spacing-screen-margin-phone);
  --md-gap: var(--android-spacing-list-item-gap-phone);
  --md-count: 1;
  --md-ranking-count: 1;
  --md-rank-width: 261px;
  --md-shelf-start: var(--android-spacing-list-item-padding-phone);
  --md-app-count: 4;
  --md-app-grid-pad: var(--android-spacing-app-grid-padding-phone);
  --md-three-count: 1;
  --md-app-group-pad: var(--android-spacing-app-group-padding-phone);
  width: var(--md-width);
  flex: 0 0 auto;
  border-radius: var(--android-r-l1);
  background: var(--color-ui-basic-bg-base-3);
  overflow: hidden;
}
.md-demo[data-only="v2_icon_text"] { background: var(--color-ui-basic-fill-element-3); }
.md-device[hidden] { display: none; }
.md-editor-page {
  --md-editor-height: 800px;
  position: relative;
  display: flex;
  height: var(--md-editor-height);
  flex-direction: column;
  background: var(--color-ui-basic-bg-base-1);
}
.md-editor-page[hidden] { display: none; }
.md-demo[data-mode="pad-portrait"] .md-editor-page { --md-editor-height: 1000px; }
.md-demo[data-mode="pad-landscape"] .md-editor-page { --md-editor-height: 720px; }
.md-editor-bar { display: flex; align-items: center; gap: var(--android-g-list-item-2); padding: var(--android-size-12) var(--md-screen); color: var(--color-ui-basic-text-1); }
.md-editor-back { border: 0; border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); color: var(--color-ui-basic-text-1); padding: var(--android-p-list-item-1) var(--android-g-list-item-3); font: inherit; cursor: pointer; }
.md-editor-frame { display: flex; min-height: 0; flex: 1 1 auto; }
.md-editor-frame > .editor-detail { min-height: 0; }
/* 二级页沿用同一份卡片规则：Phone 铺满；Pad 竖屏 70% / 横屏 50%，高 90% 居中。 */
.md-demo[data-mode="pad-portrait"] .md-editor-frame > .editor-detail,
.md-demo[data-mode="pad-landscape"] .md-editor-frame > .editor-detail {
  --editor-screen-margin: var(--android-spacing-screen-margin-pad);
  --editor-app-grid-padding: var(--android-spacing-app-grid-padding-pad);
  --editor-list-item-padding: var(--android-spacing-list-item-padding-pad);
}
/* Pad 采用整页画板：返回栏浮在页面上方，卡片按整页高度的 90% 居中。
   若按内容区计算，返回栏会吃掉 10% 中的一部分，卡片只剩八成多高。 */
.md-demo[data-mode="pad-portrait"] .md-editor-bar,
.md-demo[data-mode="pad-landscape"] .md-editor-bar {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 2;
  width: max-content;
}
.md-demo[data-mode="pad-portrait"] .md-editor-frame,
.md-demo[data-mode="pad-landscape"] .md-editor-frame {
  height: 100%;
  flex: 1 1 auto;
}
.md-demo[data-mode="pad-portrait"] .md-editor-frame > .editor-detail .editor-detail-card,
.md-demo[data-mode="pad-landscape"] .md-editor-frame > .editor-detail .editor-detail-card {
  width: 70%;
  height: calc(var(--md-editor-height) * 0.9);
  align-self: center;
  border-radius: var(--android-r-l1);
}
.md-demo[data-mode="pad-landscape"] .md-editor-frame > .editor-detail .editor-detail-card {
  width: 50%;
}
.md-demo[data-mode="pad-portrait"] {
  --md-width: 800px;
  --md-screen: var(--android-spacing-screen-margin-pad);
  --md-gap: var(--android-spacing-list-item-gap-pad);
  --md-count: 2;
  --md-ranking-count: 2;
  --md-rank-width: 315px;
  --md-shelf-start: var(--android-spacing-list-item-padding-pad);
  --md-app-count: 8;
  --md-app-grid-pad: var(--android-spacing-app-grid-padding-pad);
  --md-three-count: 2;
  --md-app-group-pad: var(--android-spacing-app-group-padding-pad);
}
.md-demo[data-mode="pad-landscape"] {
  --md-width: 1280px;
  --md-screen: var(--android-spacing-screen-margin-pad);
  --md-gap: var(--android-spacing-list-item-gap-pad);
  --md-count: 3;
  --md-ranking-count: 3;
  --md-rank-width: 365px;
  --md-shelf-start: var(--android-spacing-list-item-padding-pad);
  --md-app-count: 12;
  --md-app-grid-pad: var(--android-spacing-app-grid-padding-pad);
  --md-three-count: 3;
  --md-app-group-pad: var(--android-spacing-app-group-padding-pad);
}
.md-device { display: grid; gap: 0; min-width: 0; }
.md-section { display: grid; width: 100%; gap: 0; min-width: 0; padding-block-start: var(--android-spacing-list-item-padding-phone); }
.md-demo[data-mode="pad-portrait"] .md-section,
.md-demo[data-mode="pad-landscape"] .md-section { padding-block-start: var(--android-spacing-list-item-padding-pad); }
.md-section > .section-title-bar { padding-inline-start: var(--md-screen); padding-inline-end: var(--md-app-group-pad); }
.md-section-meta { display: flex; flex-wrap: wrap; gap: var(--android-g-list-item-1); padding: var(--android-g-list-item-2) var(--md-screen) 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
.md-module-id { color: var(--color-ui-basic-text-2); font-family: var(--font-mono); font-size: var(--android-size-12); font-weight: 400; }
.md-card-track { --dp-card-gap: var(--md-gap); --dp-card-count: var(--md-count); padding-inline-start: var(--md-screen); padding-inline-end: var(--md-screen); scroll-padding-inline-start: var(--md-screen); scroll-padding-inline-end: var(--md-screen); }
.md-grid-banner-track { --dp-card-count: 2; }
.md-demo[data-mode="pad-portrait"] .md-grid-banner-track { --dp-card-count: 4; --dp-screen-margin: var(--android-spacing-screen-margin-pad); --dp-grid-gap: var(--android-spacing-list-item-padding-pad); }
.md-demo[data-mode="pad-landscape"] .md-grid-banner-track { --dp-card-count: 6; --dp-screen-margin: var(--android-spacing-screen-margin-pad); --dp-grid-gap: var(--android-spacing-list-item-padding-pad); }
.md-card-track > .card-group-immersive,
.md-card-track > .card-group-regular { border: 0; }
.md-ranking-track { --dp-ranking-gap: var(--md-gap); --dp-ranking-count: var(--md-ranking-count); --dp-ranking-card-width: var(--md-rank-width); padding-inline-start: var(--md-screen); padding-inline-end: var(--md-screen); scroll-padding-inline-start: var(--md-screen); scroll-padding-inline-end: var(--md-screen); }
.md-ranking-track > .ranking-card { flex: 0 0 var(--md-rank-width); width: var(--md-rank-width); min-width: 0; border: 0; }
.md-grid-bar { width: 100%; min-width: 0; }
.md-grid-bar .grid-tab-demo-bar { width: 100%; gap: var(--md-gap); padding-inline: var(--md-screen); }
.md-demo[data-mode="pad-portrait"] .md-grid-bar .grid-tab-demo-element,
.md-demo[data-mode="pad-landscape"] .md-grid-bar .grid-tab-demo-element { flex: 1 0 0; min-width: 1px; }
.md-app-shelf { --dp-app-collection-count: var(--md-app-count); --dp-app-collection-icon-peek: calc(var(--md-screen) / 2); gap: 0; padding-inline-start: var(--md-shelf-start); padding-inline-end: 0; scroll-padding-inline-start: var(--md-shelf-start); scroll-padding-inline-end: 0; }
.md-three-track[data-kind="three"] { --dp-ranking-icon-peek: calc(var(--md-screen) / 2); --dp-ranking-peek: calc(var(--dp-ranking-icon-peek) + var(--android-size-12)); --dp-ranking-count: var(--md-three-count); --dp-ranking-gap: 0; padding-inline-start: var(--md-app-grid-pad); padding-inline-end: var(--md-app-grid-pad); scroll-padding-inline-start: var(--md-app-grid-pad); scroll-padding-inline-end: var(--md-app-grid-pad); }
.md-three-track[data-kind="three"] > .ranking-three { flex: 0 0 calc((100% + var(--md-app-grid-pad) - var(--dp-ranking-peek)) / var(--dp-ranking-count)); }
.card-group-immersive,
.card-group-regular,
.card-group-grid-banner,
.card-group-editor-single,
.card-group-editor-multi,
.ranking-card { transition: opacity var(--dp-motion-press, ${MOTION.press.duration}ms) var(--dp-ease-press, ${MOTION.press.easing}); }
.card-group-immersive.is-demo-pressed,
.card-group-regular.is-demo-pressed,
.card-group-grid-banner.is-demo-pressed,
.card-group-editor-single.is-demo-pressed,
.card-group-editor-multi.is-demo-pressed,
.ranking-card.is-demo-pressed { opacity: .8; }
.md-rules { max-width: 1360px; margin: var(--android-size-24) auto 0; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: var(--android-size-24); color: var(--color-ui-basic-text-1); }
.md-rules h2 { margin: 0 0 var(--android-g-list-item-4); font-size: var(--android-style-type-title1-bold-font-size); }
.md-rules table { width: 100%; border-collapse: collapse; font-size: var(--android-size-12); }
.md-rules th, .md-rules td { border-bottom: 1px solid var(--color-ui-basic-line-1); padding: var(--android-g-list-item-2) var(--android-g-list-item-3); text-align: left; }
.md-rules th { color: var(--color-ui-basic-text-2); font-weight: 600; }
.md-meta { max-width: 1360px; margin: var(--android-size-16) auto 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
@media (max-width: 640px) {
  .md-shell { padding: var(--android-size-8); }
  .md-rules { padding: var(--android-size-12); overflow-x: auto; }
}
`;

const appCss = toRelativeIcons([
  "/* Featured modules demo · 与内容区共用样式，请勿手改 */",
  read("generated/card-gradients.css"),
  stripLeadingImports(read("src/styles.css")),
  stripLeadingImports(read("src/device-preview.css")),
  stripLeadingImports(read("src/shell-components.css")),
  stripLeadingImports(read("src/editor-detail.css")),
  customCss,
].join("\n"));

const htmlBody = rewriteAssets(body);
const combinedModuleIds = [
  "v2_highlight_immersive",
  "v2_app_rank",
  "v2_highlight_game_booking",
  "v2_highlight_normal",
];
const rulesTableFor = (ids) => ids
  .map((id) => MODULE_GROUPS.find((group) => group.id === id))
  .filter(Boolean)
  .map((group) => `<tr><td>${group.group_type_code}</td><td>${group.group_type_name}</td><td>${group.size}</td><td>${group.adaptation}</td><td>${group.peek}</td></tr>`)
  .join("");
const rulesTable = rulesTableFor(combinedModuleIds);
const rulesSectionFor = (table) => `<section class="md-rules">
      <h2>卡片露边与适配规则</h2>
      <table>
        <thead><tr><th>group_type_code</th><th>group_type_name</th><th>尺寸</th><th>适配</th><th>露边</th></tr></thead>
        <tbody>${table}</tbody>
      </table>
      <p>档位按窗口可用宽度判断：&lt;600dp 为 Phone；600–1079dp 为 Pad 竖屏；≥1080dp 为 Pad 横屏。</p>
    </section>`;

const html = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>精选四模块 · 重点内容卡 / 排行卡 / 游戏预约 / 常规卡</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
</head>
<body>
  <main class="md-shell">
    <div class="md-top">
      <div>
        <h1>精选四模块</h1>
        <p>重点内容卡（沉浸卡）· 排行卡 · 游戏预约 · 常规卡</p>
      </div>
      <div class="md-controls" role="group" aria-label="适配档位">
        <button type="button" data-mode="phone" class="active">Phone 360</button>
        <button type="button" data-mode="pad-portrait">Pad 竖屏 800</button>
        <button type="button" data-mode="pad-landscape">Pad 横屏 1280</button>
        <button type="button" data-theme="dark">深色</button>
      </div>
    </div>
    <p class="md-mode-note" id="md-mode-note">Phone 360dp · 适配档位与露边见下方模块规则</p>
    <div class="md-board">${htmlBody}</div>
    ${rulesSectionFor(rulesTable)}
    <p class="md-meta">Demo 由 src/featured-modules-demo.jsx 预渲染；卡片本体与站点内容区同源。</p>
  </main>
  <script>
    (function () {
      var demo = document.querySelector('.md-demo');
      var note = document.getElementById('md-mode-note');
      var labels = {
        phone: 'Phone 360dp · 适配档位与露边见下方模块规则',
        'pad-portrait': 'Pad 竖屏 800dp · 适配档位与露边见下方模块规则',
        'pad-landscape': 'Pad 横屏 1280dp · 适配档位与露边见下方模块规则'
      };
      document.querySelectorAll('[data-mode]').forEach(function (button) {
        button.addEventListener('click', function () {
          demo.dataset.mode = button.dataset.mode;
          document.querySelectorAll('[data-mode]').forEach(function (item) {
            item.classList.toggle('active', item === button);
          });
          note.textContent = labels[button.dataset.mode];
        });
      });
      var themeButton = document.querySelector('[data-theme="dark"]');
      themeButton.addEventListener('click', function () {
        var root = document.documentElement;
        var dark = root.dataset.theme === 'dark';
        root.classList.add('theme-fade');
        root.dataset.theme = dark ? 'light' : 'dark';
        themeButton.textContent = dark ? '深色' : '浅色';
        window.setTimeout(function () { root.classList.remove('theme-fade'); }, 240);
      });

      function bindPress(element, onDown, onUp) {
        element.addEventListener('pointerdown', onDown);
        element.addEventListener('pointerup', onUp);
        element.addEventListener('pointercancel', onUp);
        element.addEventListener('pointerleave', onUp);
      }

      document.querySelectorAll('.ds-button-specimen, .ds-player-button').forEach(function (button) {
        bindPress(button,
          function () { button.classList.add('state-pressed'); },
          function () { button.classList.remove('state-pressed'); });
      });

      document.querySelectorAll('.list-item-app-specimen.is-page').forEach(function (row) {
        bindPress(row,
          function (event) {
            if (event.target.closest('button')) return;
            row.classList.add('is-pressed');
          },
          function () { row.classList.remove('is-pressed'); });
      });

      document.querySelectorAll('.app-collection-card').forEach(function (card) {
        var content = card.querySelector('.app-collection-content');
        if (!content) return;
        bindPress(card,
          function (event) {
            if (event.target.closest('button')) return;
            content.classList.add('state-pressed');
          },
          function () { content.classList.remove('state-pressed'); });
      });

      document.querySelectorAll('.card-group-immersive, .card-group-regular, .card-group-grid-banner, .card-group-editor-single, .card-group-editor-multi, .ranking-card').forEach(function (card) {
        bindPress(card,
          function (event) {
            if (event.target.closest('button')) return;
            card.classList.add('is-demo-pressed');
          },
          function () { card.classList.remove('is-demo-pressed'); });
      });

      document.querySelectorAll('.grid-tab-demo-element').forEach(function (item) {
        item.addEventListener('click', function () {
          document.querySelectorAll('.grid-tab-demo-element').forEach(function (other) {
            other.setAttribute('aria-selected', other === item ? 'true' : 'false');
          });
        });
      });

      /* 小编推荐：点卡片进入页面内二级详情（不是浮窗），返回时恢复列表滚动位置。 */
      var demoDevice = document.querySelector('.md-demo .md-device');
      var savedScroll = 0;
      function showEditor(scheme, card) {
        /* 小编推荐文本卡的二级页在单应用 / 多应用之间随机；多应用卡固定多应用。 */
        if (card && card.dataset.editorRandom === 'true') {
          scheme = Math.random() < 0.5 ? 'editor-single' : 'editor-multi';
        }
        savedScroll = window.scrollY;
        demoDevice.hidden = true;
        document.querySelectorAll('[data-editor-page]').forEach(function (page) {
          page.hidden = page.dataset.editorPage !== scheme;
        });
        /* 头图跟随被点击的卡：封面取该卡自己的那张，位置与规则与卡片头部一致。 */
        var page = document.querySelector('[data-editor-page="' + scheme + '"]');
        var cardCover = card && card.querySelector('.card-group-cover, .card-group-multi-cover');
        var heroCover = page && page.querySelector('.editor-detail-hero .editor-detail-hero-image');
        if (cardCover && heroCover) heroCover.src = cardCover.currentSrc || cardCover.src;
        /* 头图的标题 / 说明与封面用同一份文案，避免所有卡进来都是同一段固定文案。 */
        var copy = card && card.querySelector('.card-group-supportive-copy');
        var heroTitle = page && page.querySelector('.editor-detail-hero-copy strong');
        var heroDesc = page && page.querySelector('.editor-detail-hero-copy small');
        if (copy && heroTitle && copy.querySelector('strong')) heroTitle.textContent = copy.querySelector('strong').textContent;
        if (copy && heroDesc && copy.querySelector('small')) heroDesc.textContent = copy.querySelector('small').textContent;
        window.scrollTo(0, 0);
      }
      function closeEditor() {
        document.querySelectorAll('[data-editor-page]').forEach(function (page) { page.hidden = true; });
        demoDevice.hidden = false;
        /* 双帧：列表恢复布局后文档高度才回到原值，立刻滚会被截断 */
        window.requestAnimationFrame(function () {
          window.requestAnimationFrame(function () { window.scrollTo(0, savedScroll); });
        });
      }
      document.querySelectorAll('[data-editor-card]').forEach(function (card) {
        card.addEventListener('click', function (event) {
          if (event.target.closest('button')) return;
          showEditor(card.dataset.editorCard, card);
        });
        card.addEventListener('keydown', function (event) {
          if (event.key !== 'Enter' && event.key !== ' ') return;
          event.preventDefault();
          showEditor(card.dataset.editorCard, card);
        });
      });
      document.querySelectorAll('[data-editor-close]').forEach(function (button) {
        button.addEventListener('click', closeEditor);
      });
      document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape') return;
        if (!document.querySelector('[data-editor-page]:not([hidden])')) return;
        closeEditor();
      });

      /* 滚动悬浮单应用卡：单应用组滚出顶部才向上渐显；
         底部独立应用卡的图标刚进入视口就快速向下退场。 */
      document.querySelectorAll('[data-editor-page]').forEach(function (page) {
        var scrollEl = page.querySelector('.editor-detail-scroll');
        var bodyEl = page.querySelector('.editor-detail-body');
        var cardEl = page.querySelector('.editor-detail-bottom-layer');
        if (!scrollEl || !bodyEl || !cardEl) return;
        var frame = 0;
        var shown = null;
        function update() {
          frame = 0;
          /* 单应用内容区已没有单应用组：以内容区第一项滚出顶部作为显示起点。 */
          var single = bodyEl.firstElementChild;
          if (!single) return;
          var viewport = scrollEl.getBoundingClientRect();
          var singleGone = single.getBoundingClientRect().bottom < viewport.top;
          var bottomIcon = bodyEl.querySelector('[data-editor-block="bottomApp"] .editor-detail-bottom-icon');
          var bottomRevealed = bottomIcon ? bottomIcon.getBoundingClientRect().top < viewport.bottom : false;
          var show = singleGone && !bottomRevealed;
          if (show === shown) return;
          shown = show;
          cardEl.style.transitionDuration = show ? '160ms' : '110ms';
          cardEl.style.transform = show ? 'translateY(0)' : 'translateY(100%)';
          cardEl.style.opacity = show ? '1' : '0';
          cardEl.dataset.visible = show ? 'true' : 'false';
        }
        scrollEl.addEventListener('scroll', function () {
          if (frame) return;
          frame = requestAnimationFrame(update);
        }, { passive: true });
        update();
      });
    })();
  </script>
</body>
</html>`;

const iconNames = new Set();
for (const source of [appCss, html]) {
  for (const rest of source.split("./icons/figma/").slice(1)) {
    const match = rest.match(/^[A-Za-z0-9_./-]+?[.]svg/);
    if (match) iconNames.add(match[0]);
  }
}

fs.rmSync(demoSourceDir, { recursive: true, force: true });
fs.mkdirSync(demoSourceDir, { recursive: true });
fs.writeFileSync(path.join(demoSourceDir, "index.html"), html);
fs.writeFileSync(path.join(demoSourceDir, "app.css"), appCss);

fs.rmSync(packageRoot, { recursive: true, force: true });
fs.mkdirSync(demoRoot, { recursive: true });
fs.copyFileSync(path.join(demoSourceDir, "index.html"), path.join(demoRoot, "index.html"));
fs.copyFileSync(path.join(projectRoot, "generated", "tokens.css"), path.join(demoRoot, "tokens.css"));
fs.copyFileSync(path.join(demoSourceDir, "app.css"), path.join(demoRoot, "app.css"));

const assetsDir = path.join(demoRoot, "assets");
fs.mkdirSync(path.join(assetsDir, "games"), { recursive: true });
fs.mkdirSync(path.join(assetsDir, "apps"), { recursive: true });
fs.mkdirSync(path.join(assetsDir, "grid-banner"), { recursive: true });
for (const name of Array.from({ length: 7 }, (_, index) => `material-0${index + 1}.png`)) {
  copy(
    path.join(projectRoot, "public", "grid-banner", name),
    path.join(assetsDir, "grid-banner", name),
  );
}
for (const entry of BANNER_COVERS.regular.slice(0, 5)) {
  copy(path.join(projectRoot, "public", entry), path.join(assetsDir, path.basename(entry)));
}
for (const entry of BANNER_COVERS.game.slice(0, 5)) {
  copy(path.join(projectRoot, "public", entry), path.join(assetsDir, path.basename(entry)));
}
for (const game of games) {
  copy(
    path.join(projectRoot, "generated", "device-preview", "media", "games", path.basename(game.iconLocal)),
    path.join(assetsDir, "games", path.basename(game.iconLocal)),
  );
}
for (const app of editorApps) {
  copy(
    path.join(projectRoot, "generated", "device-preview", "media", "apps", path.basename(app.iconUrl)),
    path.join(assetsDir, "apps", path.basename(app.iconUrl)),
  );
}
copy(
  path.join(projectRoot, "public", "player", "oic_player_triangle_right_fill_s.svg"),
  path.join(assetsDir, "player_s.svg"),
);

const iconSources = [path.join(projectRoot, "icons", "figma"), path.join(projectRoot, "public", "icons", "figma")];
for (const name of [...iconNames].sort()) {
  const source = iconSources.map((dir) => path.join(dir, name)).find((file) => fs.existsSync(file));
  if (source) copy(source, path.join(demoRoot, "icons", "figma", name));
}

const readme = `# 精选四模块 · 重点内容卡 / 排行卡 / 游戏预约 / 常规卡

本包把精选页的四个内容模块放在同一份可交互 Demo 中，结构与站点内容区同源。

## 模块

1. v2_highlight_immersive · 重点突出位卡-沉浸式：封面 + 播放 + 应用行；卡片高度 246dp。
2. v2_app_rank · 排行卡：SectionTitleBar 大 + 3 条 ListItemApp Card；卡片高度 246dp。
3. v2_highlight_game_booking · 游戏预约：常规卡母版 + ListItemApp Page 两字段；应用名 → 预约时间，字段间距 3px，无行分隔线，按钮文案「预约」。
4. v2_highlight_normal · 常规卡：封面 + 应用行；卡片高度 228dp。

11 个模块组的完整命名、标题、卡片与露边规则见 MODULE_GROUPS.md。

## 打开方式

直接打开 demo/index.html。顶部可切换 Phone 360、Pad 竖屏 800、Pad 横屏 1280 三档，并支持深浅色。

## 露边与适配

档位按窗口可用宽度判断：<600dp 为 Phone；600–1079dp 为 Pad 竖屏；≥1080dp 为 Pad 横屏。

| 模块 | 档位 | 卡宽 | 卡间距 | 末张露边 |
| --- | --- | ---: | ---: | ---: |
| 重点内容卡 / 游戏预约 / 常规卡 | Phone 360 | 328dp（1.1 档） | 8dp | 8dp |
| 重点内容卡 / 游戏预约 / 常规卡 | Pad 竖屏 800 | 362dp（2.1 档） | 16dp | 14dp |
| 重点内容卡 / 游戏预约 / 常规卡 | Pad 横屏 1280 | 396dp（3.1 档） | 16dp | 14dp |
| 排行卡 | Phone 360 | 261dp | 8dp | 75dp |
| 排行卡 | Pad 竖屏 800 | 315dp | 16dp | 108dp |
| 排行卡 | Pad 横屏 1280 | 365dp | 16dp | 107dp |

内容卡片并列的公式：卡宽 =（内容宽 −（N−1）× gap）÷ N；露边 = screen_margin − gap。
排行卡按公式算出档位后取整数卡宽，避免露边出现小数：Phone 261dp / 露 75dp，Pad 竖屏 315dp / 露 108dp，Pad 横屏 365dp / 露 107dp。

各档都按整数列数（1 / 2 / 3）计算宽度；1.1 / 2.1 / 3.1 的小数位只表示下一张卡露边，不参与除数。列宽低于最小宽度时，先收起露边，再降一档。

侧滑规则：一次吸一张卡，不显示滚动条，横滑不带动父级滚动；露边只在后面还有卡片时出现。

## Token 来源

- screen_margin：Phone 16dp / Pad 30dp。
- list_item_gap：Phone 8dp / Pad 16dp。
- 卡片圆角、字体、颜色、间距全部来自 tokens.css 与同源组件样式。
`;

const rules = `# 适配规则（四模块交付）

## 1. 档位判定

按窗口可用宽度分档，不按横竖屏判断：

| 档位 | 窗口宽度 | 典型设备 |
| --- | --- | --- |
| Phone | < 600dp | 手机 |
| Pad 竖屏 | 600–1079dp | Pad 竖屏、折叠屏展开 |
| Pad 横屏 | ≥ 1080dp | Pad 横屏 |

## 2. 内容卡片并列（重点内容卡 / 游戏预约 / 常规卡）

    W_avail = 窗口宽度 − 2 × screen_margin
    cardW   = (W_avail − (N − 1) × gap) ÷ N
    peek    = screen_margin − gap

| 档位 | 完全展示卡数 N | 卡宽 | gap | 末张露边 |
| --- | ---: | ---: | ---: | ---: |
| Phone 360 | 1 | 328dp | 8dp | 8dp |
| Pad 竖屏 800 | 2 | 362dp | 16dp | 14dp |
| Pad 横屏 1280 | 3 | 396dp | 16dp | 14dp |

档位名 1.1 / 2.1 / 3.1 的小数位只表示露边，宽度计算永远使用整数 N。

## 3. 排行卡

    cardW = max(261, (屏宽 − 2 × screen_margin − 78 − N × gap) ÷ N)

最小卡宽 261dp 的 30% 为 78.3dp，规则按 78dp 预留后取整数卡宽。Phone 上卡宽触底 261dp，实际露边 75dp；Pad 竖屏卡宽 315dp、露 108dp；Pad 横屏卡宽 365dp、露 107dp。

| 档位 | N | 卡宽 | gap | 实际末张露边 |
| --- | ---: | ---: | ---: | ---: |
| Phone 360 | 1 | 261dp | 8dp | 75dp |
| Pad 竖屏 800 | 2 | 315dp | 16dp | 108dp |
| Pad 横屏 1280 | 3 | 365dp | 16dp | 107dp |

## 4. 侧滑行为

- 轨道左右各留一份 screen_margin，末张之后仍保留同一份留白。
- 一次吸附一张卡；CSS 使用 scroll-snap-type: x mandatory。
- 不显示滚动条；overscroll-behavior-x: contain，横滑不带动父级。
- 露边只在后面还有内容时出现；滑到末张时不再强制留白。
- 卡片数量不足时按同一规则等分展示，不补占位。

## 5. 游戏预约两字段行

- 字段顺序：应用名 → 预约时间。
- 文本组间距 3px；行内不画分隔线。
- 图标 50dp，右侧按钮文案「预约」，按钮外观沿用 V03 默认样式。
`;

fs.writeFileSync(path.join(packageRoot, "README.md"), readme);
fs.writeFileSync(path.join(packageRoot, "ADAPTATION_RULES.md"), rules);
const moduleGroupsDoc = [
  "# 精选频道 11 个模块组命名与规则",
  "",
  "所有研发、设计、测试沟通统一使用 v2_* 标识。模块定义包含标题、卡片结构、适配方式和露边规则。",
  "",
  "| group_type_code | group_type_name | 标题 | 卡片 | 适配 | 露边 |",
  "| --- | --- | --- | --- | --- | --- |",
  ...MODULE_GROUPS.map((group) =>
    `| ${group.group_type_code} | ${group.group_type_name} | ${group.title} | ${group.card} | ${group.size}；${group.adaptation} | ${group.peek} |`,
  ),
  "",
].join("\n");
fs.writeFileSync(path.join(packageRoot, "MODULE_GROUPS.md"), moduleGroupsDoc);
fs.writeFileSync(
  path.join(packageRoot, "IMPLEMENTATION.md"),
  `# 实现说明

- Demo 结构来自 src/featured-modules-demo.jsx，直接复用 main.jsx 的 CardGroupImmersive、RankingCardGroup、CardGroupRegular 与 ListItemAppSpecimen。
- 样式来自 src/styles.css、src/device-preview.css 与 generated/card-gradients.css，构建时合并到 demo/app.css。
- 主题变量来自 generated/tokens.css；游戏图标与封面已复制到 demo/assets/，不依赖站点路由。
- 重建命令：npm run build:featured-modules（需要先生成 generated/device-preview/data/games.json）。
- 适配规则见 ADAPTATION_RULES.md；完整卡片组响应式规则见 references/card-groups-responsive-rule.md。
`,
);
fs.mkdirSync(path.join(packageRoot, "references"), { recursive: true });
copy(
  path.join(repoRoot, "05-docs", "card-groups-responsive-rule.md"),
  path.join(packageRoot, "references", "card-groups-responsive-rule.md"),
);
fs.writeFileSync(
  path.join(packageRoot, "spec.json"),
  JSON.stringify({
    name: packageName,
    title: "精选四模块",
    moduleGroups: MODULE_GROUPS,
    deliveredModules: ["v2_highlight_immersive", "v2_app_rank", "v2_highlight_game_booking", "v2_highlight_normal"],
    breakpoints: { phone: 600, padPortrait: 1080, padLandscape: 1080 },
    rules: {
      contentCard: { phone: { width: 328, gap: 8, peek: 8 }, padPortrait: { width: 362, gap: 16, peek: 14 }, padLandscape: { width: 396, gap: 16, peek: 14 } },
      rankingCard: { minWidth: 261, reservePeek: 78, phone: { width: 261, gap: 8, peek: 75 }, padPortrait: { width: 315, gap: 16, peek: 108 }, padLandscape: { width: 365, gap: 16, peek: 107 } },
      reservationRow: { fields: ["应用名", "预约时间"], textGap: 3, divider: false, action: "预约", iconSize: 50 },
    },
  }, null, 2),
);
fs.writeFileSync(
  path.join(packageRoot, "CHANGELOG.md"),
  `# CHANGELOG\n\n## 2026-11-25\n\n- 游戏预约卡文本改为两字段：应用名 → 预约时间；移除一句话描述。\n\n## 2026-10-22\n\n- 新增精选四模块合并交付：重点内容卡（沉浸卡）、排行卡、游戏预约、常规卡。\n- 游戏预约采用 ListItemApp Page 三字段：应用名 → 预约时间 → 一句话描述；文本间距 3px，无分隔线，按钮「预约」。\n`,
);

try {
  fs.rmSync(path.join(packagesDir, `${packageName}.zip`), { force: true });
  execFileSync("zip", ["-qr", `${packageName}.zip`, packageName], { cwd: packagesDir });
} catch (error) {
  fs.writeFileSync(
    path.join(packagesDir, `${packageName}.zip.txt`),
    `zip command was not available. Use the ${packageName}/ folder directly.\n${error.message}\n`,
  );
}

/* 11 个模块分别交付到桌面：每个 zip 都保持组件 DEMO 的结构，
   demo/index.html 只渲染对应模块，避免研发从合并包里再拆。 */
const androidBaseDirs = [
  path.join(packagesDir, "card-groups", "android"),
  path.join(packagesDir, "grid-tab", "android"),
  path.join(packagesDir, "list-app-collection", "android"),
  path.join(packagesDir, "list-item-app", "android"),
];
const moduleXmlSpecs = {
  v2_highlight_immersive: {
    file: "lenovo_v2_highlight_immersive.xml",
    contentFile: "lenovo_v2_highlight_immersive_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_featured.xml"),
    width: 328,
    height: 246,
  },
  v2_icon_text: {
    file: "lenovo_v2_icon_text.xml",
    contentFile: "lenovo_v2_icon_text_content.xml",
    source: path.join(packagesDir, "grid-tab", "android", "components", "lenovo_grid_tab_phone.xml"),
    padSource: path.join(packagesDir, "grid-tab", "android", "components", "lenovo_grid_tab_pad.xml"),
    padFile: "lenovo_v2_icon_text_pad.xml",
    width: 360,
    height: 40,
  },
  v2_app_one: { file: "lenovo_v2_app_one.xml", contentFile: "lenovo_v2_app_one_content.xml", width: 82, height: 139 },
  v2_app_three: {
    file: "lenovo_v2_app_three.xml",
    contentFile: "lenovo_v2_app_three_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_ranking_three.xml"),
    width: 336,
    height: 243,
  },
  v2_editor_app: {
    file: "lenovo_v2_editor_app.xml",
    contentFile: "lenovo_v2_editor_app_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_editor_multi.xml"),
    width: 328,
    height: 246,
  },
  v2_editor_one_app: {
    file: "lenovo_v2_editor_one_app.xml",
    contentFile: "lenovo_v2_editor_one_app_content.xml",
    width: 328,
    height: 246,
  },
  v2_app_rank: {
    file: "lenovo_v2_app_rank.xml",
    contentFile: "lenovo_v2_app_rank_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_ranking_card.xml"),
    width: 328,
    height: 246,
    minWidth: 261,
  },
  v2_highlight_normal: {
    file: "lenovo_v2_highlight_normal.xml",
    contentFile: "lenovo_v2_highlight_normal_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_regular.xml"),
    width: 328,
    height: 228,
  },
  v2_editor_text: {
    file: "lenovo_v2_editor_text.xml",
    contentFile: "lenovo_v2_editor_text_content.xml",
    source: path.join(packagesDir, "card-groups", "android", "components", "lenovo_card_group_editor_single.xml"),
    width: 328,
    height: 184,
  },
  v2_highlight_game_booking: { file: "lenovo_v2_highlight_game_booking.xml", contentFile: "lenovo_v2_highlight_game_booking_content.xml", width: 328, height: 228 },
  v2_grid_banner: {
    file: "lenovo_v2_grid_banner.xml",
    contentFile: "lenovo_v2_grid_banner_content.xml",
    itemFile: "lenovo_v2_grid_banner_item.xml",
    width: 160,
    height: 160,
  },
};

/* 每个包只保留该模块真正依赖的组件 XML。 */
const moduleComponentDeps = {
  v2_highlight_immersive: ["lenovo_v2_highlight_immersive.xml", "lenovo_v2_highlight_immersive_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_icon_text: ["lenovo_v2_icon_text.xml", "lenovo_v2_icon_text_content.xml", "lenovo_v2_icon_text_pad.xml", "lenovo_list_section_title_bar.xml"],
  v2_app_one: ["lenovo_v2_app_one.xml", "lenovo_v2_app_one_content.xml", "lenovo_list_collection_card.xml", "lenovo_list_section_title_bar.xml"],
  v2_app_three: ["lenovo_v2_app_three.xml", "lenovo_v2_app_three_content.xml", "lenovo_list_app_item.xml", "lenovo_list_section_title_bar.xml"],
  v2_editor_app: ["lenovo_v2_editor_app.xml", "lenovo_v2_editor_app_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_editor_one_app: ["lenovo_v2_editor_one_app.xml", "lenovo_v2_editor_one_app_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_app_rank: ["lenovo_v2_app_rank.xml", "lenovo_v2_app_rank_content.xml", "lenovo_list_section_title_bar.xml", "lenovo_card_group_ranking_item.xml"],
  v2_highlight_normal: ["lenovo_v2_highlight_normal.xml", "lenovo_v2_highlight_normal_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_editor_text: ["lenovo_v2_editor_text.xml", "lenovo_v2_editor_text_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_highlight_game_booking: ["lenovo_v2_highlight_game_booking.xml", "lenovo_v2_highlight_game_booking_content.xml", "lenovo_list_section_title_bar.xml"],
  v2_grid_banner: ["lenovo_v2_grid_banner.xml", "lenovo_v2_grid_banner_content.xml", "lenovo_v2_grid_banner_item.xml", "lenovo_list_section_title_bar.xml"],
};

const appOneXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- v2_app_one · 横向应用架：整卡数 Phone 4 / Pad 竖屏 8 / Pad 横屏 12；
     下一张 APP icon 露出 screen_margin / 2。轨道左内距 list_item_padding，右端 0。 -->
<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:clipToPadding="false"
    android:paddingStart="@dimen/spacing_list_item_padding_phone"
    android:paddingEnd="0dp"
    android:scrollbars="none">
    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:orientation="horizontal">
        <include layout="@layout/lenovo_list_collection_card" />
        <include layout="@layout/lenovo_list_collection_card" />
        <include layout="@layout/lenovo_list_collection_card" />
        <include layout="@layout/lenovo_list_collection_card" />
        <include layout="@layout/lenovo_list_collection_card" />
    </LinearLayout>
</HorizontalScrollView>
`;

const bookingXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- v2_highlight_game_booking · 常规卡 + ListItemApp Page 两字段。
     字段顺序：应用名 → 预约时间；文本组间距 3dp，无行分隔线。 -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="328dp"
    android:layout_height="228dp"
    android:background="@drawable/lenovo_card_group_regular_surface"
    android:clipToOutline="true">
    <ImageView
        android:id="@+id/cardGroupMedia"
        android:layout_width="match_parent"
        android:layout_height="148dp"
        android:background="@drawable/lenovo_card_group_media_bg"
        android:scaleType="centerCrop"
        android:contentDescription="@null" />
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_xl"
        android:layout_gravity="bottom"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingStart="0dp"
        android:paddingEnd="@dimen/size_12">
        <FrameLayout
            android:layout_width="@dimen/h_xl"
            android:layout_height="match_parent">
            <ImageView
                android:id="@+id/gameBookingIcon"
                android:layout_width="@dimen/size_50"
                android:layout_height="@dimen/size_50"
                android:layout_gravity="center"
                android:background="@drawable/lenovo_accessory_image_appicon_bg"
                android:clipToOutline="true"
                android:scaleType="centerCrop"
                android:contentDescription="@null" />
        </FrameLayout>
        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">
            <TextView
                android:id="@+id/gameBookingName"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                style="@style/Type.Title1.Bold"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_1" />
            <TextView
                android:id="@+id/gameBookingTime"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:layout_marginTop="3dp"
                style="@style/Type.Subtitle2.Regular"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_2" />
        </LinearLayout>
        <Button
            android:id="@+id/gameBookingAction"
            android:layout_width="wrap_content"
            android:layout_height="@dimen/h_m2"
            android:background="@drawable/lenovo_button_default_selector"
            android:minWidth="@dimen/mw_button_m3"
            android:paddingStart="@dimen/p_button_m2"
            android:paddingEnd="@dimen/p_button_m2"
            android:text="预约"
            android:textColor="@color/lenovo_button_default_text"
            android:textSize="@dimen/size_button_14" />
    </LinearLayout>
</FrameLayout>
`;

/* 小编推荐 · 单应用：与多应用卡同构，底部 80dp 换成 ListItemAppPage 单行。 */
const editorAppSingleXml = `<?xml version="1.0" encoding="utf-8"?>
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="246dp" android:background="@drawable/lenovo_card_group_surface" android:clipToOutline="true">
    <ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="166dp" android:scaleType="centerCrop" android:contentDescription="@null" />
    <View android:layout_width="match_parent" android:layout_height="71dp" android:layout_gravity="bottom" android:layout_marginBottom="80dp" android:background="@drawable/lenovo_card_group_multi_scrim" />
    <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_gravity="bottom" android:orientation="vertical">
        <LinearLayout android:layout_width="match_parent" android:layout_height="69dp" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="14dp" android:paddingEnd="14dp">
            <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_1" android:paddingEnd="@dimen/p_list_item_1">
                <TextView android:id="@+id/cardGroupEditorTitle" style="@style/Type.Title2.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="小编推荐主标题" android:textColor="@color/ui_basic_text_1" />
                <TextView android:id="@+id/cardGroupEditorDescription" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="辅助文本辅助文本辅助文本" android:textColor="@color/ui_basic_text_2" />
            </LinearLayout>
        </LinearLayout>
        <View android:layout_width="match_parent" android:layout_height="0.6dp" android:layout_marginStart="@dimen/p_list_item_3" android:layout_marginEnd="@dimen/p_list_item_3" android:background="@drawable/lenovo_card_group_divider" />
        <LinearLayout android:layout_width="match_parent" android:layout_height="80dp" android:background="@drawable/lenovo_card_group_multi_row_bg" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3">
            <FrameLayout android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50">
                <ImageView android:id="@+id/cardGroupAppIcon" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:background="@drawable/lenovo_accessory_image_appicon_bg" android:clipToOutline="true" android:scaleType="centerCrop" android:contentDescription="@null" />
            </FrameLayout>
            <LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_marginStart="@dimen/g_list_item_4" android:layout_weight="1" android:orientation="vertical">
                <TextView android:id="@+id/cardGroupAppName" style="@style/Type.Title1.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:textColor="@color/ui_basic_text_1" />
                <TextView android:id="@+id/cardGroupAppDescription" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="3dp" android:ellipsize="end" android:maxLines="1" android:textColor="@color/ui_basic_text_2" />
            </LinearLayout>
            <Button android:id="@+id/cardGroupAppAction" android:layout_width="wrap_content" android:layout_height="@dimen/h_m2" android:background="@drawable/lenovo_button_default_selector" android:minWidth="@dimen/mw_button_m3" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:text="安装" android:textColor="@color/lenovo_button_default_text" android:textSize="@dimen/size_button_14" />
        </LinearLayout>
    </LinearLayout>
</FrameLayout>
`;

/* 田字格卡组：单卡 160×160dp，背景为 functional level-2 双色 45° 对角渐变，
   标题距顶 30dp，素材安全区 160×106dp 底部居中。
   XML 只固定一张样例卡（红 / 蓝）；运行时可按 9 色池随机替换 drawable 的两个颜色。 */
const gridBannerItemXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- v2_grid_banner · 单卡
     160×160dp · 圆角 r_l1 · 背景 = functional level-2 双色 45° 对角渐变
     标题 title3/bold 20sp · text/1 · 居中 · 只有距顶部 30dp 的上内距
     素材安全区 160×106dp · 底部居中 · centerCrop（按窗口裁切） -->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="@dimen/grid_banner_card_width"
    android:layout_height="160dp"
    android:background="@drawable/lenovo_grid_banner_bg"
    android:clipToOutline="true">
    <TextView
        android:id="@+id/gridBannerTitle"
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_gravity="top"
        android:ellipsize="end"
        android:gravity="center_horizontal"
        android:includeFontPadding="false"
        android:maxLines="1"
        android:paddingTop="@dimen/p_list_item_6"
        style="@style/Type.Title3.Bold"
        android:text="专区名称"
        android:textColor="@color/ui_basic_text_1" />
    <ImageView
        android:id="@+id/gridBannerArt"
        android:layout_width="160dp"
        android:layout_height="106dp"
        android:layout_gravity="bottom|center_horizontal"
        android:contentDescription="@null"
        android:scaleType="centerCrop" />
</FrameLayout>
`;

const gridBannerContentXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- v2_grid_banner · 田字格卡横滑组
     整卡数 Phone 2 / Pad 竖屏 4 / Pad 横屏 6；末张露 screen_margin / 2
     卡间距 responsive/list_item_padding（Phone 8dp / Pad 16dp）
     轨道左右：起始与末尾各留 screen_margin（滑到底部有安全区） -->
<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:clipToPadding="false"
    android:paddingStart="@dimen/spacing_screen_margin_phone"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingEnd="@dimen/spacing_screen_margin_phone"
    android:paddingBottom="@dimen/p_list_item_2"
    android:scrollbars="none">
    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:orientation="horizontal">
        <include layout="@layout/lenovo_v2_grid_banner_item" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
        <include
            layout="@layout/lenovo_v2_grid_banner_item"
            android:layout_width="@dimen/grid_banner_card_width"
            android:layout_height="160dp"
            android:layout_marginStart="@dimen/grid_banner_gap" />
    </LinearLayout>
</HorizontalScrollView>
`;

/* 渐变 drawable：底层 bg/base-1 托底，上层为两个 level-2 颜色。
   Android 的 angle=315 与 CSS 135deg 同为左上 → 右下的 45° 对角。 */
const gridBannerDrawableXml = `<?xml version="1.0" encoding="utf-8"?>
<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <shape android:shape="rectangle">
            <corners android:radius="@dimen/r_l1" />
            <solid android:color="@color/ui_basic_bg_base_1" />
        </shape>
    </item>
    <item>
        <shape android:shape="rectangle">
            <corners android:radius="@dimen/r_l1" />
            <gradient
                android:angle="315"
                android:endColor="@color/functional_blue_2"
                android:startColor="@color/functional_red_2"
                android:type="linear" />
        </shape>
    </item>
</layer-list>
`;

/* 九个 functional 色系的 level-2：亮色取自 light 主题，暗色取自 values-night。 */
const gridBannerColorsLight = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="functional_red_2">#26FF3333</color>
    <color name="functional_orange_2">#26FF850D</color>
    <color name="functional_yellow_2">#2EFFBF00</color>
    <color name="functional_green_2">#2602C376</color>
    <color name="functional_teal_2">#2E00CCC5</color>
    <color name="functional_blue_2">#260D72FF</color>
    <color name="functional_purple_2">#269D47FF</color>
    <color name="functional_vividred_2">#26FA255A</color>
    <color name="functional_graphite_2">#338F9BB2</color>
</resources>
`;

const gridBannerColorsNight = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="functional_red_2">#3DFF3333</color>
    <color name="functional_orange_2">#3DF27500</color>
    <color name="functional_yellow_2">#3DFFCC00</color>
    <color name="functional_green_2">#3D39D694</color>
    <color name="functional_teal_2">#3D00D9D2</color>
    <color name="functional_blue_2">#3D0A85FF</color>
    <color name="functional_purple_2">#3DA852FF</color>
    <color name="functional_vividred_2">#3DFF3366</color>
    <color name="functional_graphite_2">#3D99A6BF</color>
</resources>
`;

/* 榜单卡组 · 3 行组：三档组宽由 responsive dimens 提供，
   每组固定 3 条 ListItemApp Page，组间距 0；下一组从左/右露出组边缘。 */
const appThreeContentXml = `<?xml version="1.0" encoding="utf-8"?>
<!-- v2_app_three · 榜单卡组 · 3 行组
     Phone 组宽 336dp · 1 组 · 起始内距 4dp · 组边缘露 20dp
     Pad 竖屏 组宽 377.5dp · 2 组 · 起始内距 18dp · 组边缘露 27dp
     Pad 横屏 组宽 411.66dp · 3 组 · 起始内距 18dp · 组边缘露 27.03dp
     组间距 0；每组 3 条 ListItemApp Page；横向滑动一次吸一组。 -->
<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:clipToPadding="false"
    android:paddingStart="@dimen/spacing_app_grid_padding_phone"
    android:paddingEnd="0dp"
    android:scrollbars="none">
    <LinearLayout
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:orientation="horizontal">
        ${Array.from({ length: 5 }, () => `<LinearLayout
            android:layout_width="@dimen/v2_app_three_group_width"
            android:layout_height="wrap_content"
            android:orientation="vertical">
            <include layout="@layout/lenovo_list_app_item" android:layout_width="match_parent" android:layout_height="@dimen/h_xl" />
            <include layout="@layout/lenovo_list_app_item" android:layout_width="match_parent" android:layout_height="@dimen/h_xl" />
            <include layout="@layout/lenovo_list_app_item" android:layout_width="match_parent" android:layout_height="@dimen/h_xl" />
        </LinearLayout>`).join("\n        ")}
    </LinearLayout>
</HorizontalScrollView>
`;

/* 单个模块的交付补充：响应式档位、交互与动效。只随对应模块写入，不扩散到别的包。 */
const moduleDeliveryExtras = {
  v2_app_three: {
    responsive: {
      phone: { viewport: 360, groupWidth: 336, columns: 1, gap: 0, startPadding: 4, iconPeek: 8, groupEdgePeek: 20 },
      padPortrait: { viewport: 800, groupWidth: 377.5, columns: 2, gap: 0, startPadding: 18, iconPeek: 15, groupEdgePeek: 27 },
      padLandscape: { viewport: 1280, groupWidth: 411.66, columns: 3, gap: 0, startPadding: 18, iconPeek: 15, groupEdgePeek: 27.03 },
    },
    interaction: {
      swipe: { axis: "horizontal", snap: "one-group", scrollSnapType: "x mandatory", scrollSnapStop: "always", scrollbar: "hidden", overscroll: "contain", peekOnlyWhenMore: true },
      rowPress: { state: "pressed", opacity: 0.8, contentScale: 0.96, durationMs: 250, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      buttonPress: { state: "pressed", source: "Button state token", durationMs: MOTION.press.duration, easing: MOTION.press.easing, transition: "background / opacity" },
      focus: { visible: "focus-visible outline 2dp functional_green_6", offset: 2 },
    },
    motion: {
      press: { property: "opacity", durationMs: 250, easing: "cubic-bezier(0.2, 0, 0, 1)" },
      scroll: { behavior: "native scroll-snap", snapStop: "always" },
      tokens: { fast: "150ms", base: "250ms", enter: "400ms", exit: "250ms" },
    },
  },
};

const deliveryExtrasDoc = (extras) => {
  if (!extras) return "";
  const labels = { phone: "Phone", padPortrait: "Pad 竖屏", padLandscape: "Pad 横屏" };
  const rows = Object.entries(extras.responsive || {})
    .map(([key, value]) => `| ${labels[key] || key} | ${value.viewport}dp | ${value.groupWidth}dp | ${value.columns} | ${value.gap}dp | ${value.startPadding}dp | ${value.iconPeek}dp | ${value.groupEdgePeek}dp |`)
    .join("\n");
  return `
## Phone / Pad 展示规则

| 档位 | 视口 | 组宽 | 完全展示组数 | 组间距 | 起始内距 | 图标露边 | 组边缘露边 |
| --- | --- | --- | --- | --- | --- | --- | --- |
${rows}

档位按窗口可用宽度判断：<600dp 为 Phone；600–1079dp 为 Pad 竖屏；≥1080dp 为 Pad 横屏。
组宽与露边通过 responsive dimens / CSS 变量切换，不在布局里写死 Phone 尺寸。

## 交互与动效

- 横滑：X 轴、按组吸附（\`scroll-snap-type: x mandatory\` / \`scroll-snap-stop: always\`），不显示滚动条，\`overscroll-behavior-x: contain\`；只有后面还有组时露出下一组边缘。
- 行按压：整行透明度 0.8，行内容等比缩到 96%，250ms cubic-bezier(0.2, 0, 0, 1)；松手、移出或取消时恢复。
- 按钮按压：沿用 Button 组件的 pressed 态，背景与透明度各 250ms cubic-bezier(0.2, 0, 0, 1) 过渡。
- 动效 token：fast 150ms / press 250ms / base 250ms / enter 400ms / exit 250ms。
`;
};


const XML_DELIVERY_KEYWORDS = "打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包";
const xmlSafe = (value) => String(value).replace(/--/g, "-");
const xmlDeliveryHeader = (group, xmlSpec) => `<!--
  LENOVO V2 MODULE DELIVERY
  Keywords: ${XML_DELIVERY_KEYWORDS}
  Module: ${xmlSafe(group.id)} | ${xmlSafe(group.name)}
  group_type_code: ${xmlSafe(group.group_type_code)}
  group_type_name: ${xmlSafe(group.group_type_name)}
  Title: ${xmlSafe(group.title)}
  Card: ${xmlSafe(group.card)}
  Size: ${xmlSafe(group.size)}
  Adaptation: ${xmlSafe(group.adaptation)}
  Peek: ${xmlSafe(group.peek)}
  ${group.gradient ? `Gradient: CSS var ${group.gradient.cssVariable.replace(/^--/, "")} (add two leading hyphens) · ${xmlSafe(group.gradient.overlayHeight)} · ${xmlSafe(group.gradient.sampling)}` : "Gradient: none"}
  ${group.backgroundGradient ? `Background-gradient: ${xmlSafe(group.backgroundGradient.angle)} · ${xmlSafe(group.backgroundGradient.palette)} · ${xmlSafe(group.backgroundGradient.pairing)} · base ${xmlSafe(group.backgroundGradient.base)}` : "Background-gradient: none"}
  ${group.detailRouting ? `Detail: ${group.detailRouting.routes.join(" / ")}${group.detailRouting.random ? " (random)" : ""}` : "Detail: none"}
  Entry: @layout/${xmlSpec.file.replace(/\.xml$/, "")}
  Content: @layout/${xmlSpec.contentFile.replace(/\.xml$/, "")}
  Restore: docs/XML_RESTORATION.md
-->`;

/* 榜单卡组（v2_app_rank / minigame_tops）的段落标题 = 榜单类型，400 / ui-basic/text-2；
   其余模块段落标题保持共享标题栏的 600 / text-1。卡内标题（卡片名称）不受影响。
   这里只在模块注释里写明这条覆盖规则，不新增任何 XML 节点：
   研发在绑定 sectionTitleBarTitle 时按模块组切换样式即可。 */
const RANKING_TITLE_GROUP = new Set(["v2_app_rank", "minigame_tops", "minigame_categories"]);

const moduleWrapperXml = (contentFile, header, group = null) => {
  const rankingNote = group && RANKING_TITLE_GROUP.has(group.id)
    ? `
     榜单类型（段落标题）：Type.Title1.Regular · 400 + ui_basic_text_2；
     卡片名称（卡内标题）：Type.Title1.Bold · 600 + ui_basic_text_1。
     共享标题栏默认 600 / text-1，绑定 sectionTitleBarTitle 时按模块组覆写。`
    : "";
  return `<?xml version="1.0" encoding="utf-8"?>
${header}
<!-- 模块组 = 标题 + 内容。标题与内容分别由独立布局负责，避免把模块间距写进卡片本体。
     内容组上下各留 p_list_item_2（8dp）：这是「卡片内容本身上下各 8dp」的一部分，
     与模块上内距（responsive/list_item_padding 8 / 16）分开，不在卡片本体里写。${rankingNote} -->
<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:orientation="vertical">
    <include
        layout="@layout/lenovo_list_section_title_bar"
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_m3" />
    <include
        layout="@layout/${contentFile.replace(/\.xml$/, "")}"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/p_list_item_2"
        android:layout_marginBottom="@dimen/p_list_item_2" />
</LinearLayout>
`;
};

const stripCopiedDeliveryHeaders = (componentsDir) => {
  if (!fs.existsSync(componentsDir)) return;
  for (const file of fs.readdirSync(componentsDir)) {
    if (!file.endsWith(".xml")) continue;
    const target = path.join(componentsDir, file);
    const text = fs.readFileSync(target, "utf8");
    const cleaned = text.replace(/<!--\s*LENOVO V2 DELIVERY[\s\S]*?-->\s*/g, "");
    if (cleaned !== text) fs.writeFileSync(target, cleaned);
  }
};

const listFiles = (dir, base = dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
  });

/* 只保留组件布局直接或间接引用到的 drawable XML。 */
const pruneAndroidDrawables = (moduleRoot) => {
  const componentsDir = path.join(moduleRoot, "android", "components");
  const drawableDir = path.join(moduleRoot, "android", "drawable");
  if (!fs.existsSync(componentsDir) || !fs.existsSync(drawableDir)) return;
  const pending = fs.readdirSync(componentsDir)
    .filter((file) => file.endsWith(".xml"))
    .map((file) => fs.readFileSync(path.join(componentsDir, file), "utf8"));
  const keep = new Set();
  while (pending.length > 0) {
    const text = pending.pop();
    for (const match of text.matchAll(/@drawable\/([A-Za-z0-9_]+)/g)) {
      const name = match[1];
      if (keep.has(name)) continue;
      keep.add(name);
      const file = path.join(drawableDir, `${name}.xml`);
      if (fs.existsSync(file)) pending.push(fs.readFileSync(file, "utf8"));
    }
  }
  for (const file of fs.readdirSync(drawableDir)) {
    if (file.endsWith(".xml") && !keep.has(file.replace(/\.xml$/, ""))) {
      fs.rmSync(path.join(drawableDir, file), { force: true });
    }
  }
};

/* 只保留组件布局 / drawable 实际引用到的 color 文件。 */
const pruneAndroidColors = (moduleRoot) => {
  const componentsDir = path.join(moduleRoot, "android", "components");
  const drawableDir = path.join(moduleRoot, "android", "drawable");
  const colorDir = path.join(moduleRoot, "android", "color");
  if (!fs.existsSync(colorDir)) return;
  const texts = [];
  for (const dir of [componentsDir, drawableDir]) {
    if (!fs.existsSync(dir)) continue;
    for (const file of fs.readdirSync(dir)) {
      if (file.endsWith(".xml")) texts.push(fs.readFileSync(path.join(dir, file), "utf8"));
    }
  }
  const usedColors = new Set();
  for (const text of texts) {
    for (const match of text.matchAll(/@color\/([A-Za-z0-9_]+)/g)) usedColors.add(match[1]);
  }
  for (const file of fs.readdirSync(colorDir)) {
    if (!file.endsWith(".xml")) continue;
    const text = fs.readFileSync(path.join(colorDir, file), "utf8");
    const names = [...text.matchAll(/name="([A-Za-z0-9_]+)"/g)].map((match) => match[1]);
    const fileResource = file.replace(/\.xml$/, "");
    if (!usedColors.has(fileResource) && !names.some((name) => usedColors.has(name))) {
      fs.rmSync(path.join(colorDir, file), { force: true });
    }
  }
};

/* 交付产物默认落在 generated/ 内，不再直接铺到桌面（桌面副本每次都重建，
   删除后一跑构建就会回来）。需要桌面副本时显式设 LENOVO_DS_DESKTOP_EXPORT=1。 */
const desktopDir = process.env.LENOVO_DS_DESKTOP_EXPORT === "1"
  ? path.join(os.homedir(), "Desktop", "精选11模块交付包")
  : path.join(outRoot, "featured-module-packages");
fs.rmSync(desktopDir, { recursive: true, force: true });
fs.mkdirSync(desktopDir, { recursive: true });
const desktopZips = [];
const webZips = [];
for (const group of MODULE_GROUPS) {
  /* 我的 / 下载管理 / 空间管理是整页交付包，由 build-mine-storage-delivery、
     build-download-manager-delivery 各自产出，这里没有对应 xmlSpec，跳过。 */
  if (!moduleXmlSpecs[group.id]) continue;
  const moduleRoot = path.join(desktopDir, group.id);
  const moduleDemoRoot = path.join(moduleRoot, "demo");
  fs.mkdirSync(moduleDemoRoot, { recursive: true });
  const singleContent = rewriteAssets(moduleBodies[group.id] || "");
  const singleHtml = html
    .replace(`<div class="md-board">${htmlBody}</div>`, `<div class="md-board">${singleContent}</div>`)
    .replace("<title>精选四模块 · 重点内容卡 / 排行卡 / 游戏预约 / 常规卡</title>", `<title>${group.id} · ${group.name}</title>`)
    .replace("<h1>精选四模块</h1>", `<h1>${group.name}</h1>`)
    .replace("<p>重点内容卡（沉浸卡）· 排行卡 · 游戏预约 · 常规卡</p>", `<p>${group.id} · ${group.name}</p>`)
    .replace(rulesSectionFor(rulesTable), rulesSectionFor(rulesTableFor([group.id])));
  fs.writeFileSync(
    path.join(moduleDemoRoot, "index.html"),
    singleHtml,
  );
  fs.copyFileSync(path.join(demoRoot, "tokens.css"), path.join(moduleDemoRoot, "tokens.css"));
  fs.copyFileSync(path.join(demoRoot, "app.css"), path.join(moduleDemoRoot, "app.css"));
  const usedAssets = new Set(
    [...singleContent.matchAll(/\.\/assets\/([^"')]+)/g)].map((match) => match[1]),
  );
  for (const relative of usedAssets) {
    const source = path.join(demoRoot, "assets", relative);
    if (fs.existsSync(source)) {
      copy(source, path.join(moduleDemoRoot, "assets", relative));
    }
  }
  /* 站点 app.css 里也用 mask / background 引用了公控图标，只扫 HTML 会漏，
     结果包内没有 demo/icons，样式里的对勾 / 星级 / 火焰全部缺图。 */
  const moduleCss = fs.readFileSync(path.join(moduleDemoRoot, "app.css"), "utf8");
  const usedIcons = new Set(
    [singleContent, moduleCss].flatMap((text) =>
      [...text.matchAll(/\.\/icons\/figma\/([^"')]+?[.]svg)/g)].map((match) => match[1]),
    ),
  );
  for (const relative of usedIcons) {
    const source = path.join(projectRoot, "icons", "figma", relative);
    if (fs.existsSync(source)) {
      copy(source, path.join(moduleDemoRoot, "icons", "figma", relative));
    }
  }

  /* 与组件 DEMO zip 同层级：android 资源、tokens、顶层 icons、references。 */
  for (const androidDir of androidBaseDirs) {
    if (fs.existsSync(androidDir)) copyTree(androidDir, path.join(moduleRoot, "android"));
  }
  if (fs.existsSync(path.join(packagesDir, "card-groups", "tokens"))) {
    copyTree(path.join(packagesDir, "card-groups", "tokens"), path.join(moduleRoot, "tokens"));
  }
  const xmlSpec = moduleXmlSpecs[group.id];
  const componentsDir = path.join(moduleRoot, "android", "components");
  fs.mkdirSync(componentsDir, { recursive: true });
  stripCopiedDeliveryHeaders(componentsDir);
  if (group.id === "v2_app_one") {
    fs.writeFileSync(path.join(componentsDir, xmlSpec.contentFile), appOneXml);
  } else if (group.id === "v2_editor_one_app") {
    fs.writeFileSync(path.join(componentsDir, xmlSpec.contentFile), editorAppSingleXml);
  } else if (group.id === "v2_highlight_game_booking") {
    fs.writeFileSync(path.join(componentsDir, xmlSpec.contentFile), bookingXml);
  } else if (group.id === "v2_app_three") {
    fs.writeFileSync(path.join(componentsDir, xmlSpec.contentFile), appThreeContentXml);
    /* 三档组宽写进 responsive dimens：Phone 336 / Pad 竖屏 377.5 / Pad 横屏 411.66。 */
    const threeDimens = [
      ["values", 336, 8, 20],
      ["values-sw600dp", 377.5, 15, 27],
      ["values-w1080dp", 411.66, 15, 27.03],
    ];
    for (const [folder, width, iconPeek, edgePeek] of threeDimens) {
      const dir = path.join(moduleRoot, "android", "responsive", folder);
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, "dimens.xml");
      const text = fs.existsSync(file)
        ? fs.readFileSync(file, "utf8")
        : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
      if (text.includes('name="v2_app_three_group_width"')) continue;
      fs.writeFileSync(
        file,
        text.replace(
          "</resources>",
          `    <dimen name="v2_app_three_group_width">${width}dp</dimen>\n    <dimen name="v2_app_three_icon_peek">${iconPeek}dp</dimen>\n    <dimen name="v2_app_three_group_edge_peek">${edgePeek}dp</dimen>\n</resources>`,
        ),
      );
    }
  } else if (group.id === "v2_grid_banner") {
    fs.writeFileSync(path.join(componentsDir, xmlSpec.contentFile), gridBannerContentXml);
    fs.writeFileSync(path.join(componentsDir, xmlSpec.itemFile), gridBannerItemXml);
    /* 渐变 drawable：底层托底色 + 两个 level-2 颜色。 */
    fs.writeFileSync(
      path.join(moduleRoot, "android", "drawable", "lenovo_grid_banner_bg.xml"),
      gridBannerDrawableXml,
    );
    /* 九个 level-2 颜色补进亮色 / 暗色基础色表，供渐变与运行时随机组合使用。 */
    const lightColors = path.join(moduleRoot, "android", "base-colors", "values", "colors.xml");
    const nightColors = path.join(moduleRoot, "android", "base-colors", "values-night", "colors.xml");
    const replaceColors = (file, source) => {
      if (!fs.existsSync(file)) return;
      const text = fs.readFileSync(file, "utf8");
      const names = [...source.matchAll(/name="([A-Za-z0-9_]+)"/g)].map((match) => match[1]);
      const extra = source
        .replace(/<\?xml[^>]*>\s*/, "")
        .replace(/<resources>\s*/, "")
        .replace(/\s*<\/resources>\s*$/, "");
      fs.writeFileSync(
        file,
        text.replace(
          "</resources>",
          `${names.every((name) => text.includes(`name="${name}"`)) ? "" : extra}\n</resources>`,
        ),
      );
    };
    replaceColors(lightColors, gridBannerColorsLight);
    replaceColors(nightColors, gridBannerColorsNight);
    /* 卡片宽度与间距按档位补 dimen：Phone 160 / 8，Pad 竖屏 172.75 / 16，
       Pad 横屏 189.83 / 16。宽度由「0.1 露边 = screen_margin / 2」反算。 */
    const dimenSets = [
      ["values", 160, 8],
      ["values-sw600dp", 172.75, 16],
      ["values-w1080dp", 189.83, 16],
    ];
    for (const [folder, width, gap] of dimenSets) {
      const dir = path.join(moduleRoot, "android", "responsive", folder);
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, "dimens.xml");
      const text = fs.existsSync(file)
        ? fs.readFileSync(file, "utf8")
        : '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n</resources>\n';
      if (text.includes('name="grid_banner_card_width"')) continue;
      fs.writeFileSync(
        file,
        text.replace(
          "</resources>",
          `    <dimen name="grid_banner_card_width">${width}dp</dimen>\n    <dimen name="grid_banner_gap">${gap}dp</dimen>\n</resources>`,
        ),
      );
    }
    /* Title 3-bold 在组件资源里还没有 style，补一条，避免布局里写死字号 / 字重。 */
    const styleFile = path.join(moduleRoot, "tokens", "component-resources.xml");
    if (fs.existsSync(styleFile)) {
      const text = fs.readFileSync(styleFile, "utf8");
      if (!text.includes('name="Type.Title3.Bold"')) {
        fs.writeFileSync(
          styleFile,
          text.replace(
            "</resources>",
            '    <style name="Type.Title3.Bold"><item name="android:textSize">20sp</item><item name="android:fontFamily">HYQiHei</item><item name="android:textFontWeight">600</item></style>\n</resources>',
          ),
        );
      }
    }
  } else if (xmlSpec.source && fs.existsSync(xmlSpec.source)) {
    fs.copyFileSync(xmlSpec.source, path.join(componentsDir, xmlSpec.contentFile));
  }
  if (xmlSpec.padSource && fs.existsSync(xmlSpec.padSource)) {
    fs.copyFileSync(xmlSpec.padSource, path.join(componentsDir, xmlSpec.padFile));
  }
  fs.writeFileSync(
    path.join(componentsDir, xmlSpec.file),
    moduleWrapperXml(xmlSpec.contentFile, xmlDeliveryHeader(group, xmlSpec), group),
  );
  const keepComponents = new Set(moduleComponentDeps[group.id] || [xmlSpec.file]);
  for (const file of fs.readdirSync(componentsDir)) {
    if (!keepComponents.has(file)) fs.rmSync(path.join(componentsDir, file), { force: true });
  }
  pruneAndroidDrawables(moduleRoot);
  pruneAndroidColors(moduleRoot);

  const deliveryExtras = moduleDeliveryExtras[group.id] || null;
  const extrasDoc = deliveryExtrasDoc(deliveryExtras);

  fs.writeFileSync(
    path.join(moduleRoot, "README.md"),
    `# ${group.group_type_name} · ${group.group_type_code}

## 模块

- group_type_code：${group.group_type_code}
- group_type_name：${group.group_type_name}
- 标题：${group.title}
- 卡片：${group.card}
- 尺寸：${group.size}
- 适配：${group.adaptation}
- 露边：${group.peek}
${group.gradient ? `- 渐变取色：${group.gradient.sampling}；CSS 变量 ${group.gradient.cssVariable}；遮罩 ${group.gradient.overlayHeight}` : ""}
${group.backgroundGradient ? `- 背景渐变：${group.backgroundGradient.angle}；色池 ${group.backgroundGradient.palette}；组合 ${group.backgroundGradient.pairing}；托底 ${group.backgroundGradient.base}` : ""}
${group.detailRouting ? `- 二级详情：${group.detailRouting.routes.join(" / ")}${group.detailRouting.random ? "（随机）" : ""}` : ""}
- Android XML：android/components/${xmlSpec.file}
${extrasDoc}

## 打开方式

直接打开 demo/index.html。顶部可切换 Phone 360、Pad 竖屏 800、Pad 横屏 1280，并支持深浅色。

本包只包含 ${group.id} 的规则，见 ADAPTATION_RULES.md 与 docs/XML_RESTORATION.md。
`,
  );
  fs.writeFileSync(
    path.join(moduleRoot, "ADAPTATION_RULES.md"),
    `# ${group.group_type_name} · ${group.group_type_code} 适配规则

## 卡片类型

- group_type_code：${group.group_type_code}
- group_type_name：${group.group_type_name}

## 标题

${group.title}

## 卡片

${group.card}

## 尺寸与适配

${group.size}

${group.adaptation}

## 露边

${group.peek}

${group.gradient ? `## 渐变取色

- 取色算法：${group.gradient.sampling}
- CSS 变量：${group.gradient.cssVariable}
- 遮罩高度：${group.gradient.overlayHeight}
- 兜底来源：${group.gradient.fallback}
` : ""}
${group.backgroundGradient ? `## 背景渐变

- 角度：${group.backgroundGradient.angle}
- 色池：${group.backgroundGradient.palette}
- 组合：${group.backgroundGradient.pairing}
- 托底：${group.backgroundGradient.base}
` : ""}
${extrasDoc}

## 通用间距 Token

- screen_margin：Phone 16dp / Pad 30dp。
- list_item_gap：Phone 8dp / Pad 16dp。
- app_grid_padding：Phone 4dp / Pad 18dp。
- app_item_padding：Phone 8dp / Pad 14dp。
- 露边只在后面还有内容时出现；滑到末张时不补占位。
`,
  );
  fs.mkdirSync(path.join(moduleRoot, "docs"), { recursive: true });
  fs.writeFileSync(
    path.join(moduleRoot, "docs", "IMPLEMENTATION.md"),
    `# 实现说明

- Demo 结构来自 src/featured-modules-demo.jsx，only="${group.id}" 只渲染本模块。
- 样式来自 src/styles.css、src/device-preview.css 与 generated/card-gradients.css。
- 主题变量来自 generated/tokens.css；封面、游戏图标和图标资源已复制到 demo/ 内。
- Android 布局见 android/components/${xmlSpec.file}；tokens/code.xml 为变量 XML。
- 重建命令：npm run build:featured-modules。
${extrasDoc}
`,
  );
  fs.writeFileSync(
    path.join(moduleRoot, "docs", "REFERENCES.md"),
    `# Figma Reference\n\n- group_type_code: ${group.group_type_code}\n- group_type_name: ${group.group_type_name}\n- Card: ${group.card}\n- Source: https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7\n\n## Required captures\n\n- [ ] Light Phone\n- [ ] Light Pad\n- [ ] Dark Phone\n- [ ] Dark Pad\n`,
  );
  fs.writeFileSync(
    path.join(moduleRoot, "docs", "XML_RESTORATION.md"),
    `# Android XML 还原说明\n\n## 卡片类型\n\n- group_type_code：${group.group_type_code}\n- group_type_name：${group.group_type_name}\n\n## 入口布局\n\n- 模块组入口：android/components/${xmlSpec.file}\n- 内容布局：android/components/${xmlSpec.contentFile}\n${xmlSpec.itemFile ? `- 单卡布局：android/components/${xmlSpec.itemFile}\n` : ""}- 标题布局：android/components/lenovo_list_section_title_bar.xml\n${group.backgroundGradient ? "- 渐变 drawable：android/drawable/lenovo_grid_banner_bg.xml\n" : ""}\n## 还原顺序\n\n1. 将 android/components 复制到 res/layout。\n2. 将 android/drawable 复制到 res/drawable。\n3. 将 android/color 复制到 res/color。\n4. 将 android/base-colors 复制到 res/values 与 res/values-night。\n5. 将 android/responsive 下 values、values-sw600dp、values-w1080dp（存在时）的 dimens.xml 分别合并到 res/values*。\n6. 将 tokens/code.xml 中的变量按组件前缀接入主题。\n7. 将 tokens/component-resources.xml 中的 style / dimen 资源合并到 res/values。\n\n## 依赖列表\n\n${moduleComponentDeps[group.id].map((file) => `- android/components/${file}`).join("\n")}\n\n## 规则\n\n- 标题：${group.title}\n- 卡片：${group.card}\n- 尺寸：${group.size}\n- 适配：${group.adaptation}\n- 露边：${group.peek}\n${moduleDeliveryExtras[group.id]?.responsive ? `- 响应式尺寸：@dimen/v2_app_three_group_width / @dimen/v2_app_three_icon_peek / @dimen/v2_app_three_group_edge_peek（values / values-sw600dp / values-w1080dp）\n- 交互与动效：见 ADAPTATION_RULES.md「交互与动效」\n` : ""}${group.gradient ? `- 渐变取色：${group.gradient.sampling}\n- CSS 变量：${group.gradient.cssVariable}\n- 遮罩高度：${group.gradient.overlayHeight}\n- 兜底来源：${group.gradient.fallback}\n` : ""}`,
  );
  fs.writeFileSync(
    path.join(moduleRoot, "spec.json"),
    JSON.stringify({
      id: group.id,
      group_type_code: group.group_type_code,
      group_type_name: group.group_type_name,
      name: group.name,
      cnName: group.name,
      moduleGroup: group.id,
      description: group.card,
      androidLayout: `android/components/${xmlSpec.file}`,
      layoutDependencies: moduleComponentDeps[group.id].map((file) => `android/components/${file}`),
      gradient: group.gradient || null,
      backgroundGradient: group.backgroundGradient || null,
      detailRouting: group.detailRouting || null,
      variants: [
        {
          name: group.name,
          width: xmlSpec.width,
          height: xmlSpec.height,
          ...(xmlSpec.minWidth ? { minWidth: xmlSpec.minWidth } : {}),
          resource: `@layout/${xmlSpec.file.replace(/\.xml$/, "")}`,
        },
        ...(xmlSpec.padFile ? [{
          name: `${group.name} / Pad`,
          width: 800,
          height: xmlSpec.height,
          resource: `@layout/${xmlSpec.padFile.replace(/\.xml$/, "")}`,
        }] : []),
      ],
      rules: [
        group.title,
        group.card,
        group.size,
        group.adaptation,
        group.peek,
        ...(group.gradient ? [
          `封面取色：${group.gradient.sampling}`,
          `CSS 变量：${group.gradient.cssVariable}`,
          `遮罩高度：${group.gradient.overlayHeight}`,
          `兜底来源：${group.gradient.fallback}`,
        ] : []),
      ],
      ...(moduleDeliveryExtras[group.id] || {}),
      breakpoints: { phone: 600, padPortrait: 1080, padLandscape: 1080 },
    }, null, 2),
  );
  fs.writeFileSync(
    path.join(moduleRoot, "CHANGELOG.md"),
    `# CHANGELOG\n\n## 2026-10-28\n\n${moduleDeliveryExtras[group.id] ? "- 补齐 Phone / Pad 竖屏 / Pad 横屏三档展示规则。\n- 补齐横滑吸附、行按压、按钮按压、焦点态与动效 token。\n" : "- 维护性更新。\n"}\n## 2026-10-22\n\n- 新增 ${group.id}（${group.name}）独立交付包。\n`,
  );
  fs.writeFileSync(
    path.join(moduleRoot, "docs", "VISUAL_ACCEPTANCE.md"),
    `# Visual Acceptance Report\n\nModule: ${group.name}（${group.id}）\n\nStatus: PENDING Figma screenshot comparison\n\n## Checks\n\n- [ ] Figma source node and module variant checked\n- [ ] Light Phone / Pad comparison passed\n- [ ] Dark Phone / Pad comparison passed\n- [ ] Phone / Pad 竖屏 / Pad 横屏 三档切换\n- [ ] 按压态 / 横滑吸附 / 末尾露边\n- [ ] Android XML references resolve (\`${xmlSpec.file}\`)\n- [ ] Demo and Android XML show the same title + card structure\n- [ ] Peek, padding and gap rules match ADAPTATION_RULES.md\n`,
  );
  /* AGENTS.md §8：Demo 必须能 file:// 直接打开，外链图标落到包内再写清单。 */
  await localizePackageDemo(moduleRoot, path.join(outRoot, "demo-icon-cache"));
  localizeDemoFonts(moduleRoot, path.join(projectRoot, "public", "fonts"));
  localizeDemoCssAssets(moduleRoot, projectRoot);
  /* 交付规范 §6：全局侧滑规则随包，按当前模块作用域改写后写入 docs/。 */
  writeScopedGlobalRule(projectRoot, moduleRoot, group.id, group.group_type_name);
  const manifestFiles = [...listFiles(moduleRoot), "DELIVERY_MANIFEST.json"].sort();
  fs.writeFileSync(
    path.join(moduleRoot, "DELIVERY_MANIFEST.json"),
    JSON.stringify({
      package: group.id,
      group_type_code: group.group_type_code,
      group_type_name: group.group_type_name,
      name: group.name,
      generatedAt: new Date().toISOString(),
      moduleGroup: group.id,
      androidLayout: `android/components/${xmlSpec.file}`,
      tokens: ["tokens/code.xml", "tokens/component-resources.xml"],
      files: manifestFiles,
    }, null, 2),
  );
  const webModuleRoot = path.join(packagesDir, group.id);
  fs.rmSync(webModuleRoot, { recursive: true, force: true });
  copyTree(moduleRoot, webModuleRoot);
  try {
    fs.rmSync(path.join(packagesDir, `${group.id}.zip`), { force: true });
    execFileSync("zip", ["-qr", `${group.id}.zip`, group.id], { cwd: packagesDir });
    webZips.push(path.join(packagesDir, `${group.id}.zip`));
  } catch (error) {
    fs.writeFileSync(
      path.join(packagesDir, `${group.id}.zip.txt`),
      `zip command was not available. Use the ${group.id}/ folder directly.\n${error.message}\n`,
    );
  }
  try {
    fs.rmSync(path.join(desktopDir, `${group.id}.zip`), { force: true });
    execFileSync("zip", ["-qr", `${group.id}.zip`, group.id], { cwd: desktopDir });
    desktopZips.push(path.join(desktopDir, `${group.id}.zip`));
  } catch (error) {
    fs.writeFileSync(
      path.join(desktopDir, `${group.id}.zip.txt`),
      `zip command was not available. Use the ${group.id}/ folder directly.\n${error.message}\n`,
    );
  }
}
/* 汇总包（featured-modules）的四模块 Demo 同样要能 file:// 直接打开。 */
{
  const { assets } = await localizePackageDemo(packageRoot, path.join(outRoot, "demo-icon-cache"));
  const { fonts } = localizeDemoFonts(packageRoot, path.join(projectRoot, "public", "fonts"));
  const { fixed } = localizeDemoCssAssets(packageRoot, projectRoot);
  if (assets || fonts || fixed) {
    rezipPackage(packagesDir, packageName);
  }
}

fs.writeFileSync(
  path.join(desktopDir, "README.md"),
  `# 精选频道 11 个模块组交付包\n\n${MODULE_GROUPS.map((group) => `- ${group.id}.zip · ${group.name}`).join("\n")}\n`,
);

process.stdout.write(JSON.stringify({
  ok: true,
  package: path.join(packagesDir, `${packageName}.zip`),
  folder: packageRoot,
  modules: 4,
  desktopDir,
  desktopPackages: desktopZips.length,
  webPackages: webZips.length,
  htmlBytes: fs.statSync(path.join(demoRoot, "index.html")).size,
  cssBytes: fs.statSync(path.join(demoRoot, "app.css")).size,
}) + "\n");
