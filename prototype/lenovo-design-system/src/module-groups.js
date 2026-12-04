/* 应用内容区 11 个模块组 + 秒玩 / 小游戏 4 个模块组 + 3 个应用列表模块组的唯一命名表。
 * 屏数据、真机预览的 data-module-group、交付包和规则文档都以这里的 id 为准；
 * 研发、设计和测试沟通时使用 v2_* / minigame_* 标识，不再各自翻译中文模块名。 */
export const MODULE_GROUPS = [
  {
    id: "v2_highlight_immersive",
    group_type_code: "v2_highlight_immersive",
    group_type_name: "V2-重点突出位卡-沉浸式",
    name: "重点突出位卡-沉浸式",
    title: "精选首位不显示 SectionTitleBar；非头部位置必须显示 SectionTitleBar，标题由屏数据提供",
    card: "CardGroupImmersive · 封面 + 播放 + 应用行",
    size: "328 / 362 / 396dp 宽 · 246dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1；按窗口宽度分档",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
    gradient: {
      cssVariable: "--card-gradient-immersive-rgb",
      overlayHeight: "95dp",
      sampling: "封面下半部分主色；按 4bit/通道量化，跳过近黑与低饱和像素，取占比最高桶的均值",
      fallback: "generated/card-gradients.css",
    },
  },
  {
    id: "v2_icon_text",
    group_type_code: "v2_icon_text",
    group_type_name: "V2-Grid Tab",
    name: "Grid Tab",
    title: "无段落标题；模块只有 Grid Tab 本体",
    card: "Grid Tab · 图标 + 文字入口",
    size: "Phone 360 / Pad 800 / Pad 横屏 1280 宽 · 40dp 高",
    adaptation: "按窗口宽度铺满内容区，入口数量不随档位增删",
    peek: "无露边；等分或横滑由 Grid Tab 自身承担",
  },
  {
    id: "v2_app_one",
    group_type_code: "v2_app_one",
    group_type_name: "V2-单行横滑应用集",
    name: "横向应用架",
    title: "SectionTitleBar 标题 + 单行 AppCollection",
    card: "AppCollectionCard · M 档",
    size: "Phone 82dp / Pad 竖屏 94dp / Pad 横屏 102dp 卡宽",
    adaptation: "整卡数为 4 的倍数：Phone 4 / Pad 竖屏 8 / Pad 横屏 12；起始内距 8 / 16dp，右端不留内距",
    peek: "图标露边取整后：Phone 11dp / Pad 竖屏 13dp / Pad 横屏 17dp（目标 8 / 15 / 15）",
  },
  {
    id: "v2_app_three",
    group_type_code: "v2_app_three",
    group_type_name: "V2-榜单卡组-3行组",
    name: "榜单卡组 · 3 行组",
    title: "SectionTitleBar 标题 + 每组 3 条 ListItemApp Page",
    card: "RankingCardGroup · 3行组",
    size: "Phone 336dp / Pad 竖屏 378dp / Pad 横屏 412dp 组宽",
    adaptation: "整组数：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；组间距 0，起始内距 4 / 18dp",
    peek: "下一组第一行 APP icon 取整后露出 Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp（目标 8 / 15 / 15）；组边缘对应 20 / 26 / 26dp",
  },
  {
    id: "v2_editor_app",
    group_type_code: "v2_editor_app",
    group_type_name: "V2-小编推荐-多应用",
    name: "小编推荐 · 多应用",
    title: "SectionTitleBar 标题 + 卡内小编推荐文案",
    card: "CardGroupEditorMulti · 封面 + 文案 + 4 个应用图标",
    size: "328 / 362 / 396dp 宽 · 246dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
    gradient: {
      cssVariable: "--card-gradient-multi-rgb",
      overlayHeight: "77dp",
      sampling: "封面下半部分主色；按 4bit/通道量化，跳过近黑与低饱和像素，取占比最高桶的均值",
      fallback: "generated/card-gradients.css",
    },
    detailRouting: { routes: ["editor-multi"], random: false },
  },
  {
    id: "v2_app_rank",
    group_type_code: "v2_app_rank",
    group_type_name: "V2-排行卡",
    name: "排行卡",
    title: "卡内 SectionTitleBar 大 + 3 条 ListItemApp Card",
    card: "RankingCardGroup · 排行卡",
    size: "Phone 261dp / Pad 竖屏 315dp / Pad 横屏 365dp · 246dp 高",
    adaptation: "整数卡宽：Phone 261 / Pad 竖屏 315 / Pad 横屏 365；最小宽 261dp",
    peek: "整数露边：Phone 75dp / Pad 竖屏 108dp / Pad 横屏 107dp",
  },
  {
    id: "v2_highlight_normal",
    group_type_code: "v2_highlight_normal",
    group_type_name: "V2-重点突出位卡-常规",
    name: "常规卡",
    title: "SectionTitleBar 标题 + 封面应用行",
    card: "CardGroupRegular · 封面 + 应用行",
    size: "328 / 362 / 396dp 宽 · 228dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
  },
  {
    id: "v2_editor_text",
    group_type_code: "v2_editor_text",
    group_type_name: "V2-小编推荐-文本",
    name: "小编推荐·文本",
    title: "SectionTitleBar 标题 + 卡内小编推荐主标题与辅助文案",
    card: "CardGroupEditorSingle · 封面 + 文案",
    size: "328 / 362 / 396dp 宽 · 184dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
    gradient: {
      cssVariable: "--card-gradient-single-rgb",
      overlayHeight: "79dp",
      sampling: "封面下半部分主色；按 4bit/通道量化，跳过近黑与低饱和像素，取占比最高桶的均值",
      fallback: "generated/card-gradients.css",
    },
    detailRouting: { routes: ["editor-single", "editor-multi"], random: true },
  },
  {
    id: "v2_editor_one_app",
    group_type_code: "v2_editor_one_app",
    group_type_name: "V2-小编推荐-单应用",
    name: "小编推荐·单应用",
    title: "SectionTitleBar 标题 + 封面 + 文案 + 单应用行",
    card: "CardGroupEditorAppSingle · 封面 + 文案 + ListItemAppPage 行",
    size: "328 / 362 / 396dp 宽 · 246dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
    gradient: {
      cssVariable: "--card-gradient-multi-rgb",
      overlayHeight: "71dp",
      sampling: "封面下半部分主色；按 4bit/通道量化，跳过近黑与低饱和像素，取占比最高桶的均值",
      fallback: "generated/card-gradients.css",
    },
    detailRouting: { routes: ["editor-single"], random: false },
  },
  {
    id: "v2_mine_management",
    group_type_code: "v2_mine_management",
    group_type_name: "V2-我的主页-核心管理卡片组",
    name: "我的主页核心管理",
    title: "待更新/下载管理 + 空间管理入口 + 我的壁纸",
    card: "我的核心三段卡",
    size: "Phone 328dp / Pad 602dp · 自适应高",
    adaptation: "Phone 全宽纵向；Pad 横屏小游戏与壁纸半宽并排（各 602dp）",
    peek: "无露边",
  },
  {
    id: "v2_download_manager",
    group_type_code: "v2_download_manager",
    group_type_name: "V2-下载管理-任务与应用推荐组",
    name: "下载管理",
    title: "下载任务卡片 + 猜你喜欢 + 热门下载 + 底部暂停栏",
    card: "任务卡片 + 网格推荐 + 列表推荐 + 半模态弹窗",
    size: "Phone 360dp 通栏 · 自适应高",
    adaptation: "Phone 边距 16dp / 任务卡片行高 80dp、圆角 20dp",
    peek: "无露边",
  },
  {
    id: "v2_storage_uninstall",
    group_type_code: "v2_storage_uninstall",
    group_type_name: "V2-空间管理与卸载确认弹窗",
    name: "空间管理与卸载弹窗",
    title: "存储空间用量卡 + 筛选Chips + 多选应用列表 + 二次确认弹窗",
    card: "用量卡 + 多选列表 + 二次确认 Dialog",
    size: "通栏布局 · 弹窗 Phone 贴底全宽 / Pad 居中 512dp",
    adaptation: "Phone 边距 16dp / Pad 边距 30dp；Pad 弹窗背景动态模糊 blur(12px)",
    peek: "无露边",
  },
  {
    id: "v2_highlight_game_booking",
    group_type_code: "v2_highlight_game_booking",
    group_type_name: "V2-游戏预约",
    name: "游戏预约",
    title: "SectionTitleBar「游戏预约」+ 常规卡",
    card: "CardGroupRegular + ListItemApp Page 两字段：应用名 → 预约时间",
    size: "328 / 362 / 396dp 宽 · 228dp 高 · 图标 50dp",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1；文本组间距 3px，无行分隔线，按钮「预约」",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
  },
  {
    id: "v2_grid_banner",
    group_type_code: "v2_grid_banner",
    group_type_name: "V2-田字格卡组",
    name: "田字格卡组",
    title: "SectionTitleBar 标题 + 田字格卡横滑组",
    card: "GridBannerCard · 双色渐变背景 + 顶部居中标题 + 底部 160×106 裁切素材（按设计素材窗口裁切，不整图缩放）",
    size: "Phone 160×160dp / Pad 竖屏 173×160dp / Pad 横屏 190×160dp；标题 title3/bold 20dp，仅上内距 30dp；素材安全区 160×106dp",
    adaptation: "横滑整卡数 Phone 2 / Pad 竖屏 4 / Pad 横屏 6；卡间距 list_item_padding（Phone 8dp / Pad 16dp）；轨道末端保留 screen_margin 安全区（Phone 16dp / Pad 30dp）；背景从 9 个 functional level-2 颜色随机取两种做 45° 对角渐变",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp（目标 15，取整后实际为 14）",
    backgroundGradient: {
      angle: "45° 对角（Figma 135.28deg；Android GradientDrawable angle=315）",
      palette: "functional 九个色系的 level-2",
      pairing: "每张卡随机取两种互不相同的颜色；同一张卡重渲染时保持同一组配色",
      base: "ui-basic/bg/base-1",
    },
  },
];

/* 应用列表类模块组（3 个）。三者的版式同源——单列 / 双列 / 三列整宽 ListItemApp 行，
   列数只随窗口宽度变，不做横滑露边——差别只在字段数与图标尺寸：
   - v2_app_rank_list：2 个字段或加 Tag 标签，图标 56×56；
   - v2_secondary_page_app_list：3 个字段，一句话描述可替换 Tag 标签，图标 50×50；
   - v2_search_result_app_list：3 个字段，一句话描述可替换 Tag 标签，图标 50×50。
   它们不是卡片组，不参与露边公式，也不进单模块交付包（与 build-featured-modules 的
   11 个交付模块分开维护）。 */
export const APP_LIST_MODULE_GROUPS = [
  {
    id: "v2_secondary_page_app_list",
    group_type_code: "v2_secondary_page_app_list",
    group_type_name: "V2-二级页面应用列表",
    name: "二级页面应用列表",
    title: "SectionTitleBar 标题 + 整宽应用行列表",
    card: "ListItemApp Page · 图标 50dp + 名称 / 一句话描述 / 辅助信息三字段",
    size: "整行 · 行高 80dp · 内容区左右内距 4 / 18dp",
    adaptation: "单列 / 双列 / 三列：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；行列间距 0",
    peek: "无露边",
    fields: 3,
    iconSize: 50,
    entryFrom: ["v2_app_three", "v2_icon_text", "minigame_column_icon_list"],
    delivery: false,
  },
  {
    id: "v2_search_result_app_list",
    group_type_code: "v2_search_result_app_list",
    group_type_name: "V2-搜索结果应用列表",
    name: "搜索结果应用列表",
    title: "无段落标题；整宽应用行列表紧跟顶栏",
    card: "ListItemApp Page · 图标 50dp + 名称 / 一句话描述 / 辅助信息三字段",
    size: "整行 · 行高 80dp · 内容区左右内距 4 / 18dp",
    adaptation: "单列 / 双列 / 三列：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；行列间距 0",
    peek: "无露边",
    fields: 3,
    iconSize: 50,
    delivery: false,
  },
  {
    id: "v2_app_rank_list",
    group_type_code: "v2_app_rank_list",
    group_type_name: "V2-排行应用列表",
    name: "排行应用列表",
    title: "SectionTitleBar 标题 + 排行页整宽应用行列表",
    card: "ListItemApp Page · 图标 56dp + 名称 / 一句话描述两字段（或名称 / Tag 标签）",
    size: "整行 · 行高 80dp · 内容区左右内距 4 / 18dp",
    adaptation: "单列 / 双列 / 三列：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；行列间距 0",
    peek: "无露边",
    fields: 2,
    iconSize: 56,
    delivery: false,
  },
];

/* 秒玩 / 小游戏专用命名。与应用侧的 v2_* 分开维护：
 * 同一个卡片母版在秒玩落地时会换成小游戏语义（圆形图标、蓝色「秒玩」按钮），
 * 研发侧用 minigame_* 识别，不能拿应用组的 v2_* 代替。
 * 排行卡已合并：minigame_tops 与 minigame_categories 是同一套 UI，
 * 任一名都指向本组，minigame_categories 作为别名保留以兼容旧数据。 */
export const MINIGAME_MODULE_GROUPS = [
  {
    id: "minigame_horizontal_media_list",
    group_type_code: "minigame_horizontal_media_list",
    group_type_name: "Minigame-重点内容突出卡-沉浸式",
    name: "重点内容突出卡 · 沉浸式",
    title: "SectionTitleBar 标题 + 沉浸式媒体卡横滑组",
    card: "MinigameCardImmersive · 封面 + 播放 + 应用行",
    size: "328 / 362 / 396dp 宽 · 246dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1；小游戏语义：圆形图标 + 蓝色「秒玩」按钮",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
  },
  {
    id: "minigame_topics",
    group_type_code: "minigame_topics",
    group_type_name: "Minigame-小编推荐-多应用",
    name: "小编推荐 · 多应用",
    title: "SectionTitleBar 标题 + 卡内专题文案",
    card: "MinigameCardEditorMulti · 封面 + 65dp 文案 + 0.6dp 分隔线 + 74dp 四图标区",
    size: "328 / 362 / 396dp 宽 · 246dp 高",
    adaptation: "内容卡片并列：Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1；图标 50dp 圆形，按实际图标数均分",
    peek: "Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
  },
  {
    id: "minigame_column_icon_list",
    group_type_code: "minigame_column_icon_list",
    group_type_name: "Minigame-榜单卡组-3行组",
    name: "榜单卡组 · 3 行组",
    title: "SectionTitleBar 标题 + 每组 3 条 ListItemApp Page",
    card: "MinigameCardThreeRow · 3 行组",
    size: "Phone 336dp / Pad 竖屏 378dp / Pad 横屏 412dp 组宽",
    adaptation: "整组数：Phone 1 / Pad 竖屏 2 / Pad 横屏 3；组间距 0，起始内距 4 / 18dp",
    peek: "下一组第一行 APP icon 露出 Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp",
  },
  {
    id: "minigame_tops",
    group_type_code: "minigame_tops",
    group_type_name: "Minigame-榜单卡组-排行卡",
    name: "榜单卡组 · 排行卡",
    title: "卡内 SectionTitleBar 大 + 3 条 ListItemApp Card",
    card: "MinigameCardRanking · 卡内标题 + 3 条应用行",
    size: "Phone 261dp / Pad 竖屏 315dp / Pad 横屏 365dp · 246dp 高",
    adaptation: "整数卡宽：Phone 261 / Pad 竖屏 315 / Pad 横屏 365；最小宽 261dp",
    peek: "整数露边：Phone 75dp / Pad 竖屏 108dp / Pad 横屏 107dp",
    aliasCodes: ["minigame_categories"],
    note: "minigame_tops 与 minigame_categories 已合并为同一套 UI；任一名都指向本组。",
  },
];

const ALL_MODULE_GROUPS = [
  ...MODULE_GROUPS,
  ...MINIGAME_MODULE_GROUPS,
  ...APP_LIST_MODULE_GROUPS,
];

export const MODULE_GROUP_IDS = new Set(
  ALL_MODULE_GROUPS.flatMap((group) => [group.id, ...(group.aliasCodes || [])]),
);

export const moduleGroupById = (id) =>
  ALL_MODULE_GROUPS.find(
    (group) => group.id === id || (group.aliasCodes || []).includes(id),
  ) || null;

/* 内容带 → 模块组 id。返回 null 表示这一带不属于已登记的模块组。
 * 秒玩 / 小游戏的带先走 minigame_*，其余带仍按应用侧 v2_* 映射。 */
export const moduleGroupIdForBand = (band) => {
  if (!band) return null;
  if (band.appType === "小游戏" || band.appType === "秒玩") {
    if (band.type === "featureCard" && band.variant === "immersive") {
      return "minigame_horizontal_media_list";
    }
    if (band.type === "featureCard" && band.variant === "editorMulti") {
      return "minigame_topics";
    }
    if (band.type === "rankingCards") {
      if ((band.groups || []).includes("three")) return "minigame_column_icon_list";
      if ((band.groups || []).includes("card")) return "minigame_tops";
    }
  }
  if (band.appRowMode === "reservation") return "v2_highlight_game_booking";
  if (band.type === "gridBanner") return "v2_grid_banner";
  if (band.type === "gridTab") return "v2_icon_text";
  if (band.type === "appShelf") return "v2_app_one";
  if (band.type === "featureCard") {
    if (band.variant === "immersive") return "v2_highlight_immersive";
    if (band.variant === "regular") return "v2_highlight_normal";
    if (band.variant === "editorAppSingle") return "v2_editor_one_app";
    if (band.variant === "editorMulti") return "v2_editor_app";
    if (band.variant === "editorSingle") return "v2_editor_text";
  }
  if (band.type === "rankingCards") {
    if ((band.groups || []).includes("three")) return "v2_app_three";
    if ((band.groups || []).includes("card")) return "v2_app_rank";
  }
  return null;
};
