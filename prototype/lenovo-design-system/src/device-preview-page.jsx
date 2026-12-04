/* 真机预览 · 页面层（站点里的入口页）
 *
 * 只做一台虚拟设备：中间是唯一一块屏幕，顶部左边切三种尺寸，顶部右边切深浅模式。
 * 屏幕里挂的是 src/device-preview.jsx 的 InteractiveDevice（真实站点组件 + 屏栈跳转），
 * 因此「组件改 → 预览跟着改」；这一层不声明任何屏、任何组件、任何设计值。
 *
 * 对 device-preview.jsx 使用动态 import：那个模块 import 了 main.jsx 的组件，
 * 静态 import 会与 main.jsx 形成循环依赖，动态 import 把这步推迟到渲染时。
 */
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, Moon, ShieldAlert, Sun } from "lucide-react";
import { DEGRADED, DEVICE_CHROME, FRAMES, MOTION, normalizePool } from "./layout-rules.js";
import { detailGroupForScreen, SCREENS, STARTUP_PREVIEWS } from "./screens/index.js";
import { assetUrl } from "./asset-url.js";
import { applyThemeWithFade } from "./theme-transition.js";
import { ShellChipsTab, ShellChipsTabM } from "./shell-components.jsx";
import "./device-preview-page.css";

import { DeviceScreen, InteractiveDevice } from "./device-preview.jsx";
import { POPUP_CASES, PopupPreview } from "./popup-preview.jsx";
const InteractiveDeviceLive = InteractiveDevice;

const POOLS = [
  ["app", "/generated/device-preview/data/apps.json"],
  ["game", "/generated/device-preview/data/games.json"],
  /* 小游戏池与 #app-data 同源：generated/data/minigames.json（Figma 4343:27231）。 */
  ["minigame", "/generated/data/minigames.json"],
];
const THEMES = [
  ["light", "浅色", Sun],
  ["dark", "深色", Moon],
];
const DETAIL_PREVIEW_STATES = ["default", "notice", "liveLink", "below", "beside", "gift"];
const GIFT_PREVIEW_STATES = ["default", "claim-failed"];
const SEARCH_RESULT_PREVIEW_STATES = ["default", "screenshots", "games", "adx", "download-recommendation", "banner", "empty-feedback"];
const EMPTY_FEEDBACK_PREVIEW_STATES = ["empty-feedback", "empty-feedback-maintenance", "empty-feedback-sensitive"];
const SCREENSHOT_MEDIA_OPTIONS = [
  { label: "9:16 截图", orientation: "portrait" },
  { label: "16:9 截图", orientation: "landscape" },
  { label: "视频 + 16:9 截图", orientation: "landscape", video: true },
  { label: "视频 + 9:16 截图", orientation: "portrait", video: true },
];
const ADX_MEDIA_OPTIONS = [{ label: "无图" }, ...SCREENSHOT_MEDIA_OPTIONS];

/* 深链参数跟在页面 id 后面，只用来选初始状态：
   #device-preview?frame=pad-landscape&screen=study&theme=dark */
const readDeepLink = () => {
  if (typeof window === "undefined") return {};
  const query = window.location.hash.split("?")[1];
  if (!query) return {};
  return Object.fromEntries(new URLSearchParams(query));
};

const readJson = async (url) => {
  const response = await fetch(assetUrl(url), { cache: "no-cache" });
  if (!response.ok) throw new Error(url + " → HTTP " + response.status);
  return response.json();
};

/* 动效变量注入页面根节点：这份页面与屏渲染器共用 layout-rules.js 的同一份动效档位。
   弹窗预览不挂 device-preview.css，弹层动效全部依赖这些变量，
   因此六个档位与三条缓动都要给全 —— 少一个就会让整条 animation 声明失效。 */
const MOTION_VARS = {
  "--dp-motion-fast": MOTION.fast.duration + "ms",
  "--dp-motion-overlay": MOTION.overlay.duration + "ms",
  "--dp-motion-base": MOTION.base.duration + "ms",
  "--dp-motion-press": MOTION.press.duration + "ms",
  "--dp-ease-press": MOTION.press.easing,
  "--dp-motion-enter": MOTION.enter.duration + "ms",
  "--dp-motion-exit": MOTION.exit.duration + "ms",
  "--dp-motion-slow": MOTION.slow.duration + "ms",
  "--dp-ease-standard": MOTION.base.easing,
  "--dp-ease-enter": MOTION.enter.easing,
  "--dp-ease-exit": MOTION.exit.easing,
  /* 查看评论、更新详情与小编推荐详情共用 12dp 模糊。 */
  "--dp-scrim-blur-12": "12px",
};

/* 机身尺寸取 DEVICE_CHROME 的设计值（外框厚度 12 / 外圆角 Phone 52、Pad 32），
   再乘舞台缩放写进 CSS 变量。机身只是展示外壳，不占 design token，
   因此这里算出来的是展示尺寸而非设计值。 */
const readChrome = (frame) => {
  const bezel = DEVICE_CHROME.bezel;
  const radius = DEVICE_CHROME.radius[frame.kind];
  return {
    bezel,
    radius,
    screenRadius: Math.max(0, radius - bezel),
    outerWidth: frame.width + bezel * 2,
    outerHeight: frame.height + bezel * 2,
  };
};

/* 当前屏用到了哪些「站点暂缺」的槽位，用来在工具栏上给出待补提示。 */
const degradedSlotsFor = (screen) => {
  if (!screen) return [];
  const used = new Set([
    ...Object.keys(screen.shell || {}),
    ...(screen.bands || []).map((band) => band.type),
  ]);
  return Object.keys(DEGRADED).filter((key) => used.has(key));
};

export default function DevicePreviewPage({ popupPreview = false, showViewSwitch = false }) {
  /* 深链只在首帧读一次用于初始化；之后 hash 变化由下面的 hashchange 监听同步到 screenId。 */
  const deepLink = useMemo(readDeepLink, []);
  const [pool, setPool] = useState({ app: [], game: [], minigame: [] });
  const [error, setError] = useState(null);
  const [frameId, setFrameId] = useState(deepLink.frame || "phone");
  /* 沉浸式详情整页常驻暗色（屏内帧根节点锁 data-theme=dark），
     但顶部浮钮跟随系统主题，所以工具栏不再因为打开沉浸式详情而强制切成暗色。 */
  const [theme, setTheme] = useState(deepLink.theme === "dark" ? "dark" : "light");
  const [screenId, setScreenId] = useState(null);
  const [resourceFeedback, setResourceFeedback] = useState(null);
  useEffect(() => {
    if (!resourceFeedback?.open) return;
    const { phase } = resourceFeedback;
    const timer = setTimeout(() => {
      setResourceFeedback(phase === "loading"
        ? { phase: "fade-out", open: true }
        : phase === "fade-out" ? { phase: "success", open: true } : { phase, open: false });
    }, phase === "loading" ? 2500 : phase === "fade-out"
      ? (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : MOTION.fast.duration)
      : 1500);
    return () => clearTimeout(timer);
  }, [resourceFeedback]);
  const welcomePreviewRef = useRef(null);
  const [detailPreviewState, setDetailPreviewState] = useState("default");
  const [giftPreviewState, setGiftPreviewState] = useState("default");
  const [widgetPreviewState, setWidgetPreviewState] = useState(0);
  const [searchResultPreviewState, setSearchResultPreviewState] = useState("default");
  const [emptyFeedbackPreviewState, setEmptyFeedbackPreviewState] = useState("empty-feedback");
  /* screenId 的来源：null = 设备内自己切屏（不重置设备栈），
     有值 = 外部深链 / hash 换屏的目标屏（需要把设备栈切过去）。
     用 state 而非 ref，才能在外部换屏后触发一次重渲染把 prop 传下去。 */
  const [externalScreen, setExternalScreen] = useState(deepLink.screen || null);
  const [screenshotMediaIndex, setScreenshotMediaIndex] = useState(0);
  const [adxMediaIndex, setAdxMediaIndex] = useState(0);
  const detailNoticeDockRef = useRef(null);
  const closeDetailNotice = useCallback(() => {
    setDetailPreviewState("default");
    detailNoticeDockRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, []);
  /* 「我的」页分支状态：0 默认，1 无更新/无任务，2 CTA提示，3 未登录。 */
  const [mineBranch, setMineBranch] = useState(0);
  const [mineShelfFailures, setMineShelfFailures] = useState(null);
  const [historyEmpty, setHistoryEmpty] = useState(false);
  const [uninstallEmptyCase, setUninstallEmptyCase] = useState(null);
  const [downloadBranch, setDownloadBranch] = useState(0);
  const [popupId, setPopupId] = useState(() => POPUP_CASES.find((item) => item.id === deepLink.popup)?.id || POPUP_CASES[0].id);
  const [popupOpen, setPopupOpen] = useState(true);
  const popup = POPUP_CASES.find((item) => item.id === popupId);
  const closePopup = React.useCallback(() => {
    setPopupOpen(false);
  }, []);
  const [stage, setStage] = useState({ width: 0, height: 0 });
  const stageRef = useRef(null);

  /* 只预览模式（飞书链接）在真机预览 / 弹窗预览之间切换：
     真机预览的 hash 已随画板 / 屏 / 深浅同步，切走前存一份，切回来仍在同一状态。 */
  const deviceHashRef = useRef("#device-preview");
  const switchPreviewPage = (id) => {
    if (id === "popup-preview") {
      if (window.location.hash.startsWith("#device-preview")) {
        deviceHashRef.current = window.location.hash;
      }
      window.location.hash = "#popup-preview";
      return;
    }
    window.location.hash = deviceHashRef.current;
  };

  /* 主题只作用在机身这一层，渐显也挂在这一层，页面外壳不跟着变。 */
  const deviceRef = useRef(null);

  const frame = useMemo(
    () => FRAMES.find((item) => item.id === frameId) || FRAMES[0],
    [frameId],
  );
  const chrome = useMemo(() => readChrome(frame), [frame]);
  const nativePopup = popupPreview && popup.screen;
  const popupAvailable = !popup.padOnly || frame.kind === "pad";

  useEffect(() => {
    if (!nativePopup || !popupOpen || !popupAvailable || popup.privacyAction) return;
    const onKey = (event) => {
      if (event.key === "Escape" && !stageRef.current?.querySelector('.dp-uninstall-modal-card[aria-busy="true"]')) closePopup();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [nativePopup, popupOpen, popupAvailable, popup.privacyAction, closePopup]);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        /* 数据池某个地址取不到时不能当成「这个池本来就是空的」：深层链接或子目录部署
           一旦把 JSON 解析到不存在的目录，SPA 会回退成首页 HTML，response.json() 解析失败，
           以前被 catch 成 { apps: [] }，于是整台设备没有任何应用，也不会报错。 */
        const failures = [];
        const results = await Promise.all(
          POOLS.map(([, url]) =>
            readJson(url).catch((cause) => {
              failures.push(cause);
              return { apps: [] };
            }),
          ),
        );
        if (!alive) return;
        if (failures.length) {
          setError(failures.map((cause) => cause.message).join("；"));
          return;
        }
        setPool(
          Object.fromEntries(
            POOLS.map(([key], index) => {
              const payload = results[index] || {};
              /* apps/games 走 apps 字段；小游戏 JSON 走 records，与 #app-data 同源。 */
              const records = Array.isArray(payload.apps)
                ? payload.apps
                : Array.isArray(payload.records)
                  ? payload.records
                  : [];
              return [
                key,
                /* 字段归一与 Node 构建层共用同一份实现（layout-rules.js 的 normalizePool）。 */
                normalizePool(records.map((record) => !record.packageName && record.bundleId
                  // Apple 样本缺 Android 包名；用隔离的模拟包名串联预览状态。
                  ? { ...record, packageName: `preview.${record.bundleId}` }
                  : record)),
              ];
            }),
          ),
        );
      } catch (cause) {
        if (alive) setError(cause.message);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  /* 舞台高度扣除 CSS 为底部切换器预留的空间，让设备始终在一屏内放得下；
     尺寸写回时做同值判断，避免 ResizeObserver 与 setState 互相触发。 */
  useEffect(() => {
    const node = stageRef.current;
    if (!node) return undefined;
    const popupDock = node.querySelector(".popup-preview-dock");
    const measure = () => {
      if (popupDock) node.style.setProperty("--dpv-popup-dock-height", popupDock.getBoundingClientRect().height + "px");
      const width = node.clientWidth;
      const dockSpace = parseFloat(getComputedStyle(node).paddingBlockEnd);
      const height = Math.max(320, window.innerHeight - node.getBoundingClientRect().top - dockSpace);
      setStage((current) =>
        current.width === width && current.height === height ? current : { width, height },
      );
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    if (popupDock) observer.observe(popupDock);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [popupPreview]);

  /* 缩放：在舞台里放得下就 1:1，放不下就等比缩到刚好放得下。 */
  const scale = useMemo(() => {
    if (!stage.width || !stage.height) return 1;
    const fitted = Math.min(
      stage.width / chrome.outerWidth,
      stage.height / chrome.outerHeight,
    );
    return Math.max(0.24, Math.min(1, fitted));
  }, [stage, chrome]);

  const handleScreenChange = useCallback((id) => {
    /* 设备内自己切屏（探索 ↔ 精选等）只更新分支栏高亮，不回头重置设备栈。 */
    setExternalScreen(null);
    setScreenId(id);
    if (id !== "featured") setResourceFeedback(null);
    if (!detailGroupForScreen(id)) {
      setDetailPreviewState("default");
      setGiftPreviewState("default");
    }
  }, []);

  const currentScreen =
    SCREENS.find((item) => item.id === screenId) ||
    SCREENS.find((item) => item.id === "explore");
  const degraded = degradedSlotsFor(currentScreen);

  /* Pad 独有屏在 Phone 上回退到探索，避免小尺寸下落到空屏。
     screenId 来自深链首帧或 hashchange 同步，优先于首帧 deepLink。 */
  const initialScreen = useMemo(() => {
    const wantedId = screenId || deepLink.screen;
    const wanted = SCREENS.find((item) => item.id === wantedId);
    if (wanted && (!wanted.padOnly || frame.kind === "pad")) return wanted.id;
    return "explore";
  }, [screenId, deepLink.screen, frame.kind]);

  /* 深链原先只在初次渲染读一次：在设备里换过屏之后刷新（改代码触发整页重载同理），
     URL 还是打开时那个屏，人明明刚看过探索、刷新后却停在游戏屏，表现就是「探索频道又没了」。
     这里把当前屏 / 画板 / 主题写回 hash；replaceState 不触发 hashchange，也不新增历史记录。 */
  const activeScreenId = screenId || initialScreen;
  const uninstallEmptyFilter = uninstallEmptyCase ?? (mineBranch === 6 ? 1 : null);
  const showUninstallEmptyDock = !popupPreview && activeScreenId === "uninstall" && uninstallEmptyFilter !== null;
  const isAdxPreview = searchResultPreviewState === "adx";
  const isEmptyFeedbackPreview = EMPTY_FEEDBACK_PREVIEW_STATES.includes(searchResultPreviewState);
  const showResultMediaDock = !popupPreview && activeScreenId === "search-result"
    && frame.kind === "phone" && (isAdxPreview || searchResultPreviewState === "screenshots");
  const showResultSubDock = showResultMediaDock || (!popupPreview && activeScreenId === "search-result" && isEmptyFeedbackPreview);
  const adxMedia = ADX_MEDIA_OPTIONS[adxMediaIndex];
  /* 欢迎页分支栏在启动页（welcome / welcome-return / welcome-basic）与一级「进入态」屏出现；
     精选页复用同一支分支栏，末位换成「资源加载态」。
     每个屏最多一支分支栏：搜索结果 / 卸载 / 桌面小部件各有专属 dock，
     因此这些屏要排除在欢迎 dock 之外，否则会叠成两支。 */
  const screensWithOwnDock = new Set([
    "search-result",
    "uninstall",
    "desktop-widgets",
  ]);
  const showWelcomePreviewDock = !popupPreview
    && !screensWithOwnDock.has(activeScreenId)
    && !detailGroupForScreen(activeScreenId)
    && (
      STARTUP_PREVIEWS.includes(activeScreenId)
      || SCREENS.some((screen) => screen.id === activeScreenId && screen.nav === "home")
    );
  const showDetailPreviewDock = !popupPreview && Boolean(detailGroupForScreen(activeScreenId));
  const showGiftPreviewDock = showDetailPreviewDock && detailPreviewState === "gift";
  const showWidgetPreviewDock = !popupPreview && activeScreenId === "desktop-widgets" && frame.kind === "pad";
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (popupPreview) {
      const params = new URLSearchParams({ frame: frameId, popup: popupId, theme });
      window.history.replaceState(null, "", `#popup-preview?${params.toString()}`);
      return;
    }
    if (!window.location.hash.startsWith("#device-preview")) return;
    const params = new URLSearchParams(window.location.hash.split("?")[1] || "");
    params.set("frame", frameId);
    params.set("screen", activeScreenId);
    params.set("theme", theme);
    const next = `#device-preview?${params.toString()}`;
    if (window.location.hash !== next) window.history.replaceState(null, "", next);
  }, [activeScreenId, frameId, theme, popupPreview, popupId]);

  /* 外部改 hash 换屏（深链、分享链接、浏览器前进后退）时同步 screenId。
     上面的 effect 只单向把状态写回 hash 且用 replaceState 不触发 hashchange，
     所以这里不会自激。没有这一步时 hash 已是新屏、设备里仍停在旧屏，
     底部 dock 与设备内容对不上，两支分支栏会叠在一起。 */
  useEffect(() => {
    if (popupPreview) return undefined;
    const onHash = () => {
      if (!window.location.hash.startsWith("#device-preview")) return;
      const params = new URLSearchParams(window.location.hash.split("?")[1] || "");
      const wanted = params.get("screen");
      if (wanted && wanted !== activeScreenId && SCREENS.some((s) => s.id === wanted)) {
        setExternalScreen(wanted);
        setScreenId(wanted);
      }
    };
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [popupPreview, activeScreenId]);

  if (error) {
    return (
      <div className="dpv-page" style={MOTION_VARS}>
        <p className="dpv-hint">
          真机预览数据还没生成（{error}）。先运行 <code>npm run build:preview:data</code>，再刷新本页。
        </p>
      </div>
    );
  }

  return (
    <div className="dpv-page" style={MOTION_VARS}>
      <div className="dpv-toolbar">
        {showViewSwitch && (
          <div className="dpv-switch" role="tablist" aria-label="预览类型">
            {[["device-preview", "真机预览"], ["popup-preview", "弹窗预览"]].map(([id, label]) => (
              <button
                type="button"
                role="tab"
                aria-selected={popupPreview === (id === "popup-preview")}
                className={
                  popupPreview === (id === "popup-preview")
                    ? "dpv-switch-item is-active"
                    : "dpv-switch-item"
                }
                key={id}
                onClick={() => switchPreviewPage(id)}
              >
                {label}
              </button>
            ))}
          </div>
        )}
        <div className="dpv-switch" role="tablist" aria-label="设备尺寸">
          {FRAMES.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={item.id === frame.id}
              className={item.id === frame.id ? "dpv-switch-item is-active" : "dpv-switch-item"}
              key={item.id}
              onClick={() => setFrameId(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="dpv-switch" role="tablist" aria-label="深浅模式">
          {THEMES.map(([id, label, Icon]) => (
            <button
              type="button"
              role="tab"
              aria-selected={id === theme}
              className={id === theme ? "dpv-switch-item is-active" : "dpv-switch-item"}
              key={id}
              onClick={() =>
                applyThemeWithFade(deviceRef.current, () => setTheme(id))
              }
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      </div>

      {!popupPreview && degraded.length > 0 && (
        <details className="dpv-note">
          <summary>
            <ShieldAlert size={14} />
            本站暂缺组件 {degraded.length} 项 · 后续会补充
          </summary>
          <ul>
            {degraded.map((type) => (
              <li key={type}>
                <em>{type}</em>
                {DEGRADED[type].note}
              </li>
            ))}
          </ul>
        </details>
      )}

      <div className="dpv-stage" data-result-media-dock={showResultSubDock || showUninstallEmptyDock || undefined}
        data-gift-preview-dock={showGiftPreviewDock || undefined} ref={stageRef}>
        <div
          className="dpv-device"
          ref={deviceRef}
          data-kind={frame.kind}
          data-theme={theme}
          data-popup-preview={popupPreview || undefined}
          style={{
            "--dpv-outer-width": chrome.outerWidth * scale + "px",
            "--dpv-outer-height": chrome.outerHeight * scale + "px",
            "--dpv-bezel": chrome.bezel * scale + "px",
            "--dpv-radius": chrome.radius * scale + "px",
            "--dpv-screen-radius": chrome.screenRadius * scale + "px",
          }}
        >
          <div
            className="dpv-viewport"
            style={{
              width: frame.width * scale + "px",
              height: frame.height * scale + "px",
            }}
          >
            <div
              className="dpv-screen"
              style={{
                width: frame.width + "px",
                height: frame.height + "px",
                transform: "scale(" + scale + ")",
              }}
            >
              <Suspense
                fallback={
                  <p className="dpv-hint">
                    <Loader2 size={16} /> 正在挂载交互视图…
                  </p>
                }
              >
                {nativePopup ? (
                  <DeviceScreen
                    key={popupId + frame.id}
                    screen={SCREENS.find((item) => item.id === popup.screen)}
                    frameId={frame.id}
                    pool={pool}
                    theme={theme}
                    previewPopup={popupOpen && popupAvailable ? popup : undefined}
                    onClosePreviewPopup={closePopup}
                  />
                ) : popupPreview ? <>
                  <div inert={popupOpen}>
                    <DeviceScreen screen={SCREENS.find((item) => item.id === "featured")} frameId={frame.id} pool={pool} theme={theme} />
                  </div>
                  {popupOpen && <PopupPreview key={popupId + frame.id} popup={popup} kind={frame.kind} frameId={frame.id} theme={theme} onClose={closePopup} />}
                </> : <InteractiveDeviceLive
                  welcomePreviewRef={welcomePreviewRef}
                  resourceFeedback={resourceFeedback}
                  frameId={frame.id}
                  pool={pool}
                  theme={theme}
                  startScreen={initialScreen}
                  resetStackTo={externalScreen}
                  onScreenChange={handleScreenChange}
                  searchResultPreviewState={searchResultPreviewState}
                  widgetPreview4x2={showWidgetPreviewDock && widgetPreviewState === 1}
                  screenshotMedia={SCREENSHOT_MEDIA_OPTIONS[screenshotMediaIndex]}
                  adxMedia={adxMedia.orientation ? adxMedia : undefined}
                  mineBranch={mineBranch}
                  mineShelfFailures={mineShelfFailures}
                  onRetryMineShelf={(shelf) => setMineShelfFailures((current) => current && { ...current, [shelf]: false })}
                  downloadBranch={downloadBranch}
                  historyEmpty={historyEmpty}
                  uninstallEmptyFilter={uninstallEmptyFilter}
                  onDownloadBranchChange={setDownloadBranch}
                  detailNoticeOpen={showDetailPreviewDock && detailPreviewState === "notice"}
                  liveLinkPreview={showDetailPreviewDock && detailPreviewState === "liveLink"}
                  giftPreview={showGiftPreviewDock}
                  giftPreviewState={giftPreviewState}
                  appInfoPreview={showDetailPreviewDock && ["beside", "below"].includes(detailPreviewState) ? detailPreviewState : undefined}
                  onCloseDetailNotice={closeDetailNotice}
                />}
              </Suspense>
            </div>
          </div>
        </div>
        {popupPreview && (
          <div className="dpv-branch-dock popup-preview-dock">
            <ShellChipsTabM
              items={POPUP_CASES.map((item) => item.label + (item.padOnly ? "（仅Pad）" : ""))}
              active={POPUP_CASES.findIndex((item) => item.id === popupId)}
              onChange={(index) => {
                setPopupId(POPUP_CASES[index].id);
                setPopupOpen(true);
              }}
            />
          </div>
        )}
        {popupPreview && !popupAvailable && (
          <p className="dpv-hint" role="status">此场景在 Phone 上原位展开，弹窗仅在 Pad 横竖屏展示。</p>
        )}
        {!popupPreview && activeScreenId === "search-result" && (
          <div className="dpv-branch-dock dpv-search-result-dock" data-result-media-dock={showResultSubDock || undefined}>
            <ShellChipsTabM
              items={["默认状态", "应用截图", "秒玩、游戏预约", "ADX", "下载推荐", "Banner", "缺省反馈"]}
              active={SEARCH_RESULT_PREVIEW_STATES.indexOf(isEmptyFeedbackPreview ? "empty-feedback" : searchResultPreviewState)}
              onChange={(index) => setSearchResultPreviewState(SEARCH_RESULT_PREVIEW_STATES[index] === "empty-feedback" ? emptyFeedbackPreviewState : SEARCH_RESULT_PREVIEW_STATES[index])}
            />
            {isEmptyFeedbackPreview && <ShellChipsTabM
                items={["普通未找到", "暂停维护", "敏感应用"]}
                active={EMPTY_FEEDBACK_PREVIEW_STATES.indexOf(searchResultPreviewState)}
                onChange={(index) => {
                  const next = EMPTY_FEEDBACK_PREVIEW_STATES[index];
                  setEmptyFeedbackPreviewState(next);
                  setSearchResultPreviewState(next);
                }}
            />}
            {showResultMediaDock && <ShellChipsTabM
              items={(isAdxPreview ? ADX_MEDIA_OPTIONS : SCREENSHOT_MEDIA_OPTIONS).map(({ label }) => label)}
              active={isAdxPreview ? adxMediaIndex : screenshotMediaIndex}
              onChange={isAdxPreview ? setAdxMediaIndex : setScreenshotMediaIndex}
            />}
          </div>
        )}
        {showWidgetPreviewDock && (
          <div className="dpv-branch-dock">
            <ShellChipsTabM items={["默认状态", "4×2"]} active={widgetPreviewState} onChange={setWidgetPreviewState} />
          </div>
        )}
        {showDetailPreviewDock && (
          <div className="dpv-branch-dock" data-detail-preview-dock
            data-gift-preview-dock={showGiftPreviewDock || undefined} ref={detailNoticeDockRef}>
            <ShellChipsTabM
              items={["默认状态", "新功能提醒", "LiveLink", "应用描述末行空间不足", "应用描述末行空间足够", "礼包"]}
              active={DETAIL_PREVIEW_STATES.indexOf(detailPreviewState)}
              onChange={(index) => {
                const next = DETAIL_PREVIEW_STATES[index];
                setDetailPreviewState(next);
                if (next !== "gift") setGiftPreviewState("default");
              }}
            />
            {showGiftPreviewDock && (
              <div role="group" aria-label="礼包预览状态">
                <ShellChipsTabM items={["默认状态", "领取失败"]}
                  active={GIFT_PREVIEW_STATES.indexOf(giftPreviewState)}
                  onChange={(index) => setGiftPreviewState(GIFT_PREVIEW_STATES[index])} />
              </div>
            )}
          </div>
        )}
        {showWelcomePreviewDock && (
          <div className="dpv-branch-dock">
            <ShellChipsTabM
              items={activeScreenId === "featured"
                ? ["默认状态", "装机必备", "好久不见", "资源加载态"]
                : ["默认状态", "装机必备", "好久不见", "基础模式"]}
              active={activeScreenId === "featured" && resourceFeedback?.open ? 3 : STARTUP_PREVIEWS.indexOf(activeScreenId) + 1}
              onChange={(index) => {
                if (activeScreenId === "featured" && index === 3) {
                  setResourceFeedback((current) => current?.open ? current : { phase: "loading", open: true });
                } else {
                  setResourceFeedback((current) => current?.open ? { ...current, open: false } : current);
                  welcomePreviewRef.current?.select(STARTUP_PREVIEWS[index - 1]);
                }
              }}
            />
          </div>
        )}
        {!popupPreview && activeScreenId === "install-history" && (
          <div className="dpv-branch-dock">
            <ShellChipsTabM items={["默认状态", "缺省状态"]}
              active={Number(historyEmpty)} onChange={(index) => setHistoryEmpty(index === 1)} />
          </div>
        )}
        {!popupPreview && activeScreenId === "uninstall" && (
          <div className="dpv-branch-dock" data-result-media-dock={showUninstallEmptyDock || undefined}>
            <ShellChipsTabM
              items={["默认状态", "缺省状态", "可用空间低"]}
              active={uninstallEmptyFilter !== null ? 1 : mineBranch === 7 ? 2 : 0}
              onChange={(index) => {
                setUninstallEmptyCase(index === 1 ? (uninstallEmptyFilter ?? 0) : null);
                if (index === 2) setMineBranch(7);
                else if (mineBranch === 6 || mineBranch === 7) setMineBranch(0);
              }}
            />
            {showUninstallEmptyDock && <ShellChipsTabM
              items={["全部缺省", "不常用缺省", "占用超过1GB缺省"]}
              active={uninstallEmptyFilter}
              onChange={setUninstallEmptyCase}
            />}
          </div>
        )}
        {/* 页面分支状态切换器，居中放置在机身下方；CTA提示仅用于待更新页。 */}
        {!popupPreview && (activeScreenId === "mine" || activeScreenId === "downloads" || activeScreenId === "updates") && (
          <div className="dpv-branch-dock">
            <ShellChipsTabM
              items={activeScreenId === "downloads" ? ["默认状态", "多个任务", "无任务", "下载异常"] : activeScreenId === "mine" ? ["默认状态", "无更新/无任务", "未登录", "新消息", "发现新版本", "无可清理应用", "可用空间低", "数据获取失败"] : ["默认状态", "无更新/无任务", "CTA提示", "下载异常"]}
              active={activeScreenId === "downloads" ? downloadBranch : activeScreenId === "mine" ? (mineShelfFailures ? 7 : Math.max(0, [0, 1, 3, 4, 5, 6, 7].indexOf(mineBranch))) : mineBranch === 8 ? 3 : mineBranch > 2 ? 0 : mineBranch}
              onChange={activeScreenId === "downloads" ? setDownloadBranch : (branch) => {
                if (activeScreenId === "mine" && branch === 7) {
                  setMineShelfFailures({ iconShelf: true, wallpaperShelf: true });
                  return;
                }
                if (activeScreenId === "mine" && mineShelfFailures) {
                  setMineShelfFailures(null);
                  if (branch === 0 && mineBranch === 0) return;
                }
                setMineBranch(activeScreenId === "mine" ? [0, 1, 3, 4, 5, 6, 7][branch] : branch === 3 ? 8 : branch);
                setDownloadBranch(branch === 1 ? 2 : 0);
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
