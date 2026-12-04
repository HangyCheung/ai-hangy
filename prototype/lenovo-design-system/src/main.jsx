import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownToLine,
  BookOpen,
  Check,
  ChevronRight,
  ClipboardCheck,
  Command,
  Component,
  FileCode2,
  Layers3,
  Menu,
  Moon,
  Search,
  Sparkles,
  Sun,
  X,
  RotateCcw,
} from "lucide-react";
import "./styles.css";
import "./theme-fade.css";
import "./component-content-modules.css";
/* 走查规则由 scripts/sync-walkthrough-rules.mjs 从 05-docs/global-walkthrough-checklist.md
   生成，站点只负责渲染；改规则请改源文档，不要改这里。 */
import walkthroughRulesHtml from "./generated/walkthrough-rules.html?raw";
/* 生图规范同理由 scripts/sync-imagegen-rules.mjs 从 05-docs/tianzigrid-imagegen.md 生成。 */
import imagegenRulesHtml from "./generated/imagegen-rules.html?raw";
/* 全局交互规范由 scripts/sync-popup-motion-rules.mjs 从 05-docs/merged-popup-motion-spec.md 生成。 */
import popupMotionRulesHtml from "./generated/popup-motion-rules.html?raw";
import segmentedTabFitCss from "./segmented-tab-fit.css?inline";
import { observeSegmentedTabFit } from "./segmented-tab-fit.js";
import { applyDocumentTheme, applyThemeWithFade } from "./theme-transition.js";
import { rankingCardColorAt } from "./ranking-card-colors.js";
import { BANNER_COVERS } from "./banner-covers.js";
import { assetUrl } from "./asset-url.js";
import { MOTION } from "./layout-rules.js";

/* 图片加载失败自动重试一次：静态托管走 CDN 时偶发 5xx / 连接被重置，
   <img> 自己不会重来，用户只能刷新页面。这里补一次带 cache-buster 的重试。 */
if (typeof document !== "undefined") {
  document.addEventListener(
    "error",
    (event) => {
      const target = event.target;
      if (!target || target.tagName !== "IMG" || target.dataset.retried === "1") return;
      target.dataset.retried = "1";
      try {
        const url = new URL(target.currentSrc || target.src, window.location.href);
        url.searchParams.set("retry", "1");
        target.src = url.toString();
      } catch {
        /* 非法地址不重试 */
      }
    },
    true,
  );
}

/* 组件登记表：导航、组件编号、组件页的预览 / 模块 / 变体编排数据统一放在
   src/component-registry.js —— 那是 .js 而不是 .jsx，scripts/ 下的 Node 生成器
   （真机预览）才能 import 同一份数据。这里只引进站点真正用到的那几项。 */
import {
  navGroups,
  itemMeta,
  componentIds,
  componentNumbers,
  componentReferences,
  pageDescriptions,
  cvItem,
  componentPreviewPlan,
  componentModulePlan,
} from "./component-registry.js";
import { MODULE_GROUPS } from "./module-groups.js";

/* 真机预览页：与本站共用同一份屏 / 组件 / token 数据，但页面体量独立，
   走动态 import，既不进主包，也避免与 device-preview.jsx 的循环依赖。 */
const DevicePreviewPage = React.lazy(() => import("./device-preview-page.jsx"));

/* 发布包（飞书链接）只保留真机预览与弹窗预览：index.html 里注入
   window.__PREVIEW_ONLY__ = true，本地可用 ?preview=1 验证。
   打开根链接直接进 #device-preview；带其它 hash（#button 等）仍给完整文档壳。 */
const PREVIEW_ONLY =
  typeof window !== "undefined" &&
  (Boolean(window.__PREVIEW_ONLY__) ||
    new URLSearchParams(window.location.search).get("preview") === "1");
const isPreviewPageHash = (hash) => {
  const value = String(hash || "");
  return value.startsWith("#device-preview") || value.startsWith("#popup-preview");
};

/* 与真机预览共用同一套部署根解析（src/asset-url.js），
   入口停在深层地址时也不会把 public 资源解析到空目录。 */
const appUrl = assetUrl;

/* 组件 Demo 是独立 iframe：文件路径不变时浏览器/CDN 会继续用旧 HTML/CSS。
   带一个构建版本参数，确保组件页读到本轮重新生成的 Demo。 */
const DEMO_CACHE_VERSION = "20261027-tag";
const demoAssetUrl = (path) => {
  const url = appUrl(path);
  return `${url}${url.includes("?") ? "&" : "?"}v=${DEMO_CACHE_VERSION}`;
};

function getListSpacingFields(selection) {
  const name = String(selection?.name || "");
  const field = (key, label, token, value) => ({ key, label, token, value });
  if (/AppCollection/.test(name)) {
    return [
      field("contentInset", "内容区内距", "p_list_item_2", 8),
      field("iconToText", "图标 → 文本", "g_list_item_3", 8),
      field("textToButton", "文本 → 按钮", "g_list_item_4", 12),
      field("bottomInset", "底部内距", "p_list_item_2", 8),
    ];
  }
  if (/ListItemApp/.test(name)) {
    return [
      field("contentInset", "内容区内距", "p_list_item_3", 12),
      field("contentGap", "图标 → 文本", "g_list_item_4", 12),
      field("dividerInset", "分割线内缩", "p_list_item_3", 12),
    ];
  }
  if (/ListIteText/.test(name)) {
    return [
      field("contentInset", "内容区内距", "p_list_item_3", 12),
      field("iconToText", "图标 → 文本", "g_list_item_1", 0),
      field("trailingGap", "文本 → 尾缀", "g_list_item_4", 12),
    ];
  }
  if (/SectionTitleBar/.test(name)) {
    return [
      field("contentInset", "内容区内距", "p_list_item_3", 12),
      field("titleToSupText", "标题 → 副文本", "g_list_item_3", 8),
    ];
  }
  return [];
}

const iconModules = import.meta.glob("../icons/figma/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});
/* Grid Tab 的一批填充图标放在 icons/figma/grid-tab/，与公控图标同属 Figma「✅Icon」画布，
   一起并入图标目录。c46aa / debc9 是旧稿的 20dp 描边占位，不是 Figma 符号，不收录。 */
const gridTabIconModules = import.meta.glob("../icons/figma/grid-tab/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
});
const iconFiles = Object.entries({ ...iconModules, ...gridTabIconModules })
  .filter(([path]) => !/grid-tab\/(c46aa|debc9)\.svg$/.test(path))
  .map(([path, url]) => ({ name: path.split("/").pop(), url }))
  .sort((a, b) => a.name.localeCompare(b.name));

/* 路由只取 hash 里 "?" 之前的页面 id；"?" 之后交给页面自己读深链参数
   （目前只有真机预览用：#device-preview?frame=pad-landscape&view=live）。 */
const pageFromHash = () => {
  const id = location.hash.slice(1).split("?")[0];
  if (!id) return "introduction";
  /* 走查页的章节锚点（#wt-1…#wt-8）不是独立页面：仍然停在走查页，
     由浏览器跳到对应小节，避免刷新或分享带章节锚点的链接时落空。 */
  if (id.startsWith("wt-")) return "walkthrough";
  /* 生图页同理：目录锚点 #ig-1…#ig-12 仍停在生图页。 */
  if (id.startsWith("ig-")) return "imagegen";
  /* 全局交互规范：目录锚点 #pm-1…#pm-9 仍停在规范页。 */
  if (id.startsWith("pm-")) return "popup-motion";
  if (id === "alert-dialog") {
    window.history.replaceState(null, "", "#introduction");
    return "introduction";
  }
  return id;
};

function App() {
  const [page, setPage] = useState(pageFromHash);
  const [theme, setTheme] = useState("light");
  const [inspectorSelection, setInspectorSelection] = useState(null);
  const [query, setQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(true);
  const [showCode, setShowCode] = useState(false);
  const [code, setCode] = useState("");
  const [componentSpec, setComponentSpec] = useState(null);
  const [iconStyle, setIconStyle] = useState("all");
  const [iconQuery, setIconQuery] = useState("");
  const [iconData, setIconData] = useState([]);
  const [tokens, setTokens] = useState(null);
  const [appData, setAppData] = useState([]);
  const [minigameData, setMinigameData] = useState([]);
  const [baseXml, setBaseXml] = useState("");
  const [downloadTarget, setDownloadTarget] = useState(null);
  const [variableGroup, setVariableGroup] = useState("semantic");
  const [variableQuery, setVariableQuery] = useState("");
  const [appQuery, setAppQuery] = useState("");

  useEffect(() => {
    /* 深浅切换走逐帧渐显，避免整屏颜色硬切；挂类与插值规则见 theme-transition.js。 */
    applyThemeWithFade(document.documentElement, () => {
      document.documentElement.dataset.theme = theme;
    });
    const onHash = () => setPage(pageFromHash);
    addEventListener("hashchange", onHash);
    return () => removeEventListener("hashchange", onHash);
  }, [theme]);

  /* 只预览模式：根链接没有指定页面时落到真机预览。 */
  useEffect(() => {
    if (!PREVIEW_ONLY) return;
    if (window.location.hash && !isPreviewPageHash(window.location.hash)) return;
    if (!isPreviewPageHash(window.location.hash)) {
      window.location.replace("#device-preview?frame=phone&screen=explore");
    }
  }, []);

  /* 只预览模式锁定页面滚动：分享出去时不再出现右侧滚动条把版面挤窄。 */
  useEffect(() => {
    const on =
      PREVIEW_ONLY && (page === "device-preview" || page === "popup-preview");
    document.documentElement.classList.toggle("preview-only", on);
    return () => {
      if (on) document.documentElement.classList.remove("preview-only");
    };
  }, [page]);

  useEffect(() => {
    setShowCode(false);
    setVariableQuery("");
    setInspectorSelection(null);
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [page]);

  /* 规范页目录锚点（#ig-* / #wt-* / #pm-*）不是独立页面：同一路由内滚到对应小节。
     SPA 首次渲染时锚点元素还不存在，浏览器的原生跳转不会生效，这里补一次。 */
  useEffect(() => {
    const scrollToAnchor = () => {
      const id = location.hash.slice(1).split("?")[0];
      if (!id.startsWith("ig-") && !id.startsWith("wt-") && !id.startsWith("pm-")) return;
      requestAnimationFrame(() => {
        document.getElementById(id)?.scrollIntoView({ block: "start" });
      });
    };
    scrollToAnchor();
    addEventListener("hashchange", scrollToAnchor);
    return () => removeEventListener("hashchange", scrollToAnchor);
  }, [page]);

  useEffect(() => {
    if (!componentIds.has(page)) return;
    const packageId = page === "bottom-action-bar" ? "bottom-action-bar" : page;
    const packageRoot = appUrl(`/generated/packages/${packageId}/`);
    const demoUrl = appUrl(`/generated/packages/${packageId}/demo/`);
    const resolveResources = async () => {
      try {
        const specResponse = await fetch(`${packageRoot}spec.json`);
        if (!specResponse.ok) return;
        const spec = await specResponse.json();
        setComponentSpec(spec);
        const resources =
          spec.components?.filter((path) => path.endsWith(".xml")) || [];
        const chosen =
          resources.find(
            (path) => !/disabled|pressed|dark|night/i.test(path),
          ) || resources[0];
        if (chosen)
          setCode(await (await fetch(`${packageRoot}android/components/${chosen}`)).text());
      } catch {
        setCode("组件 XML 暂不可用。");
      }
    };
    resolveResources();
  }, [page]);

  useEffect(() => {
    const loadData = async () => {
      try {
        await new Promise((resolve, reject) => {
          if (window.LenovoTokenData) return resolve();
          const script = document.createElement("script");
          script.src = appUrl("/generated/token-data.js");
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
        setTokens(window.LenovoTokenData);
      } catch {
        setTokens(null);
      }
      try {
        const response = await fetch(appUrl("/generated/data/accessory-apps.json"));
        const payload = await response.json();
        setAppData(Array.isArray(payload) ? payload : payload.records || []);
      } catch {
        setAppData([]);
      }
      try {
        const minigamePayload = await (
          await fetch(appUrl("/generated/data/minigames.json"))
        ).json();
        setMinigameData(minigamePayload.records || []);
      } catch {
        setMinigameData([]);
      }
      try {
        setBaseXml(await (await fetch(appUrl("/generated/android/code.xml"))).text());
      } catch {
        setBaseXml("");
      }
      try {
        setIconData(iconFiles);
      } catch {
        setIconData(iconFiles);
      }
    };
    loadData();
  }, []);

  useEffect(() => {
    const onKey = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearchOpen(true);
      }
      if (event.key === "Escape") {
        setSearchOpen(false);
        setQuery("");
      }
    };
    addEventListener("keydown", onKey);
    return () => removeEventListener("keydown", onKey);
  }, []);

  const results = Object.values(itemMeta).filter(({ id, label, group }) =>
    `${label} ${id} ${group}`.toLowerCase().includes(query.toLowerCase()),
  );
  const active = itemMeta[page] || itemMeta.introduction;
  const title =
    active.label === "概览" ? "Android Design System" : active.label;
  const pageTokens = tokens?.tokens || tokens || {};
  const allTokens = Object.entries(pageTokens).flatMap(([group, value]) =>
    Array.isArray(value) ? value.map((token) => ({ ...token, group })) : [],
  );
  const visibleTokens = allTokens.filter((token) => {
    const text =
      `${token.path || ""} ${token.name || ""} ${token.description || ""} ${token.androidName || ""}`.toLowerCase();
    const groupAliases = {
      semantic: ["semantic"],
      base: ["base"],
      publicControl: ["publicControl"],
      spacing: ["androidBaseVariables"],
      radius: ["androidBaseVariables"],
      typography: ["androidBaseVariables"],
    };
    const groupMatch =
      variableGroup === "all" ||
      (groupAliases[variableGroup] || [variableGroup]).some((alias) =>
        token.group.includes(alias),
      );
    return groupMatch && text.includes(variableQuery.toLowerCase());
  });
  const matchingIcons = iconFiles.filter(
    ({ name }) =>
      name.toLowerCase().includes(iconQuery.toLowerCase()) &&
      (iconStyle === "all" || name.toLowerCase().includes(iconStyle)),
  );

  /* 只预览模式：整页只留真机预览 / 弹窗预览，去掉顶栏、左侧 LIBRARY 与文档内容。 */
  if (PREVIEW_ONLY && (page === "device-preview" || page === "popup-preview")) {
    return (
      <div className="preview-only-shell" data-preview-only="true">
        <React.Suspense fallback={null}>
          <DevicePreviewPage
            popupPreview={page === "popup-preview"}
            showViewSwitch
          />
        </React.Suspense>
      </div>
    );
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="wordmark" href="#introduction">
          <span className="brand-glyph">L</span>
          <span>
            <strong>联想应用商店</strong>
            <small>Android Design System</small>
          </span>
        </a>
        <div className="topbar-divider" />
        <nav className="top-links" aria-label="主导航">
          <a
            href="#introduction"
            className={active.group === "开始" ? "selected" : ""}
          >
            <BookOpen size={15} />
            文档
          </a>
          <a
            href="#button"
            className={active.group === "组件" ? "selected" : ""}
          >
            <Component size={15} />
            组件
          </a>
          <a
            href="#colors"
            className={active.group === "基础变量" ? "selected" : ""}
          >
            <Layers3 size={15} />
            基础变量
          </a>
          <a
            href="#walkthrough"
            className={active.group === "走查" ? "selected" : ""}
          >
            <ClipboardCheck size={15} />
            走查
          </a>
          <a
            href="#xml"
            className={active.group === "研发交付" ? "selected" : ""}
          >
            <FileCode2 size={15} />
            交付
          </a>
          <a
            href="#imagegen"
            className={active.group === "生图" ? "selected" : ""}
          >
            <Sparkles size={15} />
            生图
          </a>
        </nav>
        <div className="topbar-actions">
          <button
            className="search-trigger"
            onClick={() => setSearchOpen(true)}
          >
            <Search size={15} />
            <span>搜索组件、变量…</span>
            <kbd>
              <Command size={10} /> K
            </kbd>
          </button>
          <span className="topbar-rule" />
          <button
            className="theme-toggle"
            onClick={() => setTheme(theme === "light" ? "dark" : "light")}
            aria-label="切换主题"
          >
            {theme === "light" ? <Moon size={16} /> : <Sun size={16} />}
          </button>
        </div>
      </header>

      {/* 真机预览页是「单台设备」的沉浸页：收起右侧栏，机身占满主区宽度。 */}
      <div className={"workspace" + (["device-preview", "popup-preview"].includes(page) ? " is-immersive" : "")}>
        <aside className={`sidebar ${navOpen ? "" : "collapsed"}`}>
          <div className="sidebar-topline">
            <span>LIBRARY</span>
            <button onClick={() => setNavOpen(!navOpen)} aria-label="折叠导航">
              <Menu size={16} />
            </button>
          </div>
          <div className="sidebar-scroll">
            {navGroups.map((group) => (
              <section className="nav-group" key={group.title}>
                <div className="nav-group-title">
                  {group.title}
                  <span>{group.items.length.toString().padStart(2, "0")}</span>
                </div>
                {group.items.map(([id, label]) => (
                  <a
                    href={`#${id}`}
                    key={id}
                    className={`nav-item ${page === id ? "active" : ""}`}
                    title={label}
                  >
                    <span className="nav-marker" />
                    {label}
                    {page === id && <ChevronRight size={14} />}
                  </a>
                ))}
              </section>
            ))}
          </div>
          <div className="sidebar-footer">
            <span className="status-dot" />
            Android 3.0 <span className="version">v0.1</span>
          </div>
        </aside>

        <main className="main-column">
          {/* 真机预览页以设备为主体，连面包屑标题也一并收起，顶部只留页面自己的工具栏。 */}
          {!["device-preview", "popup-preview"].includes(page) && (
            <div className="breadcrumb">
              <span>{active.group}</span>
              <ChevronRight size={13} />
              <strong>{active.label}</strong>
            </div>
          )}
          <article className="page-content" key={page}>
            {/* 真机预览页以设备为主体，页面层不再输出大标题块，把纵向空间留给机身。 */}
            {!["device-preview", "popup-preview"].includes(page) && (
              <div className="page-heading">
                <div>
                  <div className="eyebrow-row">
                    <span className="eyebrow-dot" />
                    {active.group.toUpperCase()}
                  </div>
                  <h1>{title}</h1>
                  <p className="page-description">
                    {pageDescriptions[page] ||
                      "Lenovo Android Phone / Pad 设计系统资源与研发规范。"}
                  </p>
                </div>
                {componentIds.has(page) && (
                  <div className="component-id">
                    <strong>{componentNumbers[page]}</strong>
                    <span>COMPONENT</span>
                  </div>
                )}
              </div>
            )}
            {componentIds.has(page) && (
              <ComponentPage
                page={page}
                title={title}
                theme={theme}
                apps={appData}
                code={code}
                showCode={showCode}
                setShowCode={setShowCode}
                setDownloadTarget={setDownloadTarget}
                onInspect={setInspectorSelection}
                icons={matchingIcons}
                iconStyle={iconStyle}
                setIconStyle={setIconStyle}
                iconQuery={iconQuery}
                setIconQuery={setIconQuery}
              />
            )}
            {page === "introduction" && (
              <OverviewPage
                onNavigate={(target) => {
                  location.hash = target;
                }}
              />
            )}
            {page === "principles" && <PrinciplesPage />}
            {page === "product-framework" && <ProductFrameworkPage />}
            {page === "walkthrough" && <WalkthroughPage />}
            {page === "imagegen" && <ImagegenPage />}
            {page === "popup-motion" && <PopupMotionPage />}
            {["device-preview", "popup-preview"].includes(page) && (
              <React.Suspense fallback={null}>
                <DevicePreviewPage popupPreview={page === "popup-preview"} />
              </React.Suspense>
            )}
            {page === "colors" && (
              <ColorsPage
                tokenData={pageTokens}
                theme={theme}
                onSelect={(token) =>
                  setInspectorSelection({
                    page: "colors",
                    componentIndex: "B-001",
                    kind: "color",
                    name: token.path,
                    role: "语义颜色 / 基本颜色",
                    node: "112:2925",
                    dimensions: "Color token",
                    spacing: "按颜色系统分组",
                    colors: token.value,
                    typography: "颜色不包含文本样式",
                    radius: "不适用",
                    variables: colorUsageRule(token.path),
                    android: token.androidName ? `@color/${token.androidName}` : "@color/token",
                  })
                }
              />
            )}
            {page === "spacing" && (
              <FoundationDimensionPage type="spacing" onSelect={setInspectorSelection} />
            )}
            {page === "responsive" && (
              <FoundationDimensionPage type="responsive" onSelect={setInspectorSelection} />
            )}
            {page === "sizing" && (
              <FoundationDimensionPage type="sizing" onSelect={setInspectorSelection} />
            )}
            {page === "width" && (
              <FoundationDimensionPage type="width" onSelect={setInspectorSelection} />
            )}
            {page === "height-radius" && (
              <FoundationDimensionPage type="height-radius" onSelect={setInspectorSelection} />
            )}
            {page === "typography" && (
              <TypographyPage />
            )}
            {page === "styles" && <StylePage />}
            {page === "app-data" && (
              <AppDataPage
                apps={appData}
                minigames={minigameData}
                query={appQuery}
                setQuery={setAppQuery}
              />
            )}
            {page === "xml" && (
              <DeliveryPage
                baseXml={baseXml}
                setDownloadTarget={setDownloadTarget}
              />
            )}
            {page === "source" && <SourcePage tokenData={pageTokens} />}
          </article>
          <footer className="page-footer">
            <span>Lenovo Android Design System</span>
            <span>Tokens → Components → Android XML</span>
          </footer>
        </main>

        <aside className="right-rail">
          <div className="rail-sticky">
            {componentIds.has(page) && (
              <InspectorPanel
                page={page}
                title={title}
                spec={componentSpec}
                selection={inspectorSelection}
                listActions={componentRailActions(page, title, setDownloadTarget)}
              />
            )}
            {!componentIds.has(page) && page !== "introduction" && page !== "principles" && page !== "product-framework" && page !== "walkthrough" && page !== "imagegen" && page !== "popup-motion" && !["device-preview", "popup-preview"].includes(page) && (
              <FoundationRail
                page={page}
                selection={inspectorSelection?.page === page ? inspectorSelection : null}
              />
            )}
          </div>
        </aside>
      </div>

      <div
        className={`search-overlay ${searchOpen ? "open" : ""}`}
        onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSearchOpen(false);
        }}
      >
        <div
          className="search-dialog"
          role="dialog"
          aria-modal="true"
          aria-label="搜索设计系统"
        >
          <div className="search-input-row">
            <Search size={18} />
            <input
              autoFocus={searchOpen}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="搜索组件、基础变量、交付…"
            />
            <kbd>ESC</kbd>
            <button onClick={() => setSearchOpen(false)} aria-label="关闭搜索">
              <X size={17} />
            </button>
          </div>
          <div className="search-results">
            {(query
              ? results
              : results.filter(({ group }) => group === "组件").slice(0, 8)
            ).map(({ id, label, group }) => (
              <a
                href={`#${id}`}
                key={id}
                onClick={() => {
                  setSearchOpen(false);
                  setQuery("");
                }}
              >
                <span className="result-icon">
                  {group === "组件" ? (
                    <Component size={15} />
                  ) : group === "基础变量" ? (
                    <Layers3 size={15} />
                  ) : (
                    <BookOpen size={15} />
                  )}
                </span>
                <span>{label}</span>
                <small>{group}</small>
                <ChevronRight size={14} />
              </a>
            ))}
            {!results.length && <p className="no-results">没有匹配的内容</p>}
          </div>
          <div className="search-foot">
            <span>
              <kbd>↑</kbd>
              <kbd>↓</kbd> 选择
            </span>
            <span>
              <kbd>↵</kbd> 打开
            </span>
            <span>{results.length} 项</span>
          </div>
        </div>
      </div>
      {downloadTarget && (
        <div
          className="confirm-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setDownloadTarget(null);
          }}
        >
          <section className="confirm-dialog" role="dialog" aria-modal="true">
            <button
              className="dialog-close"
              onClick={() => setDownloadTarget(null)}
              aria-label="关闭"
            >
              <X size={17} />
            </button>
            <div className="dialog-symbol">
              <ArrowDownToLine size={20} />
            </div>
            <span className="eyebrow-row">RESOURCE DELIVERY</span>
            <h2>准备下载</h2>
            <p>{downloadTarget.label}</p>
            <div className="delivery-checks">
              <span>
                <Check size={14} />
                基础 Token 合约
              </span>
              <span>
                <Check size={14} />
                Light / Dark 资源
              </span>
              <span>
                <Check size={14} />
                Phone / Pad 适配
              </span>
            </div>
            <div className="dialog-actions">
              <button
                className="button-quiet"
                onClick={() => setDownloadTarget(null)}
              >
                返回
              </button>
              <a
                className="button-primary"
                href={downloadTarget.href}
                download
                onClick={() => setDownloadTarget(null)}
              >
                确认并下载
                <ArrowDownToLine size={14} />
              </a>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}

const buttonStyles = [
  ["ghost-green", "无背景绿"],
  ["default", "默认"],
  ["green", "绿色"],
  ["blue", "蓝色"],
  ["black", "黑色"],
  ["inverse", "反白黑字"],
  ["white", "白色"],
];

function AccessoryImage({ src, alt = "", size = 50, game = false, className = "", loading }) {
  const [failed, setFailed] = useState(false);
  const fallback = (alt || "应用").slice(0, 1);
  return (
    <span
      className={`ds-accessory-image size-${size} ${game ? "is-game" : ""} ${className}`.trim()}
      data-accessory-size={size}
      data-fallback={failed || !src ? fallback : undefined}
    >
      {src && !failed && (
        <img src={src} alt={alt} loading={loading} onError={() => setFailed(true)} />
      )}
    </span>
  );
}

/* Tag / 推荐角标：Figma 6189:127597，与组件页共用样式和矢量文字。 */
export function TagRecommend() {
  return <span className="ds-tag-recommend" role="img" aria-label="推荐"><img src={appUrl("/tag/recommend-label.svg")} alt="" /></span>;
}

/* TagWithIcon · 站点标签本体（Tag 组件已有的 Default / 红色 / 中性三种语义）。
   组件页的 Tag Demo 由构建脚本单独产出，这里补一份 React 导出，
   让真机预览的详情头部与评论卡片直接复用同一个标签本体，而不是各自手写胶囊。 */
export function TagWithIcon({
  label = "标签名称",
  tone = "default",
  icon = "/icons/figma/ic_star-circle_filled.svg",
}) {
  return (
    <span className={`ds-tag-with-icon is-${tone}`}>
      {/* icon 传空时只渲染文案：详情页的状态标签与「来源：应用宝」都是纯文字标签。 */}
      {icon ? (
        <i
          className="ds-tag-with-icon-glyph"
          style={{ "--tag-icon-url": `url("${appUrl(icon)}")` }}
          aria-hidden="true"
        />
      ) : null}
      <span>{label}</span>
    </span>
  );
}


function PlayerButton({ size = "s", pressed = false, label = "播放", className = "", iconSrc, onInspect }) {
  const normalized = size.toLowerCase();
  /* 指针按压态：详情素材区的视频首卡等业务场景直接复用这颗按钮，
     按压时走组件的 state-pressed（text/2 底色），松手 / 移出即复原。 */
  const { pressed: pointerPressed, handlers: pressHandlers } = useRowPress({
    disabled: pressed,
    ignoreButtons: false,
  });
  const isPressed = pressed || pointerPressed;
  return (
    <button
      className={`ds-player-button size-${normalized} ${isPressed ? "state-pressed" : "state-default"} ${className}`.trim()}
      type="button"
      aria-label={label}
      aria-pressed={isPressed}
      onClick={onInspect}
      {...pressHandlers}
    >
      <img
        src={iconSrc || appUrl(`/player/oic_player_triangle_right_fill_${normalized}.svg`)}
        data-icon-source={iconSrc ? undefined : `icons/figma/player/oic_player_triangle_right_fill_${normalized}.svg`}
        alt=""
      />
    </button>
  );
}

function ButtonSpecimen({
  appearance = "green",
  size = "M",
  state = "default",
  icon = false,
  iconOnly = false,
  label = "Button",
  onInspect,
  ...buttonProps
}) {
  const { pressed: pointerPressed, handlers: pressHandlers } = useRowPress({
    disabled: state === "disabled",
    ignoreButtons: false,
  });
  return (
    <button
      {...buttonProps}
      className={`ds-button-specimen appearance-${appearance} size-${size.toLowerCase()} state-${state} ${iconOnly ? "icon-only" : icon ? "has-leading-icon" : ""} ${pointerPressed ? "pointer-pressed" : ""}`}
      disabled={state === "disabled"}
      onClick={onInspect}
      {...pressHandlers}
      type="button"
    >
      {icon && <i className="ds-button-leading" aria-hidden="true" />}
      {iconOnly ? label : <span>{label}</span>}
    </button>
  );
}

function ProgressButtonSpecimen({
  progress = 50,
  mode = "default",
  inverse = false,
  className = "",
  label = `${progress}%`,
  /* 暂停态保留当前填充位置；文字蒙层继续按进度裁切，保证两侧都有足够对比度。 */
  paused = false,
  onClick,
}) {
  const progressMode = inverse ? "white" : mode;
  const Component = onClick ? "button" : "div";
  const fillWidth = progress;
  const { pressed: pointerPressed, handlers: pressHandlers } = useRowPress({
    disabled: !onClick,
    ignoreButtons: false,
  });
  return (
    <Component
      className={`ds-progress-button mode-${progressMode} ${paused ? "is-paused" : ""} ${pointerPressed ? "pointer-pressed" : ""} ${className}`.trim()}
      role={onClick ? "button" : "progressbar"}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={progress}
      onClick={onClick}
      {...(onClick ? pressHandlers : {})}
      type={onClick ? "button" : undefined}
    >
      {/* 填充先画，再用完整文字和裁切文字叠出「左白右绿」，不依赖 DOM 绘制顺序。 */}
      <span
        className="progress-fill"
        style={{ width: `${fillWidth}%` }}
        aria-hidden="true"
      />
      <span className="progress-label progress-label-base" aria-hidden="true">
        {label}
      </span>
      <span
        className="progress-label progress-label-fill"
        style={{ "--progress": `${progress}%` }}
        aria-hidden="true"
      >
        {label}
      </span>
      <span className="visually-hidden">{label}</span>
    </Component>
  );
}

const installStates = [
  ["default", "默认安装"],
  ["pressed", "点击态"],
  ["downloading", "开始下载"],
  ["paused", "暂停 / 继续"],
  ["downloaded", "去安装"],
  ["installing", "安装中"],
  ["complete", "打开"],
];

/* 安装按钮的共用状态流：组件页预览与真机预览的卡片按钮都走这一套。 */
function useInstallFlow({
  appearance,
  installState,
  setInstallState,
  progress,
  setProgress,
  externalAction,
}) {
  const isDownloading = installState === "downloading";
  const isPaused = installState === "paused";
  const isDownloaded = installState === "downloaded";
  const isInstalling = installState === "installing";
  const isComplete = installState === "complete";
  const supportsProgress = ["default", "green", "white"].includes(appearance);
  const isProgressState = supportsProgress && (isDownloading || isPaused);

  useEffect(() => {
    if (!isDownloading || externalAction) return undefined;
    const timer = window.setInterval(() => {
      setProgress((value) => {
        if (value >= 100) {
          setInstallState("downloaded");
          return 100;
        }
        return Math.min(100, value + 5);
      });
    }, 420);
    return () => window.clearInterval(timer);
  }, [isDownloading, setInstallState, setProgress, externalAction]);

  /* 下载完成只代表安装包就绪；点击「去安装」后才进入系统安装，再进入打开。 */
  useEffect(() => {
    if (!isInstalling) return undefined;
    const timer = window.setTimeout(() => setInstallState("complete"), 700);
    return () => window.clearTimeout(timer);
  }, [isInstalling, setInstallState]);

  const handleAction = () => {
    if (externalAction) return externalAction();
    if (installState === "default" || installState === "pressed") {
      setInstallState("downloading");
      return;
    }
    if (isDownloading) {
      setInstallState("paused");
      return;
    }
    if (isPaused) {
      setInstallState("downloading");
      return;
    }
    if (isDownloaded) {
      setInstallState("installing");
      return;
    }
    if (isInstalling) return;
    /* 预览里不弹系统对话框：安装完成后再次点击回到「安装」，方便循环查看整条状态流。 */
    if (isComplete) {
      setInstallState("default");
      setProgress(0);
    }
  };

  const stateLabel = isComplete
    ? "打开"
    : isInstalling
      ? "安装中"
      : isDownloaded
        ? "去安装"
        : isPaused
          /* 下载中点暂停后，按钮上的百分比数字变成「继续」，语义就是暂停态。 */
          ? "继续"
          : isDownloading
            ? `${progress}%`
            : "安装";

  return {
    isDownloading,
    isPaused,
    isDownloaded,
    isInstalling,
    isComplete,
    isProgressState,
    handleAction,
    stateLabel,
    progressValue: isComplete || isDownloaded || isInstalling ? 100 : progress,
  };
}

/* 所有安装进度统一复用 ProgressButton 默认态：浅色轨道、green_6 填充、
   左白右绿的分割文字；白色只用于深色承托。 */
const installProgressMode = (appearance) =>
  appearance === "white" ? "white" : "default";

function InstallButtonPreview({
  appearance,
  size,
  installState,
  setInstallState,
  progress,
  setProgress,
  hideControls = false,
}) {
  const {
    isDownloading,
    isPaused,
    isDownloaded,
    isInstalling,
    isComplete,
    isProgressState,
    handleAction,
    stateLabel,
    progressValue,
  } = useInstallFlow({
    appearance,
    installState,
    setInstallState,
    progress,
    setProgress,
  });
  const setSampleState = (value) => {
    setInstallState(value);
    if (value === "default" || value === "pressed") {
      setProgress(0);
    }
    if (["downloading", "paused"].includes(value)) {
      setProgress(50);
    }
    if (["downloaded", "installing", "complete"].includes(value)) setProgress(100);
  };

  return (
    <div className="install-preview-group" aria-label="安装按钮状态预览">
      <div
        className={`install-preview-sample ${appearance === "white" ? "inverse" : ""}`}
      >
        <span>
          {buttonStyles.find(([value]) => value === appearance)?.[1]} · {size}
        </span>
        {/* 所有安装状态共用同一尺寸槽位，避免普通按钮与进度按钮切换时位置跳动。 */}
        <span className={`install-action-slot size-${size.toLowerCase()}`}>
          {isDownloaded || isInstalling || isComplete ||
          (!isProgressState && (isPaused || isDownloading)) ? (
            <button
              className={`ds-button-specimen install-state-button appearance-${appearance} size-${size.toLowerCase()}`}
              disabled={isInstalling}
              onClick={handleAction}
              type="button"
              aria-label={
                isComplete
                  ? "打开应用"
                  : isDownloaded
                    ? "去安装"
                    : isInstalling ? "安装中" : "继续下载"
              }
            >
              {stateLabel}
            </button>
          ) : isProgressState ? (
            <ProgressButtonSpecimen
              className={`install-state-button size-${size.toLowerCase()}`}
              progress={progressValue}
              mode={installProgressMode(appearance)}
              label={stateLabel}
              paused={isPaused}
              onClick={handleAction}
            />
          ) : (
            <button
              className={`ds-button-specimen install-state-button appearance-${appearance} size-${size.toLowerCase()} ${installState === "pressed" ? "state-pressed" : ""}`}
              onClick={handleAction}
              onMouseDown={() => setInstallState("pressed")}
              onMouseUp={() => setInstallState("default")}
              onMouseLeave={() =>
                installState === "pressed" && setInstallState("default")
              }
              type="button"
            >
              安装
            </button>
          )}
        </span>
      </div>
      {!hideControls && (
      <div className="install-preview-controls" aria-label="安装状态">
        {installStates.map(([value, label]) => (
          <button
            className={installState === value ? "active" : ""}
            key={value}
            onClick={() => setSampleState(value)}
            type="button"
          >
            {label}
          </button>
        ))}
        <button
          className="install-reset"
          onClick={() => setSampleState("default")}
          type="button"
          aria-label="重置安装流程"
          title="重置安装流程"
        >
          <RotateCcw size={13} />
        </button>
      </div>
      )}
    </div>
  );
}

/* 真机预览里的应用按钮：复用同一套安装状态流。
   点击只推进按钮自身状态，不冒泡到卡片详情；秒玩按钮不参与这条流程。 */
function InstallActionButton({ appearance = "default", size = "M", initialLabel = "安装", startSignal = 0, onStart, flow, fluid = false, className = "" }) {
  const [localInstallState, setInstallState] = useState("default");
  const [localProgress, setProgress] = useState(0);
  /* 按钮自身的即时按压态：每次按下都要有反馈，且与安装流程所处阶段无关。 */
  const { pressed: pointerPressed, handlers: pressHandlers } = useRowPress({
    ignoreButtons: false,
  });
  const installState = flow?.state ?? localInstallState;
  const progress = flow?.progress ?? localProgress;
  const {
    isDownloading,
    isPaused,
    isDownloaded,
    isInstalling,
    isComplete,
    isProgressState,
    handleAction,
    stateLabel,
    progressValue,
  } = useInstallFlow({
    appearance,
    installState,
    setInstallState,
    progress,
    setProgress,
    externalAction: flow?.onAction,
  });
  useEffect(() => {
    if (startSignal && installState === "default") handleAction();
  }, [startSignal]);
  const sizeClass = `size-${size.toLowerCase()}`;
  const pressClass = pointerPressed ? "pointer-pressed" : "";
  const stopAndAct = (event) => {
    event.stopPropagation();
    onStart?.();
    handleAction();
  };

  const control =
    isDownloaded || isInstalling || isComplete ||
    (!isProgressState && (isPaused || isDownloading)) ? (
      <button
        className={`ds-button-specimen install-state-button appearance-${appearance} ${sizeClass} ${pressClass}`.trim()}
        disabled={isInstalling}
        onClick={stopAndAct}
        type="button"
        aria-label={
          isComplete
            ? "打开应用"
            : isDownloaded
              ? "去安装"
              : isInstalling ? "安装中" : isPaused ? "继续下载" : stateLabel
        }
      >
        {stateLabel}
      </button>
    ) : isProgressState ? (
      <ProgressButtonSpecimen
        className={`install-state-button ${sizeClass} ${pressClass}`}
        progress={progressValue}
        mode={installProgressMode(appearance)}
        label={stateLabel}
        paused={isPaused}
        onClick={stopAndAct}
      />
    ) : (
      <button
        className={`ds-button-specimen install-state-button appearance-${appearance} ${sizeClass} ${installState === "pressed" ? "state-pressed" : ""} ${pressClass}`.trim()}
        onClick={stopAndAct}
        onMouseDown={(event) => {
          event.stopPropagation();
          setInstallState("pressed");
        }}
        onMouseUp={() => setInstallState("default")}
        onMouseLeave={() =>
          installState === "pressed" && setInstallState("default")
        }
        type="button"
      >
        {initialLabel}
      </button>
    );

  /* 组件页预览和真机预览共用这个固定槽位，所有状态都不会改变按钮几何位置。
     fluid 只给底部操作条这类满宽入口使用，不改变 S / M / L 的本体尺寸。 */
  return (
    <span
      className={`install-action-slot ${sizeClass} ${fluid ? "is-fluid" : ""} ${className}`.trim()}
      {...pressHandlers}
    >
      {control}
    </span>
  );
}


function InstallStateSample({ sample, appearance = "default", size = "M" }) {
  if (!sample) return null;
  const sizeClass = `size-${String(size).toLowerCase()}`;
  if (sample.kind === "progress") {
    const specimen = (
      <ProgressButtonSpecimen
        className={`install-state-button static-sample ${sizeClass}`}
        progress={sample.progress}
        mode={installProgressMode(appearance)}
        label={sample.label}
        paused={Boolean(sample.paused)}
      />
    );
    /* 白色进度按钮是为深色 / 蒙层底设计的：40% 白底 + 白字直接放在浅色 --surface 上
       完全看不见，所以白色样件补一层深色承托（与预览模块的反白底同一套处理）。 */
    return appearance === "white" ? (
      <span className="progress-button-surface component-progress-inverse">{specimen}</span>
    ) : (
      specimen
    );
  }
  return (
    <button
      className={`ds-button-specimen install-state-button static-sample appearance-${appearance} ${sizeClass}`}
      disabled={Boolean(sample.disabled)}
      type="button"
    >
      {sample.label}
    </button>
  );
}

const APP_COLLECTION_SPECS = {
  M: {
    container: "82 × 139dp",
    icon: "56 × 56dp",
    button: "Button M · 66 × 32dp",
    padding: "上 8dp · 下 8dp · 左右 8dp（Phone）/ 16dp（Pad）",
    spacing: "Icon→名称 8dp · 名称→Button 12dp",
    typography: "Subtitle 2 Bold · 12sp/16sp · weight 600",
    variables: "responsive/list_item_padding 8/16dp · g/list_item_3 8dp · g/list_item_4 12dp · mw/button/m3 66dp · h/m2 32dp",
  },
  S: {
    container: "76 × 127dp",
    icon: "50 × 50dp",
    button: "Button S · 54 × 26dp",
    padding: "上 8dp · 下 8dp · 左右 8dp（Phone）/ 16dp（Pad）",
    spacing: "Icon→名称 8dp · 名称→Button 12dp",
    typography: "Subtitle 2 Bold · 12sp/16sp · weight 600",
    variables: "responsive/list_item_padding 8/16dp · g/list_item_3 8dp · g/list_item_4 12dp · mw/button/m2 54dp · h/m1 26dp",
  },
};

function getAppCollectionSpec(size = "M") {
  return APP_COLLECTION_SPECS[size === "S" ? "S" : "M"];
}

/* 行级按压守卫：
   - 鼠标：pointerdown 立刻进入按压态。
   - 触摸：垂直滚动会先吃掉 pointermove，浏览器随即发 pointercancel；如果按下就立刻
     缩到 96%，这一帧的缩放会被看见，用户读到的就是「上滑把行压扁了」。
     因此触摸走一个 90ms 的按压起点延时：手指在这段时间内动了超过 8dp 就整段作废，
     只有真正停住不动才显示按压态。
   - 位移超过 8dp 一律撤销；按钮上的按下交给按钮自己的按压反馈。 */
const ROW_PRESS_CANCEL_DISTANCE = 8;
const ROW_PRESS_TOUCH_DELAY = 90;
function useRowPress({ disabled = false, ignoreButtons = true } = {}) {
  const [pressed, setPressed] = useState(false);
  const start = useRef(null);
  const timer = useRef(0);
  const clearTimer = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = 0;
    }
  };
  const cancel = () => {
    clearTimer();
    start.current = null;
    setPressed(false);
  };
  const begin = (event) => {
    if (disabled || (ignoreButtons && event.target.closest("button, a"))) return false;
    start.current = { x: event.clientX, y: event.clientY };
    if (event.pointerType === "touch" || event.pointerType === "pen") {
      /* 触摸先挂等待：滚动一旦开始就不会再点亮按压态。 */
      clearTimer();
      timer.current = window.setTimeout(() => {
        timer.current = 0;
        if (start.current) setPressed(true);
      }, ROW_PRESS_TOUCH_DELAY);
      return true;
    }
    setPressed(true);
    return true;
  };
  const move = (event) => {
    if (!start.current) return false;
    if (
      Math.abs(event.clientX - start.current.x) > ROW_PRESS_CANCEL_DISTANCE
      || Math.abs(event.clientY - start.current.y) > ROW_PRESS_CANCEL_DISTANCE
    ) {
      cancel();
      return true;
    }
    return false;
  };
  const end = (event) => {
    /* 已因横滑 / 移出撤销时，pointerup 不能再重建起点，否则随后到达的 click
       会被误判成一次有效点击。 */
    const hadStart = Boolean(start.current);
    cancel();
    return hadStart;
  };
  /* 组件卸载时不要留下延时器。 */
  useEffect(() => clearTimer, []);
  return {
    pressed,
    handlers: {
      onPointerDown: begin,
      onPointerMove: move,
      onPointerUp: end,
      onPointerCancel: cancel,
      onPointerLeave: cancel,
    },
  };
}

/* 只用于单应用横滑卡与 3 行横滑行：先让按压回弹播完，再执行原有的详情导航。
   按钮自身保持即时反馈，不进入延迟队列。 */
function useDelayedPressAction(action) {
  const timer = useRef(0);
  const blocked = useRef(false);
  const clear = () => {
    if (timer.current) {
      window.clearTimeout(timer.current);
      timer.current = 0;
    }
  };
  const cancel = () => {
    clear();
    blocked.current = true;
  };
  const begin = () => {
    clear();
    blocked.current = false;
  };
  /* 延迟导航发生在原事件派发结束之后，React 会把 currentTarget 清空。
     卡片回调还要用 target / currentTarget 区分卡面与卡内按钮，因此先留一份快照。 */
  const snapshotEvent = (event) => event ? {
    target: event.target,
    currentTarget: event.currentTarget,
  } : undefined;
  const release = (event) => {
    if (blocked.current || event.target.closest?.("button, a")) {
      blocked.current = false;
      return;
    }
    clear();
    /* 主从分屏左栏是持续操作的导航区，不再等待按压回弹结束后才换右栏；
       普通横滑卡仍保留 press 档的延迟，避免上滑误触。 */
    const delay = event.currentTarget?.closest?.('[data-dp-press-immediate="true"]')
      ? 0
      : MOTION.press.duration;
    const actionEvent = snapshotEvent(event);
    /* 点击可能在滚动取消之后才到达：到点再检查一次，避免已取消的按压仍跳详情。 */
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      if (blocked.current) {
        blocked.current = false;
        return;
      }
      action?.(actionEvent);
    }, delay);
  };
  const navigateByKeyboard = (event) => {
    if (event?.repeat) return;
    clear();
    const delay = event?.currentTarget?.closest?.('[data-dp-press-immediate="true"]')
      ? 0
      : MOTION.press.duration;
    const actionEvent = snapshotEvent(event);
    timer.current = window.setTimeout(() => {
      timer.current = 0;
      action?.(actionEvent);
    }, delay);
  };
  useEffect(() => clear, []);
  return { begin, release, cancel, clear, blocked, timer, navigateByKeyboard };
}

/* 全站可点击组件的统一按压编排：
   按下时进入视觉按压；位移超过 8dp、指针取消或移出时撤销；
   松手后保留 MOTION.press 的时长等待回弹，再执行原动作。
   图标按钮、页签等没有“松手后再导航”语义的控件只取同一视觉档位，不套这层延迟。 */
function usePressAction(action, { disabled = false, ignoreButtons = true } = {}) {
  const press = useRowPress({ disabled, ignoreButtons });
  const delayed = useDelayedPressAction(action);
  const handlers = {
    onPointerDown(event) {
      if (!press.handlers.onPointerDown(event)) return;
      delayed.begin();
    },
    onPointerMove(event) {
      if (press.handlers.onPointerMove(event)) delayed.cancel();
    },
    onPointerUp(event) {
      if (!press.handlers.onPointerUp(event)) delayed.cancel();
    },
    onPointerCancel(event) {
      press.handlers.onPointerCancel(event);
      delayed.cancel();
    },
    onPointerLeave(event) {
      press.handlers.onPointerLeave(event);
      delayed.cancel();
    },
  };
  return {
    pressed: press.pressed,
    handlers,
    activate(event) {
      delayed.release(event);
    },
    activateByKeyboard(event) {
      delayed.navigateByKeyboard(event);
    },
  };
}

/* 键盘 Enter 会在 keydown 后补发 click；卡片只认排队过的键盘路径，
   抑制这次由键盘触发的合成 click，避免导航执行两次。 */
const suppressKeyboardClick = (event) => {
  if (event.detail === 0) event.preventDefault();
};

function AppCollectionCard({ app, type = "应用", size = "M", state = "default", buttonAppearance: explicitButtonAppearance, interactiveInstall = false, onInspect }) {
  const { pressed: pointerPressed, handlers: pressHandlers, activate, activateByKeyboard } = usePressAction(onInspect);
  const isGame = type === "小游戏" || type === "秒玩";
  const isDark = type === "应用深色";
  /* AppCollection 未安装状态的默认文案是「安装」；「打开」只属于安装完成的流转态。 */
  const buttonLabel = isGame ? "秒玩" : "安装";
  const buttonAppearance = explicitButtonAppearance || (isGame ? "blue" : isDark ? "white" : "default");
  return (
    <article
      data-type={type}
      className={`app-collection-card ${isDark ? "is-dark" : ""} size-${size.toLowerCase()}`}
      {...pressHandlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        /* 键盘焦点在按钮上时交给按钮自己的激活逻辑，别同时打开卡片详情。 */
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activateByKeyboard(event);
        }
      }}
      role="button"
      tabIndex={0}
    >
      <span className={`app-collection-content ${state === "pressed" || pointerPressed ? "state-pressed" : ""}`}>
        <span className={`app-collection-icon ${isGame ? "is-game" : ""}`}>
          {app.iconUrl && <img
            src={app.iconUrl}
            alt=""
            loading="lazy"
            onError={(event) => {
              event.currentTarget.hidden = true;
              event.currentTarget.parentElement.dataset.fallback = app.appName.slice(0, 1);
            }}
          />}
        </span>
        <strong>{app.appName}</strong>
        {interactiveInstall && !isGame ? (
          <InstallActionButton appearance={buttonAppearance} size={size} />
        ) : (
          <ButtonSpecimen
            appearance={buttonAppearance}
            size={size}
            label={buttonLabel}
            onInspect={(event) => {
              event?.stopPropagation?.();
              onInspect?.();
            }}
          />
        )}
      </span>
    </article>
  );
}

function SectionTitleBar({ title, size = "large", disclosure = "icon-text", onMore, onTitleClick, moreLabel = "更多", action = null }) {
  const hasIcon = disclosure === "icon" || disclosure === "icon-text";
  const hasText = disclosure === "icon-text";
  return (
    <div className={`section-title-bar is-${size}`}>
      {onTitleClick ? (
        /* 只有传 onTitleClick 的场合（排行卡卡内标题）让标题文字也可点：
           与尾缀同一个去向，其余标题栏保持纯文本，不改变现有交互。 */
        <h3>
          <button className="section-title-bar-title" type="button" onClick={onTitleClick}>{title}</button>
        </h3>
      ) : <h3>{title}</h3>}
      {action || (disclosure !== "none" && (
        <button className="section-title-bar-more" onClick={onMore} type="button">
          {hasText && <span>{moreLabel}</span>}
          {hasIcon && (
            <ChevronRight
              className="section-title-bar-more-icon"
              size={16}
              strokeWidth={2}
              aria-hidden="true"
            />
          )}
        </button>
      ))}
    </div>
  );
}

function VariantCard({ className = "", contentClassName = "", metaClassName = "", children, meta, onClick }) {
  return (
    <article className={["variant-card-master", className].filter(Boolean).join(" ")} onClick={onClick}>
      <div className={["variant-card-master-content", contentClassName].filter(Boolean).join(" ")}>
        {children}
      </div>
      <div className={["variant-card-master-meta", metaClassName].filter(Boolean).join(" ")}>
        {meta}
      </div>
    </article>
  );
}

function SectionTitleBarVariants({ onInspect }) {
  const [selectedSize, setSelectedSize] = useState("large");
  const variants = [
    ["large-none", "M · 无尾缀", "应用推荐", "none"],
    ["large-icon", "M · 仅 Icon", "应用推荐", "icon"],
    ["large-icon-text", "M · Icon + 文字", "应用推荐", "icon-text"],
    ["small-none", "S · 无尾缀", "更多应用", "none"],
    ["small-icon", "S · 仅 Icon", "更多应用", "icon"],
    ["small-icon-text", "S · Icon + 文字", "更多应用", "icon-text"],
  ];
  const groups = [
    ["M", "large", variants.slice(0, 3)],
    ["S", "small", variants.slice(3)],
  ];
  const renderVariant = ([id, label, title, disclosure]) => (
    <VariantCard className="section-title-bar-variant-item" key={id} contentClassName="section-title-bar-variant-content" meta={<div className="list-variant-meta-bottom section-title-bar-variant-meta-bottom"><div className="list-variant-tags"><span className="list-item-tag list-variant-label">{label}</span></div></div>} onClick={() => onInspect({
      kind: "variant",
      name: "SectionTitleBar · " + label,
      role: "SectionTitleBar variant",
      node: "232:41237",
      dimensions: "Fill x 40dp",
      spacing: "screen_margin / app_group_padding",
      colors: "ui-basic/text/1 + ui-basic/text/2",
      typography: label.startsWith("M") ? "Title 1 / Bold" : "Subtitle 1 / Bold",
      radius: "None",
      android: "@layout/lenovo_list_section_title_bar",
    })}>
      <SectionTitleBar title={title} size={id.startsWith("large") ? "large" : "small"} disclosure={disclosure} />
    </VariantCard>
  );
  return (
    <article className="list-group-card">
      <header className="list-card-header">
        <div className="list-card-header-copy">
          <strong>SectionTitleBar</strong>
          <small>标题、SupText、更多文字与 Chevron Icon</small>
          <div className="segmented-control list-page-mode-tabs section-title-mode-tabs" role="tablist" aria-label="SectionTitleBar M / S">
            {groups.map(([title, size]) => (
              <button
                key={size}
                type="button"
                role="tab"
                aria-selected={selectedSize === size}
                className={selectedSize === size ? "active" : ""}
                onClick={() => setSelectedSize(size)}
              >
                {title}
              </button>
            ))}
          </div>
        </div>
        <span className="list-card-kicker">ELEMENT · 04</span>
      </header>
      <div className="section-title-bar-variant-grid">
        {groups.filter(([, size]) => size === selectedSize).flatMap(([, , items]) => items.map(renderVariant))}
      </div>
    </article>
  );
}

function ListIteText({ app, size = "M", withIcon = true, dualText = true, number = null, icon = null, leadingText = null, leadingIcon = null, title, description, state = "default", trailing = null, trailingLabel = "尾缀文本", trailingIcon = null, rankIndex = null, className = "", switchValue, onSwitchChange, selection, onInspect }) {
  const isM = size === "M";
  /* S 的行首有两种站点变体：number（序号，沿用旧 leadingText）与 icon（16dp 图标）。 */
  const leadingNumber = number ?? leadingText;
  const leadingIconSrc = icon ?? leadingIcon;
  const { pressed: pointerPressed, handlers: pressHandlers, activate, activateByKeyboard } = usePressAction(onInspect);
  const [switchOn, setSwitchOn] = useState(true);
  const isPressed = state === "pressed" || pointerPressed;
  return (
    <div
      className={[
        "list-ite-text",
        "list-ite-text-" + size.toLowerCase(),
        withIcon ? "has-icon" : "no-icon",
        leadingNumber ? "has-leading-text" : "",
        leadingIconSrc ? "has-leading-icon" : "",
        dualText ? "dual-text" : "single-text",
        trailingIcon ? "has-trailing-icon" : "",
        rankIndex ? "rank-" + rankIndex : "",
        isPressed ? "state-pressed" : state !== "default" ? "state-" + state : "",
      ].join(" ")}
      {...pressHandlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        if (event.target.closest("button")) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          activateByKeyboard(event);
        }
      }}
      aria-pressed={selection == null ? isPressed : undefined}
      aria-checked={selection}
      role={selection == null ? "button" : "radio"}
      tabIndex={0}
    >
      <span className={`list-ite-text-content ${isPressed ? "state-pressed" : ""}`}>
        {leadingIconSrc && (
          <span className="list-ite-text-leading-icon" aria-hidden="true">
            <span
              className="list-ite-text-leading-icon-glyph"
              style={{ "--icon-url": `url("${leadingIconSrc}")` }}
            />
          </span>
        )}
        {leadingNumber && !leadingIconSrc && (
          <span className="list-ite-text-leading-text" aria-hidden="true">{leadingNumber}</span>
        )}
        {withIcon && !leadingNumber && !leadingIconSrc && (
          <span className={`list-ite-text-icon icon-leading ${isM ? "size-56" : "size-50"}`} aria-hidden="true"><img src={appUrl("/icons/figma/icon-leading.svg")} alt="" /></span>
        )}
        <span className="list-ite-text-main">
          <span className="list-ite-text-copy">
            <strong>{title || app.appName}</strong>
            {dualText && <small>{description || app.description || "应用描述"}</small>}
          </span>
          {trailing === "switch" && <SwitchSpecimen on={switchValue ?? switchOn} onChange={onSwitchChange || setSwitchOn} label={title} onInspect={onSwitchChange ? undefined : onInspect} />}
          {trailing === "text-icon" && <span className="list-ite-text-trailing"><span>{trailingLabel}</span><ChevronRight size={16} /></span>}
          {trailing === "text" && <span className="list-ite-text-trailing">{trailingLabel}</span>}
          {trailing === "icon" && <span className="list-ite-text-trailing icon-only"><ChevronRight size={16} /></span>}
          {trailingIcon && <span className="list-ite-text-trailing-icon" aria-hidden="true"><img src={trailingIcon} alt="" /></span>}
        </span>
      </span>
    </div>
  );
}

function SwitchSpecimen({ on = false, onChange, onInspect, label }) {
  return (
    <button
      className={"list-switch-specimen " + (on ? "is-on" : "")}
      role="switch"
      aria-checked={on}
      aria-label={label}
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onChange?.(!on);
        onInspect?.();
      }}
    ><span /></button>
  );
}

function TrailingElementPreview({ onInspect }) {
  const [switchOn, setSwitchOn] = useState(true);
  const [selected, setSelected] = useState("Switch");
  const selectTrailing = (label) => {
    setSelected(label);
    onInspect?.();
  };
  const items = [
    ["Switch", <SwitchSpecimen on={switchOn} onChange={setSwitchOn} onInspect={() => selectTrailing("Switch")} />],
    ["文本 + Icon", <button className="list-trailing-link" type="button" onClick={() => selectTrailing("文本 + Icon")}><span>查看</span><ChevronRight size={14} /></button>],
    ["文本", <button className="list-trailing-text" type="button" onClick={() => selectTrailing("文本")}>更多</button>],
    ["Icon", <button className="list-trailing-icon" type="button" onClick={() => selectTrailing("Icon")} aria-label="更多"><ChevronRight size={16} /></button>],
  ];
  return (
    <div className="list-trailing-elements">
      <div className="list-trailing-heading"><strong>TrailingElement</strong><small>尾缀元素 · 4 种辅助状态</small></div>
      <div className="list-trailing-grid">{items.map(([label, control]) => <div className={"list-trailing-item " + (selected === label ? "is-selected" : "")} key={label}><span>{label}</span>{control}</div>)}</div>
    </div>
  );
}

function ListIteTextPreview({ apps, onInspect, onlySize = null }) {
  const records = apps.slice(0, 4);
  const mVariants = [
    ["含 icon · 双文本", true, true],
    ["含 icon · 单文本", true, false],
    ["无 icon · 双文本", false, true],
    ["无 icon · 单文本", false, false],
  ];
  return (
    <div className="list-ite-text-preview">
      {(onlySize ? [onlySize] : ["M", "S"]).map((size) => (
        <section className="list-ite-text-size-group" key={size}>
          {!onlySize && <div className="list-ite-text-size-heading">
            <strong>ListIteText {size}</strong>
            <span>{size === "M" ? "单文本固定 48dp · 双文本最小 60dp" : "紧凑列表规格"}</span>
          </div>}
          <div className="list-ite-text-variants">
            {(size === "S" ? [["单文本", false, false]] : mVariants).map(([label, withIcon, dualText], index) => (
              <article className="list-ite-text-variant" key={size + "-" + label}>
                <span className="list-ite-text-label list-item-tag">{label}</span>
                <ListIteText
                  app={records[index % Math.max(records.length, 1)] || { appName: "应用名称", description: "应用描述" }}
                  size={size}
                  withIcon={withIcon}
                  number={size === "S" ? "1" : null}
                  dualText={dualText}
                  title="列表名称"
                  description="副文本内容"
                  trailing={size === "M" && index === 0 ? "text" : null}
                  trailingLabel="尾缀文本"
                  state="default"
                  onInspect={() => onInspect({
                    kind: "element",
                    name: "ListIteText " + size + " · " + label,
                    role: "ListIteText Element",
                    node: "1067:37983",
                    dimensions: size === "M" ? (dualText ? "min-height 60dp" : "height 48dp") : "height 40dp",
                    spacing: withIcon ? (size === "S" ? "icon 16dp · content gap 0dp" : "icon 48dp · content gap 0dp") : "content inset 12dp",
                    colors: "ui-basic/bg/base-1 · ui-basic/text/1 · ui-basic/text/2",
                    typography: "Title 1 Bold · Subtitle 2 Regular · 字级 12/16sp",
                    radius: "Accessory Image / r-m3 or r-m2",
                    android: "@layout/lenovo_list_ite_text",
                    variables: "responsive-list_item_padding · screen_margin · app_group_padding · r/m3 · r/m2",
                  })}
                />
              </article>
            ))}
          </div>
          {size === "M" && <TrailingElementPreview onInspect={() => onInspect({
            kind: "element",
            name: "ListIteText M · TrailingElement",
            role: "ListIteText TrailingElement",
            node: "1067:36384",
            dimensions: "Switch 52×32 · 文本+Icon 80×28 · 文本 72×25 · Icon 24×28",
            spacing: "content to trailing 16dp · inset 16dp",
            colors: "ui-basic/text/1 · ui-basic/text/2 · functional/green/6",
            typography: "Subtitle 2 / Bold",
            radius: "r/full",
            android: "@layout/lenovo_list_ite_text_trailing",
            variables: "responsive-list_item_padding · p/button/m2 · r/full",
          })} />}
        </section>
      ))}
    </div>
  );
}



function ListVariantsListItemAppCard({ apps, onInspect }) {
  const app = apps[0] || { appName: "应用名称", description: "应用描述" };
  const [pageMode, setPageMode] = useState("应用");
  const pageModes = [["应用", "应用"], ["应用深色", "应用深色"], ["小游戏", "小游戏"]];
  const pageVariants = [
    { label: "首页常规", note: "默认首页列表项", app: { ...app, description: "年轻人都在用的树洞" }, showTag: false, isSearch: false, compactIcon: false },
    { label: "首页常规 + Tag", note: "首页列表项带辅助标签", app: { ...app, description: "年轻人都在用的树洞" }, showTag: true, isSearch: false, compactIcon: false },
    { label: "搜索结果", note: "搜索结果列表项", app: { ...app, description: "年轻人都在用的树洞" }, secondaryText: "2亿次安装 · 234MB", showTag: false, isSearch: true, compactIcon: true },
    { label: "搜索结果 + Tag", note: "搜索结果带辅助标签", app: { ...app, description: "2亿次安装 · 234MB" }, showTag: true, isSearch: true, compactIcon: true },
    { label: "搜索中", note: "搜索进行中的列表项", app: { ...app, description: "2亿次安装 · 234MB" }, showTag: false, isSearch: true, compactIcon: true, searching: false },
  ];
  const isDarkMode = pageMode === "应用深色";
  const isGameMode = pageMode === "小游戏";
  const pageType = isGameMode ? "秒玩" : pageMode;
  const inspectPage = (label) => onInspect({ kind: "variant", name: "ListItemApp Page · " + label + " · " + pageMode, role: "ListItemApp Page variant", node: "1013:104926", dimensions: "332 × 80dp", spacing: "行高 80dp · Icon 56dp（搜索态 50dp）四周 12dp · 内容区右内距 12dp · 文本与按钮间距 p_list_item_2 8dp · Divider 从 x=80dp 起", colors: isDarkMode ? "ui-basic/bg/base-3 · ui-basic/text-1 · white Button" : isGameMode ? "ui-basic/bg/base-1 · blue Button · Accessory Image 999" : "ui-basic/bg/base-1 · ui-basic/text-1 · default Button", typography: "Subtitle 1 Bold · Subtitle 2 Regular", radius: isGameMode ? "Accessory Image · 999" : "Accessory Image radius", android: "@layout/lenovo_list_item_app_page", variables: "base_1 · base_3 · text_1 · text_2 · screen_margin · responsive-list_item_padding · p_list_item_2" });
  return (
    <article className="list-group-card">
      <header className="list-card-header"><div className="list-card-header-copy"><strong>ListItemApp Page · 5 个变体</strong><small>同一 Page 元素覆盖应用、应用深色与小游戏三种模式</small><div className="segmented-control list-page-mode-tabs" role="tablist" aria-label="ListItemApp Page 模式">{pageModes.map(([value, label]) => <button key={value} type="button" role="tab" aria-selected={pageMode === value} className={pageMode === value ? "active" : ""} onClick={() => setPageMode(value)}>{label}</button>)}</div></div><span className="list-card-kicker">VARIANT · 01</span></header>
      <div className="list-page-variant-grid">
        {pageVariants.map((variant, index) => (
          <VariantCard className="list-page-variant" key={variant.label} contentClassName="list-page-variant-content" meta={<div className="list-variant-meta-bottom">
              <div className="list-variant-tags">
                <span className="list-item-tag list-variant-index">V{String(index + 1).padStart(2, "0")}</span>
                <span className="list-item-tag list-variant-label">{variant.label}</span>
              </div>
              <small>{variant.note}</small>
            </div>}>
            <ListItemAppSpecimen app={{ ...variant.app, description: isGameMode ? (variant.isSearch ? "小游戏 · 秒玩" : "精选小游戏") : variant.app.description }} type={pageType} dark={isDarkMode} showTag={variant.showTag} searching={variant.searching} secondaryText={variant.secondaryText} compactIcon={variant.compactIcon} onInspect={() => inspectPage(variant.label)} />
          </VariantCard>
        ))}
      </div>
    </article>
  );
}

function ListVariantsListIteTextCard({ apps, onInspect }) {
  const app = apps[0] || { appName: "应用名称", description: "应用描述" };
  const textVariants = [
    ["单文本 + 尾缀", "M", true, false, "text"],
    ["双文本 + Switch", "M", false, true, "switch"],
    ["双文本 + 尾缀", "M", false, true, "text-icon"],
    ["双文本 + 尾缀文本", "M", false, true, "text"],
    ["双文本 + 尾缀 Icon", "M", false, true, "icon"],
    ["双文本", "M", true, true, null],
    ["双文本 Icon", "M", false, true, null],
  ];
  return (
    <article className="list-group-card">
      <header className="list-card-header"><div className="list-card-header-copy"><strong>ListIteText M·7个变体</strong><small>M / S 元素平铺展示，按压态在基础元素中直接查看</small></div><span className="list-card-kicker">VARIANT · 02</span></header>
      <div className="list-text-variant-grid">
        {textVariants.map(([label, size, withIcon, dualText, trailing], index) => (
          <VariantCard className="list-text-variant" key={label} contentClassName="list-text-variant-content" meta={<div className="list-variant-meta-bottom list-text-variant-meta-bottom">
              <div className="list-variant-tags">
                <span className="list-item-tag list-variant-index">V{String(index + 1).padStart(2, "0")}</span>
                <span className="list-item-tag list-variant-label">{label}</span>
              </div>
            </div>}>
            <ListIteText app={app} size={size} withIcon={withIcon} dualText={dualText} trailing={trailing} title="列表名称" description="副文本内容" onInspect={() => onInspect({ kind: "variant", name: "ListIteText · " + label, role: "ListIteText variant", node: "1731:8859", dimensions: dualText ? "320 × 60dp" : "320 × 48dp", spacing: "content inset 12dp / 4dp · trailing gap 4dp", colors: "ui-basic/bg/base-1 · ui-basic/text/1 · ui-basic/text/2", radius: "r/m3", android: "@layout/lenovo_list_ite_text" })} />
          </VariantCard>
        ))}
      </div>
    </article>
  );
}

function ListVariantsPreview({ apps, onInspect }) {
  return (
    <div className="list-variants-layout">
      <ListVariantsListItemAppCard apps={apps} onInspect={onInspect} />
      <ListVariantsListIteTextCard apps={apps} onInspect={onInspect} />
    </div>
  );
}


const rankingPlaceholderApps = (count) => Array.from({ length: count }, (_, index) => ({
  packageName: `ranking-placeholder-${index + 1}`,
  appName: "应用名称",
  description: "一句话描述一句话描述",
  iconUrl: "",
}));

const hotSearchTerms = [
  "暑期档电影票房",
  "新能源车下乡",
  "考研国家线公布",
  "城市夜跑路线",
  "轻食减脂食谱",
  "暴雨天气预警",
  "AI 换脸诈骗",
];

function HotSearchCard({ apps, onInspect, terms = hotSearchTerms, title = "热搜榜", specimen = true, fireIndex = null, disclosure = "icon-text" }) {
  const inspect = (name, node, dimensions, spacing) => onInspect({
    kind: "card-group",
    name,
    role: "热搜榜单卡",
    node,
    dimensions,
    spacing,
    colors: "ui-advanced/fill/list-item-card · ui-basic/line/4 · ui-basic/text/1 · ui-basic/text/2 · functional/red/6-4 · functional/graphite/5",
    typography: "SectionTitleBar S · Subtitle1 Bold 12 · ListIteText 标题 16/600/22",
    radius: "r/l1",
    variables: "fill_list_item_card · ui_basic_line_4 · r_l1 · functional_red_6_5_4 · functional_graphite_5 · p_list_item_2",
    android: "@layout/lenovo_card_group_hot_search",
  });
  /* 分组标题与编号上移到卡头 tabs，这里只保留分组内容。
     card 就是卡片本体：组件页在外面套展示画板，真机预览（specimen=false）直接铺进屏幕，
     两处共用同一份卡片结构与样式。 */
  const card = (
    <article
      className="hot-search-card"
      onClick={() => inspect("热搜榜单卡", "345:129899", "宽 328dp · 最小 261dp · 高度随内容（40 + 7 × 40dp）", "小标题 40dp（SectionTitleBar 小）· 内容区 7 × ListIteText S 40dp · 行间距 0 · 内容区左右与底部内距 8dp")}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          inspect("热搜榜单卡", "345:129899", "宽 328dp · 最小 261dp · 高度随内容（40 + 7 × 40dp）", "小标题 40dp（SectionTitleBar 小）· 内容区 7 × ListIteText S 40dp · 行间距 0 · 内容区左右与底部内距 8dp");
        }
      }}
      role="button"
      tabIndex={0}
    >
      <SectionTitleBar
        title={title}
        size="small"
        disclosure={disclosure}
        onMore={() => inspect("热搜榜单卡 · SectionTitleBar", "345:129899", "SectionTitleBar · S · 40dp 高", "小标题使用 Subtitle 1 Bold · 左右内距沿用组件自身变量", "ui-basic/text/2", "font/subtitle1-bold · screen_margin · app_group_padding")}
      />
      <div className="hot-search-content">
        {terms.map((term, index) => (
          <ListIteText
            key={term}
            app={apps[0] || { appName: "应用名称" }}
            size="S"
            withIcon={false}
            dualText={false}
            number={String(index + 1)}
            rankIndex={index + 1}
            title={term}
            /* fireIndex 有值时整张榜只保留一行火焰（真机预览随机落点）；
               组件页样件不传，维持每行都有火焰的既有展示。 */
            trailingIcon={fireIndex == null || index === fireIndex
              ? appUrl("/icons/figma/ic_fire_filled.svg")
              : undefined}
            onInspect={() => inspect(`热搜榜 · ${term}`, "345:129899", "ListIteText · S · 40dp · 单文本", `排名 ${index + 1} · 排名数字色 ${index === 0 ? "functional/red/6" : index === 1 ? "functional/red/5" : index === 2 ? "functional/red/4" : "functional/graphite/5"} · 尾缀 ic_fire_filled`, "ui-basic/text/1 · functional/red/6-4 · functional/graphite/5")}
          />
        ))}
      </div>
    </article>
  );
  if (!specimen) return card;
  return (
    <div className="ranking-group-grid">
      <section className="ranking-specimen">
        <header className="ranking-specimen-header">
          <strong>{title}</strong>
          <small>SectionTitleBar 小 + ListIteText · S ×7 · 高度跟随内容 · 最小宽 261</small>
        </header>
        <div className="ranking-canvas">{card}</div>
      </section>
    </div>
  );
}

function RankingCardGroup({ apps, onInspect, onOpenApp, onOpenTitle, specimen = true, groups = ["single", "three", "card"], cardTitle = "榜单", cardDisclosure = "icon", colorFamily, type = "应用", buttonAppearance: explicitButtonAppearance, interactiveInstall = false, threeTrack = specimen }) {
  const isGame = type === "秒玩" || type === "小游戏";
  /* 组件页样件固定 8 条（两屏可滑）；真机预览按屏数据给多少渲染多少，
     单行组的整卡数由画板列数决定（Phone 4 / Pad 竖 8 / Pad 横 12），
     另外多取 1 条，Pad 横屏要第 13 张才露得出图标。 */
  const singleRecords = apps.length >= 8
    ? apps.slice(0, specimen ? 8 : apps.length)
    : rankingPlaceholderApps(8);
  const rowRecords = apps.length >= 3 ? apps.slice(0, 3) : rankingPlaceholderApps(3);
  /* 3 行组按设计稿展示 5 列，每列 3 行；组件页至少补齐 15 条记录，
     真机预览由外层按屏数据每 3 条裁成一组。 */
  const threeRecords = threeTrack
    ? (apps.length >= 15 ? apps.slice(0, 15) : [...apps, ...rankingPlaceholderApps(15 - apps.length)].slice(0, 15))
    : rowRecords;
  /* 未指定色系时取九色序列首色；真机预览按轨道顺序传入，保证相邻卡片不同色。 */
  const rankingColor = colorFamily || rankingCardColorAt(0);
  const getSingleLabel = (app, index) => (apps.length >= 8 ? app.appName : `应用名称 ${index + 1}`);
  const inspect = (name, node, dimensions, spacing, colors, variables) => onInspect({
    kind: "card-group",
    name,
    role: "榜单卡组",
    node,
    dimensions,
    spacing,
    colors,
    typography: "RankingCard Title 16/22/600 · Name 16/22/600 · Description 12/400 · Action 12/400",
    radius: "r/l1 · r/m2 · r/full",
    variables,
    android: "@layout/lenovo_card_group_ranking_single · _three · _ranking",
  });
  /* 真机预览会传 onOpenApp：单行组 / 3 行组 / 排行卡里被点的应用都进自己的详情页；
     组件页不传时仍走原来的检查面板回调。 */
  const openOrInspect = (app, runInspect) => () => {
    if (onOpenApp) onOpenApp(app);
    else runInspect();
  };
  const pageItem = (app, index, label, node, spacing) => (
    <ListItemAppSpecimen
      key={app.packageName || `page-${index}`}
      app={app}
      mode="page"
      type={type}
      buttonAppearance={explicitButtonAppearance}
      interactiveInstall={interactiveInstall}
      onInspect={openOrInspect(app, () => inspect(label, node, "ListItemApp · Page · 332 × 80dp", spacing, "ui-basic/text/1 · ui-basic/text/2 · ui-basic/fill/element/2", "p_list_item_2 · g_list_item_3 · size_56"))}
    />
  );
  /* 分组标题与编号上移到卡头 tabs，这里只保留分组内容。
     三个分组各自就是「组件本体」：真机预览（specimen=false）只取本体按 groups 铺进屏幕，
     组件页仍套展示画板；卡片的视觉值全部来自 styles.css 的 .ranking-* class，不存在第二份实现。 */
  const single = (
    <div className="ranking-single" role="region" aria-label="单行组 · 横向滑动" tabIndex={0}>
      <div className="ranking-single-track">
        {singleRecords.map((app, index) => (
          <AppCollectionCard
            key={app.packageName || `collection-${index}`}
            app={app}
            type={type}
            size="M"
            buttonAppearance={explicitButtonAppearance}
            interactiveInstall={interactiveInstall && !isGame}
            onInspect={openOrInspect(app, () => inspect(`单行组 · ${getSingleLabel(app, index)}`, "2290:83511", "AppCollection · M · 组件页 82dp（Phone）/ 94dp（Pad）· 真机按整卡数 + 图标露边动态宽 · 图标 56dp", "元素左右 spacing/app_item_padding（8/14dp） · 上下 p_list_item_2 8dp · 轨道 0 · 横向滚动", "ui-basic/text/1 · ui-basic/fill/element/2 · functional/green/6", "app_item_padding · p_list_item_2 · size_56 · r_m3 · p_button_m1"))}
          />
        ))}
      </div>
    </div>
  );
  const threeGroup = (records, groupIndex) => (
    <div className="ranking-three" key={`three-group-${groupIndex}`} role="group" aria-label={`3行组 ${groupIndex + 1}`}>
      {records.map((app, index) =>
        pageItem(app, index, `3行组 ${groupIndex + 1} · ${app.appName}`, "2290:83511", "组间距 0 · 行间距 0 · ListItemApp Page 80dp"),
      )}
    </div>
  );
  const threeGroups = [];
  for (let index = 0; index < threeRecords.length; index += 3) {
    threeGroups.push(threeRecords.slice(index, index + 3));
  }
  /* threeTrack：单个 3 行组交付包需要与组件页画板一致的 5 组横滑，
     真机预览仍按屏数据只取一组（threeTrack 默认跟随 specimen）。 */
  const three = threeTrack ? (
    <div className="ranking-three-track" role="region" aria-label="3行组 · 横向滑动" tabIndex={0}>
      {threeGroups.map((group, index) => threeGroup(group, index))}
    </div>
  ) : threeGroup(rowRecords, 0);
  const card = (
    <article
      className="ranking-card"
      data-ranking-color={rankingColor}
      onClick={(event) => {
        /* 卡内的三行各自就是一个应用，行上的点击已经打开对应详情，
           这里只处理卡面空白处的点击，避免一次点击压两层详情。 */
        const nested = event.target.closest?.('button, [role="button"], a');
        if (nested && nested !== event.currentTarget) return;
        if (onOpenApp) onOpenApp(rowRecords[0]);
        else inspect("排行卡", "2290:83511", "328 × 246dp · 最小 261dp · SectionTitleBar 大 40dp + 内容区三等分", "标题区上 13dp 下 5dp（文本 / 图标底对齐）· 内容区左右 16dp 上 8dp 下 12dp · 两区间距 0 · Card 296 × 50dp ×3", "functional/{9 色}/5 → /1 · 8% 叠加 fill/list-item-card", "fill_list_item_card · line_1 · functional/5 · functional/1 · r_l1");
      }}
      onKeyDown={(event) => {
        /* 卡内三行各自也是可聚焦按钮：Enter / Space 在行上触发后
           会冒泡到卡面，这里只处理卡面自己获得焦点时的键盘操作。 */
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (onOpenApp) onOpenApp(rowRecords[0]);
          else inspect("排行卡", "2290:83511", "328 × 246dp · 最小 261dp · SectionTitleBar 大 40dp + 内容区三等分", "标题区上 13dp 下 5dp（文本 / 图标底对齐）· 内容区左右 16dp 上 8dp 下 12dp · 两区间距 0 · Card 296 × 50dp ×3", "functional/{9 色}/5 → /1 · 8% 叠加 fill/list-item-card", "fill_list_item_card · line_1 · functional/5 · functional/1 · r_l1");
        }
      }}
      role="button"
      tabIndex={0}
    >
      <span className="ranking-card-gradient" aria-hidden="true" />
      <div className="ranking-card-inner">
        <SectionTitleBar
          title={cardTitle}
          size="large"
          disclosure={cardDisclosure}
          /* 真机预览传 onOpenTitle：点标题整行（文字 + 尾缀）进排行卡二级页，
             内容区用二级页面应用列表。组件页不传，仍走原来的检查面板回调。 */
          onTitleClick={onOpenTitle}
          onMore={onOpenTitle || (() => inspect("排行卡 · SectionTitleBar", "2290:83511", "SectionTitleBar · M · 40dp 高", "标题左对齐 · 尾缀仅 Chevron", "ui-basic/text/1 · ui-basic/text/2", "font/title/16 · screen_margin"))}
        />
        <div className="ranking-card-content">
          {rowRecords.map((app, index) => (
            <span className="ranking-card-item" key={app.packageName || `card-${index}`}>
              <ListItemAppSpecimen
                app={app}
                mode="card"
                type={type}
                buttonAppearance={explicitButtonAppearance}
                interactiveInstall={interactiveInstall}
                onInspect={openOrInspect(app, () => inspect(`排行卡 · ${app.appName}`, "2290:83511", "ListItemApp · Card · 296 × 50dp · 内容区纵向三等分", "排行卡左右内距 16dp · 上下 12dp", "functional/{9 色}/5 → /1 · 8% 叠加 fill/list-item-card", "fill_list_item_card · functional/5 · functional/1"))}
              />
            </span>
          ))}
        </div>
      </div>
    </article>
  );
  /* 真机预览：只交组件本体，groups 决定这一屏出现哪几个分组。 */
  if (!specimen) {
    return (
      <>
        {groups.includes("single") && single}
        {groups.includes("three") && three}
        {groups.includes("card") && card}
      </>
    );
  }
  /* 组件页：本体外面套展示画板（卡头标题 + 画布）。 */
  const plate = (header, note, body) => (
    <section className="ranking-specimen">
      <header className="ranking-specimen-header">
        <strong>{header}</strong>
        <small>{note}</small>
      </header>
      <div className="ranking-canvas">{body}</div>
    </section>
  );
  return (
    <div className="ranking-group-grid">
      {plate("单行组", "横向滑动轮播 · 上下左右 padding 8dp", single)}
      {plate("3行组", "整体内距 0 4 0 4 · 5 组 · 组间 0 · 每组 ListItemApp Page ×3", three)}
      {plate("排行卡", "SectionTitleBar 大（上 13 / 下 5 · 底对齐）+ 内容区 8/16/12 padding ×3 · 固定 246 高", card)}
    </div>
  );
}

/* ---- 卡片组的四张卡：组件页与真机预览共用同一份实现 ----
 * 这里放的是卡片本身的结构（封面 / 渐变 / 播放 / 标题区 / 应用行 / 图标行）。
 * 组件页传的是样件内容（默认值），真机预览传真实应用数据；卡片的视觉值仍全部来自
 * styles.css 的 .card-group-* class，因此组件改动会同时命中两处，不存在第二份实现。 */
function CardGroupApplicationRow({
  icon,
  appName = "应用名称",
  description = "一句话描述一句话描述",
  dark = false,
  button = "安装",
  type = "应用",
  buttonAppearance: explicitButtonAppearance,
  interactiveInstall = false,
  onInspect,
}) {
  const isGame = type === "秒玩" || type === "小游戏";
  /* 游戏类统一为蓝色「秒玩」按钮与圆形图标；调用方若显式给了别的文案（例「查看」），
     保持调用方文案，只沿用游戏配色。 */
  const label = isGame && button === "安装" ? "秒玩" : button;
  const appearance = explicitButtonAppearance || (isGame ? "blue" : dark ? "white" : "default");
  return (
    <div className={`card-group-app-row ${dark ? "is-dark" : ""}`}>
      <AccessoryImage
        src={icon}
        alt={appName}
        size={50}
        game={isGame}
        className="is-app-ring"
      />
      <span className="card-group-app-copy"><strong>{appName}</strong><small>{description}</small></span>
      {label && (interactiveInstall && !isGame && label === "安装" ? (
        <InstallActionButton appearance={appearance} size="M" />
      ) : (
        <ButtonSpecimen appearance={appearance} size="M" label={label} onInspect={onInspect} />
      ))}
    </div>
  );
}

function CardGroupSupportiveCopy({
  title = "小编推荐主标题",
  description = "辅助文本辅助文本辅助文本",
  dark = false,
  button = null,
  onInspect,
}) {
  return (
    <div className={`card-group-supportive ${dark ? "is-dark" : ""}`}>
      <span className="card-group-supportive-copy"><strong>{title}</strong><small>{description}</small></span>
      {button && <ButtonSpecimen appearance={dark ? "white" : "default"} size="M" label={button} onInspect={onInspect} />}
    </div>
  );
}

/* 沉浸式卡：封面 + 渐变 + 可选播放按钮 + 可选标题区（引导语 / 标题 / 说明）
   + 应用行或图标行。组件页用「播放 + 应用行」，真机预览的探索页用「标题区 + 图标行」。 */
/* 封面取色缓存：同一张封面在多处出现时只采样一次。
   取色只读封面下半部分（渐变覆盖的区域），按 4bit/通道量化后统计占比，
   取像素数最多的那一桶的均值（与 scripts/sample-card-gradients.py 同一套主色算法），
   跳过近黑 / 低饱和像素，避免大面积白底或黑色边框赢下投票。
   跨域图片会污染 canvas，getImageData 抛错时保留 CSS 的兜底颜色，不影响封面显示。 */
const coverColorCache = new Map();

export const sampleCoverColor = (src, onColor) => {
  if (!src || typeof document === "undefined" || typeof Image === "undefined") return () => {};
  const cached = coverColorCache.get(src);
  if (cached) {
    onColor(cached);
    return () => {};
  }
  const image = new Image();
  let cancelled = false;
  image.crossOrigin = "anonymous";
  image.onload = () => {
    if (cancelled) return;
    try {
      const size = 32;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return;
      const sourceWidth = image.naturalWidth || image.width;
      const sourceHeight = image.naturalHeight || image.height;
      const startY = Math.max(0, Math.floor(sourceHeight * 0.55));
      context.drawImage(
        image,
        0,
        startY,
        sourceWidth,
        Math.max(1, sourceHeight - startY),
        0,
        0,
        size,
        size,
      );
      const { data } = context.getImageData(0, 0, size, size);
      /* 主色桶：key = 4bit 量化后的 RGB，value = [rSum, gSum, bSum, count]。 */
      const buckets = new Map();
      let fallbackRed = 0;
      let fallbackGreen = 0;
      let fallbackBlue = 0;
      let fallbackTotal = 0;
      for (let index = 0; index < data.length; index += 4) {
        const alpha = data[index + 3];
        if (alpha < 16) continue;
        const red = data[index];
        const green = data[index + 1];
        const blue = data[index + 2];
        fallbackRed += red;
        fallbackGreen += green;
        fallbackBlue += blue;
        fallbackTotal += 1;
        const max = Math.max(red, green, blue);
        const min = Math.min(red, green, blue);
        if (max === 0) continue;
        const saturation = (max - min) / max;
        const value = max / 255;
        if (saturation < 0.3 || value < 0.18) continue;
        const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
        const bucket = buckets.get(key);
        if (bucket) {
          bucket[0] += red;
          bucket[1] += green;
          bucket[2] += blue;
          bucket[3] += 1;
        } else {
          buckets.set(key, [red, green, blue, 1]);
        }
      }
      let winner = null;
      for (const bucket of buckets.values()) {
        if (!winner || bucket[3] > winner[3]) winner = bucket;
      }
      if (!winner) {
        if (fallbackTotal === 0) return;
        winner = [fallbackRed, fallbackGreen, fallbackBlue, fallbackTotal];
      }
      const value = `${Math.round(winner[0] / winner[3])} ${Math.round(winner[1] / winner[3])} ${Math.round(winner[2] / winner[3])}`;
      coverColorCache.set(src, value);
      onColor(value);
    } catch (error) {
      /* 跨域封面无法读取像素：保持兜底颜色，不阻断页面。 */
    }
  };
  image.onerror = () => {};
  image.src = src;
  return () => {
    cancelled = true;
    image.onload = null;
    image.onerror = null;
  };
};

function CardGroupImmersive({
  cover,
  play = false,
  heading = null,
  icons = [],
  appRow = null,
  interaction = {},
  onPlayerInspect,
}) {
  const [gradientRgb, setGradientRgb] = useState(null);
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  useEffect(() => {
    setGradientRgb(null);
    return sampleCoverColor(cover, setGradientRgb);
  }, [cover]);
  return (
    <article
      className={`card-group-immersive${pressed ? " is-pressed" : ""}`}
      data-theme="dark"
      data-gradient={gradientRgb ? "sampled" : "fallback"}
      style={gradientRgb ? { "--card-gradient-immersive-rgb": gradientRgb } : undefined}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <img className="card-group-cover" src={cover} alt="" />
      <span className="card-group-immersive-gradient" />
      {play && (
        <span className="card-group-player">
          <PlayerButton size="s" label="播放" onInspect={onPlayerInspect} />
        </span>
      )}
      {appRow && <span className="card-group-immersive-content">{appRow}</span>}
      {(heading || icons.length > 0) && (
        <span className="card-group-immersive-bottom">
          {heading && <span className="card-group-immersive-heading">{heading}</span>}
          {icons.length > 0 && <span className="card-group-immersive-icons">{icons}</span>}
        </span>
      )}
    </article>
  );
}

/* 重点内容突出卡 · 常规：顶部图片 + 应用行。
   结构与视觉与组件页的卡片本体一致，真机预览直接复用这一份。 */
export function CardGroupRegular({ cover, appRow = null, interaction = {} }) {
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  return (
    <article
      className={`card-group-regular${pressed ? " is-pressed" : ""}`}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <span className="card-group-regular-media"><img src={cover} alt="" /></span>
      {appRow}
    </article>
  );
}

/* 田字格卡组（v2_grid_banner）：单卡 160×160dp，三层结构 ——
   ① 背景层：从 functional 九个色系的 level-2 里取两种，做 45° 对角渐变；
   ② 文本层：title3/bold，居中，距卡顶 30dp；
   ③ 素材层：底部居中，安全区 160×106dp，素材超出安全区时由这里等比裁切。
   背景色由调用方按卡传入 CSS 变量，组件本身不写死颜色取值。 */
export function CardGroupGridBanner({
  title = "专区名称",
  art = null,
  from = "var(--color-functional-red-2)",
  to = "var(--color-functional-blue-2)",
  interaction = {},
}) {
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  return (
    <article
      className={`card-group-grid-banner${pressed ? " is-pressed" : ""}`}
      style={{ "--grid-banner-from": from, "--grid-banner-to": to }}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <span className="card-group-grid-banner-title">{title}</span>
      {art && (
        <span className="card-group-grid-banner-art">
          <img src={art} alt="" />
        </span>
      )}
    </article>
  );
}

/* 小编推荐·文本：封面 + 蒙层 + 辅助文案。
   遮罩取色与多应用卡同一套：按封面主色采样（sampleCoverColor），
   只差卡片自身的几何（79dp 高、无应用行）。 */
export function CardGroupEditorSingle({ cover, copy = null, interaction = {} }) {
  const [gradientRgb, setGradientRgb] = useState(null);
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  useEffect(() => {
    setGradientRgb(null);
    return sampleCoverColor(cover, setGradientRgb);
  }, [cover]);
  return (
    <article
      className={`card-group-editor-single${pressed ? " is-pressed" : ""}`}
      data-theme="dark"
      data-gradient={gradientRgb ? "sampled" : "fallback"}
      style={gradientRgb ? { "--card-gradient-single-rgb": gradientRgb } : undefined}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <img className="card-group-cover" src={cover} alt="" />
      <span className="card-group-editor-gradient is-single" />
      <span className="card-group-editor-single-content">{copy}</span>
    </article>
  );
}

/* 小编推荐 · 多应用：封面 + 蒙层 + 辅助文案 + 一行应用图标。 */
export function CardGroupEditorMulti({ cover, copy = null, icons = [], type = "应用", interaction = {} }) {
  const [gradientRgb, setGradientRgb] = useState(null);
  const isGame = type === "小游戏" || type === "秒玩";
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  useEffect(() => {
    setGradientRgb(null);
    return sampleCoverColor(cover, setGradientRgb);
  }, [cover]);
  return (
    <article
      className={`card-group-editor-multi ${isGame ? "is-game" : ""}${pressed ? " is-pressed" : ""}`}
      data-theme="dark"
      data-gradient={gradientRgb ? "sampled" : "fallback"}
      style={gradientRgb ? { "--card-gradient-multi-rgb": gradientRgb } : undefined}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <img className="card-group-multi-cover" src={cover} alt="" />
      <span className="card-group-editor-gradient is-multi" />
      <span className="card-group-editor-multi-content">
        {copy}
        <span className="card-group-multi-row">{icons}</span>
      </span>
    </article>
  );
}

/* 小编推荐 · 单应用：沿用多应用卡的封面 / 遮罩 / 文案结构，
   只把底部 80dp 图标行换成一条 ListItemAppPage Element 应用行。 */
export function CardGroupEditorAppSingle({ cover, copy = null, app = null, interaction = {}, onOpenApp }) {
  const [gradientRgb, setGradientRgb] = useState(null);
  const isGame = app?.type === "秒玩" || app?.type === "小游戏";
  const {
    onClick,
    onKeyDown,
    ...articleProps
  } = interaction;
  const { pressed, handlers, activate, activateByKeyboard } = usePressAction(onClick);
  useEffect(() => {
    setGradientRgb(null);
    return sampleCoverColor(cover, setGradientRgb);
  }, [cover]);
  return (
    <article
      className={`card-group-editor-multi card-group-editor-appsingle${pressed ? " is-pressed" : ""}`}
      data-theme="dark"
      data-gradient={gradientRgb ? "sampled" : "fallback"}
      data-press-motion="press"
      style={gradientRgb ? { "--card-gradient-multi-rgb": gradientRgb } : undefined}
      {...articleProps}
      {...handlers}
      onClick={(event) => {
        if (event.target.closest?.("button, a")) return;
        activate(event);
      }}
      onKeyDown={(event) => {
        onKeyDown?.(event);
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activateByKeyboard(event);
      }}
    >
      <img className="card-group-multi-cover" src={cover} alt="" />
      <span className="card-group-editor-gradient is-multi" />
      <span className="card-group-editor-multi-content">
        {copy}
        <span className="card-group-multi-row is-app">
          <ListItemAppSpecimen
            app={app || { appName: "应用名称", description: "一句话描述" }}
            type={app?.type || "应用"}
            dark
            hideDivider
            interactiveInstall={!isGame}
            disablePress={Boolean(onOpenApp)}
            onInspect={onOpenApp}
          />
        </span>
      </span>
    </article>
  );
}

function CardApplicationGroups({ apps = [], onInspect }) {
  const [activeGroup, setActiveGroup] = useState(0);
  const inspect = (name, node, dimensions, spacing) => onInspect({
    kind: "card-group",
    name,
    role: "卡片应用组",
    node,
    dimensions,
    spacing,
    colors: "ui-basic/text/1 · ui-basic/text/2 · ui-basic/bg/base-3 · functional/green/6",
    typography: "Title 1 Bold · Subtitle 2 Regular · Button 2 Regular",
    radius: "r/l1 · r/m2 · r/full",
    variables: "@style/title1-bold · @style/subtitle2-regular · @style/button2-regular · r_l1 · r_m2",
    android: "@layout/lenovo_card_application_group",
  });
  const inspectButton = (label) => (event) => {
    event?.stopPropagation?.();
    onInspect({
      kind: "card-group",
      name: label,
      role: "Button · Accessory Image 复用",
      node: "C-003 · C-017",
      dimensions: "Button M · 66 × 32dp · Accessory Image 应用 50 · 50 × 50dp",
      spacing: "图标 50dp · 元素间距 12dp · 按钮内距 12dp",
      colors: "ui-basic/fill/element/2 · functional/green/6 · on-accent/default",
      typography: "Title 1 Bold · Subtitle 2 Regular · Button 2 Regular",
      radius: "r/m2 · r/full",
      variables: "@style/title1-bold · @style/subtitle2-regular · @style/button2-regular · r_m2 · r_full",
      android: "@style/lenovo_button_m · @layout/lenovo_accessory_image_appicon",
    });
  };
  // 沉浸式与小编推荐卡固定为深色表面：卡内 token 直接作用域到暗黑模式，不随全局主题切换。
  /* 卡片结构全部走上面导出的 CardGroup*（组件页与真机预览共用同一份实现），
     这里只把样件内容与点击检查回调传进去。 */
  const applicationRow = (icon, extra = {}) => (
    <CardGroupApplicationRow icon={icon} onInspect={inspectButton("应用行 · 安装按钮")} {...extra} />
  );
  const supportiveCopy = (extra = {}) => (
    <CardGroupSupportiveCopy onInspect={inspectButton("小编推荐 · 查看按钮")} {...extra} />
  );
  /* 卡片组素材与真机预览同源：封面取本机 banner 库的常规池（真机预览的
     bannerCover 也用这份清单，见 src/banner-covers.js），应用图标 / 名称 /
     一句话描述取同一个应用数据源，不再引用 public/card-groups 的旧封面与旧图标。 */
  const bannerCover = (index) => {
    const list = BANNER_COVERS.regular;
    return list.length ? appUrl(list[index % list.length]) : null;
  };
  const appAt = (index) => apps[index] || null;
  const appIcon = (index) => appAt(index)?.iconUrl;
  const appName = (index) => appAt(index)?.appName || "应用名称";
  const appCopy = (index) => appAt(index)?.description || "一句话描述一句话描述";
  const multiIcons = Array.from({ length: 4 }, (_, offset) => appAt(4 + offset));
  const cardInteraction = (name, node, dimensions, spacing) => ({
    role: "button",
    tabIndex: 0,
    onClick: () => inspect(name, node, dimensions, spacing),
    onKeyDown: (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        inspect(name, node, dimensions, spacing);
      }
    },
  });
  /* 四个同级分组收进同一张大组卡：分组名进卡头 tabs，说明位显示当前组的 Figma 出处，
     Kicker 显示当前组编号；分组内的画布与卡片本体标记保持不变。 */
  const groups = [
    {
      key: "featured",
      label: "重点内容突出卡",
      note: "Figma 227:27232 · 沉浸式 / 常规",
      body: (
          <div className="card-group-canvas is-featured">
            <CardGroupImmersive
              cover={bannerCover(0)}
              play
              appRow={applicationRow(appIcon(0), { appName: appName(0), description: appCopy(0), dark: true, button: "安装" })}
              interaction={cardInteraction("重点内容突出卡 · 沉浸式", "227:27141", "328 × 246dp", "沉浸式视频 246dp · 底部信息区 80dp · 内距 12dp")}
              onPlayerInspect={(event) => { event?.stopPropagation?.(); inspect("重点内容突出卡 · 沉浸式 · Player S", "1293:144632", "Player Button S · 48 × 48dp · 图标 24 × 24dp", "未按压背景 ui_basic/text/3 · 图标 on-accent-default · 圆角 r_full"); }}
            />
            <CardGroupRegular
              cover={bannerCover(1)}
              appRow={applicationRow(appIcon(1), { appName: appName(1), description: appCopy(1), button: "安装" })}
              interaction={cardInteraction("重点内容突出卡 · 常规", "227:27231", "328 × 228dp", "顶部图片 148dp · 应用行 80dp · 内距 12dp")}
            />
          </div>
      ),
    },
    {
      key: "editor",
      label: "小编推荐",
      note: "Figma 230:27814 · 文本 / 单应用 / 多应用",
      body: (
          <div className="card-group-canvas is-editor">
            <CardGroupEditorSingle
              cover={bannerCover(2)}
              copy={supportiveCopy({ title: "小编推荐", description: appCopy(2), dark: true, button: "查看" })}
              interaction={cardInteraction("小编推荐·文本", "227:26345", "328 × 184dp", "图片 184dp · 蒙层 79dp · 内容内距 12dp")}
            />
            <CardGroupEditorAppSingle
              cover={bannerCover(4)}
              copy={supportiveCopy({ title: "小编推荐", description: appCopy(4), dark: true })}
              app={{ appName: appName(4), description: appCopy(4), iconUrl: appIcon(4) }}
              interaction={cardInteraction("小编推荐·单应用", "5133:235384", "328 × 246dp", "封面 166dp · 蒙层 71dp · 应用行 80dp")}
            />
            <CardGroupEditorMulti
              cover={bannerCover(3)}
              copy={supportiveCopy({ title: "小编推荐", description: appCopy(3), dark: true })}
              icons={multiIcons.map((item, offset) => (
                <AccessoryImage key={offset} src={item?.iconUrl} alt={item?.appName || "应用名称"} size={50} className="is-app-ring" />
              ))}
              interaction={cardInteraction("小编推荐 · 多应用", "227:27764", "328 × 246dp", "图片区域 172dp · 应用列表 74dp · 图标 50dp · 间距 12dp")}
            />
          </div>
      ),
    },
    {
      key: "ranking",
      label: "榜单卡组",
      note: "Figma 2290:83511 · 单行组 / 3行组 / 排行卡",
      body: <RankingCardGroup apps={apps} onInspect={onInspect} />,
    },
    {
      key: "hot-search",
      label: "热搜榜单卡",
      note: "Figma 345:129899 · 小标题 + 内容区",
      body: <HotSearchCard apps={apps} onInspect={onInspect} />,
    },
  ];
  const groupIndex = Math.min(activeGroup, groups.length - 1);
  const group = groups[groupIndex];
  return (
    <article className="list-group-card">
      <header className="list-card-header">
        <div className="list-card-header-copy">
          <strong>卡片组</strong>
          <small>{group.note}</small>
          <div className="segmented-control list-page-mode-tabs" role="tablist" aria-label="卡片组分组">
            {groups.map((entry, index) => (
              <button
                key={entry.key}
                type="button"
                role="tab"
                aria-selected={index === groupIndex}
                className={index === groupIndex ? "active" : ""}
                onClick={() => setActiveGroup(index)}
              >
                {entry.label}
              </button>
            ))}
          </div>
        </div>
        <span className="list-card-kicker">GROUP · {String(groupIndex + 1).padStart(2, "0")}</span>
      </header>
      <div className="card-group-tab-panel">{group.body}</div>
    </article>
  );
}

function ListItemAppSpecimen({ app, mode = "page", dark = false, type = "应用", showTag = false, searching = false, secondaryText = "", compactIcon = false, hideDivider = false, hideDescription = false, buttonLabel = null, buttonAppearance: explicitButtonAppearance, interactiveInstall = false, promoted = false, promoLeft = "", highlightName = false, onInstallStart, action = null, tags = null, informational = false, disablePress = false, className = "", onInspect }) {
  const isCard = mode === "card";
  const { pressed: pointerPressed, handlers: pressHandlers, activate, activateByKeyboard } = usePressAction(onInspect, {
    disabled: isCard || informational || disablePress,
  });
  const isGame = type === "秒玩" || type === "小游戏";
  /* 按钮外观可以显式覆盖到站点已有的 appearance 取值（沉浸式详情用 white：
     白色文字 + button_white-1 背景）；不写时仍按应用 / 深色语义回落。 */
  const buttonAppearance = explicitButtonAppearance || (isGame ? "blue" : dark ? "white" : "default");
  const navigate = (event) => {
    if (informational || event.target.closest?.("button, a")) return;
    if (disablePress) {
      event.stopPropagation();
      onInspect?.();
      return;
    }
    activate(event);
  };
  return (
    /* Figma ListItemAppPage Element pressed=on（981:140440）：整行根节点 80%
       不透明度，DividerInRow 一起变淡；内部内容层等比缩到 96%，分隔线位于
       根节点、不参与缩放。按压只作用于按钮以外的区域：指针落在安装按钮上时由
       按钮走自己的按压反馈，不压整行；Card 没有父级按压态。 */
    <article className={`list-item-app-specimen ${className ? className + " " : ""}${isCard ? "is-card" : "is-page"} ${dark ? "is-dark" : ""} ${isGame ? "is-game" : ""} ${compactIcon ? "has-50-icon" : ""} ${secondaryText ? "has-three-text-fields" : ""} ${hideDivider ? "is-no-divider" : ""} ${promoted ? "is-promoted" : ""} ${highlightName ? "is-keyword-hit" : ""} ${!isCard && !disablePress && pointerPressed ? "is-pressed" : ""}`} data-press-motion="press" style={promoted ? { "--dp-promo-left": promoLeft } : undefined} onClick={navigate} {...pressHandlers} onPointerDown={(event) => { if (disablePress) { event.stopPropagation(); return; } pressHandlers.onPointerDown(event); }} onKeyDown={informational ? undefined : (event) => { if (event.target !== event.currentTarget) return; if (event.key === "Enter" || event.key === " ") { event.preventDefault(); event.stopPropagation(); if (disablePress) onInspect?.(); else activateByKeyboard(event); } }} role={informational ? undefined : "button"} tabIndex={informational ? undefined : 0}>
      <span className="list-item-app-content">
        <span className={`list-item-app-icon ${isGame ? "is-game" : ""}`}>{app.iconUrl && <img src={app.iconUrl} alt="" />}</span>
        <span className="list-item-app-copy">
          <strong>{app.appName}</strong>
          {secondaryText && <small className="list-item-app-secondary">{secondaryText}</small>}
          {!hideDescription && <small>{app.description || "一句话描述"}</small>}
          {(tags || app.tags || showTag || searching) && <span className="list-item-app-tags">
            {tags || app.tags ? (tags || app.tags).map((t, idx) => (
              <span key={idx} className={"list-item-app-tag" + (t.hot ? " is-hot" : "")}>
                {typeof t === "string" ? t : t.label}
              </span>
            )) : showTag ? (
              <><span className="list-item-app-tag">社交</span><span className="list-item-app-tag is-hot">时效</span></>
            ) : null}
            {searching && <span className="list-item-app-tag is-muted">搜索中</span>}
          </span>}
        </span>
        {informational ? null : action ? (
          <span className="install-action-slot size-m">{action}</span>
        ) : interactiveInstall && !isGame ? (
          <InstallActionButton appearance={buttonAppearance} size="M" onStart={onInstallStart} />
        ) : (
          <ButtonSpecimen appearance={buttonAppearance} size="M" label={buttonLabel || (isGame ? "秒玩" : "安装")} onInspect={(event) => { event?.stopPropagation?.(); onInspect?.(); }} />
        )}
      </span>
    </article>
  );
}

function ListModuleHeading({ index, kicker, title, description }) {
  return (
    <div className="list-module-heading">
      <div className="list-module-heading-main">
        <span className="list-module-number">{index}</span>
        <div><span className="list-module-kicker">{kicker}</span><h2>{title}</h2><p>{description}</p></div>
      </div>
    </div>
  );
}

const LIST_FOUNDATION_FALLBACK_APP = { appName: "应用名称", description: "应用描述", iconUrl: "" };

// List 基础元素拆成 4 个独立下载入口：每个入口同时提供该元素的交互 Demo 与资源包。
const listPackageDownloads = [
  {
    id: "list-app-collection",
    label: "AppCollection · M / S",
    note: "M / S 元素 + 默认 / 沉浸式 / 秒玩",
    href: appUrl("/generated/packages/list-app-collection.zip"),
    demoHref: appUrl("/generated/packages/list-app-collection/demo/"),
  },
  {
    id: "list-item-app",
    label: "ListItemApp · Page / Card",
    note: "Page 5 个变体 + Card 元素",
    href: appUrl("/generated/packages/list-item-app.zip"),
    demoHref: appUrl("/generated/packages/list-item-app/demo/"),
  },
  {
    id: "list-ite-text",
    label: "ListIteText · M / S",
    note: "M / S 元素 + 7 个变体",
    href: appUrl("/generated/packages/list-ite-text.zip"),
    demoHref: appUrl("/generated/packages/list-ite-text/demo/"),
  },
  {
    id: "list-section-title-bar",
    label: "SectionTitleBar M / S",
    note: "M / S × 无尾缀 / 仅 Icon / Icon + 文字",
    href: appUrl("/generated/packages/list-section-title-bar.zip"),
    demoHref: appUrl("/generated/packages/list-section-title-bar/demo/"),
  },
];

function ListFoundationAppCollectionCard({ apps, onInspect }) {
  const app = apps[0] || LIST_FOUNDATION_FALLBACK_APP;
  const [selectedAppCollectionState, setSelectedAppCollectionState] = useState({ M: 0, S: 0 });
  const appCollectionStates = [
    ["默认", "M", "default", "default"],
    ["沉浸式", "M", "default", "white"],
    ["秒玩", "M", "default", "blue", "秒玩"],
    ["默认", "S", "default", "default"],
    ["沉浸式", "S", "default", "white"],
    ["秒玩", "S", "default", "blue", "秒玩"],
  ];
  return (
    <article className="list-group-card"><header className="list-card-header"><div className="list-card-header-copy"><strong>AppCollection · M / S</strong><small>M / S 分为独立白色卡片，侧边选择默认样式，组件本体支持按压交互</small></div><span className="list-card-kicker">ELEMENT · 01</span></header><div className="list-foundation-app-state-groups">{["M", "S"].map((size) => { const states = appCollectionStates.filter(([, itemSize]) => itemSize === size); const selectedIndex = Math.min(selectedAppCollectionState[size], states.length - 1); const [label, itemSize, itemState, appearance, type = "应用"] = states[selectedIndex]; const spec = getAppCollectionSpec(itemSize); return <section className="list-foundation-state-subset" key={size}><div className="list-subset-heading"><strong>{size}</strong><small>{spec.container}</small></div><div className="list-foundation-state-browser"><div className="list-foundation-state-tabs" role="tablist" aria-label={`AppCollection ${size} 状态`}>{states.map(([stateLabel], index) => <button type="button" role="tab" aria-selected={selectedIndex === index} className={selectedIndex === index ? "is-selected" : ""} key={stateLabel} onClick={() => setSelectedAppCollectionState((current) => ({ ...current, [size]: index }))}>{stateLabel}</button>)}</div><div className="list-foundation-state-specimen"><AppCollectionCard app={app} type={type} size={itemSize} state={itemState} buttonAppearance={appearance} onInspect={() => onInspect({ kind: "element", name: `AppCollection · ${label}`, role: "AppCollection Element", dimensions: `${itemSize} · ${spec.container} · Accessory Image ${spec.icon}`, spacing: `缩略图占位 ${spec.padding} · ${spec.spacing}`, typography: spec.typography, variables: spec.variables, colors: `${appearance} button · base_1`, radius: type === "秒玩" ? "999" : "Accessory Image radius", android: "@layout/lenovo_list_collection_card" })} /></div></div></section>; })}</div></article>
  );
}

function ListFoundationListItemAppCard({ apps, onInspect }) {
  const app = apps[0] || LIST_FOUNDATION_FALLBACK_APP;
  return (
    <article className="list-group-card"><header className="list-card-header"><div className="list-card-header-copy"><strong>ListItemApp · Page / Card</strong><small>Page 与 Card 使用两个独立白色子卡片，复用同一应用数据源</small></div><span className="list-card-kicker">ELEMENT · 02</span></header><div className="list-foundation-app-stack list-item-app-subset-grid"><section className="list-item-app-subset-card"><div className="list-subset-heading"><strong>Page</strong><small>ListItemAppPage Element · 332 × 80dp</small></div><ListItemAppSpecimen app={app} onInspect={() => onInspect({ kind: "element", name: "ListItemApp Page", role: "ListItemApp Page Element", node: "315:95067", dimensions: "332 × 80dp", spacing: "行高 80dp · Icon 区 80dp（56 + 12×2）· 内容区右内距 12dp · 文本与按钮间距 p_list_item_2 8dp", typography: "Title 1 Bold · 16sp/22sp · description text_2", colors: "ui-basic/bg/base-1 · ui-basic/text/1 · ui-basic/text/2", radius: "Accessory Image r_m3", android: "@layout/lenovo_list_item_app_page" })} /></section><section className="list-item-app-subset-card"><div className="list-subset-heading"><strong>Card</strong><small>ListItemAppCard Element · 296 × 50dp</small></div><ListItemAppSpecimen app={app} mode="card" onInspect={() => onInspect({ kind: "element", name: "ListItemApp Card", role: "ListItemAppCard Element", node: "222:3452", dimensions: "296 × 50dp · icon 50dp", spacing: "icon 50dp · 图标与文案视觉间距 12dp · 文本与按钮间距 p_list_item_2 8dp", typography: "Title 1 Bold · 16sp/22sp · description text_2", colors: "ui-basic/bg/base-1 · ui-basic/text/1 · ui-basic/text/2 · functional/green-6", radius: "Accessory Image r_m3 · Button r_full", android: "@layout/lenovo_list_item_app_card" })} /></section></div></article>
  );
}

function ListFoundationListIteTextCard({ apps, onInspect }) {
  return (
    <article className="list-group-card"><header className="list-card-header"><div className="list-card-header-copy"><strong>ListIteText · M / S</strong><small>默认态与尾缀元素按规格分组展示，按压反馈直接在组件本体交互查看</small></div><span className="list-card-kicker">ELEMENT · 03</span></header><div className="list-text-subset-grid"><section className="list-subset-block"><div className="list-subset-heading"><strong>M</strong><small>标准列表规格</small></div><ListIteTextPreview apps={apps} onInspect={onInspect} onlySize="M" /></section><section className="list-subset-block"><div className="list-subset-heading"><strong>S</strong><small>紧凑列表规格</small></div><ListIteTextPreview apps={apps} onInspect={onInspect} onlySize="S" /></section></div></article>
  );
}

function ListFoundationElements({ apps, onInspect }) {
  return (
    <div className="list-module-card-grid list-foundation-elements-grid">
      <ListFoundationAppCollectionCard apps={apps} onInspect={onInspect} />
      <ListFoundationListItemAppCard apps={apps} onInspect={onInspect} />
      <ListFoundationListIteTextCard apps={apps} onInspect={onInspect} />
      <SectionTitleBarVariants onInspect={onInspect} />
    </div>
  );
}

function ListCatalog({ apps, onInspect, references, componentIndex, packageId, code, showCode, setShowCode, setDownloadTarget, archive, specHref }) {
  return <div className="list-catalog">
    <section className="list-module list-module-foundation" id="foundation"><ListModuleHeading index="01" kicker="FOUNDATION · ELEMENTS" title="基础元素" description="四类基础元件独立呈现，点击任意元素可在右侧查看尺寸、颜色、变量与 Android 资源。" /><ListFoundationElements apps={apps} onInspect={onInspect} /></section>
    <section className="list-module list-module-variants" id="variants"><ListModuleHeading index="02" kicker="VARIANTS · FLAT" title="变体" description="只展示单个元件规格，所有变体平铺，不混入组合和独立状态模块。" /><ListVariantsPreview apps={apps} onInspect={onInspect} /></section>
  </div>;
}


/* 右侧栏动作：所有组件页统一给「预览 Demo + 下载资源包」，与 list 页一致。 */
function componentRailActions(page, title, setDownloadTarget) {
  const packageId = page === "bottom-action-bar" ? "bottom-action-bar" : page;
  const isList = page === "list";
  // 图标页没有独立交付包（generated/packages 下无 icon 目录），右栏不做失效的预览 / 下载链接。
  if (page === "icon") {
    return {
      demoHref: "",
      downloads: [],
      note: "图标为独立资源，没有交付包；请在内容区「图标目录」中逐个预览并下载 SVG。",
    };
  }
  const downloads = isList
    ? listPackageDownloads
    : [{ id: packageId, label: title, note: "Demo / XML / drawable / tokens", href: appUrl(`/generated/packages/${packageId}.zip`) }];
  return {
    demoHref: isList
      ? appUrl("/generated/list-demo/")
      : demoAssetUrl(`/generated/packages/${packageId}/demo/`),
    demoLabel: isList ? "内容区同源预览 · 4 个基础元素" : `打开 ${title} 交互预览`,
    downloads,
    onDownload: (item) =>
      setDownloadTarget({ href: item.href, label: `${componentNumbers[page]} ${item.label} 资源包` }),
  };
}

/* 组件页内容区统一编号：模块 01 = 基础元素，模块 02 = 变体。 */
/* 页面编排层：模块与卡片直接复用 list 模块的模板类，保证信息结构、层级与
   内距和 list 内容区完全一致；组件本体只作为卡片体内容传入，不做任何包装修改。 */
function ComponentModuleSection({ index, kicker, title, description, id, children }) {
  return (
    <section className="list-module component-content-module" id={id}>
      <ListModuleHeading index={index} kicker={kicker} title={title} description={description} />
      {children}
    </section>
  );
}

function ComponentModuleCard({ kicker, aside, title, description, className = "", children }) {
  return (
    <article className={["list-group-card", className].filter(Boolean).join(" ")}>
      <header className="list-card-header">
        <div className="list-card-header-copy">
          <strong>{title}</strong>
          {description && <small>{description}</small>}
        </div>
        {(kicker || aside) && (
          <div className="component-card-header-aside">
            {kicker && <span className="list-card-kicker">{kicker}</span>}
            {aside}
          </div>
        )}
      </header>
      <div className="component-module-card-body">{children}</div>
    </article>
  );
}

/* 组件本体隔离：只显示 Demo 里的目标节点，其余节点隐藏；目标节点的祖先链改为
   display:contents，让它直接参与 body 的居中排版。
   这里只决定「显示哪一块」，不新增、不删除、不覆盖任何组件本体样式。
   预览模块按 steps 逐块隔离：Demo 重建 DOM 后由 MutationObserver 自动重新隔离。 */
function isolateComponentFrame(frame, { selector, activate = [], theme, hide = [], onAdvance, scale = 1, readOnly = false, activateOnce = false, text = "", fitToStage = true } = {}) {
  const doc = frame?.contentDocument;
  const win = frame?.contentWindow;
  if (!doc || !doc.body) return false;
  /* 组件卡是独立文档：注入同一份渐显样式，跟着主站一起渐显。 */
  if (theme) applyDocumentTheme(doc, theme);
  const ensureStyle = () => {
    let style = doc.getElementById("codex-isolate-style");
    if (!style) {
      style = doc.createElement("style");
      style.id = "codex-isolate-style";
      doc.head.append(style);
    }
    /* 隔离层只做两件事：把目标节点放进一个居中的舞台，以及给目标节点挂
       hover 虚线。它不覆盖任何组件本体样式（尺寸、颜色、圆角保持原样）。 */
    /* hide 支持两种写法：选中容器本身（例 `.toolbar`）时连子级一并隐藏；
       选中容器内部元素（例 `[data-x]`）时只隐藏该元素。 */
    const hideRule = hide
      .map((item) => item + (item.startsWith(".") ? "," + item + " *" : "") + "{display:none!important}")
      .join("");
    style.textContent =
      "html,body{height:100%!important;min-height:0!important;margin:0!important;padding:0!important;background:transparent!important;overflow:hidden!important}" +
      /* 用 flex 居中：组件本体比 148dp 内容行大时向两侧溢出并保持居中，
         后面的等比缩小（fit）才会以内容行中心为基准，不会只裁掉底部。 */
      "body{display:flex!important;align-items:center!important;justify-content:center!important}" +
      /* fitToStage=false（例 Grid Tab 的 Pad 800dp）：本体保留原生尺寸，
         不按卡片宽度等比缩小，放不下时改用舞台内横向滚动查看。
         safe center —— 放得下时居中，超出时贴左起点可滚动，避免居中溢出裁掉左侧。 */
      (fitToStage
        ? ""
        : "html,body{overflow-x:auto!important;overflow-y:hidden!important}body{justify-content:safe center!important;padding-inline:5px!important}") +
      "[data-component-isolated]{margin:0!important}" +
      "[data-component-isolated]:hover{outline:1px dashed var(--color-ui-basic-text-1,#202421)!important;outline-offset:4px!important}" +
      hideRule;
  };
  /* 切换状态前先清掉上一次隔离写下的内联样式，否则下一步的目标节点会被旧的
     display:none 挡住。只清理隔离层自己标记过的节点。 */
  const clearIsolation = () => {
    doc.querySelectorAll("[data-codex-hidden]").forEach((node) => {
      node.style.removeProperty("display");
      node.removeAttribute("data-codex-hidden");
    });
    doc.querySelectorAll("[data-codex-contents]").forEach((node) => {
      node.style.removeProperty("display");
      node.removeAttribute("data-codex-contents");
    });
    doc.querySelectorAll("[data-component-isolated]").forEach((node) => {
      node.removeAttribute("data-component-isolated");
      node.style.removeProperty("margin");
      node.style.removeProperty("transform");
      node.style.removeProperty("transform-origin");
    });
  };
  const isolate = () => {
    const element = selector ? doc.querySelector(selector) : doc.body.firstElementChild;
    if (!element) return false;
    ensureStyle();
    clearIsolation();
    const ancestors = [];
    for (let node = element.parentElement; node && node !== doc.body; node = node.parentElement) ancestors.push(node);
    doc.body.querySelectorAll("*").forEach((node) => {
      if (node === element || element.contains(node) || ancestors.includes(node)) return;
      node.style.setProperty("display", "none", "important");
      node.setAttribute("data-codex-hidden", "");
    });
    ancestors.forEach((node) => {
      node.style.setProperty("display", "contents", "important");
      node.setAttribute("data-codex-contents", "");
    });
    element.setAttribute("data-component-isolated", "");
    element.style.setProperty("margin", "0", "important");
    /* 编排层占位文案：只替换隔离出来的这一处可见文字，组件本体自己的 Markup / 样式
       仍是 Demo 原件（例 Tag 卡展示「权威标签 / 时效标签 / 社交标签」而不是具体语意例句）。 */
    if (text) {
      const labelNode = element.querySelector("span") || element;
      labelNode.textContent = text;
    }
    /* 预览模块：点样件本体即可推进状态，页面层不额外放状态按钮。监听挂在
       document 的捕获阶段——部分 Demo 点击后会重建 DOM 或阻止冒泡，
       挂在元素上的监听会丢；具体推进哪一步由预览卡按当前步骤决定。 */
    if (!doc.documentElement.hasAttribute("data-component-preview-bound")) {
      doc.documentElement.setAttribute("data-component-preview-bound", "");
      doc.addEventListener("click", (event) => {
        const isolated = doc.querySelector("[data-component-isolated]");
        const target = event.target;
        if (!isolated || !target || typeof target.closest !== "function") return;
        if (!isolated.contains(target)) return;
        const advance = doc.__codexPreviewAdvance;
        if (typeof advance === "function") advance();
      }, true);
    }
    doc.__codexPreviewAdvance = typeof onAdvance === "function" ? onAdvance : null;
    /* Demo 重建 DOM 时隔离标记会一起丢失，重建后自动重新隔离，避免露出整个 Demo 外壳。
       这里固定一个转发函数：它总是调用「当前」的隔离实现，不会拿到上一步的旧闭包。 */
    if (!doc.documentElement.hasAttribute("data-component-observer-bound")) {
      doc.documentElement.setAttribute("data-component-observer-bound", "");
      doc.__codexReisolate = () => {
        const current = doc.__codexIsolate;
        if (typeof current === "function") current();
      };
      const observer = new MutationObserver(() => {
        if (doc.querySelector("[data-component-isolated]")) return;
        const reisolate = doc.__codexReisolate;
        if (typeof reisolate === "function") (win || window).requestAnimationFrame(reisolate);
      });
      observer.observe(doc.body, { childList: true, subtree: true });
    }
    /* 静置卡只读：基础元素与变体卡展示的是「当前状态」，点击推进交互只属于顶部的
       交互预览模块，否则点一下就会和后面的状态卡混淆。这里在捕获阶段吞掉 Demo
       自身的指针 / 键盘事件，让卡片停在当前状态；不能改用 pointer-events:none，
       那会把组件本体的 hover 虚线一起干掉。 */
    if (readOnly && !doc.documentElement.hasAttribute("data-component-readonly-bound")) {
      doc.documentElement.setAttribute("data-component-readonly-bound", "");
      /* 只读卡里仍可滚动的横向容器（例 Grid Tab Phone 360dp 的 Element 条）：
         先在 target 的祖先链里找「内容确实溢出、且 overflow-x 允许滚动」的元素，
         找不到再退回文档根，都没有就返回 null（普通静置卡）。
         必须同时看 overflow-x：隔离层会给 html / body 写 overflow:hidden，
         这类元素虽然 scrollWidth 略大于 clientWidth（卡片边框差几个像素），
         但按设计不该被拖动，否则整张卡会被挪动几个像素。 */
      const canScrollX = (node) => {
        if (!node || node.nodeType !== 1) return false;
        if (node.scrollWidth <= node.clientWidth + 1) return false;
        return ["auto", "scroll"].includes(doc.defaultView.getComputedStyle(node).overflowX);
      };
      const horizontalScroller = (start) => {
        for (let node = start; node && node.nodeType === 1; node = node.parentElement) {
          if (canScrollX(node)) return node;
        }
        const root = doc.scrollingElement || doc.documentElement;
        return canScrollX(root) ? root : null;
      };
      /* 鼠标拖拽横滑：pointerdown 记起点与初始 scrollLeft，pointermove 期间同步 scrollLeft。
         触控板的横向滚动交给下面的 wheel；鼠标没有横向轴，所以在这里补一条拖拽路径，
         让「Element 跟随内容、支持左右滑动」在不接触控板时也能操作。 */
      let dragScroller = null;
      let dragStartX = 0;
      let dragStartLeft = 0;
      let dragMoved = false;
      const swallow = (event) => {
        /* 页面编排层自己触发的激活（activate）是程序化 click，需要放行一次；
           用户真实点击 / 键盘 / 触摸一律吞掉，让静置卡停在当前状态。 */
        if (doc.documentElement.hasAttribute("data-component-activating")) return;
        if (event.type === "pointerdown" && event.button === 0 && event.target && typeof event.target.closest === "function") {
          const scroller = horizontalScroller(event.target);
          if (scroller) {
            dragScroller = scroller;
            dragStartX = event.clientX;
            dragStartLeft = scroller.scrollLeft;
            dragMoved = false;
            /* 拦掉原生拖拽（Element 里有 img）与文字选择，拖动手势只用来滚动。 */
            if (event.cancelable) event.preventDefault();
          }
        } else if (event.type === "pointermove" && dragScroller) {
          /* 在卡片外松开时收不到 pointerup，用 buttons === 0 兜底结束拖动，
             否则之后单纯的移动（未按键）会一直被当成拖拽。 */
          if (event.buttons === 0) {
            dragScroller = null;
            dragMoved = false;
          } else {
            const offset = event.clientX - dragStartX;
            if (!dragMoved && Math.abs(offset) > 2) dragMoved = true;
            if (dragMoved) dragScroller.scrollLeft = dragStartLeft - offset;
          }
        } else if ((event.type === "pointerup" || event.type === "pointercancel") && dragScroller) {
          /* 拖动结束后清空；拖动全程吞掉事件，不会顺手触发 Demo 的选中态。 */
          dragScroller = null;
          dragMoved = false;
        }
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === "function") event.stopImmediatePropagation();
      };
      [
        "pointerdown", "pointerup", "pointermove",
        "mousedown", "mouseup", "mousemove", "click", "dblclick", "contextmenu",
        "touchstart", "touchend", "touchmove",
        "keydown", "keypress", "keyup", "submit", "change", "input",
      ].forEach((type) => doc.addEventListener(type, swallow, true));
      /* 静置卡默认吞掉滚轮，避免卡片跟着 Demo 页面滚动。若目标处在横向可滚动的
         元素里（例 Grid Tab 的 Element 条），把滚轮转成横向滚动，保留「可横滑」语义。 */
      doc.addEventListener(
        "wheel",
        (event) => {
          const scroller = horizontalScroller(event.target);
          const delta = event.deltaX || (event.shiftKey ? event.deltaY : 0);
          if (scroller) {
            if (event.cancelable) event.preventDefault();
            scroller.scrollLeft += delta || event.deltaY;
            return;
          }
          if (event.cancelable) event.preventDefault();
        },
        { capture: true, passive: false },
      );
    }
    doc.__codexIsolate = isolate;
    /* 组件本体尺寸超过卡片内容行（148dp 高）时等比缩小到刚好放下，比例不变。
       四周留 5dp 余量，正好容下组件变体的 hover 虚线（4dp 偏移 + 1dp 线宽）。 */
    const FIT_INSET = 5;
    const fit = () => {
      if (!fitToStage) return;
      const availWidth = doc.documentElement.clientWidth;
      const availHeight = doc.documentElement.clientHeight;
      const rect = element.getBoundingClientRect();
      if (!availWidth || !availHeight || !rect.width || !rect.height) return;
      const fitScale = Math.min(
        scale,
        (availWidth - FIT_INSET * 2) / rect.width,
        (availHeight - FIT_INSET * 2) / rect.height,
      );
      element.style.setProperty("transform-origin", "center", "important");
      element.style.setProperty("transform", fitScale < 0.998 ? "scale(" + fitScale + ")" : "none", "important");
    };
    requestAnimationFrame(fit);
    return true;
  };
  if (activate.length) {
    /* activateOnce 的激活控件只点一次：这类控件是「切换」语义（例 .demo-button 的
       .is-pressed 靠点击开关），主题切换或重新隔离时再点一次会把状态翻回去。
       其余激活控件是「渲染」语义，每次重新隔离都要重新执行。 */
    const activateDoneKey = "data-component-activate-done";
    if (!activateOnce || !doc.documentElement.hasAttribute(activateDoneKey)) {
      doc.documentElement.setAttribute("data-component-activating", "");
      try {
        activate.forEach((control) => doc.querySelector(control)?.click());
      } finally {
        doc.documentElement.removeAttribute("data-component-activating");
      }
      if (activateOnce) doc.documentElement.setAttribute(activateDoneKey, "");
      /* JS 渲染型 Demo 点击后会重建 DOM：先按当前 DOM 隔离一次，避免露出完整演示页，
         重建完成后再补一次，保证状态切换后仍然只显示目标节点。 */
      isolate();
    }
    (win || window).requestAnimationFrame(isolate);
    return true;
  }
  return isolate();
}

export function UninstallFeedbackSample({ kind, theme, label, toastIcon = true }) {
  const loading = kind === "loading";
  const frameRef = useRef(null);
  const item = componentModulePlan[loading ? "empty-state" : "toast"][0].groups[0].items
    .find((entry) => entry.key === (loading ? "loading-v" : toastIcon ? "icon-text" : "text"));
  const isolate = () => {
    const frame = frameRef.current;
    if (!frame?.contentDocument?.querySelector(item.selector)) return;
    isolateComponentFrame(frame, {
      ...item,
      theme,
      fitToStage: false,
      readOnly: true,
      activate: loading ? item.activate : item.activate.slice(0, 1),
      hide: loading ? [".empty-demo-loading > :not(.empty-demo-spinner)"] : [],
    });
    if (!loading) {
      const copy = frame.contentDocument.querySelector(".toast-demo-component span");
      if (copy) copy.textContent = label;
    }
  };
  useEffect(isolate, [theme, label, toastIcon]);
  return <iframe ref={frameRef} title={label} aria-hidden="true" tabIndex={-1}
    src={demoAssetUrl(loading ? "/generated/packages/empty-state/demo/" : "/generated/packages/toast/demo/")}
    onLoad={isolate} />;
}

const pullFeedbackVariants = componentModulePlan["pull-to-refresh"]
  .flatMap((group) => group.groups.flatMap((entry) => entry.items));

export function ResourceLoadingPreview({ theme, phase, open }) {
  const variant = pullFeedbackVariants.find((item) => item.key === (phase === "success" ? "success" : "loading"));
  const label = phase === "success" ? "已为你推荐新的资源" : "正在加载...";
  const frameRef = useRef(null);
  const isolate = () => {
    const frame = frameRef.current;
    const doc = frame?.contentDocument;
    if (!doc?.querySelector(variant.selector)) return;
    isolateComponentFrame(frame, {
      ...variant,
      theme,
      readOnly: true,
      fitToStage: false,
    });
    const sample = doc.querySelector(variant.selector);
    sample.lastElementChild.textContent = label;
    sample.tabIndex = -1;
    sample.setAttribute("aria-hidden", "true");
  };
  useEffect(isolate, [theme, phase]);
  return (
    <div className="dp-resource-feedback" data-open={open}
      data-phase={phase}
      role="status" aria-label={open ? label : undefined} aria-hidden={!open}>
      <iframe
        ref={frameRef}
        title="资源加载反馈"
        aria-hidden="true"
        tabIndex={-1}
        src={demoAssetUrl("/generated/packages/pull-to-refresh/demo/")}
        onLoad={isolate}
        style={{ display: "block", border: 0, width: "100%", height: "var(--dp-resource-feedback-height)", pointerEvents: "none" }}
      />
    </div>
  );
}

/* 预览模块：一个组件页顶部只放交互预览。模块里的样件按 list 卡片一条一张平铺：
   只有一条样件时（大多数组件页）大组卡本身就是那张卡，不再套第二层卡片；有多条
   同等级样件时（例 Tabs 的文本 / 图片 / 分段 / Chips 四种规格）一条一张卡，卡头
   写明该规格的名称与当前状态。状态一律由点击组件本体推进，页面层不额外放状态按钮。 */
function ComponentPreviewModule({ page, title, theme, src, preview, onInspect }) {
  const entries = Array.isArray(preview.entries) && preview.entries.length ? preview.entries : [preview];
  const multiple = entries.length > 1;
  return (
    <ComponentModuleSection
      id="preview"
      index="01"
      kicker="PREVIEW · INTERACTION"
      title="预览"
      description={
        preview.description ||
        "只保留一个最常用规格的交互样件，点击组件本体走完整状态流；按压、重试、更新、禁用等边界态保留在变体模块。"
      }
    >
      <div className={"list-module-card-grid" + (multiple ? "" : " is-single")}>
        {entries.map((entry, index) => (
          <ComponentPreviewCard
            key={entry.cardTitle || "preview-" + index}
            page={page}
            title={title}
            theme={theme}
            src={src}
            preview={entry}
            index={index}
            onInspect={onInspect}
          />
        ))}
      </div>
    </ComponentModuleSection>
  );
}

/* 预览卡：预览模块里的一条交互样件，一条样件一张卡，卡片形态与 list 内容区一致——
   大组卡本身就是那张卡，卡头写明规格名称、说明与当前状态胶囊，卡片体固定为 list
   母版的内容行高度（200dp - 52dp），组件本体在其中垂直居中。多状态样件按 steps
   逐块隔离：点击样件本体推进到下一步，状态胶囊跟随当前步骤。 */
function ComponentPreviewCard({ page, title, theme, src, preview, index = 0, onInspect }) {
  const frameRef = useRef(null);
  const [ready, setReady] = useState(false);
  const steps = preview.steps || [];
  const [stepIndex, setStepIndex] = useState(0);
  /* Button 的安装流在 Demo 里没有状态机，只有基础按钮与静态进度按钮，
     所以预览模块直接使用同一套设计变量拼出的安装流样件（组件本体未被改动）。 */
  const [installState, setInstallState] = useState("default");
  const [progress, setProgress] = useState(0);
  const step = steps[Math.min(stepIndex, steps.length - 1)];
  const isolate = () => {
    if (!step) return;
    if (
      isolateComponentFrame(frameRef.current, {
        selector: step.selector,
        activate: step.activate,
        theme,
        hide: preview.hide,
        scale: preview.scale,
        onAdvance:
          steps.length > 1 ? () => setStepIndex((index) => (index + 1) % steps.length) : undefined,
      })
    )
      setReady(true);
  };
  useEffect(() => {
    isolate();
  }, [theme, stepIndex]);
  const stateLabel = preview.install
    ? installStates.find(([value]) => value === installState)?.[1] || "默认安装"
    : steps.length > 1 && step
      ? step.label
      : preview.flow;
  const inspectPayload = () =>
    onInspect?.({
      kind: "preview",
      name: preview.cardTitle,
      role: "Component preview",
      node: preview.install
        ? `页面编排层 · 强调绿 Button ${preview.size || "M"} 安装流样件`
        : "Demo · " + step?.selector,
      dimensions: "组件本体原样尺寸",
      spacing: "卡片内容行居中，状态由点击组件本体推进，页面层不额外提供状态按钮",
      colors: "Semantic Light / Dark pair",
      typography: "Component typography",
      radius: "Component radius",
      android: "@layout/lenovo_" + String(page).replaceAll("-", "_"),
    });
  const stage = preview.install ? (
    <div className="component-install-preview" onClick={(event) => event.stopPropagation()}>
      <InstallButtonPreview
        appearance={preview.appearance || "green"}
        size={preview.size || "M"}
        installState={installState}
        setInstallState={setInstallState}
        progress={progress}
        setProgress={setProgress}
        hideControls
      />
    </div>
  ) : (
    <span className={"component-variant-frame" + (ready ? " is-ready" : "")}>
      <iframe
        ref={frameRef}
        src={src}
        title={(preview.cardTitle || "组件") + " 交互预览"}
        loading="lazy"
        onLoad={isolate}
      />
    </span>
  );
  return (
    <ComponentModuleCard
      className="component-preview-card-flat"
      kicker={"PREVIEW · " + String(index + 1).padStart(2, "0")}
      aside={<span className="list-item-tag component-preview-state">{stateLabel}</span>}
      title={preview.cardTitle}
      description={preview.cardNote}
    >
      <div className="component-preview-flat" onClick={inspectPayload} role="presentation">
        {stage}
      </div>
    </ComponentModuleCard>
  );
}

/* 变体卡：复用 list 的卡片母版（200dp + 52dp 底部辅助信息带），组件本体原样居中。 */
function ComponentVariantCard({ page, title, variant, variantIndex, src, theme, onInspect }) {
  const frameRef = useRef(null);
  const stopSegmentedFit = useRef(null);
  const [ready, setReady] = useState(false);
  /* 编排层样件卡（安装全流程 / ProgressButton 进度卡）都由基础元素拼出，
     其余卡都是 Demo 内的组件本体。 */
  const isSample = variant.sample === "install";
  const isolate = () => {
    if (isSample) {
      setReady(true);
      return;
    }
    /* 静置卡只读：基础元素与变体只展示当前状态，交互留给顶部预览模块。 */
    if (
      isolateComponentFrame(frameRef.current, {
        selector: variant.selector,
        activate: variant.activate,
        theme,
        readOnly: true,
        activateOnce: variant.activateOnce,
        text: variant.text,
        /* Grid Tab 的 Phone 360dp / Pad 800dp 都按本体原生尺寸展示：
           缩小会让 Pad 的 40dp 高度和 20dp 图标与 Phone 不一致，宽度也就不是 800dp 了。 */
        fitToStage: variant.fitToStage !== false,
      })
    ) {
      if (page === "tabs" && variant.key.startsWith("segmented-")) {
        stopSegmentedFit.current?.();
        const doc = frameRef.current.contentDocument;
        const track = doc.querySelector("[data-component-isolated] .tabs-demo-segmented-track");
        if (track) {
          if (!doc.getElementById("segmented-tab-fit-style")) {
            const style = doc.createElement("style");
            style.id = "segmented-tab-fit-style";
            style.textContent = segmentedTabFitCss;
            doc.head.append(style);
          }
          track.setAttribute("data-fit-labels", "");
          stopSegmentedFit.current = observeSegmentedTabFit(track);
        }
      }
      setReady(true);
    }
  };
  useEffect(() => {
    isolate();
    return () => stopSegmentedFit.current?.();
  }, [theme, variant.selector, variant.key]);
  return (
    <VariantCard
      className="list-page-variant component-variant-card"
      contentClassName="list-page-variant-content"
      onClick={() =>
        onInspect?.({
          kind: "variant",
          name: title + " · " + variant.label,
          role: "Component variant",
          node: isSample
            ? `页面编排层 · ${title} ${variant.appearance === "white" ? "白色" : "默认"} ${variant.label} 样件`
            : variant.text
              ? `Demo · ${variant.selector} · 占位文案「${variant.text}」`
              : "Demo · " + variant.selector,
          dimensions: variant.note || "组件本体原样尺寸",
          spacing: "组件本体原样呈现，页面层只调整信息结构",
          colors: "Semantic Light / Dark pair",
          typography: "Component typography",
          radius: "Component radius",
          android: "@layout/lenovo_" + String(page).replaceAll("-", "_"),
        })
      }
      meta={
        <div className="list-variant-meta-bottom">
          <div className="list-variant-tags">
            <span className="list-item-tag list-variant-index">V{String(variantIndex + 1).padStart(2, "0")}</span>
            <span className="list-item-tag list-variant-label">{variant.label}</span>
          </div>
          {variant.note && <small>{variant.note}</small>}
        </div>
      }
    >
      {isSample ? (
        <span className="component-variant-frame is-sample is-ready">
          <InstallStateSample sample={variant.sampleState} appearance={variant.appearance} size={variant.size} />
        </span>
      ) : (
        <span className={"component-variant-frame" + (ready ? " is-ready" : "")}>
          <iframe
            ref={frameRef}
            src={src}
            title={title + " · " + variant.label + " 组件本体"}
            loading="lazy"
            onLoad={isolate}
          />
        </span>
      )}
    </VariantCard>
  );
}

/* 大组卡：与 list 一致，卡片头顺序 fixed 为 strong → small → tabs，Kicker 右对齐。
   tabs 只在同层级存在 2 个以上分组时出现，位置固定在标题下面。 */
function ComponentGroupCard({ module, page, title, theme, src, onInspect }) {
  const [activeGroup, setActiveGroup] = useState(0);
  const groups = module.groups;
  const groupIndex = Math.min(activeGroup, groups.length - 1);
  const group = groups[groupIndex];
  const isTitleBarModeVariants = page === "title-bar-secondary" && module.cardKicker === "VARIANT · 01";
  /* 部分基础元素卡需要整行承载（例 Grid Tab 的 Pad 800dp），由卡片标记指定单列网格类名。 */
  const variantGridExtraClass = module.variantGridClass ? " " + module.variantGridClass : "";
  /* 基础元素模块里一个元件就是一张卡，卡名（module.cardTitle）比模块名更具体，
     变体卡的名称沿用卡名，模块名作为兜底。 */
  const variantTitle = module.cardTitle || title;
  /* 分节下的卡片沿用同一条轨道编号：V 序号在整组内连续，不在每节里重新从 01 开始。 */
  let runningIndex = 0;
  const subsetOffsets = (group.subsets || []).map((subset) => {
    const offset = runningIndex;
    runningIndex += subset.items.length;
    return offset;
  });
  return (
    <article className="list-group-card">
      <header className="list-card-header">
        <div className="list-card-header-copy">
          <strong>{module.cardTitle}</strong>
          <small>{module.cardNote}</small>
          {groups.length > 1 && (
            <div className="segmented-control list-page-mode-tabs" role="tablist" aria-label={module.title + " 分组"}>
              {groups.map((entry, index) => (
                <button
                  key={entry.key}
                  type="button"
                  role="tab"
                  aria-selected={index === groupIndex}
                  className={index === groupIndex ? "active" : ""}
                  onClick={() => setActiveGroup(index)}
                >
                  {entry.label}
                </button>
              ))}
            </div>
          )}
        </div>
        <span className="list-card-kicker">{module.cardKicker}</span>
      </header>
      {group.subsets ? (
        /* 同层级下还有多组时（例：Button 本体按结构分 7 组），组内再分节，
           分节标题复用 list 的 list-subset-heading，卡片网格仍是同一条轨道。 */
        <div className="component-subset-stack">
          {group.subsets.map((subset, subsetIndex) => (
            <section className="component-subset" key={subset.key}>
              <div className="list-subset-heading">
                <strong>{subset.label}</strong>
                {subset.note && <small>{subset.note}</small>}
              </div>
              <div className="list-page-variant-grid">
                {subset.items.map((item, index) => (
                  <ComponentVariantCard
                    key={subset.key + "-" + item.key}
                    page={page}
                    title={variantTitle}
                    variant={item}
                    variantIndex={subsetOffsets[subsetIndex] + index}
                    src={src}
                    theme={theme}
                    onInspect={onInspect}
                  />
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className={"list-page-variant-grid" + variantGridExtraClass + (isTitleBarModeVariants ? " titlebar-mode-variant-grid" : "")}>
          {group.items.map((item, index) => (
            <ComponentVariantCard
              key={group.key + "-" + item.key}
              page={page}
              title={variantTitle}
              variant={item}
              variantIndex={index}
              src={src}
              theme={theme}
              onInspect={onInspect}
            />
          ))}
        </div>
      )}
    </article>
  );
}

function ComponentModule({ module, page, title, theme, src, onInspect }) {
  /* 基础元素模块 = N 张并列大组卡（ELEMENT · 01–0N，一个元件一张卡）；
     只有一类本体的模块仍然是一张卡。模板与 list 内容区一致。 */
  const cards = module.cards || [
    { cardKicker: module.cardKicker, cardTitle: module.cardTitle, cardNote: module.cardNote, groups: module.groups },
  ];
  return (
    <ComponentModuleSection
      id={module.id}
      index={module.index}
      kicker={module.kicker}
      title={module.title}
      description={module.description}
    >
      {/* 一行一张大组卡：与 list 基础元素模块一致（list 侧由 .list-foundation-elements-grid
          的 minmax(360px, 1fr) 保证 one named module per row）。卡内变体卡固定 360dp，
          两张并排需要 744dp，只有整行卡片才放得下，所以这里不做多列。 */}
      <div className="component-module-card-grid is-single">
        {cards.map((card, index) => (
          <ComponentGroupCard
            key={card.cardKicker || module.id + "-" + index}
            module={card}
            page={page}
            title={title}
            theme={theme}
            src={src}
            onInspect={onInspect}
          />
        ))}
      </div>
    </ComponentModuleSection>
  );
}

function ComponentPage({
  page,
  title,
  theme,
  apps,
  code,
  showCode,
  setShowCode,
  setDownloadTarget,
  onInspect,
  icons,
  iconStyle,
  setIconStyle,
  iconQuery,
  setIconQuery,
}) {
  const packageId = page === "bottom-action-bar" ? "bottom-action-bar" : page;
  const archive = appUrl(`/generated/packages/${packageId}.zip`);
  const demoUrl = demoAssetUrl(`/generated/packages/${packageId}/demo/`);
  const specHref = appUrl(`/generated/packages/${packageId}/spec.json`);
  const references = componentReferences[page] || {
    parts: [title],
    tokens: ["semantic token mapping"],
    android: [`@layout/lenovo_${page}`],
  };
  const componentIndex = componentNumbers[page];
  const inspect = (item) => onInspect({ page, componentIndex, ...item });
  if (page === "icon") {
    return (
      <IconLibrary
        icons={icons}
        style={iconStyle}
        setStyle={setIconStyle}
        query={iconQuery}
        setQuery={setIconQuery}
      />
    );
  }
  if (page === "list") {
    return (
      <ListCatalog
        apps={apps}
        onInspect={inspect}
        references={references}
        componentIndex={componentIndex}
        packageId={packageId}
        code={code}
        showCode={showCode}
        setShowCode={setShowCode}
        setDownloadTarget={setDownloadTarget}
        archive={archive}
        specHref={specHref}
      />
    );
  }
  if (page === "card-groups") {
    return (
      <div className="component-content-modules">
        <ComponentModuleSection
          id="variants"
          index="01"
          kicker="VARIANTS · GROUPS"
          title="卡片组"
          description="按重点内容突出卡、小编推荐、榜单卡组分组展示，每组独立查看。"
        >
          <div className="list-module-card-grid">
            <CardApplicationGroups apps={apps} onInspect={inspect} />
          </div>
        </ComponentModuleSection>
      </div>
    );
  }
  /* 组件页内容区由「页面编排表」驱动：模块 → 大组 → 变体卡 → 组件本体。
     组件本体只在 Demo iframe 内原样呈现，页面层不定义、不覆盖任何组件样式。 */
  const plan = componentModulePlan[page];
  if (plan) {
    const preview = componentPreviewPlan[page];
    return (
      <div className="component-content-modules">
        {preview && (
          <ComponentPreviewModule
            page={page}
            title={title}
            theme={theme}
            src={demoUrl}
            preview={preview}
            onInspect={inspect}
          />
        )}
        {plan.map((module) => (
          <ComponentModule
            key={module.id}
            module={preview ? { ...module, index: String(Number(module.index) + 1).padStart(2, "0") } : module}
            page={page}
            title={title}
            theme={theme}
            src={demoUrl}
            onInspect={inspect}
          />
        ))}
      </div>
    );
  }
  return (
    <div className="component-content-modules">
      <ComponentModuleSection
        id="foundation"
        index="01"
        kicker="FOUNDATION · ELEMENTS"
        title={title}
        description="组件本体原样呈现，页面层只调整信息结构。"
      >
        <div className="list-module-card-grid">
          <ComponentGroupCard
            page={page}
            title={title}
            theme={theme}
            src={demoUrl}
            onInspect={inspect}
            module={{
              cardTitle: title,
              cardNote: "组件本体原样呈现。",
              cardKicker: "ELEMENT · 01",
              groups: [
                cvGroup("default", "默认", [
                  cvItem("default", "默认", "组件本体原样尺寸", "", []),
                ]),
              ],
            }}
          />
        </div>
      </ComponentModuleSection>
    </div>
  );
}
function InspectorPanel({ page, title, spec, selection, listActions }) {
  const pageShellInteractionRule = "继承「开始 → 产品框架」页面壳层规则：顶部标题 / SearchField、二级 Tab 与 Bottom Navigation 固定，页面内容独立滚动；ScrollOverlay 静止隐藏、滚动显示（Phone 96 / 144 / 200dp；Pad 有 Segmented Tab 时 144dp，其余 96dp）。单栏二级页搜索仅 Pad 横屏默认展开，宽 288–328dp；键盘覆盖页面且不重排。screen_margin 为 Phone 16dp / Pad 30dp；二级 Tab ≤5 项平均分布、>5 项横滑，字号 16 / 18sp。横向内容卡片可视 Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1，露边 8 / 14 / 14dp；3 行组 APP icon 露边 8 / 14 / 14dp、组边缘 20 / 26 / 26dp；排行卡露边 75 / 108 / 107dp；田字格卡组可视 Phone 2.1 / Pad 竖屏 4.1 / Pad 横屏 6.1，露边 8 / 14 / 14dp，间距 responsive/list_item_padding；横向应用架卡宽 82 / 94 / 102dp。非内容卡片列表完整分列，分别为 Phone 1 列 / Pad 竖屏 2 列 / Pad 横屏 3 列，不露边。各频道保存独立滚动位置，Pad 旋转保留频道、有效 Tab 和内容锚点。非标准尺寸按 Phone 结构降级。";
  const interactionRule = page === "bottom-navigation"
    ? `${pageShellInteractionRule} Bottom Navigation 主体 Phone / Pad 均固定 320 × 56dp 并水平居中；导航条底边到系统底部 insets 顶边固定 14dp，底部壳层高度 = insets.bottom + 14 + 56（手势导航 86dp，三键导航随 inset 增大），不得写成距屏幕底边的绝对距离。外层 Bottom-to-Top ScrollOverlay 为 match_parent / 100%，随屏幕宽度铺满，不拉伸导航主体；一级页面宿主需为导航栏和系统底部 insets 预留内容避让空间。`
    : `${pageShellInteractionRule} 外层组件卡片保持固定尺寸并承载 hover 虚线；按压时仅内容区缩小至 96%，透明度为 80%；按钮按压只缩小按钮自身。`;
  const current =
    selection?.page === page
      ? selection
      : {
          componentIndex: componentNumbers[page],
          kind: "component",
          name: title,
          role: "Root component",
          node: spec?.source?.nodeId || spec?.source?.node || "未映射",
          dimensions: "选择组件元素后显示",
          spacing: "选择组件元素后显示",
          colors: "Semantic Light / Dark pair",
          typography: "Component typography",
          radius: "Component radius",
          interaction: interactionRule,
          android:
            componentReferences[page]?.android?.[0] || `@layout/lenovo_${page}`,
        };
  const rows = [
    ["类型", current.role],
    ["Node", current.node],
    ["尺寸", current.dimensions],
    ["组件间距", current.spacing],
    ["颜色", current.colors],
    ["文本", current.typography],
    ["圆角", current.radius],
    ["基础变量", current.variables || "responsive-list_item_padding · screen_margin · app_group_padding"],
    ["交互规则", current.interaction || interactionRule],
    ["Android", current.android],
  ];
  const spacingFields = page === "list" ? getListSpacingFields(current) : [];
  const spacingInset = spacingFields.find((field) => field.key === "contentInset")?.value ?? 0;
  const spacingIconGap = spacingFields.find((field) => field.key === "iconToText" || field.key === "contentGap")?.value ?? 0;
  const spacingActionGap = spacingFields.find((field) => field.key === "textToButton")?.value ?? 0;
  return (
    <section className="rail-inspector">
      <div className="inspector-top">
        <span>{current.componentIndex}</span>
        <span>{String(current.kind).toUpperCase()}</span>
      </div>
      <h3>{current.name}</h3>
      <p>当前选中元素参数</p>
      <dl>
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value || "未映射"}</dd>
          </div>
        ))}
      </dl>
      {page === "list" && spacingFields.length > 0 && (
        <section className="spacing-layer-panel" aria-label="图层属性 · 间距">
          <div className="spacing-layer-heading"><strong>图层属性 · 间距</strong><span>基础变量</span></div>
          <div className={`spacing-thumbnail spacing-thumbnail-${spacingFields.some((field) => field.key === "textToButton") ? "collection" : spacingFields.some((field) => field.key === "contentGap") ? "page" : "text"}`} aria-label={`${current.name} 缺省色块间距缩略图`}>
            <span className="spacing-guide spacing-guide-top" />
            <span className="spacing-guide spacing-guide-left" />
            <span className="spacing-guide spacing-guide-right" />
            <span className="spacing-guide spacing-guide-bottom" />
            <span className="spacing-measure spacing-measure-top">{spacingInset}dp</span>
            <span className="spacing-measure spacing-measure-left">{spacingInset}dp</span>
            <span className="spacing-measure spacing-measure-right">{spacingInset}dp</span>
            <span className="spacing-measure spacing-measure-bottom">{spacingInset}dp</span>
            <div className="spacing-thumbnail-content">
              <span className="spacing-placeholder-icon" />
              <span className="spacing-placeholder-copy"><i /><i /></span>
              {spacingFields.some((field) => field.key === "textToButton") && <span className="spacing-placeholder-button" />}
            </div>
            {spacingIconGap > 0 && <span className="spacing-gap-label">{spacingIconGap}dp</span>}
            {spacingActionGap > 0 && <span className="spacing-gap-label spacing-gap-action">{spacingActionGap}dp</span>}
          </div>
        </section>
      )}
      {listActions && (
        <div className="list-rail-actions">
          {listActions.demoHref ? (
            <a className="list-rail-action" href={listActions.demoHref} target="_blank" rel="noreferrer">
              <span><strong>预览 Demo</strong><small>{listActions.demoLabel || "打开 List 交互预览"}</small></span>
              <ChevronRight size={15} />
            </a>
          ) : (
            <p className="list-rail-action-note">{listActions.note}</p>
          )}
          {(listActions.downloads || []).map((item) => (
            <div className="list-rail-action-row" key={item.id}>
              <button className="list-rail-action" type="button" onClick={() => listActions.onDownload(item)}>
                <span><strong>{item.label}</strong><small>{item.note || "Demo / XML / drawable / tokens"}</small></span>
                <ArrowDownToLine size={15} />
              </button>
              {item.demoHref && (
                <a className="list-rail-preview" href={item.demoHref} target="_blank" rel="noreferrer" title={`预览 ${item.label}`}>预览</a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

function FoundationRail({ page, selection }) {
  const pageLabels = {
    colors: "颜色变量",
    spacing: "间距变量",
    radius: "圆角变量",
    typography: "字体变量",
    styles: "颜色与效果样式",
    "app-data": "应用数据源",
    xml: "基础资源",
  };
  const downloads = {
    colors: [
      ["Light colors XML", appUrl("/generated/android/base-colors/values/colors.xml")],
      ["Dark colors XML", appUrl("/generated/android/base-colors/values-night/colors.xml")],
      ["颜色样式 XML", appUrl("/generated/styles/color_styles.xml")],
    ],
    spacing: [["Phone / Pad dimens", appUrl("/generated/android/responsive/values/dimens.xml")]],
    radius: [["基础变量 XML", appUrl("/generated/android/base-variables.xml")]],
    typography: [["文本样式 XML", appUrl("/generated/styles/text_styles.xml")]],
    styles: [
      ["Color styles XML", appUrl("/generated/styles/color_styles.xml")],
      ["Effect styles XML", appUrl("/generated/styles/effect_styles.xml")],
      ["Text styles XML", appUrl("/generated/styles/text_styles.xml")],
    ],
    "app-data": [
      ["应用数据 JSON", appUrl("/generated/data/accessory-apps.json")],
      ["小游戏数据 JSON", appUrl("/generated/data/minigames.json")],
    ],
    xml: [["合并基础变量", appUrl("/generated/android/code.xml")]],
  }[page] || [];
  return (
    <section className="foundation-rail-panel">
      <div className="rail-heading"><span>{pageLabels[page] || "基础变量"}</span><span>DETAILS</span></div>
      <div className="foundation-rail-detail">
        <strong>{selection?.name || pageLabels[page] || "基础变量"}</strong>
        <p>{selection ? "当前选中变量的中文使用规则" : "点击内容区任意变量查看详细信息。"}</p>
        {selection && (
          <dl>
            {[["类型", selection.role], ["Node", selection.node], ["尺寸", selection.dimensions], ["间距", selection.spacing], ["颜色", selection.colors], ["规则", selection.variables], ["Android", selection.android]].map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value || "未映射"}</dd></div>
            ))}
          </dl>
        )}
      </div>
      <div className="foundation-rail-downloads">
        <span className="section-kicker">DOWNLOADS</span>
        {downloads.map(([label, href]) => (
          <a href={href} download key={href}>
            <span>{label}</span>
            <ArrowDownToLine size={14} />
          </a>
        ))}
      </div>
    </section>
  );
}


function OverviewPage({ onNavigate }) {
  const featured = ["button", "search", "switch", "tabs", "list", "icon"];
  const stats = [
    ["18", "组件页面"],
    ["676", "设计 Token"],
    ["21", "可交互 Demo"],
    ["10", "XML 基础源"],
  ];
  return (
    <>
      <section className="overview-intro" id="overview">
        <div className="overview-rule" />
        <p>DESIGN INFRASTRUCTURE / ANDROID PHONE + PAD</p>
        <h2>
          从 Token 到组件，
          <br />
          <span>构建一致的 Android 体验。</span>
        </h2>
        <div className="overview-bottom">
          <span>
            Lenovo Android 3.0 公控设计系统
            <br />
            设计变量、交互规范与研发资源的统一工作台。
          </span>
          <button
            className="button-primary"
            onClick={() => onNavigate("button")}
          >
            探索组件库
            <ChevronRight size={15} />
          </button>
        </div>
      </section>
      <section className="overview-stats">
        {stats.map(([value, label]) => (
          <div key={label}>
            <strong>{value}</strong>
            <span>{label}</span>
          </div>
        ))}
      </section>
      <section className="example-section overview-library" id="recent">
        <div className="section-heading">
          <div>
            <span className="section-kicker">LIBRARY INDEX</span>
            <h2>组件目录</h2>
            <p>常用组件与基础设施入口。</p>
          </div>
          <button className="text-link" onClick={() => onNavigate("button")}>
            查看全部
            <ChevronRight size={14} />
          </button>
        </div>
        <div className="featured-grid">
          {featured.map((id, index) => (
            <a href={`#${id}`} key={id} className="featured-item">
              <span className="featured-index">0{index + 1}</span>
              <div>
                <strong>{itemMeta[id].label}</strong>
                <small>{pageDescriptions[id]}</small>
              </div>
              <ChevronRight size={15} />
            </a>
          ))}
        </div>
      </section>
      <section className="example-section principles-strip" id="principles">
        <span className="section-kicker">SYSTEM PRINCIPLES</span>
        <div>
          <h2>源于规则，不止于外观。</h2>
          <p>Semantic token · Component contract · Android resource delivery</p>
        </div>
        <button
          className="icon-action"
          onClick={() => onNavigate("principles")}
          aria-label="查看原则"
        >
          <ChevronRight size={16} />
        </button>
      </section>
    </>
  );
}

/* 走查流程页：只渲染由仓库规则同步出来的 HTML，页面内不维护第二份规则文本。 */
function WalkthroughPage() {
  return (
    <section
      className="walkthrough-page"
      id="walkthrough"
      dangerouslySetInnerHTML={{ __html: walkthroughRulesHtml }}
    />
  );
}

/* 生图规范页：与走查同源做法，只渲染仓库同步出来的 HTML，页面内不维护第二份规则。 */
function ImagegenPage() {
  return (
    <section
      className="walkthrough-page"
      id="imagegen"
      dangerouslySetInnerHTML={{ __html: imagegenRulesHtml }}
    />
  );
}

/* 全局交互规范：与走查／生图同源做法，只渲染仓库同步出来的 HTML。 */
function PopupMotionPage() {
  return (
    <section
      className="walkthrough-page"
      id="popup-motion"
      dangerouslySetInnerHTML={{ __html: popupMotionRulesHtml }}
    />
  );
}

function PrinciplesPage() {
  const rules = [
    [
      "01",
      "Token first",
      "颜色、间距、尺寸与字体均使用语义变量，避免局部硬编码。",
    ],
    [
      "02",
      "Component contract",
      "组件状态、规格与 Figma 来源共同维护，可追溯到节点和交付资源。",
    ],
    ["03", "Theme parity", "Light / Dark 成对定义，界面状态使用同一语义路径。"],
    [
      "04",
      "Android delivery",
      "Web 预览用于协作，最终交付以 Android XML 和资源包为准。",
    ],
  ];
  return (
    <section className="example-section principle-list" id="principles">
      {rules.map(([number, title, description]) => (
        <article key={number}>
          <span>{number}</span>
          <div>
            <h2>{title}</h2>
            <p>{description}</p>
          </div>
        </article>
      ))}
    </section>
  );
}

function ProductFrameworkPage() {
  const [mode, setMode] = useState("phone");
  const [scrolling, setScrolling] = useState(false);
  const modes = [
    ["phone", "Phone", "360 × 800dp"],
    ["pad-portrait", "Pad 竖屏", "800 × 1280dp"],
    ["pad-landscape", "Pad 横屏", "1280 × 800dp"],
  ];
  const currentMode = modes.find(([key]) => key === mode) || modes[0];
  const isLandscape = mode === "pad-landscape";
  return (
    <div className="product-framework-page">
      <section className="framework-overview-card">
        <span className="section-kicker">PAGE SHELL · RESPONSIVE RULES</span>
        <h2>固定框架，内容自适应</h2>
        <p>标题 / 搜索、二级 Tab 和底部导航固定；页面内容独立滚动。切换设备形态时保持频道配置与交互逻辑。</p>
        <div className="framework-overview-meta">
          <span>顶部固定</span><span>内容滚动</span><span>底部固定</span>
        </div>
      </section>

      <section className="framework-section">
        <div className="framework-section-heading">
          <div><span className="section-kicker">01 · DEVICE CANVAS</span><h2>页面骨架</h2></div>
          <div className="framework-device-switch" role="tablist" aria-label="设备画板">
            {modes.map(([key, label]) => (
              <button key={key} type="button" role="tab" aria-selected={mode === key} className={mode === key ? "active" : ""} onClick={() => { setMode(key); setScrolling(false); }}>
                {label}
              </button>
            ))}
          </div>
        </div>
        <figure className="framework-reference-figure">
          <img src="/product-framework/page-shell-reference.png" alt="Phone、Pad 横屏、Pad 竖屏页面框架总览：色块区分固定顶部、页面内容和底部导航，并展示内容卡片露出比例" />
          <figcaption>页面框架总览 · Phone / Pad 横屏 / Pad 竖屏。色块分区与卡片露出按适配规则呈现。</figcaption>
        </figure>
        <div className={`framework-canvas-card is-${mode}`}>
          <div className="framework-canvas-toolbar">
            <div><strong>{currentMode[1]}</strong><span>{currentMode[2]}</span></div>
            <button type="button" className={scrolling ? "is-active" : ""} aria-pressed={scrolling} onClick={() => setScrolling(!scrolling)}>
              {scrolling ? "滚动中 · 隐藏遮罩" : "静止 · 模拟滚动"}
            </button>
          </div>
          <div className="framework-screen-wrap">
            <div className={`framework-screen ${mode}`} aria-label={`${currentMode[1]} 页面结构示意`}>
              <div className="framework-statusbar" aria-hidden="true"><i /><i /></div>
              <header className="framework-fixed-header">
                <div className={`framework-title-row ${isLandscape ? "has-expanded-search" : ""}`}>
                  <i className="framework-placeholder framework-title-placeholder" />
                  <i className={`framework-placeholder framework-search-placeholder ${isLandscape ? "expanded" : ""}`} />
                  <i className="framework-placeholder framework-action-placeholder" />
                </div>
                <div className="framework-secondary-tabs" aria-hidden="true">
                  {Array.from({ length: 5 }, (_, index) => <i className={index === 0 ? "active" : ""} key={index} />)}
                </div>
                <div className={`framework-top-overlay ${scrolling ? "visible" : ""}`} />
              </header>
              <div className="framework-scroll-content">
                <div className={`framework-card-shelf ${mode}`} aria-label={`${mode === "phone" ? "1.1" : mode === "pad-portrait" ? "2.1" : "3.1"} 张内容卡可见`}>
                  {Array.from({ length: 5 }, (_, index) => <i className="framework-skeleton-card" key={index} />)}
                </div>
              </div>
              <div className={`framework-bottom-overlay ${scrolling ? "visible" : ""}`} />
              <div className="framework-bottom-fixed">
                <div className="framework-bottom-navigation" aria-hidden="true"><i /><i /><i /><i /></div>
                <div className="framework-home-indicator" />
              </div>
            </div>
          </div>
          <div className="framework-canvas-legend">
            <span><i className="fixed" />固定栏 / 安全区</span><span><i className="scroll" />内容区与横向卡片</span><span><i className="overlay" />滚动时出现的悬浮遮罩</span>
            <span className="framework-exposure-note">内容卡片可视数量：Phone 1.1（露边 8dp）· Pad 竖屏 2.1（露边 14dp）· Pad 横屏 3.1（露边 14dp）</span>
            <span className="framework-exposure-note">榜单卡组：3 行组 APP icon 露边 8 / 14 / 14dp、组边缘 20 / 26 / 26dp；排行卡露边 75 / 108 / 107dp。</span>
            <span className="framework-exposure-note">田字格卡组：Phone 2.1 / Pad 竖屏 4.1 / Pad 横屏 6.1 张，末张露边 8 / 14 / 14dp（取整后）。</span>
            <span className="framework-exposure-note">页面边距：Phone 16dp / Pad 30dp · 卡片间距：responsive/list_item_gap，Phone 8dp / Pad 16dp</span>
            <span className="framework-exposure-note">顶部固定：标题 / SearchField 与二级 Tab；ScrollOverlay 全屏宽，Phone 96 / 144 / 200dp，Pad 有 Segmented Tab 时 144dp、其余 96dp，仅滚动时显示。</span>
            <span className="framework-exposure-note">底部固定：Bottom Navigation 320dp 居中吸底；Bottom-to-Top ScrollOverlay 全屏宽。内容区为顶部、导航和 Home Indicator 留出避让空间。</span>
          </div>
        </div>
      </section>

      <section className="framework-section">
        <div className="framework-section-heading"><div><span className="section-kicker">02 · ADAPTATION</span><h2>适配规则</h2></div></div>
        <div className="framework-rule-grid">
          <article><strong>顶部区域</strong><p>标题 / SearchField、当前主频道二级 Tab、下载任务入口固定在顶部。Phone 搜索收起；Pad 横屏默认展开，宽度 288–328dp，空间不足时按 Phone 形态收起。</p></article>
          <article><strong>ScrollOverlay</strong><p>默认隐藏，内容滚动时显示，停止滚动后隐藏。Phone 按顶部层数使用 96 / 144 / 200dp；Pad 有 Segmented Tab 时使用 144dp，其余页面使用 96dp。遮罩铺满屏幕宽度，不拦截点击。</p></article>
          <article><strong>二级 Tab</strong><p>5 项以内平均分布，超过 5 项横向滚动；Phone / Pad 竖屏规则相同。字号使用 responsive/font_size/list_primary：Phone 16sp、Pad 18sp。</p></article>
          <article><strong>页面与安全区</strong><p>画板：Phone 360×800dp、Pad 竖屏 800×1280dp、Pad 横屏 1280×800dp。screen_margin：Phone 16dp、Pad 30dp；状态栏与 Home Indicator 安全区不重复计算。</p></article>
          <article><strong>底部区域</strong><p>Bottom Navigation 固定吸附一级页面底部，Phone / Pad 主体宽 320dp。内容区预留顶部与底部安全空间，最后一条内容完整可见。</p></article>
          <article><strong>内容卡片露出</strong><p>Phone 可视 1.1 张（328dp），Pad 竖屏 2.1 张（362dp），Pad 横屏 3.1 张（396dp）；末尾露边分别为 Phone 8dp、Pad 竖屏 14dp、Pad 横屏 14dp。卡片间距使用 responsive/list_item_gap：Phone 8dp、Pad 16dp。</p></article>
          <article><strong>榜单卡组</strong><p>3 行组按下一组第一行 APP icon 计算露边：取整后 Phone 8dp / Pad 14dp，组边缘为 20 / 26 / 26dp；排行卡使用整数卡宽 261 / 315 / 365dp，露边 75 / 108 / 107dp，间距 8 / 16dp。</p></article>
          <article><strong>田字格卡组</strong><p>Phone 2.1 张 / Pad 竖屏 4.1 张 / Pad 横屏 6.1 张；卡宽取整为 160 / 173 / 190dp，末张露边 8 / 14 / 14dp。卡间距使用 responsive/list_item_padding：Phone 8dp、Pad 16dp。单卡 160dp 高，标题 title3/bold 距顶 30dp，素材安全区 160×106dp。</p></article>
          <article><strong>横向应用架</strong><p>整卡数 Phone 4 / Pad 竖屏 8 / Pad 横屏 12；卡宽取整为 82 / 94 / 102dp，图标露边 11 / 13 / 17dp；右端不留内距，末卡图标停在屏幕边缘。</p></article>
          <article><strong>非内容卡片列表</strong><p>Phone 展示 1 列，Pad 竖屏展示 2 列，Pad 横屏展示 3 列；所有列完整显示，不露出下一列。列宽随内容容器自适应。</p></article>
          <article><strong>键盘与特殊尺寸</strong><p>键盘覆盖页面，不触发布局缩放或重排；搜索词旋转后保留。不适配分屏 / 窄窗口，非标准画板按 Phone 结构降级。</p></article>
        </div>
        <div className="framework-rule-table-wrap">
          <h3>全局侧滑卡片 · 取整后的交付值</h3>
          <div className="framework-rule-table-scroll">
            <table className="framework-rule-table">
              <thead><tr><th>类型</th><th>Phone 360</th><th>Pad 竖屏 800</th><th>Pad 横屏 1280</th></tr></thead>
              <tbody>
                <tr><td>内容卡片</td><td>328 · gap 8 · 露 8</td><td>362 · gap 16 · 露 14</td><td>396 · gap 16 · 露 14</td></tr>
                <tr><td>田字格</td><td>160 · gap 8 · 露 8</td><td>173 · gap 16 · 露 14</td><td>190 · gap 16 · 露 14</td></tr>
                <tr><td>横向应用架</td><td>82 · gap 0 · 图标露 11</td><td>94 · gap 0 · 图标露 13</td><td>102 · gap 0 · 图标露 17</td></tr>
                <tr><td>3 行组</td><td>336 · gap 0 · 组边缘露 20</td><td>378 · gap 0 · 组边缘露 26</td><td>412 · gap 0 · 组边缘露 26</td></tr>
                <tr><td>排行卡</td><td>261 · gap 8 · 露 75</td><td>315 · gap 16 · 露 108</td><td>365 · gap 16 · 露 107</td></tr>
              </tbody>
            </table>
          </div>
          <p>取整公式：卡宽 = round((容器宽 − screen_margin − N × 间距 − 目标露边) ÷ N)。数量不足时保持整数卡宽、左对齐，尾部补 N−n 个透明空槽并固定保留露边位置；空槽不绘制内容、不可点击 / 聚焦；0 张整段不渲染。秒玩频道使用其中的内容卡片、3 行组、小编推荐多应用和排行卡。</p>
        </div>
      </section>

      <section className="framework-section">
        <div className="framework-section-heading"><div><span className="section-kicker">03 · STATE & QA</span><h2>切换规则与验收</h2></div></div>
        <div className="framework-acceptance-list">
          <p><Check size={15} />切换主频道时同步更新二级 Tab；每个频道保存自己的内容滚动位置，首次进入从顶部开始。</p>
          <p><Check size={15} />Pad 横竖屏切换保留频道、有效 Tab 与内容可见锚点；当前 Tab 不可用时回退到频道默认 Tab。</p>
          <p><Check size={15} />验证初始、滚动中、滚动到底、键盘弹出、频道切换和 Pad 旋转：无白屏、非预期跳位、遮挡或选中态错位。</p>
          <p><Check size={15} />横向手势由二级 Tab 优先处理；搜索、Tab、Bottom Navigation 和 ScrollOverlay 继续复用各自组件与响应式 token。</p>
        </div>
      </section>
    </div>
  );
}

function IconLibrary({ icons, style, setStyle, query, setQuery }) {
  const [selected, setSelected] = useState("");
  const styles = [
    ["all", "全部"],
    ["outline", "Outline"],
    ["filled", "Filled"],
    ["bold", "Bold"],
  ];
  const selectedFile = iconFiles.find((icon) => icon.name === selected);
  return (
    <div className="component-content-modules">
      <ComponentModuleSection
        id="catalog"
        index="01"
        kicker="FOUNDATION · ASSETS"
        title="图标目录"
        description="公控图标资源平铺陈列，点击任意图标可在下方「选中图标」模块查看并下载。"
      >
        <div className="component-module-card-grid is-single">
          <ComponentModuleCard
            kicker="ASSET · 01"
            title="图标资源"
            description={`${icons.length} 个公控图标 · Outline / Filled / Bold`}
          >
            <div className="library-controls">
              <label className="input-search">
                <Search size={15} />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="搜索图标名称"
                />
              </label>
              <div className="filter-tabs">
                {styles.map(([id, label]) => (
                  <button
                    className={style === id ? "active" : ""}
                    key={id}
                    onClick={() => setStyle(id)}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <span className="result-count">{icons.length} 个图标</span>
            </div>
            <div className="icon-grid">
              {icons.map(({ name, url }) => (
                <button
                  className={`icon-item ${selected === name ? "active" : ""}`}
                  key={name}
                  onClick={() => setSelected(name)}
                >
                  <span>
                    <img src={url} alt="" />
                  </span>
                  <small>{name.replace(/\.svg$/, "")}</small>
                </button>
              ))}
            </div>
          </ComponentModuleCard>
        </div>
      </ComponentModuleSection>
      <ComponentModuleSection
        id="selected"
        index="02"
        kicker="SELECTED · ASSET"
        title="选中图标"
        description="当前选中的图标资产及其路径，可直接下载对应 SVG。"
      >
        <div className="component-module-card-grid is-single">
          <ComponentModuleCard
            kicker="ASSET · 02"
            title={selected ? selected.replace(/\.svg$/, "") : "选择一个图标"}
            description={selected ? `icons/figma/${selected}` : "在上方图标目录中选择任意图标。"}
          >
            {selected ? (
              <>
                <div className="selected-icon-preview">
                  <img src={selectedFile?.url} alt={selected} />
                  <code>icons/figma/{selected}</code>
                </div>
                <div className="delivery-actions">
                  <a className="delivery-action" href={selectedFile?.url} download>
                    <ArrowDownToLine size={16} />
                    <span>
                      <strong>下载 SVG</strong>
                      <small>{selected}</small>
                    </span>
                    <ChevronRight size={15} />
                  </a>
                </div>
              </>
            ) : (
              <div className="selected-icon-preview">
                <code>尚未选择图标</code>
              </div>
            )}
          </ComponentModuleCard>
        </div>
      </ComponentModuleSection>
    </div>
  );
}

const spacingFoundation = [
  ["spacing/list_item_padding", "Phone 8dp", "Pad 16dp", "列表项内边距"],
  ["spacing/app_item_padding", "Phone 8dp", "Pad 14dp", "应用项内边距"],
  ["spacing/app_grid_padding", "Phone 4dp", "Pad 18dp", "应用网格间距"],
  ["spacing/app_group_padding", "Phone 14dp", "Pad 30dp", "应用组右侧内距"],
  ["spacing/screen_margin", "Phone 16dp", "Pad 30dp", "页面左右边距"],
  ["spacing/list_item_gap", "Phone 8dp", "Pad 16dp", "列表元素间距"],
  ["p/button/m1", "6dp", "6dp", "按钮紧凑内距"],
  ["p/button/m2", "12dp", "12dp", "按钮基础内距"],
  ["p/button/l1", "16dp", "16dp", "按钮宽松内距"],
  ["p/list_item_1", "4dp", "4dp", "紧凑内距"],
  ["p/list_item_2", "8dp", "8dp", "基础内距"],
  ["p/list_item_3", "14dp", "14dp", "组件间距"],
  ["p/list_item_4", "16dp", "16dp", "区块间距"],
  ["p/list_item_5", "18dp", "18dp", "组件间距"],
  ["p/list_item_6", "30dp", "30dp", "页面区块间距"],
  ["g/list_item_1", "4dp", "4dp", "紧凑元素间距"],
  ["g/list_item_2", "6dp", "6dp", "小元素间距"],
  ["g/list_item_3", "8dp", "8dp", "基础元素间距"],
  ["g/list_item_4", "12dp", "12dp", "组件元素间距"],
  ["g/list_item_5", "16dp", "16dp", "区块元素间距"],
];

const responsiveFoundation = [
  ["font_size/list_secondary", "Phone 12sp", "Pad 14sp", "列表辅助文字"],
  ["font_size/list_primary", "Phone 16sp", "Pad 18sp", "列表主文字"],
  ["height/list_item", "Phone 26dp", "Pad 32dp", "列表项高度"],
  ["spacing/list_item_padding", "Phone 8dp", "Pad 16dp", "列表项内边距"],
  ["spacing/app_item_padding", "Phone 8dp", "Pad 14dp", "应用项内边距"],
  ["spacing/app_grid_padding", "Phone 4dp", "Pad 18dp", "应用网格间距"],
  ["spacing/app_group_padding", "Phone 14dp", "Pad 30dp", "应用组间距"],
  ["spacing/screen_margin", "Phone 16dp", "Pad 30dp", "页面边距"],
  ["spacing/list_item_gap", "Phone 8dp", "Pad 16dp", "列表间距"],
];

const sizingFoundation = [
  ["size/8", "8dp", "基础尺寸"],
  ["size/12", "12dp", "基础尺寸"],
  ["size/14", "14dp", "基础尺寸"],
  ["size/16", "16dp", "基础尺寸"],
  ["size/18", "18dp", "基础尺寸"],
  ["size/20", "20dp", "基础尺寸"],
  ["size/22", "22dp", "基础尺寸"],
  ["size/24", "24dp", "基础尺寸"],
  ["size/26", "26dp", "基础尺寸"],
  ["size/40", "40dp", "基础尺寸"],
  ["size/50", "50dp", "应用图标"],
  ["size/56", "56dp", "应用图标"],
];

const widthFoundation = [
  ["mw/button/m1", "32dp", "按钮最小宽度"],
  ["mw/button/m2", "54dp", "按钮最小宽度"],
  ["mw/button/m3", "66dp", "按钮最小宽度"],
];

const radiusFoundation = [
  ["r/tag", "4dp", "标签与小控件"],
  ["r/s", "8dp", "小型容器"],
  ["r/s1", "10dp", "输入与轻容器"],
  ["r/m1", "12dp", "标准容器"],
  ["r/m2", "14dp", "中型容器"],
  ["r/m3", "16dp", "应用图标与卡片"],
  ["r/l1", "20dp", "大容器"],
  ["r/l2", "24dp", "大型浮层"],
  ["r/full", "999dp", "胶囊与圆形"],
];

const heightRadiusFoundation = [
  ["h/s1", "16dp", "控件高度"],
  ["h/m1", "26dp", "控件高度"],
  ["h/m2", "32dp", "控件高度"],
  ["h/m3", "40dp", "控件高度"],
  ["h/l1", "48dp", "控件高度"],
  ["h/l2", "50dp", "控件高度"],
  ["h/l3", "56dp", "控件高度"],
  ["h/xl", "80dp", "大热区高度"],
  ...radiusFoundation,
];

const typographyStyleSamples = [
  ["Type.Display2", "40sp", "50sp", 600],
  ["Type.Display1", "32sp", "normal", 600],
  ["Type.Title4", "24sp", "normal", 600],
  ["Type.Title3", "20sp", "normal", 600],
  ["Type.Title2", "18sp", "normal", 600],
  ["Type.Title1", "16sp", "22sp", 600],
  ["Type.Subtitle3", "14sp", "normal", 600],
  ["Type.Subtitle2", "12sp", "normal", 600],
  ["Type.Subtitle1", "10sp", "12sp", 400],
  ["Type.Body2", "16sp", "1.5", 400],
  ["Type.Body1", "14sp", "1.5", 400],
  ["Type.Button3", "16sp", "22sp", 600],
  ["Type.Button2", "14sp", "normal", 400],
  ["Type.Button1", "12sp", "normal", 400],
  ["Type.Tabs2", "16sp", "22sp", 600],
  ["Type.Tabs1", "12sp", "normal", 600],
  ["Type.RankingCard.Title", "16dp", "22dp", 600],
  ["Type.RankingCard.Name", "16dp", "22dp", 600],
  ["Type.RankingCard.Description", "12dp", "normal", 400],
  ["Type.RankingCard.Action", "12dp", "normal", 400],
];

const colorStyleSamples = [
  ["gradient_button_line", "radial-gradient(circle, #FFFFFF, #33FFFFFF)"],
  ["gradient_functional_button", "linear-gradient(90deg, #8C8F9BB2, #FF8F9BB2)"],
  ["gradient_ai_tag", "radial-gradient(circle, #000000, #00577F, #19CB81, #B9FF36)"],
  ["gradient_input_bar", "linear-gradient(90deg, #0D72FF, #02C376)"],
  ["gradient_loading_1", "conic-gradient(#0002C376, #8002C376, #FF02C376)"],
  ["gradient_loading_2", "radial-gradient(circle, #0002C376, #2602C376)"],
  ["gradient_floating_panel", "linear-gradient(180deg, #FAFFFFFF, #D9FFFFFF)"],
];

const effectStyleSamples = [
  ["shadow_card", "0 11px 50px rgba(0, 0, 0, .10)", "Floating panel shadow"],
  ["shadow_floating", "0 6px 20px rgba(0, 0, 0, .05), 0 2px 10px rgba(0, 0, 0, .02)", "Floating state shadow"],
];

function tokenGroups(tokens) {
  return tokens.reduce((groups, token) => {
    const key = token.path?.split("/")[0] || "其它";
    (groups[key] ||= []).push(token);
    return groups;
  }, {});
}

function colorUsageRule(path = "") {
  if (path.includes("text")) return "用于标题、正文、辅助说明或禁用文本；按 text 层级选择。";
  if (path.includes("bg")) return "用于页面、容器或提升层级的背景，不用于强调操作。";
  if (path.includes("line")) return "用于分割线、描边和滚动条边界；优先使用对应 line 层级。";
  if (path.includes("fill")) return "用于控件、元素和按钮的填充背景，按组件状态选择层级。";
  if (path.includes("functional")) return "用于功能状态和操作反馈；1-4 为透明背景/禁用层，5-8 为交互与文字层。";
  if (path.includes("publicControl")) return "用于公控组件的公共颜色变量，组件实现应直接引用该语义路径。";
  if (/^(red|orange|green|yellow|blue|teal|purple|vividred|graphite|neutral)-/.test(path)) return "基础颜色色阶；数字越高越接近文字/点击层，数字越低越适合背景。";
  return "根据颜色命名空间和组件语义引用，不在组件内重复定义颜色。";
}

function FoundationDimensionPage({ type, onSelect }) {
  const isSpacing = type === "spacing";
  const groups = {
    spacing: [["Spacing", spacingFoundation, "spacing"]],
    responsive: [["Responsive", responsiveFoundation, "responsive"]],
    sizing: [["Sizing", sizingFoundation, "sizing"]],
    width: [["Width", widthFoundation, "width"]],
    "height-radius": [["Height & Radius", heightRadiusFoundation, "height-radius"]],
  }[type] || [];
  const renderItem = ([name, value, extra, description], groupKind) => (
    <article
      className={`foundation-token-card is-${groupKind}`}
      key={`${groupKind}-${name}`}
      onClick={() => onSelect?.({
        page: type,
        componentIndex: type === "spacing" ? "B-002" : "B-003",
        kind: type,
        name,
        role: `${groupKind} token`,
        node: "112:2925",
        dimensions: value,
        spacing: extra || description,
        colors: "基础变量",
        typography: "不适用",
        radius: type === "height-radius" && name.startsWith("r/") ? value : "不适用",
        variables: description || extra || "基础变量规则",
        android: `@dimen/${name.replaceAll("/", "_")}`,
      })}
    >
      <div className="foundation-token-head">
        <strong>{name}</strong>
        <code>{isSpacing && extra ? `${value} / ${extra}` : value}</code>
      </div>
      <div className="foundation-token-demo">
        {groupKind === "spacing" || groupKind === "responsive" ? (
          <div className="spacing-box-model">
            <span className="spacing-box-label is-top">{value}</span>
            <span className="spacing-box-label is-right">{extra || value}</span>
            <span className="spacing-box-label is-bottom">{extra || value}</span>
            <span className="spacing-box-label is-left">{value}</span>
            <span className="spacing-box-element">示意元素<br /><small>120 × 40dp</small></span>
          </div>
        ) : groupKind === "radius" || (groupKind === "height-radius" && name.startsWith("r/")) ? (
          <span className="radius-demo-shape" style={{ borderRadius: value.replace("dp", "px") }} />
        ) : groupKind === "height-radius" && name.startsWith("h/") ? (
          <span className="height-demo-shape" style={{ "--height-size": `${Math.min(Number(value.match(/\d+/)?.[0] || 16), 80) * 0.56}px` }} />
        ) : (
          <span className={`dimension-demo-shape is-${groupKind}`} style={{ "--dimension-size": `${value.match(/\d+/)?.[0] || 8}px` }} />
        )}
      </div>
      <small>{isSpacing && extra ? description : extra || description}</small>
    </article>
  );
  return (
    <section className="example-section foundation-page" id={type}>
      <div className="section-heading">
        <div>
          <span className="section-kicker">{type.toUpperCase()} SYSTEM</span>
          <h2>{{ spacing: "间距", responsive: "Responsive", sizing: "Sizing", width: "Width", "height-radius": "Height & Radius" }[type]}</h2>
          <p>{isSpacing ? "只展示 p_* 与 g_* 间距变量。" : type === "height-radius" ? "只展示 XML 中的 h_* 与 r_* 变量。" : "只展示该基础变量分类中的 XML 变量。"}</p>
        </div>
      </div>
      <div className="foundation-group-stack">
        {groups.map(([title, items, groupKind]) => (
          <section className="foundation-group" key={title}>
            <header><strong>{title}</strong><small>{items.length} variables</small></header>
            <div className={`foundation-token-grid is-${groupKind}`}>
              {items.map((item) => renderItem(item, groupKind))}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function TypographyPage() {
  const groups = [
    ["字体族", [["font/hyqihei", "HYQiHei"], ["font/d-din-exp", "D-DIN Exp"]]],
    ["字重", [["weight/bold", "70S"], ["weight/regular", "60S"]]],
    ["字阶", typographyStyleSamples.map(([name, size, lineHeight, weight]) => [name, `${size} · ${lineHeight} · ${weight}`])],
  ];
  return (
    <section className="example-section foundation-page" id="typography">
      <div className="section-heading"><div><span className="section-kicker">TYPOGRAPHY SYSTEM</span><h2>字体</h2><p>只展示 XML 中实际存在的字体族、字重和文本样式，颜色规则归入颜色页面。</p></div></div>
      <div className="typography-foundation-stack">
        {groups.map(([title, items]) => (
          <section className="style-showcase-module" key={title}>
            <header><strong>{title}</strong><small>{items.length} variables</small></header>
            <div className="typography-foundation-list">
              {items.map(([name, value]) => <div key={name}><strong style={{ fontFamily: name.includes("hyqihei") ? "HYQiHei, sans-serif" : "inherit" }}>{name}</strong><span>{value}</span></div>)}
            </div>
          </section>
        ))}
      </div>
    </section>
  );
}

function ColorsPage({ tokenData, theme, onSelect }) {
  const suffix = theme === "dark" ? "Dark" : "Light";
  const semanticSources = [
    ...(tokenData[`semantic${suffix}`] || []),
    ...(tokenData[`functional${suffix}`] || []),
    ...(tokenData[`publicControl${suffix}`] || []),
  ];
  const baseTokens = tokenData[`base${suffix}`] || [];
  const semanticGroups = tokenGroups(semanticSources);
  const colorFamilies = ["red", "orange", "green", "yellow", "blue", "teal", "purple", "vividred"];
  const basicGroups = {
    "Color System": colorFamilies.flatMap((family) => [
      { family, tokens: baseTokens.filter((token) => new RegExp(`^${family}-`).test(token.path || "")) },
    ]).filter(({ tokens }) => tokens.length),
    "Neutral Colors": baseTokens.filter((token) => /^(neutral|graphite)-/i.test(token.path || "")),
  };
  const renderColorGroup = (title, groupTokens, className = "") => (
    <section className={`color-category ${className}`} key={title}>
      <header>
        <div>
          <span className="section-kicker">COLOR GROUP</span>
          <h3>{title}</h3>
        </div>
        <small>{groupTokens.length} colors · {theme.toUpperCase()}</small>
      </header>
      <div className="color-category-grid">
        {groupTokens.map((token, index) => (
            <article
              className="color-token-card"
              key={`${title}-${token.path}-${index}`}
              onClick={() => onSelect?.(token)}
            >
            <span className="color-token-swatch" style={{ background: token.value || "#888" }} />
            <strong>{token.path}</strong>
            <code>{token.value}</code>
            <small>{token.description}</small>
          </article>
        ))}
      </div>
    </section>
  );
  return (
    <>
      <section className="example-section color-summary color-foundation-page" id="semantic">
        <div className="section-heading">
          <div>
            <span className="section-kicker">COLOR FOUNDATION</span>
            <h2>语义颜色</h2>
            <p>按命名空间分组展示语义颜色，颜色模式跟随顶部主题切换。</p>
          </div>
        </div>
        <div className="color-category-stack">
          {Object.entries(semanticGroups).map(([title, group]) => renderColorGroup(title, group, "is-semantic"))}
        </div>
      </section>
      <section className="example-section color-summary color-foundation-page" id="base-colors">
        <div className="section-heading">
          <div>
            <span className="section-kicker">BASIC COLORS</span>
            <h2>基本颜色</h2>
            <p>Color System 与 Neutral Colors 分离展示色阶，便于阅读基础颜色与灰阶关系。</p>
          </div>
        </div>
        <div className="color-category-stack">
          {Object.entries(basicGroups).map(([title, group]) => (
            title === "Color System" ? (
              <section className="color-category is-basic" key={title}>
                <header><div><span className="section-kicker">COLOR SYSTEM</span><h3>{title}</h3></div><small>{group.length} families · {theme.toUpperCase()}</small></header>
                <div className="color-family-grid">
                  {group.map(({ family, tokens: familyTokens }) => (
                    <div className="color-family" key={family}>
                      <strong>{family}</strong>
                      <div className="color-family-swatches">
                        {familyTokens.map((token, index) => (
                          <button className="color-family-swatch" key={`${family}-${index}`} onClick={() => onSelect?.({ ...token, description: colorUsageRule(token.path) })} title={`${token.path} · ${token.value}`} type="button" style={{ background: token.value }} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            ) : renderColorGroup(title, group, "is-basic")
          ))}
        </div>
      </section>
    </>
  );
}

function StylePage() {
  return (
    <section className="example-section" id="styles">
      <div className="section-heading">
        <div>
          <span className="section-kicker">FIGMA PAINT & EFFECT</span>
          <h2>样式资源</h2>
          <p>按文本风格、颜色风格、效果风格展示可直接理解的组合样式。</p>
        </div>
      </div>
      <div className="style-showcase-stack">
        <section className="style-showcase-module">
          <header><strong>文本风格</strong><small>Text styles · HYQiHei · 字号 / 行高 / 字重</small></header>
          <div className="typography-style-grid">
            {typographyStyleSamples.map(([name, size, lineHeight, weight]) => (
              <article className="typography-style-card" key={name}>
                <span>{name}</span>
                <strong style={{ fontSize: size, fontWeight: weight, lineHeight: lineHeight === "normal" ? 1.3 : lineHeight }}>{name.replace("Type.", "")}</strong>
                <small>{size} · {lineHeight} · {weight === 600 ? "Bold" : "Regular"}</small>
              </article>
            ))}
          </div>
        </section>
        <section className="style-showcase-module">
          <header><strong>颜色风格</strong><small>Paint styles · Gradient / Fill</small></header>
          <div className="visual-style-grid">
            {colorStyleSamples.map(([name, background]) => (
              <article className="color-style-card" key={name}>
                <span style={{ background }} />
                <strong>{name}</strong>
                <small>Paint Style</small>
              </article>
            ))}
          </div>
        </section>
        <section className="style-showcase-module">
          <header><strong>效果风格</strong><small>Effect styles · Shadow</small></header>
          <div className="visual-style-grid">
            {effectStyleSamples.map(([name, boxShadow, description]) => (
              <article className="effect-style-card" key={name}>
                <span style={{ boxShadow }} />
                <strong>{name}</strong>
                <small>{description}</small>
                <small>{boxShadow}</small>
              </article>
            ))}
          </div>
        </section>
      </div>
    </section>
  );
}

function AppDataPage({ apps, minigames, query, setQuery }) {
  const [category, setCategory] = useState("应用");
  const rows = apps
    .filter((app) =>
      `${app.name || app.appName || ""} ${app.description || ""}`
        .toLowerCase()
        .includes(query.toLowerCase()),
    )
    .slice(0, 120);
  const filteredRows = rows.filter((app) =>
    category === "游戏" ? app.parentCategoryId === "游戏" : app.parentCategoryId !== "游戏",
  );
  const minigameRows = minigames.filter((app) =>
    `${app.name || app.appName || ""} ${app.description || ""}`
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
  /* 小游戏按分类分组展示：应用数据源里缺的正是这一层分类，
     分组顺序取数据出现顺序，不另行排序。 */
  const minigameGroups = minigameRows.reduce((groups, app) => {
    const key = app.category || "未分类";
    const group = groups.find((item) => item.name === key);
    if (group) group.rows.push(app);
    else groups.push({ name: key, rows: [app] });
    return groups;
  }, []);
  const renderGrid = (list) => (
    <div className="app-data-grid">
      {list.map((app, index) => (
        <article key={`${app.name || app.appName}-${index}`}>
          <div className="app-data-icon">
            <img src={String(app.iconUrl || "").startsWith("/") ? appUrl(app.iconUrl) : app.iconUrl} alt="" loading="lazy" />
          </div>
          <div>
            <strong>{app.name || app.appName}</strong>
            <p>{app.description || "Lenovo Android 应用数据项"}</p>
            <small>{app.category || category}</small>
          </div>
          <span>{String(index + 1).padStart(3, "0")}</span>
        </article>
      ))}
    </div>
  );
  return (
    <section className="example-section" id="apps">
      <div className="section-heading">
        <div>
          <span className="section-kicker">SHARED DATA SOURCE</span>
          <h2>应用数据源</h2>
          <p>{apps.length} 条应用数据，为 List 与 Accessory Image 共用；按应用、游戏与小游戏分类展示，小游戏 {minigames.length} 条占位数据取自 Figma 4343:27231。</p>
        </div>
        <label className="input-search">
          <Search size={15} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="搜索应用"
          />
        </label>
      </div>
      <div className="app-data-switcher" role="tablist" aria-label="数据类型">
        {["应用", "游戏", "小游戏"].map((value) => (
          <button className={category === value ? "active" : ""} key={value} onClick={() => setCategory(value)} type="button">{value}</button>
        ))}
      </div>
      <div className="app-data-category-stack">
        {category === "小游戏" ? (
          minigameGroups.map((group) => (
            <section className="app-data-category" key={group.name}>
              <header>
                <div>
                  <span className="section-kicker">GAME DATA GROUP</span>
                  <h3>{group.name}</h3>
                </div>
                <small>{group.rows.length} items</small>
              </header>
              {renderGrid(group.rows)}
            </section>
          ))
        ) : (
          <section className="app-data-category">
            <header>
              <div>
                <span className="section-kicker">APP DATA GROUP</span>
                <h3>{category}</h3>
              </div>
              <small>{filteredRows.length} items</small>
            </header>
            {renderGrid(filteredRows)}
          </section>
        )}
      </div>
    </section>
  );
}

function DeliveryRules() {
  return (
    <section className="example-section" id="delivery-rules">
      <div className="section-heading">
        <div>
          <span className="section-kicker">GLOBAL DELIVERY RULES</span>
          <h2>全局交付规则</h2>
          <p>触发词出现即按统一结构生成单模块资源包；不询问格式，不混入其他模块内容。</p>
        </div>
      </div>
      <div className="delivery-rules-grid">
        <article className="delivery-rule-card">
          <strong>触发词</strong>
          <p>打包、下载、压缩包、交付包、ZIP、DEMO、导出、交付、给研发、资源包。</p>
        </article>
        <article className="delivery-rule-card">
          <strong>单模块一包</strong>
          <p>每个包只包含当前模块的规则、Demo、Android XML、Tokens 和依赖资源。</p>
        </article>
        <article className="delivery-rule-card">
          <strong>固定结构</strong>
          <pre>{`demo/
android/
tokens/
docs/
README.md
ADAPTATION_RULES.md
spec.json
DELIVERY_MANIFEST.json
CHANGELOG.md`}</pre>
        </article>
        <article className="delivery-rule-card">
          <strong>交付前检查</strong>
          <p>xmllint、unzip -t、仅当前模块 v2_* 标识、manifest 列出全部文件、Demo 三档可打开。</p>
        </article>
      </div>
      <details className="delivery-rule-details">
        <summary>入口 XML 关键词头模板（可复制）</summary>
        <pre>{`<!--
  LENOVO V2 MODULE DELIVERY
  Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包
  Module: <模块 ID> | <中文名>
  group_type_code: <v2_*>
  group_type_name: <V2-*>
  Title: <标题规则>
  Card: <卡片结构>
  Size: <尺寸>
  Adaptation: <适配规则>
  Peek: <露边规则>
  Entry: @layout/<入口布局>
  Content: @layout/<内容布局>
  Restore: docs/XML_RESTORATION.md
-->`}</pre>
      </details>
      <div className="delivery-rule-note">
        全局侧滑卡片：卡宽 = round((容器宽 − screen_margin − N × 间距 − 目标露边) ÷ N)；数量不足保持整数卡宽、左对齐，补 N−n 个透明空槽并固定露边位置。完整表格见「产品框架 → 全局侧滑卡片」和 <code>05-docs/global-horizontal-card-rule.md</code>。
      </div>
    </section>
  );
}

function DeliveryPage({ baseXml, setDownloadTarget }) {
  const [previewModule, setPreviewModule] = useState(null);
  const baseFiles = [
    ["合并变量", appUrl("/generated/android/code.xml")],
    ["组件资源", appUrl("/generated/android/component-resources.xml")],
    ["Light colors", appUrl("/generated/android/base-colors/values/colors.xml")],
    ["Dark colors", appUrl("/generated/android/base-colors/values-night/colors.xml")],
    ["Phone dimens", appUrl("/generated/android/responsive/values/dimens.xml")],
    ["Pad dimens", appUrl("/generated/android/responsive/values-sw600dp/dimens.xml")],
  ];
  const packageFiles = Object.values(itemMeta)
    .filter(({ id }) => componentIds.has(id))
    .map(({ id, label }) => [
      label,
      appUrl(`/generated/packages/${id === "bottom-action-bar" ? "bottom-action-bar" : id}.zip`),
    ]);
  const modulePackages = MODULE_GROUPS.map((group) => ({
    ...group,
    zipHref: appUrl(`/generated/packages/${group.group_type_code}.zip`),
    demoHref: appUrl(`/generated/packages/${group.group_type_code}/demo/index.html`),
  }));
  return (
    <>
      <DeliveryRules />
      <section className="example-section" id="base">
        <div className="section-heading">
          <div>
            <span className="section-kicker">ANDROID BASE RESOURCES</span>
            <h2>基础资源</h2>
            <p>
              {baseXml.length.toLocaleString()} characters · Generated from 10
              source XML files
            </p>
          </div>
        </div>
        <DownloadRows files={baseFiles} />
      </section>
      <section className="example-section" id="packages">
        <div className="section-heading">
          <div>
            <span className="section-kicker">COMPONENT PACKAGES</span>
            <h2>组件交付包</h2>
            <p>每个 ZIP 包含 spec、Demo、Android 布局、drawable 与主题资源。</p>
          </div>
        </div>
        <DownloadRows files={packageFiles} />
      </section>
      <section className="example-section" id="module-packages">
        <div className="section-heading">
          <div>
            <span className="section-kicker">FEATURED MODULES · V2</span>
            <h2>精选模块包</h2>
            <p>11 个 v2_* 模块组独立交付；hover 查看 Demo 缩略，点击进入完整 Demo，右侧下载 ZIP。</p>
          </div>
        </div>
        <div className="module-package-grid">
          {modulePackages.map((item) => (
            <article
              className="module-package-card"
              key={item.group_type_code}
              onMouseEnter={() => setPreviewModule(item.group_type_code)}
              onMouseLeave={() => setPreviewModule(null)}
              onFocus={() => setPreviewModule(item.group_type_code)}
              onBlur={() => setPreviewModule(null)}
            >
              <a className="module-package-main" href={item.demoHref} target="_blank" rel="noreferrer">
                <span className="module-package-code">{item.group_type_code}</span>
                <strong>{item.group_type_name}</strong>
                <small>{item.card}</small>
                <p>{item.adaptation}</p>
                <span className="module-package-cta">进入 Demo <ChevronRight size={14} /></span>
              </a>
              <a className="module-package-download" href={item.zipHref} download>
                <ArrowDownToLine size={14} /> 下载 ZIP
              </a>
              {previewModule === item.group_type_code && (
                <div className="module-package-popover" aria-hidden="true">
                  <iframe src={item.demoHref} title={`${item.group_type_name} Demo 缩略`} loading="lazy" />
                </div>
              )}
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function DownloadRows({ files }) {
  return (
    <div className="download-list">
      {files.map(([label, href]) => (
        <a href={href} download key={href}>
          <span className="file-icon">
            <FileCode2 size={16} />
          </span>
          <span>
            <strong>{label}</strong>
            <small>{href}</small>
          </span>
          <ArrowDownToLine size={16} />
        </a>
      ))}
    </div>
  );
}

function SourcePage({ tokenData }) {
  return (
    <section className="example-section" id="sources">
      <div className="section-heading">
        <div>
          <span className="section-kicker">SOURCE MAP</span>
          <h2>来源追溯</h2>
          <p>生成 Token、Android 资源和组件包的输入源。</p>
        </div>
      </div>
      <div className="data-collection-list">
        {Object.entries(tokenData.sourceFiles || {}).map(([name, path]) => (
          <div key={name}>
            <span>{name}</span>
            <strong>{path}</strong>
          </div>
        ))}
      </div>
      <div className="download-list">
        <a href={appUrl("/tokens/variables/latest/README.md")}>
          <span className="file-icon">
            <BookOpen size={16} />
          </span>
          <span>
            <strong>Token source directory</strong>
            <small>/tokens/variables/latest</small>
          </span>
          <ChevronRight size={16} />
        </a>
      </div>
    </section>
  );
}

const rootElement =
  typeof document === "undefined" ? null : document.getElementById("root");
if (rootElement) {
  /* Vite HMR 会重新执行整个入口模块。如果在 #root 上再 createRoot 一次，
     React 会报 "container has already been passed to createRoot" 并让整棵树
     停止更新（表现就是探索频道偶发空白）。这里把 root 挂在元素上复用，
     再 render 新树，热更新才能继续生效。 */
  const rootKey = Symbol.for("lenovo.design-system.react-root");
  const root = (rootElement[rootKey] ||= createRoot(rootElement));
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
}

// 与内容区共用同一套组件，供生成的 Demo / 资源包复用，保证三处完全一致。
export {
  App,
  ListCatalog,
  ListFoundationElements,
  ListFoundationAppCollectionCard,
  ListFoundationListItemAppCard,
  ListFoundationListIteTextCard,
  ListVariantsPreview,
  ListVariantsListItemAppCard,
  ListVariantsListIteTextCard,
  ListModuleHeading,
  SectionTitleBarVariants,
  SectionTitleBar,
  ListIteText,
  AccessoryImage,
  PlayerButton,
  ButtonSpecimen,
  ProgressButtonSpecimen,
  ListIteTextPreview,
  ListItemAppSpecimen,
  InstallActionButton,
  AppCollectionCard,
  CardGroupApplicationRow,
  CardGroupSupportiveCopy,
  CardGroupImmersive,
  RankingCardGroup,
  HotSearchCard,
  getAppCollectionSpec,
  listPackageDownloads,
};
