/**
 * Band 卡片内容系统：
 * - 7 类业务内容（app / game / quickApp / wallpaper / wallpaperTopic / ranking / topic）
 * - 规格档位：S(1x2) / L(2x4)
 * - 支持卡片家族、模板模式、槽位矩阵与运行时校验
 */
import type { CardSpan } from './band-grid';

export type CardVariant = 'S' | 'M';

export type ContentKind =
  | 'app'
  | 'game'
  | 'quickApp'
  | 'wallpaper'
  | 'wallpaperTopic'
  | 'ranking'
  | 'topic';

export type CardFamily = 'storeShared' | 'wallpaper' | 'wallpaperTopic' | 'ranking' | 'topic';

export type CardTemplateMode = 'single-S' | 'shared-SL';

/** 榜单类内容的主体细分 */
export type RankingSubject = 'app' | 'game' | 'quickApp' | 'miniGame';

/** 专题类在规范页里有两种风格 */
export type TopicStyle = 'featured' | 'standard';

/** 卡片按钮色调 */
export type CardActionTone = 'install' | 'quickOpen' | 'quickPlay' | 'preview' | 'more';

export interface CardImageAsset {
  src: string;
  alt: string;
}

export interface CardListItem {
  id: string;
  /** 共享应用池里的记录 id：列表行点击跳详情时用它与外层精确对齐。 */
  appId?: string;
  title: string;
  subtitle?: string;
  iconSrc: string;
  iconAlt: string;
  ctaLabel?: string;
  ctaTone?: CardActionTone;
}

export interface CardListGroup {
  id: string;
  items: CardListItem[];
}

/**
 * 真实卡片数据模型。设计稿还原、fixture、后续接口映射都围绕这层展开。
 */
export interface CardData {
  id: string;
  /** 共享应用池里的记录 id：嵌入真机时用它与外层详情精确对齐。 */
  appId?: string;
  /** 演示模式中的稳定展示序号 */
  displayOrder?: number;
  /** 演示模式中的稳定变体种子 */
  morphKey?: number;
  /** 遗留字段；当前不使用填充卡 */
  isFiller?: boolean;
  fillSequence?: number;

  contentKind?: ContentKind;
  family?: CardFamily;
  templateMode?: CardTemplateMode;
  rankingSubject?: RankingSubject;
  topicStyle?: TopicStyle;

  eyebrow?: string;
  badge?: string;
  title?: string;
  subtitle?: string;
  description?: string;
  meta?: string;

  ctaLabel?: string;
  ctaTone?: CardActionTone;

  iconSrc?: string;
  iconAlt?: string;
  heroSrc?: string;
  heroAlt?: string;

  gallery?: CardImageAsset[];
  iconStrip?: CardImageAsset[];
  listItems?: CardListItem[];
  listGroups?: CardListGroup[];

  /** 二级详情页图片 */
  detailPageSrc?: string;
  detailPageAlt?: string;
  /** 专题卡展开详情：正文段落 */
  detailParagraphs?: string[];
  /** 专题卡展开详情：可选大图（不传则复用 heroSrc） */
  detailHeroSrc?: string;
  detailHeroAlt?: string;
  /** Layer B 详情页内容 */
  detailContent?: TopicDetailContent;
}

/**
 * 专题详情正文的元素全集。
 * 不同卡片只允许其中一部分，见 TopicDetailScheme：
 * - topic-content-only：标题 / 文本 / 图片 / 单应用组 / 多应用组
 * - editor-single：标题 / 文本 / 图片 / 单应用组 / 底部独立应用卡 / 滚动悬浮单应用卡
 * - editor-multi：标题 / 文本 / 图片 / 单应用组 / 多应用组
 * 前言模块已删除：数据里不再有 tags / prefaceText，也没有独立分割线。
 */
export type TopicDetailBlockKind =
  | 'title'
  | 'text'
  | 'image'
  | 'singleApp'
  | 'multiApp'
  | 'bottomApp'
  | 'floatingApp';

/** 多应用组固定 3–5 个 ListItemAppPage Element，元素之间间距 0。 */
export type TopicMultiAppList =
  | [CardListItem, CardListItem, CardListItem]
  | [CardListItem, CardListItem, CardListItem, CardListItem]
  | [CardListItem, CardListItem, CardListItem, CardListItem, CardListItem];

/** 三种详情方案共用的基础内容元素。 */
export type TopicBaseBlock =
  | { kind: 'title'; text: string }
  | { kind: 'text'; text: string }
  | { kind: 'image'; src: string; alt: string }
  | { kind: 'singleApp'; app: CardListItem };

/** 内容区方案与小编推荐多应用方案共用的内容元素。 */
export type TopicContentBlock = TopicBaseBlock | { kind: 'multiApp'; apps: TopicMultiAppList };

/** 小编推荐单应用方案额外允许的底部模块与滚动悬浮卡。 */
export type TopicEditorSingleBlock =
  | TopicBaseBlock
  | { kind: 'bottomApp'; app: BottomAppCard }
  | { kind: 'floatingApp'; app: CardListItem };

export type TopicDetailBlock = TopicContentBlock | TopicEditorSingleBlock;

export type TopicDetailScheme = 'topic-content-only' | 'editor-single' | 'editor-multi';

/**
 * 详情内容按卡型判别，blocks 的顺序就是内容区的阅读顺序。
 * 小编推荐多应用与单个卡的多应用情况共用 editor-multi。
 */
export type TopicDetailContent =
  | { scheme: 'topic-content-only'; blocks: TopicContentBlock[] }
  | { scheme: 'editor-single'; blocks: TopicEditorSingleBlock[] }
  | { scheme: 'editor-multi'; blocks: TopicContentBlock[] };

/** 各方案允许的元素白名单；运行时与数据校验都以这份表为准。 */
export const TOPIC_DETAIL_SCHEME_BLOCKS = {
  'topic-content-only': ['title', 'text', 'image', 'singleApp', 'multiApp'],
  'editor-single': ['title', 'text', 'image', 'singleApp', 'bottomApp', 'floatingApp'],
  'editor-multi': ['title', 'text', 'image', 'singleApp', 'multiApp'],
} as const satisfies Record<TopicDetailScheme, readonly TopicDetailBlockKind[]>;

export function isTopicDetailBlockKindAllowed(
  scheme: TopicDetailScheme,
  kind: TopicDetailBlockKind,
): boolean {
  return (TOPIC_DETAIL_SCHEME_BLOCKS[scheme] as readonly TopicDetailBlockKind[]).includes(kind);
}

export interface BottomAppCard {
  iconSrc: string;
  iconAlt: string;
  title: string;
  description: string;
  ctaLabel: string;
}

export type CardElementSlot =
  | 'icon'
  | 'heroImage'
  | 'title'
  | 'subtitle'
  | 'meta'
  | 'eyebrow'
  | 'badge'
  | 'cta'
  | 'gallery'
  | 'iconStrip'
  | 'rankList';

export type CardSlotsResult = CardElementSlot[] | null;

const ALL_SPANS: CardSpan[] = ['1x2', '2x4'];

const CONTENT_KIND_CONFIG: Record<
  ContentKind,
  {
    family: CardFamily;
    templateMode: CardTemplateMode;
    spans: CardSpan[];
  }
> = {
  app: {
    family: 'storeShared',
    templateMode: 'shared-SL',
    spans: ['1x2', '2x4'],
  },
  game: {
    family: 'storeShared',
    templateMode: 'shared-SL',
    spans: ['1x2', '2x4'],
  },
  quickApp: {
    family: 'storeShared',
    templateMode: 'single-S',
    spans: [],
  },
  wallpaper: {
    family: 'wallpaper',
    templateMode: 'shared-SL',
    spans: ['2x4'],
  },
  wallpaperTopic: {
    family: 'wallpaperTopic',
    templateMode: 'shared-SL',
    spans: ['2x4'],
  },
  ranking: {
    family: 'ranking',
    templateMode: 'shared-SL',
    spans: ['2x4'],
  },
  topic: {
    family: 'topic',
    templateMode: 'shared-SL',
    spans: ['2x4'],
  },
};

export function cardVariantFromSpan(span: CardSpan): CardVariant {
  switch (span) {
    case '1x2':
      return 'S';
    case '2x4':
      return 'M';
  }
}

export function spanFromCardVariant(variant: CardVariant): CardSpan {
  switch (variant) {
    case 'S':
      return '1x2';
    case 'M':
      return '2x4';
  }
}

export function getCardFamily(kind: ContentKind): CardFamily {
  return CONTENT_KIND_CONFIG[kind].family;
}

export function getCardTemplateMode(kind: ContentKind): CardTemplateMode {
  return CONTENT_KIND_CONFIG[kind].templateMode;
}

export function getSupportedSpans(kind: ContentKind): CardSpan[] {
  return CONTENT_KIND_CONFIG[kind].spans;
}

export function isSpanAllowedForKind(kind: ContentKind, span: CardSpan): boolean {
  return CONTENT_KIND_CONFIG[kind].spans.includes(span);
}

function storeSlots(span: CardSpan): CardSlotsResult {
  switch (span) {
    case '1x2':
      return ['icon', 'title', 'subtitle', 'cta'];
    case '2x4':
      return ['heroImage', 'icon', 'title', 'subtitle', 'meta', 'cta'];
  }
}

const wallpaperMap: Partial<Record<CardSpan, CardElementSlot[]>> = {
  '2x4': ['heroImage', 'badge', 'title', 'meta', 'cta'],
};

const wallpaperTopicMap: Partial<Record<CardSpan, CardElementSlot[]>> = {
  '2x4': ['eyebrow', 'title', 'gallery', 'cta'],
};

const rankingMap: Partial<Record<CardSpan, CardElementSlot[]>> = {
  '2x4': ['eyebrow', 'title', 'rankList'],
};

const topicMap: Partial<Record<CardSpan, CardElementSlot[]>> = {
  '2x4': ['heroImage', 'title', 'eyebrow', 'iconStrip'],
};

export function getSlots(kind: ContentKind, span: CardSpan): CardSlotsResult {
  switch (kind) {
    case 'app':
    case 'game':
      return storeSlots(span);
    case 'quickApp':
      return null;
    case 'wallpaper':
      return wallpaperMap[span] ?? null;
    case 'wallpaperTopic':
      return wallpaperTopicMap[span] ?? null;
    case 'ranking':
      return rankingMap[span] ?? null;
    case 'topic':
      return topicMap[span] ?? null;
    default: {
      const exhaustiveCheck: never = kind;
      return exhaustiveCheck;
    }
  }
}

export function isValidContentSpan(kind: ContentKind, span: CardSpan): boolean {
  return getSlots(kind, span) !== null;
}

export function assertValidContentSpan(kind: ContentKind, span: CardSpan): void {
  if (!isValidContentSpan(kind, span)) {
    throw new Error(`Invalid band card variant: contentKind=${kind}, span=${span}`);
  }
}

export interface BandCellContentInput {
  span: CardSpan;
  data: CardData;
}

export function assertValidBandCellContent(input: BandCellContentInput): void {
  const kind = input.data.contentKind;
  if (kind === undefined) return;
  assertValidContentSpan(kind, input.span);
}

export function bandCardComponentName(kind: ContentKind, span: CardSpan): string | null {
  const slots = getSlots(kind, span);
  if (slots === null) return null;
  return `BandCard.${kind}.${span}`;
}

export function listValidContentVariants(): {
  kind: ContentKind;
  span: CardSpan;
  family: CardFamily;
  templateMode: CardTemplateMode;
  slots: CardSlotsResult;
}[] {
  const kinds = Object.keys(CONTENT_KIND_CONFIG) as ContentKind[];
  const out: {
    kind: ContentKind;
    span: CardSpan;
    family: CardFamily;
    templateMode: CardTemplateMode;
    slots: CardSlotsResult;
  }[] = [];

  for (const kind of kinds) {
    for (const span of ALL_SPANS) {
      const slots = getSlots(kind, span);
      if (slots !== null) {
        out.push({
          kind,
          span,
          family: getCardFamily(kind),
          templateMode: getCardTemplateMode(kind),
          slots,
        });
      }
    }
  }

  return out;
}
