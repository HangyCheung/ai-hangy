#!/usr/bin/env node
/* 详情页交付包：按 2026-10-28 约定的 12 个模块打包。
 *
 * 输入：
 *   /tmp/lenovo-shots     36 张整页截图（常规/沉浸 × 浅/深 × Phone/Pad 竖/Pad 横 × 详情/评论/推荐）
 *   /tmp/lenovo-unlisted  不在架详情的头部 / 素材模块截图（可选，缺失时跳过）
 *
 * 输出：~/Desktop/Lenovo-详情页交付-12块-20261029/
 *   modules/01..12  每块 spec.json + README.md + screenshots
 *   pages/          36 张整页截图 + index.html
 *   tokens/         tokens.css
 *   docs/           不在架详情规则与模块索引
 *   zips/           每块一个 zip
 *   根目录再打一个整包 zip
 */
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const shotsDir = "/tmp/lenovo-shots";
const unlistedDir = "/tmp/lenovo-unlisted";
const root = path.join(os.homedir(), "Desktop", "Lenovo-详情页交付-12块-20261029");
const demoBase = "https://fcw63oyllq.feishu.link/app/app_17f2dkv1ge0/?v=20261029d12#device-preview";
const demo = (frame, screen, theme = "light") =>
  `${demoBase}?frame=${frame}&screen=${screen}&theme=${theme}`;

const unlisted = [
  ["unlisted-phone-header", "phone-header.png"],
  ["unlisted-pad-landscape-header", "pad-landscape-header.png"],
  ["unlisted-phone-video", "phone-media.png"],
  ["unlisted-pad-portrait-video", "pad-portrait-media.png"],
  ["unlisted-pad-landscape-video", "pad-landscape-media.png"],
];

const modules = [
  {
    id: "01",
    name: "常规模式头部组",
    scope: "常规详情：头部 + 应用信息详情列表 + Segmented Tab（含不在架详情头部）",
    screen: "detail-info",
    shots: ["default-light-phone-info", "default-dark-pad-portrait-info", "unlisted-phone-header", "unlisted-pad-landscape-header"],
    rules: [
      "头部 96dp：图标 80（r/l1 20）+ 名称 title1-bold + 副标题 + TagWithIcon",
      "信息条 6 格，单格最大 88dp；Phone 侧滑、Pad 竖屏等分、Pad 横屏整体 600×84 贴头部右侧",
      "数值用 D-DIN Exp Bold（18dp），单位 10dp text/3",
      "Segmented Tab 行高 56；吸顶时整行保持透明，条本身压在顶部 ScrollOverlay 之上，渐隐遮罩从行间照常透出；胶囊 fill/element_2",
    ],
    unlistedRules: [
      "不在架详情头部不显示一句话描述（tagline）",
      "Tag 只有两个：「推广」用常规石墨标签，「来源：应用宝」用蓝色标签",
      "信息条只保留评分 / 安装次数 / 大小 3 格，三格平分；Phone 与 Pad 竖屏左右平铺",
      "Pad 横屏的信息条收成 Phone 宽 360dp、右侧贴屏幕边、左侧保留 30dp",
      "图标 80、名称、Segmented Tab 与吸顶行为均与常规详情一致",
    ],
    actions: ["点击头部应用行进对应应用", "点击 Tab 切换下方内容（左右侧滑 + 淡入）"],
  },
  {
    id: "02",
    name: "沉浸式头部组",
    scope: "沉浸式：头图 + 头部 + 信息条 + Segmented Tab",
    screen: "detail-immersive-info",
    shots: ["immersive-dark-phone-info", "immersive-dark-pad-landscape-info"],
    rules: [
      "页面底色 = 头图吸色 50% 黑；整页 data-theme=dark",
      "头图 270dp（Pad 横屏同高），cover 居中裁切，底部 144dp 渐隐到页面色",
      "头部上移 90dp 压在头图上；图标加 0.6dp line/1 描边；标题 18 title2-bold",
      "信息条结构与常规一致；沉浸式下权限/隐私/审核用 text/1",
      "Segmented Tab 整行透明，胶囊 = 页面吸色 + fill/element_2；吸顶时同样压在顶部 ScrollOverlay 之上",
    ],
    unlistedRules: [
      "沉浸式头部复用同一套不在架规则：无 tagline、只有「推广」与「来源：应用宝」两个 Tag",
      "沉浸式下的不在架信息条同样只保留 3 格，文字与分割线用 text/1",
      "页面底色仍取头图吸色 50% 黑，tag 与信息条不另造颜色",
    ],
    actions: ["头图/头图上方滑动滚动整页", "Tab 切换同常规"],
  },
  {
    id: "03",
    name: "截图 / 视频素材",
    scope: "详情页素材横滑区（含不在架详情单个视频）",
    screen: "detail-info",
    shots: ["default-light-phone-info", "immersive-dark-pad-portrait-info", "unlisted-phone-video", "unlisted-pad-landscape-video"],
    rules: [
      "常规四种组合：视频+5 张 9:16、视频+5 张 16:9、5 张 9:16、5 张 16:9；视频固定 16:9 且排第一",
      "展示数量：视频+9:16 → phone 1.1 / pad 竖 2.3 / pad 横 4.3；视频+16:9 → 1.1 / 1.3 / 2.3",
      "纯 9:16 → phone 2.1 / pad 竖 3.3 / pad 横 4.3；纯 16:9 → 1.1 / 1.3 / 2.3",
      "Phone 的 .1 = 露 8dp；Pad 的 .3 = 下一张露 30%（约 30dp）；卡宽取整",
      "卡圆角 20、描边 0.6 line/1；间距 responsive/list_item_padding（8/16）；左右屏边距 16/30",
      "播放键 Player 48×48，图标 24；按压缩放到 96%",
    ],
    unlistedRules: [
      "仅当素材为「单个视频」时改用 16:9 单容器；其它组合仍走原多卡横滑 + 露边",
      "容器底色 ui_advanced/fill_list_item_card，左右内缩 screen_margin，圆角 r/l1；模块本身透明，两侧露出页面底色",
      "容器尺寸取整（不留小数）：Phone 328×185、Pad 竖屏 740×416、Pad 横屏 1220×416；高度 = 内容宽 × 9 / 16 四舍五入到 1dp",
      "Phone：容器 328×185dp；16:9 素材铺满，9:16 素材按 9:16 框居中",
      "Pad 竖屏：容器 740×416dp；16:9 铺满，9:16 按高度等比居中",
      "Pad 横屏：容器 1220×416dp（宽填满模块、高沿用竖屏）；素材规则同上",
    ],
    actions: ["横滑（scroll-snap）", "点播放键进详情 / 按压反馈"],
  },
  {
    id: "04",
    name: "应用详情文本",
    scope: "应用详情简介 + 元信息（版本/开发者/备案号）",
    screen: "detail-info",
    shots: ["default-light-phone-info", "default-light-pad-landscape-info"],
    rules: [
      "正文 body1/regular（14）默认 2 行收起；展开后全部展示，不可再收起（除重新进入）",
      "展开按钮用无背景蓝色 icon（S 尺寸），按下为 1:1 按压态；图标颜色 text/2",
      "更新时间 / 版本 / 权限 / 隐私 / 审核 之间是 0.6×8 字符分割线；版本号虚拟生成",
      "沉浸式下权限/隐私/审核与正文均 text/1",
    ],
    actions: ["点击展开箭头展开全文", "点击权限/隐私/审核为占位链接"],
  },
  {
    id: "05",
    name: "综合评分 + 评分卡",
    scope: "评论 Tab 顶部",
    screen: "detail-reviews",
    shots: ["default-light-phone-reviews", "immersive-dark-phone-reviews"],
    rules: [
      "分区标题 SectionTitleBar + 右侧无背景绿色「写评论」按钮（icon+text，gap 2）",
      "评分卡：左大数字 40 D-DIN Exp Bold + 评分人数 12；右侧 5 行星标 + 进度条",
      "星标与进度条用 text/1；整体最大宽 Phone 184 / Pad 400；卡片上下 8、与 Chips 间距 0",
      "卡片内容在卡内垂直居中；卡面 fill_list_item_card",
    ],
    actions: ["点写评论打开浮窗"],
  },
  {
    id: "06",
    name: "Chips 筛选 + 热门/最新评论",
    scope: "评论列表骨架",
    screen: "detail-reviews",
    shots: ["default-light-phone-reviews", "default-light-pad-landscape-reviews"],
    rules: [
      "Chips：全部 / 好评 / 差评；容器透明，仅 Chip 自身带 fill/element_2",
      "默认「全部」显示 热门评论 + 最新评论；切到好评/差评只保留评论卡片，不再分区",
      "热门评论展示数量：phone 与 pad 竖屏 2 个、pad 横屏 3 个；最新评论全部展示（真机 11 条）",
      "Chips 吸顶在 Segmented Tab 下（top = Tab 高 56）；吸顶时 ScrollOverlay 升到 L 档，吸顶行透明",
    ],
    actions: ["点 Chip 过滤列表", "滚动吸顶"],
  },
  {
    id: "07",
    name: "评论卡片 + 点击效果",
    scope: "单条评论卡",
    screen: "detail-reviews",
    shots: ["default-light-phone-reviews", "default-dark-pad-portrait-reviews"],
    rules: [
      "卡面 fill_list_item_card、r/l1；头部 40 头像 + 昵称 16 bold + HOT Tag V02 + 12 星标",
      "正文 body1 三行截断（默认态），底部时间 + 点赞",
      "默认态统一最小高度，保证卡片等高",
      "Phone：点击原位展开全文，不显示关闭按钮；Pad：点击打开浮窗卡片（横屏 50% / 竖屏 70% 宽，最大 90% 高）",
      "浮窗关闭按钮用 Title Search Field l1（40dp，图片 26），距卡片上/右 30；卡片 bg/base/2；遮罩 ui_advanced/scrim_dialog_alert + 18dp 模糊",
      "浮窗与写评论浮层跟随应用深浅模式",
    ],
    actions: ["点击卡片展开", "Pad 浮窗内关闭 / 点遮罩关闭"],
  },
  {
    id: "08",
    name: "写评论浮窗",
    scope: "评论输入",
    screen: "detail-reviews",
    shots: ["immersive-dark-phone-reviews"],
    rules: [
      "Phone 360×448 底部抽屉（顶部圆角 24）；Pad 552×456 居中卡片（四角 24，浮在键盘上方 30dp）",
      "标题行 56：Title Search Field l1，标题 16/18 bold + 40dp 关闭",
      "评分行 48：5 颗 20dp 星；输入卡 216 高、r/l1、fill_list_item_card，占位 14 text/3",
      "字数行 12 text/2，仅右侧「已输入/140」；满 140 时只把前段数字转 functional_red_6，后段 /140 保持 text/2；写满 140 即截断、不允许继续输入，不显示「不超过140字」提示。底部操作条 88：320×48 绿色「评论」+ 16dp Home Indicator",
      "键盘用占位图：Phone 362×294 / Pad 竖 800×435 / Pad 横 1280×249",
      "内距 app_group_padding 14/30、list_item_padding 8/16；浮层跟随应用深浅模式",
    ],
    actions: ["点星评分", "输入与字数统计", "提交/关闭（点遮罩、Esc）"],
  },
  {
    id: "09",
    name: "更多展示 Menu",
    scope: "TitleBar 右侧「更多」菜单",
    screen: "detail-info",
    shots: ["default-light-phone-info"],
    rules: [
      "白卡 208 宽、内边距 8、圆角 r/l2、0.6 line/4 描边、bg/base/3 + shadow-card",
      "条目 40 高：图标槽 40（图标 22）+ 文本 16/22；按压/悬停为 r/m3 + fill/element_3",
      "菜单盖住「更多」按钮：顶边比按钮高 4dp、右边缘外扩 6dp，左右至少 8dp 边距",
      "开场动画：右上角 origin，opacity 0 + scale .9 → 1，150ms",
    ],
    actions: ["点更多开/关", "点条目关闭", "点卡外/Esc 关闭"],
  },
  {
    id: "10",
    name: "顶部/底部 ScrollOverlay + TitleBar 名称渐显",
    scope: "滚动反馈层",
    screen: "detail-info",
    shots: ["default-light-phone-info", "immersive-dark-phone-info"],
    rules: [
      "遮罩档位：默认 S(96) → Segmented Tab 吸顶 M(144) → Chips 吸顶 L(200)",
      "常规用 gradient/scroll_overlay token；沉浸式用页面吸色重新组渐变",
      "吸顶条（Tab / Chips）压在遮罩之上，但吸顶行保持透明，渐变仍从行间透出",
      "内容滚过头部后 TitleBar 渐显应用名：常规 96dp 全显，沉浸式为头图高 − 90",
      "底部遮罩到底收起；有底部操作条时由操作条遮罩承担",
    ],
    actions: ["滚动查看遮罩随吸顶切换、名称渐显"],
  },
  {
    id: "11",
    name: "推荐 Tab 卡片填充规则",
    scope: "详情-推荐",
    screen: "detail-recommend",
    shots: ["default-light-phone-recommend", "immersive-dark-pad-portrait-recommend"],
    rules: [
      "模块顺序：大家都在用（应用集）→ 生活购物必装 → 出行购物精选 → 影音社交优选",
      "应用集/榜单卡的数据来自应用池，按带顺序分配取数起点，同屏内不重复",
      "Pad 横屏榜单卡与信息条同宽规则；沉浸式按钮外观为白色",
    ],
    actions: ["点击应用/榜单行进详情"],
  },
  {
    id: "12",
    name: "详情 Tab 底部卡片填充规则",
    scope: "详情-底部小编推荐 + 继续探索",
    screen: "detail-info",
    shots: ["default-light-phone-info", "immersive-dark-phone-info"],
    rules: [
      "小编推荐（featureCard）封面与详情头图同源：从精选卡进入时复用卡片封面",
      "继续探索榜单卡固定取应用池后续段落，卡片组封面按 banner 库顺延",
      "沉浸式下这两组按钮为白色外观，其余尺寸/圆角不变",
    ],
    actions: ["点击小编推荐卡 / 榜单行进入对应页面"],
  },
];

const copy = (from, to) => { fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to); };
/* 与 2026-10-28 首版一致：目录名把 / 与空格折成 -。 */
const dirName = (m) => `${m.id}-${m.name.replace(/[\/\s]+/g, "-")}`;
/* macOS 自带 zip 不写 UTF-8 标志位，中文目录名在 Windows 上会乱码；
   改用 Python zipfile（非 ASCII 名称自动置 0x800 标志）。 */
const zipDir = (srcDir, outZip, arcRoot) => {
  const code = [
    "import os, sys, zipfile",
    "src, out, root = sys.argv[1], sys.argv[2], sys.argv[3]",
    "with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED, compresslevel=6) as z:",
    "    for base, dirs, files in os.walk(src):",
    "        rel = os.path.relpath(base, src)",
    "        if rel != '.': z.write(base, os.path.join(root, rel))",
    "        for f in sorted(files):",
    "            p = os.path.join(base, f)",
    "            z.write(p, os.path.join(root, rel, f) if rel != '.' else os.path.join(root, f))",
  ].join("\n");
  execFileSync("python3", ["-c", code, srcDir, outZip, arcRoot]);
};
const shotFile = (key) => {
  const u = unlisted.find(([k]) => k === key);
  if (u) return path.join(unlistedDir, u[1]);
  return path.join(shotsDir, key + ".png");
};

fs.rmSync(root, { recursive: true, force: true });
for (const d of ["modules", "pages/screenshots", "tokens", "docs", "zips"]) fs.mkdirSync(path.join(root, d), { recursive: true });
copy(path.join(projectRoot, "generated", "tokens.css"), path.join(root, "tokens", "tokens.css"));

const pageShots = fs.readdirSync(shotsDir).filter((n) => n.endsWith(".png")).sort();
for (const n of pageShots) copy(path.join(shotsDir, n), path.join(root, "pages", "screenshots", n));

for (const m of modules) {
  const dir = path.join(root, "modules", dirName(m));
  fs.mkdirSync(path.join(dir, "screenshots"), { recursive: true });
  const shots = [];
  for (const key of m.shots) {
    const src = shotFile(key);
    if (!fs.existsSync(src)) { console.warn("missing shot", key); continue; }
    const name = `${m.id}-${key}.png`;
    copy(src, path.join(dir, "screenshots", name));
    shots.push("screenshots/" + name);
  }
  const spec = {
    id: m.id,
    name: m.name,
    scope: m.scope,
    frames: ["phone 360x800", "pad-portrait 800x1280", "pad-landscape 1280x800"],
    themes: ["light", "dark"],
    rules: m.rules,
    unlistedRules: m.unlistedRules || [],
    interactions: m.actions,
    demo: demo("phone", m.screen, "light"),
    screenshots: shots,
  };
  fs.writeFileSync(path.join(dir, "spec.json"), JSON.stringify(spec, null, 2) + "\n");
  const lines = [`# ${m.id} ${m.name}`, "", m.scope, "", "## 规则", ...m.rules.map((r) => "- " + r)];
  if (m.unlistedRules?.length) {
    lines.push("", "## 不在架详情（第三种形态）", ...m.unlistedRules.map((r) => "- " + r));
  }
  lines.push("", "## 交互", ...m.actions.map((a) => "- " + a));
  lines.push("", "## Demo", "- " + spec.demo);
  if (shots.length) lines.push("", "## 截图", ...shots.map((s) => "- " + s));
  fs.writeFileSync(path.join(dir, "README.md"), lines.join("\n") + "\n");
}

const gallery = pageShots.map((n) => (`      <figure><img src="screenshots/${n}" alt="${n}"><figcaption>${n.replace(/\.png$/, "")}</figcaption></figure>`)).join("\n");
fs.writeFileSync(path.join(root, "pages", "index.html"), `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><title>详情页 · 完整页面截图</title>
<style>body{margin:0;padding:24px;background:#f7f8f9;font-family:-apple-system,"PingFang SC",sans-serif;color:#191919}h1{font-size:20px;margin:0 0 6px}p{color:#5b625d;margin:0 0 20px}.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:16px}figure{margin:0;background:#fff;border-radius:12px;padding:8px}img{width:100%;height:auto;border-radius:8px;display:block}figcaption{font-size:12px;color:#5b625d;margin-top:6px}</style></head>
<body><h1>详情页完整 Demo</h1><p>常规 / 沉浸 × 浅色 / 深色 × Phone / Pad 竖屏 / Pad 横屏 × 详情 / 评论 / 推荐，共 ${pageShots.length} 张静态截图。</p><div class="grid">
${gallery}
</div></body></html>
`);

fs.writeFileSync(path.join(root, "docs", "UNLISTED_DETAIL.md"), `# 不在架详情（第三种形态）覆盖范围

| 模块 | 覆盖内容 |
| --- | --- |
| 01 常规模式头部组 | 无 tagline；两个 Tag（推广 / 来源：应用宝）；3 格信息条；Pad 横屏收成 360 宽贴右 |
| 02 沉浸式头部组 | 同一套头部规则用于沉浸式；文字与分割线 text/1 |
| 03 截图-视频素材 | 单个视频改 16:9 单容器（Phone 328 / Pad 竖 740 / Pad 横铺满），9:16 素材居中 |

其它模块（04–12）规则不变。

## 判定条件

- 入口：pickDetailRoot() 三选一（常规 / 沉浸式 / 不在架）。
- 头部：无一句话描述，Tag 固定两个。
- 信息条：评分 / 安装次数 / 大小。
- 素材：仅「单个视频」用 16:9 单容器；视频+多图、纯多图仍走多卡横滑。
`);
fs.writeFileSync(path.join(root, "docs", "MODULE_INDEX.md"),
  "# 模块索引\n\n" + modules.map((m) => `- ${m.id} ${m.name} — ${m.scope}`).join("\n") + "\n");

fs.writeFileSync(path.join(root, "ADAPTATION_RULES.md"), `# 适配规则

- 颜色 / 间距 / 圆角 / 字号全部取 tokens/tokens.css，不写死。
- 画板：Phone 360×800、Pad 竖屏 800×1280、Pad 横屏 1280×800。
- 吸顶：Segmented Tab（56dp）吸在 TitleBar 下；评论 Chips 吸在 Tab 下；吸顶行保持透明，压在顶部 ScrollOverlay 之上，遮罩渐变照常从行间透出。
- 遮罩档位：默认 S(96) → Tab 吸顶 M(144) → Chips 吸顶 L(200)。
- 不在架详情只影响 01–03 三个模块，详见 docs/UNLISTED_DETAIL.md。
`);
fs.writeFileSync(path.join(root, "CHANGELOG.md"), `# CHANGELOG

## 2026-10-29
- 按 12 个模块整体打包；01–03 补充不在架详情规则与新截图。
- 同步吸顶条新行为：整行透明、压在 ScrollOverlay 之上，遮罩渐变保留。
`);
fs.writeFileSync(path.join(root, "README.md"), `# 联想 Android 3.0 · 详情页交付包（12 个模块）

按研发清单拆成 12 个模块（原清单「第八块」重复，按出现顺序编为 01–12）。

## 目录

- \`modules/01..12\`：每块的 \`spec.json\`、\`README.md\`、\`screenshots/\`
- \`pages/screenshots\`：${pageShots.length} 张整页截图；\`pages/index.html\` 可双击查看
- \`tokens/tokens.css\`：全站 design token
- \`docs/\`：不在架详情覆盖范围、模块索引
- \`zips/\`：每块一个压缩包

## 模块清单

${modules.map((m) => `- ${m.id} ${m.name} — ${m.scope}`).join("\n")}

## 不在架详情

第 01、02、03 块包含不在架详情规则：头部无 tagline、两个 Tag、3 格信息条；单个视频用 16:9 单容器。详见 \`docs/UNLISTED_DETAIL.md\`。

## 线上 Demo

- 常规 · Phone 详情：${demo("phone", "detail-info")}
- 沉浸式 · Phone 详情：${demo("phone", "detail-immersive-info")}
- 不在架 · Phone 详情：${demo("phone", "detail-unlisted-info")}
- Pad 竖屏 评论：${demo("pad-portrait", "detail-reviews")}
`);

/* 每块一个 zip（在 zips/ 内，保留模块目录层级）。 */
for (const m of modules) {
  const dir = dirName(m);
  zipDir(path.join(root, "modules", dir), path.join(root, "zips", dir + ".zip"), dir);
}

/* 清单在 zip 之前生成，最后一个写。 */
const walk = (dir, rel) => {
  let files = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const r = rel ? rel + "/" + e.name : e.name;
    if (e.isDirectory()) files = files.concat(walk(full, r));
    else files.push({ path: r, bytes: fs.statSync(full).size });
  }
  return files;
};
fs.writeFileSync(path.join(root, "DELIVERY_MANIFEST.json"), JSON.stringify({ generatedAt: new Date().toISOString(), modules: modules.map((m) => ({ id: m.id, name: m.name })), files: walk(root, "") }, null, 2) + "\n");

zipDir(root, root + ".zip", path.basename(root));
console.log("built", root, "modules", modules.length, "pageShots", pageShots.length);
