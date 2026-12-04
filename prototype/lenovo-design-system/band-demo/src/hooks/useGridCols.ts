import { useEffect, useRef, useState } from 'react';

import { getColCount } from '../tokens';
import type { ColCount } from '../tokens';

/**
 * 监听容器宽度，返回当前栅格数
 *   ≤600  → 1栅格 | 600~1200 → 3栅格 | ≥1200 → 7栅格
 */
export function useGridCols(containerRef: React.RefObject<HTMLElement | null>): ColCount {
  const [cols, setCols] = useState<ColCount>(1);
  const observerRef = useRef<ResizeObserver | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const width = el.getBoundingClientRect().width;
      const next = getColCount(width);
      setCols((prev) => (prev !== next ? next : prev));
    };

    update();
    observerRef.current = new ResizeObserver(update);
    observerRef.current.observe(el);

    return () => {
      observerRef.current?.disconnect();
    };
  }, [containerRef]);

  return cols;
}
