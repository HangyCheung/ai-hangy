import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';

import { BandGrid } from '@/components/band-grid';
import { TopicExpandProvider } from '@/components/band-grid/TopicExpandContext';
import { useGridCols } from '@/hooks';
import { buildBandDemoCells } from '@/utils/cardContentFixtures';
import { requestSharedAppPool } from '@/utils/embedBridge';
import { setSharedApps, useSharedApps } from '@/utils/sharedAppPool';
import { CardSpecBoard } from './CardSpecBoard';
import styles from './App.module.css';

const THEME_STORAGE = 'agui-theme';
type ViewMode = 'spec' | 'demo';

/* 嵌入模式：站点「真机预览」用 iframe 引用这一页时走这里（?embed=1）。
   嵌入时只把 BandGrid 交出去，demo 外壳（视图切换 / 刷新 / 主题按钮 / 栅格指示器）不渲染；
   深浅模式由外层页面决定：URL 的 ?theme=dark|light，或之后用 postMessage 覆盖。 */
const readEmbed = () => new URLSearchParams(window.location.search).get('embed') === '1';
const readThemeParam = () => {
  const value = new URLSearchParams(window.location.search).get('theme');
  return value === 'dark' ? true : value === 'light' ? false : null;
};
/* 嵌入模式：壳层留白随 iframe 首次加载一起传进来（insetTop / insetBottom）。
   只等挂载后的 postMessage，页面会先按 0 留白画一版，再补上顶栏高度，
   真机预览里表现为切回探索时内容先错位再回位。 */
const readInsetParam = (key: string) => {
  const value = Number(new URLSearchParams(window.location.search).get(key));
  return Number.isFinite(value) && value > 0 ? Math.round(value) : 0;
};

export function App() {
  const ref = useRef<HTMLDivElement>(null);
  const cols = useGridCols(ref);
  const embed = useMemo(() => readEmbed(), []);
  /* 外层站点下发的应用池：应用名 / 图标 / 封面与精选、二级页同源；
     独立打开 demo 时是空数组，卡面继续用本地素材。 */
  const sharedApps = useSharedApps();
  const [dark, setDark] = useState(() => {
    const forced = readThemeParam();
    if (forced !== null) return forced;
    try {
      return localStorage.getItem(THEME_STORAGE) === 'dark';
    } catch {
      return false;
    }
  });
  const [viewMode, setViewMode] = useState<ViewMode>(() => (readEmbed() ? 'demo' : 'spec'));
  const [refreshSeed, setRefreshSeed] = useState(0);
  /* 嵌入模式：站点实测的壳层高度（状态栏 + 顶栏搜索 + 频道 Tab、底部导航）。
     iframe 的视口恒等于整机，所以这块留白由本页补，观感才与独立打开 demo 时一致。 */
  const [insets, setInsets] = useState(() => ({
    top: readInsetParam('insetTop'),
    bottom: readInsetParam('insetBottom'),
  }));

  /* 嵌入模式：站点真机预览的壳层（Title Bar / Bottom Navigation Bar）压在 iframe 之上，
     滚动发生在本页。这里只回传滚动状态，顶部 / 底部遮罩的样式仍由站点壳层决定。 */
  const sendScrollState = useCallback(() => {
    if (!embed || window.parent === window) return;
    const root = document.documentElement;
    const scrollTop = Math.max(0, Math.round(window.scrollY || root.scrollTop || 0));
    const more = root.scrollHeight - window.innerHeight > 1;
    const atEnd = !more || scrollTop + window.innerHeight >= root.scrollHeight - 1;
    window.parent.postMessage(
      { agui: 'scrollState', scrollTop, scrolled: scrollTop > 0, more, atEnd },
      '*',
    );
  }, [embed]);

  // 每次 refreshSeed 变化重新生成 demo 数据（布局+素材全部随机）；
  // 外层应用池到达后再按同一份数据重排卡面，保证图标 / 封面 / 名称对齐。
  const demoCells = useMemo(
    () => buildBandDemoCells(96, refreshSeed, sharedApps),
    [refreshSeed, sharedApps],
  );

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    if (embed) return;
    try {
      localStorage.setItem(THEME_STORAGE, dark ? 'dark' : 'light');
    } catch {
      /* ignore */
    }
  }, [dark, embed]);

  /* 嵌入模式：主动向外层要一次应用池。外层监听在 iframe 挂载前就绪，
     但主题 / 留白消息与它共用一条通道，这里补两次重试，避免首帧消息早于监听。 */
  useEffect(() => {
    if (!embed) return undefined;
    requestSharedAppPool();
    const retry = window.setTimeout(requestSharedAppPool, 600);
    const lateRetry = window.setTimeout(requestSharedAppPool, 1800);
    return () => {
      window.clearTimeout(retry);
      window.clearTimeout(lateRetry);
    };
  }, [embed]);

  /* 嵌入模式：主题与壳层留白都跟着外层页面走
     （外层发送 { theme: 'dark' | 'light' } 与 { agui: 'insets', top, bottom }）。 */
  useEffect(() => {
    if (!embed) return undefined;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as
        | { theme?: string; agui?: string; top?: number; bottom?: number; apps?: unknown }
        | null;
      if (data?.agui === 'insets') {
        const top = Number(data.top) || 0;
        const bottom = Number(data.bottom) || 0;
        setInsets((current) =>
          current.top === top && current.bottom === bottom ? current : { top, bottom },
        );
        return;
      }
      /* 外层的应用池：应用名 / 图标 / 封面 / 安装次数 / 大小全部按站点数据重排卡面。 */
      if (data?.agui === 'appPool') {
        setSharedApps(data.apps);
        return;
      }
      const next = data?.theme;
      if (next === 'dark' || next === 'light') setDark(next === 'dark');
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [embed]);

  /* 嵌入模式：初次挂载、壳层留白变化、内容尺寸变化与滚动都重新回报一次。
     rAF 合并高频滚动，避免每帧一条 postMessage。 */
  useEffect(() => {
    if (!embed) return undefined;
    let frame = 0;
    const schedule = () => {
      if (frame) return;
      frame = window.requestAnimationFrame(() => {
        frame = 0;
        sendScrollState();
      });
    };
    schedule();
    const first = window.setTimeout(schedule, 60);
    const second = window.setTimeout(schedule, 320);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const observer =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(schedule);
    observer?.observe(document.documentElement);
    if (document.body) observer?.observe(document.body);
    return () => {
      if (frame) window.cancelAnimationFrame(frame);
      window.clearTimeout(first);
      window.clearTimeout(second);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      observer?.disconnect();
    };
  }, [embed, insets.top, insets.bottom, sendScrollState]);

  return (
    <TopicExpandProvider>
    <div
      className={styles.shell}
      data-embed={embed ? 'true' : undefined}
      style={{ '--agui-inset-top': `${insets.top}px`, '--agui-inset-bottom': `${insets.bottom}px` } as CSSProperties}
    >
      <div className={styles.content} ref={ref}>
        {/* 嵌入模式（?embed=1）：demo 外壳不渲染，内容区只留 BandGrid。 */}
        {!embed && (
          <>
        <div className={styles.viewSwitch} role="tablist" aria-label="页面视图切换">
          <button
            type="button"
            className={`${styles.viewToggle} ${viewMode === 'spec' ? styles.viewToggleActive : ''}`}
            onClick={() => setViewMode('spec')}
            aria-pressed={viewMode === 'spec'}
          >
            规范视图
          </button>
          <button
            type="button"
            className={`${styles.viewToggle} ${viewMode === 'demo' ? styles.viewToggleActive : ''}`}
            onClick={() => setViewMode('demo')}
            aria-pressed={viewMode === 'demo'}
          >
            Band Demo
          </button>
        </div>
        <div className={styles.topActions}>
          {viewMode === 'demo' && (
            <button
              type="button"
              className={`${styles.floatBtn} ${styles.refreshBtn}`}
              onClick={() => {
                setRefreshSeed((s) => s + 1);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              aria-label="刷新 demo 布局和素材"
            >
              刷新
            </button>
          )}
          <button
            type="button"
            className={`${styles.floatBtn} ${styles.themeToggle}`}
            onClick={() => setDark((d) => !d)}
            aria-pressed={dark}
            aria-label={dark ? '切换到浅色模式' : '切换到深色模式'}
          >
            {dark ? '浅色' : '深色'}
          </button>
        </div>
          </>
        )}
        {viewMode === 'spec' ? (
          <CardSpecBoard />
        ) : (
          <BandGrid key={refreshSeed} cells={demoCells} mode="demo" equalSplit={embed} />
        )}
        {!embed && (
          <div className={styles.indicator}>
            {viewMode === 'spec' ? '卡片规范页' : `${cols}栅格`}
          </div>
        )}
      </div>
    </div>
    </TopicExpandProvider>
  );
}
