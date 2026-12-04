import { useEffect, useState } from 'react';

const colorCache = new Map<string, string>();

function clamp(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function quantize(value: number): number {
  return Math.round(value / 24) * 24;
}

async function extractDominantColor(src: string): Promise<string> {
  const cached = colorCache.get(src);
  if (cached) return cached;

  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.src = src;

  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error(`Failed to load image: ${src}`));
  });

  const canvas = document.createElement('canvas');
  const size = 36;
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) {
    throw new Error('Canvas context unavailable');
  }

  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const buckets = new Map<string, number>();

  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] ?? 0;
    if (alpha < 32) continue;

    const r = data[index] ?? 0;
    const g = data[index + 1] ?? 0;
    const b = data[index + 2] ?? 0;
    const saturation = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(1, Math.max(r, g, b));
    const luma = r * 0.299 + g * 0.587 + b * 0.114;
    if (luma > 250 || luma < 4) continue;

    const key = `${quantize(r)}, ${quantize(g)}, ${quantize(b)}`;
    const prev = buckets.get(key) ?? 0;
    buckets.set(key, prev + (alpha / 255) * (0.5 + saturation));
  }

  let winner = '';
  let winnerScore = -1;

  for (const [key, score] of buckets) {
    if (score > winnerScore) {
      winner = key;
      winnerScore = score;
    }
  }

  if (winner) {
    const normalized = winner
      .split(',')
      .map((part) => clamp(Number(part.trim())))
      .join(', ');
    colorCache.set(src, normalized);
    return normalized;
  }

  throw new Error(`No drawable pixels found for image: ${src}`);
}

export function useDominantColor(
  src?: string,
  fallback = 'var(--card-accent-fallback-rgb)'
): string {
  const [color, setColor] = useState(() => {
    if (!src) return fallback;
    return colorCache.get(src) ?? fallback;
  });

  useEffect(() => {
    if (!src) {
      setColor(fallback);
      return;
    }

    let active = true;
    const cached = colorCache.get(src);
    if (cached) {
      setColor(cached);
      return;
    }

    extractDominantColor(src, fallback)
      .then((next) => {
        if (active) setColor(next);
      })
      .catch(() => {
        if (active) setColor(fallback);
      });

    return () => {
      active = false;
    };
  }, [fallback, src]);

  return color;
}
