/**
 * 共享应用池 —— 嵌入真机预览时由外层站点下发，探索频道与精选 / 二级页面同源。
 *
 * 外层（device-preview）本来就是全站唯一的数据入口：应用名、图标、封面、安装次数、
 * 大小都来自同一份 generated/device-preview/data/apps.json。探索频道以前自带
 * src/assets/cards/* 的一套素材，卡面图标与二级页详情对不上；现在改为接收外层的
 * 应用记录，只有独立打开 demo（没有外层）时才回落到本地素材。
 */
import { useSyncExternalStore } from 'react';

export interface SharedAppRecord {
  id?: string;
  name: string;
  tagline?: string;
  description?: string;
  /** 站点绝对地址（外层已按 document.baseURI 转好） */
  iconSrc?: string;
  /** 卡片组封面，与精选 / 小编推荐同一套 banner 库 */
  coverSrc?: string;
  installCount?: number;
  sizeBytes?: number;
}

const NO_APPS: readonly SharedAppRecord[] = [];

let sharedApps: readonly SharedAppRecord[] = NO_APPS;
const listeners = new Set<() => void>();

const text = (value: unknown) => String(value ?? '').trim();

function normalizeRecords(input: unknown): SharedAppRecord[] {
  if (!Array.isArray(input)) return [];
  const list: SharedAppRecord[] = [];
  for (const entry of input) {
    if (!entry || typeof entry !== 'object') continue;
    const record = entry as Record<string, unknown>;
    const name = text(record.name);
    if (!name) continue;
    list.push({
      id: text(record.id) || undefined,
      name,
      tagline: text(record.tagline) || undefined,
      description: text(record.description) || undefined,
      iconSrc: text(record.iconSrc) || undefined,
      coverSrc: text(record.coverSrc) || undefined,
      installCount: Number(record.installCount) || undefined,
      sizeBytes: Number(record.sizeBytes) || undefined,
    });
  }
  return list;
}

const sameList = (a: readonly SharedAppRecord[], b: readonly SharedAppRecord[]) =>
  a.length === b.length &&
  a.every((item, index) => {
    const next = b[index];
    return (
      item.name === next?.name &&
      item.iconSrc === next?.iconSrc &&
      item.coverSrc === next?.coverSrc &&
      item.installCount === next?.installCount &&
      item.sizeBytes === next?.sizeBytes
    );
  });

/** 外层下发的应用记录；独立打开 demo 时为空数组。 */
export const getSharedApps = () => sharedApps;

/** 收到外层的应用池。空列表视为无效消息，保留现有内容，避免一次空推送把卡面清空。 */
export function setSharedApps(next: unknown) {
  const list = normalizeRecords(next);
  if (list.length === 0) return;
  if (sameList(list, sharedApps)) return;
  sharedApps = list;
  listeners.forEach((notify) => notify());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useSharedApps(): readonly SharedAppRecord[] {
  return useSyncExternalStore(subscribe, getSharedApps, getSharedApps);
}

/** 1.38GB / 916万 这类短格式，与站点详情页信息条一致。 */
export function formatSharedCount(count?: number): string {
  const value = Number(count) || 0;
  if (!value) return '';
  if (value >= 100000000) return (value / 100000000).toFixed(1) + '亿';
  if (value >= 10000) return Math.round(value / 10000) + '万';
  return String(value);
}

export function formatSharedSize(bytes?: number): string {
  const value = Number(bytes) || 0;
  if (!value) return '';
  const mb = value / (1024 * 1024);
  /* 与站点详情页信息条一致：保留一位小数（482.3MB / 1.38GB）。 */
  return mb >= 1024 ? (mb / 1024).toFixed(1) + 'GB' : mb.toFixed(1) + 'MB';
}

/** 卡面辅助行：安装次数 + 大小，缺哪项就少哪项。 */
export function sharedAppMeta(app: SharedAppRecord): string {
  const parts: string[] = [];
  const installs = formatSharedCount(app.installCount);
  if (installs) parts.push(installs + '次安装');
  const size = formatSharedSize(app.sizeBytes);
  if (size) parts.push(size);
  return parts.join(' | ');
}

/** 卡面副标题：真实简介截到一句话长度，避免卡片撑破。 */
export function sharedAppLine(app: SharedAppRecord, max = 18): string {
  const raw = text(app.tagline) || text(app.description);
  if (!raw) return '';
  const first = raw.split(/[\n。！？!?]/)[0]?.trim() || raw;
  return first.length > max ? first.slice(0, max) + '…' : first;
}
