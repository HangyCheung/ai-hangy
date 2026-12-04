#!/usr/bin/env node
/* 搜索框展开动效 spec + 设计资源包。
 *
 * 用法：node scripts/build-search-motion-delivery.mjs [输出目录]
 * 默认产物：~/Desktop/Lenovo-搜索框展开动效-SPEC-<日期>/
 *
 * 单一数据源：所有数值都从 src/layout-rules.js 的 MOTION / SEARCH_FLOAT / SEARCH_KEYBOARD
 * 与 generated/packages/search/demo/tokens.css 读取，脚本内不重写一份。
 * 卡型「288 / 344」在代码里仍是字面量（见 spec.json.knownGaps），本包如实标注，不擅自新造 token。
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { MOTION, SEARCH_FLOAT, SEARCH_KEYBOARD, FRAMES } from "../src/layout-rules.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const repo = path.resolve(root, "../..");
const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
const day = new Date().toISOString().slice(0, 10);
const id = "motion_search_field_expand";
const name = "搜索框展开动效";
const version = "1.0.0";
const output = path.resolve(process.argv[2] || path.join(os.homedir(), "Desktop", `Lenovo-搜索框展开动效-SPEC-${stamp}`));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "search-motion-"));
const out = path.join(temp, id);
const run = (bin, args, options = {}) => execFileSync(bin, args, { encoding: "utf8", ...options });

const put = (file, data) => {
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
};
const json = (file, data) => put(file, JSON.stringify(data, null, 2) + "\n");
const copy = (from, to) => {
  const target = path.join(out, to);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(from, target);
};
const copyTree = (from, to) => {
  if (!fs.existsSync(from)) return;
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(out, to, entry.name);
    if (entry.isDirectory()) copyTree(source, path.join(to, entry.name));
    else {
      fs.mkdirSync(path.dirname(target), { recursive: true });
      fs.copyFileSync(source, target);
    }
  }
};
const sha = (buf) => crypto.createHash("sha256").update(buf).digest("hex");
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]).sort();

/* ---------- 唯一数值来源 ---------- */
const tokensCss = fs.readFileSync(path.join(root, "generated/packages/search/demo/tokens.css"), "utf8");
const tokenValue = (name) => {
  const match = tokensCss.match(new RegExp("--" + name + ":\\s*([^;]+);"));
  if (!match) throw new Error("Missing token: --" + name);
  return match[1].trim();
};

const FIELD_RESTING = 288; // SearchField Resting 宽度（generated/packages/search/spec.json）
const FIELD_EXPANDED = 344; // 搜索页 / 结果页固定宽（shell-components.css .pad-fixed-search）
const HAVE_TOKEN = false; // 288 / 344 目前无 token，见 knownGaps

const spec = {
  id,
  motionName: name,
  version,
  group_type_code: null,
  group_type_name: null,
  notApplicable: "本包是交互动效规格，不含卡片模块组，group_type_code / group_type_name 不适用。",
  sourceCommit: run("git", ["rev-parse", "HEAD"], { cwd: repo }).trim(),
  releaseDate: day,
  scope: "Pad 横屏「点顶栏搜索 → 展开搜索浮窗」这一段转场；Phone / Pad 竖屏为同节点原宽换态，无宽度动画。",
  triggers: {
    entry: "点击顶栏搜索框（ShellTitleBar / ShellPadTitleBar 的 onSearch → actions.openSearch）",
    exit: "点浮窗外部 / 顶栏空白 / 关闭按钮 / 来源频道 Tab（actions.dismissSearch）"
  },
  // 唯一计算入口：所有产物的数值都从这里取
  motion: {
    fieldExpand: { property: "width", from: FIELD_RESTING, to: FIELD_EXPANDED, unit: "dp", duration: MOTION.slow.duration, easing: MOTION.slow.easing, easingName: "standard", tokenDuration: "--dp-motion-slow", tokenEasing: "--dp-ease-standard" },
    fieldCollapse: { property: "width", from: FIELD_EXPANDED, to: FIELD_RESTING, unit: "dp", duration: MOTION.exit.duration, easing: MOTION.exit.easing, easingName: "exit", tokenDuration: "--dp-motion-exit", tokenEasing: "--dp-ease-exit", note: "CSS 实际用的是 --dp-ease-standard（注释写的是 ease-out），见 knownGaps。" },
    floatFade: { property: "opacity", from: 0, to: 1, duration: MOTION.slow.duration, easing: MOTION.slow.easing, tokenDuration: "--dp-motion-slow", tokenEasing: "--dp-ease-standard" },
    shadowFade: { property: "opacity", from: 0, to: 1, duration: MOTION.slow.duration, easing: MOTION.slow.easing, tokenDuration: "--dp-motion-slow", tokenEasing: "--dp-ease-standard" },
    floatFadeOut: { property: "opacity", from: 1, to: 0, duration: MOTION.exit.duration, easing: MOTION.exit.easing, tokenDuration: "--dp-motion-exit", tokenEasing: "--dp-ease-exit" },
    keyboardSlide: { property: "translateY", from: "100%", to: "0", duration: MOTION.base.duration, easing: MOTION.base.easing, tokenDuration: "--dp-motion-base", tokenEasing: "--dp-ease-standard" },
    pageEnter: { property: "opacity + translateY", from: "0 / 8dp", to: "1 / 0", duration: MOTION.enter.duration, easing: MOTION.enter.easing, tokenDuration: "--dp-motion-enter", tokenEasing: "--dp-ease-enter", note: "仅非浮窗态（Phone / Pad 竖屏）播放。" },
    pageExitSearch: { property: "opacity", from: 1, to: 0, duration: MOTION.exit.duration, easing: MOTION.exit.easing, tokenDuration: "--dp-motion-exit", tokenEasing: "--dp-ease-exit", note: "搜索链路关闭统一渐隐，不做侧滑。" }
  },
  geometry: {
    field: { width: FIELD_RESTING, expandedWidth: FIELD_EXPANDED, height: tokenValue("android-h-m3"), radius: tokenValue("android-r-full"), border: tokenValue("android-stroke-width") },
    float: {
      width: SEARCH_FLOAT.width,
      insetRight: SEARCH_FLOAT.inset,
      insetBottom: SEARCH_FLOAT.inset,
      topOffset: tokenValue("android-size-8"),
      radius: tokenValue("android-r-l1"),
      background: "--color-ui-basic-bg-base-3",
      shadow: "--effect-shadow-card",
      shadowSpec: "X0 / Y11 / 模糊 50 / 扩展 0 / #000000 10%"
    },
    keyboard: { source: SEARCH_KEYBOARD["pad-landscape"].src, height: SEARCH_KEYBOARD["pad-landscape"].height, placement: "绝对贴底、横跨整屏、盖住浮窗下沿" },
    frames: FRAMES.filter((f) => f.id === "pad-landscape")
  },
  parallelTimeline: {
    open: [
      { at: 0, what: "浮窗本体 opacity 0→1（400ms slow）" },
      { at: 0, what: "浮窗投影 opacity 0→1（400ms slow）" },
      { at: 0, what: "顶栏搜索框 width 288→344（400ms slow）" },
      { at: 0, what: "键盘 translateY 100%→0（250ms base）" }
    ],
    close: [
      { at: 0, what: "浮窗本体 + 投影 opacity 1→0（250ms exit）" },
      { at: 0, what: "顶栏搜索框 width 344→288（250ms exit）" },
      { at: 250, what: "动效结束后才真正退栈，避免硬切" }
    ]
  },
  backgroundHandling: [
    "来源频道的 statusBar / titleBar 置 visibility: hidden 让位给浮窗顶栏，因此看到的是同一条搜索框变宽，不是两条框叠加。",
    "来源频道 frame 整体 pointer-events: none，点击空白处收起浮窗。",
    "探索频道 iframe 常驻保活，开关浮窗不重建来源页，滚动位置保留。"
  ],
  reducedMotion: "prefers-reduced-motion: reduce 时浮窗、投影、搜索框展开 / 收回全部 animation: none，直接显隐。",
  tokens: {
    duration: { slow: "--dp-motion-slow", base: "--dp-motion-base", enter: "--dp-motion-enter", exit: "--dp-motion-exit" },
    easing: { standard: "--dp-ease-standard", enter: "--dp-ease-enter", exit: "--dp-ease-exit" },
    dimension: ["--android-h-m3", "--android-r-full", "--android-r-l1", "--android-size-8", "--android-size-40", "--android-spacing-app-group-padding-pad"],
    color: ["--color-ui-basic-bg-base-3", "--color-ui-basic-line-4", "--color-ui-basic-text-1", "--color-ui-basic-text-2"],
    effect: ["--effect-shadow-floating", "--effect-shadow-card"]
  },
  motionTokenValues: {
    fast: MOTION.fast,
    base: MOTION.base,
    enter: MOTION.enter,
    slow: MOTION.slow,
    exit: MOTION.exit,
    overlay: MOTION.overlay
  },
  androidLayout: "android/res/layout/lenovo_search_motion_host.xml",
  layoutDependencies: ["android/res/layout/lenovo_search_motion_host.xml", "android/res/drawable/lenovo_search_field_resting_bg.xml", "android/res/drawable/lenovo_search_float_bg.xml"],
  knownGaps: [
    {
      item: "288 / 344 无 design token",
      detail: "SearchField 静止宽 288、展开宽 344 在 CSS 与 XML 里都是字面量。tokens/*.css 与 base-variables.xml 里没有对应档位。本包不改 token，只在 res/values/dimens_search_motion.xml 里以「动效版式常量」形式声明并标注来源。",
      suggestion: "若要收口，建议新增 --android-width-search-field-resting / -expanded，再让 shell-components.css 与 Android layout 同时引用。"
    },
    {
      item: "收起缓动与注释不一致",
      detail: "device-preview.css:3807 注释写「收回用 ease-out」，实际 animation 用的是 var(--dp-ease-standard)，不是 --dp-ease-exit。本包按代码现状（standard）交付，并把 exit 值一起给出供选择。",
      suggestion: "定稿时二选一：改注释，或把 animation 的 easing 改成 var(--dp-ease-exit)。"
    },
    {
      item: "Phone 搜索栏不是 288",
      detail: "Phone 顶栏的 .titlebar-demo-search 是 flex: 1 满宽、不是 288 固定宽；288 只出现在组件页 SearchField 与 Pad 顶栏。Phone 没有宽度展开，只有同节点 button → input 的换态。",
      suggestion: "对外讲动效时区分「Pad 横屏宽度展开」与「Phone 原宽换态」，不要混为一套。"
    }
  ]
};

/* ---------- demo 资源 ---------- */
copyTree(path.join(root, "generated/packages/search/demo/assets/fonts"), "demo/assets/fonts");
copy(path.join(root, "generated/packages/search/demo/tokens.css"), "demo/tokens.css");
copy(path.join(root, "public/placeholders/keyboard-pad-landscape.png"), "demo/assets/keyboard-pad-landscape.png");

const bezier = (p1x, p1y, p2x, p2y) => (t) => {
  // 与浏览器 cubic-bezier 求值同口径：先解 x(t) = input，再取 y。
  const cx = 3 * p1x, bx = 3 * (p2x - p1x) - cx, ax = 1 - cx - bx;
  const cy = 3 * p1y, by = 3 * (p2y - p1y) - cy, ay = 1 - cy - by;
  const sampleX = (s) => ((ax * s + bx) * s + cx) * s;
  const sampleY = (s) => ((ay * s + by) * s + cy) * s;
  const slopeX = (s) => (3 * ax * s + 2 * bx) * s + cx;
  let s = t;
  for (let i = 0; i < 8; i += 1) {
    const dx = sampleX(s) - t;
    const slope = slopeX(s);
    if (Math.abs(dx) < 1e-6 || Math.abs(slope) < 1e-6) break;
    s -= dx / slope;
  }
  let lo = 0, hi = 1;
  if (s < 0 || s > 1) {
    s = t;
    for (let i = 0; i < 40; i += 1) {
      const x = sampleX(s);
      if (Math.abs(x - t) < 1e-6) break;
      if (x < t) lo = s; else hi = s;
      s = (lo + hi) / 2;
    }
  }
  return sampleY(s);
};

const bezierParts = (curve) => {
  const m = curve.match(/cubic-bezier\(([^)]+)\)/);
  return m[1].split(",").map((v) => v.trim());
};

/* 关键帧截图 + 实测：只用 system Chrome，无头模式，不引入新依赖。
   截的是 demo 自己的画板（?shot=1 隐藏右侧面板），数值直接读回页面读数列，
   因此验收表里的数字不是手写，而是与截图同一帧的实测。 */
const CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const SHOT_FRAMES = [0, 100, 250, 400];
const shotDir = path.join(out, "shots");
const measureFrame = (demoUrl, ms) => {
  const dom = run(CHROME, [
    "--headless=new", "--disable-gpu", "--virtual-time-budget=1500",
    "--dump-dom", `${demoUrl}?frame=${ms}&shot=1`
  ], { stdio: ["ignore", "pipe", "ignore"] });
  const read = (id) => {
    const m = dom.match(new RegExp('id="' + id + '">([^<]*)<'));
    return m ? m[1].trim() : "";
  };
  return { width: read("r-w"), opacity: read("r-f"), keyboard: read("r-k") };
};
const captureFrames = (demoUrl) => {
  if (!fs.existsSync(CHROME)) return [];
  fs.mkdirSync(shotDir, { recursive: true });
  return SHOT_FRAMES.map((ms) => {
    const target = path.join(shotDir, `frame-${ms}.png`);
    run(CHROME, [
      "--headless=new", "--disable-gpu", "--hide-scrollbars",
      "--force-device-scale-factor=2", "--virtual-time-budget=2500",
      "--window-size=806,506",
      `--screenshot=${target}`,
      `${demoUrl}?frame=${ms}&shot=1`
    ], { stdio: "ignore" });
    return { frame: ms, file: `shots/frame-${ms}.png`, bytes: fs.statSync(target).size, measured: measureFrame(demoUrl, ms) };
  });
};
const demoUrlAbs = "file://" + path.join(out, "demo/index.html");
/* 截图与实测在 demo 落盘之后统一执行（见下方 captureFrames 调用），
   这里先占位，保证文档模板能引用同一份结果。 */
let frames = [];
const frameRow = ({ frame, measured, file }) =>
  `| ${frame} ms | ${measured.width} | ${measured.opacity} | ${measured.keyboard} | \`${file}\` |`;

const demoHtml = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${name} · Spec Demo</title>
<link rel="stylesheet" href="./assets/fonts/fonts.css" />
<link rel="stylesheet" href="./tokens.css" />
<style>
  /* 全部尺寸取 tokens.css 变量；288 / 344 / 400 / 30 是版式常量，与 spec.json 同源。 */
  :root {
    --mo-resting: 288px;
    --mo-expanded: 344px;
    --mo-float-w: ${SEARCH_FLOAT.width}px;
    --mo-float-inset: ${SEARCH_FLOAT.inset}px;
    --mo-kb-h: ${SEARCH_KEYBOARD["pad-landscape"].height}px;
    --mo-slow: ${MOTION.slow.duration}ms;
    --mo-exit: ${MOTION.exit.duration}ms;
    --mo-base: ${MOTION.base.duration}ms;
  }
  * { box-sizing: border-box; }
  body {
    margin: 0;
    background: var(--color-ui-basic-bg-base-1);
    color: var(--color-ui-basic-text-1);
    font: 400 14px/22px var(--android-font-hyqihei), "PingFang SC", system-ui, sans-serif;
  }
  .mo-wrap { display: grid; grid-template-columns: auto minmax(340px, 520px); gap: 24px; padding: 24px; align-items: start; }
  @media (max-width: 1200px) { .mo-wrap { grid-template-columns: minmax(0, 1fr); } }
  .mo-stage-box { grid-column: 1; }
  .mo-viewport {
    position: relative;
    width: 1280px;
    height: 800px;
    overflow: hidden;
    /* 画板边框只是展示用的舞台外框，不是设计值。 */
    outline: 1px dashed var(--color-ui-basic-line-4);
    outline-offset: 0;
    border-radius: var(--android-r-l1);
    background: var(--color-ui-basic-bg-base-1);
    transform-origin: top left;
    --mo-scale: 0.62;
    transform: scale(var(--mo-scale));
  }
  .mo-stage-box { grid-column: 1; width: calc(1280px * var(--mo-scale, 0.62)); height: calc(800px * var(--mo-scale, 0.62)); position: relative; }
  .mo-stage-box::after {
    content: "1280 × 800 dp · Pad 横屏";
    position: absolute; left: 0; bottom: -18px;
    font-size: 12px; color: var(--color-ui-basic-text-3); white-space: nowrap;
  }

  /* 来源频道顶栏：搜索开合时让位给浮窗顶栏（visibility: hidden），这里用透明占位表示。 */
  .mo-tabs {
    position: absolute; top: 30px; left: 0; right: 0; height: 56px;
    display: flex; align-items: center; gap: var(--android-g-list-item-1, 8px);
    padding-inline: var(--android-spacing-app-group-padding-pad);
  }
  .mo-tab { height: 32px; display: flex; align-items: center; padding-inline: 12px; border-radius: var(--android-r-full); color: var(--color-ui-basic-text-2); font-size: var(--android-font-size-list-primary-pad, 18px); white-space: nowrap; }
  .mo-tab.is-active { color: var(--color-ui-basic-text-1); font-weight: 600; }
  .mo-field-slot { margin-left: auto; display: flex; align-items: center; gap: var(--android-g-list-item-5, 16px); }

  /* SearchField：静止 288 → 展开 344，宽度由 JS 逐帧写入。 */
  .mo-field {
    display: flex; align-items: center; overflow: hidden;
    width: var(--mo-resting);
    height: var(--android-h-m3);
    border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4);
    border-radius: var(--android-r-full);
    background: var(--color-ui-basic-bg-base-3);
    box-shadow: var(--effect-shadow-floating);
    padding: 0; flex: 0 0 auto;
  }
  .mo-field.is-resting {
    background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2));
  }
  .mo-field-icon { display: grid; place-items: center; width: var(--android-size-40); height: var(--android-size-40); flex: 0 0 var(--android-size-40); }
  .mo-field-icon i { display: block; width: 22px; height: 22px; background: currentColor; -webkit-mask: var(--mo-icon) center / contain no-repeat; mask: var(--mo-icon) center / contain no-repeat; }
  .mo-field-text { min-width: 0; flex: 1; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; font-size: var(--android-size-16); line-height: var(--android-lineheight-22); }
  .mo-field.is-resting .mo-field-text { color: var(--color-ui-basic-text-2); }
  .mo-field.is-active .mo-field-text { color: var(--color-ui-basic-text-1); }
  .mo-caret { display: inline-block; width: 2px; height: 20px; vertical-align: middle; margin-right: 2px; border-radius: var(--android-r-full); background: linear-gradient(to bottom, var(--color-functional-blue-6), var(--color-functional-green-6)); }

  .mo-float {
    position: absolute;
    top: calc(30px + 56px + var(--android-size-8));
    right: var(--mo-float-inset);
    bottom: var(--mo-float-inset);
    width: var(--mo-float-w);
    border-radius: var(--android-r-l1);
    background: var(--color-ui-basic-bg-base-3);
    box-shadow: var(--effect-shadow-card);
    opacity: 0;
  }
  .mo-float-inner { padding: 24px; color: var(--color-ui-basic-text-2); font-size: var(--android-size-16); }
  .mo-float-inner strong { display: block; color: var(--color-ui-basic-text-1); font-size: 18px; font-weight: 600; margin-bottom: 8px; }
  .mo-kb {
    position: absolute; left: 0; right: 0; bottom: 0; width: 100%;
    height: var(--mo-kb-h); object-fit: fill;
    transform: translateY(100%);
  }
  .mo-kb-shadow {
    position: absolute; top: calc(30px + 56px + var(--android-size-8));
    right: var(--mo-float-inset); bottom: var(--mo-float-inset);
    width: var(--mo-float-w); border-radius: var(--android-r-l1);
    box-shadow: var(--effect-shadow-card); opacity: 0; pointer-events: none;
  }

  .mo-panel { grid-column: 2; min-width: 0; }
  /* 只截画板本身：截图脚本加 ?shot=1 隐藏右侧面板与舞台标注。 */
  body.is-shot { background: transparent; }
  body.is-shot .mo-wrap { display: block; padding: 0; }
  body.is-shot .mo-panel, body.is-shot .mo-stage-box::after { display: none; }
  .mo-panel h1 { font-size: 18px; line-height: 26px; margin: 0 0 4px; }
  .mo-panel .mo-sub { color: var(--color-ui-basic-text-2); margin: 0 0 16px; }
  .mo-row { display: flex; align-items: center; gap: 8px; margin-bottom: 12px; flex-wrap: wrap; }
  .mo-btn {
    height: 36px; padding-inline: 16px; border-radius: var(--android-r-full);
    border: 1px solid var(--color-ui-basic-line-4); background: var(--color-ui-basic-bg-base-3);
    color: var(--color-ui-basic-text-1); font: inherit; cursor: pointer;
  }
  .mo-btn.primary { background: var(--color-functional-green-6); border-color: transparent; color: var(--color-on-accent-default); font-weight: 600; }
  .mo-scrub { width: 100%; }
  .mo-readout { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 6px 12px; margin: 12px 0 16px; font-variant-numeric: tabular-nums; }
  .mo-readout div { display: flex; justify-content: space-between; gap: 8px; border-bottom: 1px solid var(--color-ui-basic-line-4); padding-bottom: 4px; }
  .mo-readout span:last-child { color: var(--color-ui-basic-text-1); font-weight: 600; }
  table.mo-spec { width: 100%; border-collapse: collapse; font-size: 13px; }
  table.mo-spec th, table.mo-spec td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--color-ui-basic-line-4); vertical-align: top; }
  table.mo-spec th { color: var(--color-ui-basic-text-2); font-weight: 400; }
  code { font-family: var(--android-font-mono, ui-monospace, monospace); font-size: 12px; }
</style>
</head>
<body>
<div class="mo-wrap">
  <div class="mo-stage-box">
    <div class="mo-viewport" id="viewport">
      <div class="mo-tabs">
        <span class="mo-tab is-active">推荐</span>
        <span class="mo-tab">游戏</span>
        <span class="mo-tab">学习</span>
        <span class="mo-tab">秒玩</span>
        <span class="mo-field-slot">
          <span class="mo-field is-resting" id="field">
            <span class="mo-field-icon"><i id="fieldIcon"></i></span>
            <span class="mo-field-text" id="fieldText">搜索应用、游戏</span>
          </span>
        </span>
      </div>
      <div class="mo-float" id="float">
        <div class="mo-float-inner">
          <strong>热搜精选</strong>
          应用榜 · 游戏榜（浮窗内容，本包不交付页面版式）
        </div>
      </div>
      <div class="mo-kb-shadow" id="kbShadow"></div>
      <img class="mo-kb" id="kb" src="./assets/keyboard-pad-landscape.png" alt="键盘" />
    </div>
  </div>

  <div class="mo-panel">
    <h1>${name} · 动效 Spec</h1>
    <p class="mo-sub">Pad 横屏 1280×800。点击顶栏搜索框：搜索框 288→344、浮窗与投影渐显、键盘上滑。</p>

    <div class="mo-row">
      <button class="mo-btn primary" id="play">播放展开</button>
      <button class="mo-btn" id="reset">复位</button>
      <label class="mo-row" style="margin:0;gap:6px">
        <input type="checkbox" id="reduced" /> 减少动效
      </label>
    </div>

    <label class="mo-row" style="display:block">
      <span>时间轴 0 – ${MOTION.slow.duration}ms</span>
      <input class="mo-scrub" type="range" id="scrub" min="0" max="${MOTION.slow.duration}" value="0" step="1" />
    </label>

    <div class="mo-readout">
      <div><span>t</span><span id="r-t">0 ms</span></div>
      <div><span>搜索框宽</span><span id="r-w">288.0 dp</span></div>
      <div><span>浮窗 opacity</span><span id="r-f">0.000</span></div>
      <div><span>键盘 translateY</span><span id="r-k">100.0 %</span></div>
    </div>

    <table class="mo-spec">
      <tr><th>搜索框展开</th><td><code>width ${FIELD_RESTING} → ${FIELD_EXPANDED}</code><br>${MOTION.slow.duration}ms · ${MOTION.slow.easing}</td></tr>
      <tr><th>浮窗 / 投影</th><td><code>opacity 0 → 1</code><br>${MOTION.slow.duration}ms · ${MOTION.slow.easing}</td></tr>
      <tr><th>键盘</th><td><code>translateY 100% → 0</code><br>${MOTION.base.duration}ms · ${MOTION.base.easing}</td></tr>
      <tr><th>收起</th><td><code>width ${FIELD_EXPANDED} → ${FIELD_RESTING}</code> + 浮窗淡出 ${MOTION.exit.duration}ms，动效结束后才退栈</td></tr>
      <tr><th>减少动效</th><td>全部 <code>animation: none</code>，直接显隐</td></tr>
    </table>
  </div>
</div>

<script>
  /* 逐帧由 JS 写入数值，不用 CSS animation：
     这样拖动时间轴与真实播放走的是同一份曲线，截图与验收都能复现。 */
  const SLOW = ${MOTION.slow.duration};
  const BASE = ${MOTION.base.duration};
  const RESTING = ${FIELD_RESTING};
  const EXPANDED = ${FIELD_EXPANDED};
  const makeBezier = ${bezier.toString()};
  const [sx1, sy1, sx2, sy2] = [${bezierParts(MOTION.slow.easing).join(", ")}];
  const [bx1, by1, bx2, by2] = [${bezierParts(MOTION.base.easing).join(", ")}];
  const standard = makeBezier(sx1, sy1, sx2, sy2);
  const base = makeBezier(bx1, by1, bx2, by2);

  const field = document.getElementById("field");
  const fieldText = document.getElementById("fieldText");
  const float = document.getElementById("float");
  const kbShadow = document.getElementById("kbShadow");
  const kb = document.getElementById("kb");
  const scrub = document.getElementById("scrub");
  const reduced = document.getElementById("reduced");

  document.getElementById("fieldIcon").style.setProperty("--mo-icon", 'url("' + new URL("./assets/ic_search_outline.svg", location.href) + '")');

  function render(t) {
    const p = Math.min(1, Math.max(0, t / SLOW));
    const e = standard(p);
    const pb = Math.min(1, Math.max(0, t / BASE));
    const w = RESTING + (EXPANDED - RESTING) * e;
    field.style.width = w + "px";
    field.classList.toggle("is-resting", t <= 0);
    field.classList.toggle("is-active", t > 0);
    fieldText.innerHTML = t > 0 ? '<span class="mo-caret"></span>搜索应用、游戏' : "搜索应用、游戏";
    float.style.opacity = e.toFixed(4);
    kbShadow.style.opacity = e.toFixed(4);
    kb.style.transform = "translateY(" + ((1 - base(pb)) * 100).toFixed(2) + "%)";
    document.getElementById("r-t").textContent = Math.round(t) + " ms";
    document.getElementById("r-w").textContent = w.toFixed(1) + " dp";
    document.getElementById("r-f").textContent = e.toFixed(3);
    document.getElementById("r-k").textContent = ((1 - base(pb)) * 100).toFixed(1) + " %";
  }

  let raf = null;
  function play() {
    if (reduced.checked) { render(SLOW); scrub.value = SLOW; return; }
    cancelAnimationFrame(raf);
    const start = performance.now();
    const step = (now) => {
      const t = Math.min(SLOW, now - start);
      scrub.value = t;
      render(t);
      if (t < SLOW) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  function reset() { cancelAnimationFrame(raf); scrub.value = 0; render(0); }

  document.getElementById("play").addEventListener("click", play);
  document.getElementById("reset").addEventListener("click", reset);
  scrub.addEventListener("input", (event) => { cancelAnimationFrame(raf); render(Number(event.target.value)); });
  reduced.addEventListener("change", () => { if (reduced.checked) render(SLOW); else reset(); });

  fetch("./assets/ic_search_outline.svg").catch(() => {});
  reset();
  /* 供截图脚本冻结到指定帧：?frame=<ms> */
  const params = new URLSearchParams(location.search);
  const frameParam = params.get("frame");
  if (frameParam !== null) { render(Number(frameParam)); scrub.value = Number(frameParam); }
  /* ?shot=1 只留画板，供截图脚本导出关键帧。 */
  if (params.get("shot") === "1") document.body.classList.add("is-shot");
  window.__moRender = render;
</script>
</body>
</html>
`;

put("demo/index.html", demoHtml);

/* demo 自包含所需图标（与站点同一份 Figma 导出）。 */
copy(path.join(root, "icons/figma/ic_search_outline.svg"), "demo/assets/ic_search_outline.svg");
copy(path.join(root, "icons/figma/ic_close-circle_filled.svg"), "demo/assets/ic_close-circle_filled.svg");

/* demo 与图标都就位后再截图：验收表里的数值就是这几张图的实测值。 */
frames = captureFrames(demoUrlAbs);

/* ---------- Android ---------- */
const xmlHead = '<?xml version="1.0" encoding="utf-8"?>\n';
const putXml = (file, body) => put(file, xmlHead + body + "\n");

putXml("android/res/values/dimens_search_motion.xml", `<!--
  ${name} · 动效版式常量
  288 / 344 目前不是 design token（见 spec.json.knownGaps），这里只作为本动效的版式声明，
  不改动 tokens/base-variables.xml。剩余尺寸全部引用基础变量。
-->
<resources>
    <dimen name="mo_search_field_width_resting">${FIELD_RESTING}dp</dimen>
    <dimen name="mo_search_field_width_expanded">${FIELD_EXPANDED}dp</dimen>
    <dimen name="mo_search_float_width">${SEARCH_FLOAT.width}dp</dimen>
    <dimen name="mo_search_float_inset">${SEARCH_FLOAT.inset}dp</dimen>
    <dimen name="mo_search_float_top_offset">@dimen/size_8</dimen>
    <dimen name="mo_search_keyboard_height">${SEARCH_KEYBOARD["pad-landscape"].height}dp</dimen>
    <dimen name="mo_search_page_enter_offset">@dimen/g_list_item_3</dimen>
</resources>`);

putXml("android/res/values/integers_search_motion.xml", `<!-- ${name} · 时长。数值等于 layout-rules.js 的 MOTION 档位。 -->
<resources>
    <integer name="mo_search_field_expand_duration">${MOTION.slow.duration}</integer>
    <integer name="mo_search_field_collapse_duration">${MOTION.exit.duration}</integer>
    <integer name="mo_search_float_fade_duration">${MOTION.slow.duration}</integer>
    <integer name="mo_search_float_fade_out_duration">${MOTION.exit.duration}</integer>
    <integer name="mo_search_keyboard_slide_duration">${MOTION.base.duration}</integer>
    <integer name="mo_search_page_enter_duration">${MOTION.enter.duration}</integer>
</resources>`);

const [sx1, sy1, sx2, sy2] = bezierParts(MOTION.slow.easing);
const [ex1, ey1, ex2, ey2] = bezierParts(MOTION.exit.easing);
const [nx1, ny1, nx2, ny2] = bezierParts(MOTION.enter.easing);

putXml("android/res/interpolator/mo_ease_standard.xml", `<!-- 标准缓动 cubic-bezier(${MOTION.slow.easing.replace("cubic-bezier(", "").replace(")", "")}) 对应 dp-ease-standard -->
<pathInterpolator xmlns:android="http://schemas.android.com/apk/res/android"
    android:controlX1="${sx1}" android:controlY1="${sy1}"
    android:controlX2="${sx2}" android:controlY2="${sy2}" />`);

putXml("android/res/interpolator/mo_ease_exit.xml", `<!-- 退出缓动 cubic-bezier(${MOTION.exit.easing.replace("cubic-bezier(", "").replace(")", "")}) 对应 dp-ease-exit -->
<pathInterpolator xmlns:android="http://schemas.android.com/apk/res/android"
    android:controlX1="${ex1}" android:controlY1="${ey1}"
    android:controlX2="${ex2}" android:controlY2="${ey2}" />`);

putXml("android/res/interpolator/mo_ease_enter.xml", `<!-- 进入缓动 cubic-bezier(${MOTION.enter.easing.replace("cubic-bezier(", "").replace(")", "")}) 对应 dp-ease-enter -->
<pathInterpolator xmlns:android="http://schemas.android.com/apk/res/android"
    android:controlX1="${nx1}" android:controlY1="${ny1}"
    android:controlX2="${nx2}" android:controlY2="${ny2}" />`);

putXml("android/res/animator/mo_search_field_expand.xml", `<!-- 搜索框展开：宽度 288 → 344。宽度需在 Java 侧写回 LayoutParams。 -->
<animator xmlns:android="http://schemas.android.com/apk/res/android"
    android:valueFrom="${FIELD_RESTING}" android:valueTo="${FIELD_EXPANDED}"
    android:valueType="floatType"
    android:duration="@integer/mo_search_field_expand_duration"
    android:interpolator="@interpolator/mo_ease_standard" />`);

putXml("android/res/animator/mo_search_field_collapse.xml", `<!-- 搜索框收起：宽度 344 → 288。 -->
<animator xmlns:android="http://schemas.android.com/apk/res/android"
    android:valueFrom="${FIELD_EXPANDED}" android:valueTo="${FIELD_RESTING}"
    android:valueType="floatType"
    android:duration="@integer/mo_search_field_collapse_duration"
    android:interpolator="@interpolator/mo_ease_standard" />`);

putXml("android/res/animator/mo_search_float_fade_in.xml", `<!-- 浮窗本体与投影共用：opacity 0 → 1。 -->
<objectAnimator xmlns:android="http://schemas.android.com/apk/res/android"
    android:propertyName="alpha"
    android:valueFrom="0" android:valueTo="1"
    android:duration="@integer/mo_search_float_fade_duration"
    android:interpolator="@interpolator/mo_ease_standard" />`);

putXml("android/res/animator/mo_search_float_fade_out.xml", `<!-- 浮窗本体与投影共用：opacity 1 → 0，动效结束后才退栈。 -->
<objectAnimator xmlns:android="http://schemas.android.com/apk/res/android"
    android:propertyName="alpha"
    android:valueFrom="1" android:valueTo="0"
    android:duration="@integer/mo_search_float_fade_out_duration"
    android:interpolator="@interpolator/mo_ease_exit" />`);

putXml("android/res/animator/mo_search_keyboard_slide_in.xml", `<!-- 键盘从底部滑入：translateY 100% → 0。 -->
<objectAnimator xmlns:android="http://schemas.android.com/apk/res/android"
    android:propertyName="translationY"
    android:valueFrom="100%" android:valueTo="0"
    android:duration="@integer/mo_search_keyboard_slide_duration"
    android:interpolator="@interpolator/mo_ease_standard" />`);

putXml("android/res/drawable/mo_search_float_bg.xml", `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <solid android:color="@color/ui_basic_bg_base_3" />
    <corners android:radius="@dimen/r_l1" />
</shape>`);

copy(path.join(root, "generated/packages/search/android/drawable/lenovo_search_field_resting_bg.xml"), "android/res/drawable/lenovo_search_field_resting_bg.xml");
copy(path.join(root, "generated/packages/search/android/drawable/lenovo_search_field_active_bg.xml"), "android/res/drawable/lenovo_search_field_active_bg.xml");
copy(path.join(root, "generated/packages/search/android/drawable/ic_search_outline.xml"), "android/res/drawable/ic_search_outline.xml");
copy(path.join(root, "generated/packages/search/android/drawable/ic_close_circle_filled.xml"), "android/res/drawable/ic_close_circle_filled.xml");

putXml("android/res/layout/lenovo_search_motion_host.xml", `<!--
  LENOVO V2 DELIVERY · 动效样例布局
  模块 ID: ${id} · 中文名: ${name}
  触发关键词: 搜索框展开 展开动效 288 344 浮窗 渐显 键盘滑入 Pad 横屏
  入口布局: 本文件（Pad 横屏宿主）
  内容布局: 同文件，搜索框 + 浮窗 + 键盘三层
  XML 还原说明: docs/XML_RESTORATION.md
  说明: 只编排框架与动效挂点，业务内容由宿主填充；不含状态栏 / 手势条。
-->
<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1">

    <!-- 顶栏：Tab 行 + 搜索框。搜索框宽度由 SearchFieldMotion 逐帧写入。 -->
    <LinearLayout
        android:id="@+id/mo_title_bar"
        android:layout_width="match_parent"
        android:layout_height="@dimen/h_l3"
        android:layout_gravity="top"
        android:gravity="center_vertical"
        android:orientation="horizontal"
        android:paddingStart="@dimen/spacing_app_group_padding_pad"
        android:paddingEnd="@dimen/spacing_app_group_padding_pad">

        <LinearLayout
            android:id="@+id/mo_tabs"
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="horizontal" />

        <LinearLayout
            android:id="@+id/mo_search_field"
            android:layout_width="@dimen/mo_search_field_width_resting"
            android:layout_height="@dimen/h_m3"
            android:background="@drawable/lenovo_search_field_resting_bg"
            android:gravity="center_vertical"
            android:orientation="horizontal">

            <ImageView
                android:layout_width="@dimen/size_40"
                android:layout_height="@dimen/size_40"
                android:contentDescription="@null"
                android:padding="9dp"
                android:src="@drawable/ic_search_outline" />

            <TextView
                android:id="@+id/mo_search_placeholder"
                android:layout_width="0dp"
                android:layout_height="wrap_content"
                android:layout_weight="1"
                android:fontFamily="@string/font_hyqihei"
                android:singleLine="true"
                android:text="@string/mo_search_placeholder"
                android:textColor="@color/ui_basic_text_2"
                android:textSize="@dimen/size_16" />
        </LinearLayout>
    </LinearLayout>

    <!-- 浮窗：top = 顶栏下沿 + size_8，右 / 下各 30，宽 400，高度由上下锚定推出。 -->
    <FrameLayout
        android:id="@+id/mo_search_float"
        android:layout_width="@dimen/mo_search_float_width"
        android:layout_height="match_parent"
        android:layout_gravity="end"
        android:layout_marginTop="@dimen/mo_search_float_top_offset"
        android:layout_marginEnd="@dimen/mo_search_float_inset"
        android:layout_marginBottom="@dimen/mo_search_float_inset"
        android:alpha="0"
        android:background="@drawable/mo_search_float_bg"
        android:elevation="@dimen/size_8"
        android:visibility="invisible" />
</FrameLayout>`);

/* 字符串资源（布局引用）。 */
putXml("android/res/values/strings_search_motion.xml", `<resources>
    <string name="mo_search_placeholder">搜索应用、游戏</string>
</resources>`);

const java = `package com.lenovo.searchmotion;

import android.animation.Animator;
import android.animation.AnimatorListenerAdapter;
import android.animation.ObjectAnimator;
import android.animation.ValueAnimator;
import android.content.Context;
import android.view.View;
import android.view.ViewGroup;
import android.view.animation.AnimationUtils;
import android.animation.TimeInterpolator;

/**
 * ${name}（${id} v${version}）
 *
 * 只做三件事，其余交给宿主：
 *   expand / collapse —— 顶栏搜索框宽度 ${FIELD_RESTING}dp ↔ ${FIELD_EXPANDED}dp
 *   fadeFloat        —— 浮窗与投影 opacity 0↔1
 * 时长与缓动一律读 res/animator 与 res/integers_search_motion.xml，不在代码里写死。
 */
public final class SearchFieldMotion {

    private SearchFieldMotion() {}

    public interface OnSettled { void onSettled(); }

    /** 宽度按 dp 常量逐帧写回 LayoutParams：View.setWidth 不会重新测量，必须改 params。 */
    private static ValueAnimator widthAnimator(final View field, int fromDp, int toDp, Context context, boolean expanding) {
        final float density = context.getResources().getDisplayMetrics().density;
        ValueAnimator animator = (ValueAnimator) android.animation.AnimatorInflater.loadAnimator(
                context, expanding ? R.animator.mo_search_field_expand : R.animator.mo_search_field_collapse);
        final float fromPx = fromDp * density;
        final float toPx = toDp * density;
        animator.addUpdateListener(new ValueAnimator.AnimatorUpdateListener() {
            @Override public void onAnimationUpdate(ValueAnimator animation) {
                float fraction = animation.getAnimatedFraction();
                // 采用资源里已声明的插值器结果，再映射到宽度区间。
                TimeInterpolator interpolator = animation.getInterpolator();
                float eased = interpolator == null ? fraction : interpolator.getInterpolation(fraction);
                int width = Math.round(fromPx + (toPx - fromPx) * eased);
                ViewGroup.LayoutParams params = field.getLayoutParams();
                if (params == null) return;
                params.width = width;
                field.setLayoutParams(params);
            }
        });
        return animator;
    }

    public static void expand(final View field, final OnSettled settled) {
        Context context = field.getContext();
        ValueAnimator animator = widthAnimator(field, ${FIELD_RESTING}, ${FIELD_EXPANDED}, context, true);
        // animator 自身的 from/to 已是 dp 区间，这里以 LayoutParams 为准，忽略直接写入的值。
        animator.addListener(new AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(Animator animation) {
                if (settled != null) settled.onSettled();
            }
        });
        animator.start();
    }

    public static void collapse(final View field, final OnSettled settled) {
        Context context = field.getContext();
        ValueAnimator animator = widthAnimator(field, ${FIELD_EXPANDED}, ${FIELD_RESTING}, context, false);
        animator.addListener(new AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(Animator animation) {
                if (settled != null) settled.onSettled();
            }
        });
        animator.start();
    }

    /** 浮窗与投影同步渐显；投影层由宿主自行叠加同一条动画即可。 */
    public static void fadeFloat(View floatPanel, boolean show, OnSettled settled) {
        Context context = floatPanel.getContext();
        ObjectAnimator animator = (ObjectAnimator) android.animation.AnimatorInflater.loadAnimator(
                context, show ? R.animator.mo_search_float_fade_in : R.animator.mo_search_float_fade_out);
        animator.setTarget(floatPanel);
        final OnSettled done = settled;
        animator.addListener(new AnimatorListenerAdapter() {
            @Override public void onAnimationEnd(Animator animation) {
                if (done != null) done.onSettled();
            }
        });
        if (show) floatPanel.setVisibility(View.VISIBLE);
        animator.start();
    }

    /** 键盘从底部滑入（100% → 0）。宿主传入键盘视图。 */
    public static void slideKeyboardIn(View keyboard) {
        ObjectAnimator animator = (ObjectAnimator) android.animation.AnimatorInflater.loadAnimator(
                keyboard.getContext(), R.animator.mo_search_keyboard_slide_in);
        animator.setTarget(keyboard);
        animator.start();
    }

    /** reduced motion：直接跳到终态，不播放任何动画。 */
    public static void expandInstant(View field) {
        applyWidth(field, ${FIELD_EXPANDED});
    }

    public static void collapseInstant(View field) {
        applyWidth(field, ${FIELD_RESTING});
    }

    private static void applyWidth(View field, int dp) {
        float density = field.getResources().getDisplayMetrics().density;
        ViewGroup.LayoutParams params = field.getLayoutParams();
        if (params == null) return;
        params.width = Math.round(dp * density);
        field.setLayoutParams(params);
    }
}
`;
put("android/java/com/lenovo/searchmotion/SearchFieldMotion.java", java);

/* ---------- tokens ---------- */
copy(path.join(root, "generated/packages/search/tokens/code.xml"), "tokens/code.xml");
copy(path.join(root, "generated/packages/search/tokens/component-resources.xml"), "tokens/component-resources.xml");
/* 基础变量必须是可编译的资源本体：绑定层引用 @dimen/size_8 这类基础档位，
   只给文档不给 values 会让使用者链接失败。base-variables.xml 直接放进 res/values。 */
copy(path.join(root, "generated/android/base-variables.xml"), "android/res/values/base_variables.xml");
/* 深浅色基础颜色：浅色进 values，深色进 values-night，资源名一致。 */
copy(path.join(root, "generated/android/base-colors/values/colors.xml"), "android/res/values/base_colors.xml");
copy(path.join(root, "generated/android/base-colors/values-night/colors.xml"), "android/res/values-night/base_colors.xml");
copy(path.join(root, "generated/styles/effect_styles.xml"), "tokens/effect_styles.xml");
copyTree(path.join(root, "generated/android/base-colors"), "tokens/android-base-colors");

/* ---------- docs ---------- */
const t = (v) => "`" + v + "`";
put("README.md", `# ${name}（${id}）

${version} · ${day} · 源码基线 \`${spec.sourceCommit}\`

搜索框展开动效的**单一规格包**：一份数值、一份 Demo、一份 Android 资源，四份说明同源。

## 这一步是什么

Pad 横屏点顶栏搜索框 → 打开搜索浮窗。三件事同时发生：

| 对象 | 变化 | 时长 · 缓动 |
| --- | --- | --- |
| 顶栏搜索框 | width ${FIELD_RESTING} → ${FIELD_EXPANDED} | ${MOTION.slow.duration}ms · ${MOTION.slow.easing} |
| 搜索浮窗 + 投影 | opacity 0 → 1 | ${MOTION.slow.duration}ms · ${MOTION.slow.easing} |
| 键盘 | translateY 100% → 0 | ${MOTION.base.duration}ms · ${MOTION.base.easing} |

收起：浮窗 / 投影淡出 + 搜索框 ${FIELD_EXPANDED} → ${FIELD_RESTING}，都是 ${MOTION.exit.duration}ms，动画播完才真正退栈。

## 目录

| 路径 | 说明 |
| --- | --- |
| \`demo/index.html\` | 自包含动效样件，\`file://\` 直接打开；可播放 / 拖时间轴 / 切减少动效 |
| \`android/res/layout\` | 动效宿主布局（搜索框 + 浮窗 + 键盘三层） |
| \`android/res/animator\` | 5 条动画：展开 / 收起 / 淡入 / 淡出 / 键盘上滑 |
| \`android/res/interpolator\` | 3 条 PathInterpolator，与 CSS 的 cubic-bezier 一一对应 |
| \`android/java\` | \`SearchFieldMotion\` 绑定类 |
| \`tokens/\` | 基础变量、效果样式、深浅色，原样来自 tokens 构建产物 |
| \`docs/MOTION_SPEC.md\` | 完整规格与时间轴 |
| \`docs/IMPLEMENTATION.md\` | 逐项实现说明 |
| \`docs/REFERENCES.md\` | Figma 节点与代码出处 |
| \`docs/VISUAL_ACCEPTANCE.md\` | 关键帧截图与验收点 |
| \`docs/XML_RESTORATION.md\` | XML 还原指引 |
| \`spec.json\` | 机器可读规格（含已知缺口） |

## 注意

- 本包是**动效规格**，不含搜索页的版式、内容与数据规则；那些在 \`05-docs/search-page-rule.md\`。
- ${FIELD_RESTING} / ${FIELD_EXPANDED} 目前**不是** design token，属于既有实现里的字面量。本包没有新造 token，只在 \`res/values/dimens_search_motion.xml\` 声明，并在 \`spec.json.knownGaps\` 记录。详见 \`docs/IMPLEMENTATION.md\` §4。
- Phone 与 Pad 竖屏**没有**这段宽度动画：同一条壳层里把 button 换成 input，宽度由 flex 撑满。不要把两套混讲。
`);

put("ADAPTATION_RULES.md", `# 适配规则

## 适用

| 条件 | 行为 |
| --- | --- |
| \`frameId === "pad-landscape"\` 且当前屏是搜索页 | 进入浮窗分支，播放本包动效 |
| Pad 竖屏搜索页 | 顶栏搜索框固定 ${FIELD_EXPANDED}，**不加**展开动画 |
| Phone | 顶栏搜索栏 \`flex: 1\` 满宽，**没有**宽度展开；只有 button → input 的换态 |
| 搜索结果页 | 整屏平铺，不套浮窗，不播本包动效 |
| \`prefers-reduced-motion\` / 系统「移除动画」 | 全部动画跳过，直接到终态 |

## 尺寸锚点（Pad 横屏 1280×800）

| 项 | 值 | 来源 |
| --- | --- | --- |
| 浮窗宽 | ${SEARCH_FLOAT.width}dp | \`SEARCH_FLOAT.width\` |
| 浮窗右边距 / 底边距 | ${SEARCH_FLOAT.inset}dp | \`SEARCH_FLOAT.inset\` |
| 浮窗上沿 | 顶栏下沿 + 8dp | \`size_8\` |
| 浮窗圆角 | 20dp | \`r_l1\` |
| 浮窗投影 | X0 / Y11 / 模糊 50 / 扩展 0 / #000 10% | \`effect_shadow_card\` |
| 键盘高 | ${SEARCH_KEYBOARD["pad-landscape"].height}dp | \`SEARCH_KEYBOARD["pad-landscape"].height\` |
| 搜索框高 / 圆角 | ${tokenValue("android-h-m3")} / ${tokenValue("android-r-full")} | \`h_m3\` / \`r_full\` |

浮窗高度**不写死**：上沿 = 壳层 + 8、下沿 = 屏幕边距 30，高度由两端锚定推出。1280×800 上为 676dp；屏幕更矮时自动收矮。

## 来源频道的处理

1. 来源频道的 \`statusBar\` / \`titleBar\` 设为 \`visibility: hidden\`，让位给浮窗顶栏 —— 看到的是同一条搜索框变宽，不是两条框叠加。
2. 来源频道整层 \`pointer-events: none\`，点空白处收起浮窗。
3. 探索频道 iframe 常驻保活，开关浮窗不重建来源页，滚动位置保留。
`);

put("docs/MOTION_SPEC.md", `# ${name} · 规格

\`${id}\` · ${version} · ${day}

## 1. 动效清单

| # | 对象 | 属性 | 起 → 止 | 时长 | 缓动 | token |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 顶栏搜索框 | width | ${FIELD_RESTING} → ${FIELD_EXPANDED} dp | ${MOTION.slow.duration}ms | \`${MOTION.slow.easing}\` | \`--dp-motion-slow\` · \`--dp-ease-standard\` |
| 2 | 浮窗本体 | opacity | 0 → 1 | ${MOTION.slow.duration}ms | \`${MOTION.slow.easing}\` | 同上 |
| 3 | 浮窗投影 | opacity | 0 → 1 | ${MOTION.slow.duration}ms | \`${MOTION.slow.easing}\` | 同上 |
| 4 | 键盘 | translateY | 100% → 0 | ${MOTION.base.duration}ms | \`${MOTION.base.easing}\` | \`--dp-motion-base\` · \`--dp-ease-standard\` |
| 5 | 搜索框（收起） | width | ${FIELD_EXPANDED} → ${FIELD_RESTING} dp | ${MOTION.exit.duration}ms | \`${MOTION.slow.easing}\` * | \`--dp-motion-exit\` · \`--dp-ease-standard\` |
| 6 | 浮窗 + 投影（收起） | opacity | 1 → 0 | ${MOTION.exit.duration}ms | \`${MOTION.exit.easing}\` | \`--dp-motion-exit\` · \`--dp-ease-exit\` |
| 7 | 页面进入（非浮窗态） | opacity + translateY | 0 / 8dp → 1 / 0 | ${MOTION.enter.duration}ms | \`${MOTION.enter.easing}\` | \`--dp-motion-enter\` · \`--dp-ease-enter\` |
| 8 | 搜索链路退出 | opacity | 1 → 0 | ${MOTION.exit.duration}ms | \`${MOTION.exit.easing}\` | \`--dp-motion-exit\` · \`--dp-ease-exit\` |

\\* 第 5 项的缓动在代码里实际是 \`--dp-ease-standard\`，但源码注释写的是「收回用 ease-out」。见 §5。

## 2. 时间轴

### 展开（0 – ${MOTION.slow.duration}ms）

\`\`\`
0ms    ├── 搜索框 width ${FIELD_RESTING} → ${FIELD_EXPANDED} ────────────────┤ ${MOTION.slow.duration}ms
0ms    ├── 浮窗 opacity 0 → 1 ──────────────────────────────────────────────┤ ${MOTION.slow.duration}ms
0ms    ├── 投影 opacity 0 → 1 ──────────────────────────────────────────────┤ ${MOTION.slow.duration}ms
0ms    ├── 键盘 translateY 100% → 0 ─────────────────────┤ ${MOTION.base.duration}ms
       ${MOTION.base.duration}ms 键盘先到位，搜索框与浮窗继续 ${MOTION.slow.duration - MOTION.base.duration}ms
\`\`\`

### 收起（0 – ${MOTION.exit.duration}ms）

\`\`\`
0ms    ├── 浮窗 opacity 1 → 0 ────────────────────────┤ ${MOTION.exit.duration}ms
0ms    ├── 投影 opacity 1 → 0 ────────────────────────┤ ${MOTION.exit.duration}ms
0ms    ├── 搜索框 width ${FIELD_EXPANDED} → ${FIELD_RESTING} ──────────────┤ ${MOTION.exit.duration}ms
       ${MOTION.exit.duration}ms 动画结束时才 setStack 退栈（closeSearch 的 setTimeout）
\`\`\`

## 3. 缓动曲线

| 名称 | 值 | 用在哪 |
| --- | --- | --- |
| standard | \`${MOTION.slow.easing}\` | 展开、键盘、收起时的搜索框 |
| enter | \`${MOTION.enter.easing}\` | 页面进入 |
| exit | \`${MOTION.exit.easing}\` | 淡出 |

三条曲线在 Android 侧各自落成 \`res/interpolator/mo_ease_standard.xml\` / \`mo_ease_enter.xml\` / \`mo_ease_exit.xml\`，用 \`pathInterpolator\` 表达，与 CSS 同值。

## 4. 关键约束

1. **只做透明度与宽度，不做位移或缩放**（浮窗本体）。位移交给键盘，页面进入才用 8dp。
2. **投影必须独立成层**：\`box-shadow\` 放在浮窗外面，否则会被父层 \`overflow: hidden\` 裁掉。
3. **投影只向下铺**：50px 模糊会向上晕到搜索框背后，在透明顶栏上像一块灰底，因此 \`clip-path: inset(0 -56px -56px -56px)\` 上边裁 0。
4. **收起必须先播完再退栈**：\`closeSearch\` 用 \`setTimeout(MOTION.exit.duration)\` 卡住，避免关掉的瞬间硬切。
5. **来源频道顶栏只置 hidden 不卸载**：保留占位，内容区实测留白不变。

## 5. 已知缺口

| # | 缺口 | 影响 | 建议 |
| --- | --- | --- | --- |
| 1 | ${FIELD_RESTING} / ${FIELD_EXPANDED} 无 token | 数值散落在 CSS 与 XML | 新增 \`--android-width-search-field-resting / -expanded\`，两处同时引用 |
| 2 | 收起缓动注释与代码不一致 | 研发按注释做会得到不同手感 | 二选一：改注释，或 animation 改用 \`--dp-ease-exit\` |
| 3 | Phone 搜索栏不是 ${FIELD_RESTING} | 容易把两套当成一套 | 文档区分「Pad 横屏宽度展开」与「Phone 原宽换态」 |
`);

put("docs/IMPLEMENTATION.md", `# 实现说明

## 1. 触发链路

\`\`\`
点击搜索框
  ShellTitleBar / ShellPadTitleBar 的 onSearch
  → actions.openSearch()            device-preview.jsx:6769
    → setSearchActive(true)
    → setSearchKeyboardOpen(true)
    → push("search")                device-preview.jsx:6578
      → setPageTransition("forward")
      → 400ms 后清空（MOTION.enter.duration）
\`\`\`

\`isPadSearchFloat = frameId === "pad-landscape" && currentId === "search"\`（device-preview.jsx:6893）
命中的这一屏把 \`dp-screen-stack\` 标成 \`data-mode="float"\`，浮窗动效只在此时生效。

## 2. CSS 落点

| 规则 | 文件:行 |
| --- | --- |
| 浮窗淡入 \`dp-search-float-in\` | \`src/device-preview.css:3746\` |
| 投影淡入 \`dp-search-shadow-in\` | \`src/device-preview.css:3762\` |
| 浮窗 + 投影淡出 \`dp-search-fade-out\` | \`src/device-preview.css:3781\` |
| 搜索框展开 \`dp-search-field-expand\` | \`src/device-preview.css:3790\` |
| 搜索框收起 \`dp-search-field-collapse\` | \`src/device-preview.css:3804\` |
| 键盘上滑 \`dp-search-keyboard-in\` | \`src/device-preview.css:3521\` |
| 页面进入 \`dp-page-fade-in\` | \`src/device-preview.css:3619\` |
| 搜索链路退出 \`dp-page-search-fade-out\` | \`src/device-preview.css:3606\` |
| 减少动效 | \`src/device-preview.css:3819\` |

## 3. 为什么宽度要用 JS 而不是 CSS transition

CSS 侧用 \`@keyframes\` 直接写 \`from { width: 288px } to { width: 344px }\`，因为起点 / 终点都固定。
Android 侧 \`View.setWidth()\` 不会触发重新测量，必须改写 \`LayoutParams.width\`，因此
\`SearchFieldMotion\` 用 \`ValueAnimator\` 逐帧写回（见 \`android/java/.../SearchFieldMotion.java\`）。

## 4. 数值来源（三层核对）

| 层 | 位置 | 当前状态 |
| --- | --- | --- |
| 设计变量 | tokens 构建产物 | **无** ${FIELD_RESTING} / ${FIELD_EXPANDED} 档位 |
| Android 资源 | \`res/values/dimens_search_motion.xml\` | 本包新增，标注为动效版式常量 |
| 引用处 | \`shell-components.css:15\` / \`:109\`、\`device-preview.css:3800\` | 字面量 |

时长与缓动**全部**走 token：\`--dp-motion-slow\` / \`--dp-motion-base\` / \`--dp-motion-exit\` / \`--dp-motion-enter\` 与三条 easing 变量，Android 侧对应 \`integers_search_motion.xml\` 与 \`interpolator/*.xml\`。

## 5. Demo 的定位

\`demo/index.html\` 是**动效样件**，不是搜索页交付：它复现本包的数值与曲线，用来对齐手感与验收关键帧。
页面版式、数据、状态规则属于 \`05-docs/search-page-rule.md\`，不在本包范围。

Demo 用 JS 逐帧写样式（不是 CSS animation），因此拖时间轴与点击播放走同一条曲线，截图可复现。
支持 \`?frame=<ms>\` 冻结到指定帧。
`);

put("docs/REFERENCES.md", `# 出处

## 设计

| 项 | 节点 |
| --- | --- |
| 搜索浮窗（Pad 横屏） | Figma \`4945:160489\` |
| SearchField 组件（Resting / active1 / active2 / value） | Figma \`469:71046\`，变体 \`469:71045\` / \`825:137403\` / \`825:137417\` / \`1104:158405\` |
| 键盘截图 | 「详情 · 写评论」键盘，Pad 横屏 1280×249 |

## 代码

| 用途 | 位置 |
| --- | --- |
| 动效档位定义 | \`src/layout-rules.js:382\` \`MOTION\` |
| 浮窗几何 | \`src/layout-rules.js:91\` \`SEARCH_FLOAT\` |
| 键盘尺寸 | \`src/layout-rules.js:52\` \`SEARCH_KEYBOARD\` |
| 打开 / 收起动作 | \`src/device-preview.jsx:6769\` / \`:6636\` |
| 浮窗判定 | \`src/device-preview.jsx:6893\` |
| SearchField 组件 | \`src/shell-components.jsx:134\`（Phone）/ \`:214\`（Pad） |
| 顶栏排布 | \`src/shell-components.jsx:355\` |

## 规则文档

- \`05-docs/search-page-rule.md\` §7.6 动效与收起
- \`AGENTS.md\` §11 搜索页三态
`);

put("docs/VISUAL_ACCEPTANCE.md", `# 视觉验收

## 关键帧（实测）

Pad 横屏 1280×800。下表数值由无头 Chrome 打开 \`demo/index.html?frame=<ms>&shot=1\` 后读回页面读数列，
与 \`shots/\` 里的截图是同一帧，不是手写值。

| 时间 | 搜索框宽 | 浮窗 opacity | 键盘 translateY | 截图 |
| --- | --- | --- | --- | --- |
${frames.map(frameRow).join("\n")}

复现命令：

\`\`\`bash
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \\
  --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=2 \\
  --window-size=806,506 --screenshot=frame-250.png \\
  "file://<包路径>/demo/index.html?frame=250&shot=1"
\`\`\`

## 验收点

1. 展开过程中**只有一条**搜索框在变宽，背景来源频道不出现第二条框。
2. 浮窗本体**不位移、不缩放**，只变透明度。
3. 键盘在 ${MOTION.base.duration}ms 内先到位（250ms 帧已为 0.0%），搜索框继续展开到 ${MOTION.slow.duration}ms。
4. 投影从浮窗上沿往下铺，搜索框背后**没有**灰色方块。
5. 收起时浮窗与搜索框同步回退，${MOTION.exit.duration}ms 内完成，之后才退栈；没有闪白。
6. 开启「减少动效」后，点击直接出现终态，无过渡。

## 诚实声明

- 截图来自**自建动效样件**（\`demo/index.html\`），**不是**生产运行时录屏，也没在 Android 真机上跑过（\`NATIVE_VALIDATION.json\` 里 \`androidDeviceVisual: not_run\`）。
- 与生产实现的一致性靠 \`docs/IMPLEMENTATION.md\` 的数值对照：时长与缓动全部取 token，宽度取 288/344。生产 CSS 若改动，本包需同步重建。
`);

put("docs/XML_RESTORATION.md", `# XML 还原

## 导入

1. 把 \`android/res/\` 下的 \`layout\` / \`animator\` / \`interpolator\` / \`values\` / \`drawable\` 合并进宿主模块。
2. \`values/dimens_search_motion.xml\` 与 \`values/integers_search_motion.xml\` 是本动效自己的声明；其余尺寸、颜色、字体全部引用基础变量，不要重复定义。
3. \`android/java/com/lenovo/searchmotion/SearchFieldMotion.java\` 复制到同包名目录。

## 布局

入口 \`@layout/lenovo_search_motion_host\`，三层：

| 层 | id | 作用 |
| --- | --- | --- |
| 顶栏 | \`mo_title_bar\` | Tab 行 + 搜索框，高 \`@dimen/h_l3\` |
| 搜索框 | \`mo_search_field\` | 初始宽 \`@dimen/mo_search_field_width_resting\` |
| 浮窗 | \`mo_search_float\` | 宽 \`@dimen/mo_search_float_width\`，四边锚定，\`alpha=0\` |

## 动效

\`\`\`java
SearchFieldMotion.expand(field, () -> SearchFieldMotion.fadeFloat(panel, true, null));
SearchFieldMotion.slideKeyboardIn(keyboard);
\`\`\`

收起：

\`\`\`java
SearchFieldMotion.fadeFloat(panel, false, () -> finishAndPopBackStack());
SearchFieldMotion.collapse(field, null);
\`\`\`

**必须等回调再退栈**，否则会硬切。

## 减少动效

系统「移除动画」开启时改调 \`expandInstant\` / \`collapseInstant\`，不要只把时长设 0（\`ValueAnimator\` 设 0 仍会闪一帧）。
`);

put("docs/GLOBAL_CARD_RULE.md", `# 全局卡片规则适用性

本包是交互动效规格，**不含**卡片模块组，横向侧滑的列数、露边、尾槽、末卡宽度公式均不适用。

通用规则来源：\`05-docs/global-horizontal-card-rule.md\`。
`);

/* ---------- payload 文件 ---------- */
json("spec.json", {
  ...spec,
  releaseDate: day,
  sourceMode: "working-tree",
  sourceFiles: Object.fromEntries([
    "src/layout-rules.js",
    "src/device-preview.css",
    "src/device-preview.jsx",
    "src/shell-components.css",
    "src/shell-components.jsx"
  ].map((f) => [f, sha(fs.readFileSync(path.join(root, f)))])),
  androidResources: {
    layout: ["android/res/layout/lenovo_search_motion_host.xml"],
    animators: [
      "android/res/animator/mo_search_field_expand.xml",
      "android/res/animator/mo_search_field_collapse.xml",
      "android/res/animator/mo_search_float_fade_in.xml",
      "android/res/animator/mo_search_float_fade_out.xml",
      "android/res/animator/mo_search_keyboard_slide_in.xml"
    ],
    interpolators: [
      "android/res/interpolator/mo_ease_standard.xml",
      "android/res/interpolator/mo_ease_enter.xml",
      "android/res/interpolator/mo_ease_exit.xml"
    ],
    values: [
      "android/res/values/dimens_search_motion.xml",
      "android/res/values/integers_search_motion.xml",
      "android/res/values/strings_search_motion.xml"
    ],
    java: ["android/java/com/lenovo/searchmotion/SearchFieldMotion.java"]
  },
  minSdk: 23,
  compileSdk: 35,
  delivery: { cardModule: false, pageModule: false, motionSpec: true }
});

put("CHANGELOG.md", `# 变更记录

- ${version} · ${day}：首版。按当前工作区交付 Pad 横屏搜索框展开动效（搜索框 ${FIELD_RESTING}→${FIELD_EXPANDED}、浮窗与投影渐显、键盘上滑、收起时序），并记录 ${FIELD_RESTING}/${FIELD_EXPANDED} 无 token、收起缓动注释与代码不一致两处已知缺口。
`);

/* ---------- 校验 ---------- */
const validation = { xmllint: "not_run", resourceCompile: "not_run", javaCompile: "not_run", reason: "" };
const xmlFiles = files(path.join(out, "android")).filter((f) => f.endsWith(".xml"));
for (const file of xmlFiles) run("xmllint", ["--noout", file]);
validation.xmllint = "passed";
validation.xmlFilesChecked = xmlFiles.length;

const sdk = process.env.DOWNLOAD_ANDROID_JAR;
const aapt = process.env.DOWNLOAD_AAPT2;
const javac = process.env.DOWNLOAD_JAVA_HOME ? path.join(process.env.DOWNLOAD_JAVA_HOME, "bin/javac") : null;
if (sdk && aapt && javac) {
  const res = path.join(temp, "resources.zip");
  const rJava = path.join(temp, "r-java");
  const manifest = path.join(temp, "AndroidManifest.xml");
  fs.writeFileSync(manifest, `<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.lenovo.searchmotion"><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35" /><application /></manifest>`);
  run(aapt, ["compile", "--dir", path.join(out, "android/res"), "-o", res]);
  run(aapt, ["link", "-I", sdk, "--manifest", manifest, "--java", rJava, "-o", path.join(temp, "resource-check.apk"), res]);
  validation.resourceCompile = "passed";
  validation.resourceLink = "passed";
  run(javac, ["--release", "8", "-cp", sdk, "-d", path.join(temp, "classes"), path.join(rJava, "com/lenovo/searchmotion/R.java"), path.join(out, "android/java/com/lenovo/searchmotion/SearchFieldMotion.java")]);
  validation.javaCompile = "passed";
} else {
  validation.reason = "环境未提供 DOWNLOAD_ANDROID_JAR / DOWNLOAD_AAPT2 / DOWNLOAD_JAVA_HOME：本机 Android SDK 只有 cmdline-tools / platform-tools / emulator，没有 build-tools 的 aapt2 与 platforms 的 android.jar。原生资源编译 / 链接与 Java 编译未执行，不得视为通过。";
}
validation.browserDemo = frames.length === SHOT_FRAMES.length ? "screenshots_and_measurements_captured" : "not_run";
validation.screenshots = frames;
validation.androidDeviceVisual = "not_run";
json("docs/NATIVE_VALIDATION.json", validation);

/* ---------- manifest + 打包 ---------- */
const inventory = files(out).map((file) => {
  const bytes = fs.readFileSync(file);
  return { path: path.relative(out, file), bytes: bytes.length, sha256: sha(bytes) };
});
json("DELIVERY_MANIFEST.json", {
  id,
  motionName: name,
  version,
  sourceCommit: spec.sourceCommit,
  files: [...inventory, { path: "DELIVERY_MANIFEST.json", sha256: null, note: "Self-reference excluded from fingerprint" }]
});

fs.mkdirSync(output, { recursive: true });
const zipped = path.join(temp, `${id}.zip`);
run("zip", ["-qr", zipped, id], { cwd: temp });
run("unzip", ["-tq", zipped]);
const archive = path.join(output, `${id}-v${version}.zip`);
fs.copyFileSync(zipped, archive);
fs.cpSync(out, path.join(output, id), { recursive: true });
const archiveSha = sha(fs.readFileSync(archive));
fs.writeFileSync(path.join(output, "SHA256.txt"), `${archiveSha}  ${path.basename(archive)}\n`);

console.log(JSON.stringify({
  archive,
  folder: path.join(output, id),
  files: inventory.length + 1,
  bytes: fs.statSync(archive).size,
  sha256: archiveSha,
  validation
}, null, 2));
fs.rmSync(temp, { recursive: true, force: true });
