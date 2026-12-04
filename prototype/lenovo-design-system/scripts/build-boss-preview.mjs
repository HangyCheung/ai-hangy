#!/usr/bin/env node
// 真机预览 · 对外交付包（给非技术同事 / 老板看的独立预览）
//
// 产物：
//   output/boss-preview/                     解压即可打开的目录
//   output/联想Android3.0-真机预览.zip         发给对方的就是这一个文件
//
// 目录结构：
//   index.html             入口，直接就是真机预览
//   assets/                样式与脚本（脚本同时内联进 index.html，file:// 可用）
//   generated/…            屏数据、应用图标、应用截图
//   band-demo/…            探索频道嵌入页（band-demo/ 的构建产物）
//   打开预览.command        浏览器拦本地文件时，双击它在本地起服务再打开
//   使用说明.md
//
// 为什么不直接压 dist：
//   1. 线上取图走 /generated/… 与 /band-demo/ 绝对路径，离线包必须改成相对路径。
//   2. 浏览器在 file:// 下禁止 fetch 本地 JSON、禁止加载外链 ES module；
//      因此屏数据在构建期注入，入口脚本内联成经典脚本。
//   3. dist 还含组件页、Android 资源、ZIP 包（约 286MB），这份包只留真机预览需要的素材。
//
// 用法：
//   node scripts/build-boss-preview.mjs              复用最近一次 dist/
//   node scripts/build-boss-preview.mjs --rebuild     先 npm run build 再打包
//   node scripts/build-boss-preview.mjs --no-images   跳过图片压缩（保留原图）
//   node scripts/build-boss-preview.mjs --no-zip      只生成目录，不打 zip
//   node scripts/build-boss-preview.mjs --no-tones    跳过封面取色烘焙（离线吸色会退回兜底色）

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { sampleCoverTones, IMAGE_FILE } from "./cover-tone.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const distDir = path.join(projectRoot, "dist");
const previewDir = path.join(distDir, "generated", "device-preview");
const outRoot = path.join(projectRoot, "output", "联想Android3.0-真机预览");
const zipPath = path.join(projectRoot, "output", "联想Android3.0-真机预览.zip");
const args = new Set(process.argv.slice(2));

/* 离线包取色：file:// 下本地图片会污染 canvas，运行时读不到像素。
   打包时用真实 Chrome 把封面主色算好，写进包里，离线直接查表。
   算法与 src/main.jsx、band-demo/src/hooks/useDominantColor.ts 逐字一致，见 cover-tone.mjs。 */
const TONE_MARKER = "__BOSS_TONE_TABLE_JSON__";
const toneRuntime = `(function () {
  var T = ${TONE_MARKER} || {};
  var keyCache = {};
  function resolve(src) {
    var s = String(src || "");
    if (!s || s.slice(0, 5) === "data:") return "";
    if (keyCache[s] !== undefined) return keyCache[s];
    var t = s.split("#")[0].split("?")[0];
    try { t = decodeURIComponent(t); } catch (error) {}
    t = t.replace(/\\\\/g, "/");
    var hit = "";
    if (T[t]) hit = t;
    else {
      for (var k in T) {
        if (k.length <= hit.length || t.length < k.length) continue;
        if (t.slice(-k.length) !== k) continue;
        if (t.length !== k.length && t.charAt(t.length - k.length - 1) !== "/") continue;
        hit = k;
      }
    }
    keyCache[s] = hit;
    return hit;
  }
  window.__BOSS_COVER_TONE__ = function (src) {
    var tone = T[resolve(src)];
    return tone && tone.cards ? tone.cards : null;
  };
  window.__BOSS_BAND_TONE__ = function (src) {
    var tone = T[resolve(src)];
    return tone && tone.accent ? tone.accent : null;
  };
})();`;

const log = (message) => process.stdout.write(message + "\n");
const fail = (message) => {
  process.stderr.write("[boss-preview] " + message + "\n");
  process.exit(1);
};

// ---- 1) 产物来源 ----
if (args.has("--rebuild") || !fs.existsSync(path.join(distDir, "index.html"))) {
  log("[boss-preview] 先完整构建一次站点（npm run build）…");
  execFileSync("npm", ["run", "build"], { cwd: projectRoot, stdio: "inherit" });
}
for (const required of ["index.json", "data/apps.json", "data/games.json"]) {
  if (!fs.existsSync(path.join(previewDir, required))) {
    fail("缺少 dist/generated/device-preview/" + required + "，请先 npm run build:preview");
  }
}

fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(path.join(outRoot, "assets"), { recursive: true });

const countFiles = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) =>
      total + (entry.isDirectory() ? countFiles(path.join(dir, entry.name)) : 1),
    0,
  );
const totalBytes = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).reduce(
    (total, entry) =>
      total +
      (entry.isDirectory()
        ? totalBytes(path.join(dir, entry.name))
        : fs.statSync(path.join(dir, entry.name)).size),
    0,
  );
const copyTree = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.cpSync(from, to, { recursive: true, dereference: true });
};

// ---- 2) 入口：样式保持外链（CSS 在 file:// 下可正常加载，url() 仍按自身目录解析）----
const htmlEntry = fs.readFileSync(path.join(distDir, "index.html"), "utf8");
const scriptRef = /<script[^>]*src="([^"]+)"[^>]*><\/script>/i.exec(htmlEntry);
const styleRefs = [...htmlEntry.matchAll(/<link[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/gi)];
if (!scriptRef) fail("dist/index.html 里没找到入口脚本，构建可能不完整。");

const scriptRelative = scriptRef[1].replace(/^\.\//, "");
const scriptPath = path.join(distDir, scriptRelative);
const styleLinks = styleRefs.map((match) => match[1].replace(/^\.\//, ""));
for (const relative of [scriptRelative, ...styleLinks]) {
  fs.mkdirSync(path.dirname(path.join(outRoot, relative)), { recursive: true });
  fs.copyFileSync(path.join(distDir, relative), path.join(outRoot, relative));
}

/* 打包结果是 ES module：import.meta 在经典脚本里是语法错误。
   - 模板里的相对资源（Vite 产物同目录，如 assets/xxx.svg）按页面地址的 assets/ 解析；
   - 其余 import.meta.url 指向页面本身，import.meta.resolve 关掉，让代码走 new URL 分支。 */
let entryScript = fs
  .readFileSync(scriptPath, "utf8")
  .replace(/new URL\(`([^`]+)`,import\.meta\.url\)/g, 'new URL("assets/$1",document.baseURI)')
  .split("import.meta.resolve")
  .join("false")
  .split("import.meta.url")
  .join("document.baseURI");

/* 本地文件模式下，SVG 被 CSS mask 引用时浏览器按跨域处理并拦截；
   图标在打包时转成 data URI，双击 index.html 也能完整显示。只内联 icons/ 下的 SVG，
   截图与照片保持外链，避免入口 HTML 膨胀到几十 MB。 */
const inlineSvg = (file) =>
  "data:image/svg+xml;base64," + fs.readFileSync(file).toString("base64");
const iconDataUris = {};
const walkIcons = (dir, prefix, root = dir) => {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walkIcons(full, prefix, root);
    else if (entry.name.endsWith(".svg")) {
      iconDataUris[prefix + "/" + path.relative(root, full).split(path.sep).join("/")] = inlineSvg(full);
    }
  }
};
/* 站点自己的 icons 在 dist/icons；同时带上 assets 里被 import 的少量 SVG。 */
walkIcons(path.join(distDir, "icons"), "icons");
for (const file of fs.readdirSync(path.join(distDir, "assets"))) {
  if (file.endsWith(".svg")) {
    iconDataUris["assets/" + file] = inlineSvg(path.join(distDir, "assets", file));
  }
}

entryScript = entryScript.replace(
  /new URL\(t,document\.baseURI\)\.toString\(\)/g,
  '(window.__BOSS_ASSET_INLINE__&&window.__BOSS_ASSET_INLINE__[t])||new URL(t,document.baseURI).toString()',
);
/* 本地 file:// 下给图片设置 crossOrigin 会被浏览器判成跨域并拒绝加载，
   取色探针因此永远拿不到像素。非本地协议仍保留 anonymous，线上行为不变。 */
entryScript = entryScript.replace(
  /([A-Za-z_$][\w$]*)\.crossOrigin=(`|"|')anonymous\2/g,
  (_match, variable, quote) =>
    variable + '.crossOrigin=location.protocol==="file:"?void 0:' + quote + 'anonymous' + quote,
);

/* file:// 下读不到像素，取色改成先查构建期烘焙好的色表。
   命中就同步回调并把图片加载换成 no-op，未命中仍走原来的运行时采样（HTTP 下行为不变）。 */
const cardTonePatch = (source) => {
  let patched = false;
  const next = source.replace(
    /\(([A-Za-z_$][\w$]*),([A-Za-z_$][\w$]*)\)=>\{if\(!\1\|\|typeof document[\s\S]{0,400}?let ([A-Za-z_$][\w$]*)=new Image/,
    (match, srcVar, callbackVar, _imageVar) => {
      patched = true;
      return match.replace(
        "let " + _imageVar + "=new Image",
        "var __bossTone=window.__BOSS_COVER_TONE__&&window.__BOSS_COVER_TONE__(" +
          srcVar +
          ");if(__bossTone)return " +
          callbackVar +
          "(__bossTone),()=>{};let " +
          _imageVar +
          "=new Image",
      );
    },
  );
  if (!patched) fail("主站 bundle 里没找到封面取色函数，取色烘焙无法接入。");
  return next;
};
entryScript = cardTonePatch(entryScript);
/* 探索频道：线上取 /band-demo/ 目录，离线包指向同目录下的入口文件。 */
entryScript = entryScript.replace(
  /(["'`])\/band-demo\/\1/g,
  "$1band-demo/index.html$1",
);

const applePool = (file) => {
  const json = JSON.parse(fs.readFileSync(path.join(previewDir, "data", file), "utf8"));
  return Array.isArray(json.apps) ? json.apps : [];
};
/* 记录里的素材路径以站点根开头；离线包没有站点根，去掉前导斜杠交给 base 解析。 */
const bakePaths = (records) =>
  records.map((record) => ({
    ...record,
    iconLocal: record.iconLocal ? record.iconLocal.replace(/^\/+/, "") : record.iconLocal,
    screenshots: Object.fromEntries(
      Object.entries(record.screenshots || {}).map(([kind, list]) => [
        kind,
        (list || []).map((src) => src.replace(/^\/+/, "")),
      ]),
    ),
  }));

const bakedData = {
  generatedAt: new Date().toISOString(),
  apps: bakePaths(applePool("apps.json")),
  games: bakePaths(applePool("games.json")),
};

/* file:// 下 fetch 本地 JSON 会直接报错，这里只接管真机预览的两个取数地址。 */
const poolPatch = [
  "(function () {",
  "  var baked = window.__BOSS_PREVIEW_POOL__;",
  "  if (!baked) return;",
  "  var realFetch = window.fetch;",
  "  var respond = function (apps) {",
  "    return Promise.resolve(new Response(JSON.stringify({ apps: apps }), {",
  "      status: 200,",
  "      headers: { 'Content-Type': 'application/json' }",
  "    }));",
  "  };",
  "  window.fetch = function (input) {",
  "    var url = String(input && input.url ? input.url : input);",
  "    if (url.indexOf('/generated/device-preview/data/apps.json') !== -1) return respond(baked.apps);",
  "    if (url.indexOf('/generated/device-preview/data/games.json') !== -1) return respond(baked.games);",
  "    /* 组件页外壳会顺带取这两份数据。真机预览用不到它们，",
  "       但 file:// 读不了本地 fetch，给个空结果避免控制台报错。 */",
  "    if (url.indexOf('/generated/data/accessory-apps.json') !== -1) return respond([]);",
  "    if (url.indexOf('/generated/android/code.xml') !== -1) {",
  "      return Promise.resolve(new Response('', { status: 200, headers: { 'Content-Type': 'text/xml' } }));",
  "    }",
  "    return realFetch.apply(this, arguments);",
  "  };",
  "})();",
].join("\n");

const poolScript =
  "<script>window.__BOSS_PREVIEW_POOL__=" +
  JSON.stringify(bakedData).replace(/</g, "\\u003c") +
  ";</script>";

const inlineBundle = (entryScript + "\n" + poolPatch).replace(
  /<\/script/gi,
  "<\\/script",
);

/* 交付包只保留中间内容区：站点自己的顶栏（品牌 / 主导航 / 搜索 / 主题）
   和左侧组件目录与真机预览无关，老板看的是机身本身。这里只覆盖这份包的入口页，
   不改站点源码与组件样式。隐藏后把两列网格收成一列，内容区高度按整屏算。
   「本站暂缺组件」提示属于内部说明，也一并收起。 */
const bossShellCss = `
html,body{margin:0;height:100%}
#root{height:100%}
.app-shell>.topbar,
.app-shell .workspace>.sidebar,
.app-shell .dpv-note,
.app-shell .dpv-toolbar{display:none!important}
.app-shell .workspace,
.app-shell .workspace.is-immersive{display:block!important;min-height:100vh!important;grid-template-columns:minmax(0,1fr)!important}
.app-shell .workspace .main-column{display:flex!important;min-height:100vh!important;padding:0!important;flex-direction:column}
.app-shell .workspace .page-content,
.app-shell .workspace.is-immersive .page-content{height:100vh!important;max-width:none!important;padding-top:0!important}
.app-shell .dpv-page{gap:0!important;height:100vh!important}
.app-shell .dpv-stage{flex:1 1 auto!important;min-height:0!important}
`;

const html = [
  "<!doctype html>",
  '<html lang="zh-CN" data-theme="light">',
  "<head>",
  '<meta charset="utf-8" />',
  '<meta name="viewport" content="width=device-width, initial-scale=1" />',
  "<title>联想 Android 3.0 · 真机预览</title>",
  '<link rel="icon" href="data:," />',
  ...styleLinks.map((href) => '<link rel="stylesheet" href="./' + href + '" />'),
  "<style>" + bossShellCss + "</style>",
  "</head>",
  "<body>",
  '<div id="root"></div>',
  /* 入口页默认落在介绍页；交付包是给老板看真机预览的，没带 hash 时直接进真机预览。 */
  '<script>if(!location.hash)location.hash="#device-preview";</script>',
  "<script>" + toneRuntime + "</script>",
  poolScript,
  "<script>window.__BOSS_ASSET_INLINE__=" +
    JSON.stringify(iconDataUris).replace(/</g, "\\u003c") +
    ";</script>",
  "<script>" + inlineBundle + "</script>",
  "</body>",
  "</html>",
  "",
].join("\n");
fs.writeFileSync(path.join(outRoot, "index.html"), html);

// ---- 3) 素材 ----
copyTree(path.join(previewDir, "data"), path.join(outRoot, "generated", "device-preview", "data"));
copyTree(path.join(previewDir, "media"), path.join(outRoot, "generated", "device-preview", "media"));
/* 站点入口还会读 token 数据与交付 XML；真机预览本身不依赖它们，
   但缺文件会在控制台留下 404。一并带上，包里没有断链。 */
for (const relative of [
  "generated/token-data.js",
  "generated/data/accessory-apps.json",
  "generated/android/code.xml",
]) {
  const source = path.join(distDir, relative);
  if (!fs.existsSync(source)) continue;
  fs.mkdirSync(path.dirname(path.join(outRoot, relative)), { recursive: true });
  fs.copyFileSync(source, path.join(outRoot, relative));
}
copyTree(path.join(distDir, "icons"), path.join(outRoot, "icons"));
copyTree(path.join(distDir, "banner"), path.join(outRoot, "banner"));

/* 探索频道：入口里的 ./band-demo/assets/ 前缀是给「嵌在站点子目录」用的，
   离线包里它自己就在 band-demo/ 下，改回 ./assets/；脚本同样内联。 */
const bandTarget = path.join(outRoot, "band-demo");
copyTree(path.join(distDir, "band-demo"), bandTarget);
const bandIndexPath = path.join(bandTarget, "index.html");
if (fs.existsSync(bandIndexPath)) {
  let bandHtml = fs
    .readFileSync(bandIndexPath, "utf8")
    .replace(/\.\/band-demo\/assets\//g, "./assets/")
    .replace(/\.\/band-demo\/favicon\.svg/g, "./favicon.svg");
  const bandScript = /<script[^>]*src="([^"]+)"[^>]*><\/script>/i.exec(bandHtml);
  if (bandScript) {
    const bandBundlePath = path.join(bandTarget, bandScript[1].split("?")[0].replace(/^\.\//, ""));
    if (fs.existsSync(bandBundlePath)) {
      const bandBundle = fs
        .readFileSync(bandBundlePath, "utf8")
        /* band-demo 的脚本里资源基址写的是 band-demo/assets/（给站点子目录部署用）。
           离线包里 band-demo/index.html 与 assets/ 同级，先把基址改回 assets/，
           再把常量引用换成同一个表达式（声明行必须单独处理，否则会拼出
           `const new URL(...)=` 这种语法错误）。 */
        .split('new URL("band-demo/assets/",document.baseURI)')
        .join('new URL("assets/",document.baseURI)')
        .replace(
          /([A-Za-z_$][\w$]*)\.crossOrigin=(`|"|')anonymous\2/g,
          (_match, variable, quote) =>
            variable + '.crossOrigin=location.protocol==="file:"?void 0:' + quote + 'anonymous' + quote,
        )
        /* 探索频道同样在 file:// 下读不到像素：命中色表就直接返回颜色。 */
        .replace(
          /async function ([A-Za-z_$][\w$]*)\(([A-Za-z_$][\w$]*)\)\{let ([A-Za-z_$][\w$]*)=([A-Za-z_$][\w$]*)\.get\(\2\);if\(\3\)return \3;let ([A-Za-z_$][\w$]*)=new Image/,
          (match, _fn, srcVar, _cacheVar, _mapVar, _imageVar) =>
            match.slice(0, match.indexOf("let " + _imageVar + "=new Image")) +
            "var __bossAccent=window.__BOSS_BAND_TONE__&&window.__BOSS_BAND_TONE__(" +
            srcVar +
            ");if(__bossAccent){return " +
            _mapVar +
            ".set(" +
            srcVar +
            ",__bossAccent),__bossAccent}let " +
            _imageVar +
            "=new Image",
        )
        .replace(/<\/script/gi, "<\\/script");
      /* 用函数式替换：bundle 里含 `$&`、`$'` 等字符时，字符串替换会把它们
         当成替换模式展开，反把整段脚本插进 HTML 里。 */
      /* 原脚本带 type=module（默认 defer），内联成经典脚本后会立刻执行；
         此时 <body> 还没解析出来，getElementById('root') 会拿到 null。
         因此从 <head> 摘掉，挂到 </body> 前。 */
      bandHtml = bandHtml
        .replace(bandScript[0], "")
        .replace(
          "</body>",
          () =>
            "<script>" +
            toneRuntime +
            "</script>\n  <script>" +
            bandBundle +
            "</script>\n  </body>",
        )
        .replace(/<link[^>]*rel="preload"[^>]*>/gi, "")
        /* 样式仍走外链，但当前离线入口在 band-demo/ 下，前缀要还原成 ./assets/。 */
        .replace(/\.\/band-demo\/assets\//g, "./assets/")
        /* crossorigin 是给 HTTP 部署用的；file:// 下带它会被当跨域请求拦掉。 */
        .replace(/\s+crossorigin(?=[\s>])/g, "");
    }
  }
  fs.writeFileSync(bandIndexPath, bandHtml);
}

// ---- 4) 图片压缩 ----
let imageStats = null;
if (!args.has("--no-images")) {
  const raw = execFileSync(
    "python3",
    [path.join(projectRoot, "scripts", "compress-preview-assets.py"), "--root", outRoot, "--json"],
    { cwd: projectRoot, encoding: "utf8" },
  );
  imageStats = JSON.parse(raw.trim().split("\n").pop());
  log(
    "[boss-preview] 图片：" +
      imageStats.resized +
      " 张重采样 / " +
      imageStats.kept +
      " 张保留，" +
      (imageStats.before / 1048576).toFixed(1) +
      "MB → " +
      (imageStats.after / 1048576).toFixed(1) +
      "MB",
  );
}

// ---- 4.5) 取色烘焙 ----
/* 在压缩之后采样，色表对应的就是交付包里真实的像素。
   收起应用截图（media/shots/）：只用于详情页大图，不参与卡片吸色。 */
let toneStats = null;
if (!args.has("--no-tones")) {
  const toneFiles = [];
  const walkToneImages = (dir, prefix) => {
    if (!fs.existsSync(dir)) return;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const relative = prefix + "/" + entry.name;
      if (entry.isDirectory()) walkToneImages(path.join(dir, entry.name), relative);
      else if (IMAGE_FILE.test(entry.name)) toneFiles.push(relative);
    }
  };
  for (const directory of [
    "banner",
    "band-demo/assets",
    "generated/device-preview/media/apps",
    "generated/device-preview/media/games",
  ]) {
    walkToneImages(path.join(outRoot, directory), directory);
  }
  const started = Date.now();
  const tones = await sampleCoverTones({
    root: outRoot,
    files: toneFiles,
    batchSize: 40,
    onProgress: (done, total) => {
      if (done === total || done % 120 === 0) {
        log("[boss-preview] 取色 " + done + "/" + total);
      }
    },
  });
  const failed = toneFiles.filter((file) => !tones[file]?.cards);
  const tableLiteral = JSON.stringify(tones).replace(/</g, "\\u003c");
  let injected = 0;
  for (const relative of ["index.html", "band-demo/index.html"]) {
    const file = path.join(outRoot, relative);
    if (!fs.existsSync(file)) continue;
    const source = fs.readFileSync(file, "utf8");
    if (!source.includes(TONE_MARKER)) continue;
    fs.writeFileSync(file, source.split(TONE_MARKER).join(tableLiteral));
    injected += 1;
  }
  if (injected === 0) fail("取色色表没有注入到任何入口，检查 TONE_MARKER。");
  if (failed.length > 0) {
    log(
      "[boss-preview] 警告：" +
        failed.length +
        " 张封面取色失败，会退回兜底色：" +
        failed.slice(0, 5).join(", "),
    );
  }
  toneStats = {
    images: toneFiles.length,
    colored: toneFiles.length - failed.length,
    failed: failed.length,
    ms: Date.now() - started,
  };
  log(
    "[boss-preview] 取色：" +
      toneStats.colored +
      "/" +
      toneStats.images +
      " 张烘焙成功（" +
      toneStats.ms +
      "ms）",
  );
}

// ---- 5) 说明 + 本地启动脚本 ----
const manifest = JSON.parse(fs.readFileSync(path.join(previewDir, "index.json"), "utf8"));
const stampText = new Date(manifest.generatedAt).toLocaleString("zh-CN", {
  timeZone: "Asia/Shanghai",
  hour12: false,
});
const screens = [...new Set(manifest.products.map((item) => item.screen))];

const readme = [
  "# 联想 Android 3.0 · 真机预览",
  "",
  "生成时间：" + stampText + "（北京时间）",
  "覆盖页面：" + screens.length + " 屏 × 3 种画板（Phone / Pad 竖屏 / Pad 横屏）",
  "",
  "## 怎么看",
  "",
  "1. 把压缩包整个解压出来（不要只在压缩包里双击）。",
  "2. 双击 index.html，用 Chrome 或 Edge 打开。",
  "3. 顶部左侧切画板，右侧切浅色 / 深色。",
  "4. 屏幕里可以点底部导航、卡片、搜索框，走完整页面流。",
  "",
  "如果双击后是空白（个别浏览器对本地文件更严格），双击「打开预览.command」：",
  "它会在本机起一个临时服务并自动打开浏览器。看的过程中别关那个终端窗口，关掉即结束。",
  "",
  "## 包里有什么",
  "",
  "- index.html：真机预览入口，是可交互页面，不是截图",
  "- generated/：屏数据、应用图标、应用截图等素材",
  "- band-demo/：探索频道的嵌入页，与组件页同源",
  "- 使用说明.md：本文件",
  "",
  "## 素材与口径",
  "",
  "应用图标和截图取自 Apple App Store 公开素材，只作界面示意；",
  "界面组件的颜色、间距、圆角、字重全部来自设计 token。",
  "",
  "这是纯静态预览，不联网取数、不上传任何数据。",
  "",
].join("\n");
fs.writeFileSync(path.join(outRoot, "使用说明.md"), readme);

const launcher = path.join(outRoot, "打开预览.command");
fs.writeFileSync(
  launcher,
  [
    "#!/bin/bash",
    "# 双击运行：在本机起一个临时静态服务并打开真机预览。",
    'cd "$(dirname "$0")" || exit 1',
    "PORT=8931",
    "while lsof -i :$PORT >/dev/null 2>&1; do PORT=$((PORT + 1)); done",
    'python3 -m http.server "$PORT" --bind 127.0.0.1 >/dev/null 2>&1 &',
    "SERVER_PID=$!",
    "trap 'kill $SERVER_PID 2>/dev/null' EXIT INT TERM",
    "sleep 1",
    'URL="http://127.0.0.1:$PORT/index.html"',
    'echo "真机预览已启动：$URL"',
    'echo "看完直接关闭这个窗口即可停止服务。"',
    'open "$URL" 2>/dev/null || echo "请手动在浏览器打开：$URL"',
    "wait $SERVER_PID",
    "",
  ].join("\n"),
  { mode: 0o755 },
);
fs.chmodSync(launcher, 0o755);

// ---- 6) zip ----
let zipMB = null;
let digest = null;
if (!args.has("--no-zip")) {
  fs.rmSync(zipPath, { force: true });
  /* --norsrc / --noextattr / --noqtn：老板在 Windows 或网盘解压时不会再看到 __MACOSX。 */
  execFileSync(
    "ditto",
    ["-c", "-k", "--norsrc", "--noextattr", "--noqtn", "--keepParent", outRoot, zipPath],
    {
    stdio: ["ignore", "ignore", "inherit"],
    },
  );
  zipMB = +(fs.statSync(zipPath).size / 1048576).toFixed(1);
  digest = createHash("sha256").update(fs.readFileSync(zipPath)).digest("hex").slice(0, 12);
}

log(
  JSON.stringify({
    ok: true,
    dir: outRoot,
    zip: args.has("--no-zip") ? null : zipPath,
    zipMB,
    folderMB: +(totalBytes(outRoot) / 1048576).toFixed(1),
    files: countFiles(outRoot),
    screens: screens.length,
    products: manifest.products.length,
    pool: manifest.poolSize,
    images: imageStats,
    tones: toneStats,
    sha256: digest,
  }),
);

