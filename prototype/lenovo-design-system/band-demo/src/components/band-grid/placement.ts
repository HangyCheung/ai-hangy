/**
 * Band 网格：行级占比打包
 *
 * 按数据顺序将卡片分组为行，每行按宽度占比排列：
 *   - 1 栅格：1 卡/行
 *   - 3 栅格：2 卡/行，占比 [2,1] 或 [1,2] 随机
 *   - 7 栅格：3 卡/行，占比 [3,2,2] / [2,3,2] / [2,2,3] 随机，相邻行不重复
 */
import type { CardSpan, ColCount } from '../../tokens';

const PATTERNS_3: number[][] = [
  [2, 1],
  [1, 2],
];

/* 真机预览（Pad 竖屏）要求同行两张卡平分整行，嵌入时用单一占比 [1,1]。 */
const PATTERNS_3_EVEN: number[][] = [
  [1, 1],
];

const PATTERNS_7: number[][] = [
  [3, 2, 2],
  [2, 3, 2],
  [2, 2, 3],
];

function patternForRow(patterns: number[][], rowIndex: number, prevPatternIdx: number, seed: number): [number[], number] {
  const rng = mulberry32((seed ^ rowIndex * 2654435761) >>> 0);
  let idx = Math.floor(rng() * patterns.length);
  if (patterns.length > 1 && idx === prevPatternIdx) {
    idx = (idx + 1) % patterns.length;
  }
  return [patterns[idx], idx];
}

interface PackRowResult {
  items: number[];
  flexValues: number[];
}

export function packBandGridRows(
  totalCount: number,
  cols: ColCount,
  seed: number,
  equalSplit = false,
): PackRowResult[] {
  const rows: PackRowResult[] = [];

  if (cols === 1) {
    for (let i = 0; i < totalCount; i++) {
      const flexVal = i === 1 ? 1 // 第2位固定S
        : (mulberry32((seed ^ i * 0x9e3779b9) >>> 0)() < 0.4 ? 1 : 2);
      rows.push({ items: [i], flexValues: [flexVal] });
    }
    return rows;
  }

  const cardsPerRow = cols === 3 ? 2 : 3;
  const patterns = cols === 3 ? (equalSplit ? PATTERNS_3_EVEN : PATTERNS_3) : PATTERNS_7;
  let prevPatternIdx = -1;

  for (let rowIdx = 0, i = 0; i < totalCount; rowIdx++, i += cardsPerRow) {
    const [pattern, patternIdx] = patternForRow(patterns, rowIdx, prevPatternIdx, seed);
    prevPatternIdx = patternIdx;

    const itemIndices: number[] = [];
    for (let j = 0; j < cardsPerRow && i + j < totalCount; j++) {
      itemIndices.push(i + j);
    }
    rows.push({ items: itemIndices, flexValues: pattern.slice(0, itemIndices.length) });
  }

  return rows;
}

export function flexValueToVariant(flex: number, cols: ColCount): CardSpan {
  if (cols === 1) return flex >= 2 ? '2x4' : '1x2';
  return '2x4';
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
