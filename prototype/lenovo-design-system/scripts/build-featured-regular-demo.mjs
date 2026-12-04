#!/usr/bin/env node
// 单独导出「精选频道 · 重点内容突出卡 / 常规」模块组（标题 + 横滑卡片组）。
//
// 与 scripts/build-card-groups-demo.mjs 同一思路：
//   1. 用 vite SSR 加载 src/featured-regular-demo.jsx（内部直接引用 main.jsx 的母版组件）；
//   2. 样式取 src/styles.css、generated/card-gradients.css 与 src/device-preview.css，
//      模块的纵向节奏 / 标题内距 / 横滑轨道全部复用真机预览的 .dp-band / .dp-cards；
//   3. 三种画板的列数取 layout-rules.js 的 CARD_TILE_COLUMNS，不在这里写死；
//   4. 产物按组件 Demo 包结构写到 generated/packages/featured-regular-card-group/，并打 zip。
//
// 产物：
//   generated/packages/featured-regular-card-group/
//   generated/packages/featured-regular-card-group.zip

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import react from "@vitejs/plugin-react";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CARD_TILE_COLUMNS, FRAMES, MOTION, normalizePool } from "../src/layout-rules.js";
import { BANDS } from "../src/screens/bands.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* 深浅切换的渐显样式与站点同源。 */
const themeFadeCss = fs.readFileSync(path.join(projectRoot, "src", "theme-fade.css"), "utf8");
const packageId = "featured-regular-card-group";
const packageRoot = path.join(projectRoot, "generated", "packages", packageId);
const zipFile = path.join(projectRoot, "generated", "packages", `${packageId}.zip`);
const buildDir = path.join(projectRoot, "generated", "featured-regular-demo");
/* 与真机预览同一份应用池：屏渲染器读的就是这份 JSON，字段归一也共用 normalizePool。 */
const appDataFile = path.join(projectRoot, "generated", "device-preview", "data", "apps.json");
const iconsSourceDir = path.join(projectRoot, "icons", "figma");
const publicIconsDir = path.join(projectRoot, "public", "icons", "figma");
const bannerSourceDir = path.join(projectRoot, "public", "banner");
const cardGroupsPackage = path.join(projectRoot, "generated", "packages", "card-groups");

const readText = (relativePath) =>
  fs.readFileSync(path.join(projectRoot, relativePath), "utf8");

/* 模块数据取真机预览同一份屏数据：标题、尾缀、张数都不在这里另写一份。 */
const regularBand = (BANDS.featured || []).find(
  (band) => band.type === "featureCard" && band.variant === "regular",
);
if (!regularBand) throw new Error("精选频道缺少 featureCard / regular 模块");

const moduleMeta = {
  title: regularBand.title || "精选游戏推荐",
  disclosure: regularBand.disclosure || "icon-text",
  count: Math.max(Number(regularBand.swipeMin) || 5, 1),
  appType: regularBand.appType || "应用",
};

/* 真机预览按 planBands 给每条内容带分配取数起点，常规模块并不是从池首取图。
   这里读同一份池、跑同一组函数，素材（应用与封面）与真机逐张一致。 */
const payload = JSON.parse(fs.readFileSync(appDataFile, "utf8"));
/* 与真机预览的 pool 形状一致：按 "app" / "game" 分池；本模块只用到应用池。 */
const previewPool = {
  app: normalizePool(Array.isArray(payload) ? payload : payload.apps || []),
};

const iconFiles = [];
const iconCacheDir = path.join(buildDir, "assets", "apps");
/* 缓存目录每轮清空：图标按序号命名，换了应用池后旧文件会被误当成新图复用。 */
fs.rmSync(iconCacheDir, { recursive: true, force: true });
fs.mkdirSync(iconCacheDir, { recursive: true });

const localIcon = async (record, index) => {
  const source = String(record?.iconUrl || "");
  if (!source) return "";
  const pathName = /^https?:/i.test(source) ? new URL(source).pathname : source;
  const extension = (path.extname(pathName) || ".png").toLowerCase();
  const fileName = `app-${String(index + 1).padStart(2, "0")}${extension}`;
  const target = path.join(iconCacheDir, fileName);
  if (!fs.existsSync(target)) {
    if (/^https?:/i.test(source)) {
      const response = await fetch(source);
      if (!response.ok) throw new Error(`图标下载失败 ${response.status}: ${source}`);
      fs.writeFileSync(target, Buffer.from(await response.arrayBuffer()));
    } else {
      /* 真机预览用本地整备好的图标（generated/device-preview/media/apps/xx.png），
         直接复制，保证导出包与真机是同一张图。 */
      const localSource = path.join(projectRoot, source.replace(/^\/+/, ""));
      if (!fs.existsSync(localSource)) throw new Error(`图标文件不存在：${localSource}`);
      fs.copyFileSync(localSource, target);
    }
  }
  if (!iconFiles.includes(fileName)) iconFiles.push(fileName);
  return `./assets/apps/${fileName}`;
};

// —— 1) SSR：与真机预览共用同一份模块组件 ——
const server = await createServer({
  root: projectRoot,
  configFile: false,
  plugins: [react()],
  server: { middlewareMode: true, hmr: false },
  appType: "custom",
  logLevel: "warn",
});

let demoApps = [];
let bannerFiles = [];
const frameMarkup = {};
try {
  const demoModule = await server.ssrLoadModule("/src/featured-regular-demo.jsx");
  /* 真机预览的选材函数（seed / planBands / pickApps / bannerCover / shortLine）
     从屏渲染器直接导入，避免在构建脚本里抄一份取数逻辑。 */
  const previewModule = await server.ssrLoadModule("/src/device-preview.jsx");
  const previewScreen = previewModule.SCREENS.find((item) => item.id === "featured");
  if (!previewScreen) throw new Error("真机预览缺少精选频道屏数据");

  const tab = previewScreen.shell?.tabs?.active ?? 0;
  const segTab = previewScreen.shell?.segmentedTab?.active ?? 0;
  const firstFrom = previewScreen.contentStart === "education"
    ? Math.max(0, (previewPool.app || []).findIndex((app) => app.category === "Education"))
    : 0;

  const perFrame = FRAMES.map((frame) => {
    const bands = previewModule.planBands(
      (previewScreen.bands || []).filter((band) => !band.frame || band.frame === frame.kind),
      previewPool,
      previewModule.screenSeed(`${previewScreen.id}:${frame.id}:${tab}:${segTab}`),
      firstFrom,
    );
    const band = bands.find(
      (item) => item.type === "featureCard" && item.variant === "regular",
    );
    if (!band) throw new Error(`精选频道缺少 featureCard / regular 模块（${frame.id}）`);
    /* 与 FeatureCard 相同的条数：swipeMin 只补可滑条数，不参与列宽。 */
    const cardCount = Math.max(
      CARD_TILE_COLUMNS[frame.id] || 1,
      Number(band.swipeMin) || 0,
    );
    const apps = previewModule.pickApps(previewPool, { ...band.apps, count: cardCount });
    const covers = apps.map((_, index) =>
      previewModule.bannerCover("regular", (band.apps?.from || 0) + index),
    );
    return { frame, band, apps, covers };
  });

  /* 一份模块同时画三种画板，素材必须一致；不一致说明分配规则变了，宁可报错也不静默错配。 */
  const signature = (entry) => JSON.stringify({
    apps: entry.apps.map((app) => app.appId || app.bundleId || app.name),
    covers: entry.covers,
  });
  const base = perFrame[0];
  if (perFrame.some((entry) => signature(entry) !== signature(base))) {
    throw new Error("三种画板的常规模块素材不一致，需要改为按画板分别取数");
  }
  if (base.apps.length !== moduleMeta.count) {
    throw new Error(`应用记录不足：需要 ${moduleMeta.count} 条，实际 ${base.apps.length} 条`);
  }

  demoApps = base.apps.map((app) => ({
    appName: app.name || "",
    description: previewModule.shortLine(app),
    iconUrl: "",
  }));
  for (const [index, app] of base.apps.entries()) {
    demoApps[index].iconUrl = await localIcon(app, index);
  }
  bannerFiles = base.covers.map((entry) => String(entry || "").split("/").pop());

  for (const frame of FRAMES) {
    const offset = FRAMES.indexOf(frame);
    frameMarkup[frame.id] = renderToStaticMarkup(
      React.createElement(demoModule.FeaturedRegularModule, {
        apps: demoApps,
        covers: perFrame[offset].covers.map((entry) =>
          `./assets/${String(entry || "").split("/").pop()}`,
        ),
        ...moduleMeta,
        frameId: frame.id,
      }),
    );
  }
} finally {
  await server.close();
}

// —— 2) 样式：与内容区共用同一份规则 ——
const stripLeadingImports = (css) => {
  const lines = css.split("\n");
  let index = 0;
  while (index < lines.length && lines[index].trim().startsWith("@import")) {
    index += 1;
  }
  return lines.slice(index).join("\n");
};

const toRelativeIcons = (source) =>
  source.split("../icons/figma/").join("./icons/figma/");

const appCss = toRelativeIcons(
  [
    "/* Featured Regular Card Group Demo · styles.css + device-preview.css，请勿手改 */",
    readText("generated/card-gradients.css"),
    stripLeadingImports(readText("src/styles.css")),
    readText("src/device-preview.css"),
    themeFadeCss,
  ].join("\n"),
);

// —— 3) 资源路径：SSR 里的站点根绝对路径改写成包内相对路径 ——
const rewriteAssets = (html) =>
  html
    .split('"../icons/figma/')
    .join('"./icons/figma/')
    .split("(../icons/figma/")
    .join("(./icons/figma/")
    .split('"/icons/figma/')
    .join('"./icons/figma/');

const formatColumns = (value) => String(value);

const board = (frame, markup) => `      <article class="fr-board" data-frame="${frame.id}">
        <header class="fr-board-head">
          <strong>${frame.label}</strong>
          <span>${frame.width}dp · ${formatColumns(CARD_TILE_COLUMNS[frame.id])} 张并列 · 模块组整体导出</span>
        </header>
        <div class="fr-frame dp-frame${frame.kind === "pad" ? " dp-frame-pad" : ""}" style="--dp-frame-width:${frame.width}px;--dp-frame-height:auto">
${markup}
        </div>
      </article>`;

const html = rewriteAssets(`<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>精选频道 · 重点内容突出卡 / 常规 · 模块组</title>
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    /* 只提供 Demo 外壳（工具条 / 三种画板），模块视觉全部来自同源的 app.css。 */
    body { margin: 0; min-width: 320px; background: var(--color-ui-basic-bg-base-2); color: var(--color-ui-basic-text-1); font-family: var(--font-system); }
    .fr-shell { min-height: 100vh; padding: var(--android-size-24); }
    .fr-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--android-g-list-item-4); max-width: 1440px; margin: 0 auto var(--android-size-20); }
    .fr-toolbar h1 { margin: 0; font-size: var(--android-size-24); }
    .fr-toolbar p { margin: var(--android-size-8) 0 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    .fr-controls { display: flex; gap: var(--android-size-8); }
    .fr-controls button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-size-16); font: inherit; cursor: pointer; }
    .fr-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .fr-canvas { display: grid; gap: var(--android-size-24); max-width: 1440px; margin: 0 auto; overflow-x: auto; }
    .fr-board { display: grid; gap: var(--android-size-8); justify-items: start; }
    .fr-board-head { display: flex; align-items: baseline; gap: var(--android-g-list-item-4); }
    .fr-board-head strong { font-size: var(--android-size-16); }
    .fr-board-head span { color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    /* 画板边界用 inset 阴影而不是 border：border 会吃掉 1dp 内容宽度，
       让 360 画板里的卡宽变成 326 而不是 328。inset 阴影不参与布局。 */
    .fr-frame.dp-frame { height: auto; box-shadow: inset 0 0 0 1px var(--color-ui-basic-line-2); border: 0; border-radius: var(--android-r-l1); overflow: hidden; background: var(--color-ui-basic-bg-base-1); }
    @media (max-width: 480px) {
      .fr-shell { padding: var(--android-size-8); }
      .fr-toolbar { gap: var(--android-size-8); }
    }
  </style>
</head>
<body>
  <main class="fr-shell">
    <div class="fr-toolbar">
      <div>
        <h1>精选频道 · 重点内容突出卡 / 常规</h1>
        <p>SectionTitleBar「${moduleMeta.title}」+ CardGroupRegular 横滑组 · ${moduleMeta.count} 张卡 · 标题与卡片间距 0 · 与真机预览同源</p>
      </div>
      <div class="fr-controls">
        <button type="button" data-theme="light" class="active">Light</button>
        <button type="button" data-theme="dark">Dark</button>
      </div>
    </div>
    <section class="fr-canvas">
${FRAMES.map((frame) => board(frame, frameMarkup[frame.id])).join("\n")}
    </section>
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
    document.querySelectorAll('.fr-controls [data-theme]').forEach(function (button) {
      button.addEventListener('click', function () {
        applyDemoTheme(button.dataset.theme);
        document.querySelectorAll('.fr-controls [data-theme]').forEach(function (item) {
          item.classList.toggle('active', item === button);
        });
      });
    });

    /* 静态预渲染没有 React，这里按真机预览同一套状态流补安装交互：
       等待 700ms → 下载 0~100%（每 420ms +5）→ 打开 → 再点复位。
       只替换按钮内核，槽位宽度固定，按钮几何位置不变。 */
    document.querySelectorAll('.install-action-slot').forEach(function (slot) {
      var state = 'default';
      var progress = 0;
      var timer = null;
      var size = slot.classList.contains('size-s')
        ? 's'
        : slot.classList.contains('size-l')
          ? 'l'
          : 'm';

      function plain(label, disabled) {
        slot.innerHTML = '<button class="ds-button-specimen install-state-button appearance-default size-' + size + '" type="button"' + (disabled ? ' disabled' : '') + '>' + label + '</button>';
      }

      function progressButton() {
        slot.innerHTML = '<button class="ds-progress-button mode-default install-state-button size-' + size + '" type="button" role="button" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + progress + '">' +
          '<span class="progress-label progress-label-base">' + progress + '%</span>' +
          '<span class="progress-fill" style="width:' + progress + '%" aria-hidden="true"></span>' +
          '<span class="progress-label progress-label-fill" style="--progress:' + progress + '%" aria-hidden="true">' + progress + '%</span>' +
          '</button>';
      }

      function render() {
        if (state === 'preparing') plain('等待', true);
        else if (state === 'downloading') progressButton();
        else if (state === 'paused') plain('继续');
        else if (state === 'complete') plain('打开');
        else plain('安装');
      }

      function tick() {
        timer = window.setInterval(function () {
          progress = Math.min(100, progress + 5);
          if (progress >= 100) {
            state = 'complete';
            window.clearInterval(timer);
            timer = null;
          }
          render();
        }, 420);
      }

      slot.addEventListener('click', function () {
        if (state === 'default' || state === 'pressed') {
          state = 'preparing';
          render();
          window.setTimeout(function () {
            state = 'downloading';
            progress = 0;
            render();
            tick();
          }, 700);
        } else if (state === 'downloading') {
          state = 'paused';
          window.clearInterval(timer);
          timer = null;
          render();
        } else if (state === 'paused') {
          state = 'downloading';
          render();
          tick();
        } else if (state === 'complete') {
          state = 'default';
          progress = 0;
          render();
        }
      });
    });
  </script>
</body>
</html>
`);

// 收集 app.css / SSR HTML 实际引用到的图标。
const iconNames = new Set();
for (const source of [appCss, ...Object.values(frameMarkup)]) {
  for (const rest of source.split("./icons/figma/").slice(1)) {
    const name = rest.match(/^[A-Za-z0-9_./-]+?[.]svg/);
    if (name) iconNames.add(name[0]);
  }
}

const leftoverRefs = ['"/icons/', '"/banner/', "../icons/", "../banner/"].filter(
  (marker) => html.includes(marker) || appCss.includes(marker),
);

// —— 4) 组装交付包 ——
fs.rmSync(packageRoot, { recursive: true, force: true });
fs.rmSync(zipFile, { force: true });
const demoDir = path.join(packageRoot, "demo");
fs.mkdirSync(path.join(demoDir, "assets", "apps"), { recursive: true });
fs.mkdirSync(path.join(demoDir, "icons", "figma"), { recursive: true });

fs.writeFileSync(path.join(demoDir, "index.html"), html);
fs.writeFileSync(path.join(demoDir, "app.css"), appCss);
fs.copyFileSync(
  path.join(projectRoot, "generated", "tokens.css"),
  path.join(demoDir, "tokens.css"),
);

for (const file of bannerFiles) {
  fs.copyFileSync(path.join(bannerSourceDir, file), path.join(demoDir, "assets", file));
}
for (const file of iconFiles) {
  fs.copyFileSync(path.join(iconCacheDir, file), path.join(demoDir, "assets", "apps", file));
}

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
  fs.copyFileSync(source, path.join(demoDir, "icons", "figma", name));
  copiedIcons.push(name);
}

// tokens：与 card-groups 同一份基础变量构建产物。
fs.mkdirSync(path.join(packageRoot, "tokens"), { recursive: true });
for (const file of ["code.xml", "component-resources.xml"]) {
  fs.copyFileSync(
    path.join(cardGroupsPackage, "tokens", file),
    path.join(packageRoot, "tokens", file),
  );
}

// Android 片段：只带本模块用到的布局、drawable、颜色与响应式尺寸。
const androidFiles = [
  "components/lenovo_card_group_regular.xml",
  "components/lenovo_list_section_title_bar.xml",
  "drawable/ic_chevron_right_outline.xml",
  "drawable/lenovo_accessory_image_appicon_bg.xml",
  "drawable/lenovo_button_default_selector.xml",
  "drawable/lenovo_button_secondary_bg.xml",
  "drawable/lenovo_button_secondary_disabled_bg.xml",
  "drawable/lenovo_button_secondary_pressed_bg.xml",
  "drawable/lenovo_card_group_media_bg.xml",
  "drawable/lenovo_card_group_regular_surface.xml",
  "drawable/lenovo_card_group_surface.xml",
  "color/lenovo_button_default_text.xml",
  "base-colors/values/colors.xml",
  "base-colors/values-night/colors.xml",
  "responsive/README.md",
  "responsive/values/dimens.xml",
  "responsive/values-sw600dp/dimens.xml",
];
for (const file of androidFiles) {
  const target = path.join(packageRoot, "android", file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(path.join(cardGroupsPackage, "android", file), target);
}

const generatedAt = new Date().toISOString();
/* 组件 Demo 包的公共契约直接从既有 card-groups 包读取，字段不在这里另写一份。 */
const baseSpec = JSON.parse(
  fs.readFileSync(path.join(cardGroupsPackage, "spec.json"), "utf8"),
);
const regularLayout = baseSpec.figmaMapping?.layout?.["重点内容突出卡 / 常规"];

const frameSpecs = FRAMES.map((frame) => ({
  frame: frame.id,
  label: frame.label,
  width: frame.width,
  columns: CARD_TILE_COLUMNS[frame.id],
  cardWidth: {
    phone: 328,
    "pad-portrait": 362,
    "pad-landscape": 396,
  }[frame.id],
  cardGap: frame.kind === "pad" ? 16 : 8,
  screenMargin: frame.kind === "pad" ? 30 : 16,
  bandPaddingBlockStart: frame.kind === "pad" ? 16 : 8,
  trackPaddingBlock: frame.kind === "pad" ? 16 : 8,
}));

const spec = {
  id: packageId,
  name: "Featured Regular Card Group",
  cnName: "精选频道 · 重点内容突出卡 / 常规 · 模块组",
  description:
    "精选频道的单条内容模块：SectionTitleBar 标题 + 重点内容突出卡（常规）横滑卡片组，按真机预览的响应式轨道导出。",
  platform: baseSpec.platform,
  globalVariableContract: baseSpec.globalVariableContract,
  source: {
    screen: "featured",
    figma:
      "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=4585-63616",
    screenNodeId: "4585:63616",
    moduleGroup: "227:27232",
    regularCard: "227:27231",
    sectionTitleBar: "232:41237",
  },
  module: {
    title: moduleMeta.title,
    disclosure: moduleMeta.disclosure,
    cardVariant: "重点内容突出卡 / 常规",
    cardCount: moduleMeta.count,
    cardMinWidth: 328,
    cardHeight: 228,
    mediaHeight: 148,
    appRowHeight: 80,
    radius: "r_l1",
    structure: [
      "SectionTitleBar（大 · 标题 + 「更多」+ chevron 16）",
      "CardGroupRegular × 5（封面 148 + CardGroupApplicationRow 80）",
    ],
  },
  components: [
    "lenovo_card_group_regular.xml",
    "lenovo_list_section_title_bar.xml",
  ],
  figmaMapping: {
    layout: regularLayout ? { "重点内容突出卡 / 常规": regularLayout } : {},
  },
  demo: {
    entry: "demo/index.html",
    themeStyles: "demo/tokens.css",
    modes: [
      "light-phone",
      "light-pad-portrait",
      "light-pad-landscape",
      "dark-phone",
      "dark-pad-portrait",
      "dark-pad-landscape",
    ],
  },
  android: {
    baseVariables: "tokens/code.xml",
    baseColorResources: [
      "android/base-colors/values/colors.xml",
      "android/base-colors/values-night/colors.xml",
    ],
    components: [
      "android/components/lenovo_card_group_regular.xml",
      "android/components/lenovo_list_section_title_bar.xml",
    ],
    drawables: androidFiles
      .filter((file) => file.startsWith("drawable/"))
      .map((file) => `android/${file}`),
    colors: androidFiles
      .filter((file) => file.startsWith("color/"))
      .map((file) => `android/${file}`),
    responsive: [
      "android/responsive/README.md",
      "android/responsive/values/dimens.xml",
      "android/responsive/values-sw600dp/dimens.xml",
    ],
  },
  iconFiles: copiedIcons,
  responsive: frameSpecs,
  rules: [
    "模块 = SectionTitleBar 标题栏 + CardGroupRegular 横滑组，两者间距 0。",
    "模块顶部 padding 使用 responsive/list_item_padding：Phone 8dp / Pad 16dp。",
    "标题左右内距单独声明：左 spacing/screen_margin（Phone 16 / Pad 30），右 spacing/app_group_padding（Phone 14 / Pad 30），不与内容组共用。",
    "卡片组左右内距使用 spacing/screen_margin（Phone 16 / Pad 30）；上下 padding 使用 responsive/list_item_padding（Phone 8 / Pad 16）。",
    "并列张数取 CARD_TILE_COLUMNS：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1；整数部分参与宽度折算，小数位只露出下一张卡的边。",
    "卡宽 = (内容宽 − (整数张数 − 1) × list_item_gap) ÷ 整数张数：Phone 328 / Pad 竖屏 362 / Pad 横屏 396。",
    "卡间距使用 responsive/list_item_gap：Phone 8dp / Pad 16dp；侧滑按卡吸附，露出下一张的边。",
    "卡片本体是 CardGroupRegular：328dp 基准宽、228dp 高、r_l1 圆角、媒体 148dp、应用行 80dp；真机轨道里不画外描边。",
    "应用行复用 CardGroupApplicationRow：Accessory Image 50dp + 名称 / 一句话描述 + Button M「安装」，按钮文案默认安装，不出现「打开」。",
    "封面取本机 banner 常规池，应用图标 / 名称 / 描述取真实应用数据；图标已下载到 demo/assets/apps，解压后可离线查看。",
    "素材与真机预览逐张对应：应用按 planBands 分配的起点连续取 5 条，封面按 bannerCover(from + i) 取常规池，不是固定取池首。",
    "不新增、删除、重命名任何组件或变体；本包只是真机预览同一模块的单独导出。",
  ],
  tokens: {
    colors: [
      "@color/ui_basic_text_1",
      "@color/ui_basic_text_2",
      "@color/ui_basic_line_1",
      "@color/ui_advanced_fill_list_item_card",
      "@color/ui_basic_bg_base_3",
    ],
    spacing: [
      "@dimen/spacing_screen_margin_phone",
      "@dimen/spacing_screen_margin_pad",
      "@dimen/spacing_app_group_padding_phone",
      "@dimen/spacing_app_group_padding_pad",
      "@dimen/spacing_list_item_padding_phone",
      "@dimen/spacing_list_item_padding_pad",
      "@dimen/spacing_list_item_gap_phone",
      "@dimen/spacing_list_item_gap_pad",
    ],
    radius: ["@dimen/r_l1", "@dimen/r_m1"],
  },
};

const readme = `# 精选频道 · 重点内容突出卡 / 常规 · 模块组

精选频道里的一条完整内容模块：**SectionTitleBar 标题 + 重点内容突出卡（常规）横滑卡片组**。
结构与样式直接取真机预览的同一份组件与同一份布局规则，不是另写一份 Demo 卡片。

## 文件

- \`demo/index.html\`：可离线打开的模块 Demo，含 Phone 360 / Pad 竖屏 800 / Pad 横屏 1280 三种画板
- \`demo/tokens.css\`：Demo 使用的主题变量，来自当前基础变量构建结果
- \`demo/app.css\`：与内容区共用的 styles.css + 真机预览 device-preview.css
- \`demo/assets/\`：本机 banner 封面与真实应用图标
- \`demo/icons/figma/\`：Demo 引用到的图标
- \`spec.json\`：模块规格、响应式档位、变量依赖
- \`tokens/code.xml\`：当前统一 Android 基础变量
- \`tokens/component-resources.xml\`：本模块用到的文字样式
- \`android/\`：常规卡与 SectionTitleBar 的布局、drawable、颜色与响应式尺寸
- \`references/README.md\`：Figma 节点与规则出处

## 模块结构

1. **SectionTitleBar（大）**：标题「${moduleMeta.title}」，右侧「更多」+ 16dp chevron。
2. **CardGroupRegular 横滑组**：${moduleMeta.count} 张卡；卡片 = 148dp 封面 + 80dp 应用行。

## 间距（模块与模块之间 0，模块内部按规则）

| 项 | Phone | Pad |
| --- | --- | --- |
| 模块顶部 padding（responsive/list_item_padding） | 8 | 16 |
| 标题左内距（spacing/screen_margin） | 16 | 30 |
| 标题右内距（spacing/app_group_padding） | 14 | 30 |
| 标题与卡片间距 | 0 | 0 |
| 卡片组左右内距（spacing/screen_margin） | 16 | 30 |
| 卡片组上下 padding（responsive/list_item_padding） | 8 | 16 |
| 卡片间距（responsive/list_item_gap） | 8 | 16 |

标题与卡片组各自声明内距，不共用 \`screen_margin\`：标题走 SectionTitleBar 自己的左右内距，
横滑轨道持有首卡与末卡的屏边距。

## 响应式档位

| 画板 | 并列张数 | 卡宽 | 侧滑 |
| --- | --- | --- | --- |
| Phone 360 | 1.1 | 328 | 可侧滑，露出下一张的边 |
| Pad 竖屏 800 | 2.1 | 362 | 可侧滑，露出下一张的边 |
| Pad 横屏 1280 | 3.1 | 396 | 可侧滑，露出下一张的边 |

列数来自 \`src/layout-rules.js\` 的 \`CARD_TILE_COLUMNS\`；小数的整数部分参与宽度折算，
小数位只负责露边，因此不会把 1.1 张算成一张窄卡。

## 卡片

- 卡宽随轨道折算，最小宽 328dp；高度 228dp（媒体 148 + 应用行 80），圆角 \`r_l1\`。
- 应用行复用 Accessory Image（50dp）+ 应用名 / 一句话描述 + Button M（默认「安装」）。
- 真机轨道里的卡片不画外描边，hover 也不出现虚线框。
- 封面取本机 banner 常规池；应用图标 / 名称 / 描述取真实应用数据并已随包下载，离线可用。

## 打开方式

解压后直接打开 \`demo/index.html\`；右上角可切换 Light / Dark。三种画板纵向排列，
窄屏时画布横向滚动查看完整画板。
`;

const implementation = `# 精选频道 · 重点内容突出卡 / 常规 · 实现契约

本文与 \`spec.json\`、\`tokens/code.xml\`、\`demo/index.html\` 一起阅读。
缺值先查来源映射，不要从截图里反推新的数值。

## 1. 来源

1. Figma 精选频道（4585:63616）是模块排布与视觉来源；常规卡本体取 227:27231，
   SectionTitleBar 取 232:41237。
2. \`tokens/code.xml\` 是统一基础变量；不新增、不删除、不改名任何变量。
3. \`demo/index.html\` 是模块的交互与主题参考，不是第二份变量源。
4. 模块组件与真机预览同源：\`SectionTitleBar\`、\`CardGroupRegular\`、\`CardGroupApplicationRow\`
   全部来自 \`src/main.jsx\`。

## 2. 结构树

\`\`\`
section.dp-band[data-band="featureCard"]
├─ SectionTitleBar.is-large            // 标题 + 更多 + chevron
└─ div.dp-cards                        // 横向轨道，按卡吸附
   └─ article.card-group-regular × 5
      ├─ span.card-group-regular-media // 148dp 封面
      └─ div.card-group-app-row        // 50dp 图标 + 文案 + 安装按钮
\`\`\`

## 3. 布局契约

- 模块之间间距为 0；模块自身只承担纵向节奏 \`padding-block-start: responsive/list_item_padding\`
  （Phone 8 / Pad 16）。
- 标题左 \`screen_margin\`、右 \`app_group_padding\`；内容组单独声明内距，两者互不继承。
- 横滑轨道左右内距 \`screen_margin\`，上下 \`responsive/list_item_padding\`；标题与卡片间距 0。
- 列数取 \`CARD_TILE_COLUMNS\`（1.1 / 2.1 / 3.1），整数部分参与宽度折算。
- 卡宽 = (内容宽 − (整数张数 − 1) × gap) ÷ 整数张数；Phone 328 / Pad 竖屏 362 / Pad 横屏 396。
- 轨道按卡吸附（scroll-snap），露出下一张的边；末尾不补占位。
- 卡片不画外描边；hover 只保留组件自身的状态，不出现虚线框。

## 4. 数据

- 封面：本机 banner 常规池，起点与真机预览同一条内容带一致（\`bannerCover(from + i)\`），随包放在 \`demo/assets/\`。
- 应用：\`generated/device-preview/data/apps.json\`，按真机预览的 \`planBands\` 分配起点取 ${moduleMeta.count} 条；不是固定取池首。
- 图标：构建时下载到 \`demo/assets/apps/\`，离线可用；名称与描述直接取应用记录。
- 按钮文案默认「安装」，只在安装流程完成后才可能变成「打开」。

## 5. 禁止项

- 不得把标题与卡片组合并成同一个 \`padding-inline\`；两者必须分开声明。
- 不得把卡片改成固定 328dp 的组件页画板；真机轨道按画板折算宽度。
- 不得新增 / 删除 / 重命名组件、变体或模块；本包只导出既有的常规卡模块。
- 不得为卡片添加外描边、虚线 hover 或第三层背景。
`;

const visualAcceptance = `# 视觉验收 · 精选频道 · 重点内容突出卡 / 常规 · 模块组

只验收本模块，不跑全量回归。打开 \`demo/index.html\`，按下面逐项核对。

## 通用

- [ ] 模块 = 标题栏 + 横滑卡片组，标题与卡片之间无额外空隙（间距 0）。
- [ ] 标题「${moduleMeta.title}」左对齐，右侧为「更多」+ chevron；标题左右内距与卡片组左右内距分别生效。
- [ ] 卡片组可横向侧滑，滑动按卡吸附；露出下一张卡的边。
- [ ] 卡片无外描边；hover 不出现虚线框。
- [ ] 安装按钮文案为「安装」，位置在应用行右端，不挤压文案。
- [ ] 封面来自本机 banner 池，应用图标为真实应用图标。
- [ ] 模块顶部留白为 Phone 8dp / Pad 16dp；卡片组上下留白同为 8 / 16dp。

## Phone 360

- [ ] 并列 1.1 张；首卡宽 328dp（360 − 16 × 2）。
- [ ] 卡间距 8dp；右端露出下一张卡的边。
- [ ] 标题左内距 16dp、右内距 14dp。

## Pad 竖屏 800

- [ ] 并列 2.1 张；卡宽 362dp（(800 − 30 × 2 − 16) ÷ 2）。
- [ ] 卡间距 16dp；右端露出下一张卡的边。
- [ ] 标题左内距 30dp、右内距 30dp。

## Pad 横屏 1280

- [ ] 并列 3.1 张；卡宽 396dp（(1280 − 30 × 2 − 16 × 2) ÷ 3）。
- [ ] 卡间距 16dp；右端露出下一张卡的边。
- [ ] 标题左内距 30dp、右内距 30dp。

## 资源完整性

- [ ] 解压后直接打开 \`demo/index.html\`，控制台无 404。
- [ ] 五种本地封面与 ${moduleMeta.count} 个本地应用图标均可显示。
- [ ] Light / Dark 切换后文字、按钮、卡片背景均来自 token。
`;

const changelog = `# Changelog

## 0.1.0 · ${generatedAt.slice(0, 10)}

- 首次导出精选频道「重点内容突出卡 / 常规」模块组：SectionTitleBar + 5 张常规卡横滑组。
- 三种画板沿用真机预览的 \`CARD_TILE_COLUMNS\` 与 \`screen_margin\` 规则（1.1 / 2.1 / 3.1）。
- 封面取本机 banner 常规池，应用数据取真实应用记录；图标随包下载，支持离线查看。
`;

const references = `# References

- 精选频道页面：Figma 4585:63616
  https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=4585-63616
- 重点内容突出卡 / 常规：Figma 227:27231
- SectionTitleBar：Figma 232:41237
- 卡片组响应式规则：仓库 \`05-docs/card-groups-responsive-rule.md\`
- 真机预览实现：\`src/device-preview.jsx\` 的 \`FeatureCard\`（variant = regular）
- 卡片母版：\`src/main.jsx\` 的 \`CardGroupRegular\` / \`CardGroupApplicationRow\` / \`SectionTitleBar\`
`;

fs.writeFileSync(path.join(packageRoot, "README.md"), readme);
fs.writeFileSync(path.join(packageRoot, "IMPLEMENTATION.md"), implementation);
fs.writeFileSync(path.join(packageRoot, "VISUAL_ACCEPTANCE.md"), visualAcceptance);
fs.writeFileSync(path.join(packageRoot, "CHANGELOG.md"), changelog);
fs.writeFileSync(path.join(packageRoot, "spec.json"), JSON.stringify(spec, null, 2) + "\n");
fs.mkdirSync(path.join(packageRoot, "references"), { recursive: true });
fs.writeFileSync(path.join(packageRoot, "references", "README.md"), references);

// 文件清单最后生成：包含包内实际存在的全部文件。
const walk = (dir, base = packageRoot) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return walk(full, base);
    return [path.relative(base, full).split(path.sep).join("/")];
  });

const files = walk(packageRoot).sort();
const manifest = {
  package: packageId,
  name: spec.name,
  generatedAt,
  baseContract: {
    codeXml: "tokens/code.xml",
    lightDarkPaired: true,
    responsive: ["Phone", "Pad"],
  },
  references: {
    figma: {
      figma: spec.source.figma,
      nodeId: spec.source.moduleGroup,
      regular: spec.source.regularCard,
      sectionTitleBar: spec.source.sectionTitleBar,
    },
  },
  module: {
    title: moduleMeta.title,
    cardVariant: spec.module.cardVariant,
    cardCount: moduleMeta.count,
    frames: frameSpecs,
  },
  files: ["DELIVERY_MANIFEST.json", ...files],
};
fs.writeFileSync(
  path.join(packageRoot, "DELIVERY_MANIFEST.json"),
  JSON.stringify(manifest, null, 2) + "\n",
);

// —— 5) 打 zip：根目录与包 id 同名 ——
execFileSync("zip", ["-qr", zipFile, packageId], {
  cwd: path.join(projectRoot, "generated", "packages"),
  stdio: ["ignore", "pipe", "pipe"],
});

process.stdout.write(
  JSON.stringify(
    {
      packageDir: packageRoot,
      zip: zipFile,
      zipBytes: fs.statSync(zipFile).size,
      files: files.length + 1,
      frames: frameSpecs,
      records: demoApps.length,
      banners: bannerFiles,
      icons: copiedIcons.length,
      missingIcons,
      leftoverRefs,
    },
    null,
    2,
  ) + "\n",
);
