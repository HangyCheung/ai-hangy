/**
 * 真机预览 · 内容带（屏数据的结构部分）
 *
 * 结构来源：Figma「Demo Preview」画布（fileKey JakQ1Sd8r5p7GmDxsX2CyR）
 *   - 段落顺序与段数：05-docs/figma/raw/demo-preview-3185-34113.xml 的节点树，
 *     用 scripts/figma/extract-demo-structure.mjs --sections 解出来；
 *   - 段落标题：SectionTitleBar 在节点树里是叶子（读不到文字），标题由 figma_use_figma
 *     逐段读取的实例文案固化在这里；
 *   - 槽位名：只能用 layout-rules.js SECTIONS 里登记过的 type，构建期校验。
 *
 * 为什么单独一个文件：屏数据以前是「看截图 + 手抄近似结构」一屏一屏写出来的，
 * Figma 每屏 9~11 段，站点只写出 3~4 段，还原度因此上不去。现在结构集中成一张表，
 * Figma 改了画板就改这里（或重跑 scripts/figma/gen-screens.mjs），屏结构跟着变。
 *
 * 频道页共用一份骨架：Figma 里「精选 / 精品 / 新游 / 小游戏 / Pad 教育」是同一套模块，
 * 只有素材、标题与按钮语义不同，因此由 featuredChannel() 生成，改一处所有频道一起变。
 *
 * 校验：node scripts/figma/verify-screens-vs-figma.mjs
 *
 * frame 字段只在结构不同时登记：
 *   - "phone" / "pad"：按设备类型分流；
 *   - "pad-portrait" / "pad-landscape"：Pad 竖横布局再拆时用；
 *   不登记代表各画板共用。
 * 这里不允许出现颜色、间距、圆角、字号、像素 —— 与 index.js 受同一条审计约束。
 */

import { moduleGroupIdForBand } from "../module-groups.js";
import { maskAccount, profileAccount } from "../mine-page-data.js";

/* 简写：让下面的屏表读起来像设计稿清单，字段与 BAND_FIELDS 一一对应。
 * 取数一律只写「池 + 条数」：起点由 device-preview.jsx 的 planBands 在一屏内顺序分配，
 * 因此一条带内的应用不重复，相邻两条带也不会取到同一批素材。
 * 只有「必须跟随被点应用」的带（详情页 hero / 评分）才写 from: 0 固定取池首条。 */

/* 应用宫格：设计稿一段里 -AppCollectionElement 的张数就是 count。 */
const grid = (pool, title, count, extra = {}) => ({
  type: "appGrid",
  title,
  variant: "regular",
  disclosure: "none",
  apps: { pool, count },
  ...extra,
});

/* 应用行：mode "page" 是单列整宽行，mode "card" 是卡片行。 */
const rows = (pool, title, count, extra = {}) => ({
  type: "appRows",
  title,
  mode: "card",
  disclosure: "none",
  apps: { pool, count },
  ...extra,
});

/* 整宽应用行列表（App Row List，非侧滑）：一行一个应用，
   排行 / 游戏排行等内容带用它；行列间距 0，左右内距 4/18。 */
const page = (pool, title, count, extra = {}) => rows(pool, title, count, { mode: "page", ...extra });

/* 三行横滑组：一列三条整宽应用行。 */
const threeRows = (pool, title, count, extra = {}) => ({
  type: "appRowsThree",
  title,
  disclosure: "none",
  apps: { pool, count },
  ...extra,
});

/* 横向应用架：一行站点 AppCollectionCard。 */
const shelf = (pool, title, count, extra = {}) => ({
  type: "appShelf",
  title,
  /* 横向应用架（大家都在用 / 大家都在玩 / 大家都在学等）标题右侧保留「更多」。 */
  disclosure: "icon-text",
  apps: { pool, count },
  ...extra,
});

/* 沉浸卡：kicker 是标题上一行的引导语，title 是主标题，copy 是标题下的说明句。 */
const card = (pool, kicker, title, extra = {}) => ({
  type: "featureCard",
  variant: "immersive",
  kicker,
  title,
  apps: { pool, count: 1 },
  ...extra,
});

/* 应用位沉浸卡：底部是站点 CardGroupApplicationRow（图标 + 名称 + 说明 + 安装）。
 * 名称与说明取被点应用自己的数据，因此这里不写死应用名与文案。 */
const cardApp = (pool, extra = {}) => ({
  type: "featureCard",
  variant: "immersive",
  appRow: true,
  apps: { pool, count: 1 },
  ...extra,
});

/* 同构卡片并列的段落（重点内容突出卡 / 榜单小卡组）：按 CARD_TILE_COLUMNS 铺多张。 */
const tiles = (pool, title, count, extra = {}) => ({
  type: "featureCard",
  variant: "immersive",
  title,
  tile: true,
  apps: { pool, count },
  ...extra,
});

/* 探索页的卡片瀑布：卡片排满整行、行内宽度平分。
   列数不在这里写：走 layout-rules.js 的 CARD_GRID_COLUMNS（Phone 一张 / Pad 竖屏两张 /
   Pad 横屏三张），与 band-demo/ 探索频道页面的列档一致，
   差别只在宽度 —— demo 按 2:1、3:2:2 不等分，这里按平分落地。
   取数统一按「Pad 横屏一排三张」声明，Phone 与 Pad 竖屏只渲染分档后的张数；
   条与条的取数起点由 planBands 顺序分配，因此一屏之内不会重复同一批素材。 */
const waterfall = (extra = {}) => ({ grid: true, apps: { pool: "app", count: 3 }, ...extra });

/* 榜单卡组：站点 RankingCardGroup 的排行分组（single 单行横滑 / three 三行组 / card 排行卡）。
 * 单行组要 ≥8 条、3 行组与排行卡要 ≥3 条（组件自带门禁），因此 count 按分组给足。 */
const rankCards = (groups, extra = {}) => ({
  type: "rankingCards",
  groups,
  /* 横滑榜单至少可滑 5 组：单行组给 13 条（1 条 1 组），覆盖 Pad 横屏
     12 整卡 + 下一张图标露边所需的第 13 张；3 行组按设计稿的 3×5 列给 15 条
     （5 组，每组 3 行）；排行卡给 15 条（5 张，同样覆盖 Pad 横屏 3.3 张的露边）。 */
  apps: { pool: "app", count: groups.includes("single") ? 13 : 15 },
  ...extra,
});

/* 详情页的三行横滑应用集：站点模块组 v2_app_three。
   一个组是一列三条整宽应用行，下一组从右侧露边；组数由条数推出
   （15 条 = 5 组），与精选频道的三行组共用同一条轨道规则。 */
const appThree = (pool, title, extra = {}) => rankCards(["three"], {
  title,
  moduleGroup: "v2_app_three",
  apps: { pool, count: 15 },
  ...extra,
});

const supplementRegular = (pool, title, extra = {}) => ({
  type: "featureCard",
  variant: "regular",
  title,
  tile: true,
  swipeMin: 5,
  apps: { pool, count: 1 },
  ...extra,
});

/* 小编推荐：title 是段落标题，cardCopies 是组内逐张的卡内主标题与副标题。
   一条带可滑多张，逐张给文案，保证同一组内主标题、副标题都不重复；
   主标题控制在 12 字以内、副标题控制在 20 字以内。 */
const supplementEditorSingle = (pool, title, cardCopies, extra = {}) => ({
  type: "featureCard",
  variant: "editorSingle",
  title,
  cardCopies,
  tile: true,
  swipeMin: 5,
  apps: { pool, count: 1 },
  ...extra,
});

/* 普通频道（应用池）：小编推荐单卡 2 段，中间用三行榜组隔开。
   基准骨架最后一段已经是三行榜组，因此这里先接小编推荐，再穿插三行组，
   保证相邻两段不重复、两个卡片组之间始终有一段三行组。 */
const APP_SUPPLEMENT = (pool, appType) => [
  supplementEditorSingle(
    pool,
    "灵感收藏夹",
    [
      { title: "效率工具", copy: "让双手更轻松的精选工具" },
      { title: "时间管理", copy: "把一天安排得明明白白" },
      { title: "随手记录", copy: "灵感来了马上记下来" },
      { title: "云端协作", copy: "团队文件随时同步" },
      { title: "极简清单", copy: "待办一目了然不遗漏" },
    ],
    { appType },
  ),
  rankCards(["three"], { title: "编辑严选", appType, apps: { pool, count: 15 } }),
  supplementEditorSingle(
    pool,
    "学习加油站",
    [
      { title: "学习提升", copy: "每天进步一点点的好工具" },
      { title: "外语打卡", copy: "每天十分钟练口语" },
      { title: "知识课堂", copy: "碎片时间也能充电" },
      { title: "专注自习", copy: "安静读完一本书" },
      { title: "备考助手", copy: "错题整理更高效" },
    ],
    { appType },
  ),
];

/* 游戏频道（游戏池）：小编推荐单卡 2 段 + 常规卡 1 段，卡片组之间用三行榜组隔开。
   游戏池只有 20 条，三类卡片各取 5 条，合计 15 张封面与 15 个图标，
   补充部分内部不重复。起点固定 0 / 5 / 10：封面库 16 张，三段连续取
   正好覆盖 0~14，不会因屏种子不同绕回封面库开头而撞图。 */
const GAME_SUPPLEMENT = (pool, appType, rankTitle) => [
  supplementEditorSingle(
    pool,
    "本周新游",
    [
      { title: "新游尝鲜", copy: "第一时间试玩热门新作" },
      { title: "开服速递", copy: "新服开荒不迷路" },
      { title: "预约有礼", copy: "上线提醒不错过" },
      { title: "版本前瞻", copy: "新内容先睹为快" },
      { title: "试玩笔记", copy: "上手体验真实分享" },
    ],
    { appType, apps: { pool, count: 1, from: 0 } },
  ),
  rankCards(["three"], { title: rankTitle, appType, apps: { pool, count: 15 } }),
  supplementRegular(pool, "周末开黑", {
    appType,
    apps: { pool, count: 1, from: 5 },
  }),
  rankCards(["three"], { title: rankTitle, appType, apps: { pool, count: 15 } }),
  supplementEditorSingle(
    pool,
    "轻松一刻",
    [
      { title: "休闲时光", copy: "碎片时间也能玩得尽兴" },
      { title: "解压小游", copy: "三分钟放空一下" },
      { title: "治愈画风", copy: "慢节奏也很上头" },
      { title: "单机随玩", copy: "断网也能玩两局" },
      { title: "轻松联机", copy: "和朋友随时开一局" },
    ],
    { appType, apps: { pool, count: 1, from: 10 } },
  ),
];

/* 秒玩：没有二级导航，模块只用秒玩原有的四种（重点卡 / 三行组 / 小编推荐多应用 / 排行卡）。
   基准骨架去掉宫格、应用架、单卡、常规卡后剩 4 段，这里再补 4 段凑满 8 段，
   顺序仍是「卡片组 — 三行组」交替，不引入任何别的模块类型。
   补充段从排行卡开始：基准骨架末尾已经是一段三行组，若再从三行组起会被
   dedupeAdjacent 当成相邻重复整段删掉。
   素材取数：两个频道按 poolRange 各吃游戏池的一半（游戏频道吃前半段竞技/动作/
   竞速类，秒玩吃后半段休闲/模拟经营/益智类），素材互斥；
   段内再用显式起点错开，避免同一屏出现两份一样的列表。 */
const PLAY_SUPPLEMENT = (pool, appType) => [
  rankCards(["card"], {
    /* 13.0.0.88 的秒玩真实模块叫「分类精选」，卡内标题是分类名；
       第一张「角色扮演」、下一张「动作冒险」。这里保持同一排行卡结构，
       只把屏数据文案对齐真实模块，不新增卡型或变体。 */
    title: "分类精选",
    cardTitle: "角色扮演",
    /* 复用已有的 cardCopies（逐张文案）：排行卡只取 title 作为卡内分类名，
       不新增屏数据字段，也不改卡型。 */
    cardCopies: [
      { title: "角色扮演" },
      { title: "动作冒险" },
    ],
    appType,
    apps: { pool, count: 6, from: 1, step: 1 },
  }),
  rankCards(["three"], {
    title: "本周热门",
    appType,
    apps: { pool, count: 15, from: 7, step: 1 },
  }),
  {
    type: "featureCard",
    variant: "editorMulti",
    title: "轻松一下",
    tile: true,
    swipeMin: 5,
    appType,
    apps: { pool, count: 1, from: 2, step: 1 },
    icons: { pool, count: 8 },
  },
  rankCards(["three"], {
    title: "大家都在玩",
    appType,
    apps: { pool, count: 15, from: 4, step: 1 },
  }),
];

/* 文字行：站点 ListIteText 拼接，文案由屏数据给（站点数据源没有的开关类文案）。 */
const textRows = (title, entries, extra = {}) => ({ type: "listText", title, entries, ...extra });

/* 入口行：站点 ButtonSpecimen 横排，文案由屏数据给。 */
const entries = (labels, extra = {}) => ({
  type: "quickEntryRow",
  entries: labels.map((title) => ({ title })),
  ...extra,
});

/* 分类名：分类页左侧 Sidebar 的中部入口（顶部「智能生成」与底部入口单独给）。 */
const CATEGORY_NAMES = [
  "视频播放",
  "资讯阅读",
  "摄影美图",
  "社交通讯",
  "音乐电台",
  "教育学习",
  "购物优惠",
  "金融理财",
  "实用工具",
];

/* 分类页右侧 Chips 的筛选项（Figma 269:59337：全部 / 智能对话 / 文生图 / 数字人 / 文生视频）。 */
const CATEGORY_FILTERS = ["全部", "智能对话", "文生图", "数字人", "文生视频"];

/* 分类页 Sidebar 底部入口（Figma 316:108416 底部的两个 58dp 次级入口）。 */
const CATEGORY_BOTTOM_ENTRIES = ["运动健康", "教育培训"];

/* 游戏分类名：分类屏二级 Tab「游戏」的 Sidebar 中部入口用。
   取值来自游戏池里 Apple 官方 genres 的真实分类，按出现频次排序，不自己编品类名。 */
const GAME_CATEGORY_NAMES = [
  "模拟",
  "休闲",
  "娱乐",
  "动作",
  "益智解谜",
  "家庭聚会",
  "策略",
  "竞速",
  "桌面",
  "旅游",
];

/* 游戏分类的 Chips 筛选项与 Sidebar 底部入口：筛选层级与主分类一致，
   只换数据，不新增第二套结构。 */
const GAME_CATEGORY_FILTERS = ["全部", "模拟", "休闲", "动作", "益智解谜"];
const GAME_CATEGORY_BOTTOM_ENTRIES = ["新游预约", "游戏礼包"];

/* 频道页默认骨架（精选以外的频道共用；精选自身的 14 段顺序在 FEATURED 单独声明）：
 *   重点内容突出卡 → Grid Tab → 横向应用架 → 三行榜组 → 小编推荐多应用 →
 *   排行卡 → 常规卡 → 三行榜组 → 小编推荐单应用 → 三行榜组
 * 基准骨架的三段三行榜组按设计稿保留；补充段落也按同一规则，
 * 卡片组之间始终有三行组穿插。
 * 其它频道只换取数池、标题与按钮语义，模块类型、顺序与版式不动。
 * 游戏类素材走 game 池、应用类素材走 app 池，两个池不混用。 */

/* 只合并「紧挨着」的同构段落：同一模块类型 + 变体 + 榜单分组 + 模式视为重复。
   设计稿的三行榜组位于第 4 / 8 / 10 段，彼此之间隔着卡片组，属于正常穿插；
   这里不能按全屏去重，否则会把这些三行组一起删掉。 */
const dedupeAdjacent = (bands) => {
  const signature = (band) => [
    band.type,
    band.variant || "",
    (band.groups || []).join(","),
    band.mode || "",
  ].join("|");
  return bands.filter((band, index) => index === 0 || signature(band) !== signature(bands[index - 1]));
};

/* 应用 11 个模块组挂 v2_*，秒玩 / 小游戏挂 minigame_*；屏数据本身仍是结构数据，
   渲染层只读取 moduleGroup 做 DOM 标记，不参与视觉。 */
const withModuleGroup = (band) => {
  const moduleGroup = band.moduleGroup || moduleGroupIdForBand(band);
  return moduleGroup ? { ...band, moduleGroup } : band;
};

/* 一级频道的默认模块顺序（精选除外）；精选在下方按 14 段单独排。
   第 1 位是沉浸式重点卡（无标题、露出下一张的边），第 2 位是 Grid Tab，
   第 3 位是横滑单行应用架（20 个），第 4 位起是「三行横滑组」与卡片组交替。
   三行组每列 3 条整宽列表行，列数由条数推出（15 条 = 5 列），横滑看下一列。
   设计稿第 4 / 8 / 10 段是同构的三行组，全部保留，基准骨架共 10 段。 */
const FEATURED_GRID_TABS = [
  { title: "壁纸", icon: "/icons/figma/grid-tab/ic_wallpaper-zone_filled.svg" },
  { title: "AI 专区", icon: "/icons/figma/grid-tab/ic_ai-zone_filled.svg" },
  { title: "人气热游", icon: "/icons/figma/grid-tab/ic_popular-games_filled.svg" },
  { title: "装机必备", icon: "/icons/figma/grid-tab/ic_essential-apps_filled.svg" },
  { title: "快应用", icon: "/icons/figma/grid-tab/ic_quick-apps_filled.svg" },
];

/* 田字格卡组的演示入口：标题由屏数据给，素材为用户上传的透明 PNG，
   安全区 160×106（见 layout-rules.js 的 GRID_BANNER）。
   条数只决定可滑内容，不参与列宽；末张露边仍按 screen_margin / 2。 */
const GRID_BANNER_ENTRIES = [
  { title: "游戏专区", art: "/grid-banner/material-01.png" },
  { title: "新游首发", art: "/grid-banner/material-02.png" },
  { title: "应用专区", art: "/grid-banner/material-03.png" },
  { title: "会员福利", art: "/grid-banner/material-04.png" },
  { title: "安全专区", art: "/grid-banner/material-05.png" },
  { title: "爱心公益", art: "/grid-banner/material-06.png" },
  { title: "AI 专区", art: "/grid-banner/material-07.png" },
];

/* 学习 · 分类的 10 段应用架标题：先按成长阶段，再按学科与用途分组。
   这页只有单行横滑应用集一种卡片，标题顺序即页面从上到下的段落顺序。 */
const STUDY_CATEGORY_SHELF_TITLES = [
  "少儿专区",
  "学生专区",
  "大学专区",
  "持续成长",
  "语言与考试",
  "编程与设计",
  "数理与工程",
  "人文与艺术",
  "办公与效率",
  "兴趣拓展",
];

/* 统一频道模板：换池、标题与按钮语义，模块种类与顺序与精选完全一致。
   appType 只决定站点组件已有的「应用 / 秒玩 / 小游戏」外观分支：
   秒玩 / 小游戏 = 蓝色「秒玩」按钮 + 圆形图标，应用 = 默认「安装」按钮。 */
const featuredChannel = ({
  pool = "app",
  appType = "应用",
  /* 沉浸卡应用行的按钮外观覆盖：只在需要白色按钮的频道声明，
     其余取值仍由站点按钮组件按语义决定。 */
  immersiveButtonAppearance = null,
  gridTabs = FEATURED_GRID_TABS,
  shelfTitle = "大家都在用",
  shelfCount = 20,
  /* 田字格卡组只在精选频道出现；其它频道保持原有模块顺序。 */
  gridBanner = false,
  rankTitle = "发现实用好应用",
  editorTitle = "精选游戏推荐",
  rankCardTitle = "人气应用榜",
  rankCardHeading = "热门应用",
  /* 频道尾部的补充数据：只追加模块，不改顶部 10 个基准模块的顺序。
     游戏频道传 GAME_SUPPLEMENT；其余一级频道默认用应用池的 APP_SUPPLEMENT。
     补充段落内部按「卡片组 → 三行组 → 卡片组」排列，避免相邻模块重复。 */
  supplement = APP_SUPPLEMENT(pool, appType),
  /* 按屏删减模块：精选基准骨架保持不动，只有显式声明 omit 的频道少几段。
     omit 里写模块名（gridTab / appShelf / editorSingle / regular）
     或榜单分组（rankingSingle / rankingCard），这里只过滤屏数据，不改组件母版，
     也不新增模块类型。 */
  omit = [],
  /* 卡片封面整体后移的轮数：只在需要与别的频道错开首屏封面时声明。 */
  coverOffset = 0,
  /* 沉浸卡 / 小编推荐多应用（基准骨架那一段）的固定取数起点：
     只在需要与别的频道错开首屏素材时声明，其余频道仍由 planBands 分配。 */
  immersiveFrom = null,
  editorFrom = null,
  /* 基准骨架里三段三行组的取数起点：不写时由 planBands 顺序分配。
     秒玩这类「三行组多、卡片带取数跨满整池」的短页面，游标会绕回同一起点，
     这里显式给三段不同的起点，避免同一屏出现两份一模一样的三行列表。 */
  threeRowFrom = [],
} = {}) => {
  const omitted = new Set(omit);
  /* 基准骨架的三行组统一从这里取起点，索引即它在骨架里的第几段。 */
  const threeRow = (index) => {
    const from = threeRowFrom[index];
    return rankCards(["three"], {
      title: rankTitle,
      appType,
      apps: {
        pool,
        count: 15,
        ...(from != null ? { from, step: 1 } : {}),
      },
    });
  };
  /* 基准骨架：omit 只作用于这一段；补充段落是屏自己声明的内容，不再被 omit 过滤。 */
  const base = [
  {
    type: "featureCard",
    variant: "immersive",
    appRow: true,
    /* 沉浸式重点卡固定带播放键：封面 + 播放 + 应用行。 */
    play: true,
    tile: true,
    /* 横滑至少 5 张：列宽仍按 CARD_TILE_COLUMNS 露边，条数只影响可滑内容。 */
    swipeMin: 5,
    appType,
    ...(immersiveButtonAppearance ? { buttonAppearance: immersiveButtonAppearance } : {}),
    apps: { pool, count: 1, ...(immersiveFrom != null ? { from: immersiveFrom } : {}) },
  },
  {
    type: "gridTab",
    entries: gridTabs,
  },
  shelf(pool, shelfTitle, shelfCount, { appType }),
  ...(gridBanner ? [{ type: "gridBanner", title: "热门专区", entries: GRID_BANNER_ENTRIES }] : []),
  threeRow(0),
  {
    type: "featureCard",
    variant: "editorMulti",
    title: editorTitle,
    tile: true,
    swipeMin: 5,
    appType,
    apps: { pool, count: 1, ...(editorFrom != null ? { from: editorFrom } : {}) },
    icons: { pool, count: 8 },
  },
  rankCards(["card"], {
    title: rankCardTitle,
    cardTitle: rankCardHeading,
    appType,
    apps: { pool, count: 15 },
  }),
  {
    type: "featureCard",
    variant: "regular",
    title: editorTitle,
    tile: true,
    swipeMin: 5,
    appType,
    apps: { pool, count: 1 },
  },
  threeRow(1),
  {
    type: "featureCard",
    variant: "editorSingle",
    title: editorTitle,
    tile: true,
    swipeMin: 5,
    appType,
    apps: { pool, count: 1 },
  },
  threeRow(2),
  ];
  const bands = base.flatMap((band) => {
    if (omitted.has("gridTab") && band.type === "gridTab") return [];
    if (omitted.has("appShelf") && band.type === "appShelf") return [];
    if (omitted.has("editorSingle") && band.variant === "editorSingle") return [];
    /* 排行卡（榜单卡组里的 card 分组）：秒玩把它挪到补充段落里，用三行组和卡片组隔开。 */
    if (
      omitted.has("rankingCard")
      && band.type === "rankingCards"
      && (band.groups || []).includes("card")
    ) return [];
    /* regular 只指「常规卡」这一种卡片组，不能把同样带 variant: "regular" 的应用宫格一起删掉。 */
    if (omitted.has("regular") && band.type === "featureCard" && band.variant === "regular") return [];
    if (
      omitted.has("rankingSingle")
      && band.type === "rankingCards"
      && (band.groups || []).includes("single")
    ) {
      const groups = band.groups.filter((group) => group !== "single");
      if (groups.length === 0) return [];
      band = { ...band, groups };
    }
    return [band];
  }).concat(supplement);
  return dedupeAdjacent(bands).map((band) => {
    const marked = withModuleGroup(band);
    return coverOffset ? { ...marked, coverOffset } : marked;
  });
};

/* 精选频道（Pad 叫「推荐」）内容区顺序（2026-10-28 定稿）：
   沉浸卡 → Grid Tab → 应用架 → 3 行组 → 小编推荐多应用 → 排行卡 → 常规卡 →
   3 行组 → 田字格 → 3 行组 → 小编推荐文本 → 3 行组 → 小编推荐单应用 → 3 行组。
   共 15 段，5 段三行组把卡片组隔开；末尾三行组后再接游戏预约卡。
   其它频道继续走 featuredChannel 的默认骨架，不受精选顺序影响。 */
const FEATURED_BASE = featuredChannel({ gridBanner: true, supplement: [] });
const [
  featuredImmersive,
  featuredGridTab,
  featuredShelf,
  featuredGridBanner,
  featuredThreeA,
  featuredEditorMulti,
  featuredRankCard,
  featuredRegular,
  featuredThreeB,
  featuredEditorSingle,
  featuredThreeC,
] = FEATURED_BASE;

const featuredThreeRow = () => rankCards(["three"], {
  title: "发现实用好应用",
  apps: { pool: "app", count: 15 },
});

const FEATURED = [
  featuredImmersive,
  featuredGridTab,
  featuredShelf,
  featuredThreeA,
  featuredEditorMulti,
  featuredRankCard,
  featuredRegular,
  featuredThreeB,
  featuredGridBanner,
  featuredThreeC,
  featuredEditorSingle,
  featuredThreeRow(),
  {
    type: "featureCard",
    variant: "editorAppSingle",
    title: "精选游戏推荐",
    tile: true,
    swipeMin: 5,
    apps: { pool: "app", count: 1 },
  },
  featuredThreeRow(),
  {
    type: "featureCard",
    variant: "regular",
    title: "游戏预约",
    tile: true,
    swipeMin: 5,
    apps: { pool: "game", count: 1 },
    appRowMode: "reservation",
    secondaryText: "2027年12月 · 2785人预约",
    coverChannel: "game",
  },
].map((band, index) => {
  const marked = withModuleGroup(band);
  return index === 0 ? { ...marked, cover: "/banner/regular-40.jpg" } : marked;
});

// 下载管理与应用更新共用货架配置，包含Phone/Pad的数量、滚动与取数规则。
const managementShelves = [
    {
      type: "appGrid",
      title: "猜你喜欢",
      frame: "phone",
      variant: "regular",
      disclosure: "icon-text",
      apps: { pool: "app", count: 4, from: 1 },
    },
    {
      type: "appRowsThree",
      title: "热门下载",
      frame: "phone",
      disclosure: "icon-text",
      apps: { pool: "app", count: 6, from: 5 },
    },
    {
      type: "appGrid",
      frame: "pad",
      title: "猜你喜欢",
      variant: "regular",
      disclosure: "icon-text",
      scroll: true,
      apps: { pool: "downloadRecommendations", count: 14, from: 0, step: 1 },
    },
    {
      type: "appRowsThree",
      frame: "pad",
      title: "热门下载",
      disclosure: "icon-text",
      apps: { pool: "downloadRows", count: 12, from: 0, step: 1 },
    },
];

const RETURNING_APPS = ["微信", "支付宝", "淘宝", "抖音", "小红书", "美团", "高德地图", "京东", "QQ音乐", "哔哩哔哩", "知乎", "腾讯视频"];
/* 基础模式的应用顺序照 Figma 稿循环取段：多行组 12 个，单行组 13 个
   （末位回卷段首，用于露出下一张图标）。只在展示层用简称匹配 Apple 记录，不改池本身。 */
const rotateApps = (start) => [...RETURNING_APPS.slice(start), ...RETURNING_APPS.slice(0, start)];
const basicListBand = (frame, start = 0) => {
  const names = rotateApps(start);
  return appThree("app", "榜单卡多行应用集", {
    frame,
    /* 3 行组最少 15 条 = 5 组；前 4 组用于首屏与右侧露边，第 5 组留在轨道里。 */
    apps: { pool: "app", names: [...names, ...names.slice(0, 3)], count: 15 },
  });
};
const basicShelfBand = (frame, start = 0) => {
  const names = rotateApps(start);
  return shelf("app", "榜单卡单行应用集", 13, {
    frame,
    moduleGroup: "v2_app_one",
    apps: { pool: "app", names: [...names, names[0]], count: 13 },
  });
};

export const BANDS = {
  /* 欢迎页（装机必备）：头图 + 两张应用卡组，与「好久不见」共用同一套正文，
     只有头图插画和标题文案不同。 */
  welcome: [
    { type: "installHero", title: "装机必备", copy: "为您精心挑选的国民应用" },
    { type: "returningApps", title: "榜单卡多行应用集", entries: RETURNING_APPS },
    { type: "returningApps", title: "榜单卡多行应用集", entries: RETURNING_APPS },
  ],
  "welcome-return": [
    { type: "installHero", title: "好久不见", copy: "这些是你可能错过的精选应用", variant: "returning" },
    { type: "returningApps", title: "榜单卡多行应用集", entries: RETURNING_APPS },
    { type: "returningApps", title: "榜单卡多行应用集", entries: RETURNING_APPS },
  ],
  /* 基础模式（Figma 2263:38981）：搜索栏 + 多行应用集 / 单行应用集交替，
     底部固定「使用完整模式」。手机与 Pad 横屏各四段，Pad 竖屏多一段单行应用集。
     12 条多行组为一列三条、共四列；13 条单行组保证末卡露出下一张图标。 */
  "welcome-basic": [
    basicListBand("phone"),
    basicShelfBand("phone", 6),
    basicListBand("phone", 8),
    basicListBand("phone", 10),
    basicListBand("pad-portrait"),
    basicShelfBand("pad-portrait", 9),
    basicListBand("pad-portrait", 11),
    basicShelfBand("pad-portrait", 8),
    basicListBand("pad-portrait", 10),
    basicListBand("pad-landscape"),
    basicShelfBand("pad-landscape"),
    basicListBand("pad-landscape", 2),
    basicListBand("pad-landscape", 4),
  ],

  /* 探索：Phone 11 段单卡片瀑布（设计稿 3185:78185）；Pad 5 段，卡片按窗口排满整行
     （设计稿 4052:97521 的每组卡片都是 ×2，即 Pad 竖屏一排两张）。 */
  explore: [
    card("app", "效率生活", "全新升级微信已发布", waterfall({
      copy: "超过十亿人使用的手机应用",
      icons: { pool: "app", count: 4 },
      frame: "phone",
    })),
    rows("app", "新机必装榜", 5, { frame: "phone" }),
    cardApp("app", waterfall({ frame: "phone" })),
    cardApp("app", waterfall({ frame: "phone" })),
    card("app", "专题推荐", "校园自我提升", waterfall({ frame: "phone" })),
    cardApp("app", waterfall({ frame: "phone" })),
    rows("app", "本周热门榜", 5, { frame: "phone" }),
    cardApp("app", waterfall({ frame: "phone" })),
    card("app", "效率生活", "全新升级微信已发布", waterfall({
      copy: "超过十亿人使用的手机应用",
      frame: "phone",
    })),
    rows("app", "本周热门榜", 5, { frame: "phone" }),
    card("app", "专题推荐", "校园自我提升", waterfall({ frame: "phone" })),
    card("app", "热门专题", "效率工具精选", waterfall({ frame: "phone" })),
    rows("app", "编辑推荐榜", 5, { frame: "phone" }),
    cardApp("app", waterfall({ frame: "phone" })),

    card("app", "效率生活", "全新升级微信已发布", waterfall({
      copy: "超过十亿人使用的手机应用",
      frame: "pad",
    })),
    cardApp("app", waterfall({ frame: "pad" })),
    card("app", "专题推荐", "校园自我提升", waterfall({ frame: "pad" })),
    rows("app", "新机必装榜", 5, { frame: "pad" }),
    card("app", "专题推荐", "校园自我提升", waterfall({ frame: "pad" })),
    card("app", "热门专题", "效率工具精选", waterfall({ frame: "pad" })),
    rows("app", "编辑推荐榜", 5, { frame: "pad" }),
  ],

  /* 精选（Pad 叫「推荐」）：15 段，宫格张数 Phone 14 / Pad 19。 */
  featured: FEATURED,

  /* 游戏 · 精品：与精选同构，素材换成游戏池；游戏频道仍是普通应用语义。 */
  game: featuredChannel({
    pool: "game",
    rankTitle: "发现好玩游戏",
    supplement: GAME_SUPPLEMENT("game", "应用", "发现好玩游戏"),
    gridTabs: [
      { title: "人气热游", icon: "/icons/figma/grid-tab/ic_popular-games_filled.svg" },
      { title: "新游首发", icon: "/icons/figma/grid-tab/ic_new-games_filled.svg" },
      { title: "每日活动", icon: "/icons/figma/grid-tab/ic_daily-events_filled.svg" },
      { title: "VIP 俱乐部", icon: "/icons/figma/grid-tab/ic_vip-club_filled.svg" },
    ],
    shelfTitle: "大家都在玩",
    editorTitle: "精选游戏推荐",
    rankCardTitle: "人气游戏榜",
    rankCardHeading: "热门游戏",
  }),

  /* 游戏 · 新游：同一套模块，只有标题与素材不同。 */
  "game-new": featuredChannel({
    pool: "game",
    rankTitle: "新游抢先看",
    supplement: GAME_SUPPLEMENT("game", "应用", "新游抢先看"),
    gridTabs: [
      { title: "新游首发", icon: "/icons/figma/grid-tab/ic_new-games_filled.svg" },
      { title: "大作预约", icon: "/icons/figma/grid-tab/ic_pre-register_filled.svg" },
      { title: "每日活动", icon: "/icons/figma/grid-tab/ic_daily-events_filled.svg" },
      { title: "人气热游", icon: "/icons/figma/grid-tab/ic_popular-games_filled.svg" },
    ],
    shelfTitle: "今日新游",
    editorTitle: "编辑推荐新游",
    rankCardTitle: "预约榜",
    rankCardHeading: "即将上线",
  }),

  /* 秒玩（Pad 叫「妙玩」）：游戏内容使用小游戏语义，按钮为蓝色「秒玩」+ 圆形图标。
     没有二级导航，模块固定 8 段（卡片组与三行组交替）：
     重点卡 → 三行组 → 小编推荐多应用 → 三行组 → 排行卡 → 三行组 →
     小编推荐多应用 → 三行组。 */
  play: featuredChannel({
    pool: "game",
    appType: "小游戏",
    immersiveButtonAppearance: "white",
    /* 秒玩固定只有原来的四种模块：删 Grid Tab、横向应用架、小编推荐单个、常规卡与单行组；
       基准骨架里的排行卡也让位给补充段落，保证每两个卡片组之间都有一段三行组。 */
    omit: ["gridTab", "appShelf", "editorSingle", "regular", "rankingSingle", "rankingCard"],
    supplement: PLAY_SUPPLEMENT("game", "小游戏"),
    /* 与游戏频道错开首屏封面：游戏频道从封面库前半段起，秒玩从后半段起。 */
    coverOffset: 8,
    /* 与游戏频道错开首屏素材：重点卡取「可口的比萨」，基准小编推荐取「星厨烹饪记」，
       基准两段三行组取「五子棋」「飞机大厨」，都不在游戏频道首屏那几串里打头。 */
    immersiveFrom: 14,
    editorFrom: 9,
    threeRowFrom: [12, 16],
    shelfTitle: "大家都在玩",
    rankTitle: "发现好玩游戏",
    editorTitle: "精选小游戏",
    rankCardTitle: "人气游戏榜",
    rankCardHeading: "热门游戏",
  }),

  /* 学习：Pad 独有的一级页，与精选同构。 */
  study: featuredChannel({
    gridTabs: [
      { title: "学生专区", icon: "/icons/figma/grid-tab/ic_student-zone_filled.svg" },
      { title: "大学专区", icon: "/icons/figma/grid-tab/ic_university-zone_filled.svg" },
      { title: "少儿专区", icon: "/icons/figma/grid-tab/ic_kids-zone_filled.svg" },
      { title: "持续成长", icon: "/icons/figma/grid-tab/ic_growth_filled.svg" },
    ],
    shelfTitle: "大家都在学",
    rankTitle: "发现优质学习应用",
    editorTitle: "精选学习应用",
    rankCardTitle: "人气学习榜",
    rankCardHeading: "热门学习应用",
  }),

  /* 学习 · 分类：整页只有单行横滑应用集（v2_app_one），共 10 段。
     段落标题沿用原分类维度的文字，只保留「标题 + 单行 AppCollection」这一种卡片，
     不再混入沉浸卡 / Grid Tab / 三行组 / 榜单卡 / 小编推荐。 */
  "study-category": STUDY_CATEGORY_SHELF_TITLES.map((title) => shelf("app", title, 20)),

  /* 首页 · 开学季：活动型一级页，模块与精选一致，文案换成开学季。 */
  "school-season": featuredChannel({
    gridTabs: [
      { title: "学生专区", icon: "/icons/figma/grid-tab/ic_student-zone_filled.svg" },
      { title: "大学专区", icon: "/icons/figma/grid-tab/ic_university-zone_filled.svg" },
      { title: "少儿专区", icon: "/icons/figma/grid-tab/ic_kids-zone_filled.svg" },
      { title: "持续成长", icon: "/icons/figma/grid-tab/ic_growth_filled.svg" },
    ],
    shelfTitle: "开学季必备",
    rankTitle: "开学好物精选",
    editorTitle: "开学季推荐",
    rankCardTitle: "人气应用榜",
    rankCardHeading: "热门应用",
  }),

  /* 排行：Phone 单列 19 行（与设计稿 PageList 条数一致）；Pad 三列 27 行
     （列数由 layout-rules.js ROW_COLUMNS 决定，设计稿同样是 27 条）。
     排行频道的整宽应用行列表统一挂 v2_app_rank_list。 */
  ranking: [
    page("app", undefined, 19, { frame: "phone", moduleGroup: "v2_app_rank_list" }),
    page("app", undefined, 27, { frame: "pad", moduleGroup: "v2_app_rank_list" }),
  ],

  /* 分类：左侧 Sidebar + 右侧 Chips Tab 与应用列表（Figma 269:59337）。
     Phone 与 Pad 是同一套结构：Sidebar 固定列（Phone 88dp / Pad 屏宽 1/6），
     右侧 Chips 在上、应用列表在下；列表列数由 frame 分流，屏数据不写宽度。 */
  category: [
    {
      type: "categoryPage",
      slot: "categoryPage",
      entries: CATEGORY_NAMES.map((title) => ({ title })),
      filters: CATEGORY_FILTERS.map((title) => ({ title })),
      bottomEntries: CATEGORY_BOTTOM_ENTRIES.map((title) => ({ title })),
      apps: { pool: "app", count: 12 },
    },
  ],

  /* 我的：Phone 单列堆叠；Pad 竖屏把管理卡与空间清理并排，
     Pad 横屏再把小游戏与壁纸并排。服务入口 Pad 单行 8 列。 */
  mine: [
    { type: "profileHeader" },
    {
      type: "statTiles",
      frame: "phone",
      entries: [
        { title: "待更新", copy: "", badge: null },
        { title: "下载管理", copy: "1个任务", stackCount: 1 },
      ],
      apps: { pool: "app", count: 4 },
    },
    {
      type: "storageCard",
      frame: "phone",
      entries: [
        { title: "空间管理", copy: "" },
      ],
      action: "去清理",
      images: ["/device-preview/mine/storage/clean.png"],
    },
    {
      type: "minePair",
      frame: "pad",
      pair: "manageStorage",
      left: {
        type: "statTiles",
        entries: [
          { title: "待更新", copy: "", badge: null },
          { title: "下载管理", copy: "1个任务", stackCount: 1 },
        ],
        apps: { pool: "app", count: 4 },
      },
      right: {
        type: "storageCard",
        entries: [
          { title: "空间管理", copy: "" },
        ],
        action: "去清理",
        images: ["/device-preview/mine/storage/clean.png"],
      },
    },
    {
      type: "iconShelf",
      frame: "phone",
      title: "我的小游戏",
      disclosure: "icon",
      panel: true,
      apps: { pool: "minigame", count: 5, from: 0, step: 1 },
    },
    {
      type: "iconShelf",
      frame: "pad-portrait",
      title: "我的小游戏",
      disclosure: "icon",
      panel: true,
      apps: { pool: "minigame", count: 8, from: 0, step: 1 },
    },
    {
      type: "wallpaperShelf",
      frame: "phone",
      title: "我的壁纸",
      disclosure: "icon",
      panel: true,
      images: [
        "/device-preview/mine/wallpapers/phone-01.png",
        "/device-preview/mine/wallpapers/phone-02.png",
        "/device-preview/mine/wallpapers/phone-03.png",
        "/device-preview/mine/wallpapers/phone-04.png",
      ],
    },
    {
      type: "wallpaperShelf",
      frame: "pad-portrait",
      title: "我的壁纸",
      disclosure: "icon",
      panel: true,
      images: [
        "/device-preview/mine/wallpapers/01.png",
        "/device-preview/mine/wallpapers/02.png",
        "/device-preview/mine/wallpapers/03.png",
        "/device-preview/mine/wallpapers/04.png",
        "/device-preview/mine/wallpapers/05.png",
        "/device-preview/mine/wallpapers/06.png",
      ],
    },
    {
      type: "minePair",
      frame: "pad-landscape",
      pair: "gameWallpapers",
      left: {
        type: "iconShelf",
        title: "我的小游戏",
        disclosure: "icon",
        panel: true,
        apps: { pool: "minigame", count: 8, from: 0, step: 1 },
      },
      right: {
        type: "wallpaperShelf",
        title: "我的壁纸",
        disclosure: "icon",
        panel: true,
        images: [
          "/device-preview/mine/wallpapers/01.png",
          "/device-preview/mine/wallpapers/02.png",
          "/device-preview/mine/wallpapers/03.png",
          "/device-preview/mine/wallpapers/04.png",
          "/device-preview/mine/wallpapers/05.png",
        ],
      },
    },
    {
      type: "serviceGrid",
      title: "其他服务",
      disclosure: "none",
      panel: true,
      entries: [
        { title: "VIP俱乐部" },
        { title: "安装记录", target: "install-history" },
        { title: "我的收藏" },
        { title: "我的预约" },
        { title: "应用备份" },
        { title: "我的消息" },
        { title: "意见反馈" },
        { title: "检查更新" },
      ],
      entryIcons: [
        "/device-preview/mine/services/vip.svg",
        "/device-preview/mine/services/history.svg",
        "/device-preview/mine/services/favorite.svg",
        "/device-preview/mine/services/reserve.svg",
        "/device-preview/mine/services/backup.svg",
        "/device-preview/mine/services/message.svg",
        "/device-preview/mine/services/feedback.svg",
        "/device-preview/mine/services/check-update.svg",
      ],
    },
    /* 与详情页「继续探索」同源：站点三行组货架（v2_app_three），不是普通应用行列表。 */
    appThree("app", "在这里，继续探索"),
  ],

  /* 搜索（未输入）：设计稿是「热搜精选」两行应用集 + 应用榜 / 游戏榜两张热搜卡。
     顺序固定为应用集在前、榜单卡在后；热搜精选用 SectionTitleBar 小标题。
     应用集 28 条 = 2 行 × 14 列，手机露下一列、Pad 一次铺满整行。 */
  search: [
    grid("app", "热搜精选", 28, {
      rows: 2,
      scroll: true,
      titleSize: "small",
      variant: "search",
      /* 卡档位 S：与 Figma 搜索页的应用集一致（比常规宫格的 M 小一档）。 */
      size: "S",
    }),
    {
      type: "hotSearch",
      disclosure: "none",
      /* 两张卡各自从自己的池取 7 条真实名称；from / step 与构建种子错开，
         同一屏的两张卡不会读到同一段，文本也不是手抄的固定榜单。 */
      cards: [
        { title: "应用榜", pool: "app", count: 7, from: 0, step: 5 },
        { title: "游戏榜", pool: "game", count: 7, from: 0, step: 3 },
      ],
      padPadding: "screen",
    },
  ],

  /* 搜索_输出：30 条原结果 + 2 条游戏样例，共用 ListItemApp Page。
     列数由 SEARCH_RESULT_COLUMNS 给（Phone 1 / Pad 竖屏 2 / Pad 横屏 3）。
     结果页的整宽应用行列表统一挂 v2_search_result_app_list。 */
  "search-result": [
    /* 结果从命中序的池首起排（from: 0），不再按屏种子跳过头部命中项。 */
    {
      type: "appRows",
      mode: "page",
      moduleGroup: "v2_search_result_app_list",
      apps: { pool: "app", count: 30, from: 0 },
      compactIcon: true,
      secondaryText: true,
      promoted: true,
      moreLikeOnDownload: true,
      highlightSecond: true,
      mediaSecond: true,
      showGameResults: true,
      frame: "phone",
    },
    {
      type: "appRows",
      mode: "page",
      moduleGroup: "v2_search_result_app_list",
      apps: { pool: "app", count: 30, from: 0 },
      compactIcon: true,
      secondaryText: true,
      promoted: true,
      moreLikeOnDownload: true,
      highlightSecond: true,
      mediaSecond: true,
      showGameResults: true,
      frame: "pad",
    },
  ],

  /* 下载管理：Phone 三段；Pad 横屏三段、竖屏五段，任务卡共用六条状态样件。 */
  downloads: [
    { type: "downloadList", frame: "phone", title: "下载任务（1）", apps: { pool: "app", count: 1, from: 0 } },
    { type: "downloadList", frame: "pad", title: "下载任务（5）", apps: { pool: "downloadTasks", count: 6, from: 0, step: 1 } },
    ...managementShelves,
  ],

  /* 应用更新：5986:143237 / 5986:143253 / 5986:143294。 */
  updates: [
    { type: "downloadList", mode: "updates", title: "推荐更新", apps: { pool: "updateApps", count: 21, from: 0, step: 1 } },
    ...managementShelves,
  ],

  "ignored-updates": [
    { type: "downloadList", mode: "ignored-updates", apps: { pool: "updateApps", count: 21, from: 0, step: 1 } },
  ],

  /* 安装记录：日期与条数沿用5986:142020，Phone/Pad仅改变列数。 */
  "install-history": [
    { type: "appRows", history: true, title: "2026年10月26日", apps: { pool: "historyApps", count: 2, from: 0, step: 1 } },
    { type: "appRows", history: true, title: "2026年10月22日", apps: { pool: "historyApps", count: 1, from: 2, step: 1 } },
    { type: "appRows", history: true, title: "2026年10月20日", apps: { pool: "historyApps", count: 4, from: 3, step: 1 } },
    { type: "appRows", history: true, title: "2026年10月20日", apps: { pool: "historyApps", count: 5, from: 7, step: 1 } },
    { type: "appRows", history: true, title: "2026年10月20日", apps: { pool: "historyApps", count: 8, from: 12, step: 1 } },
  ],

  /* 空间管理（卸载管理）：存储空间用量 + 筛选 Chips + 可勾选应用列表。 */
  uninstall: [
    {
      type: "storageUsage",
      used: "56.5 GB",
      total: "256 GB",
      appRatio: "12%",
      otherRatio: "26%",
      action: "深度清理",
    },
    {
      type: "chipsTab",
      size: "M",
      entries: ["全部", "不常用（3）", "占用超过 1GB（2）"],
    },
    {
      type: "uninstallList",
      apps: { pool: "app", count: 12 },
    },
  ],

  /* 设置：Figma 6159:110489 / 6159:110522 / 6159:110556。 */
  settings: [
    textRows("下载设置", [{ title: "WLAN自动更新(下载并更新)", toggle: true }], { mode: "settings" }),
    textRows("消息开关", [
      { title: "快捷工具栏", toggle: true },
      { title: "应用更新提示", toggle: true },
      { title: "流量下载提醒", toggle: true },
      { title: "应用推荐、资讯", toggle: true },
      { title: "消息中心提醒", toggle: true },
      { title: "应用启动更新检查通知", toggle: true },
      { title: "不常用应用卸载提示", toggle: true },
    ], { mode: "settings" }),
    textRows("其他设置", [
      { title: "增加桌面小部件", trailing: "icon", target: "desktop-widgets" },
      { title: "个性化推荐", toggle: true, description: "当开关开启时，我们将根据您的下载偏好，为您推荐你可能感兴趣的应用或游戏，提升更贴心的使用体验" },
      { title: "启动默认进入探索频道", toggle: true },
      { title: "隐私与模式", trailing: "icon", target: "privacy-modes" },
      { title: "清除缓存", action: "clear-cache" },
    ], { mode: "settings" }),
    textRows(null, [
      { title: "关于我们", trailing: "icon", target: "about" },
      { title: "账号", copy: maskAccount(profileAccount), trailing: "text-icon" },
    ], { mode: "settings" }),
  ],

  "privacy-modes": [
    {
      type: "privacyModes",
      title: "应用模式",
      entries: [
        { id: "full", title: "完整模式", description: "提供联想应用市场完整服务，包括应用下载、安装、更新、搜索等。此模式下需要联网、获取已应用安装列表、账号信息、等权限。" },
        { id: "basic", title: "基础模式", description: "仅可使用联想应用商店的基本服务，包括应用下载、搜索功能，此模式下需要联网。" },
      ],
      action: "撤销隐私条款协议",
      detail: {
        basic: { title: "确认切换？", copy: "切换到基础模式后，仅能使用应用下载与搜索，部分功能将不可使用", cancel: "取消", confirm: "切换" },
        full: { title: "确认切换？", copy: "切换到完整模式后，将提供应用下载、安装、更新、搜索等完整服务，需要联网并获取已安装应用列表、账号信息等权限", cancel: "取消", confirm: "切换" },
        withdraw: { title: "告知", copy: "若您选择“撤回并退出”，则视为您不同意《隐私条款》，我们将不向您继续提供服务，你将退出联想应用商店", cancel: "不撤销", confirm: "撤销并退出" },
      },
    },
  ],

  "desktop-widgets": [
    {
      type: "desktopWidgets",
      copy: "添加完成后在桌面查看，如未添加成功，可长按桌面再次添加",
    },
  ],

  about: [
    textRows("应用商店", [], { mode: "about-header", copy: "V12.24.10.88" }),
    textRows(null, [
      { title: "官方地址", copy: "http://app.lenovo.com", href: "http://app.lenovo.com" },
      { title: "渠道", copy: "17071(10021)" },
      { title: "Build", copy: "9a2c852f" },
      { title: "联系信息", trailing: "icon", target: "contact-info" },
      { title: "开放源代码许可", trailing: "icon" },
    ], { mode: "settings" }),
    textRows(null, ["应用商店用户协议与隐私条款", "应用商店 诚意出品", "Copyright©2026 Lenovo. All rights reserved."], { mode: "about-footer" }),
  ],

  "contact-info": [
    textRows(null, [
      { title: "客服邮箱", copy: "mmservice@lenovo.com" },
      { title: "新浪微博", buttonLabel: "关注" },
      { title: "微信公众账号", copy: "lestore1" },
      { title: "乐粉家公众账号", copy: "lefenjia" },
      { title: "QQ群", copy: "343106235" },
      { title: "客服QQ", copy: "2225707002" },
    ], { mode: "settings" }),
    textRows("游戏问题反馈", [
      { title: "客服电话", copy: "4008169910" },
      { title: "官方微信", copy: "shenmagame" },
    ], { mode: "settings" }),
  ],

  /* 详情页_详情：hero + 信息行 + 截图 + 应用详情 + 小编推荐 + 继续探索。
     详情页的带一律 from: 0 固定取池首条 —— 它必须跟着「被点的那个应用」走。 */
  "detail-info": [
    { type: "detailHeader", apps: { pool: "app", from: 0, count: 1 } },
    {
      type: "metaStats",
      apps: { pool: "app", from: 0, count: 1 },
    },
    { type: "screenshotCarousel", apps: { pool: "app", from: 0, count: 1 } },
    { type: "appInfoText", apps: { pool: "app", from: 0, count: 1 } },
    supplementEditorSingle(
      "app",
      "小编推荐",
      [
        { title: "效率工具", copy: "让双手更轻松的精选工具" },
        { title: "时间管理", copy: "把一天安排得明明白白" },
        { title: "随手记录", copy: "灵感来了马上记下来" },
        { title: "云端协作", copy: "团队文件随时同步" },
        { title: "极简清单", copy: "待办一目了然不遗漏" },
      ],
      { apps: { pool: "app", count: 2, from: 1 } },
    ),
    appThree("app", "继续探索", { frame: "phone" }),
    appThree("app", "继续探索", { frame: "pad" }),
  ],

  /* 详情页_评论：hero + 评分摘要 + 热门评论 + 最新评论。
     评论文案是设计稿页面样件（数据池没有用户评论字段），结构与真实评论行一致。 */
  "detail-reviews": [
    { type: "detailHeader", apps: { pool: "app", from: 0, count: 1 } },
    { type: "metaStats", apps: { pool: "app", from: 0, count: 1 } },
    {
      type: "ratingSummary",
      title: "综合评分",
      disclosure: "none",
      /* 五档轨道按 Figma 5214:252768 的页面样件比例（5→1 星）：163/39/21/14/89 ÷ 162。
         这是界面样件值，不是接口返回的真实评分分布；数据池接入该字段后替换这里即可。 */
      ratios: [1, 39 / 162, 21 / 162, 14 / 162, 89 / 162],
      apps: { pool: "app", from: 0, count: 1 },
    },
    {
      type: "reviewFilters",
      filters: ["全部", "好评 2487", "差评 877"],
    },
    {
      type: "reviewRows",
      title: "热门评论",
      /* 热门评论默认首屏条数：Phone / Pad 竖屏 2 条，Pad 横屏 3 条。 */
      limit: { phone: 2, "pad-portrait": 2, "pad-landscape": 3 },
      entries: [
        {
          author: "陈一舟",
          hot: true,
          rating: 4.5,
          text: "朋友推荐来的，试了一下确实不错。整体操作逻辑很清晰，上手几乎零门槛，不需要额外学习成本。界面干净利落，没有花里胡哨的弹窗和冗余信息干扰，该有的功能一目了然，用起来很省心。",
          date: "2026/10/3",
          user: "cy128de",
          likes: 128,
        },
        {
          author: "橙子漫游",
          hot: true,
          rating: 4.5,
          text: "从旧版本一直用到现在，体验更好了。界面简洁，日常操作也很流畅，如果能增加自定义设置就更棒了。",
          date: "2026/10/2",
          user: "cz462fa",
          likes: 96,
        },
        {
          author: "番茄炒蛋",
          hot: true,
          rating: 4.5,
          text: "用了大半年，日常打开速度很稳定，常用的几个入口也顺手。希望后续能把设置项再收拢一些，减少来回找开关的次数。",
          date: "2026/10/1",
          user: "fq102ab",
          likes: 77,
        },
      ],
    },
    {
      type: "reviewRows",
      title: "最新评论",
      entries: [
        {
          author: "林小夏",
          rating: 4.5,
          text: "刚开始用，界面比想象中清爽，常用功能一眼就能找到。",
          date: "2026/10/6",
          user: "lx806ae",
          likes: 8,
        },
        {
          author: "猫咪不加班",
          rating: 4.5,
          text: "朋友推荐来的，试了一下确实不错。操作简单，也没有太多干扰信息，希望加载速度还能再快一点。",
          date: "2026/10/5",
          user: "mm291bf",
          likes: 12,
        },
        {
          author: "山间来信",
          rating: 4.5,
          text: "用了几天，基本能满足日常需求。偶尔切换页面会有一点卡顿，希望下次更新能改善稳定性。",
          date: "2026/10/4",
          user: "sj673cd",
          likes: 5,
        },
        {
          author: "海盐汽水",
          rating: 4,
          text: "深色模式终于顺眼了，晚上刷内容不刺眼。整体视觉比上一版克制，信息层级也更清楚。",
          date: "2026/10/3",
          user: "hy314cd",
          likes: 21,
        },
        {
          author: "云上散步",
          rating: 4.5,
          text: "通知分类做得很细，终于可以把不重要的提醒关掉了。希望桌面小组件也能自定义。",
          date: "2026/10/2",
          user: "ys729ef",
          likes: 18,
        },
        {
          author: "小满同学",
          rating: 4,
          text: "搜索联想比以前准，输入一两个字就能找到想要的内容。历史记录如果能跨设备同步会更好。",
          date: "2026/10/1",
          user: "xm553gh",
          likes: 14,
        },
        {
          author: "一颗青柠",
          rating: 4.5,
          text: "后台驻留控制得不错，连续用一天电量没有明显掉。界面动效也比较轻，不拖沓。",
          date: "2026/9/30",
          user: "ql881ij",
          likes: 9,
        },
        {
          author: "木木夕",
          rating: 4,
          text: "卡片的留白比旧版舒服，长文案读起来不累。部分页面的字号还可以再统一一下。",
          date: "2026/9/29",
          user: "mm420kl",
          likes: 7,
        },
        {
          author: "夜航星",
          rating: 3.5,
          text: "功能基本够用，但最近两个版本启动明显变慢，冷启动要等两三秒。希望优先修一下性能。",
          date: "2026/9/28",
          user: "yh667mn",
          likes: 3,
        },
        {
          author: "低电量",
          rating: 2.5,
          text: "更新后偶尔会闪退，尤其是在切换账号之后。已经反馈过两次，希望尽快定位问题。",
          date: "2026/9/27",
          user: "dd102op",
          likes: 2,
        },
        {
          author: "风停了",
          rating: 3,
          text: "整体方向没问题，但设置层级有点深，找一个开关要翻好几层。建议把常用项提到第一层。",
          date: "2026/9/26",
          user: "ft938qr",
          likes: 4,
        },
      ],
    },
  ],

  /* 详情页_推荐：hero + 信息行 + 大家都在用 / 生活购物必装 / 出行购物精选 / 影音社交优选。
     「大家都在用」的应用集数量按机型分流：Phone 稿 14 个、Pad 稿 19 个。 */
  "detail-recommend": [
    { type: "detailHeader", apps: { pool: "app", from: 0, count: 1 } },
    { type: "metaStats", apps: { pool: "app", from: 0, count: 1 } },
    /* 设计稿的「大家都在用」是单行横滑（Phone 14 个 / Pad 19 个，卡宽 82），
       不是普通宫格；与搜索页热搜精选共用 AppGrid 的 scroll 变体。 */
    grid("app", "大家都在用", 14, { frame: "phone", scroll: true }),
    grid("app", "大家都在用", 19, { frame: "pad", scroll: true }),
    appThree("app", "生活购物必装", { frame: "phone" }),
    appThree("app", "生活购物必装", { frame: "pad" }),
    appThree("app", "出行购物精选", { frame: "phone" }),
    appThree("app", "出行购物精选", { frame: "pad" }),
    appThree("app", "影音社交优选", { frame: "phone" }),
    appThree("app", "影音社交优选", { frame: "pad" }),
  ],

  /* 写评论页：hero + 评分 + 热门评论 + 详情信息 + 最新评论。 */
  "detail-write": [
    { type: "detailHeader", apps: { pool: "app", from: 0, count: 1 } },
    {
      type: "ratingSummary",
      title: "综合评分",
      entries: [
        { title: "综合评分" },
        { title: "写评论" },
      ],
      apps: { pool: "app", from: 0, count: 1 },
    },
    { type: "reviewRows", title: "热门评论", apps: { pool: "app", count: 3 } },
    {
      type: "metaStats",
      entries: [
        { title: "5.0", copy: "2989 人评论" },
        { title: "4.5", copy: "最新评分" },
      ],
      apps: { pool: "app", from: 0, count: 1 },
    },
    { type: "appInfoText", apps: { pool: "app", from: 0, count: 1 } },
    { type: "reviewRows", title: "最新评论", apps: { pool: "app", count: 3 } },
  ],
};

/* 沉浸式详情（Figma 5587:262637）：内容与普通详情三屏完全同源，只在最前面多了
 * 一张页面级头图；头图以下是同一套 Header / 信息条 / Tab / 详情模块。
 * 应用列表组与应用集组的白色按钮外观在渲染层按沉浸式模式统一追加，
 * 不在这里复制第二份内容带，避免两套详情各自漂移。 */
BANDS["detail-immersive-info"] = [{ type: "detailHero" }, ...BANDS["detail-info"]];
BANDS["detail-immersive-reviews"] = [{ type: "detailHero" }, ...BANDS["detail-reviews"]];
BANDS["detail-immersive-recommend"] = [{ type: "detailHero" }, ...BANDS["detail-recommend"]];

/* 不在架详情：内容带与普通详情三屏完全同源，只复制一份数组，
 * 头部 / 信息条 / 素材的差异由屏数据的 unlistedDetail 标记驱动，
 * 不在这里另写一套带，避免两种详情各自漂移。 */
BANDS["detail-unlisted-info"] = [...BANDS["detail-info"]];
BANDS["detail-unlisted-reviews"] = [...BANDS["detail-reviews"]];
BANDS["detail-unlisted-recommend"] = [...BANDS["detail-recommend"]];

/* 排行 / 分类的「游戏池」内容带：排行是整宽应用行，分类是与主分类同构的
   Sidebar + Chips + 应用列表。
 *
 * 排行：结构仍是整宽应用行，只把取数池换成 game，标题栏沿用组件默认（不写标题）。
 * 分类：结构不变，换成 game 池与游戏分类名。
 * 条数不超过游戏池现有条数（20），避免同一列表里出现重复游戏。
 *
 * 抽成常量是因为有两处入口：分类 / 排行屏的二级 Tab「游戏」，
 * 以及游戏频道自己的一级 Tab「排行 / 分类」。两处引用同一份结构，
 * 素材与标题不会各自漂移；起点仍由 planBands 按屏各自的种子分配。 */
const GAME_RANKING_BANDS = [
  /* 与首页排行同一结构（整宽 ListItemAppPage 行）：Phone 条数取 19，与首页排行的
     Phone 19 行一致；Pad 首页是 27 行，但游戏池只有 20 条，超过 20 会重复同一游戏，
     因此 Pad 取满池 20 条（池里每个游戏都上榜，不再漏 2 条）。
     游戏榜与首页排行同属排行频道，同样挂 v2_app_rank_list。 */
  page("game", undefined, 19, { frame: "phone", moduleGroup: "v2_app_rank_list" }),
  page("game", undefined, 20, { frame: "pad", moduleGroup: "v2_app_rank_list" }),
];

const GAME_CATEGORY_BANDS = [
  {
    type: "categoryPage",
    slot: "categoryPage",
    entries: GAME_CATEGORY_NAMES.map((title) => ({ title })),
    filters: GAME_CATEGORY_FILTERS.map((title) => ({ title })),
    bottomEntries: GAME_CATEGORY_BOTTOM_ENTRIES.map((title) => ({ title })),
    apps: { pool: "game", count: 12 },
  },
];

/* 频道页的 Tab 内容：与主 Tab 共用同一套模块，只换素材与标题。
 * key 是屏 id，值是「Tab 序号 → 内容带」。
 * 游戏频道四个 Tab 全在本屏内换内容：0 精品走屏自己的 bands，
 * 1 新游 / 2 排行 / 3 分类各有一份内容带。 */
export const CHANNEL_TABS = {
  game: {
    1: BANDS["game-new"],
    2: GAME_RANKING_BANDS,
    3: GAME_CATEGORY_BANDS,
  },
  study: { 1: BANDS["study-category"] },
};

/* 屏内二级分段 Tab 的内容带（排行 / 分类）：与一级频道 Tab 同理，
 * key 是屏 id，值是「分段序号 → 内容带」。 */
export const SEGMENTED_TABS = {
  ranking: { 1: GAME_RANKING_BANDS },
  category: { 1: GAME_CATEGORY_BANDS },
};
