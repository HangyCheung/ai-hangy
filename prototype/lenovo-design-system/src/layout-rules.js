import { assetUrl } from "./asset-url.js";
import { MODULE_GROUP_IDS } from "./module-groups.js";
import { BANNER_COVERS } from "./banner-covers.js";

/* 真机预览 · 版式意图与槽位的唯一来源
 *
 * 这里只放「数据」，不放 JSX、不写样式值：
 *   - FRAMES      三个画板的尺寸与设备类型（Phone / Pad 共享同一套组件，只换规则）
 *   - SHELL       壳层高度与内边距，值一律写成 design token 名，构建期 / CSS 解析
 *   - GRID        应用网格列数与间距的 token 名（Phone / Pad 两套变量并存，见 generated/tokens.css）
 *   - MOTION      动效档位（时长 + 缓动），由 device-preview.css 读同一份数据落地
 *   - SECTIONS    屏数据允许出现的槽位白名单 + 每个槽位消费哪些站点组件 key
 *   - DEGRADED    站点暂缺的槽位（键盘 / Sheet / 详情页 hero），必须在屏数据里显式标注
 *
 * 硬约束（对应 AGENTS.md「组件变量必须来自本站」）：
 *   1. 屏数据只能引用 SECTIONS 里的 type，SECTIONS 又只能引用 component-registry.js 已登记的 key；
 *      引用未登记 key，构建期直接失败。
 *   2. Phone / Pad 差异只允许通过这里的 kind 分流，屏数据不得手抄间距 / 颜色 / 圆角 / 字重。
 *   3. 任何 DEGRADED 槽位，屏数据必须带 degraded: true + note，漏标构建期失败。
 */

// ---- 画板 ----
export const FRAMES = [
  { id: "phone", label: "Phone", kind: "phone", width: 360, height: 800, orientation: "portrait" },
  { id: "pad-portrait", label: "Pad 竖屏", kind: "pad", width: 800, height: 1280, orientation: "portrait" },
  { id: "pad-landscape", label: "Pad 横屏", kind: "pad", width: 1280, height: 800, orientation: "landscape" },
];

export const frameById = (id) => FRAMES.find((frame) => frame.id === id);

/* ---- 小编推荐二级详情 · Pad 平铺 ----
 * 横屏图片区 / 内容区各占 50%；竖屏图片区 40%、内容区 60%。
 * 内容轨道最大展示宽度统一 560dp，剩余空间只作为版心两侧留白。
 */
export const EDITOR_DETAIL_LAYOUT = {
  padContentMaxWidth: 560,
  heroRatio: {
    "pad-portrait": 0.4,
    "pad-landscape": 0.5,
  },
};

/* ---- Pad 横屏 · 应用详情主从分屏 ----
 * 只在可用宽度达到最小 Pad 档时启用。左栏保持上下文列表，右栏展示应用详情；
 * 两栏都按自身宽度选择组件版式，不能沿用外层 1280dp 的 Pad 横屏版式。
 *
 * 触发页面的唯一来源见 PAD_SPLIT_SOURCE_IDS：
 * - 探索、搜索结果、排行、精选、游戏、学习、我的；
 * - 我的下载 / 更新 / 安装记录，以及应用列表二级页。
 * 分类、搜索联想 / 热搜、秒玩和小编详情不进入主从分屏。
 */
export const PAD_SPLIT = {
  minWindowWidth: 1080,
  padStandardMinWidth: 600,
  masterRatio: 0.5,
  detailRatio: 0.5,
};

export const PAD_SPLIT_SOURCE_IDS = new Set([
  "explore",
  "search-result",
  "ranking",
  "featured",
  "game",
  "study",
  "mine",
  "downloads",
  "updates",
  "ignored-updates",
  "install-history",
  "shelf-more",
]);

export const canUsePadSplitViewport = (frameId) => {
  const frame = frameById(frameId);
  return Boolean(
    frame
    && frame.kind === "pad"
    && frame.orientation === "landscape"
    && frame.width >= PAD_SPLIT.minWindowWidth,
  );
};

export const canUsePadSplit = (frameId, sourceId) => (
  canUsePadSplitViewport(frameId) && PAD_SPLIT_SOURCE_IDS.has(sourceId)
);

/* Phone 确认 / 提示类底部弹窗：总高含 Home Indicator，按内容自适应，上限为画板的 60%。 */
export const PHONE_POPUP_MAX_HEIGHT_RATIO = 0.6;
export const PAD_UPDATE_POPUP_MAX_HEIGHT_RATIO = 0.8;

/* 新功能提醒卡的设计宽度（Figma 6664:237618），窄画板按可用空间收窄。 */
export const DETAIL_NOTICE_WIDTH = 258;

/* 装机必备头图的画布和插画原稿边界（Figma 2263:47172）。 */
export const INSTALL_HERO = { height: 152, fadeTop: 103, lightWidth: 360, artWidth: 159, artHeight: 87, artTop: 38 };

/* 好久不见头图的插画裁切和各画板应用列数（Figma 6688:253901 等）。 */
export const RETURNING_HERO_ART = { width: 84, top: 10, shadowX: 25, shadowY: 109.5,
  right: { phone: 35, "pad-portrait": 55.5, "pad-landscape": 55 } };
export const RETURNING_APP_COLUMNS = { phone: 4, "pad-portrait": 6, "pad-landscape": 12 };

/* 装机必备底栏主按钮宽度，Phone / Pad 同规格（Figma 2263:47823）。 */
export const WELCOME_INSTALL_BUTTON_WIDTH = 209;

/* ---- 搜索键盘（三画板） ----
 * 直接复用「详情 · 写评论」的键盘截图，不再自绘键位。
 * 图片原始尺寸：Phone 362×294、Pad 竖屏 800×435、Pad 横屏 1280×249；
 * 高度同时用于搜索页滚动容器的收尾内距，保证末条内容能滚到键盘上方。 */
export const SEARCH_KEYBOARD = {
  phone: { src: "/placeholders/keyboard-phone.png", height: 294 },
  "pad-portrait": { src: "/placeholders/keyboard-pad.png", height: 435 },
  "pad-landscape": { src: "/placeholders/keyboard-pad-landscape.png", height: 249 },
};

/* 搜索中的联想列表条数：Phone 与 Pad 横屏浮窗 3 条，Pad 竖屏 6 条。 */
export const SEARCH_SUGGEST_COUNTS = {
  phone: 3,
  "pad-portrait": 6,
  "pad-landscape": 3,
};

/* 搜索中列表的列数：Phone / Pad 横屏浮窗 1 列，Pad 竖屏 2 列。 */
export const SEARCH_SUGGEST_COLUMNS = {
  phone: 1,
  "pad-portrait": 2,
  "pad-landscape": 1,
};

/* 搜索结果列表列数：Phone 1 列、Pad 竖屏 2 列、Pad 横屏 3 列。 */
export const SEARCH_RESULT_COLUMNS = {
  phone: 1,
  "pad-portrait": 2,
  "pad-landscape": 3,
};
export const SEARCH_RESULT_EMPTY_WIDTH = 300; // Figma 6732:172329 · EmptyState 文案宽度

/* ---- 搜索浮窗（Pad 横屏） ----
 * Figma 4945:160489：顶栏 0/0 1280×86；浮窗 y=94、宽 400（右、下各留 30，宽按本轮定稿）；
 * 输入法 0/551 1280×249。顶栏 86 由「状态栏 + Pad 顶栏 56」实测得到，
 * 浮窗顶部 = 顶栏 + size_8，在 CSS 里用 --dp-inset-top 推。
 *
 * 高度不写死，只给上、下两端的定位，由可用高度推出：
 *   浮窗高 = 画板高 − (壳层高 + size_8) − 屏幕边距 30
 * 1280×800 画板上 = 800 − 94 − 30 = 676，与 Figma 一致；屏幕变矮时自动收矮，
 * 不再按 676 硬撑到屏幕外（8 寸 1280×800 板在 1.125 密度下只有约 712dp 高）。
 * 400 / 30 / 249 现有 token 无对应档位，作为版式规则登记在这里，不散落到 CSS。
 * 只有搜索前 / 搜索中输入这两屏用浮窗；搜索结果仍是整屏。 */
export const SEARCH_FLOAT = {
  width: 400,
  /* 右侧与底部同值：Figma 浮窗右侧、下方各留 30。底部这一份由 CSS 作为
     浮窗下沿的锚点（bottom），不再参与高度计算。 */
  inset: 30,
  keyboardHeight: SEARCH_KEYBOARD["pad-landscape"].height,
};

/* ---- 壳层 ----
 * 壳层尺寸不在这里写数字，也不自造 token，而是指到「组件交付物的 spec.json」的变体名：
 *   generated/packages/<组件>/spec.json → variants: [{ name, width, height, resource }]
 * 这份 spec 由 build-tokens.mjs 从同一份组件登记数据生成，组件页、下载包、真机预览
 * 因此读的是同一处尺寸定义 —— 组件改了尺寸，真机预览构建期跟着变。
 * 解析函数见 resolveShell()，构建期调用；这里只声明「哪个壳层用哪个组件的哪个变体」。 */
export const SHELL = {
  statusBar: { component: "system", variant: "Status Bar" },
  homeIndicator: { component: "system", variant: "Home Indicator" },
  // 顶栏：Phone 56 / Pad 86
  titleBar: { component: "title-bar-secondary", variant: { phone: "Phone", pad: "Pad" } },
  // 二级 Tab 行：Text Tab 48；Pad 排行用 Segmented Tab 56
  tabRow: { component: "tabs", variant: "Text Tab / 4" },
  segmentedTab: { component: "tabs", variant: "Segmented Tab / 3" },
  /* 分类页的 Chip 行：Chips Tab S Responsive（组件自带展开 / 收起）。
     左侧 Sidebar 是独立组件（Figma 269:59337 / 316:108416），见 SIDEBAR_COLUMNS。 */
  chipsTab: { component: "tabs", variant: "Chips Tab S Responsive（组件内展开 / 收起）" },
  /* 分类页左侧 Sidebar：Phone 固定 88dp；Pad 宽为屏宽 1/6。 */
  sidebar: { component: "sidebar", variant: { phone: "Phone", pad: "Pad" } },
  /* 网格标签：独立交付包 grid-tab（不在 tabs 包内），Phone 360×40 / Pad 800×40。 */
  gridTab: { component: "grid-tab", variant: { phone: "Phone", pad: "Pad" } },
  // 底部导航 / 底部操作条（互斥，不得同时出现）
  bottomNav: { component: "bottom-navigation", variant: { phone: "Phone", pad: "Pad" } },
  bottomAction: { component: "bottom-action-bar", variant: "数量=1" },
  // 搜索框：Resting 288 × 40；Pad 点击搜索后在浮窗里缓展到 344
  searchField: { component: "search", variant: "Resting" },
  // 屏幕安全边距 / 列表间距：这两项站点本来就有响应式 token
  screenMargin: {
    phone: "--android-spacing-screen-margin-phone",
    pad: "--android-spacing-screen-margin-pad",
  },
  listItemGap: {
    phone: "--android-spacing-list-item-gap-phone",
    pad: "--android-spacing-list-item-gap-pad",
  },
};

/* 机身自带的壳层：Home Indicator 是机身上的一块，不随屏内容有无而消失。
   屏数据没写这个小节时按这里兜底；要显式关掉的屏写 homeIndicator: false 覆盖。
   （Status Bar 不在此列：它仍按屏声明，因为个别屏的内容会顶到状态栏。） */
export const ALWAYS_SHELL = { homeIndicator: true };

/* 从生成的组件 spec 里解析出壳层尺寸。
 * specs: { [componentKey]: { variants: [{ name, width, height }] } }
 * 返回 { statusBar: {w,h}, titleBar: {w,h}, ... }，缺失的条目返回 null 并收集到 missing。 */
export const resolveShell = (kind, specs) => {
  const height = {};
  const missing = [];
  const pick = (entry, variant) => {
    const spec = specs?.[entry.component];
    if (!spec) {
      missing.push(`${entry.component} spec 缺失`);
      return null;
    }
    const wanted = typeof variant === "string" ? variant : variant[kind];
    const found =
      (spec.variants || []).find((item) => item.name === wanted) ||
      (spec.variants || []).find((item) => item.name === variant);
    if (!found) {
      missing.push(`${entry.component} 缺少变体 ${wanted}`);
      return null;
    }
    return { width: found.width, height: found.height };
  };
  for (const key of Object.keys(SHELL)) {
    const entry = SHELL[key];
    if (!entry.component) continue; // screenMargin / listItemGap 是纯 token 名，不进 spec 解析
    const resolved = pick(entry, entry.variant);
    if (resolved) height[key] = resolved;
  }
  return { metrics: height, missing };
};

// ---- 应用网格 ----

/* 数据池归一 · 全流程唯一一处
 * Apple 原始记录里图标字段叫 iconLocal（本地图标路径），而且记录没有 id（只有 appId / bundleId）。
 * 真机预览有三条读取路径：站点页面（fetch）、Node SSR 生成器、构建期校验脚本。
 * 字段只在这里归一，三条路径都调它，避免各写一份跑出
 * 「图标全一样」「React key 全是 undefined 导致节点错位」这类偏差。
 * 纯函数，不依赖 React 与 DOM，因此 Node 侧可以直接 import。 */
export const normalizePool = (records) =>
  (Array.isArray(records) ? records : []).map((record) => ({
    ...record,
    id: record.id || record.appId || record.bundleId || record.name,
    iconUrl:
      record.iconUrl || record.iconLocal
        ? assetUrl(record.iconUrl || record.iconLocal)
        : "",
  }));

/* 站点卡片组（RankingCardGroup）的记录契约：{packageName, appName, description, iconUrl}。 */
export const toRankedRecord = (app) => ({
  packageName: app?.appId || app?.bundleId || app?.name || "",
  appName: app?.name || "",
  description: String(app?.description || app?.tagline || "").split("\n")[0].trim(),
  iconUrl: app?.iconUrl || "",
});

export const GRID = {
  phone: { columns: 4, itemPaddingToken: "--android-spacing-app-item-padding-phone", gridPaddingToken: "--android-spacing-app-grid-padding-phone" },
  pad: { columns: 6, itemPaddingToken: "--android-spacing-app-item-padding-pad", gridPaddingToken: "--android-spacing-app-grid-padding-pad" },
};

// ---- 动效（决策 5：按 Material 3 / Android 3.0 默认）----
/* 内容区分栏：产品框架里，Pad 与 Phone 的一级页都是「整屏单列、内容自上而下堆叠」，
 * 段落内部再分栏（应用宫格走 GRID 的列数、应用行走 ROW_COLUMNS 的列数、
 * 卡片瀑布走 CARD_GRID_COLUMNS 的列数）。屏数据可以用 columns 覆盖默认值
 * （目前只有「我的」Pad 稿把两列卡片对画成整屏两栏）。
 * 列数只在这一处与屏数据里声明，device-preview.jsx 把它写成 --dp-cols 交给 CSS，
 * CSS 里不出现字面列数，改规则只改这里。 */
export const FRAME_COLUMNS = {
  phone: 1,
  "pad-portrait": 1,
  "pad-landscape": 1,
};

/* 应用行在「整屏单列」的 Pad 屏里仍按多列排：Figma Pad 排行稿是整宽三列行列表，
   Pad 竖屏两列。列数只在这里声明，device-preview.jsx 写成 --dp-rows-columns，
   CSS 里不出现字面列数。 */
export const ROW_COLUMNS = {
  phone: 1,
  "pad-portrait": 2,
  "pad-landscape": 3,
};

/* 分类页左侧 Sidebar 的宽度分配：Phone 固定 88dp（由组件 spec 给），
   Pad 把屏宽分成 6 等份、Sidebar 占 1 份。这里写的是分母，
   device-preview.jsx 把它写成 --dp-sidebar-columns，CSS 里不出现字面列数。
   右侧应用列表的列数另由 CATEGORY_LIST_COLUMNS 决定，两者互不混用。 */
export const SIDEBAR_COLUMNS = {
  phone: 1,
  "pad-portrait": 6,
  "pad-landscape": 6,
};

/* 分类页右侧应用列表的列数：Phone 1 列、Pad 竖屏 2 列、Pad 横屏 3 列。
   行高与图标尺寸由 list-item-app 组件自身的 Phone / Pad 变体决定，
   Phone 的分类页只在 CSS 里把行高压到 72dp、图标压到 40dp（见 device-preview.css）。 */
export const CATEGORY_LIST_COLUMNS = {
  phone: 1,
  "pad-portrait": 2,
  "pad-landscape": 3,
};

/* 内容卡片（沉浸卡 / 卡片组）在一条内容带里的并列张数。
   产品框架「内容卡片」的列数：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1
   （整数部分是完全展开的张数，小数部分是「露出下一张的边」，与 Figma 稿一致）。
   带里登记 tile: true 时才按这份列数铺多张（游戏、秒玩这类「同构卡片并列」的段落），
   探索页这种「一张主视觉卡 + 其它卡片」的瀑布不登记，仍是一张。
   列数只在这里与屏数据声明，device-preview.jsx 写成 --dp-card-cols，CSS 不出现字面列数。 */
export const CARD_TILE_COLUMNS = {
  phone: 1.1,
  "pad-portrait": 2.1,
  "pad-landscape": 3.1,
};

/* 田字格卡组（v2_grid_banner）：产品框架按「0.1 露边」给出的整卡数。
   整数部分是完整展示的张数，0.1 只表示下一张卡露 screen_margin / 2 的边。
   Phone 2.1 / Pad 竖屏 4.1 / Pad 横屏 6.1。 */
export const GRID_BANNER_COLUMNS = {
  phone: 2.1,
  "pad-portrait": 4.1,
  "pad-landscape": 6.1,
};

/* 田字格卡组的固定几何：单卡 160×160dp，标题距顶 30dp，素材安全区 160×106dp。
   这些尺寸在现有 token 档位里没有对应项，统一登记在这里，CSS 通过变量读取，
   不在样式里散落字面值。 */
export const GRID_BANNER = {
  card: { width: 160, height: 160 },
  title: { insetTop: 30, insetInline: 16 },
  art: { width: 160, height: 106 },
  radius: 20,
  /* 背景取色池：functional 九个色系的 level-2，每张卡随机取两种做对角渐变。 */
  palette: [
    "--color-functional-red-2",
    "--color-functional-orange-2",
    "--color-functional-yellow-2",
    "--color-functional-green-2",
    "--color-functional-teal-2",
    "--color-functional-blue-2",
    "--color-functional-purple-2",
    "--color-functional-vividred-2",
    "--color-functional-graphite-2",
  ],
};

/* 探索页（首页探索频道）的「内容卡片瀑布」：卡片排满整行、行内宽度平分，不露边。
   列档与 band-demo/ 探索频道页面的栅格档一致：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；
   差别只在宽度 —— demo 在 3 / 7 栅格下按 2:1、3:2:2 不等分，这里按平分落地。
   带的行内张数只在这里与屏数据声明，device-preview.jsx 写成 --dp-card-cols，
   CSS 里不出现字面列数；带里登记 grid: true 走这份，登记 tile: true 仍走上面的露出轨道。 */
export const CARD_GRID_COLUMNS = {
  phone: 1,
  "pad-portrait": 2,
  "pad-landscape": 3,
};

/* 榜单卡组在真机里的横滑列数：整数部分是完全展示的卡 / 组数，
 * 小数只是设计稿的档位命名，不参与宽度折算。
 *   人气应用榜的排行卡：Phone 1.3 / Pad 竖屏 2.3 / Pad 横屏 3.3，
 *     露边 = 最小卡宽的 30%；
 *   榜单卡组的 3 行组：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1，
 *     露边取设计稿实测值：Phone 20 / Pad 27。
 * 露边量写在 device-preview.css，列数只在这里与屏数据声明。 */
export const RANKING_CARD_COLUMNS = {
  phone: 1.3,
  "pad-portrait": 2.3,
  "pad-landscape": 3.3,
};

/* 排行卡的卡宽与露边统一取整数：
   露边口径仍按最小卡宽的 30%（78.3dp）预留，但落在具体档位时取整，
   避免交付规则里出现 108.31 这类小数。
   Phone 261 / 露 75；Pad 竖屏 315 / 露 108；Pad 横屏 365 / 露 107。 */
export const RANKING_CARD_WIDTHS = {
  phone: 261,
  "pad-portrait": 315,
  "pad-landscape": 365,
};

export const RANKING_THREE_COLUMNS = {
  phone: 1.1,
  "pad-portrait": 2.1,
  "pad-landscape": 3.1,
};

/* 单行应用组（榜单卡组 · 单行组、横向应用架）：一屏铺「整卡数 + 末卡露边」，
 * 整卡数必须是 4 的倍数，对应 Phone 4 / Pad 竖屏 8 / Pad 横屏 12。
 * 露边不是卡宽百分比，而是设计要求的「最后一个图标露出 Phone 8dp / Pad 15dp」，
 * 由 device-preview.css 按图标在卡内的居中偏移反算卡宽（图标露出 = screen_margin / 2，
 * Phone 16 / 2 = 8，Pad 30 / 2 = 15）。因此换屏宽时卡宽自动变化，不需要写死 82 / 94。
 * 榜单卡组单行组与横向应用架共用这一份数字，避免两处规则各自演化。 */
const SINGLE_GROUP_COLUMN_UNIT = 4;
const singleGroupColumns = (multiple) => SINGLE_GROUP_COLUMN_UNIT * multiple;

export const APP_COLLECTION_COLUMNS = {
  phone: singleGroupColumns(1),
  "pad-portrait": singleGroupColumns(2),
  "pad-landscape": singleGroupColumns(3),
};

/* 数据侧：末卡要露出图标，记录数必须比整卡数多一张。 */
export const APP_COLLECTION_EXTRA = 1;

/* 保留榜单卡组既有导出名，值来自同一份常量。 */
export const RANKING_SINGLE_COLUMNS = APP_COLLECTION_COLUMNS;
export const RANKING_SINGLE_EXTRA = APP_COLLECTION_EXTRA;

/* 嵌入屏：个别屏的内容区整体由「做好的独立页面」提供（目前只有探索屏，
   用本仓库 band-demo/ 的探索频道页面）。屏数据只写 id，
   产物路径与说明登记在这里，device-preview.jsx 据此渲染 iframe ——
   不做第二份实现，band demo 一改、重建产物，真机预览的探索频道就跟着变。
   路径是站点根下的绝对路径：dev 由 vite 的 public 目录提供
   （public/band-demo 是 npm run build:band-demo 从 band-demo/ 构建出的产物），
   构建后产物同样落在根下。 */
export const EMBEDS = {
  "band-demo": {
    /* 用带尾斜杠的目录地址：托管方会把 .../band-demo/index.html 302 到无参地址，
       而 .../band-demo/ 会直接返回入口并保留 ?embed=1。构建后由
       scripts/fix-band-demo-entry.mjs 把入口里的相对资源补上 band-demo/ 前缀，
       以适应该目录页被注入根级 <base> 的情况。 */
    src: "/band-demo/",
    /* dev 下 Vite 对目录地址走 SPA 回退，会把站点首页塞进 iframe（探索内容表现为空）；
       直接指向 index.html 才命中 public/band-demo。线上反过来：目录地址会保留
       ?embed=1，而 /index.html 会被托管方 302 掉查询参数。 */
    devSrc: "/band-demo/index.html",
    title: "探索 · Band Demo",
  },
};

/* 嵌入屏内容与壳层之间的间距：探索频道首行上方保留 8dp（与精选页 featureCard 的
   模块上内距同源）。这段留白计入 iframe 的壳层留白，由嵌入页自己补，
   不能挂在 iframe 元素的内边距上 —— 那会让嵌入页视口比整机矮 8dp，
   卡内展开的整屏遮罩（position: fixed; inset: 0）就盖不满机身顶端。 */
export const EMBED_CONTENT_GAP = "--android-spacing-list-item-padding-phone";

/* 内容区滚动收尾留白：最后一条内容到底部壳层（底部导航 / 操作条 / 屏幕底边）
   至少留 h/l1 48dp。嵌入屏的这段空间由 iframe 自己补，宿主把 px 值加进
   insetBottom 传过去；非嵌入屏由 device-preview.css 直接取同一个 token。 */
export const CONTENT_TAIL_GAP = "--android-h-l1";

export const MOTION = {
  fast: { duration: 150, easing: "cubic-bezier(0.2, 0, 0, 1)", use: "按压态 / 指示器 / 淡入淡出" },
  press: { duration: 250, easing: "cubic-bezier(0.2, 0, 0, 1)", use: "单应用横滑卡 / 3行横滑行按压" },
  overlay: { duration: 80, easing: "linear", use: "ScrollOverlay 跟手渐显" },
  base: { duration: 250, easing: "cubic-bezier(0.2, 0, 0, 1)", use: "页面内转场 / Tab 切换" },
  enter: { duration: 400, easing: "cubic-bezier(0.33, 0, 0.67, 1)", use: "整屏页面进入 / 频道切换淡入" },
  slow: { duration: 400, easing: "cubic-bezier(0.2, 0, 0, 1)", use: "全屏转场 / Sheet 弹出" },
  exit: { duration: 250, easing: "cubic-bezier(0.4, 0, 1, 1)", use: "退出" },
};

/* Loading 是持续循环，不属于页面转场档位。EmptyState、PullToRefresh 与
   上滑加载共用这一份时长和线性节奏，避免各自在 CSS / Android XML 写数字。 */
export const LOADING_MOTION = {
  duration: 900,
  easing: "linear",
  rotation: 360,
};

/* ---- 机身（真机场景的外壳） ----
 * 机身不是设计系统组件，它只是「把屏幕放进一个像真机的框里」的展示外壳，
 * 因此不占 token，直接给展示用的设计值（px）：外框厚度 Phone / Pad 统一 12，
 * 机身外圆角 Phone 52 / Pad 32。页面层乘舞台缩放后写进 CSS 变量，CSS 里不出现字面尺寸。 */
export const DEVICE_CHROME = {
  bezel: 12, // 外框厚度（设计值，Phone / Pad 一致）
  radius: { phone: 52, pad: 32 }, // 机身外圆角（设计值）
  screenInset: { phone: 0.005, pad: 0 }, // 屏幕相对边框的内缩，避免圆角处露边
};

/* ---- 沉浸式详情（Figma 5587:262637） ----
 * 头图是页面模板层，不属于组件页的模块编号体系：
 *   - Phone / Pad 竖屏：设计输出 1080×810（4:3），高度取屏幕高的 2/5
 *     （Phone 800 × 2/5 = 320，Pad 竖屏 1280 × 2/5 = 512），按宽度铺满后居中裁切；
 *   - Pad 横屏：设计输出 2560×540（约 4.74:1），详情内固定 270 高
 *     （1280 宽 ÷ 4.74 正好 270），左右平铺、上下裁切。
 * 内容区从「头图高度 − 90」起，头部图标因此压在头图下沿。
 * 这些是设计稿给定的版式值，集中登记在这里，CSS 不散落像素。 */
export const IMMERSIVE_DETAIL = {
  /* ratio = 设计输出宽高比；heightRatio = 占屏幕高的比例（竖屏用）。
     两者只保留一个生效：竖屏走 heightRatio，横屏走固定 height。 */
  hero: {
    phone: { ratio: 1080 / 810, heightRatio: 2 / 5 },
    "pad-portrait": { ratio: 1080 / 810, heightRatio: 2 / 5 },
    "pad-landscape": { ratio: 2560 / 540, height: 270 },
  },
  /* 头图素材池按画板比例分开：
     - 竖屏（portrait）用 16:9 常规封面 + 设计稿原图，显示框 1.125 / 1.56，
       裁切量可以接受；
     - 横屏（landscape）显示框 4.74:1，16:9 源图要丢掉 62.5% 的高度，
       构图基本报废，所以单独用按 2560×540 预裁的素材池
       （scripts/build-immersive-landscape-heroes.py 生成，与 regular 同名）。
     两池都按 appId 稳定散列选取，同一款应用在同一画板保持同一张图。 */
  heroPool: {
    portrait: ["/immersive/hero-wide.png", ...BANNER_COVERS.regular],
    landscape: [
      "/immersive/hero-wide.png",
      ...BANNER_COVERS.regular.map((path) => path.replace("/banner/", "/immersive/landscape/")),
    ],
  },
  headerOverlap: 90,
};

/* 头图素材池：按画板方向取池，横竖屏不混用。 */
export const immersiveHeroPool = (frameId) =>
  IMMERSIVE_DETAIL.heroPool[frameId === "pad-landscape" ? "landscape" : "portrait"];

/* 头图显示高度：竖屏按屏幕高比例推，横屏直接取登记值。
   画板高度来自 FRAMES，不在这里另写一套屏幕尺寸。 */
export const immersiveHeroHeight = (frameId, frameHeight) => {
  const spec = IMMERSIVE_DETAIL.hero[frameId] || IMMERSIVE_DETAIL.hero.phone;
  if (spec.height) return spec.height;
  return Math.round((Number(frameHeight) || 0) * (spec.heightRatio || 0));
};

/* ---- 写评论弹层（Figma 5735:175935 评论弹窗） ----
 * Phone 360×448、Pad 552×456；弹窗下方接键盘占位图（Phone 362×294、
 * Pad 竖屏 800×435、Pad 横屏 1280×249），Pad 上弹窗与键盘间距 30dp。
 * Phone 提交按钮宽 320dp；Pad 提交按钮铺满操作区。 */
export const WRITE_REVIEW = {
  phone: { width: 360, height: 448 },
  pad: { width: 552, height: 456 },
  /* 输入卡固定高度（Figma 评论弹窗）；其它部分由 token 组合。 */
  fieldHeight: 216,
  submitWidth: 320,
  keyboardGap: 30,
};

// ---- 槽位白名单：每个槽位消费哪些站点组件 key ----
// 组件 key 必须出现在 component-registry.js 的 componentNumbers 里，构建期校验。
export const SECTIONS = {
  statusBar: { components: ["system"] },
  homeIndicator: { components: ["system"] },
  /* 壳层：顶栏在站点里是 title-bar-secondary 组件（搜索框部分属于 search 组件）。 */
  titleBar: { components: ["title-bar-secondary", "search"] },
  tabs: { components: ["tabs"] },
  segmentedTab: { components: ["tabs"] },
  chipsTab: { components: ["tabs"] },
  /* Grid Tab 与 Chips Tab 都是 Tab 组件的变体（registry 的 tabs 下含 Chips / Segmented / Grid），
     这里引用同一个组件 key，不新增组件。 */
  gridTab: { components: ["tabs"] },
  /* 田字格卡组：SectionTitleBar 标题 + 田字格卡横滑组。卡片由 CardGroupGridBanner
     组件本体承担，素材走 accessory-image 的图片槽位，不新增第二种图片组件。 */
  gridBanner: { components: ["card-groups", "accessory-image", "list-section-title-bar"] },
  bottomNav: { components: ["bottom-navigation"] },
  bottomAction: { components: ["bottom-action-bar", "button"] },
  /* 内容带：全部由站点已登记组件拼接，槽位只声明「这一块用到了哪些组件」。 */
  featureCard: { components: ["card-groups", "accessory-image", "button", "player"] },
  appGrid: { components: ["list-app-collection", "list-section-title-bar"] },
  appShelf: { components: ["list-app-collection", "list-section-title-bar"] },
  /* 整宽应用行列表（App Row List，非侧滑）：一行一个应用，
     Phone 1 列 / Pad 竖屏 2 列 / Pad 横屏 3 列；行列间距 0，左右内距 4/18。
     排行与游戏排行使用该模块；与 appShelf（横向应用架）、
     appRowsThree（三行横滑组）、downloadList（下载列表）区分。 */
  appRows: { components: ["list-item-app", "list-section-title-bar"] },
  /* 三行横滑组：每列 3 条整宽 ListItemApp（Page），横滑看下一列；
     精选频道第 4 / 8 / 10 段用它，组件与行本体仍来自 list-item-app。 */
  appRowsThree: { components: ["list-item-app", "list-section-title-bar"] },
  /* 榜单卡组：站点卡片组的排行分组（单行组横滑雪道 / 3 行组 / 排行卡），
     由 CardApplicationGroups 的 ranking 分组同一份实现承担。 */
  rankingCards: {
    components: ["card-groups", "list-app-collection", "list-item-app", "list-section-title-bar"],
    /* 屏数据没写 groups 时的默认分组：首页类页面里最常见的一段单行横滑榜。 */
    groups: ["single"],
  },
  iconShelf: { components: ["accessory-image", "list-section-title-bar", "tag"] },
  /* 桌面小部件展示页仅组合已登记的图标与按钮，不新增组件或变体。 */
  desktopWidgets: { components: ["accessory-image", "button"] },
  privacyModes: { components: ["list-ite-text", "list-section-title-bar", "checkbox", "button"] },
  profileHeader: { components: ["accessory-image", "button"] },
  installHero: { components: [] },
  returningApps: { components: ["accessory-image", "checkbox", "list-section-title-bar"] },
  listText: { components: ["list-ite-text", "list-section-title-bar"] },
  /* 详情页「应用详情 / 开发者 / 类别 / 评分」信息行：站点 ListIteText 双行变体拼接，
     文本全部取被点应用的真实数据，不手抄。 */
  appInfoText: { components: ["list-ite-text", "list-section-title-bar"] },
  downloadList: { components: ["list-item-app", "button", "list-section-title-bar"] },
  screenshotCarousel: { components: ["accessory-image", "player"] },
  ratingSummary: { components: ["list-section-title-bar", "icon"] },
  /* 评论筛选：Chips Tab M 独立成行，滚动时吸附在 Segmented Tab 下方。 */
  reviewFilters: { components: ["tabs"] },
  reviewRows: { components: ["list-ite-text", "accessory-image", "icon"] },
  // 降级槽位：站点暂缺，必须显式标注，屏内渲染成带「后续会补充」的占位块。
  keyboard: { components: ["system"], degraded: true },
  sheet: { components: ["system"], degraded: true },
  /* 分类页：左侧 Sidebar（独立组件）+ 右侧 Chips Tab 与应用列表（List Item App）。 */
  categoryPage: { components: ["sidebar", "tabs", "list-item-app"] },
  quickEntryRow: { components: ["button"] },
  /* 「我的」页管理卡：两列待更新 / 下载管理，图标堆叠来自 accessory-image，角标来自 badge。 */
  statTiles: { components: ["accessory-image", "badge", "list-section-title-bar"] },
  /* 「我的」页空间管理卡：标题 + 清理插画 + 文案 + 按钮。 */
  storageCard: { components: ["list-section-title-bar", "button", "accessory-image"] },
  /* 空间管理 / 卸载管理页：存储空间用量卡片（数字 + 进度条 + 深度清理按钮）。 */
  storageUsage: { components: ["button"] },
  /* 卸载管理：带复选框的选择列表。 */
  uninstallList: { components: ["list-item-app", "checkbox", "empty-state", "button"] },
  /* 「我的」页服务入口宫格：标题 + 专用入口图标。 */
  serviceGrid: { components: ["list-section-title-bar", "icon", "badge"] },
  /* 「我的」页壁纸横滑：标题 + 壁纸封面图。 */
  wallpaperShelf: { components: ["list-section-title-bar", "accessory-image", "tag"] },
  /* 「我的」页 Pad 并排卡：只做布局拼装，左右仍复用已登记的站点模块。 */
  minePair: {
    components: [
      "accessory-image",
      "badge",
      "list-section-title-bar",
      "button",
      "icon",
    ],
  },
  detailHeader: { components: ["accessory-image"], degraded: true },
  /* 沉浸式详情头图：页面模板层的大图槽位，只消费图片本体，不新增组件。 */
  detailHero: { components: ["accessory-image"] },
  metaStats: { components: ["list-ite-text"], degraded: true },
  /* 热搜榜卡：站点已有组件（SectionTitleBar 小 + ListIteText S ×N），不是降级槽位。 */
  hotSearch: { components: ["list-section-title-bar", "list-ite-text"] },
};

export const DEGRADED = {
  keyboard: { note: "本站暂无 Keyboard 组件，屏内暂用 system 安全区高度占位。" },
  sheet: { note: "本站暂无 Sheet 弹层组件，屏内暂用页面级绝对定位层占位。" },
  detailHeader: { note: "本站暂无详情页主视觉组件，屏内暂用 accessory-image + 文本骨架占位。" },
  metaStats: { note: "本站暂无「评分 / 安装次数 / 大小 / 认证」数据行组件，屏内暂用列表行占位。" },
};

export const sectionType = (type) => SECTIONS[type];

export const isDegradedSection = (type) => Boolean(SECTIONS[type]?.degraded);

/* 内容带允许出现的字段。写错字段名（例如把 apps 写成 appFrom）时，
 * 组件会静默取到空数组、屏上少一块内容，构建期必须直接报错。 */
export const BAND_FIELDS = new Set([
  "type",
  /* 应用 11 个模块组（v2_*）与秒玩 4 个模块组（minigame_*）；见 src/module-groups.js。 */
  "moduleGroup",
  /* 内容带显式声明的组件槽位（例如分类页左轨消费 gridTab）：只用于槽位覆盖核对，
     不参与渲染，屏数据里写的是「这一带用的是哪个站点槽位」。 */
  "slot",
  "title",
  "variant",
  "mode",
  "disclosure",
  "apps",
  /* 卡片封面整体后移的轮数：用于两个共用封面库的频道错开首屏素材。 */
  "coverOffset",
  /* 单张内容卡显式指定的封面：只覆盖这一带的取图结果，不改封面库顺序。 */
  "cover",
  /* 由 planBands 分配的封面起点：同一屏每张卡顺序取不同封面。 */
  "coverFrom",
  "tag",
  /* featureCard 的图标行（沉浸卡底部的应用图标组）。 */
  "icons",
  /* featureCard 的标题区文本：kicker 为标题上一行的引导语，copy 为标题下的说明句。 */
  "kicker",
  "copy",
  /* featureCard 沉浸卡的播放按钮开关（秒玩 / 游戏页的预览卡）。 */
  "play",
  /* featureCard 底部改用「应用行」（图标 + 名称 + 说明 + 按钮）而不是标题区 + 图标行。 */
  "appRow",
  /* featureCard 常规卡的应用行语义：reservation 用 ListItemApp Page 两字段变体。 */
  "appRowMode",
  /* 两字段应用行的补充信息（游戏预约：上线时间 + 预约人数），紧跟在应用名之后。 */
  "secondaryText",
  "history",
  /* 卡片封面素材库：游戏预约段在精选页里显式使用游戏封面。 */
  "coverChannel",
  /* 应用元素的语义类型（应用 / 秒玩 / 小游戏）：只决定站点组件已有的外观分支
     （按钮文案与配色、图标圆角），不承载任何设计值。 */
  "appType",
  /* 应用行按钮的外观覆盖（目前只有秒玩沉浸卡声明白色）：只传站点按钮已有的
     appearance 取值，不新增按钮外观。 */
  "buttonAppearance",
  /* 应用行改用 50dp 紧凑图标（搜索结果 V03 / 搜索中 V05 的站点变体）。 */
  "compactIcon",
  /* 应用行第一项使用搜索结果特殊推广卡（渐变底色 + 推广前缀）。 */
  "promoted",
  /* 搜索结果下载应用后在对应行下方插入“下载这个应用的人还喜欢”卡片组。 */
  "moreLikeOnDownload",
  /* 搜索结果第二条为精准关键词命中项，名称高亮；Phone 下再挂详情素材轮播。 */
  "highlightSecond",
  "mediaSecond",
  /* 只在某一类机型出现的带（如探索页在 Pad 上比 Phone 多出的瀑布卡）。 */
  "frame",
  /* 内容卡片按 CARD_TILE_COLUMNS 铺多张（游戏 / 秒玩这类同构卡片并列的段落）。 */
  "tile",
  /* 横滑内容的最少条数：只补可滑内容，不参与列宽（列宽仍走 CARD_TILE_COLUMNS）。
     精选频道的卡片组用它保证至少 5 组可滑。 */
  "swipeMin",
  /* 探索页的卡片瀑布：卡片排满整行、行内宽度平分（列数走 CARD_GRID_COLUMNS），
     与 tile 的横滑露出轨道互斥，同一带只登记其中一个。 */
  "grid",
  /* 入口行（quickEntryRow）的文案：屏数据给文字，样式仍由站点组件决定。 */
  "entries",
  /* 分类页右侧 Chips 的筛选项，以及与 Sidebar 独立的底部入口。 */
  "filters",
  "bottomEntries",
  /* 榜单卡组这一屏出现哪几个分组（single / three / card），不写用 SECTIONS 的默认值。 */
  "groups",
  /* 排行卡内标题：设计稿榜单小卡写「热门应用」，不写沿用组件默认「榜单」。 */
  "cardTitle",
  /* 卡片封面在素材库里的整体偏移：只影响取哪一张封面图，不改版式与尺寸。
     用于让两个共用同一应用池的频道首屏不撞封面（秒玩相对游戏频道后移半轮）。 */
  "coverOffset",
  /* 小编推荐卡组逐张文案：一条带可滑多张时，每张给一条 { title, copy }，
     保证同组内主标题与副标题不重复；缺省仍回退 cardTitle / copy。 */
  "cardCopies",
  /* 应用宫格的纵排行数与横向滚动：搜索页「热搜精选」是两行应用集，
     超出屏宽后横滑，不在屏数据里写列宽。 */
  "rows",
  "scroll",
  /* 评分摘要的五档占比（5→1 星，0–1）：数据池没有逐档分布，
     页面样件需要在带里显式声明；组件本身不按总分反推。 */
  "ratios",
  /* 评论列表默认展示条数：按画板声明 Phone / Pad 竖屏 / Pad 横屏各自的条数。 */
  "limit",
  /* 段落标题档位：S 小标题（搜索页热搜精选）。 */
  "titleSize",
  /* 应用宫格里应用集的卡档位（S / M）：只传站点组件已有的 size 取值，
     不承载任何设计值。缺省 M（其余宫格沿用），搜索页热搜精选声明 S。 */
  "size",
  /* 内容组左右内距取哪一个既有 token：screen = screen_margin。 */
  "padPadding",
  /* 榜单卡多张并列时的逐卡取数：[{ title, pool, count, from, step }]，
     应用榜与游戏榜各自引用自己的数据池，文本不手抄。 */
  "cards",
  /* 「我的」壁纸横滑：屏数据给相对站点根的图片路径清单。 */
  "images",
  /* 空间管理卡的可用量 / 总量文案，以及清理按钮文案。 */
  "detail",
  "action",
  /* 管理卡角标数字：挂在 entries 项上，也允许带级声明。 */
  "badge",
  /* 服务宫格专用入口图标路径：与 entries 一一对应（不用 apps 池的 icons 字段）。 */
  "entryIcons",
  /* 「我的」页白底浮层卡片：标题与内容收进同一张卡。 */
  "panel",
  /* Pad「我的」并排卡：左右子带与配对类型。 */
  "pair",
  "left",
  "right",
  /* 空间清理存储用量：已用、总量、分类比例。 */
  "used",
  "total",
  "appRatio",
  "otherRatio",
  /* 应用列表复选框支持。 */
  "withCheckbox",
  /* 搜索结果「秒玩、游戏预约」样例：在前两条后各插入一条秒玩 / 游戏预约行，
     复用 ListItemApp Page，只切换 searchResultType 的外观分支。 */
  "showGameResults",
]);

/* 构建期 / 页面运行期共用的校验：
 *   1. 屏数据引用的槽位（壳层 key + 内容带 type）必须在 SECTIONS 白名单
 *   2. 槽位消费的组件 key 必须在已知组件 key 集合里（缺 key 直接构建失败）
 *   3. 每个降级槽位都必须在 DEGRADED 里登记说明，保证「缺组件必有提示」
 * 返回错误数组，空数组代表通过。 */
export const validateScreen = (screen, knownComponentKeys) => {
  const errors = [];
  const id = screen?.id || "?";
  if (!screen?.id) errors.push("屏数据缺少 id");
  if (!Array.isArray(screen?.bands)) errors.push(`${id}: 缺少 bands`);
  const check = (slotType, where) => {
    const spec = SECTIONS[slotType];
    if (!spec) {
      errors.push(`${id}: ${where} 未知槽位类型 ${slotType}`);
      return;
    }
    for (const key of spec.components) {
      if (knownComponentKeys && !knownComponentKeys.has(key)) {
        errors.push(`${id}: ${where} 槽位 ${slotType} 引用了未登记组件 key ${key}`);
      }
    }
    if (spec.degraded && !DEGRADED[slotType]?.note) {
      errors.push(`${id}: 降级槽位 ${slotType} 未在 DEGRADED 登记说明`);
    }
  };
  for (const key of Object.keys(screen?.shell || {})) check(key, "壳层");
  /* 主内容带、频道 Tab 内容带与屏内二级 Tab 内容带受同一份白名单约束：
     Tab 内容不是法外之地。 */
  const groups = [
    ["内容带", screen?.bands || []],
    ...Object.entries(screen?.tabBands || {}).map(([tab, list]) => [`Tab ${tab} 内容带`, list || []]),
    ...Object.entries(screen?.segmentedTabBands || {})
      .map(([tab, list]) => [`二级 Tab ${tab} 内容带`, list || []]),
  ];
  for (const [where, list] of groups) {
    for (const band of list) {
      check(band.type, where);
      for (const field of Object.keys(band)) {
        if (!BAND_FIELDS.has(field)) {
          errors.push(`${id}: ${where} ${band.type} 出现未识别字段 ${field}`);
        }
      }
      if (band.moduleGroup && !MODULE_GROUP_IDS.has(band.moduleGroup)) {
        errors.push(`${id}: ${where} ${band.type} 出现未登记模块组 ${band.moduleGroup}`);
      }
    }
  }
  return errors;
};
