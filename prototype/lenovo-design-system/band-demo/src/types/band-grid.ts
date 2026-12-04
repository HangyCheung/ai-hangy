import type { ColCount } from '../tokens';

/**
 * 卡片规格（列×行）；与 `src/tokens/index.ts` 的 `CardSpan` 一致。
 * 界面展示档：`1x2`→S、`2x4`→L。
 */
export type CardSpan = '1x2' | '2x4';

/** 根据卡片规格获取行高倍数 */
export function resolveRowSpan(cardSpan: CardSpan): number {
  return parseInt(cardSpan[2], 10); // 2 | 4
}
