/**
 * 真机预览 · 屏结构 vs Figma 设计稿
 *
 * 目的：把「站点这屏有几段」与「设计稿这屏有几段」直接对出来，差多少一眼可见，
 * 不再靠截图肉眼比对（既慢又容易漏段），也不再需要人工复述设计稿有几段。
 *
 * 用法:
 *   node scripts/figma/verify-screens-vs-figma.mjs              # 全量对一遍
 *   node scripts/figma/verify-screens-vs-figma.mjs featured     # 只看某些屏
 *   node scripts/figma/verify-screens-vs-figma.mjs --strict     # 有差异时退出码 1
 *
 * 两个来源：
 *   1. 设计稿：05-docs/figma/raw/demo-preview-3185-34113.xml（figma_get_metadata 的节点树）
 *      → scripts/figma/extract-demo-structure.mjs 的 sectionsOf() 解出每屏段数；
 *   2. 站点：src/screens/index.js 的 SCREENS + src/screens/bands.js 的 BANDS
 *      （纯数据模块，没有 React 依赖，可以直接在 Node 里 import）。
 *
 * 段数口径：设计稿里直接挂在画板上的壳层节点（状态栏 / 顶栏 / 频道 Tab）不算段，
 * 站点这边同理只数内容带 bands，两边因此可比。
 */
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildCanvasFrames,
  kindOfFrame,
  label,
  parseTree,
  sectionsOf,
} from "./extract-demo-structure.mjs";
import { SCREENS } from "../../src/screens/index.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "../..");
const entry = resolve(root, "../../05-docs/figma/raw/demo-preview-3185-34113.xml");

/* 设计稿画板名 → 屏 id。同一屏在 Phone / Pad 稿里可能叫不同名字（精选 / 推荐、秒玩 / 妙玩）。 */
const NAME_TO_SCREEN = {
  欢迎页: "welcome",
  探索: "explore",
  精选: "featured",
  推荐: "featured",
  游戏: "game",
  秒玩: "play",
  妙玩: "play",
  学习: "study",
  排行: "ranking",
  分类: "category",
  我的: "mine",
  搜索: "search",
  搜索_输入: "search-input",
  搜索_输出: "search-result",
  下载管理: "downloads",
  应用更新: "updates",
  卸载管理: "uninstall",
  设置: "settings",
  详情页_详情: "detail-info",
  详情页_评论: "detail-reviews",
  详情页_推荐: "detail-recommend",
  详情页_写评论: "detail-write",
};

/* 画板名前缀（phone_ / pad_）与同名后缀（「详情页_推荐 2」）统一裁掉，只按屏 id 归并。 */
const screenIdOf = (frameName) => {
  const base = String(frameName)
    .replace(/^s*(phone|pad)_/, "")
    .replace(/s*d+$/, "")
    .trim();
  return NAME_TO_SCREEN[base] || null;
};

/* 壳层：设计稿里挂在画板上的状态栏 / 频道 Tab / 分段 Tab 不属于内容段，
   站点这边同样把它们放在 shell 里而不是 bands 里，两边因此可比。 */
const SHELL_SECTION = /^(SegmentedTab|TabSegmented|TextTab( Responsive)?|Chips Tab.*|Status Bar|Home Indicator)$/;

/* 同一叠行列表：设计稿把排行 / 联想词这类「同尺寸、零间距、同名」的行各画成一个节点，
   站点是一段列表带渲染 N 行，这里把它们并成一段，两边口径才一致。 */
const mergeStackedRows = (sections) => {
  const out = [];
  /* 游标只跟「上一条」比，而不是跟「本组第一条」比，否则整列同尺寸行只会两两合并。 */
  let last = null;
  for (const section of sections) {
    const sameGroup = last &&
      label(last.node) === label(section.node) &&
      Math.round(last.node.width) === Math.round(section.node.width) &&
      Math.round(last.node.height) === Math.round(section.node.height) &&
      section.node.y - (last.node.y + last.node.height) <= 4;
    if (!sameGroup) out.push(section);
    last = section;
  }
  return out;
};

/* 段本身是不是壳层：有的画板把 TabSegmented 包了一层无名 frame，
   只按节点名判断会漏，因此再看一眼这一段的实例清单是否全是壳层组件。
   另外滤掉既没有子节点也没有文案的空容器（设计稿里的占位框）。 */
const isShellSection = (section) => {
  if (SHELL_SECTION.test(label(section.node))) return true;
  const names = Object.keys(section.tally || {});
  return names.length > 0 && names.every((name) => SHELL_SECTION.test(name));
};

/* 空容器才算占位框：组件实例本身没有子节点也仍是内容段，不能当空段落滤掉。 */
const isBlankSection = (section) =>
  section.node.tag !== "instance" && section.children.length === 0 && section.texts.length === 0;

/* 已确认的「口径差异」：段数不同但不是还原度缺口，写明原因，不计入待补清单。 */
const KNOWN_DIFF_REASONS = {
  "ranking/pad": "设计稿把「应用榜 / 游戏榜」两页叠在同一画板（无间距两段），站点用 SegmentedTab 切换，一次只渲染一页",
  "category/phone": "设计稿把分类轨与应用列表放在同一段内计数，站点按「分类轨 + 应用宫格」两段渲染",
  "category/pad": "同上：设计稿 Sidebar 与应用列表合成一段计数，站点拆成两段",
  "mine/phone": "设计稿把顶栏（设置图标一行）也算一段，站点把顶栏放在 shell.titleBar，不计入内容段",
  "search-input/phone": "设计稿把联想词每行各算一段，站点用一条 ListIteText 列表带渲染（行数一致）",
  "search-input/pad": "Pad 稿把命中卡（3 条）与联想词（6 行）合并画在同一容器里，站点按 2 段渲染；另外两段是底层页面背景",
  "updates/phone": "Phone 稿把整屏画在一个容器里（2 个区块标题 + 更新卡 + 应用集组），站点按 3 段渲染",
  "detail-info/pad": "Pad 稿把 hero 与「应用信息详情列表」画在同一容器内，站点按 2 段渲染；其余 4 段一一对应",
  "detail-recommend/phone": "Phone 稿把「推荐内容」画在一个容器里（应用集 ×14 + 3 组应用行），站点按 4 段渲染（应用集 + 3 段应用行），块数一致",
  "detail-recommend/pad": "Pad 稿把 hero 与信息列表合成一段、推荐内容合成一段（应用集 ×19 + 3 组应用行），站点按 6 段渲染，块数一致",
  "detail-write/pad": "Pad 稿把「hero + 应用信息详情列表」「评分概览」「简介（信息列表 + 评论列表）」画成三个容器，站点按 6 段渲染，块数一致",
  "featured/phone": "设计稿第 4 / 8 / 10 段是同构的应用列表组；站点保留这三段，并在尾部补入小编推荐段落（共 13 段），相邻模块不重复、卡片组之间都有三行组",
  "featured/pad": "同上：Pad 稿保留三段应用列表组并补入小编推荐段落，站点共 13 段",
  "uninstall/phone": "设计稿把 Chips Tab 算在壳层实例中，内容区为用量卡 + 列表卡两段；站点按用量卡 + Chips Tab + 选择列表三段渲染，实际元素完全一致",
  "uninstall/pad": "同上：设计稿把 Chips Tab 算在壳层实例中，站点按三段渲染，实际元素完全一致",
};

const figmaSide = () => {
  const source = readFileSync(entry, "utf8");
  const canvas = parseTree(source)[0];
  const out = new Map(); // screenId → { phone: n, pad: n }
  for (const frame of buildCanvasFrames(canvas)) {
    const id = screenIdOf(frame.name);
    if (!id) continue;
    const kind = kindOfFrame(frame) === "phone" ? "phone" : "pad";
    const bucket = out.get(id) || {};
    /* 同名画板有多份时保留第一份（内容相同），避免计数被叠加。 */
    if (bucket[kind] == null) {
      const content = sectionsOf(frame)
        .filter((section) => !isShellSection(section) && !isBlankSection(section));
      bucket[kind] = mergeStackedRows(content).length;
    }
    out.set(id, bucket);
  }
  return out;
};

/* 站点这边：屏数据登记的带，减去「不属于当前机型」的带，就是真机实际渲染的段数。 */
const siteBands = (screen, kind) =>
  (screen.bands || []).filter((band) => {
    if (!band.frame) return true;
    if (band.frame === kind) return true;
    /* Pad 竖/横再拆时，计入 pad 总量。 */
    if (kind === "pad" && (band.frame === "pad-portrait" || band.frame === "pad-landscape")) return true;
    return false;
  }).length;

const FRAME_KINDS = [
  ["phone", "phone"],
  ["pad", "pad"],
];

const main = () => {
  const argv = process.argv.slice(2);
  const strict = argv.includes("--strict");
  const only = argv.filter((arg) => !arg.startsWith("--"));
  const figma = figmaSide();

  const rows = [];
  for (const screen of SCREENS) {
    if (only.length && !only.includes(screen.id)) continue;
    const expected = figma.get(screen.id) || {};
    for (const [kind, label] of FRAME_KINDS) {
      const want = expected[kind];
      const got = siteBands(screen, kind);
      rows.push({
        screen: screen.id,
        kind,
        label,
        want: want == null ? null : want,
        got,
        ok: want == null ? null : want === got,
      });
    }
  }

  const unknown = [...figma.keys()].filter((id) => !SCREENS.some((s) => s.id === id));
  const lines = rows.map((row) => {
    const mark = row.ok === null ? "·" : row.ok ? "✓" : "✗";
    const want = row.want == null ? "没稿" : String(row.want);
    return "  " + mark + " " + row.screen.padEnd(17) + " " + row.label.padEnd(6) +
      " 设计稿 " + want.padStart(4) + " 段 · 站点 " + String(row.got).padStart(4) + " 段";
  });

  const diff = rows.filter((row) => row.ok === false);
  const noDraft = rows.filter((row) => row.ok === null);
  const known = diff.filter((row) => KNOWN_DIFF_REASONS[row.screen + "/" + row.label]);
  const pending = diff.filter((row) => !KNOWN_DIFF_REASONS[row.screen + "/" + row.label]);
  const summary = {
    ok: pending.length === 0,
    checked: rows.length,
    matched: rows.filter((row) => row.ok).length,
    pending: pending.map((row) => row.screen + "/" + row.label + " 设计稿 " + row.want + " ≠ 站点 " + row.got),
    knownDiff: known.map((row) =>
      row.screen + "/" + row.label + " 设计稿 " + row.want + " ≠ 站点 " + row.got +
      " ｜ " + KNOWN_DIFF_REASONS[row.screen + "/" + row.label],
    ),
    notInDraft: noDraft.map((row) => row.screen + "/" + row.label),
    draftScreensWithoutSitePage: unknown,
  };

  process.stdout.write(lines.join("\n") + "\n");
  process.stdout.write(JSON.stringify(summary, null, 2) + "\n");
  if (strict && pending.length) process.exit(1);
};

main();
