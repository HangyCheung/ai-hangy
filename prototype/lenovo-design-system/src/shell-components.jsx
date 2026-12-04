/* 真机预览 · 壳层组件（站点组件的唯一实现）
 *
 * 这里放的是真机预览用到的「站点壳层组件」：状态栏 / 标题栏 / 频道 Tab / 分段 Tab /
 * 底部导航 / 底部操作条。DOM 结构、类名、取值全部照抄站点组件的交付 Demo
 * （scripts/build-tokens.mjs 里对应的 *DemoCss 与 *DemoScript），
 * 样式由 src/shell-components.css 提供 —— 组件一改，这里跟着改，真机预览跟着改。
 *
 * 约束：
 *   1. 不新增类名、不改组件取值；容器定位留给 device-preview.css 的 .dp-* 处理。
 *   2. 图标一律用站点自己的 SVG 资源（/icons/figma/*），不用图标库另画一套。
 *   3. 模块顶层不访问 document / window（构建期走 Node SSR）。
 */
import React from "react";
import "./shell-components.css";
import "./segmented-tab-fit.css";
import { observeSegmentedTabFit } from "./segmented-tab-fit.js";
import { assetUrl } from "./asset-url.js";

const icon = (file) => assetUrl("/icons/figma/" + file);

/* 标题栏的五个变体（与组件交付 Demo 的「搜索栏 / 默认栏 / 标题栏 / 详情栏 / 专题栏」一一对应）。
   标题栏与详情栏共用「返回 + 居中标题 + 右侧图标组」这一套 DOM，
   差别只在右侧第二个图标：标题栏是搜索、详情栏是更多。 */
export const TITLE_BAR_VARIANTS = ["search", "default", "title", "detail", "topic"];

/* 变体自带的右侧图标组；屏数据可以只挑其中一部分（例如「我的」只有更多）。 */
const TITLE_BAR_ICONS = {
  search: ["search", "download"],
  default: ["download"],
  title: ["search", "download"],
  detail: ["download", "more"],
  topic: ["external", "close"],
};

export const titleBarIconsFor = (variant) => TITLE_BAR_ICONS[variant] || [];

/* 屏数据里的语义 → 组件变体。屏数据只说「这一屏有没有搜索框、有没有返回、要哪些图标」，
   由这里决定落成哪个变体；专题栏没有搜索 / 返回语义，必须由屏数据显式写 variant: "topic"。 */
export const titleBarVariantFor = (config = {}) => {
  const { back, search, icons, title } = config;
  if (config.variant === "topic") return "topic";
  if (search && back) return "search";
  if (search) return "default";
  /* 只有右侧图标组、没有返回也没有居中标题（「我的」这类个人页）。 */
  if (!title && back !== true) return "actions";
  if ((icons || []).includes("more")) return "detail";
  return "title";
};

/* ---------- 状态栏（system · Status Bar 360 × 30） ----------
 * 画法照 Figma 组件 1191:114565 里的 Status Bar（187:12513）：左侧时间，
 * 右侧 wifi / cellular / 竖向 battery 三个图标。图标用该组件的官方导出 SVG
 * （public/icons/figma/status-bar/），走 mask 取 currentColor，不再手工画形状。 */

const STATUS_BAR_ICONS = ["ic_wifi_filled.svg", "ic_cellular_filled.svg", "ic_battery_vertical_filled.svg"];

export function ShellStatusBar({ kind = "phone", time = "9:41" }) {
  return (
    <div
      className={kind === "pad" ? "system-demo-status-bar pad" : "system-demo-status-bar"}
      data-slot="statusBar"
    >
      <span>{time}</span>
      <span className="system-demo-status-indicators" aria-hidden="true">
        {STATUS_BAR_ICONS.map((file) => (
          <i
            key={file}
            className="system-demo-status-icon"
            style={{ "--icon-url": 'url("' + icon("status-bar/" + file) + '")' }}
          />
        ))}
      </span>
    </div>
  );
}

/* ---------- 标题栏（title-bar-secondary） ---------- */

/* 标题栏/浮层图标原稿都是单色 SVG（内部写死 black），统一走 mask + currentColor，
   颜色由外层按钮的 token 决定；默认 ic_search_outline / ic_download_outline 均为 text-1。 */
const TitleBarIcon = ({ file, className = "" }) => (
  <i
    className={"titlebar-demo-icon " + className}
    style={{ "--icon-url": 'url("' + icon(file) + '")' }}
    aria-hidden="true"
  />
);

/* 按压态用 pointer 事件驱动，不靠 CSS :active —— 触摸设备上 :active 不可靠，
   真机上按下去会没有任何反馈。关闭浮钮是独立按钮（不在可滚动行里），
   按下即点亮；移动超过 8dp 立即撤销，避免手指滑动误触。 */
const PRESS_CANCEL_DISTANCE = 8;

export const usePointerPress = () => {
  const [pressed, setPressed] = React.useState(false);
  const start = React.useRef(null);
  const cancel = () => {
    start.current = null;
    setPressed(false);
  };
  const begin = (event) => {
    start.current = { x: event.clientX, y: event.clientY };
    setPressed(true);
  };
  const move = (event) => {
    if (!start.current) return;
    if (
      Math.abs(event.clientX - start.current.x) > PRESS_CANCEL_DISTANCE
      || Math.abs(event.clientY - start.current.y) > PRESS_CANCEL_DISTANCE
    ) cancel();
  };
  return {
    pressed,
    handlers: {
      onPointerDown: begin,
      onPointerMove: move,
      onPointerUp: cancel,
      onPointerCancel: cancel,
      onPointerLeave: cancel,
    },
  };
};

const TitleBarButton = ({ file, label, onClick, iconClassName = "" }) => {
  const { pressed, handlers } = usePointerPress();
  return (
    <button
      className={`titlebar-demo-floating${pressed ? " is-pressed" : ""}`}
      type="button"
      aria-label={label}
      onClick={onClick}
      {...handlers}
    >
      <TitleBarIcon file={file} className={iconClassName} />
    </button>
  );
};

/* TitleBarSecondary · V05（专题栏）的右侧动作组：外链 + 关闭。
   详情浮层等需要把这一栏叠在内容上的地方直接复用它，避免另写一套按钮。 */
export const TitleBarTopicActions = ({ onExternal, onClose, className = "" }) => (
  <div className={("titlebar-demo-actions " + className).trim()}>
    <TitleBarButton file="ic_external-link_outline.svg" label="在浏览器打开" onClick={onExternal} />
    <TitleBarButton file="ic_close_outline.svg" label="关闭" onClick={onClose} />
  </div>
);

/* 搜索引导词：默认态在三个词之间上下轮播；一旦有输入词就只显示输入词，不再轮播。
   两个机型共用这一份文案与节奏，避免 Phone 有、Pad 空。 */
export const SEARCH_PLACEHOLDERS = ["腾讯元宝", "天气", "小说"];
const SEARCH_PLACEHOLDER_INTERVAL = 3000;

const SearchPlaceholder = ({ query, className = "" }) => {
  const fixed = Boolean(query);
  const [index, setIndex] = React.useState(0);

  React.useEffect(() => {
    if (fixed) return undefined;
    const timer = window.setInterval(() => {
      setIndex((value) => (value + 1) % SEARCH_PLACEHOLDERS.length);
    }, SEARCH_PLACEHOLDER_INTERVAL);
    return () => window.clearInterval(timer);
  }, [fixed]);

  const text = fixed ? query : SEARCH_PLACEHOLDERS[index];
  return (
    <span
      className={("search-placeholder " + className + (fixed ? " is-fixed" : "")).trim()}
      key={text + "-" + index}
    >
      {text}
    </span>
  );
};

/* 顶栏搜索框：频道入口仍是整条可点的搜索栏；搜索三态在同一条壳层中使用
   真实 input（光标、输入法、清除都走原生输入行为），宽度不变。 */
const TitleBarSearch = ({
  query = "",
  onClick,
  editable = false,
  active = false,
  onChange,
  onSubmit,
  onClear,
}) => {
  const inputRef = React.useRef(null);

  React.useEffect(() => {
    if (!editable || !active) return;
    const node = inputRef.current;
    if (!node) return;
    node.focus();
    const end = node.value.length;
    node.setSelectionRange?.(end, end);
  }, [editable, active]);

  if (!editable) {
    return (
      <button className="titlebar-demo-search" type="button" onClick={onClick} aria-label="搜索">
        <span className="titlebar-demo-search-slot">
          {/* SVG 原稿内部是写死的黑色，用 mask 取 currentColor 才会跟随深浅色变量。 */}
          <TitleBarIcon file="ic_search_outline.svg" className="titlebar-demo-search-glyph" />
        </span>
        <span className="titlebar-demo-search-text">
          <SearchPlaceholder query={query} />
        </span>
      </button>
    );
  }

  return (
    <span className={"titlebar-demo-search is-active" + (!active ? " has-submitted-value" : "")} role="search" aria-label="搜索" onClick={onClick}>
      <input
        ref={inputRef}
        className="search-demo-input"
        type="search"
        aria-label="搜索应用、游戏"
        placeholder={SEARCH_PLACEHOLDERS[0]}
        value={query}
        readOnly={!active}
        onChange={(event) => onChange?.(event.target.value)}
        onKeyDown={(event) => {
          if (event.key !== "Enter" || event.nativeEvent?.isComposing) return;
          event.preventDefault();
          onSubmit?.(event.currentTarget.value);
        }}
        autoComplete="off"
      />
      {onClear && query && (
        <button
          className="search-demo-field-clear"
          type="button"
          aria-label="清除搜索"
          onClick={(event) => {
            event.stopPropagation();
            onClear?.();
            inputRef.current?.focus();
          }}
        >
          <span
            className="search-demo-field-clear-glyph"
            style={{ "--icon-url": 'url("' + icon("ic_close-circle_filled.svg") + '")' }}
            aria-hidden="true"
          />
        </button>
      )}
    </span>
  );
};

/* Pad 顶栏的展开态搜索框：有二级 Tab 的频道顶栏与没有二级导航的页面（秒玩）共用同一份。
   宽度由 .search-demo-field 固定，不随剩余空间拉伸，保证各频道顶栏的搜索框同宽。
   editable 只在 Pad 横屏搜索浮窗里打开：点字段先进入输入态（active1），
   此时字段本体换成真实 input，光标 / 输入法 / 清除按钮都走原生输入行为；
   没有用户输入时不提前跳转任何页面。 */
const PadTitleBarSearch = ({
  query = "",
  onSearch,
  onClear,
  editable = false,
  active = false,
  onChange,
  onSubmit,
}) => {
  const inputRef = React.useRef(null);
  const hasValue = Boolean(query);

  /* 进入输入态后把焦点和光标放到已有文本末尾：卸载 button 换成 input 时，
     autoFocus 之外再显式 focus 一次，避免点击事件结束后焦点被外层抢走。 */
  React.useEffect(() => {
    if (!editable || !active) return;
    const node = inputRef.current;
    if (!node) return;
    node.focus();
    const end = node.value.length;
    node.setSelectionRange?.(end, end);
  }, [editable, active]);

  const fieldClass = [
    "search-demo-field",
    editable && active ? "active1" : "resting",
    hasValue ? "has-value" : "",
  ].filter(Boolean).join(" ");

  const handleKeyDown = (event) => {
    if (event.key !== "Enter" || event.nativeEvent?.isComposing) return;
    event.preventDefault();
    onSubmit?.(event.currentTarget.value);
  };

  return (
    <span className="search-demo-field-slot">
      <span
        className={fieldClass}
        role={editable && active ? undefined : "button"}
        tabIndex={editable && active ? undefined : 0}
        aria-label="搜索"
        /* 点搜索框（含输入态下的字段区）= 进入输入态并唤起键盘；
           收起键盘不在这里，而是点「键盘 + 搜索浮窗之外的热区」。 */
        onClick={onSearch || undefined}
        onKeyDown={editable && active ? undefined : (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            onSearch?.();
          }
        }}
      >
        <span className="search-demo-icon">
          <span
            className="search-demo-glyph search"
            style={{ "--icon-url": 'url("' + icon("ic_search_outline.svg") + '")' }}
            aria-hidden="true"
          />
        </span>
        <span className="search-demo-content">
          {editable && active ? (
            <input
              ref={inputRef}
              className="search-demo-input"
              type="search"
              aria-label="搜索应用、游戏"
              placeholder={SEARCH_PLACEHOLDERS[0]}
              value={query}
              onChange={(event) => onChange?.(event.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              autoFocus
            />
          ) : (
            <span className="search-demo-value">
              <SearchPlaceholder query={query} />
            </span>
          )}
        </span>
      </span>
      {/* 清除按钮只在「已经进入输入态且有内容」时出现，属于组件 value 态的 close-circle；
          放在字段外层，避免把 button 套进 input。 */}
      {onClear && hasValue && (
        <button
          className="search-demo-field-clear"
          type="button"
          aria-label="清除搜索"
          onClick={() => {
            onClear?.();
            /* 清除后焦点留在输入框里，用户可以接着输入，不用再点一次字段。 */
            inputRef.current?.focus();
          }}
        >
          <span
            className="search-demo-field-clear-glyph"
            style={{ "--icon-url": 'url("' + icon("ic_close-circle_filled.svg") + '")' }}
            aria-hidden="true"
          />
        </button>
      )}
    </span>
  );
};

/* 右侧图标：组件自带的 ButtonFloating + Icon，图标资源用站点自己的 SVG。
   屏数据只填「要哪些图标」，这里负责落成哪一个 SVG。 */
const TITLE_BAR_ICON_BUTTONS = {
  search: { file: "ic_search_outline.svg", label: "搜索" },
  download: { file: "ic_download_outline.svg", label: "下载" },
  more: { file: "ic_more-horizontal_outline.svg", label: "更多" },
  "app-menu": { file: "ic_app-menu_outline.svg", label: "菜单" },
  settings: { file: "ic_settings_outline.svg", label: "设置" },
  external: { file: "ic_external-link_outline.svg", label: "在浏览器打开" },
  close: { file: "ic_close_outline.svg", label: "关闭" },
};

export function ShellTitleBar({
  variant = "default",
  kind = "phone",
  title,
  padTitle,
  padCenteredSearch = false,
  query,
  back = true,
  icons,
  onBack,
  onSearch,
  onDownload,
  onMore,
  onExternal,
  onClose,
  searchFlow = false,
  searchTabs,
  searchEditable = false,
  searchActive = false,
  onSearchChange,
  onSearchSubmit,
  onClear,
  padFixedSearch = false,
  padSearchFixed = false,
  /* 顶部浮钮跟随系统主题：只给左右两颗浮钮容器打标记，居中标题仍跟随外层。
     沉浸式详情整页常驻暗色，但浮钮按设计要跟系统走，由这个开关单独放开。 */
  floatingSystemTheme = false,
}) {
  const pad = kind === "pad" ? " pad" : "";
  const handlers = { onBack, onSearch, onDownload, onMore, onClose };

  // 搜索三态复用现有 SearchField 和 ButtonFloating，只调整页面层编排。
  if (searchFlow) {
    const showVoice = searchActive && !query;
    return (
      <div className={"titlebar-demo-row titlebar-search-flow" + pad + (searchTabs ? " has-search-tabs" : "") + (padFixedSearch ? " pad-search-result" : "")} data-slot="titleBar">
        {searchTabs && <ShellChannelTabs {...searchTabs} />}
        {padFixedSearch && <strong className="titlebar-demo-pad-title">{title}</strong>}
        {kind === "pad" && !searchTabs && padTitle && <strong className="titlebar-demo-pad-title">{padTitle}</strong>}
        <TitleBarSearch
          query={query}
          onClick={onSearch}
          editable
          active={searchActive}
          onChange={onSearchChange}
          onSubmit={onSearchSubmit}
          onClear={onClear}
        />
        {!padFixedSearch && <TitleBarButton
          file={showVoice ? "ic_voice_outline.svg" : "ic_search_outline.svg"}
          iconClassName={showVoice ? "titlebar-demo-voice-glyph" : ""}
          label={showVoice ? "语音输入" : "搜索"}
          onClick={showVoice ? undefined : () => onSearchSubmit?.(query)}
        />}
        <TitleBarButton file="ic_close_outline.svg" label="关闭" onClick={onBack} />
      </div>
    );
  }

  /* Pad 固定宽度顶栏：左侧留空、右侧搜索框 + 关闭按钮成组。
     结果页（padFixedSearch）沿用横屏输出页的 344 搜索框；
     搜索页（padSearchFixed）横屏与竖屏都用 344；展开动画只在 Pad 横屏播放。 */
  if (kind === "pad" && (padFixedSearch || padSearchFixed)) {
    return (
      <div className={"titlebar-demo-row pad pad-fixed-search" + (padTitle ? " has-title" : "")} data-slot="titleBar">
        {padTitle ? <strong className="titlebar-demo-pad-title">{padTitle}</strong> : null}
        <span className="titlebar-demo-actions">
          <PadTitleBarSearch
            query={query}
            onSearch={onSearch}
            onClear={onClear}
            editable={searchEditable}
            active={searchActive}
            onChange={onSearchChange}
            onSubmit={onSearchSubmit}
          />
          <TitleBarButton
            file="ic_close_outline.svg"
            label="关闭"
            onClick={onBack}
          />
        </span>
      </div>
    );
  }

  if (variant === "topic") {
    /* 专题栏：只有右侧「外链 + 关闭」，没有搜索框、返回和居中标题。 */
    return (
      <div className={"titlebar-demo-row actions-only" + pad} data-slot="titleBar">
        <TitleBarTopicActions onExternal={onExternal} onClose={onBack} />
      </div>
    );
  }

  if (variant === "actions") {
    /* 「我的」这类个人页：左端留白，右侧浮动图标组（组件自带的 ButtonFloating + Icon）。 */
    const keys = icons || TITLE_BAR_ICONS.title;
    return (
      <div className={"titlebar-demo-row actions-only" + pad} data-slot="titleBar">
        <div className="titlebar-demo-actions">
          {keys.map((key) => (
            <TitleBarButton
              key={key}
              file={TITLE_BAR_ICON_BUTTONS[key].file}
              label={TITLE_BAR_ICON_BUTTONS[key].label}
              onClick={
                key === "settings"
                  ? onMore
                  : handlers["on" + key.charAt(0).toUpperCase() + key.slice(1)]
              }
            />
          ))}
        </div>
      </div>
    );
  }

  if (variant === "search" || variant === "default") {
    /* 搜索栏 / 默认栏：搜索框 + 一颗图标（搜索栏是关闭、默认栏是下载）。 */
    const tail =
      variant === "search"
        ? { file: "ic_close_outline.svg", label: "关闭", onClick: onBack }
        : { file: "ic_download_outline.svg", label: "下载", onClick: onDownload };
    /* Pad 上没有二级导航的一级页（秒玩）：左侧放页面标题，右侧搜索框保持固定宽度，
       与有 Tab 的频道顶栏里的展开态搜索框同宽，不再把搜索框拉满整行。
       padTitle 只由一级频道显式声明；二级页（搜索 / 详情 / 设置等）不传，
       仍走下面的原有搜索栏，不受这条规则影响。Phone 也不受影响。 */
    if (kind === "pad" && padTitle) {
      return (
        <div className={"titlebar-demo-row" + pad + " has-title"} data-slot="titleBar">
          <strong className="titlebar-demo-pad-title">{padTitle}</strong>
          <span className="titlebar-demo-actions">
            <PadTitleBarSearch
              query={query}
              onSearch={variant === "search" ? undefined : onSearch}
            />
            <TitleBarButton file={tail.file} label={tail.label} onClick={tail.onClick} />
          </span>
        </div>
      );
    }
    return (
      <div className={"titlebar-demo-row" + pad} data-slot="titleBar">
        <TitleBarSearch
          query={query}
          onClick={onSearch}
          editable={searchEditable}
          active={searchActive}
          onChange={onSearchChange}
          onSubmit={onSearchSubmit}
          onClear={onClear}
        />
        <TitleBarButton file={tail.file} label={tail.label} onClick={tail.onClick} />
      </div>
    );
  }

  /* 标题栏 / 详情栏：返回 + 居中标题 + 右侧图标组。
     图标组默认取变体自带的两颗，屏数据传 icons 时按屏裁剪（不新增图标、不改取值）。 */
  const keys = icons || TITLE_BAR_ICONS[variant] || [];
  return (
    <div className={"titlebar-demo-row centered" + pad} data-slot="titleBar">
      <div className={"titlebar-demo-side" + (floatingSystemTheme ? " is-system-theme" : "")}>
        {/* back: "close" 的二级页（排行卡二级页）左侧用 ButtonFloating 关闭，
            其余二级页仍是返回箭头。容器高度恒为 56，由 .titlebar-demo-row 决定。 */}
        {back === "close" ? (
          <TitleBarButton file="ic_close_outline.svg" label="关闭" onClick={onBack} />
        ) : back !== false ? (
          <TitleBarButton file="ic_chevron-left_outline.svg" label="返回" onClick={onBack} />
        ) : null}
      </div>
      {/* 详情页的沉浸式用法不传 title：只保留左右浮动按钮，
          标题位不占 DOM，内容因此可以从按钮下方直接滚过。 */}
      {title ? <strong className="titlebar-demo-title">{title}</strong> : null}
      <div className={"titlebar-demo-actions" + (floatingSystemTheme ? " is-system-theme" : "")}>
        {keys.map((key) => padCenteredSearch && key === "search" ? (
          <PadTitleBarSearch key={key} onSearch={onSearch} />
        ) : (
          <TitleBarButton
            key={key}
            file={TITLE_BAR_ICON_BUTTONS[key].file}
            label={TITLE_BAR_ICON_BUTTONS[key].label}
            onClick={handlers["on" + key.charAt(0).toUpperCase() + key.slice(1)]}
          />
        ))}
      </div>
    </div>
  );
}

/* ---------- 频道 Tab（tabs · Text Tab / 图片 Tab） ----------
 * items 里填 null 的位置渲染成组件自带的「图片 Tab」（彩色吉祥物），其余是文字 Tab。 */

export function ShellChannelTabs({ items = [], active = 0, onChange, tone, containerRef }) {
  return (
    <div
      className="tabs-demo-text"
      role="tablist"
      data-slot="tabs"
      ref={containerRef}
      data-theme={tone}
    >
      {items.map((label, index) =>
        label === null ? (
          <button
            className={"tabs-demo-image-item" + (index === active ? " active" : "")}
            type="button"
            role="tab"
            aria-selected={index === active}
            aria-label="图片 Tab"
            key="image-tab"
            onClick={() => onChange?.(index)}
          >
            <img src={icon("tabs/text-tab-image-a.svg")} alt="图片 Tab" />
          </button>
        ) : (
          <button
            className={"tabs-demo-item" + (index === active ? " active" : "")}
            type="button"
            role="tab"
            aria-selected={index === active}
            key={label}
            onClick={() => onChange?.(index)}
          >
            {label}
          </button>
        ),
      )}
    </div>
  );
}

/* ---------- Pad 一级页顶栏 ----------
 * 产品框架规定：「页面框架总览」里 Pad 的第一行就是
 * 二级 Tab + 展开态搜索框（框架正文：“Pad 横屏默认展开，宽度 288–328dp”）。
 * 这里不新增组件本体，只把已有的 tabs / search / ButtonFloating 按框架排成一行：
 * Tab 靠左、搜索框靠右，最右是下载入口。 */
export function ShellPadTitleBar({
  items = [],
  active = 0,
  onChange,
  tone,
  tabsRef,
  query = "",
  icons = ["download"],
  onSearch,
  onClear,
  searchEditable = false,
  searchActive = false,
  onSearchChange,
  onSearchSubmit,
  onDismiss,
  onTitleAction,
  variant = "default",
  onExternal,
  onClose,
}) {
  return (
    <div
      className="titlebar-demo-row pad titlebar-pad-channel"
      data-slot="titleBar"
      /* 搜索浮窗打开时，顶栏空白处也属于「热区」：
         点 Tab / 搜索框 / 图标仍走各自交互；点空白交给宿主决定
         （键盘弹着时只收起键盘，键盘已收起才把浮窗收起）。 */
      onClick={(event) => {
        if (!onDismiss) return;
        if (event.target.closest("button, .search-demo-field, [role='tablist']")) return;
        onDismiss();
      }}
    >
      <ShellChannelTabs
        items={items}
        active={active}
        onChange={onChange}
        tone={tone}
        containerRef={tabsRef}
      />
      <span className="titlebar-demo-actions">
        {variant === "topic" ? (
          <>
            <TitleBarButton file="ic_external-link_outline.svg" label="在浏览器打开" onClick={onExternal} />
            <TitleBarButton file="ic_close_outline.svg" label="关闭" onClick={onClose} />
          </>
        ) : (
          <>
            <PadTitleBarSearch
              query={query}
              onSearch={onSearch}
              onClear={onClear}
              editable={searchEditable}
              active={searchActive}
              onChange={onSearchChange}
              onSubmit={onSearchSubmit}
            />
            {icons.map((key) => {
              const entry = TITLE_BAR_ICON_BUTTONS[key];
              if (!entry) return null;
              return (
                <TitleBarButton
                  file={entry.file}
                  label={entry.label}
                  key={key}
                  onClick={() => onTitleAction?.(key)}
                />
              );
            })}
          </>
        )}
      </span>
    </div>
  );
}

/* ---------- 分段 Tab（tabs · Segmented Tab） ---------- */

export function ShellSegmentedTabs({ items = [], active = 0, onChange, inline = false, fitLabels = false }) {
  const trackRef = React.useRef(null);
  const labels = items.join("\0");
  React.useLayoutEffect(() => {
    if (fitLabels) return observeSegmentedTabFit(trackRef.current);
  }, [fitLabels, labels, active]);
  return (
    <div
      className="tabs-demo-segmented"
      role="tablist"
      data-slot="segmentedTab"
      data-inline={inline ? "true" : undefined}
    >
      {/* 等宽模式按索引平移；适应文案时以选中按钮的实际尺寸定位。 */}
      <div
        className="tabs-demo-segmented-track"
        ref={trackRef}
        data-fit-labels={fitLabels || undefined}
        style={{
          "--tabs-segmented-count": String(items.length),
          "--tabs-segmented-index": String(active),
        }}
      >
        <span className="tabs-demo-segmented-indicator" aria-hidden="true" />
        {items.map((label, index) => (
          <button
            className={"tabs-demo-item" + (index === active ? " active" : "")}
            type="button"
            role="tab"
            aria-selected={index === active}
            key={label}
            onClick={() => onChange?.(index)}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}

/* ---------- 底部导航（bottom-navigation） ----------
 * 项与文案取自站点自己的「页面框架总览」参考图
 * （public/product-framework/page-shell-reference.png）与 Figma 设计稿：
 *   Phone / Pad 均为 5 项 推荐 / 游戏 / 学习 / 秒玩 / 我的
 * 徽标落在「我的」上。组件交付 Demo 里的第二项文案是加载中的占位
 * 词（实际为应用名），正式布局以设计稿为准。
 * 注：组件页的「Phone 4 项 / Pad 5 项」是组件本体的既有变体，属于组件规格，不受这里影响。 */

const NAV_ITEMS_5 = [
  ["home", "推荐", "ic_home_filled.svg", false],
  ["games", "游戏", "ic_game_filled.svg", false],
  ["study", "学习", "ic_education_filled.svg", false],
  ["play", "秒玩", "ic_bolt_filled.svg", false],
  ["mine", "我的", "ic_people_filled.svg", true],
];

export const BOTTOM_NAV_ITEMS = {
  phone: NAV_ITEMS_5,
  pad: NAV_ITEMS_5,
};

export function ShellBottomNav({ kind = "phone", active = "home", onSelect }) {
  const items = BOTTOM_NAV_ITEMS[kind] || BOTTOM_NAV_ITEMS.phone;
  /* 选中块是一条可滑动的指示条：条宽 = 一列宽，位置 = 当前项序号，
     切换时由 CSS transform 过渡，而不是给两个 item 各换一次背景色。 */
  const activeIndex = Math.max(0, items.findIndex(([key]) => key === active));
  return (
    <div className="bottom-navigation-demo-device" data-slot="bottomNav">
      {/* ScrollOverlay-Bottom-to-Top：常驻展示，与底部导航容器同高
          （insets.bottom + 14 + 56，手势导航 86dp），从屏幕底边向上铺满；
          导航条与 Home Indicator 压在这层之上。导航条底边距 inset 顶边 14dp。 */}
      <div
        className="system-demo-overlay-bottom bottom-navigation-demo-overlay"
        aria-hidden="true"
      />
      <div
        className="bottom-navigation-demo-bar"
        role="tablist"
        style={{ "--bottom-navigation-count": items.length, "--bottom-navigation-index": activeIndex }}
      >
        <span className="bottom-navigation-demo-indicator" aria-hidden="true" />
        {items.map(([key, label, file, badge]) => (
          <button
            className={"bottom-navigation-demo-item" + (key === active ? " is-selected" : "")}
            data-nav-key={key}
            type="button"
            role="tab"
            aria-selected={key === active}
            key={key}
            onClick={() => onSelect?.(key)}
          >
            <span className="bottom-navigation-demo-icon-wrap">
              <span
                className="bottom-navigation-demo-icon"
                style={{ "--icon-url": 'url("' + icon(file) + '")' }}
                aria-hidden="true"
              />
              {badge && <b className="bottom-navigation-demo-badge">1</b>}
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>
      <div className="bottom-navigation-demo-home">
        <span />
      </div>
    </div>
  );
}

/* ---------- 底部操作条（bottom-action-bar） ---------- */

export function ShellBottomAction({ buttons, onPress, disabled = false, action = null }) {
  const list = buttons && buttons.length ? buttons : [["Button", "button-green"]];
  const count = action ? 1 : list.length;
  return (
    <div className="bottom-action-demo-device" data-slot="bottomAction">
      <div className="bottom-action-demo-overlay" />
      <div className={"bottom-action-demo-buttons " + (count === 1 ? "is-single" : "is-double")}>
        {action || list.map(([label, className]) => (
          <button
            className={"bottom-action-demo-button " + className}
            disabled={disabled}
            type="button"
            disabled={disabled}
            key={label}
            onClick={() => onPress?.(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="bottom-action-demo-home">
        <span />
      </div>
    </div>
  );
}

/* ---------- Home Indicator（system · Home Indicator） ----------
 * 屏内没有底部导航 / 操作条时，机身底部单独留出这一条。 */

export function ShellHomeIndicator() {
  return (
    <div className="bottom-navigation-demo-home dp-shell-home" data-slot="homeIndicator" aria-hidden="true">
      <span />
    </div>
  );
}

/* ---------- Grid Tab（tabs · Grid Tab 变体） ----------
 * 结构对齐站点组件交付 Demo（scripts/build-tokens.mjs 的 gridBar）：
 * 一个横滑容器 .grid-tab-demo-bar + N 个 .grid-tab-demo-element（图标位 + 文案）。
 * 唯一差异是图标位在真机里用 mask 着色（跟随文字色），交付 Demo 仍用 img 原图。
 * 按压态 Phone / Pad 一致：按住时切到 text-3 + Subtitle3 Bold（图标跟随
 * currentColor 一起降透明度），松开恢复。
 * 选中态只更新 aria-selected，不切换颜色或字重。
 * 取值（高 h/m3、圆角 r/m1、左右内距 p-list-item-3、图标 size/20、间距 g-list-item/1、
 * 底 ui-advanced-fill-list-item-card）全部在 shell-components.css 里，与站点那份同源，
 * 因此组件一改这里跟着改。容器不写死 360 / 800：真机里这一条就在屏内，宽度由屏决定。
 *
 * items 允许两种写法：字符串（纯文案，图标位不出现）或 { title, icon }（带图标，
 * icon 是 /icons/figma/ 下的文件或完整路径）。设计稿里分类轨这类纯文字轨走字符串写法。
 */

const gridTabIcon = (item) => {
  const file = typeof item === "string" ? "" : item?.icon || "";
  if (!file) return "";
  return file.startsWith("/") ? assetUrl(file) : icon(file);
};

export function ShellGridTab({ kind = "phone", items = [], active = 0, onChange }) {
  const barRef = React.useRef(null);
  const [overflow, setOverflow] = React.useState(false);

  /* 全放得下时 Phone / Pad 都等分；最后一项放不下时整条切回自然宽横滑。
     测量时先用 data 属性临时解除等分，避免 flex 宽度掩盖各项自然宽度。 */
  React.useLayoutEffect(() => {
    const bar = barRef.current;
    if (!bar) return undefined;
    const measure = () => {
      bar.dataset.gridTabMeasuring = "true";
      const styles = getComputedStyle(bar);
      const gap = Number.parseFloat(styles.columnGap) || 0;
      const available =
        bar.clientWidth -
        (Number.parseFloat(styles.paddingInlineStart) || 0) -
        (Number.parseFloat(styles.paddingInlineEnd) || 0);
      const elements = [...bar.querySelectorAll("[data-grid-tab-demo-element]")];
      const naturalWidth =
        elements.reduce((sum, element) => sum + element.offsetWidth, 0) +
        Math.max(0, elements.length - 1) * gap;
      delete bar.dataset.gridTabMeasuring;
      setOverflow(naturalWidth > available + 0.5);
    };
    measure();
    const resizeObserver =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    resizeObserver?.observe(bar);
    window.addEventListener("resize", measure);
    document.fonts?.ready.then(measure);
    return () => {
      resizeObserver?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [items]);

  return (
    <div
      ref={barRef}
      className="grid-tab-demo-bar"
      data-grid-tab-demo-bar={kind}
      data-grid-tab-overflow={overflow ? "true" : undefined}
      role="tablist"
      data-slot="gridTab"
    >
      {items.map((item, index) => {
        const label = typeof item === "string" ? item : item?.title || "";
        const src = gridTabIcon(item);
        return (
          <button
            className="grid-tab-demo-element"
            data-grid-tab-demo-element
            type="button"
            role="tab"
            aria-selected={index === active}
            key={label + "-" + index}
            onClick={() => onChange?.(index)}
          >
            {src && (
              <span
                className="grid-tab-demo-icon"
                style={{ "--grid-tab-icon-url": 'url("' + src + '")' }}
                aria-hidden="true"
              />
            )}
            <span>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Chips Tab M（tabs · Chips Tab M） ----------
 * DOM 与 scripts/build-tokens.mjs 的 tabs 交付 Demo 逐条一致：
 * .tabs-demo-specimen.tabs-demo-chips + N 个 .tabs-demo-item.tabs-demo-chip。
 * 选中态 active 背景为 fill-element-3，文字 600。 */
export function ShellChipsTabM({ items = [], active = 0, onChange }) {
  return (
    <div className="tabs-demo-specimen tabs-demo-chips">
      {items.map((item, index) => {
        const label = typeof item === "string" ? item : item.label || item.title || "";
        const isSelected = index === active;
        return (
          <button
            key={label + "-" + index}
            className={"tabs-demo-item tabs-demo-chip" + (isSelected ? " active" : "")}
            data-tabs-demo-item=""
            type="button"
            aria-selected={isSelected}
            onClick={() => onChange?.(index)}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Chips Tab S Responsive（tabs · Chips Tab S） ----------
 * DOM 与 scripts/build-tokens.mjs 的 tabs 交付 Demo 逐条一致：
 * .tabs-demo-chips-s（is-expanded 时换行）+ .tabs-demo-chips-s-list + N 个
 * .tabs-demo-item.tabs-demo-chip-s + 展开/收起按钮 .tabs-demo-more（chevron 图标）。
 * 取值来自 shell-components.css，这里只负责结构与交互，不改组件取值。 */
export function ShellChipsTab({
  items = [],
  active = 0,
  onChange,
  kind = "phone",
  /* 展开态由外部收起时用：信号每加一次，条就收成单排并定位到当前选中项。
     分类页在切换 Sidebar 分类时发这个信号。 */
  collapseSignal = 0,
  /* 内容数据切换（例如分类页换 Sidebar）时，选中项本身不变，
     但也需要把它重新拉回可视区；外部每换一次数据把信号加一。 */
  revealSignal = 0,
  onExpandedChange,
}) {
  const [expanded, setExpanded] = React.useState(false);
  const expandedChangeRef = React.useRef(onExpandedChange);
  expandedChangeRef.current = onExpandedChange;
  const applyExpanded = (next) => {
    setExpanded(next);
    expandedChangeRef.current?.(next);
  };
  /* 默认只排一排：只有这一排放不下时才给出展开按钮。
     是否放得下按每个 chip 的自然宽度之和判断，而不是看滚动容器当前是否溢出 ——
     展开后 chip 换行、滚动宽度会回到容器宽度，用 scrollWidth 判断会把按钮误收起来。 */
  const [overflowing, setOverflowing] = React.useState(false);
  const listRef = React.useRef(null);
  /* 桌面端用鼠标按住横向拖动时才滚动：单排 chip 行在触摸板上能横滚，
     鼠标拖拽本身不会触发原生滚动，收起定位后就容易以为前面的 chip 没了。 */
  const dragRef = React.useRef(null);
  const [dragging, setDragging] = React.useState(false);
  const suppressClickRef = React.useRef(false);

  const handlePointerDown = (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    const list = listRef.current;
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startLeft: list.scrollLeft,
      moved: false,
    };
  };

  const handlePointerMove = (event) => {
    const drag = dragRef.current;
    const list = listRef.current;
    if (!drag || !list) return;
    const delta = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(delta) <= 3) return;
    /* 超过阈值才算拖动：这时才捕获指针，普通点击仍落在 chip 按钮上。 */
    if (!drag.moved) list.setPointerCapture?.(drag.pointerId);
    drag.moved = true;
    event.preventDefault();
    suppressClickRef.current = true;
    setDragging(true);
    list.scrollLeft = drag.startLeft - delta;
  };

  const handlePointerEnd = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.moved) return;
    setDragging(false);
    /* 拖拽结束紧跟着的那次 click 不算选中，避免滑动时误切分类。 */
    window.setTimeout(() => {
      suppressClickRef.current = false;
    }, 0);
  };

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return undefined;
    const measure = () => {
      const chips = Array.from(list.querySelectorAll(".tabs-demo-chip-s"));
      if (chips.length === 0) {
        setOverflowing(false);
        return;
      }
      const style = window.getComputedStyle(list);
      const gap = Number.parseFloat(style.columnGap) || 0;
      const paddingStart = Number.parseFloat(style.paddingLeft) || 0;
      const natural =
        chips.reduce((sum, chip) => sum + chip.getBoundingClientRect().width, 0) +
        gap * (chips.length - 1);
      /* clientWidth 含左右内距：减掉起始内距即整条可用的自然宽度，
         右侧给展开按钮预留的那一段不参与判断（它只在 has-more 时才存在）。 */
      const available = list.clientWidth - paddingStart;
      const next = natural > available + 0.5;
      setOverflowing((current) => (current === next ? current : next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [items.length, kind]);

  /* 收起时让当前选中的 chip 完整露出：展开态下选中的可能是靠后的项，
     收成单排后它会被裁掉，看起来像选中态消失了。
     这里做最小距离滚动：只把选中项拉进可视区，不把它顶到最前，
     这样它前面的 chip 仍留在视野里，列表也可以继续横向滑动。 */
  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (expanded || !overflowing) {
      list.scrollTo({ left: 0, behavior: "smooth" });
      return;
    }
    const chip = list.querySelector(".tabs-demo-chip-s.active");
    if (!chip) return;
    const listRect = list.getBoundingClientRect();
    const chipRect = chip.getBoundingClientRect();
    const style = window.getComputedStyle(list);
    /* 右侧留出展开按钮压住的那一段，避免选中项被按钮遮住。 */
    const reserve = overflowing
      ? Number.parseFloat(style.paddingRight) || 0
      : 0;
    const visibleWidth = list.clientWidth - reserve;
    const chipLeft = chipRect.left - listRect.left + list.scrollLeft;
    const chipRight = chipLeft + chipRect.width;
    const currentLeft = list.scrollLeft;
    let target = currentLeft;
    if (chipLeft < currentLeft) {
      target = chipLeft;
    } else if (chipRight > currentLeft + visibleWidth) {
      target = chipRight - visibleWidth;
    }
    list.scrollTo({ left: Math.max(0, target), behavior: "smooth" });
  }, [active, expanded, overflowing, revealSignal]);

  /* 外部信号（分类页的列表滚动）→ 收起。收起本身会触发上面的定位逻辑。 */
  React.useEffect(() => {
    if (!collapseSignal || !expanded) return;
    setExpanded(false);
    expandedChangeRef.current?.(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [collapseSignal]);

  return (
    <div
      className={
        "tabs-demo-chips-s" +
        (expanded ? " is-expanded" : "") +
        (overflowing ? " has-more" : "")
      }
      role="tablist"
      data-slot="chipsTab"
      data-chips-kind={kind}
    >
      <div
        className={"tabs-demo-chips-s-list" + (dragging ? " is-dragging" : "")}
        ref={listRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
        }}
      >
        {items.map((item, index) => {
          const label = typeof item === "string" ? item : item?.title || "";
          return (
            <button
              className={"tabs-demo-item tabs-demo-chip-s" + (index === active ? " active" : "")}
              data-tabs-demo-item
              type="button"
              role="tab"
              aria-selected={index === active}
              key={label + "-" + index}
              onClick={() => {
                /* 展开态下点选：先收起再切换选中项。收起与换数据在同一次渲染里完成，
                   条直接定位到新选中的 chip，不需要等用户去滚下面的列表。 */
                if (expanded) applyExpanded(false);
                onChange?.(index);
              }}
            >
              {label}
            </button>
          );
        })}
      </div>
      {overflowing && (
        <button
          className={"tabs-demo-more" + (expanded ? " is-expanded" : "")}
          data-tabs-demo-expand
          type="button"
          aria-label={expanded ? "收起更多" : "展开更多"}
          aria-expanded={expanded}
          onClick={() => applyExpanded(!expanded)}
        >
          <span className="tabs-demo-more-icon">
            <span
              className="tabs-demo-more-glyph"
              style={{
                "--tab-icon-url": "url(" + icon(
                  expanded ? "ic_chevron-up_outline.svg" : "ic_chevron-down_outline.svg",
                ) + ")",
              }}
              aria-hidden="true"
            />
          </span>
        </button>
      )}
    </div>
  );
}

/* ---------- Sidebar（分类页左侧分类栏） ----------
 * Figma 5168:241564 / 5168:250083：整栏是一条连续入口列表，每行 88×56、
 * Type.Body1.Regular。白色底铺在「连续未选中」的行组上，行组的右侧两角为
 * r_m3；当前选中行不铺底，露出页面 base_1。列表末尾用白色延伸区补齐
 * 宿主高度，避免背景随内容提前结束。顶部「智能生成」、中部分类、
 * 底部入口共用同一个选中索引，因此任意时刻只有一行是激活态。
 * Phone 固定 88，Pad 宽为宿主宽度 1/6。 */
export function ShellSidebar({
  kind = "phone",
  primary = "智能生成",
  items = [],
  active = 0,
  onChange,
  bottomItems = [],
}) {
  const rows = [
    primary,
    ...items.map((item) => (typeof item === "string" ? item : item?.title || "")),
    ...bottomItems.map((item) => (typeof item === "string" ? item : item?.title || "")),
  ];
  const primaryCount = 1;
  /* 中部入口条数：底部入口从 primaryCount + middleCount 起。 */
  const middleCount = items.length;
  /* 顶部、中部、底部入口共用一个选中索引：点击任意一行只保留该行的 .active。
     连续未选中行组成一段白底，段首右上角、段尾右下角为 r_m3；选中行透明，
     露出页面底色。末尾白色延伸区承接最后一段白底，使整列不随行数缩短。
     整栏是一个滚动区域，没有任何固定行。 */
  const isSelected = (index) => index === active;
  const isSegmentStart = (index) =>
    !isSelected(index) && (index === 0 || isSelected(index - 1));
  /* 绝对末行不再单独收尾，白色由后续延伸区继续铺满。 */
  const isSegmentEnd = (index) =>
    !isSelected(index) && index < rows.length - 1 && isSelected(index + 1);
  const renderRow = (label, index) => (
    <button
      className={
        "sidebar-demo-item" +
        (index === 0 ? " sidebar-demo-primary" : "") +
        (index >= primaryCount + middleCount ? " sidebar-demo-secondary" : "") +
        (isSelected(index) ? " active" : "") +
        (isSegmentStart(index) ? " is-segment-start" : "") +
        (isSegmentEnd(index) ? " is-segment-end" : "")
      }
      data-sidebar-item
      type="button"
      role="tab"
      aria-selected={isSelected(index)}
      key={label + "-" + index}
      onClick={() => onChange?.(index)}
    >
      <span className="sidebar-demo-label">{label}</span>
    </button>
  );
  return (
    <div className="sidebar-demo" data-slot="sidebar" data-sidebar-kind={kind}>
      <div className="sidebar-demo-list" role="tablist">
        {rows.map((label, index) => renderRow(label, index))}
        <span
          className={
            "sidebar-demo-tail" +
            (active === rows.length - 1 ? " is-segment-start" : "")
          }
          aria-hidden="true"
        />
        {/* 选中色块是单独一层：切换时从上一行滑到下一行（transform 由 CSS 过渡），
            行本身只负责白底分段与文字，避免整块底色瞬间跳变。 */}
        <span
          className="sidebar-demo-selection"
          aria-hidden="true"
          style={{ "--sidebar-active-index": active }}
        />
      </div>
    </div>
  );
}

