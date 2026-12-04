import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import type { CardData } from '@/types';

import { isEmbedded, isTopicCloseRequest } from '@/utils/embedBridge';
import { TopicCardExpand } from './TopicCardExpand';
import { TopicCardExpandSlide } from './TopicCardExpandSlide';

export interface TopicExpandRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

/** 方案1：fade（缩放+淡出，默认）；方案2：slide（平移+铺宽，图片类专题卡） */
export type AnimationMode = 'fade' | 'slide';

interface TopicExpandState {
  item: CardData;
  rect: TopicExpandRect;
  heroChildren?: ReactNode;
  animationMode?: AnimationMode;
}

interface TopicExpandContextValue {
  activeId: string | null;
  /** 关闭末尾让原卡提前显示，与 shell 渐隐做 crossfade，掩盖 unmount 跳变 */
  revealOrigin: boolean;
  openTopic: (item: CardData, rect: TopicExpandRect, heroChildren?: ReactNode, animationMode?: AnimationMode) => void;
  closeTopic: () => void;
  setRevealOrigin: (v: boolean) => void;
}

const TopicExpandContext = createContext<TopicExpandContextValue | null>(null);

export function TopicExpandProvider({ children }: { children: ReactNode }) {
  const [active, setActive] = useState<TopicExpandState | null>(null);
  const [revealOrigin, setRevealOrigin] = useState(false);

  const openTopic = useCallback(
    (item: CardData, rect: TopicExpandRect, heroChildren?: ReactNode, animationMode?: AnimationMode) => {
      setRevealOrigin(false);
      setActive({ item, rect, heroChildren, animationMode });
    },
    [],
  );

  const closeTopic = useCallback(() => {
    setActive(null);
    setRevealOrigin(false);
  }, []);

  /* 嵌入模式：外层换画板 / 换屏时要求收起详情 —— 覆盖层的几何是绝对像素，
     换尺寸后不再成立；收起后由展开层的卸载兜底把站点壳层回位。 */
  useEffect(() => {
    if (!isEmbedded()) return undefined;
    const onMessage = (event: MessageEvent) => {
      if (isTopicCloseRequest(event.data)) closeTopic();
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [closeTopic]);

  const value = useMemo<TopicExpandContextValue>(
    () => ({
      activeId: active?.item.id ?? null,
      revealOrigin,
      openTopic,
      closeTopic,
      setRevealOrigin,
    }),
    [active, revealOrigin, openTopic, closeTopic],
  );

  return (
    <TopicExpandContext.Provider value={value}>
      {children}
      {active ? (
        active.animationMode === 'slide' ? (
          <TopicCardExpandSlide
            item={active.item}
            originRect={active.rect}
            heroChildren={active.heroChildren}
            onClose={closeTopic}
            onRevealOrigin={() => setRevealOrigin(true)}
          />
        ) : (
          <TopicCardExpand
            item={active.item}
            originRect={active.rect}
            heroChildren={active.heroChildren}
            onClose={closeTopic}
            onRevealOrigin={() => setRevealOrigin(true)}
          />
        )
      ) : null}
    </TopicExpandContext.Provider>
  );
}

export function useTopicExpand(): TopicExpandContextValue {
  const ctx = useContext(TopicExpandContext);
  if (!ctx) {
    return {
      activeId: null,
      revealOrigin: false,
      openTopic: () => {},
      closeTopic: () => {},
      setRevealOrigin: () => {},
    };
  }
  return ctx;
}
