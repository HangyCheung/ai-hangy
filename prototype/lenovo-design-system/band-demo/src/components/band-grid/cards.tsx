import { memo, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';

import { useDominantColor } from '@/hooks';
import { useTopicExpand } from './TopicExpandContext';
import type { AnimationMode } from './TopicExpandContext';
import { cardSpanDisplayLabel } from '@/tokens';
import type { CardSpan } from '@/tokens';
import type {
  CardData,
  CardImageAsset,
  CardListItem,
} from '@/types';
import {
  quickLaunchAssets,
  topicStandardGradients,
} from '@/utils/cardContentFixtures';
import { assetRegistry } from '@/utils/assetRegistry';
import { pickBySeed } from '@/utils/hashPick';
import {
  notifyOpenApp,
  notifyOpenEditor,
  type EmbeddedEditorApp,
  type EmbeddedEditorBlock,
  type EmbeddedEditorDetail,
} from '@/utils/embedBridge';
import styles from './cards.module.css';

type CardFrameProps = { item: CardData; badge: string; span: CardSpan };

type ActionVariant =
  | 'install'
  | 'installCycle'
  | 'preview'
  | 'quickOpen'
  | 'quickPlay'
  | 'installInverse'
  | 'quickOpenInverse';

function getDefaultTint(): string {
  /* 取色完成前的兜底色 = ui_basic/bg/base-1，随深浅主题自动切换 */
  return 'var(--card-accent-fallback-rgb)';
}

/* 按钮统一走站点组件 Button 的 M 规格：v02 默认（安装 / 预览）与 v04 蓝色（秒玩 / 秒开），
   规格与配色全部在 cards.module.css 里由站点 token 决定，这里只挑变体。 */
function ActionButton({
  label,
  variant,
  tone = 'default',
}: {
  label?: string;
  variant: ActionVariant;
  /* 图片 / 渐变沉浸卡用站点 Button v07 白色；普通浅色卡片保持默认 tone。 */
  tone?: 'default' | 'white';
}) {
  const [installProgress, setInstallProgress] = useState(0);
  const [installStage, setInstallStage] = useState<'idle' | 'installing' | 'open' | 'resume'>('idle');

  if (variant === 'installCycle') {
    const cycleLabels: Record<typeof installStage, string> = {
      idle: label ?? '安装',
      installing: '安装中',
      open: '打开',
      resume: '继续',
    };
    const shownLabel =
      installStage === 'installing' ? `${installProgress}%` : cycleLabels[installStage];
    const fillWidth = installStage === 'installing' ? `${installProgress}%` : '0%';
    const classNames = [
      styles.actionBtn,
      styles.actionBtnInstall,
      styles.actionBtnInstallCycle,
      tone === 'white' ? styles.actionBtnWhite : '',
      installStage === 'installing' ? styles.actionBtnInstalling : '',
      installStage === 'open' ? styles.actionBtnOpen : '',
      installStage === 'resume' ? styles.actionBtnResume : '',
    ]
      .filter(Boolean)
      .join(' ');

    return (
      <button
        type="button"
        className={classNames}
        onClick={() => {
          if (installStage === 'idle') {
            setInstallStage('installing');
            setInstallProgress(0);
            let progress = 0;
            const timer = window.setInterval(() => {
              progress += 5;
              if (progress >= 100) {
                progress = 100;
                window.clearInterval(timer);
                setTimeout(() => setInstallStage('open'), 250);
              }
              setInstallProgress(progress);
            }, 80);
          } else if (installStage === 'open') {
            setInstallStage('resume');
          } else if (installStage === 'resume') {
            setInstallStage('idle');
          }
        }}
      >
        <span
          className={styles.actionBtnProgressFill}
          style={{ width: fillWidth }}
          aria-hidden
        />
        <span className={styles.actionBtnLabel}>{shownLabel}</span>
      </button>
    );
  }

  if (!label) return null;

  const classNames = [
    styles.actionBtn,
    tone === 'white' ? styles.actionBtnWhite : '',
    variant === 'install' ? styles.actionBtnInstall : '',
    variant === 'preview' ? styles.actionBtnPreview : '',
    variant === 'quickOpen' ? styles.actionBtnQuickOpen : '',
    variant === 'quickPlay' ? styles.actionBtnQuickPlay : '',
    variant === 'installInverse' ? styles.actionBtnInstallInverse : '',
    variant === 'quickOpenInverse' ? styles.actionBtnQuickOpenInverse : '',
  ]
    .filter(Boolean)
    .join(' ');

  return <span className={classNames}>{label}</span>;
}

function LegacyPlaceholderCard({ label, badge }: { label: string; badge: string }) {
  return (
    <div className={styles.card}>
      <div className={styles.cardInner}>
        <span className={styles.orderIndex} aria-label={`顺序 ${badge}`}>
          {badge}
        </span>
        <span className={styles.label}>{label}</span>
      </div>
    </div>
  );
}

function IconBadge({
  src,
  alt,
  size,
  showQuickBadge = false,
  forceRound = false,
  plain = false,
}: {
  src?: string;
  alt?: string;
  size: 40 | 50 | 80;
  showQuickBadge?: boolean;
  forceRound?: boolean;
  plain?: boolean;
}) {
  if (!src) return null;

  const sizeClass =
    size === 80 ? styles.iconShell80 :
    size === 50 ? styles.iconShell50 :
    styles.iconShell40;
  const plainClass = plain ? styles.iconShellPlain : '';
  const roundClass = forceRound ? styles.iconShellRound : '';
  const roundStyle = forceRound ? { borderRadius: 100 } : undefined;
  const imageStyle = forceRound ? { borderRadius: 100 } : undefined;

  return (
    <span className={`${styles.iconShell} ${sizeClass} ${plainClass} ${roundClass}`.trim()} style={roundStyle}>
      <img loading="lazy" decoding="async" src={src} alt={alt ?? ''} className={styles.iconImage} style={imageStyle} />
      {showQuickBadge ? (
        <img loading="lazy" decoding="async"
          src={quickLaunchAssets.glyph.src}
          alt={quickLaunchAssets.glyph.alt}
          className={`${styles.quickCornerBadge} ${
            size === 50 ? styles.quickCornerBadgeLarge : ''
          }`}
        />
      ) : null}
    </span>
  );
}

const absoluteAssetUrl = (src?: string): string => {
  if (!src || typeof document === 'undefined') return src ?? '';
  return new URL(src, document.baseURI).href;
};

const toEmbeddedEditorApp = (app: CardListItem): EmbeddedEditorApp => ({
  appName: app.title,
  iconUrl: absoluteAssetUrl(app.iconSrc),
  description: app.subtitle ?? '',
});

/** 专题 / 榜单跑马灯在 Pad 独立页右侧复用的内容块，图片与图标统一转成外层可读的绝对地址。 */
function buildEmbeddedEditorDetail(
  item: CardData,
  cardWidth: number,
  cardHeight: number,
): EmbeddedEditorDetail {
  const blocks: EmbeddedEditorBlock[] = [];
  const content = item.detailContent;

  if (content) {
    content.blocks.forEach((block) => {
      switch (block.kind) {
        case 'title':
        case 'text':
          blocks.push({ kind: block.kind, text: block.text });
          break;
        case 'image':
          blocks.push({ kind: 'image', src: absoluteAssetUrl(block.src), alt: block.alt });
          break;
        case 'singleApp':
          blocks.push({ kind: 'singleApp', app: toEmbeddedEditorApp(block.app) });
          break;
        case 'multiApp':
          blocks.push({ kind: 'multiApp', apps: block.apps.map(toEmbeddedEditorApp) });
          break;
        default:
          break;
      }
    });
  }

  if (blocks.length === 0) {
    const apps = (item.listGroups ?? [])
      .flatMap((group) => group.items)
      .slice(0, 20)
      .map(toEmbeddedEditorApp);
    if (apps.length > 0) blocks.push({ kind: 'multiApp', apps });
  }

  const standardGradient = item.topicStyle === 'standard'
    ? pickBySeed(item.id, topicStandardGradients)
    : undefined;

  return {
    hero: {
      cardStyle: item.topicStyle === 'standard' ? 'standard' : undefined,
      cardWidth,
      cardHeight,
      eyebrow: item.eyebrow,
      cover: absoluteAssetUrl(item.heroSrc),
      alt: item.heroAlt,
      title: item.title,
      description: item.subtitle ?? item.eyebrow,
      icons: item.iconStrip?.map((icon) => ({
        src: absoluteAssetUrl(icon.src),
        alt: icon.alt,
      })),
      gradientStart: standardGradient?.[0],
      gradientEnd: standardGradient?.[1],
    },
    blocks,
  };
}

// 卡片只负责点击展开，不提供整卡按压缩放。
function useCardExpand(
  item: CardData,
  heroChildren?: ReactNode,
  animationMode?: AnimationMode,
) {
  const { activeId, revealOrigin, openTopic } = useTopicExpand();
  const ref = useRef<HTMLDivElement>(null);
  const isActive = activeId === item.id;
  const isHidden = isActive && !revealOrigin;

  const trigger = () => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    /* 嵌入真机预览时，应用 / 游戏 / 快应用卡的详情交给外层站点自己的详情屏：
       本页展开层只铺一张随机整页截图，和应用名对不上。独立打开 demo 时
       notifyOpenApp 返回 false，继续走本页展开层。 */
    const kind = item.contentKind;
    if (kind === 'app' || kind === 'game' || kind === 'quickApp') {
      const handled = notifyOpenApp({
        name: item.title ?? '',
        appId: item.appId,
        iconSrc: item.iconSrc,
        /* 只有外层下发的共享封面（站点绝对地址）才带给外层：
           独立 demo 的本地素材不该被当成站点资源去打开。 */
        coverSrc: item.heroSrc && /^https?:/i.test(item.heroSrc) ? item.heroSrc : undefined,
        description: item.subtitle ?? item.description ?? '',
        kind,
      });
      if (handled) return;
    }
    const editorScheme = kind === 'topic' ? item.detailContent?.scheme : undefined;
    if (
      (editorScheme === 'editor-single' || editorScheme === 'editor-multi')
      && notifyOpenEditor(editorScheme)
    ) {
      return;
    }
    /* 榜单跑马灯与图文专题在 Pad 下复用小编推荐多应用的独立整页：
       左侧仍是原卡片信息，右侧按当前卡内容渲染。 */
    const usesStandaloneTopicPage = kind === 'topic' && (
      (item.listGroups?.length ?? 0) > 0
      || item.detailContent?.scheme === 'topic-content-only'
    );
    if (
      usesStandaloneTopicPage
      && notifyOpenEditor('editor-multi', buildEmbeddedEditorDetail(item, r.width, r.height))
    ) {
      return;
    }
    openTopic(item, { top: r.top, left: r.left, width: r.width, height: r.height }, heroChildren, animationMode);
  };

  const cardProps = {
    role: 'button' as const,
    tabIndex: 0,
    onClick: trigger,
    onKeyDown: (e: ReactKeyboardEvent) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        trigger();
      }
    },
  };
  const cardStyle: CSSProperties = {
    cursor: 'pointer',
    visibility: isHidden ? 'hidden' : 'visible',
    height: '100%',
    width: '100%',
    display: 'block',
    userSelect: 'none',
    WebkitUserSelect: 'none',
  };
  return { ref, cardProps, cardStyle };
}

function StoreCompactCard({ item, span }: CardFrameProps) {
  const accentRgb = useDominantColor(item.iconSrc, getDefaultTint());
  /* 背景滚动素材用二级详情的配图（应用详情截图），不再铺应用图标。 */
  const detailAssets = assetRegistry.detail.app;
  const assetSources = item.detailPageSrc
    ? [{ src: item.detailPageSrc, alt: item.detailPageAlt ?? item.title ?? "详情配图" }]
    : detailAssets.length > 0 ? detailAssets : assetRegistry.appAssets;
  const columnTiles = assetSources.length > 0
    ? Array.from({ length: 10 }, (_, i) => assetSources[i % assetSources.length])
    : [];

  const card = (
    <article className={`${styles.card} ${styles.storeCompactCard}`} style={{ '--card-accent-rgb': accentRgb } as CSSProperties}>
      <div className={styles.storeCompactAssetLayer}>
        {columnTiles.length > 0 && Array.from({ length: 5 }, (_, colIdx) => (
          <div
            key={colIdx}
            className={`${styles.storeCompactAssetCol} ${colIdx % 2 === 0 ? styles.storeCompactAssetColForward : styles.storeCompactAssetColReverse}`}
          >
            {columnTiles.map((img, i) => (
              <img loading="lazy" decoding="async" key={i} src={img.src} alt="" className={styles.storeCompactAssetTile} />
            ))}
          </div>
        ))}
      </div>
      <div className={styles.storeCompactBottomShade} />
      <div className={styles.storeCompactContent}>
        <div className={`${styles.storeCompactIconRow} ${span === '2x4' ? styles.storeCompactIconRowL : ''}`}>
          <IconBadge
            src={item.iconSrc}
            alt={item.iconAlt ?? item.title}
            size={80}
            showQuickBadge={item.contentKind === 'quickApp'}
          />
        </div>
        <div className={styles.storeCompactBottom}>
          <h3 className={styles.storeCompactTitle}>{item.title}</h3>
          <p className={styles.storeCompactSubtitle}>{item.subtitle}</p>
        </div>
        <div className={styles.storeCompactBtn}>
          <ActionButton
            label={item.ctaLabel}
            tone="white"
            variant={item.ctaTone === 'quickOpen' ? 'quickOpen' : 'installCycle'}
          />
        </div>
      </div>
    </article>
  );

  const { ref, cardProps, cardStyle } = useCardExpand(item, card);

  return (
    <div ref={ref} {...cardProps} style={cardStyle}>
      {card}
    </div>
  );
}

function StoreMediaCard({ item }: CardFrameProps) {
  /* L 卡是整张封面图铺底，遮罩要接住图片本身的颜色：从 heroSrc 取主色。
     没有封面时才退回应用图标，保证渐变不会落成默认灰蓝。 */
  const accentRgb = useDominantColor(item.heroSrc ?? item.iconSrc, getDefaultTint());
  const style = { '--card-accent-rgb': accentRgb } as CSSProperties;

  const card = (
    <article className={`${styles.card} ${styles.storeMediaCard}`} style={style}>
      <div className={styles.mediaStage}>
        {item.heroSrc ? (
          <img loading="lazy" decoding="async"
            src={item.heroSrc}
            alt={item.heroAlt ?? item.title ?? ''}
            className={styles.heroImage}
          />
        ) : (
          <div className={styles.storeMediaFallback}>
            {item.iconSrc ? (
              <img loading="lazy" decoding="async" src={item.iconSrc} alt="" aria-hidden className={styles.storeMediaGhostIcon} />
            ) : null}
          </div>
        )}
        <div className={styles.mediaShade} />
      </div>
      <div className={styles.storeMediaFooter}>
        <div className={styles.storeMediaInfoRow}>
          <IconBadge
            src={item.iconSrc}
            alt={item.iconAlt ?? item.title}
            size={50}
          />
          <div className={styles.storeMediaText}>
            <h3 className={styles.storeMediaTitle}>{item.title}</h3>
            <p className={styles.storeCompactSubtitle}>{item.subtitle}</p>
          </div>
        </div>
        <div className={styles.storeMediaActionRow}>
          <span className={styles.storeMediaMeta}>{item.meta}</span>
          <ActionButton
            label={item.ctaLabel}
            tone="white"
            variant={item.ctaTone === 'quickOpen' ? 'quickOpen' : 'installCycle'}
          />
        </div>
      </div>
    </article>
  );

  const { ref, cardProps, cardStyle } = useCardExpand(item, card);

  return (
    <div ref={ref} {...cardProps} style={cardStyle}>
      {card}
    </div>
  );
}

function WallpaperCard({ item }: CardFrameProps) {
  const accentRgb = useDominantColor(item.heroSrc, getDefaultTint());
  const style = { '--card-accent-rgb': accentRgb } as CSSProperties;

  return (
    <article className={`${styles.card} ${styles.wallpaperCard}`} style={style}>
      <div className={styles.mediaStage}>
        {item.heroSrc ? (
          <img loading="lazy" decoding="async"
            src={item.heroSrc}
            alt={item.heroAlt ?? item.title ?? ''}
            className={styles.heroImage}
          />
        ) : null}
        <div className={styles.mediaShade} />
      </div>
      {item.badge ? <span className={styles.wallpaperBadge}>{item.badge}</span> : null}
      <div className={styles.storeMediaFooter}>
        <div className={styles.wallpaperBottomRow}>
          <div className={styles.wallpaperTitleGroup}>
            <h3 className={styles.wallpaperTitle}>{item.title}</h3>
            {item.eyebrow ? <p className={styles.wallpaperEyebrowText}>{item.eyebrow}</p> : null}
          </div>
          <ActionButton label={item.ctaLabel} variant="preview" tone="white" />
        </div>
      </div>
    </article>
  );
}

function cycleToLength<T>(items: T[], length: number): T[] {
  if (items.length === 0) return [];
  return Array.from({ length }, (_, index) => items[index % items.length]!);
}

function repeatMarqueeRow<T>(items: T[], rowSize = 6): T[] {
  const base = cycleToLength(items, rowSize);
  return [...base, ...base];
}

function WallpaperTopicCard({ item, span }: CardFrameProps) {
  const bgImage = pickBySeed(item.id, assetRegistry.wallpaperTopicPool);
  const bgStyle = { backgroundImage: bgImage ? `url(${bgImage.src})` : undefined } as CSSProperties;
  const gallery = item.gallery ?? [];
  const baseItems = cycleToLength(gallery, 7);
  const trackItems = [...baseItems, ...baseItems]; // 1~7 + 1~7 = 14

  return (
    <article className={`${styles.card} ${styles.wallpaperTopicCard}`} style={bgStyle}>
      <button type="button" className={styles.wallpaperTopicMoreBtn} aria-label="更多">
        <span className={styles.wallpaperTopicMoreBg} aria-hidden>
          <img loading="lazy" decoding="async" src={quickLaunchAssets.more.src} alt="" className={styles.wallpaperTopicMoreIcon} />
        </span>
      </button>
      <div className={styles.wallpaperTopicViewport}>
        <div className={`${styles.wallpaperTrack} ${styles.wallpaperTrackForward}`}>
          {trackItems.map((image, index) => (
            <img loading="lazy" decoding="async"
              key={`${item.id}-topic-top-${index}`}
              src={image.src}
              alt={image.alt}
              className={styles.wallpaperTopicTile}
            />
          ))}
        </div>
        <div className={`${styles.wallpaperTrack} ${styles.wallpaperTrackReverse}`}>
          {trackItems.map((image, index) => (
            <img loading="lazy" decoding="async"
              key={`${item.id}-topic-bottom-${index}`}
              src={image.src}
              alt={image.alt}
              className={styles.wallpaperTopicTile}
            />
          ))}
        </div>
      </div>
      <div className={styles.wallpaperTopicFooter}>
        <span className={styles.wallpaperTopicEyebrow}>{item.eyebrow}</span>
        <h3 className={styles.wallpaperTopicTitle}>{item.title}</h3>
      </div>
    </article>
  );
}

export function RankingItem({
  item,
  renderButton,
  onOpen,
}: {
  item: CardListItem;
  renderButton?: (item: CardListItem) => ReactNode;
  /* 榜单二级页里整行可点：点行打开该应用详情。卡面上的行不传，保持卡片本身
     的展开交互不被内层点击抢走。 */
  onOpen?: (item: CardListItem) => void;
}) {
  const button = renderButton ? (
    renderButton(item)
  ) : (
    <ActionButton
      label={item.rankingSubject === 'quickApp' ? '秒开' : item.ctaLabel}
      variant={item.rankingSubject === 'quickApp' ? 'quickOpenInverse' : item.ctaTone === 'quickPlay' ? 'quickPlay' : 'installInverse'}
    />
  );

  return (
    <div
      className={styles.rankingListItem}
      onClick={onOpen ? () => onOpen(item) : undefined}
      onKeyDown={onOpen ? (event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          onOpen(item);
        }
      } : undefined}
      role={onOpen ? 'button' : undefined}
      tabIndex={onOpen ? 0 : undefined}
    >
      <IconBadge
        src={item.iconSrc}
        alt={item.iconAlt}
        size={50}
        plain
        forceRound={item.ctaTone === 'quickPlay'}
      />
      <div className={styles.rankingListText}>
        <div className={styles.rankingItemTextGroup}>
          <h4 className={styles.rankingItemTitle}>{item.title}</h4>
          {item.subtitle ? (
            <p className={styles.rankingItemSubtitle}>{item.subtitle}</p>
          ) : null}
        </div>
        {/* 安装按钮只处理安装，不把点击冒泡成「进详情」。 */}
        <div className={styles.rankingItemButtonRow} onClick={(event) => event.stopPropagation()}>
          {button}
        </div>
      </div>
    </div>
  );
}

function RankingCard({ item }: CardFrameProps) {
  const allItems = (item.listGroups ?? [])
    .flatMap((g) => g.items)
    .slice(0, 5);

  const card = (
    <article className={`${styles.card} ${styles.rankingCard}`}>
      <div className={styles.rankingHeader}>
        <span className={styles.rankingEyebrow}>{item.eyebrow}</span>
        <h3 className={styles.rankingTitle}>{item.title}</h3>
      </div>
      <div className={styles.rankingList}>
        {allItems.map((entry) => (
          <RankingItem key={entry.id} item={entry} />
        ))}
      </div>
    </article>
  );

  const { ref, cardProps, cardStyle } = useCardExpand(item, card, 'slide');

  return (
    <div ref={ref} {...cardProps} style={cardStyle}>
      {card}
    </div>
  );
}

function TopicFeaturedCard({
  item,
  expanded = false,
}: {
  item: CardData;
  expanded?: boolean;
  moreFadeKey?: number;
}) {
  const accentRgb = useDominantColor(item.heroSrc, getDefaultTint());
  const style = {
    '--card-accent-rgb': accentRgb,
  } as CSSProperties;

  const allIcons = item.iconStrip ?? [];
  const icons = cycleToLength(allIcons, 4);

  return (
    <article className={`${styles.card} ${styles.topicCardFeatured}`} style={style}>
      <div className={styles.topicFeaturedStage}>
        {item.heroSrc ? (
          <img loading="lazy" decoding="async"
            src={item.heroSrc}
            alt={item.heroAlt ?? item.title ?? ''}
            className={styles.heroImage}
          />
        ) : null}
        <div className={styles.topicHeroShade} />
        <div className={styles.topicFeaturedText}>
          <span className={styles.storeCompactSubtitle}>{item.eyebrow}</span>
          <h3 className={styles.topicTitle}>{item.title}</h3>
          <p className={styles.topicFeaturedDesc}>{item.subtitle}</p>
        </div>
      </div>
      <div className={styles.topicFeaturedFooter}>
        <div className={styles.topicFeaturedIcons}>
          {icons.map((image, index) => (
            <div
              key={`${item.id}-featured-icon-${index}`}
              className={`${styles.topicIconCell} ${styles.topicIconCellSmall}`}
            >
              <img loading="lazy" decoding="async" src={image.src} alt={image.alt} className={styles.topicFeaturedIcon} />
            </div>
          ))}
        </div>
      </div>
    </article>
  );
}
const TopicStandardCard = memo(function TopicStandardCard({ item }: { item: CardData }) {
  const gradient = pickBySeed(item.id, topicStandardGradients)!;
  const raw = item.iconStrip ?? [];
  const deduped = raw.length > 1 ? raw.filter((img, i) => i === 0 || img.src !== raw[i - 1]!.src) : raw;
  const rowSize = 6;
  const normalized = cycleToLength(deduped, rowSize * 2);
  const topRow = normalized.slice(0, rowSize);
  const bottomRow = normalized.slice(rowSize, rowSize * 2);
  const topTrack = repeatMarqueeRow(topRow, rowSize);
  const bottomTrack = repeatMarqueeRow(bottomRow, rowSize);
  const style = {
    '--topic-standard-start': gradient[0],
    '--topic-standard-end': gradient[1],
  } as CSSProperties;

  return (
    <article className={`${styles.card} ${styles.topicCardStandard}`} style={style}>
      <div className={styles.topicStandardViewport}>
        <div className={`${styles.topicStandardTrack} ${styles.topicStandardTrackForward}`}>
          {topTrack.map((image, index) => (
            <span key={`${item.id}-standard-a-${index}`} className={styles.topicStandardIcon}>
              <img loading="lazy" decoding="async" src={image.src} alt={image.alt} />
            </span>
          ))}
        </div>
        <div className={`${styles.topicStandardTrack} ${styles.topicStandardTrackReverse}`}>
          {bottomTrack.map((image, index) => (
            <span key={`${item.id}-standard-b-${index}`} className={styles.topicStandardIcon}>
              <img loading="lazy" decoding="async" src={image.src} alt={image.alt} />
            </span>
          ))}
        </div>
      </div>
      <div className={styles.topicStandardFooter}>
        <span className={`${styles.cardSubtitle} ${styles.topicEyebrow}`}>{item.eyebrow}</span>
        <h3 className={styles.topicTitle}>{item.title}</h3>
      </div>
    </article>
  );
});

const TopicCard = memo(function TopicCard({ item }: CardFrameProps) {
  const cardChildren = item.topicStyle === 'standard' ? (
    <TopicStandardCard item={item} />
  ) : (
    <TopicFeaturedCard item={item} />
  );
  const heroChildren = item.topicStyle === 'standard' ? (
    <TopicStandardCard item={item} />
  ) : (
    <TopicFeaturedCard item={item} expanded />
  );
  const { ref, cardProps, cardStyle } = useCardExpand(item, heroChildren, 'slide');

  return (
    <div ref={ref} {...cardProps} style={cardStyle}>
      {cardChildren}
    </div>
  );
});

export function BandCardRenderer({ item, badge, span }: CardFrameProps) {
  if (!item.contentKind) {
    return <LegacyPlaceholderCard label={cardSpanDisplayLabel(span)} badge={badge} />;
  }

  switch (item.contentKind) {
    case 'app':
    case 'game':
    case 'quickApp':
      if (span === '1x2') {
        return <StoreCompactCard item={item} badge={badge} span={span} />;
      }
      if (item.heroSrc) {
        return <StoreMediaCard item={item} badge={badge} span={span} />;
      }
      return <StoreCompactCard item={item} badge={badge} span={span} />;
    case 'wallpaper':
      return <WallpaperCard item={item} badge={badge} span={span} />;
    case 'wallpaperTopic':
      return <WallpaperTopicCard item={item} badge={badge} span={span} />;
    case 'ranking':
      return <RankingCard item={item} badge={badge} span={span} />;
    case 'topic':
      return <TopicCard item={item} badge={badge} span={span} />;
    default:
      return <LegacyPlaceholderCard label={cardSpanDisplayLabel(span)} badge={badge} />;
  }
}

export function Card1x2({ item, badge }: { item: CardData; badge: string }) {
  return <BandCardRenderer item={item} badge={badge} span="1x2" />;
}

export function Card2x4({ item, badge }: { item: CardData; badge: string }) {
  return <BandCardRenderer item={item} badge={badge} span="2x4" />;
}
