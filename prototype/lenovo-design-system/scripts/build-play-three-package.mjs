#!/usr/bin/env node
/* 秒玩频道 · 榜单卡组 3 行组（v2_app_three / 小游戏）独立交付包。
   以现有 v2_app_three 包为结构基底，替换为游戏素材、圆形图标、蓝色「秒玩」按钮，
   并写入取整后的整数卡宽与三档适配规则。 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { execFileSync } from "node:child_process";
import { MOTION } from "../src/layout-rules.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* 基础包与 build-featured-modules 同源：默认读 generated/ 内的产物，
   只有显式开启桌面导出时才读桌面副本。 */
const baseRoot = process.env.LENOVO_DS_DESKTOP_EXPORT === "1"
  ? path.join(os.homedir(), "Desktop", "精选11模块交付包")
  : path.join(projectRoot, "generated", "featured-module-packages");
const basePackage = path.join(baseRoot, "v2_app_three");
const packageName = "秒玩-榜单卡组-3行组";
const outDir = path.join(baseRoot, packageName);
const zipPath = path.join(baseRoot, `${packageName}.zip`);

const read = (file) => fs.readFileSync(file, "utf8");
const write = (file, value) => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, value); };
const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
const listFiles = (dir, base = dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
  const full = path.join(dir, entry.name);
  return entry.isDirectory() ? listFiles(full, base) : [path.relative(base, full)];
});

fs.rmSync(outDir, { recursive: true, force: true });
fs.cpSync(basePackage, outDir, { recursive: true });

const gamesPayload = JSON.parse(read(path.join(projectRoot, "generated", "device-preview", "data", "games.json")));
const games = (gamesPayload.apps || gamesPayload).slice(0, 15);
const short = (text) => {
  const first = String(text || "").split("\n").map((line) => line.trim()).find(Boolean) || "";
  return first.length > 26 ? `${first.slice(0, 26)}…` : first;
};
const records = games.map((game) => ({
  packageName: game.appId || game.name,
  appName: game.name,
  description: short(game.description),
  iconUrl: `./assets/games/${path.basename(game.iconLocal)}`,
}));
const groups = [];
for (let index = 0; index < records.length; index += 3) groups.push(records.slice(index, index + 3));

const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});
let body;
try {
  const demo = await server.ssrLoadModule("/src/play-three-demo.jsx");
  body = renderToStaticMarkup(React.createElement(demo.PlayThreeDemo, { groups }));
} finally {
  await server.close();
}

for (const game of games) {
  copy(
    path.join(projectRoot, "generated", "device-preview", "media", "games", path.basename(game.iconLocal)),
    path.join(outDir, "demo", "assets", "games", path.basename(game.iconLocal)),
  );
}

const rulesTable = `
<table>
  <thead><tr><th>档位</th><th>视口</th><th>组宽</th><th>完整组数</th><th>起始内距</th><th>组间距</th><th>APP icon 露边</th><th>组边缘露边</th></tr></thead>
  <tbody>
    <tr><td>Phone</td><td>360dp</td><td>336dp</td><td>1</td><td>4dp</td><td>0</td><td>8dp</td><td>20dp</td></tr>
    <tr><td>Pad 竖屏</td><td>800dp</td><td>378dp</td><td>2</td><td>18dp</td><td>0</td><td>14dp</td><td>26dp</td></tr>
    <tr><td>Pad 横屏</td><td>1280dp</td><td>412dp</td><td>3</td><td>18dp</td><td>0</td><td>14dp</td><td>26dp</td></tr>
  </tbody>
</table>`;

const html = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>秒玩 · 榜单卡组 · 3 行组</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    .md-three-track[data-kind="three"] > .ranking-three { flex: 0 0 var(--md-three-width) !important; width: var(--md-three-width) !important; }
    .md-demo[data-mode="phone"] .md-three-track { --md-three-width: 336px; }
    .md-demo[data-mode="pad-portrait"] .md-three-track { --md-three-width: 378px; }
    .md-demo[data-mode="pad-landscape"] .md-three-track { --md-three-width: 412px; }
  </style>
</head>
<body>
  <main class="md-shell">
    <div class="md-top">
      <div><h1>秒玩 · 榜单卡组 · 3 行组</h1><p>v2_app_three · 小游戏语义 · Phone / Pad 竖屏 / Pad 横屏</p></div>
      <div class="md-controls" role="group" aria-label="适配档位">
        <button type="button" data-mode="phone" class="active">Phone 360</button>
        <button type="button" data-mode="pad-portrait">Pad 竖屏 800</button>
        <button type="button" data-mode="pad-landscape">Pad 横屏 1280</button>
        <button type="button" data-theme="dark">深色</button>
      </div>
    </div>
    <p class="md-mode-note" id="md-mode-note">Phone 360dp · 卡宽 336dp · 图标露边 8dp</p>
    <div class="md-board">${body}</div>
    <section class="md-rules">
      <h2>卡片宽度与适配规则</h2>
      ${rulesTable}
      <p>取整公式：卡宽 = round((容器宽 − screen_margin − N × 间距 − 目标露边) ÷ N)。

全局侧滑规则见 docs/GLOBAL_CARD_RULE.md。组宽取整后，露边以实际整数余量为准。</p>
      <p>数量不足时保持整数组宽、左对齐、右侧留白，不拉伸、不补占位；0 张整段不渲染。</p>
    </section>
  </main>
  <script>
    (function () {
      var demo = document.querySelector('.md-demo');
      var note = document.getElementById('md-mode-note');
      var labels = {
        phone: 'Phone 360dp · 卡宽 336dp · 图标露边 8dp',
        'pad-portrait': 'Pad 竖屏 800dp · 卡宽 378dp · 图标露边 14dp',
        'pad-landscape': 'Pad 横屏 1280dp · 卡宽 412dp · 图标露边 14dp'
      };
      document.querySelectorAll('[data-mode]').forEach(function (button) {
        button.addEventListener('click', function () {
          demo.dataset.mode = button.dataset.mode;
          document.querySelectorAll('[data-mode]').forEach(function (item) { item.classList.toggle('active', item === button); });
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
        bindPress(button, function () { button.classList.add('state-pressed'); }, function () { button.classList.remove('state-pressed'); });
      });
      document.querySelectorAll('.list-item-app-specimen.is-page').forEach(function (row) {
        bindPress(row, function (event) {
          if (event.target.closest('button')) return;
          row.classList.add('is-pressed');
        }, function () { row.classList.remove('is-pressed'); });
      });
    })();
  </script>
</body>
</html>`;

write(path.join(outDir, "demo", "index.html"), html);

fs.cpSync(path.join(projectRoot, "public", "fonts"), path.join(outDir, "demo", "fonts"), { recursive: true });
const demoCssPath = path.join(outDir, "demo", "app.css");
write(demoCssPath, read(demoCssPath).replaceAll('url("/fonts/', 'url("./fonts/'));


/* Android：交互态改为小游戏圆形图标 + 蓝色「秒玩」按钮。 */
const itemPath = path.join(outDir, "android", "components", "lenovo_list_app_item.xml");
let itemXml = read(itemPath)
  .replaceAll("@drawable/lenovo_accessory_image_appicon_bg", "@drawable/lenovo_accessory_image_appicon_bg_round")
  .replaceAll("@drawable/lenovo_button_default_selector", "@drawable/lenovo_button_blue_selector")
  .replaceAll("@color/lenovo_button_default_text", "@color/lenovo_button_blue_text")
  .replaceAll('android:text="安装"', 'android:text="秒玩"');
write(itemPath, itemXml);

for (const [folder, name] of [
  ["drawable", "lenovo_button_blue_selector.xml"],
  ["drawable", "lenovo_accessory_image_appicon_bg_round.xml"],
  ["color", "lenovo_button_blue_text.xml"],
]) {
  copy(path.join(projectRoot, "generated", "packages", "card-groups", "android", folder, name), path.join(outDir, "android", folder, name));
}

/* 响应式 dimens：全部整数。 */
const dimens = [
  ["values", 336, 8, 20],
  ["values-sw600dp", 378, 14, 26],
  ["values-w1080dp", 412, 14, 26],
];
for (const [folder, width, iconPeek, edgePeek] of dimens) {
  write(
    path.join(outDir, "android", "responsive", folder, "dimens.xml"),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <dimen name="v2_app_three_group_width">${width}dp</dimen>\n    <dimen name="v2_app_three_icon_peek">${iconPeek}dp</dimen>\n    <dimen name="v2_app_three_group_edge_peek">${edgePeek}dp</dimen>\n</resources>\n`,
  );
}

/* 入口 XML 头部：秒玩 / 小游戏 + 整数规则。 */
const entryPath = path.join(outDir, "android", "components", "lenovo_v2_app_three.xml");
let entryXml = read(entryPath)
  .replace("Module: v2_app_three | 榜单卡组 · 3 行组", "Module: v2_app_three | 榜单卡组 · 3 行组（秒玩 / 小游戏）")
  .replace("Card: RankingCardGroup · 3行组", "Card: RankingCardGroup · 3行组（小游戏：圆形图标 + 蓝色「秒玩」按钮）")
  .replace("Size: Phone 336dp / Pad 竖屏 377.5dp / Pad 横屏 411.66dp 组宽", "Size: Phone 336dp / Pad 竖屏 378dp / Pad 横屏 412dp 组宽")
  .replace("Peek: 下一组第一行 APP icon 露出 Phone 8dp / Pad 竖屏 15dp / Pad 横屏 15dp（均等于 screen_margin / 2）；组边缘对应 20 / 27 / 27.03dp", "Peek: 取整后 icon 露边 Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp；组边缘露边 20 / 26 / 26dp")
  .replace("  Detail: none", "  Detail: none\n  Channel: 秒玩（小游戏）");
write(entryPath, entryXml);

const contentPath = path.join(outDir, "android", "components", "lenovo_v2_app_three_content.xml");
let contentXml = read(contentPath)
  .replace("Phone 组宽 336dp · 1 组 · 起始内距 4dp · 组边缘露 20dp", "Phone 组宽 336dp · 1 组 · 起始内距 4dp · 组边缘露 20dp")
  .replace("Pad 竖屏 组宽 377.5dp · 2 组 · 起始内距 18dp · 组边缘露 27dp", "Pad 竖屏 组宽 378dp · 2 组 · 起始内距 18dp · 组边缘露 26dp")
  .replace("Pad 横屏 组宽 411.66dp · 3 组 · 起始内距 18dp · 组边缘露 27.03dp", "Pad 横屏 组宽 412dp · 3 组 · 起始内距 18dp · 组边缘露 26dp");
write(contentPath, contentXml);

const responsive = {
  phone: { viewport: 360, groupWidth: 336, columns: 1, gap: 0, startPadding: 4, iconPeek: 8, groupEdgePeek: 20 },
  padPortrait: { viewport: 800, groupWidth: 378, columns: 2, gap: 0, startPadding: 18, iconPeek: 14, groupEdgePeek: 26 },
  padLandscape: { viewport: 1280, groupWidth: 412, columns: 3, gap: 0, startPadding: 18, iconPeek: 14, groupEdgePeek: 26 },
};
const interaction = {
  swipe: { axis: "horizontal", snap: "one-group", scrollSnapType: "x mandatory", scrollSnapStop: "always", scrollbar: "hidden", overscroll: "contain", peekOnlyWhenMore: true },
  rowPress: { state: "pressed", opacity: 0.8, contentScale: 0.96, durationMs: MOTION.press.duration, easing: MOTION.press.easing },
  buttonPress: { state: "pressed", source: "Button state token", durationMs: MOTION.press.duration, easing: MOTION.press.easing, transition: "background / opacity" },
  focus: { visible: "focus-visible outline 2dp functional_green_6", offset: 2 },
};
const motion = {
  press: { property: "opacity", durationMs: MOTION.press.duration, easing: MOTION.press.easing },
  scroll: { behavior: "native scroll-snap", snapStop: "always" },
  tokens: { fast: "150ms", base: "250ms", enter: "400ms", exit: "250ms" },
};

const spec = {
  id: "v2_app_three",
  package: "v2_app_three_play",
  channel: "秒玩",
  channelEn: "play",
  appType: "小游戏",
  group_type_code: "v2_app_three",
  group_type_name: "V2-榜单卡组-3行组",
  name: "秒玩 · 榜单卡组 · 3 行组",
  description: "RankingCardGroup · 3 行组（小游戏语义，圆形图标 + 蓝色「秒玩」按钮）",
  androidLayout: "android/components/lenovo_v2_app_three.xml",
  layoutDependencies: ["android/components/lenovo_v2_app_three.xml", "android/components/lenovo_v2_app_three_content.xml", "android/components/lenovo_list_app_item.xml", "android/components/lenovo_list_section_title_bar.xml"],
  responsive,
  interaction,
  motion,
  variants: [{ name: "秒玩 · 榜单卡组 · 3 行组", width: 336, height: 243, resource: "@layout/lenovo_v2_app_three" }],
  rules: [
    "SectionTitleBar 标题 + 每组 3 条 ListItemApp Page",
    "小游戏语义：圆形图标、蓝色「秒玩」按钮",
    "组宽取整：Phone 336 / Pad 竖屏 378 / Pad 横屏 412dp",
    "整组数：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；组间距 0，起始内距 4 / 18dp",
    "取整后 APP icon 露边 8 / 14 / 14dp；组边缘 20 / 26 / 26dp",
    "数量不足时保持整数组宽、左对齐、右侧留白；0 张整段不渲染",
  ],
  breakpoints: { phone: 600, padPortrait: 1080, padLandscape: 1080 },
};
write(path.join(outDir, "spec.json"), JSON.stringify(spec, null, 2));

const readme = `# 秒玩 · 榜单卡组 · 3 行组

## 模块

- 频道：秒玩（Pad 叫「妙玩」）
- group_type_code：v2_app_three
- group_type_name：V2-榜单卡组-3行组
- 语义：小游戏（圆形图标 + 蓝色「秒玩」按钮）
- 结构：SectionTitleBar 标题 + 每组 3 条 ListItemApp Page
- Android XML：android/components/lenovo_v2_app_three.xml

## 秒玩中的位置

秒玩固定 8 段：沉浸卡 → 3 行组（发现好玩游戏）→ 小编推荐多应用（精选小游戏）→ 3 行组 → 排行卡（秒玩热榜）→ 3 行组（本周热门）→ 小编推荐多应用（轻松一下）→ 3 行组（大家都在玩）。本包只交付其中的 3 行组。

## 适配

| 档位 | 组宽 | 完整组数 | 起始内距 | 组间距 | 图标露边 | 组边缘露边 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Phone 360 | 336dp | 1 | 4dp | 0 | 8dp | 20dp |
| Pad 竖屏 800 | 378dp | 2 | 18dp | 0 | 14dp | 26dp |
| Pad 横屏 1280 | 412dp | 3 | 18dp | 0 | 14dp | 26dp |

取整公式：卡宽 = round((容器宽 − screen_margin − N × 间距 − 目标露边) ÷ N)。

全局侧滑规则见 docs/GLOBAL_CARD_RULE.md。

## 打开方式

直接打开 demo/index.html，顶部可切换 Phone 360、Pad 竖屏 800、Pad 横屏 1280 和深浅色。
`;
write(path.join(outDir, "README.md"), readme);

const adaptation = `# 秒玩 · 榜单卡组 · 3 行组 适配规则

## 卡片类型

- group_type_code：v2_app_three
- group_type_name：V2-榜单卡组-3行组
- 频道：秒玩（小游戏）

## 宽度与露边（取整）

${rulesTable}

- 目标露边为 screen_margin / 2（Phone 8 / Pad 15），组宽取整后实际为 8 / 14 / 14dp。
- 组边缘 = icon 露边 + 12dp 图标内距，即 20 / 26 / 26dp。
- 组间距 0；起始内距 4 / 18dp。

## 数量不足

- n > N：按整数组宽排列，露出下一组。
- n = N：正好铺满，不强行露边。
- n < N：保持整数组宽，左对齐，右侧留白，不拉伸、不补占位。
- n = 0：整段不渲染。

## 交互与动效

- 横向滚动按组吸附，无滚动条，overscroll-behavior-x: contain。
- 行按压：整行 0.8 透明度 + 96% 缩放，250ms cubic-bezier(0.2, 0, 0, 1)。
- 按钮按压：Button pressed 态，250ms cubic-bezier(0.2, 0, 0, 1)。
- 焦点：focus-visible 2dp functional_green_6 描边。
- 动效 token：fast 150 / base 250 / enter 400 / exit 250ms。

## 秒玩语义

- 按钮文案「秒玩」，按钮为蓝色文字 / 浅色底。
- 图标为圆形并开启裁切。
- 使用游戏池素材，不使用应用池。
`;
write(path.join(outDir, "ADAPTATION_RULES.md"), adaptation);

const implementation = `# 实现说明

- Demo 结构来自 src/play-three-demo.jsx，使用 RankingCardGroup、type="小游戏"。
- 样式来自 src/styles.css、src/device-preview.css 与组件 Demo 壳。
- 游戏图标已复制到 demo/assets/games/，离线打开不会缺图。
- Android 布局见 android/components/lenovo_v2_app_three.xml；内容布局使用 responsive dimens。
- 重建命令：npm run build:play-three（本次交付使用 scripts/build-play-three-package.mjs）。
`;
write(path.join(outDir, "docs", "IMPLEMENTATION.md"), implementation);

write(path.join(outDir, "docs", "XML_RESTORATION.md"), `# Android XML 还原说明

## 入口

- android/components/lenovo_v2_app_three.xml
- android/components/lenovo_v2_app_three_content.xml
- android/components/lenovo_list_app_item.xml
- android/components/lenovo_list_section_title_bar.xml

## 还原顺序

1. 复制 components 到 res/layout。
2. 复制 drawable / color / base-colors 到对应资源目录。
3. 将 android/responsive 下 values、values-sw600dp、values-w1080dp 合并到 res/values*。
4. 合并 tokens/code.xml 与 tokens/component-resources.xml。

## 规则

${rulesTable}

- 按钮文案「秒玩」，图标圆形，图标露边 8 / 14 / 14dp。
`);

write(path.join(outDir, "docs", "VISUAL_ACCEPTANCE.md"), `# Visual Acceptance Report

Module: 秒玩 · 榜单卡组 · 3 行组（v2_app_three）

## Checks

- [ ] Phone / Pad 竖屏 / Pad 横屏三档切换
- [ ] 组宽 336 / 378 / 412dp，均为整数
- [ ] 图标露边 8 / 14 / 14dp
- [ ] 组边缘露边 20 / 26 / 26dp
- [ ] 小游戏圆形图标 + 「秒玩」按钮
- [ ] 行按压 / 按钮按压 / 按组吸附
`);

copy(path.join(projectRoot, "..", "..", "05-docs", "global-horizontal-card-rule.md"), path.join(outDir, "docs", "GLOBAL_CARD_RULE.md"));

write(path.join(outDir, "docs", "REFERENCES.md"), `# Figma Reference

- 频道：秒玩（小游戏）
- group_type_code: v2_app_three
- group_type_name: V2-榜单卡组-3行组
- Source: https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7
`);

write(path.join(outDir, "CHANGELOG.md"), `# CHANGELOG

## 2026-10-28

- 新增秒玩频道 · 榜单卡组 3 行组小游戏交付包。
- 组宽取整为 336 / 378 / 412dp；图标露边 8 / 14 / 14dp。
- 补充按组吸附、行按压、按钮按压与焦点态规则。
`);

const files = [...listFiles(outDir), "DELIVERY_MANIFEST.json"].sort();
write(path.join(outDir, "DELIVERY_MANIFEST.json"), JSON.stringify({
  package: "v2_app_three_play",
  channel: "秒玩",
  appType: "小游戏",
  group_type_code: "v2_app_three",
  group_type_name: "V2-榜单卡组-3行组",
  generatedAt: new Date().toISOString(),
  androidLayout: "android/components/lenovo_v2_app_three.xml",
  files,
}, null, 2));

fs.rmSync(zipPath, { force: true });
execFileSync("zip", ["-qr", zipPath, packageName], { cwd: baseRoot });
process.stdout.write(JSON.stringify({ ok: true, outDir, zipPath, groups: groups.length, records: records.length }) + "\n");
