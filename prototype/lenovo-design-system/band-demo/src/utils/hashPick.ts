/**
 * 稳定 hash + seeded pick：让同一 id 在同一池子里始终选到同一项，
 * 不同 id 分布到不同项。用于卡片背景/详情图等"按卡确定但看起来随机"的素材取用。
 */
export function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function pickBySeed<T>(seed: string, values: readonly T[]): T | undefined {
  if (values.length === 0) return undefined;
  return values[hashSeed(seed) % values.length];
}
