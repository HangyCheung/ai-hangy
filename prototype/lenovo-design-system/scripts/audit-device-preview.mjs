#!/usr/bin/env node
// 真机预览 · 屏数据契约审计。
//
// 目的：把「屏数据只能引用已登记槽位与组件 key」从人工约定变成机器可验的检查。
// 与 build-device-preview.mjs 的构建期校验同源（都走 layout-rules.js 的 validateScreen），
// 另外覆盖构建期不检查的四件事：
//   1. 屏间跳转图里的每个目标都必须是一屏真实存在的 id；
//   2. screens/index.js 里不得出现像素 / 颜色 / 字号 / 圆角等设计值字面量（AGENTS.md §1.1）；
//   3. 内容带引用的数据池只能是 app / game；
//   4. 登记了却没被任何屏用到的槽位，给出提示（防止槽位表漂移）。
//
// 用法：npm run audit:preview
// stdout 一行 JSON：{ ok, screens, frames, usedSlots, errors, warnings }

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const importLocal = (rel) => import(pathToFileURL(path.join(projectRoot, rel)).href);

const layout = await importLocal("src/layout-rules.js");
const registry = await importLocal("src/component-registry.js");
const screensModule = await importLocal("src/screens/index.js");

const { SECTIONS, DEGRADED, FRAMES, validateScreen } = layout;
const {
  SCREENS,
  TAB_ROOTS,
  SEARCH_LADDER,
  ACTION_TARGETS,
  DETAIL_TABS,
  DETAIL_ROOT,
  TITLE_ACTION_TARGETS,
  SHELL_TAB_TARGETS,
} = screensModule;

const errors = [];
const warnings = [];

// ---- 1) 组件 key 白名单：导航登记的组件 + 全部带 spec.json 的交付包 ----
const packagesDir = path.join(projectRoot, "generated", "packages");
const knownKeys = new Set(Object.keys(registry.componentNumbers || {}));
if (fs.existsSync(packagesDir)) {
  for (const name of fs.readdirSync(packagesDir)) {
    if (fs.existsSync(path.join(packagesDir, name, "spec.json"))) knownKeys.add(name);
  }
} else {
  warnings.push("generated/packages 不存在：只用导航登记校验组件 key（先跑 npm run build:tokens）");
}

// ---- 2) 屏 id 唯一性 ----
const ids = new Set();
for (const screen of SCREENS) {
  if (ids.has(screen.id)) errors.push("屏 id 重复：" + screen.id);
  ids.add(screen.id);
}

// ---- 3) 逐屏走构建期同款校验 ----
for (const screen of SCREENS) {
  for (const error of validateScreen(screen, knownKeys)) errors.push(error);
}

// ---- 4) 跳转图目标必须存在 ----
// TAB_ROOTS 的 key 是**底部导航项 id**（home / apps / games / mine），不是屏 id；
// 只有 key 对应的值才是屏 id。所以 key 与屏里声明的 nav 值比对，值才与屏 id 比对。
const checkTarget = (target, where) => {
  if (target && !ids.has(target)) errors.push(where + " 指向不存在的屏 " + target);
};
const navIds = new Set(SCREENS.map((screen) => screen.nav).filter(Boolean));
for (const [id, target] of Object.entries(TAB_ROOTS)) {
  if (!navIds.has(id)) errors.push("TAB_ROOTS 登记了屏数据里没用到的底部导航项 " + id);
  checkTarget(target, "TAB_ROOTS." + id);
}
for (const [from, to] of Object.entries(SEARCH_LADDER)) checkTarget(to, "SEARCH_LADDER." + from);
for (const [from, to] of Object.entries(ACTION_TARGETS)) checkTarget(to, "ACTION_TARGETS." + from);
for (const [from, to] of Object.entries(TITLE_ACTION_TARGETS)) {
  checkTarget(to, "TITLE_ACTION_TARGETS." + from);
}
for (const [from, list] of Object.entries(SHELL_TAB_TARGETS)) {
  list.forEach((to, index) => checkTarget(to, "SHELL_TAB_TARGETS." + from + "[" + index + "]"));
}
DETAIL_TABS.forEach((to, index) => checkTarget(to, "DETAIL_TABS[" + index + "]"));
checkTarget(DETAIL_ROOT, "DETAIL_ROOT");

// ---- 5) 内容带的数据池只允许 app / game / minigame ----
// 主内容带 / 频道 Tab 内容带 / 屏内二级 Tab 内容带一起检查，三者受同一份白名单约束。
// minigame 池与 #app-data 的「小游戏」分组同源（generated/data/minigames.json）。
const DATA_POOLS = new Set(["app", "game", "minigame"]);
for (const screen of SCREENS) {
  const allBands = [
    ...(screen.bands || []),
    ...Object.values(screen.tabBands || {}).flat(),
    ...Object.values(screen.segmentedTabBands || {}).flat(),
  ];
  for (const band of allBands) {
    const pool = band && band.apps ? band.apps.pool : null;
    if (pool && !DATA_POOLS.has(pool)) {
      errors.push(
        screen.id + "：数据池 " + pool + " 未登记（只允许 app / game / minigame）",
      );
    }
    if (band && band.apps && band.apps.count != null && Number(band.apps.count) <= 0) {
      errors.push(screen.id + "：内容带 " + band.type + " 的 count 必须为正数");
    }
  }
}

// ---- 6) 屏数据里不得出现设计值字面量 ----
const source = fs.readFileSync(path.join(projectRoot, "src", "screens", "index.js"), "utf8");
const literalPatterns = [
  ["像素值", /[0-9]+(px|dp|rem|em)(?![a-z])/],
  ["颜色字面量", /#[0-9a-fA-F]{3,8}(?![0-9a-zA-Z])|rgba?\(/],
  ["字号 / 字重", /font-?size|font-?weight/],
  ["圆角", /border-?radius/],
];
for (const [label, pattern] of literalPatterns) {
  if (pattern.test(source)) {
    errors.push("src/screens/index.js 出现" + label + "字面量：设计值必须走 token，不得手抄");
  }
}

// ---- 7) 槽位表的覆盖情况 ----
// 一个屏消费的槽位 = 壳层槽位（screen.shell 的 key）+ 底部导航（screen.nav 决定是否出现）
//   + 内容带（band.type）+ 带里显式声明的组件槽位（band.slot，例如左轨消费 gridTab）。
// 频道页的 tabBands 与屏内二级 Tab 的 segmentedTabBands 里还有一批带，同样算作被用到。
const bandSlots = (bands) =>
  (bands || []).flatMap((band) => [band.type, band.slot].filter(Boolean));
const usedTypes = new Set(
  SCREENS.flatMap((screen) => [
    ...Object.keys(screen.shell || {}),
    /* Home Indicator 是壳层默认项（ALWAYS_SHELL），屏数据没显式写 false 就算用到。 */
    ...(screen.shell?.homeIndicator !== false && (screen.nav || screen.shell?.homeIndicator)
      ? ["homeIndicator"]
      : []),
    ...(screen.nav ? ["bottomNav"] : []),
    ...bandSlots(screen.bands),
    ...Object.values(screen.tabBands || {}).flatMap(bandSlots),
    ...Object.values(screen.segmentedTabBands || {}).flatMap(bandSlots),
  ]),
);
// 登记了但没有任何屏用到的槽位：只作信息输出，不算告警。
// 这些条目不影响渲染，但会随时间漂移，列出来便于定期收口。
const unusedSlots = Object.keys(SECTIONS).filter((type) => !usedTypes.has(type));
for (const type of Object.keys(DEGRADED)) {
  if (!usedTypes.has(type)) warnings.push("降级槽位 " + type + " 已登记但没有屏使用");
}

const result = {
  ok: errors.length === 0,
  screens: SCREENS.length,
  frames: FRAMES.map((frame) => frame.id),
  usedSlots: usedTypes.size,
  knownComponentKeys: knownKeys.size,
  unusedSlots,
  errors,
  warnings,
};
process.stdout.write(JSON.stringify(result, null, 2) + "\n");
if (errors.length > 0) process.exit(1);

