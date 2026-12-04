/**
 * 真机预览 · 屏数据
 *
 * 每屏只声明三件事：
 *   1. shell —— 壳层（状态栏 / 顶栏 / 频道 Tab / 分段 Tab / 底部导航 / 底部操作条 / 键盘 / Sheet），
 *      只写语义（有没有搜索框、有没有返回、要哪些图标），不写尺寸与样式；
 *   2. bands —— 内容带，按顺序自上而下排列，每条只引用 layout-rules.js SECTIONS 里的 type；
 *   3. apps  —— 内容数据从哪个池取、取多少条（app / game 分池，来自 Apple 官方源）。
 *
 * 页面结构对齐 Figma「Android 3.0 视觉升级」关键页面（探索 / 排行 / 分类 / 游戏 / 秒玩 /
 * 我的 / 详情 / 搜索 / 设置 …），站点暂缺的组件在 layout-rules.js 里登记为降级槽位，
 * 屏内渲染成带「后续会补充」的占位块。
 *
 * 这里不允许出现任何颜色、间距、圆角、字号、像素；所有尺寸由 layout-rules.js 与
 * generated/tokens.css 决定，Phone / Pad 差异由 kind 分流，不在这里手抄。
 */

import { BANDS, CHANNEL_TABS, SEGMENTED_TABS } from "./bands.js";

export const STARTUP_PREVIEWS = ["welcome", "welcome-return", "welcome-basic"];
const STARTUP_SHELL = {
  statusBar: true,
  bottomAction: {
    buttons: [
      ["进入首页", "button-black"],
      ["一键安装（12个）", "button-green"],
    ],
  },
};
/* 基础模式：一级页搜索栏（Pad 显式声明左侧标题），底部只有一个主操作。 */
const BASIC_MODE_SHELL = {
  statusBar: true,
  titleBar: { search: true, icons: ["download"], padTitle: "基础模式" },
  bottomAction: {
    buttons: [["使用完整模式", "button-green"]],
  },
};

export const SCREENS = [
  {
    id: "welcome",
    no: 1,
    title: "装机必备",
    shell: STARTUP_SHELL,
    bands: BANDS["welcome"],
  },
  {
    id: "welcome-return",
    no: 33,
    title: "好久不见",
    shell: STARTUP_SHELL,
    bands: BANDS["welcome-return"],
  },
  {
    id: "welcome-basic",
    no: 34,
    title: "基础模式",
    shell: BASIC_MODE_SHELL,
    bands: BANDS["welcome-basic"],
    /* 内容从搜索栏下沿开始，滚动时从顶栏下面经过；底部操作条同样压住内容。 */
    scrollUnderChrome: true,
  },
  {
    id: "explore",
    no: 2,
    title: "探索",
    nav: "home",
    /* 与精选共用同一套壳层滚动规则：内容穿透到 Title Bar / Bottom Navigation Bar 底下，
       顶部遮罩由滚动距离渐显，底部遮罩跟随底部导航常驻。 */
    scrollUnderChrome: true,
    /* 探索是「卡片瀑布」页：屏本体仍是一级页的单列堆叠，瀑布由内容带自己排 ——
       带里登记 grid 的按 layout-rules.js 的 CARD_GRID_COLUMNS 平分整行
       （Phone 一张 / Pad 竖屏两张 / Pad 横屏三张），与 band-demo 的列档一致。 */
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["探索", "精选", "排行", "分类"], active: 0 },
    },
    /* 内容区整体由 band-demo/ 做好的探索频道页面提供（layout-rules.js 的 EMBEDS）。
       bands 仍登记着设计稿的段数，供 verify 比对；嵌入生效时不再渲染。 */
    embed: "band-demo",
    bands: BANDS["explore"],
  },
  {
    id: "featured",
    no: 4,
    title: "精选",
    scrollUnderChrome: true,
    /* Pad 稿把这一页叫「推荐」，与 Phone 的「精选」是同一页同一套模块，
       因此共用一屏；差异只在素材与标题，写在 bands.js 的频道模板里。 */
    nav: "home",
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["探索", "精选", "排行", "分类"], active: 1 },
    },
    bands: BANDS["featured"],
  },
  {
    id: "ranking",
    no: 3,
    title: "排行",
    nav: "home",
    /* 与精选共用同一套壳层滚动规则：内容穿透到 Title Bar / 底部导航底下，
       顶部 ScrollOverlay 滚动渐显，底部导航遮罩常驻。 */
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["探索", "精选", "排行", "分类"], active: 2 },
      segmentedTab: { items: ["应用榜", "游戏榜"], active: 0 },
    },
    bands: BANDS["ranking"],
    /* 二级 Tab「游戏榜」整体换成游戏池的整宽应用行。 */
    segmentedTabBands: SEGMENTED_TABS["ranking"],
  },
  {
    id: "category",
    no: 5,
    title: "分类",
    nav: "home",
    /* 与排行 / 精选同一套壳层滚动规则。 */
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["探索", "精选", "排行", "分类"], active: 3 },
      segmentedTab: { items: ["应用", "游戏"], active: 0 },
    },
    bands: BANDS["category"],
    /* 二级 Tab「游戏」整体换成游戏池的分类带（筛选条 + 左轨 + 分类宫格）。 */
    segmentedTabBands: SEGMENTED_TABS["category"],
  },
  {
    id: "game",
    no: 6,
    title: "游戏",
    nav: "games",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["精品", "新游", "排行", "分类"], active: 0 },
      /* 排行 Tab 专属的二级导航：与首页排行同构（频道 Tab 之下再一行 Segmented Tab，
         再往下是整宽应用行）。三档榜单三等分；`tabs` 声明它只在「排行」（序号 2）下出现，
         精品 / 新游 / 分类仍是「频道 Tab + 内容」两行结构。 */
      segmentedTab: { items: ["畅销榜", "热门榜", "飙升榜"], active: 0, tabs: [2] },
    },
    bands: BANDS["game"],
    tabBands: CHANNEL_TABS["game"],
    /* 游戏池前 19 条（竞技 / 动作 / 竞速类）独给游戏频道；秒玩只吃后 29 条
       （休闲 / 模拟经营 / 益智类）。两个频道素材互斥，不再整页撞图。 */
    poolRange: { game: [0, 19] },
  },
  {
    id: "play",
    no: 7,
    title: "秒玩",
    nav: "play",
    scrollUnderChrome: true,
    /* 秒玩没有二级导航：Pad 顶栏左侧直接用页面标题「秒玩」，右侧搜索框固定宽度。
       padTitle 是这条规则唯一的开关，只在这一屏声明；其他页面不写，保持原样。 */
    shell: {
      statusBar: true,
      titleBar: { padTitle: "秒玩", search: true, icons: ["download"] },
    },
    bands: BANDS["play"],
    /* 见游戏频道：秒玩吃游戏池的后半段（休闲 / 模拟经营 / 益智类）。 */
    poolRange: { game: [19, 48] },
  },
  {
    id: "study",
    no: 8,
    title: "学习",
    padOnly: true,
    nav: "study",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { search: true, icons: ["download"] },
      tabs: { items: ["精品", "分类"], active: 0 },
    },
    bands: BANDS["study"],
    tabBands: CHANNEL_TABS["study"],
  },
  {
    id: "mine",
    no: 9,
    title: "我的",
    nav: "mine",
    /* 与推荐 / 游戏 / 学习 / 秒玩同一套壳层滚动规则：内容穿透到 Title Bar /
       Bottom Navigation 底下，顶部 ScrollOverlay 滚动渐显，底部导航遮罩常驻。 */
    scrollUnderChrome: true,
    /* Pad「我的」外层内容区保持单列；并排关系由 minePair 自己承担，
       不再走 .dp-scroll 的 --dp-cols 两列栅格（那会把顶层 band 拆到左右栏）。 */
    shell: {
      statusBar: true,
      titleBar: { icons: ["search", "settings"] },
    },
    bands: BANDS["mine"],
  },
  {
    id: "search",
    no: 10,
    title: "搜索",
    /* 与排行同口径：内容区整屏拉通，滚动穿过标题栏与底部壳层。 */
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      /* Pad 搜索页顶栏固定 344dp + 关闭；展开动画只在 Pad 横屏浮窗播放，
         Pad 竖屏保持固定宽度、不加展开动画。 */
      titleBar: { search: true, back: true, padSearchFixed: true },
    },
    bands: BANDS["search"],
  },
  {
    id: "search-result",
    no: 11,
    title: "搜索 · 结果",
    /* 结果页同样整屏拉通；底部 Home Indicator 由壳层叠在内容之上。 */
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "搜索结果", search: true, back: true, query: "小说", padFixedSearch: true },
    },
    bands: BANDS["search-result"],
  },
  {
    id: "downloads",
    no: 13,
    title: "下载管理",
    shell: {
      statusBar: true,
      titleBar: { title: "下载管理", back: true, icons: [] },
      bottomAction: { buttons: [["暂停", "button-green"]] },
    },
    bands: BANDS["downloads"],
  },
  {
    id: "updates",
    no: 14,
    title: "应用更新",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "应用更新", back: true, icons: [] },
      /* 实际文案由 DeviceScreen 按当前批次的下载量生成：一键更新（x MB）。 */
      bottomAction: { buttons: [["一键更新", "button-green"]] },
    },
    bands: BANDS["updates"],
  },
  {
    id: "ignored-updates",
    title: "已忽略更新",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "已忽略更新", back: true, icons: [] },
      bottomAction: { buttons: [["全部取消忽略", "button-green"]] },
    },
    bands: BANDS["ignored-updates"],
  },
  {
    id: "install-history",
    title: "安装记录",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "安装记录", back: true, icons: [] },
      segmentedTab: { items: ["应用", "游戏"], active: 0 },
    },
    bands: BANDS["install-history"],
  },
  {
    id: "uninstall",
    no: 15,
    title: "空间管理",
    /* 全域悬浮化与去边界化：内容穿透到 TitleBar 与底部操作条底下，
       顶部 ScrollOverlay 滚动渐显，底部操作条渐变遮罩常驻。 */
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "空间管理", back: true, icons: [] },
      bottomAction: { buttons: [["一键卸载", "button-green"]] },
    },
    bands: BANDS["uninstall"],
  },
  {
    id: "settings",
    no: 16,
    title: "设置",
    columns: { phone: 1, "pad-portrait": 1, "pad-landscape": 1 },
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "设置", back: true, icons: [] },
    },
    bands: BANDS["settings"],
  },
  {
    id: "privacy-modes",
    no: 31,
    title: "隐私与模式",
    columns: { phone: 1, "pad-portrait": 1, "pad-landscape": 1 },
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "隐私与模式", back: true, icons: [] },
    },
    bands: BANDS["privacy-modes"],
  },
  {
    id: "about",
    no: 29,
    title: "关于我们",
    columns: { phone: 1, "pad-portrait": 1, "pad-landscape": 1 },
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "关于我们", back: true, icons: [] },
    },
    bands: BANDS["about"],
  },
  {
    id: "contact-info",
    no: 32,
    title: "联系信息",
    columns: { phone: 1, "pad-portrait": 1, "pad-landscape": 1 },
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "联系信息", back: true, icons: [] },
    },
    bands: BANDS["contact-info"],
  },
  {
    id: "desktop-widgets",
    no: 30,
    title: "添加桌面小部件",
    columns: { phone: 1, "pad-portrait": 1, "pad-landscape": 1 },
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { title: "添加桌面小部件", back: true, icons: [] },
    },
    bands: BANDS["desktop-widgets"],
  },
  {
    id: "detail-info",
    no: 17,
    title: "详情页 · 详情",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      /* 详情页的 TitleBarSecondary 是「详情栏」的沉浸式用法：
         返回 + 下载 + 更多三颗浮动按钮，页面不显示居中标题，
         内容从按钮下方滚过，由顶部 ScrollOverlay 保证可读性。 */
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 0, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-info"],
  },
  {
    id: "detail-reviews",
    no: 18,
    title: "详情页 · 评论",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 1, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-reviews"],
  },
  {
    id: "detail-recommend",
    no: 19,
    title: "详情页 · 相关推荐",
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 2, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-recommend"],
  },
  /* 沉浸式详情（Figma 5587:262637）：与普通详情共用同一套内容带与 Tab 交互，
     只把整页切到暗色，并在最前面多一张页面级头图。
     styleScreen 让三屏继续复用普通详情已有的版式作用域（detail-info / -reviews /
     -recommend），沉浸式自身的差异只挂在 immersiveDetail 上。 */
  {
    id: "detail-immersive-info",
    no: 23,
    title: "详情页 · 沉浸式详情",
    styleScreen: "detail-info",
    immersiveDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 0, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-immersive-info"],
  },
  {
    id: "detail-immersive-reviews",
    no: 24,
    title: "详情页 · 沉浸式评论",
    styleScreen: "detail-reviews",
    immersiveDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 1, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-immersive-reviews"],
  },
  {
    id: "detail-immersive-recommend",
    no: 25,
    title: "详情页 · 沉浸式推荐",
    styleScreen: "detail-recommend",
    immersiveDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 2, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-immersive-recommend"],
  },
  /* 不在架详情（第三种形态）：应用已从商店下架，商店只保留推广视频与基础信息。
     版式与普通详情同源（styleScreen 复用 detail-info / -reviews / -recommend），
     差异只挂在 unlistedDetail：头部无一句话描述、两个标签、信息条三格，
     素材只有一条推广视频时用 16:9 单容器。 */
  {
    id: "detail-unlisted-info",
    no: 26,
    title: "详情页 · 不在架详情",
    styleScreen: "detail-info",
    unlistedDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 0, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-unlisted-info"],
  },
  {
    id: "detail-unlisted-reviews",
    no: 27,
    title: "详情页 · 不在架评论",
    styleScreen: "detail-reviews",
    unlistedDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 1, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-unlisted-reviews"],
  },
  {
    id: "detail-unlisted-recommend",
    no: 28,
    title: "详情页 · 不在架推荐",
    styleScreen: "detail-recommend",
    unlistedDetail: true,
    scrollUnderChrome: true,
    shell: {
      statusBar: true,
      titleBar: { back: true, icons: ["download", "more"] },
      segmentedTab: { items: ["详情", "评论（999）", "推荐"], active: 2, inline: true },
      bottomAction: { buttons: [["安装", "button-green"]] },
    },
    bands: BANDS["detail-unlisted-recommend"],
  },
  {
    id: "detail-write",
    no: 20,
    title: "详情页 · 写评论",
    shell: {
      statusBar: true,
      titleBar: { title: "写评论", back: true },
    },
    bands: BANDS["detail-write"],
  },
  /* 小编推荐单 / 多应用：探索频道卡片点进来的二级页。
     详情是「页面内的卡片」，与浮窗不同层；卡型写在 editorScheme，
     内容区由 device-preview.jsx 的 EditorDetailCard 渲染（规则与浮窗同源）。 */
  {
    id: "editor-single-detail",
    no: 21,
    title: "小编推荐 · 单应用",
    editorScheme: "editor-single",
    shell: {
      statusBar: true,
      /* 小编详情：Phone 的顶部栏走 V05 专题栏（外链 + 关闭），透明浮在头图上；
         Pad 不显示标题栏，只有卡片右上角的关闭按钮。 */
      titleBar: { variant: "topic" },
    },
    bands: [],
  },
  {
    id: "editor-multi-detail",
    no: 22,
    title: "小编推荐 · 多应用",
    editorScheme: "editor-multi",
    shell: {
      statusBar: true,
      titleBar: { variant: "topic" },
    },
    bands: [],
  },
];

/** 需要与 layout-rules.js 的 SECTIONS 白名单保持一致：这里再声明一遍带内数据的 type。 */
export const BAND_TYPES = new Set(
  SCREENS.flatMap((screen) => screen.bands.map((band) => band.type)),
);

export const screenById = (id) => SCREENS.find((screen) => screen.id === id);

/* ---- 真机场景的屏间跳转 ----
 * 整屏静态产物是单屏快照，不需要跳转关系；只有「真机预览」里那台可交互的设备要用。
 * 规则全部写在这里，页面层只负责按栈前进 / 后退，不自己编路由。
 * 目标必须是 SCREENS 里存在的 id，构建期一并校验。 */

/** 底部导航各项的落地屏（点 Tab = 换根，清空前进栈）。key 必须出现在某屏的 nav 字段里。 */
export const TAB_ROOTS = {
  home: "explore",
  games: "game",
  play: "play",
  study: "study",
  mine: "mine",
};

/** 搜索是一条阶梯：点搜索框进入搜索浮窗。
    Pad 横屏的「搜索前 / 输入中」是同一个浮窗的两种状态，输入态由交互层持有，
    不再单独占一屏；只有提交后才进入搜索结果页。 */
export const SEARCH_LADDER = {
  explore: "search",
  ranking: "search",
  category: "search",
  game: "search",
  play: "search",
  study: "search",
  "search-result": "search",
};

/** 底部主按钮的去向。没有登记的屏，主按钮只做视觉样件。 */
export const ACTION_TARGETS = {
  welcome: "explore",
  "welcome-return": "explore",
  "detail-reviews": "detail-write",
  uninstall: "mine",
};

/** 二级页单屏进入时的回退父级（返回上一页）。未登记的缺省回退到首页。 */
export const SCREEN_PARENTS = {
  uninstall: "mine",
  downloads: "mine",
  updates: "mine",
  "ignored-updates": "updates",
  "install-history": "mine",
  settings: "mine",
  "privacy-modes": "settings",
  about: "settings",
  "contact-info": "about",
  "desktop-widgets": "settings",
};

/** 详情页的二级 Tab（详情 / 评论 / 推荐），切换时替换栈顶而不是叠加。 */
export const DETAIL_TABS = ["detail-info", "detail-reviews", "detail-recommend"];

/** 详情页统一取值的被点应用：点卡片进详情，详情里的主视觉与截图轮播就跟着换。 */
export const DETAIL_ROOT = "detail-info";

/** 沉浸式详情三屏：与普通详情同构，只多一张页面级头图并强制暗色。 */
export const IMMERSIVE_DETAIL_TABS = [
  "detail-immersive-info",
  "detail-immersive-reviews",
  "detail-immersive-recommend",
];

/** 不在架详情三屏：同样复用普通详情的版式作用域，差异由 unlistedDetail 标记。 */
export const UNLISTED_DETAIL_TABS = [
  "detail-unlisted-info",
  "detail-unlisted-reviews",
  "detail-unlisted-recommend",
];

/** 详情页分组：页面层按当前屏找到所属分组的根屏与三屏顺序，不复制 Tab 逻辑。 */
export const DETAIL_GROUPS = [
  { id: "standard", root: DETAIL_ROOT, tabs: DETAIL_TABS, immersive: false },
  { id: "immersive", root: "detail-immersive-info", tabs: IMMERSIVE_DETAIL_TABS, immersive: true },
  { id: "unlisted", root: "detail-unlisted-info", tabs: UNLISTED_DETAIL_TABS, immersive: false, unlisted: true },
];

/** 进入应用详情时三选一的根屏：常规 / 沉浸式 / 不在架，各 1/3。 */
export const DETAIL_ROOTS = DETAIL_GROUPS.map((group) => group.root);

export const detailGroupForScreen = (id) =>
  DETAIL_GROUPS.find((group) => group.tabs.includes(id)) || null;

/** 顶栏图标动作的去向；没有登记的图标只做视觉样件。 */
export const TITLE_ACTION_TARGETS = {
  download: "downloads",
  settings: "settings",
};

/** 频道 Tab 行（Text Tab / 图片 Tab）切换到的屏；未登记的只切换选中态。 */
export const SHELL_TAB_TARGETS = {
  explore: ["explore", "featured", "ranking", "category"],
  featured: ["explore", "featured", "ranking", "category"],
  ranking: ["explore", "featured", "ranking", "category"],
  category: ["explore", "featured", "ranking", "category"],
  /* 游戏频道的四个一级 Tab（精品 / 新游 / 排行 / 分类）都在本屏内换内容，
     不切到首页那一套「排行 / 分类」屏：频道归属（底部导航选游戏）始终不变。 */
  game: ["game", "game", "game", "game"],
};
