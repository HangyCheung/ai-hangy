import { useState } from 'react';

import { isTopicDetailBlockKindAllowed } from '@/types';
import type { BottomAppCard, CardListItem, TopicDetailBlock, TopicDetailContent } from '@/types';
import { notifyOpenApp } from '@/utils/embedBridge';
import styles from './TopicDetailBody.module.css';

/** 单应用 / 多应用组里的 ListItemAppPage Element（80dp 行高）。 */
function AppPageElement({
  app,
  variant = 'default',
}: {
  app: CardListItem;
  variant?: 'default' | 'floating';
}) {
  const [pressed, setPressed] = useState(false);

  /* 列表行整行可点：交给外层站点按应用名 / appId 打开对应详情页；
     独立打开 demo 时 notifyOpenApp 返回 false，保持原样不跳转。 */
  const openDetail = () => {
    notifyOpenApp({
      name: app.title,
      appId: app.appId,
      iconSrc: app.iconSrc,
      description: app.subtitle,
      kind: 'app',
    });
  };

  return (
    <div
      className={`${styles.appItem} ${variant === 'floating' ? styles.appItemFloating : ''}`}
      data-pressed={pressed || undefined}
      onClick={openDetail}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openDetail();
        }
      }}
      role="button"
      tabIndex={0}
      onPointerDown={() => setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      onPointerLeave={() => setPressed(false)}
    >
      <span className={styles.appDivider} aria-hidden />
      <div className={styles.appIconCell}>
        <div className={styles.appIcon}>
          <img loading="lazy" decoding="async" src={app.iconSrc} alt={app.iconAlt} />
        </div>
      </div>
      <div className={styles.appCopy}>
        <span className={styles.appTitle}>{app.title}</span>
        {app.subtitle ? <span className={styles.appDesc}>{app.subtitle}</span> : null}
      </div>
      <button type="button" className={styles.appAction} onClick={(event) => event.stopPropagation()}>
        {app.ctaLabel ?? '安装'}
      </button>
    </div>
  );
}

export function BottomAppCardView({ app }: { app: BottomAppCard }) {
  return (
    <div className={styles.bottomAppCard}>
      <div className={styles.bottomAppIcon}>
        <img loading="lazy" decoding="async" src={app.iconSrc} alt={app.iconAlt} />
      </div>
      <div className={styles.bottomAppInfo}>
        <span className={styles.bottomAppTitle}>{app.title}</span>
        <span className={styles.bottomAppDesc}>{app.description}</span>
      </div>
      <button type="button" className={styles.bottomAppButton}>
        {app.ctaLabel}
      </button>
    </div>
  );
}

/** 滚动悬浮单应用卡：视口底部的紧凑行，进入 / 退出由外层滚动驱动。 */
export function FloatingAppCardView({ app }: { app: CardListItem }) {
  return (
    <div className={styles.floatingAppCard}>
      <div className={styles.floatingAppSurface}>
        <AppPageElement app={app} variant="floating" />
      </div>
    </div>
  );
}

function BlockView({ block }: { block: TopicDetailBlock }) {
  switch (block.kind) {
    case 'title':
      return (
        <div className={`${styles.block} ${styles.titleBlock}`} data-topic-block="title">
          <h2 className={styles.title}>{block.text}</h2>
        </div>
      );
    case 'text':
      return (
        <div className={`${styles.block} ${styles.textBlock}`} data-topic-block="text">
          <p className={styles.text}>{block.text}</p>
        </div>
      );
    case 'image':
      return (
        <div className={`${styles.block} ${styles.imageBlock}`} data-topic-block="image">
          <div className={styles.imageFrame}>
            <img loading="lazy" decoding="async" src={block.src} alt={block.alt} />
          </div>
        </div>
      );
    case 'singleApp':
      return (
        <div className={`${styles.appGroupBlock} ${styles.singleAppBlock}`} data-topic-block="singleApp">
          <AppPageElement app={block.app} />
        </div>
      );
    case 'multiApp':
      return (
        <div className={`${styles.appGroupBlock} ${styles.multiAppBlock}`} data-topic-block="multiApp">
          {block.apps.map((app) => (
            <AppPageElement key={app.id} app={app} />
          ))}
        </div>
      );
    case 'bottomApp':
      return (
        /* 底部独立应用卡属于内容流，固定在正文最后。 */
        <div className={styles.block} data-topic-block="bottomApp">
          <BottomAppCardView app={block.app} />
        </div>
      );
    case 'floatingApp':
      /* 滚动悬浮单应用卡是贴在滚动视口底部的覆盖层（见 TopicCardExpandSlide），
         正文里不占滚动高度。 */
      return null;
    default:
      return null;
  }
}

export function TopicDetailBody({ content }: { content: TopicDetailContent }) {
  /* 按卡型白名单过滤：即使数据误写，图文专题也不会出现底部应用 / 悬浮卡，
     小编推荐多应用也不会出现只属于单应用方案的元素。 */
  const blocks = content.blocks.filter((block) =>
    isTopicDetailBlockKindAllowed(content.scheme, block.kind),
  );
  /* 阅读顺序约定：
     - 小编推荐单应用：内容区第一个元素固定为单应用组（头部位置）；
     - 其余方案：首个模块优先展示文本；
     - 每个标题下方一定有文本；
     - 单应用组与多应用组之间始终隔一段文本。
     数据里顺序写错时在这里兜底。 */
  const isAppGroup = (block: TopicDetailBlock) =>
    block.kind === 'singleApp' || block.kind === 'multiApp';
  const headKind = content.scheme === 'editor-single' ? 'singleApp' : 'text';
  const head = blocks.find((block) => block.kind === headKind);
  const ordered = head && blocks[0] !== head
    ? [head, ...blocks.filter((block) => block !== head)]
    : blocks;
  /* 标题下方没有文本时补一句说明，保证“标题 / 文本”成对出现。 */
  const withTitleText: TopicDetailBlock[] = [];
  ordered.forEach((block) => {
    withTitleText.push(block);
    if (block.kind === 'title') {
      const index = ordered.indexOf(block);
      const next = ordered[index + 1];
      if (!next || next.kind !== 'text') {
        withTitleText.push({
          kind: 'text',
          text: `围绕「${block.text}」，我们把最常用的几款放在一起，按自己的使用习惯取用即可。`,
        });
      }
    }
  });
  const separated: TopicDetailBlock[] = [];
  withTitleText.forEach((block) => {
    const prev = separated[separated.length - 1];
    if (isAppGroup(block) && prev && isAppGroup(prev)) {
      separated.push({
        kind: 'text',
        text: '这几款各有分工，按你平时用得最多的场景挑一两款就够了。',
      });
    }
    separated.push(block);
  });

  return (
    <div className={styles.body} data-topic-scheme={content.scheme}>
      {separated.map((block, index) => (
        <BlockView key={`${block.kind}-${index}`} block={block} />
      ))}
    </div>
  );
}
