/**
 * Design Tokens — 与 Figma 导出 `design/tokens/android-variables-full.json` 对齐的手写子集。
 * 更新规范：先覆盖 JSON，再同步本文件与 `src/styles/global.css`。
 * 亮模式 / 暗模式双套，phone / pad 双端响应式数值。
 */

// ─── 颜色 ────────────────────────────────────────────────────────────────────

export const colors = {
  // 背景
  bg: {
    default: '#FFFFFF',
    secondary: '#F5F7FB',
    onboarding100: '#F5F7FB',
  },

  // 文字 & Icon — 异色（跟随主题反转）
  text: {
    primary: '#191919',
    secondary: '#666666',
    tertiary: '#999999',
    disabled: '#D9D9D9',
    downloading: '#038338',
    inverseWhite: '#FFFFFF',
    inverseBlack: '#191919',
  },

  // 文字 & Icon — 同色（跟随品牌色）
  brand: {
    default: '#00BC53',
    bottomNav: '#19CB81',
    miniGame: '#208EF4',
    reserve: '#FB942F',
    update: '#F86868',
    memberGold: '#AF701F',
    white: '#FFFFFF',
    white50: 'rgba(255,255,255,0.5)',
    white80: 'rgba(255,255,255,0.8)',
    black40: 'rgba(0,0,0,0.7)',
    black: '#191919',
    gray: '#999999',
    grayBlue: '#89929B',
    grayBlue60: 'rgba(137,146,155,0.6)',
  },

  // 按钮
  button: {
    default: '#00BC53',
    downloading: 'rgba(0,188,83,0.7)',
    normal: 'rgba(0,188,83,0.1)',
    miniGame: 'rgba(32,142,244,0.2)',
    reserve: 'rgba(251,148,47,0.2)',
    tap: 'rgba(0,0,0,0.05)',
    more: 'rgba(255,255,255,0.4)',
    disabled: 'rgba(0,0,0,0.05)',
  },

  // 卡片
  card: {
    search: 'rgba(0,0,0,0.05)',
    app: '#FFFFFF',
    appGradient80: 'rgba(255,255,255,0.8)',
  },

  // 标签
  tag: {
    goldText: '#C6B477',
    goldFill: 'rgba(198,180,119,0.2)',
    goldBorder: 'rgba(198,180,119,0.1)',
    signText: '#2F4A99',
    signFill: 'rgba(47,74,153,0.2)',
    signBorder: 'rgba(47,74,153,0.1)',
    reviewText: '#00BC53',
    reviewFill: 'rgba(0,188,83,0.2)',
    reviewBorder: 'rgba(0,188,83,0.1)',
    riskText: '#F86868',
    riskFill: 'rgba(248,104,104,0.2)',
    riskBorder: 'rgba(248,104,104,0.1)',
    filingText: '#191919',
    filingFillBorder: 'rgba(0,0,0,0.05)',
  },

  // 角标
  badge: {
    giftPrimary: '#A588FB',
    giftSecondary: '#5738B2',
    newPrimary: '#208EF4',
    newSecondary: '#155DBE',
  },

  // 描边
  border: {
    outer: 'rgba(0,0,0,0.05)',
    card: 'rgba(0,0,0,0.05)',
    white50: 'rgba(255,255,255,0.5)',
    iconWhite5: 'rgba(255,255,255,0.05)',
  },

  // 遮罩
  overlay: {
    mask70: 'rgba(0,0,0,0.7)',
    mask30: 'rgba(0,0,0,0.3)',
  },

  // Toast
  toast: {
    bg: 'rgba(0,0,0,0.7)',
    text: '#FFFFFF',
  },

  // CTA 弹窗
  cta: {
    bg: '#FCFCFF',
    subText: '#43474E',
    mainText: '#1A1C1E',
    dimText: 'rgba(26,28,30,0.38)',
  },
} as const;

// 暗模式色值覆盖
export const colorsDark = {
  bg: {
    // ui_basic/bg/base_1（深色 = #000000），与 src/styles/global.css 同源
    default: '#000000',
    secondary: '#000000',
    onboarding100: '#000000',
  },
  text: {
    primary: '#E0E0F0',
    secondary: 'rgba(224,224,240,0.6)',
    tertiary: 'rgba(224,224,240,0.38)',
    disabled: 'rgba(224,224,240,0.2)',
    inverseWhite: '#191919',
    inverseBlack: '#E0E0F0',
  },
  card: {
    app: '#2D303E',
  },
} as const;

// ─── 字体 ────────────────────────────────────────────────────────────────────

export const typography = {
  fontFamily: {
    body: "'HYQiHei', 'PingFang SC', sans-serif",
    number: "'D-DIN Exp Bold', 'D-DIN', monospace",
  },
  fontWeight: {
    regular: '400',  // 55S
    bold: '600',     // 70S
  },
  // phone 端字号（px）
  fontSize: {
    display: 26,
    h1: 20,
    h2: 18,
    h3: 16,
    h4: 16,
    body1: 14,
    body2: 12,
    body3: 10,
    label1: 9,
    rating: 30,
    bottomNav: 11,
  },
  // pad 端字号（px）
  fontSizePad: {
    display: 30,
    h1: 30,
    h2: 24,
    h3: 24,
    h4: 20,
    body1: 18,
    body2: 16,
    body3: 12,
    label1: 11,
    rating: 45,
    bottomNav: 14,
  },
} as const;

// ─── 圆角 ────────────────────────────────────────────────────────────────────

export const radius = {
  // phone
  appDefault: 16,
  appMustHave: 12,
  card1: 16,
  card2: 8,
  card3: 4,
  badgeMiniTop: 15,
  badgeMiniBottom: 10,
  // pad
  pad: {
    appDefault: 18,
    appMustHave: 18,
    card1: 24,
    card2: 16,
    card3: 6,
    badgeMiniTop: 18,
    badgeMiniBottom: 14,
  },
} as const;

/**
 * 站点 token 镜像 —— 真机预览里「探索」屏整块由嵌入页（iframe）提供，
 * 站点的 CSS 变量进不到 iframe 里，这里按站点 generated/tokens.css 复写同源数值。
 * 站点变量改名或改值，这里跟着改（CSS 侧同名变量见 src/styles/global.css）。
 */
export const siteTokens = {
  /** --android-r-l1：卡片圆角，光 / 暗、phone / pad 同值 20px */
  radiusL1: 20,
} as const;

// ─── 间距 ────────────────────────────────────────────────────────────────────

export const spacing = {
  // phone
  pageHorizontal: 16,
  moduleBetween: 30,
  element1: 16,
  element2: 8,
  element3: 4,
  textList1: 8,
  textList2: 4,
  textList3: 2,
  textList4: 1,
  // 固定容器
  statusBarHeight: 20,
  topBarHeight: 48,
  searchBarHeight: 32,
  bottomNavHeight: 64,
  tabNavWidth: 60,
  tabNavHeight: 30,
  // pad
  pad: {
    pageHorizontal: 30,
    moduleBetween: 40,
    element1: 24,
    element2: 16,
    element3: 8,
    statusBarHeight: 36,
    topBarHeight: 74,
    searchBarHeight: 50,
    bottomNavHeight: 80,
    tabNavWidth: 90,
    tabNavHeight: 44,
  },
} as const;

// ─── 图标 & 应用图标大小 ──────────────────────────────────────────────────────

export const iconSize = {
  // phone
  appDefault: 60,
  appList: 54,
  appSearch: 54,
  appDetail: 70,
  appRank: 40,
  appMustHave: 48,
  icon1: 24,
  icon2: 20,
  icon3: 16,
  icon4: 12,
  icon5: 10,
  badge: 18,
  kingKong: 32,
  // pad
  pad: {
    appDefault: 80,
    appList: 72,
    appSearch: 80,
    appDetail: 90,
    appRank: 60,
    appMustHave: 72,
    icon1: 36,
    icon2: 30,
    icon3: 20,
    icon4: 16,
    icon5: 12,
    badge: 26,
    kingKong: 48,
  },
} as const;

// ─── 卡片尺寸 ─────────────────────────────────────────────────────────────────

export const cardSize = {
  // phone
  card1W: 312,
  card1H: 176,
  card2H: 95,
  card3W: 152,
  bannerW: 328,
  bannerH: 144,
  cardPadding: 10,
  // pad
  pad: {
    card1W: 352,
    card1H: 198,
    card2H: 108,
    card3W: 230,
    bannerW: 360,
    bannerH: 160,
    cardPadding: 16,
  },
} as const;

// ─── 响应式断点 ───────────────────────────────────────────────────────────────

export const breakpoints = {
  medium: 600,   // ≤600 → 1栅格
  large: 1200,   // ≥1200 → 7栅格
} as const;

/** 栅格列数：1 | 3 | 7 */
export type ColCount = 1 | 3 | 7;

/**
 * 根据容器宽度计算栅格列数
 *   ≤600  → 1栅格（1卡/行，通栏）
 *   600~1200 → 3栅格（2卡/行，宽度比 2:1 或 1:2）
 *   ≥1200 → 7栅格（3卡/行，宽度比 3:2:2 / 2:3:2 / 2:2:3）
 */
export function getColCount(widthDp: number): ColCount {
  if (widthDp <= breakpoints.medium) return 1;
  if (widthDp < breakpoints.large) return 3;
  return 7;
}

/**
 * 卡片规格（列×行）；界面展示档见 {@link cardSpanDisplayLabel}。
 *   1×2  — 1列×2行，竖向中卡（展示名 S）
 *   2×4  — 2列×4行，竖长大图卡（展示名 L）
 */
export type CardSpan = '1x2' | '2x4';

/** 卡片展示档文案（与 `span` 一一对应） */
export function cardSpanDisplayLabel(span: CardSpan): string {
  switch (span) {
    case '1x2': return 'S';
    case '2x4': return 'M';
  }
}
