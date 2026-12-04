/* 组件登记表 · 站点与生成器共用的唯一来源
 *
 * 三部分，全部是纯数据与纯工厂函数，不含 JSX，所以 scripts/ 下的 Node 生成器可以直接 import：
 *   1. 导航与组件编号      navGroups / itemMeta / componentIds / componentNumbers
 *   2. 交付信息与页面文案  componentReferences / pageDescriptions
 *   3. 页面编排数据        componentPreviewPlan / componentModulePlan
 *                        + 工厂 cvItem / cvGroup / groupCard / pvStep
 *                        + 安装流状态样件 INSTALL_FLOW_SAMPLES / progressButtonItems
 *
 * 搬出 main.jsx 的原因：真机预览生成器要在构建期知道「某个组件 key 对应哪个交付包、
 * 组件本体在 Demo 里的 selector、状态流每一步怎么走」。这些以前只存在于 .jsx 里，
 * Node 拿不到，只能手抄一份，于是必然和站点展示不同步。
 * 内容与 main.jsx 原文件逐字节相同（只加了 export 前缀），搬迁不改任何取值。
 */

// ---- 1. 导航与组件编号，2 / 3 见下方分节 ----
export const navGroups = [
  {
    title: "开始",
    items: [
      ["introduction", "概览"],
      ["principles", "使用原则"],
      ["product-framework", "产品框架"],
    ],
  },
  {
    title: "组件",
    items: [
      ["button", "按钮"],
      ["search", "搜索"],
      ["switch", "Switch"],
      ["tag", "Tag"],
      ["menu", "Menu"],
      ["toast", "Toast"],
      ["tabs", "Tab"],
      ["list", "List"],
      ["card-groups", "卡片组"],
      ["badge", "徽章"],
      ["icon", "图标"],
      ["system", "System"],
      ["bottom-navigation", "Bottom Navigation"],
      ["bottom-action-bar", "Bottom Action Bar"],
      ["checkbox", "Checkbox"],
      ["empty-state", "Empty State"],
      ["pull-to-refresh", "Pull to Refresh"],
      ["accessory-image", "Accessory Image"],
      ["title-bar-secondary", "TitleBarSecondary"],
      ["player", "Player"],
      ["sidebar", "Sidebar"],
    ],
  },
  {
    title: "基础变量",
    items: [
      ["colors", "颜色"],
      ["spacing", "间距"],
      ["responsive", "Responsive"],
      ["sizing", "Sizing"],
      ["width", "Width"],
      ["height-radius", "Height & Radius"],
      ["typography", "字体"],
      ["styles", "颜色与效果样式"],
      ["app-data", "应用数据源"],
    ],
  },
  {
    title: "真机预览",
    items: [["device-preview", "真机预览"], ["popup-preview", "弹窗预览"]],
  },
  {
    /* 走查流程是流程文档，不属于组件清单：单独成组，避免被 componentIds 认成组件。 */
    title: "走查",
    items: [["walkthrough", "走查流程"]],
  },
  {
    title: "研发交付",
    items: [
      ["xml", "Android XML"],
      ["source", "来源追溯"],
    ],
  },
  {
    /* 生图是规范 + 流程文档，不是组件：单独成组，避免被 componentIds 认成组件。 */
    title: "生图",
    items: [["imagegen", "田字格生图"]],
  },
  {
    /* 全局交互规范是独立规范文档，不是组件：单独成组，避免被 componentIds 认成组件。 */
    title: "交互规范",
    items: [["popup-motion", "全局交互规范（弹窗 · 转场 · 刷新 · 阴影）"]],
  },
];

export const itemMeta = Object.fromEntries(
  navGroups.flatMap((group) =>
    group.items.map(([id, label]) => [id, { id, label, group: group.title }]),
  ),
);
export const componentIds = new Set(
  navGroups.find((group) => group.title === "组件").items.map(([id]) => id),
);

export const componentNumbers = {
  button: "C-001",
  search: "C-002",
  switch: "C-003",
  tag: "C-004",
  menu: "C-005",
  toast: "C-006",
  tabs: "C-007",
  list: "C-008",
  badge: "C-009",
  icon: "C-010",
  system: "C-011",
  "bottom-navigation": "C-012",
  "bottom-action-bar": "C-013",
  checkbox: "C-014",
  "empty-state": "C-015",
  "pull-to-refresh": "C-016",
  "accessory-image": "C-017",
  "title-bar-secondary": "C-018",
  player: "C-019",
  "card-groups": "C-020",
  sidebar: "C-021",
};
export const componentReferences = {
  button: {
    parts: ["Button", "ButtonLink", "ProgressButton", "ButtonFloating"],
    tokens: [
      "functional/green/6",
      "on-accent/default",
      "r/full",
      "h/m2",
      "p/button/m2",
    ],
    android: [
      "@layout/lenovo_button_primary_m",
      "@drawable/lenovo_button_primary_selector",
    ],
  },
  search: {
    parts: ["SearchField", "Icon / Search", "Icon / Close"],
    tokens: [
      "ui-basic/bg/base/3",
      "ui-basic/line/4",
      "r/full",
      "shadow-floating",
    ],
    android: [
      "@layout/lenovo_search_field_resting",
      "@drawable/lenovo_search_field_resting_bg",
    ],
  },
  switch: {
    parts: ["Switch track", "Switch knob"],
    tokens: ["functional/green/6", "on-accent/default", "r/full", "h/m2"],
    android: ["@layout/lenovo_switch_on", "@drawable/lenovo_switch_on_bg"],
  },
  tag: {
    parts: ["Tag label", "Tag icon"],
    tokens: [
      "functional/red/6",
      "ui-basic/fill/element/2",
      "r/full",
      "font/subtitle/12",
    ],
    android: ["@layout/lenovo_tag_in_use", "@drawable/lenovo_tag_authority_bg"],
  },
  menu: {
    parts: ["Menu surface", "Menu item", "Menu item pressed", "Icon"],
    tokens: [
      "ui-basic/bg/base/3",
      "ui-basic/fill/element/3",
      "r/l2",
      "shadow-card",
    ],
    android: ["@layout/lenovo_menu", "@drawable/lenovo_menu_bg"],
  },
  toast: {
    parts: ["Toast surface", "Toast icon", "Toast text"],
    tokens: [
      "ui-basic/bg/base/3",
      "ui-basic/text/1",
      "r/full",
      "shadow-floating",
    ],
    android: ["@layout/lenovo_toast_text", "@drawable/lenovo_toast_bg"],
  },
  tabs: {
    parts: ["Text Tab", "Segmented Tab", "Chips Tab", "Tab icon"],
    tokens: [
      "functional/green/6",
      "ui-basic/fill/element/2",
      "r/full",
      "p/button/m2",
    ],
    android: ["@layout/lenovo_tabs_text_*", "@layout/lenovo_tabs_segmented_*"],
  },
  list: {
    parts: [
      {
        name: "ListItemAppPage Element",
        role: "Parent element",
        node: "1013:104927",
        dimensions: "Fill x 80dp",
        spacing: "Content 0dp · Text to button 8dp",
        android: "@layout/lenovo_list_app_item",
      },
      {
        name: "Accessory Image / AppIcon",
        role: "Referenced component",
        node: "227:23815",
        dimensions: "80 x 80dp hot area · 56 x 56dp icon",
        spacing: "AppIcon to text 0dp",
        android: "@layout/lenovo_accessory_image_appicon",
      },
      {
        name: "Text content",
        role: "Child content",
        node: "1013:104927",
        dimensions: "Hug content",
        spacing: "Items and tags 4dp",
        android: "@id/list_item_content",
      },
      {
        name: "Button / M",
        role: "Referenced component",
        node: "Button component",
        dimensions: "M · Hug width",
        spacing: "Text to button 8dp",
        android: "@layout/lenovo_button_primary_m",
      },
      {
        name: "DividerInRow",
        role: "Referenced component",
        node: "System / Divider",
        dimensions: "Fill x 1dp",
        spacing: "Pinned outside pressed content",
        android: "@drawable/lenovo_system_divider",
      },
      {
        name: "SectionTitleBar",
        role: "Referenced component",
        node: "232:41237",
        dimensions: "Fill x 40dp",
        spacing: "screen_margin / app_group_padding",
        android: "@layout/lenovo_section_title_bar",
      },
    ],
    tokens: [
      "ui-basic/bg/base/1",
      "ui-basic/line/1",
      "responsive-list_item_padding",
      "font/list/primary",
      "screen_margin",
      "app_group_padding",
    ],
    android: [
      "@layout/lenovo_list_app_item",
      "@layout/lenovo_list_collection_card",
    ],
  },
  badge: {
    parts: ["Badge count", "Badge dot"],
    tokens: [
      "functional/red/6",
      "on-accent/default",
      "r/full",
      "font/d-din-exp",
    ],
    android: ["@layout/lenovo_badge_count", "@drawable/lenovo_badge_count_bg"],
  },
  icon: {
    parts: ["Icon asset", "Icon style", "Icon source"],
    tokens: ["size/24", "ui-basic/text/1", "Light / Dark pair"],
    android: ["res/drawable/ic_*_{style}.xml"],
  },
  system: {
    parts: ["Status bar", "Home indicator", "Scrollbar", "Divider"],
    tokens: [
      "ui-basic/text/2",
      "ui-basic/line/1",
      "ui-advanced/gradient/scroll-overlay",
    ],
    android: [
      "@layout/lenovo_system_status_bar",
      "@drawable/lenovo_system_divider",
    ],
  },
  "bottom-navigation": {
    parts: ["Navigation bar", "Navigation item", "Badge", "Icon"],
    tokens: [
      "functional/green/6",
      "ui-basic/fill/element/2",
      "r/full",
      "shadow-floating",
      "h/l3",
      "size/14",
    ],
    android: [
      "@layout/lenovo_bottom_navigation_bar_phone",
      "@layout/lenovo_bottom_navigation_bar_pad",
    ],
  },
  "bottom-action-bar": {
    parts: [
      "Action bar",
      "Primary button",
      "Secondary button",
      "Scroll overlay",
    ],
    tokens: [
      "functional/green/6",
      "ui-basic/bg/base/3",
      "r/full",
      "spacing/padding/20",
    ],
    android: [
      "@layout/lenovo_bottom_action_bar_one",
      "@layout/lenovo_bottom_action_bar_two",
    ],
  },
  checkbox: {
    parts: ["Checkbox box", "Check icon", "Indeterminate icon"],
    tokens: ["functional/green/6", "on-accent/default", "r/full", "opacity/30"],
    android: ["@layout/lenovo_checkbox", "@drawable/lenovo_checkbox_checked"],
  },
  "empty-state": {
    parts: ["Empty illustration", "Empty copy", "Action button", "Loading"],
    tokens: ["ui-basic/text/1", "ui-basic/text/2", "ui-basic/fill/element/2", "ui-basic/bg/base/3", "font/body/1"],
    android: [
      "@layout/lenovo_empty_state",
      "@layout/lenovo_empty_state_illustration",
      "@drawable/lenovo_empty_state_illustration",
      "@layout/lenovo_empty_state_loading_vertical",
    ],
  },
  "pull-to-refresh": {
    parts: ["Pull indicator", "Loading icon", "Success icon"],
    tokens: ["functional/green/6", "ui-basic/text/2", "spacing/height"],
    android: [
      "@layout/lenovo_pull_to_refresh_pull_down",
      "@layout/lenovo_pull_to_refresh_success",
    ],
  },
  "accessory-image": {
    parts: ["App icon", "Icon with background", "Selected app"],
    tokens: ["ui-basic/bg/base/3", "ui-basic/line/1", "r/l1"],
    android: [
      "@layout/lenovo_accessory_image_appicon",
      "@layout/lenovo_accessory_icon_with_bg_default",
    ],
  },
  "title-bar-secondary": {
    parts: ["Search field", "Title bar", "Download action", "Floating button"],
    tokens: [
      "ui-basic/bg/base/3",
      "shadow-floating",
      "r/full",
      "font/title/16",
    ],
    android: [
      "@layout/lenovo_title_bar_secondary_phone",
      "@layout/lenovo_title_bar_secondary_default",
    ],
  },
  player: {
    parts: ["Player button", "Play icon", "Pressed state"],
    tokens: ["ui-basic/bg/base/3", "on-accent/default", "r/full", "h/m2"],
    android: [
      "@layout/lenovo_player_button_off_m",
      "@layout/lenovo_player_button_on_m",
    ],
  },
  "card-groups": {
    parts: [
      "重点内容突出卡 / 沉浸式",
      "重点内容突出卡 / 常规",
      "小编推荐 / 单个",
      "小编推荐 / 多应用",
    ],
    tokens: [
      "ui-basic/fill/element/2",
      "ui-basic/text/1",
      "ui-basic/text/2",
      "functional/green/6",
      "r/l1",
      "r/m2",
    ],
    android: [
      "@layout/lenovo_card_group_featured",
      "@layout/lenovo_card_group_editor",
    ],
  },
  sidebar: {
    parts: ["智能生成入口", "分类入口", "分类容器", "底部入口"],
    tokens: [
      "ui-advanced/fill/list-item-card",
      "ui-basic/text/1",
      "ui-basic/text/2",
      "r/m3",
      "r/full",
      "h/l3",
      "p/button/m2",
      "size/14",
      "weight/regular",
    ],
    android: [
      "@layout/lenovo_sidebar_phone",
      "@layout/lenovo_sidebar_pad",
    ],
  },
};
/* 搜索结果预览的 Banner 槽位：用现有 AccessoryImage 与文案组合。 */
export const searchResultPreviewAssets = {
  banner: {
    node: "233:58145",
    art: "/device-preview/search-banner/art.png",
    scrim: "/device-preview/search-banner/scrim.png",
    alt: "九月畅玩卡",
    label: "热门活动",
  },
};

export const pageDescriptions = {
  button: "Button · 主操作、辅助动作与状态反馈。",
  search: "SearchField · Resting、active 与 value 输入状态。",
  switch: "Switch · on / off 与禁用状态。",
  tag: "Tag · 权威、时效、社交、警示热门、图标标签与推荐角标。",
  menu: "Menu · 带图标的快捷操作列表。",
  toast: "Toast · 轻量操作反馈。",
  tabs: "Tabs · 文本、图片、分段、Chips 与 Grid Tab 变体。",
  list: "List · 应用列表、集合卡片与信息分组。",
  badge: "Badge · 数字、圆点和溢出状态。",
  icon: "Icon Library · 搜索并检查公控图标资源。",
  system: "System · 状态栏、滚动条、渐隐和分隔线。",
  "bottom-navigation": "Bottom Navigation Bar · Phone / Pad 导航结构。",
  "bottom-action-bar": "Bottom Action Bar · 固定底部操作组合。",
  checkbox: "Checkbox · 选中、未选中、不可选与禁用。",
  "empty-state": "Empty State · 空状态及加载反馈。",
  "pull-to-refresh": "PullToRefresh · 下拉刷新状态反馈。",
  "accessory-image": "Accessory Image · 应用图标与辅助图像。",
  "title-bar-secondary": "TitleBarSecondary · 搜索、默认、标题、详情、专题和弹窗页面栏。",
  player: "Player · 播放控件尺寸和状态。",
  "card-groups": "Card Groups · 重点突出位卡与小编卡。",
  sidebar: "Sidebar · 分类页左栏与底部次级入口。",
  colors: "颜色变量 · 语义、公控与功能色阶。",
  spacing: "Spacing · 内距、间距与元素间隔。",
  responsive: "Responsive · Phone / Pad 响应式变量。",
  sizing: "Sizing · 基础尺寸与控件高度。",
  width: "Width · 组件最小宽度与固定宽度。",
  "height-radius": "Height & Radius · 控件高度与圆角变量。",
  typography: "Typography · 字体族、字号、行高和字重。",
  styles: "Paint & Effect Styles · 渐变和阴影样式资源。",
  "app-data": "Accessory Image 和 List 使用的统一应用数据。",
  xml: "Android XML · 基础变量及组件资源包。",
  source: "Source Traceability · 设计数据与生成资源映射。",
  principles: "先建立变量语义，再组合组件并输出 Android 资源。",
  "product-framework": "Phone / Pad 页面骨架、适配规则与交互验收。",
  "device-preview":
    "真机预览 · 单台虚拟设备，三尺寸 × 深浅模式，屏内可全场景交互；组件一改预览跟着变。",
  walkthrough:
    "走查全流程 · 触发条件、八阶段、判定阈值与交付结构；规则由 05-docs 同步生成。",
  imagegen:
    "田字格生图 · 两元素合一、磨砂玻璃质感、5:3 透明底；规则由 05-docs 同步生成。",
  "popup-motion":
    "全局交互 · 弹窗与遮罩、页面转场、刷新加载、阴影与动效档位；规则由 05-docs/merged-popup-motion-spec.md 同步生成。",
};



/* 安装流状态样件：把 Button / ProgressButton 的基础元素按安装流程拼出来，
   与顶部预览模块共用同一套设计变量。组件本体没有被改动，这里只是页面编排层的
   组合样件，用来把「安装全流程」的 10 个状态各拍成一张静置卡。 */
export const INSTALL_FLOW_SAMPLES = [
  ["install", "安装", "默认安装 · 点击后进入下载", { kind: "button", label: "安装" }],
  ["progress-0", "进度 0%", "开始下载 · 0%", { kind: "progress", label: "0%", progress: 0 }],
  ["progress-50", "进度 50%", "下载中 · 50%", { kind: "progress", label: "50%", progress: 50 }],
  ["progress-100", "进度 100%", "下载中 · 100%", { kind: "progress", label: "100%", progress: 100 }],
  /* 暂停态不画进度蒙层：蒙层会从「继续」中间切过去，一半白字一半绿字。
     蒙层宽度归零，只留 element-2 底色 + green-6 主色文字。 */
  ["paused", "暂停 / 继续", "下载中点暂停，数字位变成「继续」；暂停时不画进度蒙层", { kind: "progress", label: "继续", progress: 50, paused: true }],
  ["to-install", "去安装", "下载完成 · 尚未安装", { kind: "button", label: "去安装" }],
  ["installing", "安装中", "已发起安装 · 系统安装中", { kind: "progress", label: "安装中", progress: 100 }],
  ["open", "打开", "安装完成 · 打开应用", { kind: "button", label: "打开" }],
  ["retry", "重试", "安装失败 · 重试", { kind: "button", label: "重试" }],
  ["update", "更新", "有新版本 · 更新", { kind: "button", label: "更新" }],
];

/* 强调绿安装按钮只有 S / M / L 三档，三档共用 INSTALL_FLOW_SAMPLES 的同一套状态。 */
export const installFlowItems = (appearance, size) =>
  INSTALL_FLOW_SAMPLES.map(([key, label, note, sampleState]) => ({
    key: `${appearance}-${size.toLowerCase()}-${key}`,
    label,
    note,
    sample: "install",
    sampleState,
    appearance,
    size,
  }));

/* ProgressButton 本体卡（基础元素 ELEMENT · 03）：与顶部预览模块同源的 M 样件，
   不再抓 Demo 里那枚大胶囊。只放 ProgressButton 自己的 4 个进度状态；
   默认 / 白色两套配色是同层级分组，用卡头 tabs 切换（等同切换按钮）。 */
export const PROGRESS_BUTTON_STATE_KEYS = ["progress-0", "progress-50", "progress-100", "paused"];
export const progressButtonItems = (appearance) =>
  INSTALL_FLOW_SAMPLES.filter(([key]) => PROGRESS_BUTTON_STATE_KEYS.includes(key)).map(
    ([key, label, note, sampleState]) => ({
      key: appearance + "-" + key,
      label,
      note,
      sample: "install",
      sampleState,
      appearance,
    }),
  );

/* 页面编排层 · 逐页模块编排表
 *
 * 这张表只声明「页面怎么排」：模块 → 大组 → 变体卡 → 组件本体在 Demo 中的位置。
 * 组件本体样式不在这里定义，任何情况下都不修改组件本体。
 *
 * 划分判据（与 list 内容区一致）：
 *   变体只是元素自身的状态或尺寸 → 并入「基础元素」，用卡头 tabs 分组；
 *   变体是本体之外的衍生族群     → 保留「变体」模块。
 *
 * groups[].activate：JS 渲染型 Demo 需要先点击的控件，隔离组件本体前按顺序执行。
 */
/* activateOnce：Demo 的激活控件如果是「切换」语义（例 .demo-button 的 .is-pressed 靠焦点
 * 点击来回翻转），静置卡只能点一次，否则主题切换重新隔离时会把状态翻回去。
 * 「渲染」语义的激活控件（点一下重建 DOM 并显示目标状态）仍然每次重新执行。 */
/* text：编排层占位文案。基础元素只展示元件本身的结构与配色，不需要把语意写在标签里，
 * 所以卡片可以在隔离 Demo 组件后把可见文案换成占位字段（组件本体源码与样式不动）。 */
export const cvItem = (key, label, note, selector, activate = [], activateOnce = false, text = "", extra = {}) => ({
  key, label, note, selector, activate, activateOnce, text, ...extra,
});
export const cvGroup = (key, label, items) => ({ key, label, items });
/* 大组卡：基础元素模块里「一个元件 = 一张并列卡」（ELEMENT · 01–0N），
   卡内同层级的规格差异（尺寸 / 结构 / 场景）才用卡头 tabs 或卡内分节。
   与 list 内容区一致：AppCollection / ListItemApp / ListIteText / SectionTitleBar 四张并列卡。 */
export const groupCard = (cardKicker, cardTitle, cardNote, groups, extra = {}) => ({ cardKicker, cardTitle, cardNote, groups, ...extra });

/* Button 基础元素：7 种风格 × 7 种结构，直接由 Demo 表格的行列推导。 */
export const BUTTON_STYLE_ROWS = [
  ["ghost-green", "无背景绿", 2],
  ["default", "默认", 3],
  ["green", "绿色", 4],
  ["blue", "蓝色", 5],
  ["black", "黑色", 6],
  ["inverse", "反白黑字", 7],
  ["white", "白色", 8],
];
export const BUTTON_SHAPES = [
  ["text-s", "Text S", "s", "text"],
  ["text-m", "Text M", "m", "text"],
  ["text-l", "Text L", "l", "text"],
  ["icon-text-s", "Icon + Text S", "s", "icon-text-s"],
  ["icon-text-m", "Icon + Text M", "m", "icon-text-m"],
  ["icon-s", "Icon S", "s", "icon-only"],
  ["icon-m", "Icon M", "m", "icon-only"],
];

/* 预览模块：每个组件页顶部只放一个最常用规格的交互样件。
 *   steps    —— 组件本体的状态流：点一下样件推进到下一步，再按该步的 activate 触发
 *               Demo 的状态控件（JS 渲染型 Demo 必须先点控件才会出现对应状态）。
 *               单步配置表示状态变化完全由 Demo 自身的交互承担（下拉刷新、菜单按压等）。
 * 边界态（按压 / 重试 / 更新 / 禁用）仍留在变体模块，预览模块只负责一条完整状态流。 */
export const pvStep = (label, selector, activate = []) => ({ label, selector, activate });

export const componentPreviewPlan = {
  button: {
    cardTitle: "Button · 交互预览",
    cardNote: "强调绿 M 按钮；点击按钮本体依次推进安装全流程，S / M / L 共用同一套状态。",
    flow: "安装 → 下载 → 暂停 / 继续 → 打开",
    install: true,
    appearance: "green",
    size: "M",
  },
  search: {
    cardTitle: "SearchField · 交互预览",
    cardNote: "Resting 输入框；点击输入框本体推进四种输入状态。",
    flow: "Resting → active1 → active2 → value",
    steps: [
      pvStep("Resting", '.search-demo-state[data-search-demo-field="Resting"] .search-demo-field', ['[data-search-demo-state="Resting"]']),
      pvStep("active1", '.search-demo-state[data-search-demo-field="active1"] .search-demo-field', ['[data-search-demo-state="active1"]']),
      pvStep("active2", '.search-demo-state[data-search-demo-field="active2"] .search-demo-field', ['[data-search-demo-state="active2"]']),
      pvStep("value", '.search-demo-state[data-search-demo-field="value"] .search-demo-field', ['[data-search-demo-state="value"]']),
    ],
  },
  switch: {
    cardTitle: "Switch · 交互预览",
    cardNote: "默认 ON；点击开关本体切换 ON / OFF。",
    flow: "ON ↔ OFF",
    steps: [
      pvStep("ON · 默认", '.switch-demo-option[data-switch-demo-value="on"] .switch-demo-track', ['[data-switch-demo-value="on"]']),
      pvStep("OFF · 默认", '.switch-demo-option[data-switch-demo-value="off"] .switch-demo-track', ['[data-switch-demo-value="off"]']),
    ],
  },
  menu: {
    cardTitle: "Menu · 列表卡片交互预览",
    cardNote: "208dp 菜单卡片（描边 + r_l2 + card shadow）；点击菜单项切换按压态。",
    flow: "默认 → 按压（菜单项单选）",
    steps: [pvStep("按压态", ".menu")],
  },
  toast: {
    cardTitle: "Toast · 交互预览",
    cardNote: "点击轻提示本体切换纯文本 / Icon + Text。",
    flow: "纯文本 ↔ Icon + Text",
    hide: [".toast-demo-controls", ".toast-demo-live"],
    steps: [
      pvStep("纯文本", ".toast-demo-component", ['[data-toast-demo-variant="text"]']),
      pvStep("Icon + Text", ".toast-demo-component", ['[data-toast-demo-variant="icon-text"]']),
    ],
  },
  "bottom-navigation": {
    cardTitle: "BottomNavigationBar · 交互预览",
    cardNote: "Phone 4 项导航；点击导航项切换选中态。",
    flow: "首页 → 名称 → 秒玩 → 我的",
    steps: [pvStep("Phone · 4 项", ".bottom-navigation-demo-bar", ['[data-bottom-navigation-demo-variant="phone"]'])],
  },
  player: {
    cardTitle: "PlayerButton · 交互预览",
    cardNote: "M · 64dp 播放按钮；点击按钮本体切换按压态。",
    flow: "未按压 ↔ 按压",
    steps: [
      pvStep("pressed=off", '.player-demo-button[data-player-demo-variant="off-m"]'),
      pvStep("pressed=on", '.player-demo-button[data-player-demo-variant="on-m"]'),
    ],
  },
  checkbox: {
    cardTitle: "Checkbox · 交互预览",
    cardNote: "默认未选中；点击选择框本体推进三态。",
    flow: "未选中 → 选中 → 不可选",
    steps: [
      pvStep("未选中", '.checkbox-demo-control[data-checkbox-demo-state="default-unchecked"]'),
      pvStep("选中", '.checkbox-demo-control[data-checkbox-demo-state="default-checked"]'),
      pvStep("不可选", '.checkbox-demo-control[data-checkbox-demo-state="default-indeterminate"]'),
    ],
  },
  "pull-to-refresh": {
    cardTitle: "PullToRefresh · 交互预览",
    cardNote: "Pull down 起手；点击组件本体走完四个状态。",
    flow: "Pull down → Release → Loading → Success",
    steps: [pvStep("刷新状态流", "[data-pull-demo-preview]", ['[data-pull-demo-state="pull-down"]'])],
  },
  "empty-state": {
    cardTitle: "EmptyState · 交互预览",
    cardNote: "Empty 无按钮；点击空状态本体推进四种形态。",
    flow: "Empty → 有按钮 → 缺省图 → Loading",
    steps: [
      pvStep("Empty / 无按钮", '[data-empty-demo-panel="empty-no-button"]', ['[data-empty-demo-mode="empty-no-button"]']),
      pvStep("Empty / 有按钮", '[data-empty-demo-panel="empty-button"]', ['[data-empty-demo-mode="empty-button"]']),
      pvStep("Empty / 缺省图", '[data-empty-demo-panel="empty-illustration"]', ['[data-empty-demo-mode="empty-illustration"]']),
      pvStep("Loading / Vertical", '[data-empty-demo-panel="loading"]', ['[data-empty-demo-mode="loading"]', '[data-empty-demo-layout="vertical"]']),
    ],
  },
  /* Tabs 有五种同等级的标签页规格（文本 / 图片 / 分段 / Chips / Grid Tab），预览按 list 卡片
     一条一张平铺（Chips 分 M / S 两张）；同规格内部的项数与响应式差异（Text 5 项 /
     5+ 滚动、Segmented 2 / 4 项、Grid Tab Phone / Pad）属于基础元素模块的覆盖范围。 */
  tabs: {
    description: "五种标签页规格各自独立成卡（Chips 分 M / S），点击组件本体切换选中态；项数与响应式差异保留在基础元素模块。",
    entries: [
      {
        cardTitle: "Text Tab",
        cardNote: "文本标签页 · 4 项等分。",
        flow: "4 项等分",
        steps: [pvStep("Text Tab / 4", ".tabs-demo-card:nth-child(1) .tabs-demo-specimen", ['[data-tabs-demo-variant="text-4"]'])],
      },
      {
        cardTitle: "Text Tab / Image",
        cardNote: "图片标签页 · 首项槽位。",
        flow: "图片槽位",
        steps: [pvStep("Text Tab / Image", ".tabs-demo-card:nth-child(2) .tabs-demo-specimen", ['[data-tabs-demo-variant="text-image"]'])],
      },
      {
        cardTitle: "Segmented Tab",
        cardNote: "分段控件 · 3 项等分。",
        flow: "3 项分段",
        steps: [pvStep("Segmented Tab / 3", ".tabs-demo-card:nth-child(3) .tabs-demo-specimen", ['[data-tabs-demo-variant="segmented-3"]'])],
      },
      {
        cardTitle: "Chips Tab M",
        cardNote: "Chip 标签页 · 5 项。",
        flow: "横向 5 项 Chip",
        steps: [pvStep("Chips Tab M", ".tabs-demo-card:nth-child(4) .tabs-demo-specimen", ['[data-tabs-demo-variant="chips"]'])],
      },
      {
        cardTitle: "Chips Tab S",
        cardNote: "响应式 Chip 标签页 · 点击右侧箭头在收起 / 展开间切换。",
        flow: "收起 ↔ 展开",
        steps: [pvStep("Chips Tab S", ".tabs-demo-card:nth-child(5) .tabs-demo-specimen")],
      },
      {
        cardTitle: "Grid Tab",
        cardNote: "网格标签 · Phone 端 Element 跟随内容可横滑，点击 Element 查看按压态。",
        flow: "点击 Element",
        steps: [pvStep("Grid Tab / Phone", '.grid-tab-demo-bar[data-grid-tab-demo-bar="phone"]')],
      },
    ],
  },
  "bottom-action-bar": {
    cardTitle: "BottomActionBar · 交互预览",
    cardNote: "单按钮操作栏；点击操作栏按钮查看按压态。",
    flow: "默认 → 按压",
    steps: [pvStep("数量 = 1", ".bottom-action-demo-buttons", ['[data-bottom-action-demo-variant="one"]'])],
  },
  "title-bar-secondary": {
    cardTitle: "TitleBarSecondary · 交互预览",
    cardNote: "搜索栏起手；点击标题栏本体切换四种栏。",
    flow: "搜索栏 → 默认栏 → 标题栏 → 详情栏",
    steps: [
      pvStep("搜索栏", '.titlebar-demo-card[data-titlebar-demo-card="搜索栏"] .titlebar-demo-row'),
      pvStep("默认栏", '.titlebar-demo-card[data-titlebar-demo-card="默认栏"] .titlebar-demo-row'),
      pvStep("标题栏", '.titlebar-demo-card[data-titlebar-demo-card="标题栏"] .titlebar-demo-row'),
      pvStep("详情栏", '.titlebar-demo-card[data-titlebar-demo-card="详情栏"] .titlebar-demo-row'),
    ],
  },
  system: {
    cardTitle: "Scrollbar · 交互预览",
    cardNote: "独立滚动条；点击轨道触发滚动，滚动条渐显。",
    flow: "静置 → 滚动渐显",
    hide: [".system-demo-note", ".system-demo-scrollbar strong", ".system-demo-scrollbar small"],
    steps: [pvStep("Scrollbar", ".system-demo-scrollbar")],
  },
  sidebar: {
    cardTitle: "Sidebar · 交互预览",
    cardNote: "Phone 固定 88dp；点击分类入口切换选中态，中部列表可独立滚动。",
    flow: "默认 → 选择分类 → 底部入口",
    steps: [pvStep("Phone Sidebar", '.sidebar-demo[data-sidebar-kind="phone"]')],
  },
};

export const componentModulePlan = {
  switch: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "开关本体 · 默认态 ON / OFF 各自独立成卡。",
      cardTitle: "Switch · 开关本体",
      cardNote: "44 × 24dp 轨道；ON / OFF 默认态各自独立成卡。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("default", "默认", [
          cvItem("on", "ON · 默认", "44 × 24dp · functional/green-6", '.switch-demo-option[data-switch-demo-value="on"] .switch-demo-track', ['[data-switch-demo-disabled="false"]']),
          cvItem("off", "OFF · 默认", "44 × 24dp · ui-basic/fill/element-2", '.switch-demo-option[data-switch-demo-value="off"] .switch-demo-track', ['[data-switch-demo-disabled="false"]']),
        ]),
      ],
    },
    {
      id: "variants", index: "02", kicker: "VARIANTS · FLAT",
      title: "变体", description: "开关本体的禁用态 · ON / OFF 各自独立成卡。",
      cardTitle: "Switch · 禁用态",
      cardNote: "禁用态不可交互；ON / OFF 各自独立成卡。",
      cardKicker: "VARIANT · 01",
      groups: [
        cvGroup("disabled", "禁用", [
          cvItem("on", "ON · 禁用", "禁用态 · 不可交互", '.switch-demo-option[data-switch-demo-value="on"] .switch-demo-track', ['[data-switch-demo-disabled="true"]']),
          cvItem("off", "OFF · 禁用", "禁用态 · 不可交互", '.switch-demo-option[data-switch-demo-value="off"] .switch-demo-track', ['[data-switch-demo-disabled="true"]']),
        ]),
      ],
    },
  ],
  search: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "搜索框本体 · Resting / active / value 四种输入状态各自独立成卡。",
      cardTitle: "SearchField · 输入状态",
      cardNote: "Resting、active1、active2 与 value 状态平铺。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("state", "输入状态", [
          cvItem("resting", "Resting", "默认态 · 无光标", '.search-demo-state[data-search-demo-field="Resting"] .search-demo-field', ['[data-search-demo-state="Resting"]']),
          cvItem("active1", "active1", "聚焦 · 输入框展开", '.search-demo-state[data-search-demo-field="active1"] .search-demo-field', ['[data-search-demo-state="active1"]']),
          cvItem("active2", "active2", "聚焦 · 带清除按钮", '.search-demo-state[data-search-demo-field="active2"] .search-demo-field', ['[data-search-demo-state="active2"]']),
          cvItem("value", "value", "已输入内容", '.search-demo-state[data-search-demo-field="value"] .search-demo-field', ['[data-search-demo-state="value"]']),
        ]),
      ],
    },
  ],
  checkbox: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "选择框本体 · 默认态未选中 / 选中 / 不可选各自独立成卡。",
      cardTitle: "Checkbox · 选择框本体",
      cardNote: "默认态三态平铺；禁用态归入变体模块。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("default", "默认", [
          cvItem("unchecked", "未选中", "默认 · 灰色圆形填充", '.checkbox-demo-control[data-checkbox-demo-state="default-unchecked"]'),
          cvItem("checked", "选中", "默认 · 显示 Check Icon", '.checkbox-demo-control[data-checkbox-demo-state="default-checked"]'),
          cvItem("indeterminate", "不可选", "默认 · 显示 Minus Icon", '.checkbox-demo-control[data-checkbox-demo-state="default-indeterminate"]'),
        ]),
      ],
    },
    {
      id: "variants", index: "02", kicker: "VARIANTS · FLAT",
      title: "变体", description: "选择框本体的禁用态 · 未选中 / 选中 / 不可选各自独立成卡。",
      cardTitle: "Checkbox · 禁用态",
      cardNote: "禁用态不可交互；三态各自独立成卡。",
      cardKicker: "VARIANT · 01",
      groups: [
        cvGroup("disabled", "禁用", [
          cvItem("unchecked", "未选中", "禁用 · 灰色圆形填充", '.checkbox-demo-control[data-checkbox-demo-state="disabled-unchecked"]'),
          cvItem("checked", "选中", "禁用 · 显示 Check Icon", '.checkbox-demo-control[data-checkbox-demo-state="disabled-checked"]'),
          cvItem("indeterminate", "不可选", "禁用 · 显示 Minus Icon", '.checkbox-demo-control[data-checkbox-demo-state="disabled-indeterminate"]'),
        ]),
      ],
    },
  ],
  "pull-to-refresh": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "下拉刷新本体 · 四个状态各自独立成卡。",
      cardTitle: "PullToRefresh · 刷新状态",
      cardNote: "Pull down / Release / Loading / Success 四态平铺。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("state", "刷新状态", [
          cvItem("pull-down", "Pull down", "下拉即可刷新", '[data-pull-demo-preview]', ['[data-pull-demo-state="pull-down"]']),
          cvItem("release", "Release", "释放即可刷新", '[data-pull-demo-preview]', ['[data-pull-demo-state="release"]']),
          cvItem("loading", "Loading", "正在刷新…", '[data-pull-demo-preview]', ['[data-pull-demo-state="loading"]']),
          cvItem("success", "Success", "刷新成功", '[data-pull-demo-preview]', ['[data-pull-demo-state="success"]']),
        ]),
      ],
    },
  ],
  player: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "播放按钮本体 · 按尺寸分组，按压态各自独立成卡。",
      cardTitle: "PlayerButton · 播放控件",
      cardNote: "S 与 M 两组尺寸；按压 on / off 各自独立成卡。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("s", "S · 48dp", [
          cvItem("off-s", "pressed=off", "48 × 48dp · 未按压", '.player-demo-button[data-player-demo-variant="off-s"]'),
          cvItem("on-s", "pressed=on", "48 × 48dp · 按压 96%", '.player-demo-button[data-player-demo-variant="on-s"]'),
        ]),
        cvGroup("m", "M · 64dp", [
          cvItem("off-m", "pressed=off", "64 × 64dp · 未按压", '.player-demo-button[data-player-demo-variant="off-m"]'),
          cvItem("on-m", "pressed=on", "64 × 64dp · 按压 96%", '.player-demo-button[data-player-demo-variant="on-m"]'),
        ]),
      ],
    },
  ],
  menu: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "菜单项本体 · 默认与按压态各自独立成卡。",
      cardTitle: "MenuItem · 菜单项",
      cardNote: "按压态与默认态各自独立成卡。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("state", "按压态", [
          cvItem("off", "pressed=off", "192 × 40dp · 默认圆角 0", '.menu-item[data-menu-item="external-link"]'),
          cvItem("on", "pressed=on", "192 × 40dp · 圆角 r/m3 + 填充 element-3", '.menu-item.pressed'),
        ]),
      ],
    },
  ],
  toast: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "轻提示本体 · 纯文本与 icon + text 各自独立成卡。",
      cardTitle: "Toast · 轻提示",
      cardNote: "纯文本与 icon + text 两种内容类型。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("type", "内容类型", [
          cvItem("text", "纯文本", "仅文本内容", '[data-toast-demo-preview]', ['[data-toast-demo-variant="text"]', '[data-toast-demo-trigger]']),
          cvItem("icon-text", "Icon + Text", "图标 + 文本内容", '[data-toast-demo-preview]', ['[data-toast-demo-variant="icon-text"]', '[data-toast-demo-trigger]']),
        ]),
      ],
    },
  ],
  "bottom-navigation": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "底部导航本体 · Phone 与 Pad 两种导航项数量。",
      cardTitle: "BottomNavigationBar · 底部导航",
      cardNote: "Phone 4 项与 Pad 5 项两组。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("phone", "Phone · 4 项", [
          cvItem("phone", "Phone · 4 项", "320 × 56dp · 固定宽度 · 首页 / 名称 / 秒玩 / 我的", '.bottom-navigation-demo-bar', ['[data-bottom-navigation-demo-variant="phone"]']),
        ]),
        cvGroup("pad", "Pad · 5 项", [
          cvItem("pad", "Pad · 5 项", "320 × 56dp · 固定宽度 · 增加「学习」一项", '.bottom-navigation-demo-bar', ['[data-bottom-navigation-demo-variant="pad"]']),
        ]),
      ],
    },
  ],
  "bottom-action-bar": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "底部操作栏本体 · 按按钮数量与主次关系成卡。",
      cardTitle: "BottomActionBar · 底部操作栏",
      cardNote: "单按钮、双按钮与重点按钮三种组合。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("count", "按钮数量", [
          cvItem("one", "数量 = 1", "单按钮 · 撑满容器", '.bottom-action-demo-buttons', ['[data-bottom-action-demo-variant="one"]']),
          cvItem("two", "数量 = 2", "双按钮 · 次要 + 主要", '.bottom-action-demo-buttons', ['[data-bottom-action-demo-variant="two"]']),
          cvItem("primary", "数量 = 重点按钮", "重点按钮 · 次要 + 重点", '.bottom-action-demo-buttons', ['[data-bottom-action-demo-variant="primary"]']),
        ]),
      ],
    },
  ],
  badge: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "徽章本体 · 从圆点到四位以上逐级成卡。",
      cardTitle: "Badge · 徽章",
      cardNote: "圆点、1 位、2 位、3 位、4 位以上与 99+ 六种数值。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("value", "数值", [
          cvItem("dot", "简单", "圆点 · 无文字", '.badge-demo-item[data-badge-demo-value="dot"] .badge-demo-anchor'),
          cvItem("9", "单数", "1 位数字", '.badge-demo-item[data-badge-demo-value="9"] .badge-demo-anchor'),
          cvItem("18", "双数", "2 位数字", '.badge-demo-item[data-badge-demo-value="18"] .badge-demo-anchor'),
          cvItem("999", "3 位数", "3 位数字", '.badge-demo-item[data-badge-demo-value="999"] .badge-demo-anchor'),
          cvItem("9999", "4 位数以上", "超出后收敛", '.badge-demo-item[data-badge-demo-value="9999"] .badge-demo-anchor'),
          cvItem("99+", "更多", "99+ 收敛态", '.badge-demo-item[data-badge-demo-value="99+"] .badge-demo-anchor'),
        ]),
      ],
    },
  ],
  "empty-state": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "空状态本体 · 无按钮 / 有按钮 / 缺省图 / Loading 竖向 / Loading 横向。",
      cardTitle: "EmptyState · 空状态",
      cardNote: "无按钮、有按钮、缺省图；Loading 支持两种排布。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("form", "形态", [
          cvItem("no-button", "Empty / 无按钮", "标题 + 说明文案", '[data-empty-demo-panel="empty-no-button"]', ['[data-empty-demo-mode="empty-no-button"]']),
          cvItem("button", "Empty / 有按钮", "标题 + 说明 + 去发现按钮", '[data-empty-demo-panel="empty-button"]', ['[data-empty-demo-mode="empty-button"]']),
          cvItem("illustration", "Empty / 缺省图", "缺省图 + 标题 + 更多应用按钮", '[data-empty-demo-panel="empty-illustration"]', ['[data-empty-demo-mode="empty-illustration"]']),
          cvItem("loading-v", "Loading / Vertical", "竖向 Loading", '[data-empty-demo-panel="loading"]', ['[data-empty-demo-mode="loading"]', '[data-empty-demo-layout="vertical"]']),
          cvItem("loading-h", "Loading / Horizontal", "横向 Loading", '[data-empty-demo-panel="loading"]', ['[data-empty-demo-mode="loading"]', '[data-empty-demo-layout="horizontal"]']),
        ]),
      ],
    },
  ],
  system: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "滚动条与渐隐遮罩两类本体各自独立成卡 · Scrollbar、ScrollOverlay。",
      cards: [
        groupCard("ELEMENT · 01", "Scrollbar", "Scrollbar 12 × 120dp · ui-basic/line-3。", [
          cvGroup("scrollbar", "Scrollbar", [
            cvItem("scrollbar", "Scrollbar", "12 × 120dp · ui-basic/line-3", '.system-demo-scrollbar'),
          ]),
        ]),
        groupCard("ELEMENT · 02", "ScrollOverlay", "S / M / L 三档断点与反向遮罩。", [
          cvGroup("overlay", "ScrollOverlay", [
            cvItem("s", "Top-to-Bottom / S", "96dp", '.system-demo-overlay-item:nth-child(1) .system-demo-overlay'),
            cvItem("m", "Top-to-Bottom / M", "144dp", '.system-demo-overlay-item:nth-child(2) .system-demo-overlay'),
            cvItem("l", "Top-to-Bottom / L", "200dp", '.system-demo-overlay-item:nth-child(3) .system-demo-overlay'),
            cvItem("bottom", "Bottom-to-Top", "96dp · 反向", '.system-demo-overlay-item:nth-child(4) .system-demo-overlay'),
          ]),
        ]),
      ],
    },
  ],
  "accessory-image": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "辅助图像与图标底两类本体各自独立成卡 · AccessoryImage（应用 / 快应用）、IconWithBackground。",
      cards: [
        /* 应用与快应用是同一元件的两种使用场景（24 / 40 / 50 / 56 四档尺寸相同），
           场景差异放卡头 tabs，尺寸差异平铺在同一个 tab 内。 */
        groupCard("ELEMENT · 01", "AccessoryImage · 辅助图像", "应用与快应用各四档尺寸 · 24 / 40 / 50 / 56。", [
          cvGroup("app", "应用", [
            cvItem("24", "应用 · 24", "24dp 图像槽", '.accessory-demo-variant:nth-child(1) .accessory-demo-item:nth-child(1)'),
            cvItem("40", "应用 · 40", "40dp 图像槽", '.accessory-demo-variant:nth-child(1) .accessory-demo-item:nth-child(2)'),
            cvItem("50", "应用 · 50", "50dp 图像槽", '.accessory-demo-variant:nth-child(1) .accessory-demo-item:nth-child(3)'),
            cvItem("56", "应用 · 56", "56dp 图像槽", '.accessory-demo-variant:nth-child(1) .accessory-demo-item:nth-child(4)'),
          ]),
          cvGroup("quick", "快应用", [
            cvItem("24", "快应用 · 24", "24dp 图像槽 · 快应用圆角", '.accessory-demo-variant:nth-child(2) .accessory-demo-item:nth-child(1)'),
            cvItem("40", "快应用 · 40", "40dp 图像槽 · 快应用圆角", '.accessory-demo-variant:nth-child(2) .accessory-demo-item:nth-child(2)'),
            cvItem("50", "快应用 · 50", "50dp 图像槽 · 快应用圆角", '.accessory-demo-variant:nth-child(2) .accessory-demo-item:nth-child(3)'),
            cvItem("56", "快应用 · 56", "56dp 图像槽 · 快应用圆角", '.accessory-demo-variant:nth-child(2) .accessory-demo-item:nth-child(4)'),
          ]),
        ]),
        groupCard("ELEMENT · 02", "IconWithBackground", "图标底本体 2 种底形。", [
          cvGroup("icon-with-bg", "IconWithBg", [
            cvItem("round", "IconWithBg / 圆", "圆形底", '.accessory-demo > .accessory-demo-row > .accessory-demo-item:nth-child(1)'),
            cvItem("default", "IconWithBg / 默认", "默认圆角底", '.accessory-demo > .accessory-demo-row > .accessory-demo-item:nth-child(2)'),
          ]),
        ]),
      ],
    },
  ],
  "title-bar-secondary": [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "二级标题栏本体 · 六种基础栏型各自独立成卡。",
      cardTitle: "TitleBarSecondary · 二级标题栏",
      cardNote: "搜索栏 / 默认栏 / 标题栏 / 详情栏 / 专题栏 / 弹窗页面栏六种栏型。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("type", "栏型", [
          cvItem("search", "搜索栏", "825:137809 · 搜索框 + 关闭", '[data-titlebar-demo-card="搜索栏"] .titlebar-demo-surface'),
          cvItem("default", "默认栏", "825:138273 · 搜索框 + 下载", '[data-titlebar-demo-card="默认栏"] .titlebar-demo-surface'),
          cvItem("title", "标题栏", "882:176948 · 返回 + 标题 + 操作", '[data-titlebar-demo-card="标题栏"] .titlebar-demo-surface'),
          cvItem("detail", "详情栏", "882:178001 · 应用详情栏", '[data-titlebar-demo-card="详情栏"] .titlebar-demo-surface'),
          cvItem("topic", "专题栏", "5441:274190 · 外链 + 关闭", '[data-titlebar-demo-card="专题栏"] .titlebar-demo-surface'),
          cvItem("popup", "弹窗页面栏", "5714:78955 · 居中标题 + 关闭", '[data-titlebar-demo-card="弹窗页面栏"] .titlebar-demo-surface'),
        ]),
      ],
    },
    {
      id: "variants", index: "02", kicker: "VARIANTS · FLAT",
      title: "变体", description: "跨设备模式标题栏 · Phone / Pad 竖屏 / Pad 横屏。",
      cardTitle: "TitleBarSecondary · 模式标题栏",
      cardNote: "Phone 与 Pad 竖屏收起搜索；Pad 横屏默认展开搜索框。",
      cardKicker: "VARIANT · 01",
      groups: [
        cvGroup("device", "设备模式", [
          cvItem("phone", "Phone", "1588:7736 · 360 × 56dp · 搜索收起", '[data-titlebar-demo-mode-card] .titlebar-demo-mode-row.phone'),
          cvItem("pad-portrait", "Pad 竖屏", "800 × 86dp · 搜索收起", '[data-titlebar-demo-mode-card] .titlebar-demo-mode-row.pad-portrait'),
          cvItem("pad-landscape", "Pad 横屏", "1280 × 86dp · 搜索默认展开", '[data-titlebar-demo-mode-card] .titlebar-demo-mode-row.pad-landscape'),
        ]),
      ],
    },
  ],
  tabs: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "三类标签页本体各自独立成卡 · TextTab、Segmented、Chips。",
      cards: [
        groupCard("ELEMENT · 01", "TextTab", "TextTab 本体 4 种 · 等分、滚动与图片槽位。", [
          cvGroup("text", "TextTab", [
            cvItem("text-4", "Text Tab / 4", "4 项等分", '.tabs-demo-card:nth-child(1) .tabs-demo-specimen', ['[data-tabs-demo-variant="text-4"]']),
            cvItem("text-5", "Text Tab / 5", "5 项等分", '.tabs-demo-card:nth-child(1) .tabs-demo-specimen', ['[data-tabs-demo-variant="text-5"]']),
            cvItem("text-6", "Text Tab / 5+ Scroll", "超出后横向滚动", '.tabs-demo-card:nth-child(1) .tabs-demo-specimen', ['[data-tabs-demo-variant="text-6"]']),
            cvItem("text-image", "Text Tab / Image", "首项带图片槽位", '.tabs-demo-card:nth-child(2) .tabs-demo-specimen', ['[data-tabs-demo-variant="text-image"]']),
          ]),
        ]),
        groupCard("ELEMENT · 02", "Segmented", "分段控件本体 2 / 3 / 4 项。", [
          cvGroup("segmented", "Segmented", [
            cvItem("segmented-2", "Segmented Tab / 2", "2 项分段", '.tabs-demo-card:nth-child(3) .tabs-demo-specimen', ['[data-tabs-demo-variant="segmented-2"]']),
            cvItem("segmented-3", "Segmented Tab / 3", "3 项分段", '.tabs-demo-card:nth-child(3) .tabs-demo-specimen', ['[data-tabs-demo-variant="segmented-3"]']),
            cvItem("segmented-4", "Segmented Tab / 4", "4 项分段", '.tabs-demo-card:nth-child(3) .tabs-demo-specimen', ['[data-tabs-demo-variant="segmented-4"]']),
          ]),
        ]),
        groupCard("ELEMENT · 03", "Chips", "Chip 标签页本体 M / S。", [
          cvGroup("chips", "Chips", [
            cvItem("chips", "Chips Tab M", "横向 5 项 Chip", '.tabs-demo-card:nth-child(4) .tabs-demo-specimen', ['[data-tabs-demo-variant="chips"]']),
            cvItem("chips-s", "Chips Tab S Responsive", "响应式 Chip + 展开", '.tabs-demo-card:nth-child(5) .tabs-demo-specimen', ['[data-tabs-demo-variant="chips-s"]']),
          ]),
        ]),
        /* Grid Tab 并入 Tab 组件页：两个变体同屏平铺（不在卡头切换），
           Pad 本体 800dp 需要整行卡承载，所以该卡变体网格走单列（见 grid-tab-variant-grid）。 */
        groupCard(
          "ELEMENT · 04",
          "Grid Tab",
          "Grid Tab 本体 2 种 · 均按本体原尺寸展示：Phone 360dp Element 跟随内容可横滑，Pad 800dp Element 等分填充容器、不支持互动。",
          [
            cvGroup("grid-tab", "Grid Tab", [
              cvItem("grid-tab-phone", "Phone · 360dp", "360 × 40dp · Element 宽度跟随内容 · 支持左右滑动", '.grid-tab-demo-bar[data-grid-tab-demo-bar="phone"]', [], false, "", { fitToStage: false }),
              cvItem("grid-tab-pad", "Pad · 800dp", "800 × 40dp · Element 等分填充容器 · 原尺寸展示，超出卡片可横滑", '.grid-tab-demo-bar[data-grid-tab-demo-bar="pad"]', [], false, "", { fitToStage: false }),
            ]),
          ],
          { variantGridClass: "grid-tab-variant-grid" },
        ),
      ],
    },
  ],
  button: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "四类按钮本体各自独立成卡 · Button 本体按 7 种结构分组，ButtonLink / ProgressButton / ButtonFloating 各成一卡。",
      cards: [
        /* 按钮本体：7 种结构（尺寸 × 图文组合）是同层级分组，用卡头 tabs；
           每个 tab 内平铺同一结构的七种风格卡片。 */
        groupCard("ELEMENT · 01", "Button · 按钮本体",
          "按结构分 7 组 · Text / Icon + Text / Icon，每组平铺七种风格。",
          BUTTON_SHAPES.map(([shapeKey, shapeLabel, size, shape]) => ({
            key: shapeKey,
            label: shapeLabel,
            items: BUTTON_STYLE_ROWS.map(([styleKey, styleLabel, row]) =>
              cvItem(styleKey, styleLabel, shapeLabel, '.button-demo-table > .button-demo-row:nth-child(' + row + ') .demo-button.' + size + '.' + shape),
            ),
          }))),
        groupCard("ELEMENT · 02", "ButtonLink", "纯文字链接按钮 2 种。", [
          cvGroup("link", "ButtonLink", [
            cvItem("link", "ButtonLink", "纯文字链接按钮", '.button-demo-module .demo-link:nth-of-type(1)'),
            cvItem("link-chevron", "ButtonLink ›", "带 Chevron 的链接按钮", '.button-demo-module .demo-link:nth-of-type(2)'),
          ]),
        ]),
        /* 进度本体与预览同源：M 尺寸 + 同一套进度色，卡头 tabs 切换默认 / 白色。 */
        groupCard("ELEMENT · 03", "ProgressButton",
          "与预览同源的 M 进度按钮 · 默认 / 白色两套配色，各 4 个进度状态。", [
            cvGroup("default", "默认", progressButtonItems("default")),
            cvGroup("white", "白色", progressButtonItems("white")),
          ]),
        groupCard("ELEMENT · 04", "ButtonFloating", "悬浮按钮本体。", [
          cvGroup("floating", "ButtonFloating", [
            cvItem("default", "默认", "默认态", '.button-demo-module .demo-floating'),
          ]),
        ]),
      ],
    },
    {
      id: "variants", index: "02", kicker: "VARIANTS · FLAT",
      title: "变体", description: "按钮状态 · 安装全流程、按压与禁用三组。",
      cardTitle: "Button · 状态",
      cardNote: "强调绿 S / M / L 各 10 个安装状态；按压与禁用各 7 种风格。",
      cardKicker: "VARIANT · 01",
      groups: [
        ...["S", "M", "L"].map((size) =>
          cvGroup(`install-${size.toLowerCase()}`, `强调绿 · ${size}`, installFlowItems("green", size)),
        ),
        /* 按压态靠 Demo 自身的点击切换 .is-pressed：隔离前点一次该按钮，且只点一次。
           .button-demo-state 内的 7 个按钮由 styles 顺序生成，序号是「风格序号 + 1」
           （这里不是表格行号，表格行号是「风格序号 + 2」，含表头行）。 */
        cvGroup("pressed", "按压", BUTTON_STYLE_ROWS.map(([styleKey, styleLabel], styleIndex) => {
          const selector = '.button-demo-state-grid > .button-demo-state:nth-child(1) .demo-button:nth-of-type(' + (styleIndex + 1) + ')';
          return cvItem("pressed-" + styleKey, styleLabel, "按压态 · 按下 96%", selector, [selector], true);
        })),
        cvGroup("disabled", "禁用", BUTTON_STYLE_ROWS.map(([styleKey, styleLabel], styleIndex) =>
          cvItem("disabled-" + styleKey, styleLabel, "禁用态 · 不可交互", '.button-demo-state-grid > .button-demo-state:nth-child(2) .demo-button:nth-of-type(' + (styleIndex + 1) + ')'),
        )),
      ],
    },
  ],
  tag: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "三类标签本体各自独立成卡 · Tag（纯文字）、TagWithIcon 与推荐角标。",
      cards: [
        /* 标签本体只展示结构与语义配色，标签内不写具体语意例句，统一用占位文案；
           占位文字由编排层替换（Demo / 组件本体保持原样）。 */
        groupCard("ELEMENT · 01", "Tag · 标签本体", "权威 / 时效 / 社交 / 常规 / 警示热门五色 · 纯文字 5 张，标签内用占位文案。", [
          cvGroup("text", "纯文字", [
            cvItem("authority", "权威标签", "240:28728 · 权威语义", '.tag-demo-grid > .tag-demo-item:nth-child(1) .tag-demo-chip', [], false, "权威标签"),
            cvItem("timeliness", "时效标签", "240:28735 · 时效语义 · teal/2 + teal/7", '.tag-demo-grid > .tag-demo-item:nth-child(3) .tag-demo-chip', [], false, "时效标签"),
            cvItem("social", "社交标签", "240:28741 · 社交语义", '.tag-demo-grid > .tag-demo-item:nth-child(5) .tag-demo-chip', [], false, "社交标签"),
            cvItem("other", "常规标签", "6034:140420 · 类型=其他", '.tag-demo-grid > .tag-demo-item:nth-child(7) .tag-demo-chip', [], false, "常规标签"),
            cvItem("warning", "警示热门标签", "设计增补 · red/2 + red/7 · 与红色图标版同色", '.tag-demo-grid > .tag-demo-item:nth-child(8) .tag-demo-chip', [], false, "警示热门标签"),
          ]),
        ]),
        groupCard("ELEMENT · 02", "TagWithIcon · 图标标签", "带图标的标签本体 3 种。", [
          cvGroup("icon", "Tag + Icon", [
            cvItem("default", "Default", "248:43085 · 中性图标", '.tag-demo-grid > .tag-demo-item:nth-child(9) .tag-demo-chip'),
            cvItem("red", "Variant2", "1370:169076 · 红色图标 · red/2 + red/7", '.tag-demo-grid > .tag-demo-item:nth-child(10) .tag-demo-chip'),
            cvItem("neutral", "Variant3", "1370:169084 · 中性图标", '.tag-demo-grid > .tag-demo-item:nth-child(11) .tag-demo-chip'),
          ]),
        ]),
        groupCard("ELEMENT · 03", "Tag · 推荐角标", "6189:127597 · 应用 / 壁纸推荐标签，26×16dp。", [
          cvGroup("recommend", "推荐", [
            cvItem("recommend", "推荐", "6189:127597 · 左上角标", '.tag-demo-grid > .tag-demo-item:nth-child(12) .ds-tag-recommend'),
          ]),
        ]),
      ],
    },
  ],
  sidebar: [
    {
      id: "foundation", index: "01", kicker: "FOUNDATION · ELEMENTS",
      title: "基础元素", description: "分类栏本体 · Phone 固定 88dp，Pad 由宿主按屏宽 1/6 分配。",
      cardTitle: "Sidebar · 分类栏",
      cardNote: "顶部 / 中部 / 底部入口统一 56dp；整栏同一滚动区域，三处共用一个选中态。",
      cardKicker: "ELEMENT · 01",
      groups: [
        cvGroup("phone", "Phone · 88dp", [
          cvItem("phone", "Phone · 88dp", "88 × 656dp · 固定宽度", '.sidebar-demo[data-sidebar-kind="phone"]'),
        ]),
        cvGroup("pad", "Pad · 屏宽 1/6", [
          cvItem("pad", "Pad · 屏宽 1/6", "宽度由宿主分配 · 整栏随高度滚动", '.sidebar-demo[data-sidebar-kind="pad"]'),
        ]),
      ],
    },
  ],
};
