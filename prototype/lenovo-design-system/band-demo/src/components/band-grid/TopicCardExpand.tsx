import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

import { useDominantColor } from '@/hooks';
import type { CardData } from '@/types';

import { assetRegistry } from '@/utils/assetRegistry';
import { useTopicOverlaySignal } from '@/utils/embedBridge';
import { siteTokens } from '@/tokens';
import { TopicDetailBody } from './TopicDetailBody';
import styles from './TopicCardExpand.module.css';
import type { TopicExpandRect } from './TopicExpandContext';

const SPRING_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const CLOSE_EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
/** 打开：Shell 从卡片矩形线性插值到全屏——形心沿直线移向屏心，宽高同步增大（非原地缩放） */
const OPEN_MS = 500;
/** 打开：Layer A（hero）总时长，可短于 Shell 以更快完成封面过渡 */
const OPEN_LAYER_A_MS = 360;
/** Layer B 与 Shell 对齐；Layer A 节奏 */
const OPEN_EASE = 'cubic-bezier(0.33, 0.86, 0.22, 1)';
/**
 * Shell 单段缓动：与几何插值相乘后，整段时长里「位移向中」与「四向铺满」同进退，
 * 避免两段时间轴造成后段几乎不再位移、只剩贴边的观感。
 */
const OPEN_SHELL_EASE = 'cubic-bezier(0.34, 0.84, 0.18, 1)';
/** 0~1，此前 Layer A 保持不透明、Layer B 贴底待命，避免与 shell 初段抢视觉 */
const OPEN_DETAIL_START = 0.3;
const CLOSE_MS = 400;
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

interface Props {
  item: CardData;
  originRect: TopicExpandRect;
  heroChildren?: ReactNode;
  onClose: () => void;
  onRevealOrigin?: () => void;
}

export function TopicCardExpand({ item, originRect, heroChildren, onClose, onRevealOrigin }: Props) {
  const shellRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const heroLayerRef = useRef<HTMLDivElement>(null);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  /* 站点真机预览（嵌入模式）：展开开始 / 收起开始通知外层，让站点壳层让位给覆盖层。 */
  const notifyOverlay = useTopicOverlaySignal();
  const [phase, setPhase] = useState<'opening' | 'open' | 'closing'>('opening');
  // phaseRef 与 phase state 同步，供 runClose 等函数读取最新值（避免闭包陷阱）
  const phaseRef = useRef<'opening' | 'open' | 'closing'>('opening');
  const [backdropOn, setBackdropOn] = useState(false);
  const closingRef = useRef(false);
  // 保存展开动画引用，关闭时若仍在 opening 中可中断
  const openAnimRef = useRef<Animation | null>(null);

  const drag = useRef<{
    active: boolean;
    pointerId: number | null;
    startY: number;
    lastY: number;
    lastT: number;
    velocity: number;
  }>({ active: false, pointerId: null, startY: 0, lastY: 0, lastT: 0, velocity: 0 });

  // 锁滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // 展开动画
  useLayoutEffect(() => {
    const el = shellRef.current;
    if (!el) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const vw = window.innerWidth;
    const vh = window.innerHeight;

    // 与旧版「中间态」一致的比例，用于 Layer A 关键帧，使 hero 缩放节奏仍贴 shell
    const scaleToFit = Math.min(vw * 0.8 / originRect.width, vh * 0.8 / originRect.height);
    const heroScaleEnd = vw / originRect.width;

    const fromRect = {
      top: `${originRect.top}px`,
      left: `${originRect.left}px`,
      width: `${originRect.width}px`,
      height: `${originRect.height}px`,
      borderRadius: `${CARD_RADIUS}px`,
    };
    const toRect = {
      top: '0px',
      left: '0px',
      width: `${vw}px`,
      height: `${vh}px`,
      borderRadius: '0px',
    };

    /** t∈[0,1]：top/left 线性趋向 (0,0)，宽高线性增至视口；矩形中心从卡片中心直线移到视口中心 */
    const shellRectAt = (t: number) => {
      const top = originRect.top * (1 - t);
      const left = originRect.left * (1 - t);
      const width = originRect.width + (vw - originRect.width) * t;
      const height = originRect.height + (vh - originRect.height) * t;
      const r = CARD_RADIUS * (1 - t);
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

    const heroLayer = heroLayerRef.current;
    const scrollEl = scrollRef.current;

    // Layer A 初始：完全可见，opacity=1
    if (heroLayer) {
      heroLayer.style.transition = 'none';
      heroLayer.style.transform = 'scale(1)';
      heroLayer.style.opacity = '1';
    }
    // Layer B 初始：在原位，透明
    if (scrollEl) {
      scrollEl.style.transition = 'none';
      scrollEl.style.clipPath = 'none';
      scrollEl.style.transform = 'none';
      scrollEl.style.opacity = '0';
    }

    requestAnimationFrame(() => {
      setBackdropOn(true);

      if (reduced) {
        // 无动画：直接到终态
        Object.assign(el.style, toRect);
        if (heroLayer) { heroLayer.style.opacity = '0'; }
        if (scrollEl) {
          scrollEl.style.transform = 'none';
          scrollEl.style.opacity = '1';
        }
        phaseRef.current = 'open';
        setPhase('open');
        return;
      }

      // ── Shell：三段关键帧；圆角在 70% 进度时提前归零，避免末段急速变直角
      const RADIUS_END_OFFSET = 0.7; // 圆角在此进度完成归零
      const shellAnim = el.animate(
        [
          shellRectAt(0),
          { ...shellRectAt(RADIUS_END_OFFSET), borderRadius: '0px' },
          { ...shellRectAt(1), borderRadius: '0px' },
        ],
        {
          duration: OPEN_MS,
          easing: OPEN_SHELL_EASE,
          fill: 'forwards',
        },
      );
      openAnimRef.current = shellAnim;

      shellAnim.onfinish = () => {
        shellAnim.cancel();
        openAnimRef.current = null;
        Object.assign(el.style, toRect);
        phaseRef.current = 'open';
        setPhase('open');
      };

      // ── Layer A：前段保持清晰，提前进入渐隐，和其他卡保持一致 ───────────
      if (heroLayer) {
        heroLayer.animate(
          [
            { transform: 'scale(1)', opacity: '1', offset: 0 },
            { transform: `scale(${scaleToFit})`, opacity: '1', offset: OPEN_DETAIL_START },
            { transform: `scale(${heroScaleEnd})`, opacity: '0', offset: 1 },
          ],
          { duration: OPEN_LAYER_A_MS, easing: OPEN_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          heroLayer.style.opacity = '0';
          heroLayer.style.transform = `scale(${heroScaleEnd})`;
        };
      }

      // ── Layer B：OPEN_DETAIL_START 后渐显，无位移 ───────────────────────
      if (scrollEl) {
        scrollEl.animate(
          [
            { opacity: '0', offset: 0 },
            { opacity: '0', offset: OPEN_DETAIL_START },
            { opacity: '1', offset: 1 },
          ],
          { duration: OPEN_MS, easing: OPEN_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          scrollEl.style.transform = 'none';
          scrollEl.style.opacity = '1';
        };
      }
    });
  }, [originRect]);

  // ESC 关闭
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') runClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function runClose() {
    const el = shellRef.current;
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

    // 反向：Layer A 从 0 → 1 淡入（收起时重新显示卡片内容）；Layer B 向下滑出
    const heroLayer = heroLayerRef.current;
    const scrollEl = scrollRef.current;
    if (heroLayer) {
      const cs = window.getComputedStyle(heroLayer);
      const fromTransform = cs.transform === 'none' ? 'scale(1)' : cs.transform;
      if (reduced) {
        heroLayer.style.opacity = '1';
        heroLayer.style.transform = 'scale(1)';
      } else {
        heroLayer.animate(
          [
            { transform: fromTransform, opacity: '0' },
            { transform: 'scale(1)', opacity: '1' },
          ],
          { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          heroLayer.style.opacity = '1';
          heroLayer.style.transform = 'scale(1)';
        };
      }
    }
    if (scrollEl) {
      if (reduced) {
        scrollEl.style.opacity = '0';
      } else {
        // Layer B 渐隐，无位移
        scrollEl.animate(
          [{ opacity: '1' }, { opacity: '0' }],
          { duration: dur, easing: CLOSE_EASE, fill: 'forwards' },
        ).onfinish = function () {
          (this as Animation).cancel();
          scrollEl.style.opacity = '0';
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
            duration: reduced ? REDUCED_MOTION_MS : 140,
            easing: 'ease-out',
            fill: 'forwards',
          });
          fade.onfinish = () => {
            fade.cancel();
            el.style.willChange = '';
            onClose();
          };
        });
      };
    }, shellDelay);
  }

  // 下拉手势
  function onPointerDown(e: React.PointerEvent) {
    if (phaseRef.current !== 'open' || closingRef.current) return;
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

  const heroSrc = item.detailHeroSrc ?? item.heroSrc;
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
  const heroAlt = item.detailHeroAlt ?? item.heroAlt ?? item.title ?? '';
  const isImageDetailKind =
    item.contentKind === 'app' ||
    item.contentKind === 'game' ||
    item.contentKind === 'quickApp' ||
    item.contentKind === 'ranking' ||
    item.contentKind === 'topic';
  // 与卡片同源的主色，使 heroShade 渐变 + shell 底色与卡片一致
  const accentRgb = useDominantColor(item.heroSrc);
  const shellStyle: CSSProperties = {
    ['--card-accent-rgb' as string]: accentRgb,
  };

  const handleBackdropClick = () => {
    if (phaseRef.current === 'open') runClose();
  };

  return createPortal(
    <>
      <div
        className={`${styles.backdrop} ${backdropOn ? styles.backdropOpen : ''}`}
        onClick={handleBackdropClick}
        style={{ pointerEvents: phase === 'open' ? 'auto' : 'none' }}
        aria-hidden
      />
      <div
        ref={shellRef}
        className={styles.shell}
        style={shellStyle}
        role="dialog"
        aria-modal="true"
        aria-label={item.title ?? '专题详情'}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
      >
        {/* Layer A: 原卡内容，整体 transform: scale 等比放大 */}
        <div
          ref={heroLayerRef}
          className={styles.hero}
          style={{ width: originRect.width, height: originRect.height }}
        >
          {heroChildren ?? (
            <>
              {heroSrc ? <img loading="lazy" decoding="async" className={styles.heroImg} src={heroSrc} alt={heroAlt} /> : null}
              <div className={styles.heroShade} />
              <div ref={heroCopyRef} className={styles.heroCopy}>
                {item.eyebrow ? <span className={styles.eyebrow}>{item.eyebrow}</span> : null}
                {item.title ? <h2 className={styles.title}>{item.title}</h2> : null}
                {item.iconStrip && item.iconStrip.length > 0 ? (
                  <div className={styles.iconStrip}>
                    {item.iconStrip.slice(0, 6).map((image, index) => (
                      <span key={`${item.id}-detail-icon-${index}`} className={styles.iconCell}>
                        <img loading="lazy" decoding="async" src={image.src} alt={image.alt} className={styles.iconImg} />
                      </span>
                    ))}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
        {/* Layer B: 二级详情页；与 OPEN_DETAIL_START 后段再上滑入场 */}
        <div ref={scrollRef} className={styles.scroll}>
          {item.detailContent ? (
            <div ref={bodyRef}>
              <TopicDetailBody content={item.detailContent} />
            </div>
          ) : isImageDetailKind ? (
            <img loading="lazy" decoding="async"
              src={detailPageSrc}
              alt={detailPageAlt}
              style={{ display: 'block', width: '100%', height: 'auto' }}
            />
          ) : (
            <div ref={bodyRef} className={styles.body}>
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
        {/* 左上角空白热区：返回/关闭 */}
        <button
          type="button"
          className={styles.backHitArea}
          onClick={runClose}
          aria-label="返回"
        />
      </div>
    </>,
    document.body,
  );
}
