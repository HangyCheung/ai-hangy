/**
 * BandGrid — 行级占比瀑布流 + 无限滚动
 *
 *   按响应式栅格数（1/3/7）将卡片分组为行，行内卡片按宽度占比（flex 值）排列：
 *   - 1 栅格：1 卡/行
 *   - 3 栅格：2 卡/行，占比 [2,1] 或 [1,2]
 *   - 7 栅格：3 卡/行，占比 [3,2,2] / [2,3,2] / [2,2,3]
 *
 *   间距：1 栅格无同行间距；3/7 栅格同行卡片间距 20px
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { useGridLayout } from '../../hooks';
import type { CardSpan } from '../../tokens';
import { assertValidBandCellContent } from '../../types';
import { Card1x2, Card2x4 } from './cards';
import type { CardData } from '../../types';
import { flexValueToVariant, packBandGridRows } from './placement';
import styles from './BandGrid.module.css';

export type { CardSpan };

export interface BandCell {
  id: string;
  span: CardSpan;
  data: CardData;
}

function stableIdHash(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function generateCells(count: number, startIdx: number, seed: number): BandCell[] {
  const rng = mulberry32(seed >>> 0);
  return Array.from({ length: count }, (_, i) => {
    const idx = startIdx + i;
    const id = `cell-${idx}`;
    const morphKey = (rng() * 0x1_0000_0000) | 0;
    return { id, span: '2x4' as CardSpan, data: { id, displayOrder: idx + 1, morphKey } };
  });
}

function renderCell(cell: BandCell, badge: string) {
  switch (cell.span) {
    case '1x2':
      return <Card1x2 item={cell.data} badge={badge} />;
    case '2x4':
      return <Card2x4 item={cell.data} badge={badge} />;
  }
}

const INITIAL_COUNT = 48;
const LOAD_MORE_COUNT = 24;

export type BandGridMode = 'demo' | 'design';

interface BandGridProps {
  cells?: BandCell[];
  className?: string;
  layoutRevision?: number;
  mode?: BandGridMode;
  /** 嵌入真机预览时，3 栅格同行两张卡平分整行（Pad 竖屏规则），不再 [2,1] / [1,2] 随机。 */
  equalSplit?: boolean;
}

export function BandGrid({
  cells: externalCells,
  className,
  layoutRevision = 0,
  mode = 'demo',
  equalSplit = false,
}: BandGridProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const layout = useGridLayout(containerRef, layoutRevision);
  const { cols, gap, paddingX, cardRadius } = layout;

  const [cells, setCells] = useState<BandCell[]>(
    () => externalCells ?? generateCells(INITIAL_COUNT, 0, 0x9e3779b9),
  );
  const cellCountRef = useRef(externalCells ? (mode === 'demo' ? externalCells.length : 0) : INITIAL_COUNT);

  useEffect(() => {
    if (!externalCells) return;
    setCells(externalCells);
    cellCountRef.current = externalCells.length;
  }, [externalCells]);

  useEffect(() => {
    if (externalCells || layoutRevision === 0) return;
    const seed = (layoutRevision * 2654435761 + 0x9e3779b9) >>> 0;
    queueMicrotask(() => {
      setCells(generateCells(INITIAL_COUNT, 0, seed));
      cellCountRef.current = INITIAL_COUNT;
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    });
  }, [layoutRevision, externalCells]);

  const loadMore = useCallback(() => {
    if (externalCells) return;
    const start = cellCountRef.current;
    const seed = (start * 2654435761 + Date.now()) >>> 0;
    const next = generateCells(LOAD_MORE_COUNT, start, seed);
    cellCountRef.current = start + LOAD_MORE_COUNT;
    setCells((prev) => [...prev, ...next]);
  }, [externalCells]);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel || externalCells) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) loadMore();
      },
      { rootMargin: '240px' },
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore, externalCells]);

  const rowSeed = useMemo(
    () => (externalCells && cells.length > 0 ? stableIdHash(cells[0].id) : 0x9e3779b9),
    [externalCells, cells],
  );

  const rows = useMemo(() => {
    const packed = packBandGridRows(cells.length, cols, rowSeed, equalSplit);
    return packed.map((row) => ({
      cells: row.items.map((idx) => cells[idx]),
      flexValues: row.flexValues,
    }));
  }, [cells, cols, rowSeed, equalSplit]);

  return (
    <div ref={containerRef} className={`${styles.wrapper} ${className ?? ''}`}>
      <div
        className={styles.bandGrid}
        style={{
          /* 探索频道内容区顶部不再留 12：首行直接接壳层下沿，底部内距保持不变。 */
          padding: `0 ${paddingX}px 12px`,
          ['--band-card-radius' as string]: `${cardRadius}px`,
          ['--band-row-gap' as string]: `${gap}px`,
        }}
      >
        {rows.map((row, ri) => (
          <div key={ri} className={styles.row} style={{ gap: `${gap}px` }}>
            {row.cells.map((cell, ci) => {
              const flexVal = row.flexValues[ci] ?? 1;
              let span = flexValueToVariant(flexVal, cols);
              // S 卡仅限应用内容
              if (span === '1x2' && cell.data.contentKind && cell.data.contentKind !== 'app') {
                span = '2x4';
              }
              const displayCell = { ...cell, span };

              // design 模式下校验 contentKind × span
              if (mode === 'design') {
                assertValidBandCellContent({ span: displayCell.span, data: displayCell.data });
              }

              const cellHeight = span === '2x4' ? '386px' : '160px';

              return (
                <div
                  key={cell.id}
                  className={styles.cell}
                  style={{
                    flex: flexVal,
                    height: cellHeight,
                    ['--stagger-index' as string]: String(Math.min(ri * 3 + ci, 12)),
                  }}
                >
                  {renderCell(displayCell, `#${cell.data.displayOrder ?? ri * 3 + ci + 1}`)}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {!externalCells && <div ref={sentinelRef} className={styles.sentinel} />}
    </div>
  );
}
