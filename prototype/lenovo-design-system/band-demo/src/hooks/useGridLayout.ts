/**
 * useGridLayout — 响应式栅格数 + 间距 / 页边距 / 卡片圆角
 *
 *   卡片间距 gap     = 3/7 栅格 20px；1 栅格无同行卡片，gap=0
 *   容器左右边距 pad = 1 栅格 16px；3/7 栅格 20px
 *   卡片圆角 radius  = 站点 token --android-r-l1（20px，光 / 暗、phone / pad 同值）
 */
import { useEffect, useRef, useState } from 'react';

import { getColCount, siteTokens } from '../tokens';
import type { ColCount } from '../tokens';

export interface GridLayout {
  cols: ColCount;
  /** 同行卡片间距，3/7 栅格 20px；1 栅格 0 */
  gap: number;
  /** 容器左右内边距 */
  paddingX: number;
  /** 卡片圆角（站点 token --android-r-l1） */
  cardRadius: number;
  containerWidth: number;
}

function calcLayout(width: number): GridLayout {
  const cols = getColCount(width);
  const gap = cols >= 3 ? 20 : 16;
  const paddingX = cols === 1 ? 16 : 20;
  const cardRadius = siteTokens.radiusL1;

  return { cols, gap, paddingX, cardRadius, containerWidth: width };
}

/**
 * @param layoutRevision 每次递增时强制重新测量并写入布局（即使数值与上次相同），用于「刷新布局」功能
 */
export function useGridLayout(
  containerRef: React.RefObject<HTMLElement | null>,
  layoutRevision = 0,
): GridLayout {
  const [layout, setLayout] = useState<GridLayout>(() => calcLayout(375));
  const observerRef = useRef<ResizeObserver | null>(null);
  const lastColsRef = useRef<ColCount | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.getBoundingClientRect().width;
      const cols = getColCount(width);
      if (lastColsRef.current === cols) return;
      lastColsRef.current = cols;
      setLayout(calcLayout(width));
    };

    measure();
    observerRef.current = new ResizeObserver(measure);
    observerRef.current.observe(el);

    return () => {
      observerRef.current?.disconnect();
    };
  }, [containerRef, layoutRevision]);

  return layout;
}
