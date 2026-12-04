/**
 * 嵌入通道 —— 站点「真机预览」用 iframe 引用本页（?embed=1）时的唯一对外通信。
 *
 * 站点壳层（状态栏 / 顶栏搜索 / 频道 Tab / 底部导航）是 iframe 的兄弟节点，
 * 因此卡内全屏展开只能盖住 iframe 自己的视口。这里只负责通知外层：
 *   展开开始 / 收起开始各发一条 topicOverlay，外层据此把壳层淡出、淡回。
 * 独立打开 demo（window.parent === window）时一律不发，demo 页行为不变。
 */
import { useEffect } from 'react';

export const isEmbedded = (): boolean => {
  if (typeof window === 'undefined') return false;
  try {
    return new URLSearchParams(window.location.search).get('embed') === '1';
  } catch {
    return false;
  }
};

/** 通知外层：卡内全屏展开开始 / 收起开始 */
export function notifyTopicOverlay(open: boolean) {
  if (!isEmbedded()) return;
  window.parent?.postMessage({ agui: 'topicOverlay', open }, '*');
}

/** 外层是否要求本页收起详情（换画板 / 换屏时覆盖层的绝对像素几何不再成立） */
export const isTopicCloseRequest = (data: unknown): boolean =>
  (data as { agui?: string } | null)?.agui === 'closeTopic';

/** 应用卡要打开哪个应用：只传外层详情页需要的识别信息，数据由外层自己的池子补齐。 */
export interface EmbeddedAppOpen {
  name: string;
  /** 应用池里的稳定 id：外层优先按它匹配，避免同名应用落到别的记录。 */
  appId?: string;
  iconSrc?: string;
  /** 卡面封面：外层详情页的沉浸式头图复用它，卡片与详情保持一致。 */
  coverSrc?: string;
  description?: string;
  /** 卡片的业务类型：游戏走游戏池，其余（应用 / 快应用）走应用池。 */
  kind?: 'app' | 'game' | 'quickApp';
}

/**
 * 向外层请求共享应用池：应用名 / 图标 / 封面与精选、二级页同一份数据。
 * 外层在 iframe 就绪后下发 { agui: 'appPool', apps }；独立打开 demo 时无事发生。
 */
export function requestSharedAppPool() {
  if (!isEmbedded()) return;
  window.parent?.postMessage({ agui: 'requestAppPool' }, '*');
}

/**
 * 应用 / 游戏 / 快应用卡的详情交给外层站点自己的详情页（屏栈 detail-info）：
 * 嵌入页里的展开层只铺一张整页截图，应用名和截图还常对不上；站内详情页是
 * 站点组件拼的真实页面，数据也来自同一条应用池。
 * 独立打开 demo 时不发消息，返回 false，调用方继续走本页的展开层。
 */
export function notifyOpenApp(app: EmbeddedAppOpen): boolean {
  if (!isEmbedded()) return false;
  /* iframe 与站点不同文档：iconSrc 是构建后的相对路径（./assets/...），
     直接发给外层会按站点根目录解析成 404，这里先按嵌入页文档基址转成绝对地址。 */
  const iconSrc =
    app.iconSrc && typeof document !== 'undefined'
      ? new URL(app.iconSrc, document.baseURI).href
      : app.iconSrc;
  window.parent?.postMessage({ agui: 'openApp', app: { ...app, iconSrc } }, '*');
  return true;
}

export interface EmbeddedEditorApp {
  appName: string;
  iconUrl: string;
  description: string;
}

export type EmbeddedEditorBlock =
  | { kind: 'title' | 'text'; text: string }
  | { kind: 'image'; src: string; alt?: string }
  | { kind: 'singleApp'; app: EmbeddedEditorApp }
  | { kind: 'multiApp'; apps: EmbeddedEditorApp[] };

export interface EmbeddedEditorDetail {
  hero: {
    cardStyle?: 'standard';
    cardWidth?: number;
    cardHeight?: number;
    eyebrow?: string;
    cover?: string;
    alt?: string;
    title?: string;
    description?: string;
    icons?: Array<{ src: string; alt: string }>;
    gradientStart?: string;
    gradientEnd?: string;
  };
  blocks: EmbeddedEditorBlock[];
}

/**
 * Pad 小编推荐详情、榜单跑马灯和图文专题共用独立二级页。
 * 嵌入真机时把卡型与内容一并交给外层；Phone 和独立打开 demo 时返回 false，
 * 继续保留原来的整卡展开。
 */
export function notifyOpenEditor(
  scheme: 'editor-single' | 'editor-multi',
  detail?: EmbeddedEditorDetail,
): boolean {
  if (!isEmbedded()) return false;
  const frameKind = new URLSearchParams(window.location.search).get('frameKind');
  if (frameKind !== 'pad') return false;
  window.parent?.postMessage({ agui: 'openEditor', scheme, detail }, '*');
  return true;
}

/**
 * 展开层用：挂载即通知「展开开始」，卸载兜底再通知一次「收起」；
 * 返回的函数在收起开始时立刻调用 —— 壳层在收缩过程中淡回，结尾不会多一帧跳变。
 * Phone / Pad 都通知：遮罩是整机全屏的，Pad 浮窗也不例外。
 */
export function useTopicOverlaySignal(enabled = true): (open: boolean) => void {
  useEffect(() => {
    notifyTopicOverlay(enabled);
    return () => notifyTopicOverlay(false);
  }, [enabled]);
  return notifyTopicOverlay;
}
