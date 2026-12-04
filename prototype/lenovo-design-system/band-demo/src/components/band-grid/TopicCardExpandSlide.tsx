import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import type { CardData, CardListGroup } from '@/types';
import { RankingItem } from './cards';
import { FloatingAppCardView, TopicDetailBody } from './TopicDetailBody';

import { assetRegistry } from '@/utils/assetRegistry';
import { notifyOpenApp, useTopicOverlaySignal } from '@/utils/embedBridge';
import { getColCount, siteTokens } from '@/tokens';
import styles from './TopicCardExpandSlide.module.css';
import type { TopicExpandRect } from './TopicExpandContext';

const SPRING_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CLOSE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** 打开：Shell 从卡片矩形线性插值到全屏 */
const OPEN_MS = 400;
/** Layer B 与 Shell 对齐 */
const OPEN_EASE = 'cubic-bezier(0.33, 0.86, 0.22, 1)';
/**
 * Shell 单段缓动：与几何插值相乘后，整段时长里「位移向中」与「四向铺满」同进退
 */
/** Shell 几何展开缓动：deceleration，无 overshoot */
const OPEN_SHELL_EASE = 'cubic-bezier(0, 0, 0.2, 1)';
/** 0~1，此前 Layer A 在原位，Layer B 贴底待命 */
const OPEN_DETAIL_START = 0.3;
const CLOSE_MS = 500;
const RUBBER_MS = 300;
const DISMISS_DISTANCE = 100;
const DISMISS_VELOCITY = 0.45;
/** 卡片圆角 = 站点 --android-r-l1，与卡片本身、开合两端同源 */
const CARD_RADIUS = siteTokens.radiusL1;
/** prefers-reduced-motion 时关闭/淡出等动画时长 */
const REDUCED_MOTION_MS = 2;
/** 真机预览只保留 shadow-floating / shadow-card 两套，卡片阴影统一取 --effect-shadow-card。 */
const CARD_BOX_SHADOW = 'var(--effect-shadow-card)';
/** WAAPI 关键帧需要具体值：从 token 读当前解析结果。 */
const cardBoxShadowValue = () => {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue('--effect-shadow-card')
    .trim();
  return value || 'none';
};

/* V05 专题栏图标：与站点 TitleBarSecondary 专题栏同一份 24dp outline 路径。 */
function ExternalLinkIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M11.9287 4.60153H8.60254C7.7496 4.60153 7.1573 4.60206 6.69727 4.63962C6.24676 4.67645 5.99296 4.74538 5.80371 4.84177C5.39008 5.05266 5.05362 5.38905 4.84278 5.80271C4.74649 5.99192 4.67743 6.24603 4.64063 6.69626C4.60311 7.15623 4.60254 7.74889 4.60254 8.60153V15.3965C4.60254 16.2487 4.60309 16.8409 4.64063 17.3008C4.67746 17.7508 4.74646 18.0052 4.84278 18.1943C5.0537 18.6078 5.39013 18.9454 5.80371 19.1562C5.9929 19.2525 6.24719 19.3206 6.69727 19.3574C7.15729 19.3949 7.74967 19.3965 8.60254 19.3965H15.3975C16.25 19.3965 16.8419 19.3949 17.3018 19.3574C17.7519 19.3206 18.0061 19.2525 18.1953 19.1562C18.609 18.9454 18.9463 18.608 19.1572 18.1943C19.2535 18.0052 19.3216 17.7507 19.3584 17.3008C19.3959 16.8409 19.3975 16.2487 19.3975 15.3965V12.0683H20.9971V15.3965C20.9971 16.2227 20.9973 16.8915 20.9531 17.4316C20.9082 17.9808 20.8133 18.4688 20.583 18.9209C20.2187 19.6356 19.6366 20.2178 18.9219 20.582C18.4697 20.8123 17.9819 20.9072 17.4326 20.9521C16.8924 20.9963 16.2239 20.9961 15.3975 20.9961H8.60254C7.77608 20.9961 7.10762 20.9962 6.56739 20.9521C6.01794 20.9072 5.5294 20.8123 5.07715 20.582C4.36254 20.2178 3.7813 19.6354 3.417 18.9209C3.18667 18.4688 3.09084 17.9809 3.0459 17.4316C3.00177 16.8915 3.00293 16.2227 3.00293 15.3965V8.60153C3.00293 7.77529 3.00184 7.10654 3.0459 6.56638C3.0908 6.01687 3.18667 5.52843 3.417 5.07614C3.78123 4.36149 4.36252 3.78026 5.07715 3.41599C5.52954 3.18552 6.01774 3.0898 6.56739 3.04489C7.10763 3.0008 7.77606 3.00193 8.60254 3.00193H11.9287V4.60153ZM19.1992 3.0029C20.1928 3.00323 20.9988 3.80923 20.999 4.80271L20.9981 9.00095H19.3984V5.73337L12.5654 12.5664L11.4346 11.4355L18.2656 4.60446H15.001V3.0029H19.1992Z"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        fill="currentColor"
        d="M12.0107 10.8672L18.4385 4.43848L19.5693 5.56934L13.1416 11.998L19.5713 18.4277L18.4395 19.5586L12.0107 13.1289L5.57031 19.5684L4.43945 18.4375L10.8789 11.998L4.44043 5.55957L5.57227 4.42773L12.0107 10.8672Z"
      />
    </svg>
  );
}

/**
 * Pad 浮窗（普通专题卡）尺寸 —— 对齐 Figma 详情页画板：
 *   横屏 1280×800：552×720 @ (364, 40)（节点 5133:78153）
 *   竖屏 800×1280：552×994 @ (124, 143)（节点 5133:235847）
 * 两个尺寸在画板内都是居中的，因此只登记宽高，位置由 (视口 − 浮窗) / 2 推出。
 * 现有 token 没有这两个档位，登记在这里作为浮窗版式规则，不散落到 CSS。
 */
interface Props {
  item: CardData;
  originRect: TopicExpandRect;
  heroChildren?: ReactNode;
  onClose: () => void;
  onRevealOrigin?: () => void;
}

export function TopicCardExpandSlide({ item, originRect, heroChildren, onClose, onRevealOrigin }: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const heroLayerRef = useRef<HTMLDivElement>(null);
  /* 站点真机预览（嵌入模式）：无论 Phone 整屏展开还是 Pad 浮窗，遮罩都是整机全屏的；
     外层据此在顶栏 / 底部导航上也铺同一层模糊压暗，壳层不会露在遮罩之外。 */
  const notifyOverlay = useTopicOverlaySignal();

  const [phase, setPhase] = useState<'opening' | 'open' | 'closing'>('opening');
  // phaseRef 与 phase state 同步，供 runClose 等函数读取最新值（避免闭包陷阱）
  const phaseRef = useRef<'opening' | 'open' | 'closing'>('opening');
  const [backdropOn, setBackdropOn] = useState(false);
  const closingRef = useRef(false);
  const openAnimRef = useRef<Animation | null>(null);
  /* 小编推荐（单应用 / 多应用）走「整张卡片」浮窗：Pad 下卡片占屏宽 70%、屏高 90%，
     卡片底 base-3，卡片外整页底 base-1；Phone 直接铺满，底色同为 base-3。 */
  const isEditorSheet = item.detailContent?.scheme === 'editor-single'
    || item.detailContent?.scheme === 'editor-multi';
  /* 应用榜 / 小游戏榜（含「应用榜」角标的标准榜卡）二级页只保留关闭，不要外链分享。 */
  const isRankingSheet = item.contentKind === 'ranking' || (item.eyebrow ?? '').includes('榜');
  /* 小编推荐单应用：内容区头部固定是单应用组；滚过它之后底部独立应用卡从下缓入，
     图标完整显示后继续滚动再向下缓出。卡片本体是滚动视口上的覆盖层，不进文档流。 */
  /* 滚动悬浮单应用卡是贴在视口底部的覆盖层；底部独立应用卡留在正文末尾。 */
  const floatingApp = item.detailContent?.scheme === 'editor-single'
    ? item.detailContent.blocks.find((block) => block.kind === 'floatingApp')?.app
    : undefined;
  const bottomCardRef = useRef<HTMLDivElement>(null);

  const drag = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    lastY: number;
    lastT: number;
    velocity: number;
  }>({ active: false, pointerId: null, startY: 0, lastY: 0, lastT: 0, velocity: 0 });

  const floatingRef = useRef(false);

  // 锁滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // 展开动画（slide 模式：Layer A 平移到顶部，宽度填充，高度固定 originRect.height）
  useLayoutEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    const cols = getColCount(vw);
    const floating = cols >= 3;
    floatingRef.current = floating;
    el.dataset.floating = floating ? 'true' : 'false';
    el.dataset.sheet = isEditorSheet ? 'editor' : 'default';

    /* 探索页的所有浮窗（专题 / 小编推荐）统一按屏幕比例居中：
       Pad 竖屏 70% × 90%，Pad 横屏 50% × 90%；Phone 仍铺满整屏。 */
    const floatW = floating ? Math.round(vw * (vw > vh ? 0.50 : 0.70)) : vw;
    const floatH = floating ? Math.round(vh * 0.90) : vh;
    const floatTop = floating
      ? Math.round((vh - floatH) / 2)
      : 0;
    const floatLeft = floating ? Math.round((vw - floatW) / 2) : 0;

    const fromRect = {
      top: `${originRect.top}px`,
      left: `${originRect.left}px`,
      width: `${originRect.width}px`,
      height: `${originRect.height}px`,
      borderRadius: floating ? `${CARD_RADIUS}px` : '0px',
    };
    const toRect = {
      top: `${floatTop}px`,
      left: `${floatLeft}px`,
      width: `${floatW}px`,
      height: `${floatH}px`,
      borderRadius: `${CARD_RADIUS}px`,
    };

    /** t∈[0,1]：从卡片矩形线性插值到目标矩形 */
    const shellRectAt = (t: number) => {
      const oneMinusT = 1 - t;
      const top = originRect.top + (floatTop - originRect.top) * t;
      const left = originRect.left + (floatLeft - originRect.left) * t;
      const width = originRect.width + (floatW - originRect.width) * t;
      const height = originRect.height + (floatH - originRect.height) * t;
      const r = CARD_RADIUS * oneMinusT;
      return {
        top: `${top}px`,
        left: `${left}px`,
        width: `${width}px`,
        height: `${height}px`,
        borderRadius: `${r}px`,
      };
    };

    // 初始位置
    Object.assign(el.style, fromRect);
    if (floating) {
      el.style.boxShadow = CARD_BOX_SHADOW;
    }

    const heroLayer = heroLayerRef.current;

    // Layer A 初始：原位，完全可见，width 100% 自动跟随 Shell
    if (heroLayer) {
      heroLayer.style.transition = 'none';
      heroLayer.style.transform = 'none';
      heroLayer.style.opacity = '1';
      heroLayer.style.top = '0';
      heroLayer.style.left = '0';
      heroLayer.style.width = '100%';
      heroLayer.style.height = `${originRect.height}px`;
      if (item.contentKind === 'ranking') {
        heroLayer.style.overflow = 'visible';
        const card = heroLayer.querySelector('article');
        if (card) (card as HTMLElement).style.overflow = 'visible';
      }
    }
    // 给 Layer A 之后的 body 内容加 margin-top，使它在动画期间就定位在 hero 高度下方
    const bodyEl = heroLayer?.nextElementSibling as HTMLElement | null;
    if (bodyEl) {
      bodyEl.style.marginTop = `${originRect.height}px`;
      if (item.contentKind === 'ranking') {
        bodyEl.style.visibility = 'hidden';
      }
    }

    requestAnimationFrame(() => {
      setBackdropOn(true);

      if (reduced) {
        Object.assign(el.style, toRect);
        if (floating) {
          el.style.boxShadow = CARD_BOX_SHADOW;
        }
        if (heroLayer) {
          heroLayer.style.position = 'relative';
          heroLayer.style.top = '0';
          heroLayer.style.left = '0';
          heroLayer.style.width = '100%';
          heroLayer.style.height = item.contentKind === 'ranking' ? 'auto' : `${originRect.height}px`;
          const bodyEl = heroLayer.nextElementSibling as HTMLElement | null;
          if (bodyEl) bodyEl.style.marginTop = '0';
          if (item.contentKind === 'ranking') {
            heroLayer.style.overflow = 'visible';
            const card = heroLayer.querySelector('article');
            if (card) {
              (card as HTMLElement).style.overflow = 'visible';
              (card as HTMLElement).style.paddingTop = '60px';
            }
            heroLayer.querySelectorAll('[class*="rankingListItem"]').forEach((el, idx) => {
              if (idx === 0) return;
              (el as HTMLElement).style.marginTop = '16px';
            });
          }
        }
        phaseRef.current = 'open';
        setPhase('open');
        return;
      }

      // ── Shell：三段关键帧；圆角在 70% 进度时提前归零
      const RADIUS_END_OFFSET = 0.7;
      const shellAnim = el.animate(
        [
          shellRectAt(0),
          { ...shellRectAt(RADIUS_END_OFFSET), borderRadius: '0px' },
          { ...shellRectAt(1), borderRadius: toRect.borderRadius },
        ],
        { duration: OPEN_MS, easing: OPEN_SHELL_EASE, fill: 'forwards' },
      );
      openAnimRef.current = shellAnim;

      // 榜单列表项间距：展开过程中从原始间距动态过渡到 16px（首条 4px 不变）
      if (heroLayer && item.contentKind === 'ranking') {
        heroLayer.querySelectorAll('[class*="rankingListItem"]').forEach((el, idx) => {
          if (idx === 0) return;
          const htmlEl = el as HTMLElement;
          const from = getComputedStyle(htmlEl).marginTop;
          htmlEl.animate(
            [{ marginTop: from }, { marginTop: '16px' }],
            { duration: OPEN_MS, easing: OPEN_SHELL_EASE, fill: 'forwards' },
          );
        });
        const card = heroLayer.querySelector('article');
        if (card) {
          (card as HTMLElement).animate(
            [{ paddingTop: '16px' }, { paddingTop: '60px' }],
            { duration: OPEN_MS, easing: OPEN_SHELL_EASE, fill: 'forwards' },
          );
        }
      }

      shellAnim.onfinish = () => {
        shellAnim.cancel();
        openAnimRef.current = null;
        Object.assign(el.style, toRect);
        if (floating) {
          el.style.boxShadow = CARD_BOX_SHADOW;
        }
        if (heroLayer) {
          if (item.contentKind === 'ranking') {
            // 先归零 body margin + 切 heroLayer relative，body 落位后再渐显
            bodyEl.style.marginTop = '0';
            heroLayer.style.position = 'relative';
            heroLayer.style.top = '0';
            heroLayer.style.left = '0';
            heroLayer.style.width = '100%';
            heroLayer.style.height = 'auto';
            heroLayer.style.flex = '1 0 auto';

            const card = heroLayer.querySelector('article');
            if (card) {
              const cardEl = card as HTMLElement;
              cardEl.getAnimations().forEach((a) => a.cancel());
              cardEl.style.paddingTop = '60px';
            }

            bodyEl.style.visibility = 'visible';
            bodyEl.style.opacity = '0';
            bodyEl.animate(
              [{ opacity: 0 }, { opacity: 1 }],
              { duration: 200, easing: 'ease-in', fill: 'forwards' },
            );

            heroLayer.querySelectorAll('[class*="rankingListItem"]').forEach((el, idx) => {
              if (idx === 0) return;
              const htmlEl = el as HTMLElement;
              htmlEl.getAnimations().forEach((a) => a.cancel());
              htmlEl.style.marginTop = '16px';
            });
          } else {
            heroLayer.style.position = 'relative';
            heroLayer.style.top = '0';
            heroLayer.style.left = '0';
            heroLayer.style.width = '100%';
            heroLayer.style.height = `${originRect.height}px`;
            if (bodyEl) bodyEl.style.marginTop = '0';
          }
        }
        if (scrollRef.current) scrollRef.current.scrollTop = 0;
        phaseRef.current = 'open';
        setPhase('open');
      };

      // ── Layer A（slide）：width 100% 跟随 Shell，仅动画 height ────
      if (heroLayer) {
        // width 设 100% 自动填满 Shell，不与 Shell 独立动画产生时序差
        heroLayer.style.width = '100%';
        heroLayer.animate(
          [
            { height: `${originRect.height}px`, offset: 0 },
            { height: `${originRect.height}px`, offset: 1 },
          ],
          { duration: OPEN_MS, easing: OPEN_SHELL_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          if (item.contentKind !== 'ranking') {
            heroLayer.style.height = `${originRect.height}px`;
          }
        };
      }


    });
  }, [originRect, isEditorSheet]);

  // ESC 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') runClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* 滚动悬浮单应用卡：
     - 单应用组完全滚出顶部后才向上渐显；
     - 底部独立应用卡的 app 图标刚进入视口底部时快速向下退场；
     - 进 / 退按固定时长，不随滚动距离拉长。
     滚动处理合并到一帧，避免每个 scroll 事件都读写布局。 */
  useEffect(() => {
    if (!floatingApp || phase !== 'open') return undefined;
    const scrollEl = scrollRef.current;
    const bodyEl = bodyRef.current;
    const cardEl = bottomCardRef.current;
    if (!scrollEl || !bodyEl || !cardEl) return undefined;

    let frame = 0;
    let shown: boolean | null = null;
    const update = () => {
      frame = 0;
      const single = bodyEl.querySelector<HTMLElement>('[data-topic-block="singleApp"]');
      if (!single) return;
      const viewport = scrollEl.getBoundingClientRect();
      const singleGone = single.getBoundingClientRect().bottom < viewport.top;
      const bottomCard = bodyEl.querySelector<HTMLElement>('[data-topic-block="bottomApp"]');
      const bottomIcon = bottomCard
        ? (bottomCard.querySelector<HTMLElement>('[class*="bottomAppIcon"]') || bottomCard)
        : null;
      /* 底卡图标刚露头就开始退场。 */
      const bottomRevealed = bottomIcon
        ? bottomIcon.getBoundingClientRect().top < viewport.bottom
        : false;
      const show = singleGone && !bottomRevealed;
      if (show === shown) return;
      shown = show;
      cardEl.style.transitionDuration = show ? '160ms' : '110ms';
      cardEl.style.transform = show ? 'translateY(0)' : 'translateY(100%)';
      cardEl.style.opacity = show ? '1' : '0';
      cardEl.dataset.visible = show ? 'true' : 'false';
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };

    update();
    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [floatingApp, phase]);

  function runClose() {
    const el = shellRef.current;
    const heroLayer = heroLayerRef.current;
    // 用 phaseRef 读最新阶段，避免闭包捕获旧 state 值
    if (!el || closingRef.current) return;
    // 若还在 opening，先把当前帧 commit 到 inline，再 cancel 展开动画 —— 关闭可立即接管
    if (openAnimRef.current) {
      try {
        openAnimRef.current.commitStyles();
      } catch {
        /* commitStyles 可能受 fill 影响而抛错，忽略 */
      }
      openAnimRef.current.cancel();
      openAnimRef.current = null;
    }
    closingRef.current = true;
    phaseRef.current = 'closing';
    setPhase('closing');
    setBackdropOn(false);
    /* 壳层在收缩过程中淡回：等收完再回位会在结尾多一帧跳变 */
    notifyOverlay(false);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduced ? REDUCED_MOTION_MS : CLOSE_MS;

      // 反向：与 open 对称——width 保持 100% 隐式跟随 Shell，仅显式动画 height
    if (heroLayer) {
      const bodyEl = heroLayer.nextElementSibling as HTMLElement | null;

      if (reduced) {
        if (bodyEl) bodyEl.style.marginTop = `${originRect.height}px`;
        heroLayer.style.position = 'absolute';
        heroLayer.style.top = '0';
        heroLayer.style.left = '0';
        heroLayer.style.width = '100%';
        heroLayer.style.height = item.contentKind === 'ranking' ? 'auto' : `${originRect.height}px`;
      } else if (item.contentKind === 'ranking') {
        // 榜单收起：保持 relative，只收缩 A 高度，body 自然跟随
        const currentHeight = heroLayer.getBoundingClientRect().height;

        heroLayer.animate(
          [{ height: `${currentHeight}px` }, { height: `${originRect.height}px` }],
          { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          heroLayer.style.position = 'absolute';
          heroLayer.style.top = '0';
          heroLayer.style.left = '0';
          heroLayer.style.width = '100%';
          heroLayer.style.height = `${originRect.height}px`;
          heroLayer.style.flex = '';
          bodyEl.style.marginTop = `${originRect.height}px`;
          const card = heroLayer.querySelector('article');
          if (card) (card as HTMLElement).style.paddingTop = '';
        };
        bodyEl.animate(
          [{ opacity: 1 }, { opacity: 0 }],
          { duration: dur, easing: 'ease-out', fill: 'forwards' },
        );

        // 榜单列表项间距：收起过程中从 16px 动态回到原始间距（首条 0px 不变）
        heroLayer.querySelectorAll('[class*="rankingListItem"]').forEach((el, idx) => {
          if (idx === 0) return;
          const htmlEl = el as HTMLElement;
          htmlEl.animate(
            [{ marginTop: '16px' }, { marginTop: '4px' }],
            { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
          ).onfinish = function () {
            const anim = this as Animation;
            anim.cancel();
            htmlEl.style.marginTop = '';
          };
        });
        const card = heroLayer.querySelector('article');
        if (card) {
          (card as HTMLElement).animate(
            [{ paddingTop: '60px' }, { paddingTop: '16px' }],
            { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
          ).onfinish = function () {
            const anim = this as Animation;
            anim.cancel();
            (card as HTMLElement).style.paddingTop = '';
          };
        }
      } else {
        // 切回 absolute 前先给 body 加 margin-top，避免收回动画期间 body 上跳
        if (bodyEl) bodyEl.style.marginTop = `${originRect.height}px`;
        // 快照当前 height（处理 open 中段被打断的情况），切回 absolute；
        // width 设 100%，由 Shell 几何动画带动横向变化，与 open 对称
        const currentHeight = heroLayer.getBoundingClientRect().height;
        heroLayer.style.position = 'absolute';
        heroLayer.style.top = '0';
        heroLayer.style.left = '0';
        heroLayer.style.width = '100%';
        heroLayer.style.height = `${currentHeight}px`;
        void heroLayer.offsetHeight;
        heroLayer.animate(
          [
            { height: `${currentHeight}px` },
            { height: `${originRect.height}px` },
          ],
          { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          heroLayer.style.height = `${originRect.height}px`;
        };
      }
    }

    const shellDelay = 0;
    setTimeout(() => {
      const r = el.getBoundingClientRect();
      const cs = window.getComputedStyle(el);
      const curRadius = cs.borderRadius || '0px';
      const shadowStart =
        cs.boxShadow && cs.boxShadow !== 'none' ? cs.boxShadow : cardBoxShadowValue();

      el.style.transform = 'none';
      el.style.transformOrigin = '';
      el.style.top = `${r.top}px`;
      el.style.left = `${r.left}px`;
      el.style.width = `${r.width}px`;
      el.style.height = `${r.height}px`;
      el.style.borderRadius = curRadius;
      void el.offsetHeight;

      const top0 = Math.round(r.top);
      const left0 = Math.round(r.left);
      const w0 = Math.round(r.width);
      const h0 = Math.round(r.height);
      const top1 = Math.round(originRect.top);
      const left1 = Math.round(originRect.left);
      const w1 = Math.round(originRect.width);
      const h1 = Math.round(originRect.height);

      const from: Keyframe = {
        top: `${top0}px`,
        left: `${left0}px`,
        width: `${w0}px`,
        height: `${h0}px`,
        borderRadius: curRadius,
        boxShadow: shadowStart,
      };
      const to: Keyframe = {
        top: `${top1}px`,
        left: `${left1}px`,
        width: `${w1}px`,
        height: `${h1}px`,
        borderRadius: `${CARD_RADIUS}px`,
        boxShadow: cardBoxShadowValue(),
      };

      const anim = el.animate([from, to], {
        duration: dur,
        easing: CLOSE_EASE,
        fill: 'forwards',
      });
      anim.onfinish = () => {
        el.style.top = `${top1}px`;
        el.style.left = `${left1}px`;
        el.style.width = `${w1}px`;
        el.style.height = `${h1}px`;
        el.style.borderRadius = `${CARD_RADIUS}px`;
        el.style.boxShadow = CARD_BOX_SHADOW;
        anim.cancel();

        // 等几何与阴影提交后再显底层卡并淡出，减少圆角/阴影双层错位闪一下
        requestAnimationFrame(() => {
          onRevealOrigin?.();
          el.style.pointerEvents = 'none';
          el.style.willChange = 'opacity';
          const fade = el.animate([{ opacity: 1 }, { opacity: 0 }], {
            duration: reduced ? REDUCED_MOTION_MS : 180,
            easing: 'ease-out',
            fill: 'forwards',
          });
          fade.onfinish = () => {
            try { fade.commitStyles(); } catch { /* cross-origin/detached 时忽略 */ }
            fade.cancel();
            el.style.willChange = '';
            requestAnimationFrame(() => {
              onClose();
            });
          };
        });
      };
    }, shellDelay);
  }

  // 下拉手势
  function onPointerDown(e: React.PointerEvent) {
    if (floatingRef.current || phaseRef.current !== 'open' || closingRef.current) return;
    if ((scrollRef.current?.scrollTop ?? 0) > 0) return;
    // 如果点击的是关闭按钮，不启动手势
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;
    drag.current = {
      active: true,
      pointerId: e.pointerId,
      startY: e.clientY,
      lastY: e.clientY,
      lastT: performance.now(),
      velocity: 0,
    };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent) {
    const d = drag.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const el = shellRef.current;
    if (!el) return;
    const dy = Math.max(0, e.clientY - d.startY);
    const now = performance.now();
    const dt = now - d.lastT || 16;
    d.velocity = (e.clientY - d.lastY) / dt;
    d.lastY = e.clientY;
    d.lastT = now;
    const scale = Math.max(0.85, 1 - dy / 2000);
    const radius = Math.min(CARD_RADIUS, dy / 8);
    el.style.transform = `translateY(${dy}px) scale(${scale})`;
    el.style.borderRadius = `${radius}px`;
    el.style.transformOrigin = '50% 0';
  }

  function onPointerUp(e: React.PointerEvent) {
    const d = drag.current;
    if (!d.active || d.pointerId !== e.pointerId) return;
    const dy = Math.max(0, e.clientY - d.startY);
    d.active = false;
    drag.current.pointerId = null;
    const shouldClose = dy > DISMISS_DISTANCE || d.velocity > DISMISS_VELOCITY;
    if (shouldClose) {
      runClose();
    } else {
      const el = shellRef.current;
      if (!el) return;
      el.animate(
        [
          { transform: el.style.transform || 'translateY(0)', borderRadius: el.style.borderRadius || '0px' },
          { transform: 'translateY(0) scale(1)', borderRadius: '0px' },
        ],
        { duration: RUBBER_MS, easing: SPRING_EASE, fill: 'forwards' },
      ).onfinish = () => {
        if (!el) return;
        el.style.transform = 'translateY(0)';
        el.style.borderRadius = '0px';
      };
    }
  }

  // 每次开 dialog 时在池子里随机选一张（useState lazy init 保证整个 dialog 生命周期固定）
  const [detailPageSrc] = useState(() => {
    if (item.detailPageSrc) return item.detailPageSrc;
    const pool =
      item.contentKind === 'ranking'
        ? assetRegistry.detail.ranking
        : item.contentKind === 'topic'
          ? assetRegistry.detail.topic
          : assetRegistry.detail.app;
    if (pool.length === 0) return undefined;
    return pool[Math.floor(Math.random() * pool.length)]?.src;
  });
  const detailPageAlt = item.detailPageAlt ?? item.title ?? '详情';
  const isImageDetailKind =
    item.contentKind === 'app' ||
    item.contentKind === 'game' ||
    item.contentKind === 'quickApp' ||
    item.contentKind === 'ranking' ||
    item.contentKind === 'topic' ||
    item.contentKind === 'wallpaper';
  const hasListDetail = (item.contentKind === 'topic' || item.contentKind === 'ranking') && (item.listGroups ?? []).length > 0;
  const handleBackdropClick = () => {
    if (phaseRef.current === 'open') runClose();
  };

  return createPortal(
    <>
      <div
        className={`${styles.backdrop} ${backdropOn ? styles.backdropOpen : ''}`}
        onClick={handleBackdropClick}
        style={{ pointerEvents: phase === 'open' ? 'auto' : 'none' }}
        data-sheet={isEditorSheet ? 'editor' : 'default'}
        aria-hidden
      />
      <div
        ref={shellRef}
        className={styles.shell}
        data-kind={item.contentKind}
        data-sheet={isEditorSheet ? 'editor' : 'default'}
        role="dialog"
        aria-modal="true"
        aria-label={item.title ?? '专题详情'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* V05 专题栏浮在详情卡顶部。榜单二级页只保留关闭，
            专题 / 小编详情仍是外链 + 关闭；关闭沿用原收起动画。 */}
        <div className={styles.topicTopBar}>
          <div className={styles.topicTopBarActions}>
            {isRankingSheet ? null : (
              <button type="button" className={styles.topicTopBarBtn} aria-label="在浏览器打开">
                <ExternalLinkIcon />
              </button>
            )}
            <button type="button" className={styles.topicTopBarBtn} onClick={runClose} aria-label="关闭">
              <CloseIcon />
            </button>
          </div>
        </div>
        <div ref={scrollRef} className={styles.shellScrollArea}>
        {/* Layer A: 卡片内容，展开时平移到顶部铺满 */}
        <div
          ref={heroLayerRef}
          className={styles.hero}
          style={{ width: originRect.width, height: originRect.height, '--band-card-radius': '0px' } as CSSProperties}
        >
          {heroChildren}
        </div>
        {/* Layer B: 二级详情，与 Layer A 一起滚动 */}
        {item.detailContent ? (
          <div ref={bodyRef}>
            <TopicDetailBody content={item.detailContent} />
          </div>
        ) : hasListDetail ? (
          <div ref={bodyRef} className={styles.body} style={item.contentKind === 'ranking' ?
            { display: 'flex', flexDirection: 'column', gap: '12px', padding: '0 16px 16px', marginTop: '4px' } :
            { display: 'flex', flexDirection: 'column', gap: '12px', padding: '16px' }}>
            {(item.listGroups ?? []).flatMap((g) => g.items).slice(0, 20).map((listItem) => (
              <RankingItem
                key={listItem.id}
                item={listItem}
                onOpen={(app) => notifyOpenApp({
                  name: app.title,
                  appId: app.appId,
                  iconSrc: app.iconSrc,
                  description: app.subtitle,
                  /* 游戏榜 / 小游戏榜的行走外层游戏池，应用榜走应用池。 */
                  kind: item.rankingSubject === 'game' || item.rankingSubject === 'miniGame' ? 'game' : 'app',
                })}
              />
            ))}
          </div>
        ) : isImageDetailKind ? (
          <img
            ref={bodyRef as React.RefObject<HTMLImageElement>}
            src={detailPageSrc}
            alt={detailPageAlt}
            style={{ display: 'block', width: '100%', height: 'auto' }}
          />
        ) : (
          <div ref={bodyRef} className={styles.body} style={item.contentKind === 'topic' ? { padding: '16px' } : undefined}>
            {(item.detailParagraphs ?? [item.description ?? '编辑深度推荐，下拉或点击关闭返回。']).map(
              (p, i) => (
                <p key={i} className={styles.paragraph}>
                  {p}
                </p>
              ),
            )}
          </div>
        )}
        </div>
        {floatingApp ? (
          <div className={styles.bottomAppOverlay} aria-hidden={false}>
            <div
              ref={bottomCardRef}
              className={styles.bottomAppLayer}
              data-topic-bottom-card="true"
              data-scheme="editor-single"
              style={{ transform: 'translateY(100%)', opacity: 0 }}
            >
              <FloatingAppCardView app={floatingApp} />
            </div>
          </div>
        ) : null}
      </div>
    </>,
    document.body,
  );
}
