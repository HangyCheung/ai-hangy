/* 真机预览 · 屏渲染器
 *
 * 该文件同时用于浏览器（站点内嵌 iframe）与 Node SSR（scripts/build-device-preview.mjs），
 * 因此模块顶层不得访问 document / window。
 *
 * 三条来源约束：
 *   1. 内容区一律渲染 main.jsx 导出的真实站点组件（CardGroupImmersive / AppCollectionCard /
 *      SectionTitleBar / ListItemAppSpecimen / ListIteText / ButtonSpecimen / AccessoryImage），
 *      组件一改，真机预览跟着改，不存在第二份实现。
 *   2. 尺寸、间距、圆角、颜色、字体只允许来自 layout-rules.js 或 generated/tokens.css，
 *      device-preview.css 由 scripts/audit-device-preview.mjs 锁死，不得出现字面值。
 *   3. 站点暂缺的槽位（sheet / keyboard / quickEntryRow / statTiles /
 *      detailHeader / metaStats）在 layout-rules.js
 *      里标为 degraded，这里仍然用站点组件拼出骨架，并压一条显式「后续会补充」标注。
 */
import React, { useCallback, useEffect, useId, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ScrollbarTextarea } from "./scrollbar-textarea.jsx";
import { useScrollbarActivity } from "./scrollbar-activity.js";
import {
  AccessoryImage,
  AppCollectionCard,
  ButtonSpecimen,
  CardGroupApplicationRow,
  CardGroupEditorAppSingle,
  CardGroupEditorMulti,
  CardGroupEditorSingle,
  CardGroupGridBanner,
  CardGroupImmersive,
  CardGroupRegular,
  CardGroupSupportiveCopy,
  HotSearchCard,
  ListIteText,
  ListItemAppSpecimen,
  InstallActionButton,
  ProgressButtonSpecimen,
  PlayerButton,
  RankingCardGroup,
  ResourceLoadingPreview,
  UninstallFeedbackSample,
  SectionTitleBar,
  TagWithIcon,
  TagRecommend,
  sampleCoverColor,
} from "./main.jsx";
import {
  ShellStatusBar,
  ShellTitleBar,
  ShellChipsTabM,
  ShellChannelTabs,
  ShellPadTitleBar,
  ShellSegmentedTabs,
  ShellGridTab,
  ShellChipsTab,
  ShellSidebar,
  ShellBottomNav,
  ShellBottomAction,
  ShellHomeIndicator,
  usePointerPress,
  titleBarVariantFor,
} from "./shell-components.jsx";
import { rankingCardColors } from "./ranking-card-colors.js";
import { searchResultPreviewAssets } from "./component-registry.js";
import {
  ALWAYS_SHELL,
  PHONE_POPUP_MAX_HEIGHT_RATIO,
  APP_COLLECTION_COLUMNS,
  APP_COLLECTION_EXTRA,
  CATEGORY_LIST_COLUMNS,
  CARD_GRID_COLUMNS,
  CARD_TILE_COLUMNS,
  CONTENT_TAIL_GAP,
  DETAIL_NOTICE_WIDTH,
  EMBEDS,
  EMBED_CONTENT_GAP,
  FRAME_COLUMNS,
  FRAMES,
  GRID,
  GRID_BANNER,
  GRID_BANNER_COLUMNS,
  IMMERSIVE_DETAIL,
  immersiveHeroHeight,
  immersiveHeroPool,
  INSTALL_HERO,
  MOTION,
  PAD_SPLIT,
  canUsePadSplit,
  canUsePadSplitViewport,
  RANKING_CARD_COLUMNS,
  RANKING_CARD_WIDTHS,
  RANKING_SINGLE_COLUMNS,
  RANKING_SINGLE_EXTRA,
  RANKING_THREE_COLUMNS,
  RETURNING_APP_COLUMNS,
  RETURNING_HERO_ART,
  ROW_COLUMNS,
  SIDEBAR_COLUMNS,
  SEARCH_FLOAT,
  SEARCH_KEYBOARD,
  SEARCH_RESULT_COLUMNS,
  SEARCH_RESULT_EMPTY_WIDTH,
  SEARCH_SUGGEST_COLUMNS,
  SEARCH_SUGGEST_COUNTS,
  SECTIONS,
  WRITE_REVIEW,
  WELCOME_INSTALL_BUTTON_WIDTH,
  DEGRADED,
  toRankedRecord,
} from "./layout-rules.js";
import {
  ACTION_TARGETS,
  DETAIL_TABS,
  DETAIL_ROOTS,
  SCREENS,
  SEARCH_LADDER,
  SHELL_TAB_TARGETS,
  STARTUP_PREVIEWS,
  TAB_ROOTS,
  TITLE_ACTION_TARGETS,
  detailGroupForScreen,
  SCREEN_PARENTS,
  screenById,
} from "./screens/index.js";
/* 卡片组封面清单：由 scripts/build-banner-media.py 从本机 banner 素材库整备而来。 */
import { BANNER_COVERS } from "./banner-covers.js";
/* 小编推荐二级页：页面内的整卡详情，内容元素复用站点 ListItemAppSpecimen。 */
import { EditorDetailCard, editorDetailBlocks } from "./editor-detail.jsx";
/* 屏渲染器的样式跟随模块本身：站点的「单屏实操」直接挂这份 DeviceScreen，
   生成出来的整屏 HTML 也引用同一份 device-preview.css，两处不会再各拿一份。 */
import "./device-preview.css";
import "./empty-state-copy.css";
import { updateIdentity, sameUpdateVersion, reconcileIgnoredUpdates, maskAccount, profileAccount, systemUpdateSamples, updatePreviewLimit, updateDisplayCount, updateBatchDownloadMb, unusedAppCandidates, cleanupSummary, deviceStorage, isLowStorage } from "./mine-page-data.js";
import { UPDATE_DETAIL_COPY, UPDATE_NOTE_SAMPLES } from "./screens/mine-update-copy.js";
import { PrivacyModes } from "./privacy-modes.jsx";
import { PopupPreview, SEARCH_FEEDBACK_POPUP } from "./popup-preview.jsx";
/* 弹层「满入快出」统一退场：入场播满 base，关闭时播 exit 再卸载。 */
import { useExitTransition } from "./use-exit-transition.js";
import desktopWidgetAssets from "../assets-source/desktop-widgets/manifest.json";

/* 壳层样式与站点组件 Demo 同源：组件一改，这里跟着改。 */
import "./shell-components.css";
import { assetUrl } from "./asset-url.js";

/* 屏渲染器同时用于浏览器与 Node SSR：SSR 没有 DOM，退回 useEffect，
   浏览器里用 layout effect 在首帧前起动画，避免新屏先整块亮一下再淡入。 */
const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

export { FRAMES, SCREENS };

/* 行内图标走站点已经发布的 public 资源；卡片组封面走本机 banner 素材库的整备产物
   （public/banner/，清单见 banner-covers.js，原始文件与像素见 public/banner/SOURCES.md）。 */
const STAR_ICON = "/icons/figma/ic_star_filled.svg";
const FIRE_ICON = "/icons/figma/ic_fire_filled.svg";

/* 取数步长：与池长互质，保证一条内容带之内不会取到同一条应用两次。 */
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
const strideFor = (length) => {
  for (let step = Math.max(2, Math.floor(length * 0.618)); step < length; step += 1) {
    if (gcd(step, length) === 1) return step;
  }
  return 1;
};

/* 详情入口的三种形态与头图都用稳定散列做「随机」：
   - 入口在每次打开应用详情时随机选常规 / 沉浸式 / 不在架，各 1/3；
   - 头图按住 appId 在素材池里轮换，同一应用换画板保持同一张图。 */
const pickDetailRoot = () => (
  /* 三选一按等宽取值：先按 3 分段，再取分段内的根屏，
     连续点几次也不会因为阈值偏向某一种形态。 */
  DETAIL_ROOTS[Math.min(DETAIL_ROOTS.length - 1, Math.floor(Math.random() * DETAIL_ROOTS.length))]
);

/* 详情页右上角「更多」菜单（Figma 1361:168514）：
   收藏 / 分享 / 意见反馈，卡片 208 宽、内边距 8，条目 40 高。 */
const DETAIL_MENU = {
  width: 208,
  minEdge: 8,
  /* 菜单盖住触发按钮：顶边比按钮高 4dp，右边缘比按钮再外扩 6dp。 */
  offsetTop: 4,
  offsetRight: 6,
};

const DETAIL_MENU_ITEMS = [
  { id: "favorite", label: "收藏", icon: "/icons/figma/ic_star_outline.svg" },
  { id: "share", label: "分享", icon: "/icons/figma/ic_external-link_outline.svg" },
  { id: "feedback", label: "意见反馈", icon: "/icons/figma/ic_help-circle_outline.svg" },
];

/* 头图资源：显示图按画板取对应比例的池（横屏 4.74:1 / 竖屏 16:9），
   取色源图固定取竖屏池的同一张 —— 两个池同序同名，同一个散列下标指向同一张源图。
   这样同一款应用在横竖屏的页面底色一致：横屏只是把同一张图预裁成 4.74:1 显示，
   取色仍按原图算，不会因为裁切把绿色地平线切掉而变成深蓝。 */
const immersiveHeroAssets = (app, frameId) => {
  /* 从精选卡片进详情时，头图直接复用该卡的封面，保证卡片与详情一致。 */
  if (app?.__cover) return { display: app.__cover, tone: app.__cover };
  const text = String(app?.id || app?.appId || app?.name || "app");
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const index = (hash >>> 0);
  const displayPool = immersiveHeroPool(frameId) || [];
  const tonePool = immersiveHeroPool("phone") || [];
  if (!displayPool.length) return { display: "", tone: "" };
  return {
    display: displayPool[index % displayPool.length],
    /* 取色源图按竖屏池取，保证横竖屏同一个色值。 */
    tone: tonePool.length ? tonePool[index % tonePool.length] : displayPool[index % displayPool.length],
  };
};

/* 屏数据里的 apps 描述 → 真实数据切片。池不存在时返回空数组，由空态兜住。
 * 带里写了 from 的（详情页那种「必须跟随被点应用」的带）固定从 from 取；
 * 没写 from 的起点由 planBands 顺序分配。应用池已按大牌榜单排好序，带内按顺序连续取，
 * 因此一排图标读起来就是榜单顺序；游戏池没有榜单，仍用互质步长打散避免同类扎堆。 */
export const pickApps = (pool, spec) => {
  if (!spec) return [];
  const key = spec.pool || "app";
  const list = pool?.[key] || [];
  if (list.length === 0) return [];
  /* 指定应用顺序的带（基础模式这类按设计稿排序的页面）：
     按简称匹配 Apple 记录，只把展示名换成简称，图标 / 描述 / 标签仍用真实数据。 */
  if (Array.isArray(spec.names)) {
    return spec.names
      .map((name) => {
        const hit = list.find((app) => app.name === name)
          || list.find((app) => String(app.name).startsWith(name));
        return hit ? { ...hit, name } : null;
      })
      .filter(Boolean);
  }
  const count = Math.ceil(spec.count || 1);
  const from = spec.from || 0;
  const step = spec.step || (key === "app" ? 1 : strideFor(list.length));
  const out = [];
  for (let i = 0; i < count; i += 1) out.push(list[(from + i * step) % list.length]);
  return out;
};

/* 屏 id → 稳定数字种子：不同屏从池的不同位置起取，屏与屏之间素材也不重复。 */
export const screenSeed = (id) => {
  let hash = 0;
  const text = String(id || "");
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 100000;
  return hash;
};

/* 一条内容带的卡片列数：
   - 瀑布带（band.grid）按 CARD_GRID_COLUMNS 平分整行 —— 探索页的卡片瀑布；
   - 并列带（band.tile）按 CARD_TILE_COLUMNS 露出下一张的边 —— 频道页的同构卡片并列；
   - 其余带一张（主视觉卡 / 应用位卡）。
   两套列数都只写在 layout-rules.js，这里只做选择，不出现字面列数。 */
const bandColumns = (band, frameId) => {
  if (band.grid) return CARD_GRID_COLUMNS[frameId] || 1;
  if (band.tile) return CARD_TILE_COLUMNS[frameId] || 1;
  if (band.type === "gridBanner") return GRID_BANNER_COLUMNS[frameId] || 2.1;
  return 1;
};

/* frame 分流：未登记 = 各画板共用；phone/pad 按设备类型；
   pad-portrait / pad-landscape 再按 Pad 竖横拆。 */
const bandMatchesFrame = (band, frame) => {
  if (!band?.frame) return true;
  if (band.frame === frame?.id) return true;
  if (band.frame === frame?.kind) return true;
  return false;
};

/* 一屏之内的素材分配：内容带按顺序各拿一段，两个池各走各的游标（应用集与游戏集不混用）。
 * 分配结果写回 band.apps.from / step，渲染层只按这份结果取数，自己不编偏移。 */
export const planBands = (bands, pool, seed, firstFrom = 0, coverLength = BANNER_COVERS.regular.length) => {
  const cursor = { app: seed, game: seed, minigame: seed };
  /* 封面单独一条游标：同屏每张卡按顺序各取一张，不复用前面卡片已经用过的封面。 */
  const coverTotal = Math.max(1, coverLength);
  let coverCursor = (seed + 17) % coverTotal;
  const reservedCovers = new Set(
    (bands || [])
      .map((band) => String(band.cover || "").match(/-(\d+)\.jpg$/))
      .filter(Boolean)
      .map((match) => Number(match[1]) - 1),
  );
  const nextCover = (need) => {
    let start = coverCursor;
    for (let attempt = 0; attempt < coverTotal; attempt += 1) {
      let free = true;
      for (let i = 0; i < need && free; i += 1) {
        if (reservedCovers.has((start + i) % coverTotal)) free = false;
      }
      if (free) {
        coverCursor = (start + need) % coverTotal;
        return start;
      }
      start = (start + 1) % coverTotal;
    }
    coverCursor = (start + need) % coverTotal;
    return start;
  };
  /* 每屏第一条应用带固定从池首（榜首）起，首屏第一眼就是超级应用，不会跳过头部品牌。 */
  let firstAppBand = true;
  return (bands || []).map((band) => {
    if (band?.type === "minePair") {
      const [left] = planBands(band.left ? [band.left] : [], pool, seed, firstFrom, coverLength);
      const [right] = planBands(band.right ? [band.right] : [], pool, seed + 31, firstFrom, coverLength);
      if (left?.apps?.pool === "app" || right?.apps?.pool === "app") firstAppBand = false;
      return { ...band, left, right };
    }
    const spec = band.apps;
    if (!spec) return band;
    const key = spec.pool || "app";
    const isFirstAppBand = key === "app" && firstAppBand;
    if (key === "app") firstAppBand = false;
    if (spec.from != null) return band;
    const length = (pool?.[key] || []).length;
    if (length === 0) return band;
    const step = key === "app" ? 1 : strideFor(length);
    /* 横滑条数下限（swipeMin）也计入游标步进：本条带多取的卡片不会与下一条带重叠。 */
    const need = Math.max(Math.ceil(spec.count || 1), Number(band.swipeMin) || 0);
    /* 屏数据声明了内容起点（开学季从教育类起取）时，首条应用带从该位置开始；
       其余屏仍从池首起，保持「首屏第一眼是头部应用」。 */
    const from = isFirstAppBand ? Math.max(0, Number(firstFrom) || 0) % length : cursor[key] % length;
    /* 游标按「本带实际跨过的条数」前进，走完一整轮回到起点（不无限增长）。 */
    cursor[key] = (from + need * step) % (length * step);
    /* 卡片组封面按本条带实际会渲染的张数占用，跨带顺序推进：
       同一屏内不会出现两张相同的封面，也不改封面库本身的顺序。 */
    const coverNeed = band.type === "featureCard"
      ? Math.max(1, Math.ceil(spec.count || 1), Number(band.swipeMin) || 0)
      : 0;
    const coverFrom = coverNeed > 0 ? nextCover(coverNeed) : null;
    return {
      ...band,
      apps: { ...spec, from, step },
      ...(coverFrom != null ? { coverFrom } : {}),
    };
  });
};

/* 应用行 / 卡片行里的「一句话说明」：真实商店没有单独的副标题字段，
   Apple 返回的描述首行就是商店列表里显示的那一句，取首行（过长才截断），
   文案仍然来自真实数据，不自己编。 */
export const shortLine = (app) => {
  const source = String(app?.description || app?.tagline || "");
  const first = source.split("\n").map((line) => line.trim()).find(Boolean) || "";
  return first.length > 28 ? first.slice(0, 28) + "…" : first;
};

/* 详情页信息条的数量文案：亿级收一位小数、万级取整，与稿里
   「9984 个评分 / 11.4 亿」的读法一致；只在渲染层格式化，不改数据。 */
export const formatCount = (value) => {
  const count = Number(value) || 0;
  if (count >= 100000000) return (count / 100000000).toFixed(1) + " 亿";
  if (count >= 10000) return Math.round(count / 10000) + " 万";
  return String(count);
};

const appToRecord = (app, type = "应用") => ({
  appName: app?.name || "",
  iconUrl: app?.iconUrl || "",
  type,
  description: shortLine(app),
});

/* 卡片组封面：四种卡片组（重点突出卡 / 常规卡 / 小编推荐单卡与多卡）共用同一套取数 ——
   按自己的频道在 banner 库里顺序取，种子是「本带的取数起点 + 卡序」，
   因此同一条带里相邻几张封面不撞，相邻两条带也不会又从头来一遍。
   游戏封面只在游戏频道出现，其余频道一律走常规库（见 DeviceScreen 的 channel）。 */
export const bannerCover = (channel, seed) => {
  const list = BANNER_COVERS[channel] || BANNER_COVERS.regular;
  if (list.length === 0) return null;
  return assetUrl(list[Math.abs(Math.floor(seed)) % list.length]);
};

const Tagged = ({ children, type }) => {
  const spec = SECTIONS[type];
  if (!spec?.degraded) return children;
  return (
    <div className="dp-degraded" data-degraded={type}>
      <div className="dp-degraded-body">{children}</div>
      <p className="dp-degraded-note">
        <strong>后续会补充</strong>
        <span>{DEGRADED[type]?.note}</span>
      </p>
    </div>
  );
};

/* ---------- 内容带 ----------
 * 每一块都由站点组件拼装：区块标题统一 SectionTitleBar，应用卡统一 AppCollectionCard，
 * 应用行统一 ListItemAppSpecimen，文字行统一 ListIteText，卡片组统一 CardGroup*。
 * 真机里不再自建任何「像组件」的东西，因此站点组件改一次，这里全部跟着改。
 */

function BandTitle({ title, disclosure, size, onMore }) {
  if (!title) return null;
  return <SectionTitleBar title={title} size={size || "large"} disclosure={disclosure || "icon-text"} onMore={(!disclosure || disclosure === "icon-text") ? onMore : undefined} />;
}

/* 这几类卡片的标题右侧不展示「更多」：重点内容卡（沉浸 / 常规）、田字格、排行卡。 */
const NO_MORE_DISCLOSURE = new Set([
  "v2_highlight_immersive",
  "v2_highlight_normal",
  "v2_grid_banner",
  "v2_app_rank",
  "v2_editor_app",
  "v2_editor_one_app",
  "v2_editor_text",
  "minigame_horizontal_media_list",
  "minigame_topics",
]);
/* 秒玩排行卡（minigame_tops / minigame_categories 同一套 UI）的模块标题
   只保留尾缀 chevron，不带「更多」两个字；应用侧排行卡标题则完全没有尾缀。 */
const ICON_ONLY_DISCLOSURE = new Set(["minigame_tops", "minigame_categories"]);
const titleDisclosure = (band) => (
  ICON_ONLY_DISCLOSURE.has(band.moduleGroup)
    ? "icon"
    : NO_MORE_DISCLOSURE.has(band.moduleGroup) ? "none" : band.disclosure
);

/* 沉浸卡：探索页是「引导语 + 标题 + 说明 + 图标行」，游戏页是「播放 + 应用行」，
   两种排布都落在站点 CardGroupImmersive 自己的两个可选槽位上。

   张数：带里登记 tile: true 时按产品框架的「内容卡片」列数铺多张
   （Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1，末位露出下一张的边），
   每张取池里不同的一条应用；探索页这种「一张主视觉卡」的段落不登记，仍是一张。
   带里没写 apps 的沉浸卡（探索页主视觉卡）默认取池首条：
   缺 apps 时若直接返回空数组，整块卡片会在屏上消失。 */
function FeatureCard({ band, apps, onShelfMore, frameId, channel, onOpen, onOpenEditor, index = 0 }) {
  const tiles = bandColumns(band, frameId);
  /* swipeMin 只补可滑条数，不参与列宽：列宽永远是 CARD_TILE_COLUMNS 的露边档位。 */
  const cardCount = Math.max(tiles, Number(band.swipeMin) || 0);
  /* 带里写了 apps 就按分配结果取（起点由 planBands 给）；没写则退回池首条，
     保证缺 apps 的沉浸卡不会整块消失。 */
  const cards = pickApps(
    apps,
    band.apps ? { ...band.apps, count: cardCount } : { pool: "app", from: 0, count: cardCount },
  );
  /* 卡片组封面：四种卡片组共用同一套取数，只按频道分池，见 bannerCover。
     coverOffset 是屏数据给的「封面整体后移」量，用来让两个共用同一封面库的频道
     （游戏 / 秒玩）首屏不撞图；不写时按原顺序取。 */
  const cover = (index) => (
    band.cover && index === 0
      ? assetUrl(band.cover)
      : bannerCover(
        band.coverChannel || channel,
        (band.coverFrom ?? band.apps?.from ?? 0) + index + (band.coverOffset || 0),
      )
  );
  /* play = 卡片上的播放按钮；appRow = 卡片底部的应用行（图标 + 名称 + 说明 + 按钮）。
     两者互相独立：探索页的主视觉卡是「标题区 + 图标行」，游戏 / 秒玩 / 学习页
     是「封面 + 应用行」，按 Figma 稿分别登记，不再用同一个开关兼职。 */
  const useAppRow = Boolean(band.appRow);
  /* 频道语义：秒玩 / 小游戏走站点组件已有的游戏外观分支（蓝色「秒玩」按钮 + 圆形图标），
     应用走默认「安装」按钮。这里只传语义，具体外观由组件本体决定。 */
  const isGame = band.appType === "秒玩" || band.appType === "小游戏";
  const variant = band.variant || "immersive";
  /* 小编推荐卡：精选等非探索页面进入页面级二级页（整卡）。
     探索频道的那一份由嵌入页自己开页内浮窗，不走这里。 */
  const editorInteraction = (scheme, heroFor, random = false) => ({
    role: "button",
    tabIndex: 0,
    onClick: (event) => {
      const chosen = random
        ? (Math.random() < 0.5 ? "editor-single" : "editor-multi")
        : scheme;
      onOpenEditor?.(
        chosen,
        typeof heroFor === "function" ? heroFor(chosen) : heroFor,
        event?.currentTarget?.getBoundingClientRect?.() || null,
      );
    },
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const chosen = random
        ? (Math.random() < 0.5 ? "editor-single" : "editor-multi")
        : scheme;
      onOpenEditor?.(chosen, typeof heroFor === "function" ? heroFor(chosen) : heroFor);
    },
  });
  /* 整卡点击：封面 / 标题区也进这张卡对应应用的详情页。
     卡内已有的按钮 / 应用行 / 播放键各自处理点击，命中它们时交给它们，
     避免一次点击往屏栈里压两层详情。 */
  const cardInteraction = (app, coverUrl) => ({
    role: "button",
    tabIndex: 0,
    onClick: (event) => {
      const nested = event.target.closest?.('button, [role="button"], a');
      if (nested && nested !== event.currentTarget) return;
      onOpen?.(app, band.apps?.pool || "app", coverUrl);
    },
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      onOpen?.(app, band.apps?.pool || "app", coverUrl);
    },
  });
  /* v2_highlight_immersive / minigame_horizontal_media_list：首位不显示独立段落标题；
     放到非头部位置时必须显示 SectionTitleBar，标题仍由屏数据提供。 */
  const showSectionTitle = variant !== "immersive"
    || (
      (band.moduleGroup === "v2_highlight_immersive"
        || band.moduleGroup === "minigame_horizontal_media_list")
      && index > 0
      && Boolean(band.title)
    );
  if (cards.length === 0) return null;
  return (
    <section
      className="dp-band"
      data-band="featureCard"
      data-module-group={band.moduleGroup || undefined}
      data-tiles={tiles}
      data-cards-mode={band.grid ? "grid" : "peek"}
      style={{
        "--dp-card-cols": tiles,
        /* 宽度按「完整张数」折算：小数位只负责露出下一张的边，
           不参与除法的分母，否则 1.1 张会算出 297dp 的窄卡。 */
        /* 卡宽始终按设计完整展示数计算；实际卡片不足时保持设计卡宽并左对齐，
           剩余空间留在轨道末端，不拉伸卡片。 */
        "--dp-card-count": Math.max(1, Math.floor(tiles)),
      }}
    >
      {/* 沉浸卡把标题放在卡内；常规卡与小编推荐卡是「区块标题 + 卡片列」，
          标题走 SectionTitleBar，与设计稿的段落结构一致。 */}
      {showSectionTitle && (
        <BandTitle title={band.title} disclosure={titleDisclosure(band)} onMore={cards.length && onShelfMore ? () => onShelfMore(band.title, cards, band.apps?.pool) : undefined} />
      )}
      <div
        className="dp-cards"
        data-partial={cards.length < Math.floor(tiles) ? "true" : undefined}
      >
        {cards.map((app, index) => {
          /* 标题与说明缺省取被点应用自己的名称与一句话说明，屏数据不手抄应用文案。 */
          const label = band.title || app.name;
          const caption = band.copy || shortLine(app);
          /* 小编推荐卡组逐张文案：一条带可滑多张时按卡序取，缺省回退带级文案。 */
          const cardCopy = band.cardCopies?.length
            ? band.cardCopies[index % band.cardCopies.length]
            : null;
          const heading = (
            <>
              {band.kicker && <em className="card-group-immersive-kicker">{band.kicker}</em>}
              {label && <strong>{label}</strong>}
              {caption && !useAppRow && <small>{caption}</small>}
            </>
          );
          const icons = pickApps(apps, band.icons).map((item, iconIndex) => (
            <AccessoryImage
              key={item.id + "-" + iconIndex}
              src={item.iconUrl}
              alt={item.name}
              size={50}
              game={isGame}
              loading={index === 0 ? "eager" : "lazy"}
            />
          ));
          const appRow = useAppRow ? (
            <CardGroupApplicationRow
              icon={app.iconUrl}
              appName={app.name}
              /* 应用行的说明句取被点应用自己的文案，屏数据不手抄应用名与描述。 */
              description={shortLine(app)}
              dark
              type={band.appType}
              buttonAppearance={band.buttonAppearance}
              interactiveInstall
              onInspect={() => onOpen?.(app, band.apps?.pool, cover(index))}
            />
          ) : null;
          /* 精选频道的另外三种卡片组：常规卡、小编推荐（单个 / 多应用）。
             卡体本身是 main.jsx 导出组件，这里只喂真实应用数据。 */
          if (variant === "regular") {
            /* 游戏预约：常规卡母版不变，应用行换成 ListItemApp Page 的两字段变体，
               预约信息紧跟在应用名之后。 */
            const reservationRow = band.appRowMode === "reservation";
            return (
              <CardGroupRegular
                key={app.id + "-" + index}
                cover={cover(index)}
                interaction={cardInteraction(app, cover(index))}
                appRow={reservationRow ? (
                  <ListItemAppSpecimen
                    app={{ ...app, appName: app.name, description: shortLine(app) }}
                    secondaryText={band.secondaryText}
                    compactIcon
                    hideDivider
                    hideDescription
                    buttonLabel="预约"
                    onInspect={() => onOpen?.(app, band.apps?.pool, cover(index))}
                  />
                ) : (
                  <CardGroupApplicationRow
                    icon={app.iconUrl}
                    appName={app.name}
                    description={shortLine(app)}
                    type={band.appType}
                    interactiveInstall
                    onInspect={() => onOpen?.(app, band.apps?.pool, cover(index))}
                  />
                )}
              />
            );
          }
          if (variant === "editorAppSingle") {
            const cardTitle = cardCopy?.title || band.cardTitle || "小编推荐";
            const cardDesc = cardCopy?.copy || band.copy || shortLine(app);
            return (
              <CardGroupEditorAppSingle
                key={app.id + "-" + index}
                cover={cover(index)}
                interaction={editorInteraction("editor-single", {
                  cover: cover(index),
                  title: cardTitle,
                  description: cardDesc,
                  icons: [],
                  app: appToRecord(app, band.appType),
                  appType: band.appType,
                })}
                copy={(
                  <CardGroupSupportiveCopy
                    title={cardTitle}
                    description={cardDesc}
                    dark
                  />
                )}
                app={appToRecord(app, band.appType)}
                onOpenApp={() => onOpen?.(app, band.apps?.pool || "app", cover(index))}
              />
            );
          }
          if (variant === "editorSingle") {
            /* v2_editor_text：二级页随机单应用 / 多应用；头图跟随这张卡。 */
            const cardTitle = cardCopy?.title || band.cardTitle || "小编推荐";
            const cardDesc = cardCopy?.copy || band.copy || shortLine(app);
            const multiIcons = pickApps(apps, {
              pool: band.icons?.pool || "app",
              from: (band.apps?.from || 0) + index * 4,
              count: 4,
            }).map((item) => ({ src: item.iconUrl, alt: item.name }));
            return (
              <CardGroupEditorSingle
                key={app.id + "-" + index}
                cover={cover(index)}
                interaction={editorInteraction("editor-single", (chosen) => ({
                  cover: cover(index),
                  title: cardTitle,
                  description: cardDesc,
                  icons: chosen === "editor-multi" ? multiIcons : [],
                  app: chosen === "editor-single" ? appToRecord(app, band.appType) : null,
                  appType: band.appType,
                }), true)}
                copy={(
                  <CardGroupSupportiveCopy
                    title={cardCopy?.title || band.cardTitle || "小编推荐"}
                    description={cardCopy?.copy || band.copy || shortLine(app)}
                    dark
                    button="查看"
                  />
                )}
              />
            );
          }
          if (variant === "editorMulti") {
            const iconItems = pickApps(apps, {
              pool: band.icons?.pool || "app",
              from: (band.apps?.from || 0) + index * 4,
              count: 4,
            });
            return (
              <CardGroupEditorMulti
                key={app.id + "-" + index}
                cover={cover(index)}
                type={band.appType}
                interaction={editorInteraction("editor-multi", {
                  cover: cover(index),
                  title: cardCopy?.title || band.cardTitle || "小编推荐",
                  description: cardCopy?.copy || band.copy || shortLine(app),
                  icons: iconItems.map((item) => ({ src: item.iconUrl, alt: item.name })),
                  appType: band.appType,
                })}
                copy={(
                  <CardGroupSupportiveCopy
                    title={cardCopy?.title || band.cardTitle || "小编推荐"}
                    description={cardCopy?.copy || band.copy || shortLine(app)}
                    dark
                  />
                )}
                icons={iconItems.map((item, iconIndex) => (
                  <button
                    key={item.id + "-" + iconIndex}
                    type="button"
                    className="dp-editor-icon-hit"
                    aria-label={item.name}
                    onClick={(event) => {
                      event.stopPropagation();
                      onOpen?.(item, band.icons?.pool || "app");
                    }}
                  >
                    <AccessoryImage
                      src={item.iconUrl}
                      alt={item.name}
                      size={50}
                      game={isGame}
                      className="is-app-ring"
                    />
                  </button>
                ))}
              />
            );
          }
          return (
            <CardGroupImmersive
              key={app.id + "-" + index}
              cover={cover(index)}
              interaction={cardInteraction(app, cover(index))}
              play={Boolean(band.play)}
              heading={appRow ? null : heading}
              icons={appRow ? [] : icons}
              appRow={appRow}
              onPlayerInspect={() => onOpen?.(app, band.apps?.pool, cover(index))}
            />
          );
        })}
      </div>
    </section>
  );
}

/* 装机必备头图：三种画板共用原稿光效和插画，文案保持可读文本。 */
function InstallHero({ band, frameId }) {
  const returning = band.variant === "returning";
  const art = RETURNING_HERO_ART;
  return (
    <section className="dp-band" data-band="installHero">
      <div className="dp-install-hero" style={{
        height: INSTALL_HERO.height,
        "--dp-install-hero-fade-top": `${INSTALL_HERO.fadeTop}px`,
        "--dp-install-hero-light-width": `${INSTALL_HERO.lightWidth}px`,
      }}>
        <img className="dp-install-hero-light" src={assetUrl("/device-preview/install-hero-light-3x.png")} alt="" />
        {returning ? (
          <div className="dp-returning-hero-art" style={{ width: art.width, top: art.top, right: art.right[frameId] }}>
            <img className="dp-returning-hero-shadow" src={assetUrl("/device-preview/welcome-return/shadow.svg")} alt=""
              style={{ left: art.shadowX, top: art.shadowY }} />
            <img className="dp-returning-hero-image" src={assetUrl("/device-preview/welcome-return/hero-3x.png")} alt="" />
          </div>
        ) : (
          <img className="dp-install-hero-art" src={assetUrl("/device-preview/install-hero-cards-3x.png")} alt=""
            width={INSTALL_HERO.artWidth} height={INSTALL_HERO.artHeight} style={{ top: INSTALL_HERO.artTop }} />
        )}
        <div className="dp-install-hero-copy">
          <strong>{band.title}</strong>
          {band.copy && <small>{band.copy}</small>}
        </div>
      </div>
    </section>
  );
}

/* Checkbox-OnImage（Figma 940:187038）：26dp 热区 + 4dp 内距 + 18dp 圆 + 12dp 勾。
   选中态 functional_green_6；未选中态白 80% 叠黑 20%、2dp 白描边。
   容器相对 60dp 应用单元右上角外扩 6dp，父级不得裁切。 */
function CheckboxOnImage({ checked }) {
  return (
    <span
      className="dp-returning-app-check"
      data-component="checkbox-on-image"
      data-state={checked ? "checked" : "unchecked"}
      data-checked={checked}
      aria-hidden="true"
    >
      <span className="dp-returning-app-check-box">
        {checked && <img src={assetUrl("/icons/figma/checkbox/oic_checkmark_thick_bold.svg")} alt="" />}
      </span>
    </span>
  );
}

/* 预览设计稿中的固定勾选样件，不引入新的安装行为。 */
function ReturningApps({ band, frameId }) {
  return (
    <section className="dp-band dp-returning-apps" data-band="returningApps">
      <BandTitle title={band.title} disclosure="none" />
      <div className="dp-returning-apps-grid" style={{ "--dp-returning-columns": RETURNING_APP_COLUMNS[frameId] }}>
        {band.entries.map((name, index) => (
          <div className="dp-returning-app" key={name}>
            <span className="dp-returning-app-cell">
              <AccessoryImage
                src={assetUrl(`/device-preview/welcome-return/app-${index + 1}-3x.jpg`)}
                className="dp-returning-app-cover"
              />
              <CheckboxOnImage checked={index < 4} />
            </span>
            <strong>{name}</strong>
          </div>
        ))}
      </div>
    </section>
  );
}

/* cols = 屏内容区当前的分栏数（Phone 1 / Pad 竖 2 / Pad 横 3）。
   分栏后一条内容带只有一列宽，应用网格若继续用 Pad 的 6 列会挤成小格，
   所以分栏时回落到 Phone 的 4 列 —— 与 Figma Pad 稿里「卡内 4 列图标网格」一致。 */
function AppGrid({ band, apps, onShelfMore, kind, frameId, cols = 1, onOpen }) {
  const items = pickApps(apps, band.apps);
  const columns = cols > 1 ? GRID.phone.columns : GRID[kind]?.columns || GRID.phone.columns;
  const type = band.appType || (band.variant === "immersive" ? "小游戏" : "应用");
  const isGame = type === "秒玩" || type === "小游戏";
  /* 两行横滑应用集（搜索页热搜精选）：行数由屏数据给，卡宽由 CSS 按「整卡数 +
     末卡图标露边」反算（与单行应用组 / 横向应用架同一份 4 的倍数规则），
     超出屏宽的部分留在轨道里横滑。每行一条独立轨道（支持分开滑动），
     卡片仍按原来的「先竖后横」顺序分到各行，首屏排列不变。
     普通宫格继续按 GRID 的等分列数排。 */
  const isScroll = Boolean(band.scroll);
  const rows = Math.max(1, Number(band.rows) || 1);
  /* 横滑应用集的整卡数：复用单行应用组那份常量（Phone 4 / Pad 竖屏 8 / Pad 横屏 12），
     CSS 用它反算卡宽，使末卡图标正好露出 Phone 8 / Pad 15。 */
  const shelfColumns = APP_COLLECTION_COLUMNS[frameId] || APP_COLLECTION_COLUMNS.phone;
  /* 卡档位由屏数据给（缺省 M）：搜索页热搜精选是 S，其余宫格沿用 M。
     只传站点组件已有的 size 取值，样式仍在 .app-collection-card.size-* 里。 */
  const size = band.size === "S" ? "S" : "M";
  /* 每行一条轨道：原 grid 是 column 流，一列里上下两条是相邻记录，
     按行号取模拆开后，第一行仍是偶数位、第二行仍是奇数位，视觉顺序不变。 */
  const rowItems = isScroll
    ? Array.from({ length: rows }, (_, row) => items.filter((_, index) => index % rows === row))
    : [items];
  const renderCards = (list) =>
    list.map((app, index) => (
      <AppCollectionCard
        key={app.id + "-" + index}
        app={appToRecord(app, type)}
        type={type}
        size={size}
        buttonAppearance={band.buttonAppearance}
        interactiveInstall={!isGame}
        onInspect={() => onOpen?.(app, band.apps?.pool || "app")}
      />
    ));
  return (
    <section className="dp-band" data-band="appGrid">
      <BandTitle title={band.title} disclosure={band.disclosure} size={band.titleSize} onMore={items.length && onShelfMore ? () => onShelfMore(band.title, items, band.apps?.pool) : undefined} />
      {isScroll ? (
        <div className="dp-app-grid-rows">
          {rowItems.map((list, row) => (
            <div
              key={"row-" + row}
              className="dp-app-grid"
              data-variant={band.variant || "regular"}
              data-scroll="true"
              data-pad-padding={band.padPadding}
              style={{ "--dp-app-collection-count": shelfColumns }}
            >
              {renderCards(list)}
            </div>
          ))}
        </div>
      ) : (
        <div
          className="dp-app-grid"
          data-variant={band.variant || "regular"}
          data-pad-padding={band.padPadding}
          style={{ "--dp-grid-columns": columns }}
        >
          {renderCards(items)}
        </div>
      )}
    </section>
  );
}

/* 横向应用架：一行站点 AppCollectionCard，超出屏幕的部分裁掉（真机就是横滑）。
   卡宽不固定 82 / 94：按 layout-rules.js 的整卡数，加上末卡「图标露出
   Phone 8 / Pad 15」的露边，从应用架内容宽反算，随屏宽自动变化。 */
function AppShelf({ band, apps, onShelfMore, frameId, onOpen }) {
  const columns = APP_COLLECTION_COLUMNS[frameId] || APP_COLLECTION_COLUMNS.phone;
  /* 条数仍由屏数据决定，不在这里补数：应用架的卡片内容不随画板增删。 */
  const items = pickApps(apps, band.apps);
  const type = band.appType || (band.variant === "play" ? "秒玩" : "应用");
  const isGame = type === "秒玩" || type === "小游戏";
  return (
    <section className="dp-band" data-band="appShelf" data-module-group={band.moduleGroup || undefined}>
      <BandTitle title={band.title} disclosure={titleDisclosure(band)} onMore={items.length && onShelfMore ? () => onShelfMore(band.title, items, band.apps?.pool) : undefined} />
      <div
        className="dp-app-shelf"
        data-partial={items.length < columns ? "true" : undefined}
        style={{
          "--dp-app-collection-count": columns,
        }}
      >
        {items.map((app, index) => (
          <AppCollectionCard
            key={app.id + "-" + index}
            app={appToRecord(app, type)}
            type={type}
            size="M"
            interactiveInstall={!isGame}
            onInspect={() => onOpen?.(app, band.apps?.pool || "app")}
          />
        ))}
      </div>
    </section>
  );
}

/* 田字格卡组：从 9 个 functional level-2 颜色里为每张卡挑两种。
   用标题 + 序号做稳定散列，同一个屏每次重渲染都得到同一组配色，
   不同卡之间又会错开，观感上仍是随机组合。 */
const gridBannerPair = (seed, index) => {
  const text = `${seed}-${index}`;
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 100000;
  const first = hash % GRID_BANNER.palette.length;
  const step = 1 + (Math.floor(hash / GRID_BANNER.palette.length) % (GRID_BANNER.palette.length - 1));
  const second = (first + step) % GRID_BANNER.palette.length;
  return [GRID_BANNER.palette[first], GRID_BANNER.palette[second]];
};

/* 田字格卡横滑组：整卡数 2 / 4 / 6，末张露 screen_margin / 2。
   卡片本体是 main.jsx 的 CardGroupGridBanner，标题与素材由屏数据给。 */
function GridBanner({ band, frameId, index = 0 }) {
  const columns = GRID_BANNER_COLUMNS[frameId] || GRID_BANNER_COLUMNS.phone;
  const entries = band.entries || [];
  if (entries.length === 0) return null;
  return (
    <section
      className="dp-band"
      data-band="gridBanner"
      data-module-group={band.moduleGroup || undefined}
    >
      <BandTitle title={band.title} disclosure={titleDisclosure(band)} />
      <div
        className="dp-grid-banner-track"
        data-cols={columns}
        data-partial={entries.length < Math.floor(columns) ? "true" : undefined}
        style={{
          "--dp-card-count": Math.max(1, Math.floor(columns)),
        }}
      >
        {entries.map((entry, entryIndex) => {
          const [from, to] = gridBannerPair(band.title || "gridBanner", index + entryIndex);
          return (
            <CardGroupGridBanner
              key={`${entry.title}-${entryIndex}`}
              title={entry.title}
              art={assetUrl(entry.art)}
              from={`var(${from})`}
              to={`var(${to})`}
            />
          );
        })}
      </div>
    </section>
  );
}

/* 搜索结果里下载应用后插入的「下载这个应用的人还喜欢」卡片组：
   白色卡 + 40dp 小标题 + 单行 AppCollection S，内容列表左右/底部 8dp。 */
function MoreLikeGroup({ apps, excludeId, onOpen, anchorIndex = 0, columns = 1 }) {
  const list = useMemo(() => {
    const seen = new Set();
    return (apps?.app || []).filter((app) => {
      if (!app || app.id === excludeId || seen.has(app.id)) return false;
      seen.add(app.id);
      return true;
    }).slice(0, 14);
  }, [apps, excludeId]);
  if (list.length === 0) return null;
  return (
    <div className="dp-more-like-reveal">
      <section
        className="dp-more-like"
        data-band="moreLike"
        data-anchor-column={anchorIndex}
        style={{ "--dp-more-columns": columns }}
      >
        {/* 三角按结果页同一套列网格定位，中心对齐被点应用图标（50dp 图标区 74dp 的一半）。 */}
        <span className="dp-more-like-anchor-row" aria-hidden="true">
          {Array.from({ length: columns }, (_, index) => (
            <i key={index} className={index === anchorIndex ? "is-active" : undefined} />
          ))}
        </span>
        <div className="dp-more-like-card">
          <SectionTitleBar
            title="下载这个应用的人还喜欢"
            size="small"
            disclosure="none"
          />
          <div className="dp-more-like-list">
            {list.map((app) => (
              <AppCollectionCard
                key={app.id}
                app={appToRecord(app)}
                size="S"
                type="应用"
                interactiveInstall
                onInspect={() => onOpen?.(app, "app")}
              />
            ))}
            <span className="dp-more-like-tail" aria-hidden="true" />
          </div>
        </div>
      </section>
    </div>
  );
}

function AppRows({ band, apps, onShelfMore, onOpen, onSearchFeedback, cols = 1, frameId = "phone", kind = "phone", historyGame = false, searchTerm }) {
  const items = pickApps(apps, band.apps);
  const mode = band.mode === "card" ? "card" : "page";
  const showSecondary = Boolean(band.secondaryText);
  const promotedFirst = Boolean(band.promoted);
  const moreLikeOnDownload = Boolean(band.moreLikeOnDownload);
  const highlightSecond = Boolean(band.highlightSecond);
  const mediaSecond = Boolean(band.mediaSecond);
  const banner = searchResultPreviewAssets[band.searchResultBanner];
  const bannerSlots = Number(Boolean(banner));
  const [moreLikeTarget, setMoreLikeTarget] = useState(null);
  /* 换一次搜索词就是一份新结果：推荐卡回到「未点击」，
     不让上一个词点过的应用在新结果里继续挂着锚点。
     用 ref 比对而不是挂载即清：进详情再返回时词没变，推荐卡要保持原样。 */
  const previousSearchTerm = useRef(searchTerm);
  useEffect(() => {
    if (previousSearchTerm.current === searchTerm) return;
    previousSearchTerm.current = searchTerm;
    setMoreLikeTarget(null);
  }, [searchTerm]);
  if (band.emptyFeedbackQuery !== undefined) {
    const description = band.emptyFeedbackType === "empty-feedback-maintenance"
      ? `“${band.emptyFeedbackQuery || "XXX"}”由于开发者原因，已暂停维护`
      : band.emptyFeedbackType === "empty-feedback-sensitive"
        ? "变号软件很危险，让他们先回火星呆一下！"
        : band.emptyFeedbackQuery ? `与“${band.emptyFeedbackQuery}”相关的结果` : "试试其他关键词";
    return (
      <section className="dp-search-empty-feedback" style={{ "--dp-search-empty-width": `${SEARCH_RESULT_EMPTY_WIDTH}px` }}>
        <div className="empty-demo-copy">
          <strong>未找到</strong>
          <span>{description}</span>
        </div>
        <ButtonSpecimen appearance="black" size="M" label="去反馈" onInspect={onSearchFeedback} />
      </section>
    );
  }
  const hasShots = (app) => Boolean(
    app?.screenshots?.phone?.length || app?.screenshots?.pad?.length,
  );
  const showsResultMedia = (app) => mediaSecond && frameId === "phone"
    && (band.screenshotMedia || hasShots(app));
  /* 搜索结果按“排”渲染：Pad 竖屏 2 个一排、Pad 横屏 3 个一排。
     任意一个下载后，素材/更多人喜欢卡片组都插在这一整排下面，
     不再用 CSS 多栏导致某一列被截断留白。 */
  const isShelfMore = band.mode === "shelf-more";
  const asRows = moreLikeOnDownload || isShelfMore;
  const columns = asRows ? (SEARCH_RESULT_COLUMNS[frameId] || 1) : 1;
  const renderedRows = [];
  if (asRows) {
    const resultItems = [...items];
    if (band.showGameResults) {
      const play = apps.game?.[screenById("play").poolRange.game[0]];
      const reservation = apps.game?.[0];
      const gameResults = [
        play && { ...play, searchResultType: "play" },
        reservation && { ...reservation, searchResultType: "reservation" },
      ].filter(Boolean);
      resultItems.splice(2, 0, ...gameResults);
    }
    if (banner) resultItems.unshift(null);
    for (let index = 0; index < resultItems.length; index += columns) {
      renderedRows.push({ start: index, items: resultItems.slice(index, index + columns) });
    }
  }
  const markDownload = (app, index) => {
    if (!moreLikeOnDownload) return;
    /* 推荐卡全局只保留一张：后点安装的应用接管位置，旧位置不再保留。 */
    setMoreLikeTarget({ id: app.id, index, column: index % columns });
  };
  if (band.history) {
    const columns = ROW_COLUMNS[frameId] || 1;
    return <section className="dp-band dp-history-group" data-band="appRows">
      <BandTitle title={band.title} disclosure="none" />
      <div className="dp-history-grid" style={{ "--dp-history-columns": columns, "--dp-history-used": Math.min(items.length, columns) }}>
        {items.map((app, index) => <ListItemAppSpecimen key={app.id + ":" + index}
          app={{ ...appToRecord(app), description: shortLine(app) }} compactIcon hideDivider={index + columns >= items.length}
          secondaryText="89M｜版本7.8.47"
          action={<InstallActionButton initialLabel={index === 0 && band.apps.count > 1 ? <span className="dp-history-cloud" aria-label="重新下载" /> : "更新"} />}
          onInspect={() => onOpen?.(app, historyGame ? "game" : "app")} />)}
      </div>
    </section>;
  }
  const renderItem = (app, index, hideRowDivider = false) => {
    const isPromoted = promotedFirst && index === 0;
    const isSecond = highlightSecond && index === 1;
    const resultType = app.searchResultType;
    /* 秒玩 / 小游戏两种 appType 都要走秒玩语义（蓝色「秒玩」按钮、圆形图标）；
       来源带自己声明的 appType 优先，搜索结果的 play 样例也走这里。 */
    const isPlay = resultType === "play"
      || (isShelfMore && (band.appType === "秒玩" || band.appType === "小游戏"));
    const isReservation = resultType === "reservation";
    /* 二级页应用列表固定 3 个字段：小游戏记录没有安装次数 / 包大小，
       秒玩语义下改用分类作为辅助信息，不留空行。 */
    const playStats = isPlay && !searchSecondaryText(app) ? (app.category || "") : "";
    const stats = showSecondary && !resultType ? (searchSecondaryText(app) || playStats) : "";
    const record = appToRecord(app);
    return (
      <ListItemAppSpecimen
        key={app.id + "-" + index}
        app={isSecond
          ? { ...record, appName: app.__highlightedName || record.appName }
          : isReservation ? { ...record, description: "2027年12月 · 234人预约" } : record}
        mode={mode}
        type={isPlay ? "秒玩" : band.appType}
        className={resultType ? "search-result-" + resultType : undefined}
        buttonLabel={isReservation ? "预约" : undefined}
        showTag={Boolean(band.tag)}
        compactIcon={Boolean(band.compactIcon)}
        secondaryText={isPromoted ? "推广｜" + promotedSecondaryText(app) : stats}
        promoted={isPromoted}
        promoLeft={isPromoted ? promoLeftColor(app) : ""}
        highlightName={isSecond && Boolean(app.__highlightedName)}
        hideDivider={hideRowDivider
          || (isSecond && showsResultMedia(app))}
        buttonAppearance={isPromoted ? "green" : undefined}
        interactiveInstall={!resultType}
        onInstallStart={() => markDownload(app, index)}
        onInspect={isPlay ? undefined : () => onOpen?.(app, isReservation ? "game" : band.apps?.pool || "app")}
      />
    );
  };
  return (
    <section className="dp-band" data-band="appRows" data-module-group={band.moduleGroup || undefined}>
      <BandTitle title={band.title} disclosure={band.disclosure} onMore={items.length && onShelfMore ? () => onShelfMore(band.title, items, band.apps?.pool) : undefined} />
      <div
        className="dp-app-rows"
        data-mode={mode}
        data-cols={cols}
        data-layout={asRows ? "result-rows" : undefined}
        style={asRows ? { "--dp-result-cols": columns } : undefined}
      >
        {asRows ? renderedRows.map((row) => {
          const secondApp = row.items.find((app, offset) => row.start + offset - bannerSlots === 1);
          /* 推荐卡只有一个锚点：点击过的应用所在排胜出；预览分支固定锚定首排首项。 */
          const previewApp = band.showDownloadRecommendation && row.start === 0
            ? row.items.find(Boolean)
            : undefined;
          const recommendationApp = moreLikeTarget
            ? row.items.find((app) => app && !app.searchResultType && app.id === moreLikeTarget.id)
            : previewApp;
          const anchorColumn = moreLikeTarget
            ? Math.max(0, Math.min(columns - 1, moreLikeTarget.column))
            : 0;
          const hideDivider = Boolean(recommendationApp);
          return (
            <React.Fragment key={"result-row-" + row.start}>
              <div className="dp-app-row">
                {row.items.map((app, offset) => {
                  if (!app) return (
                    <div className="dp-result-banner" key={band.searchResultBanner}>
                      <AccessoryImage className="dp-result-banner-art" src={assetUrl(banner.art)} alt={banner.alt} />
                    </div>
                  );
                  const index = row.start + offset - bannerSlots;
                  const item = renderItem(app, index, hideDivider);
                  if (index !== 0 || !promotedFirst || !band.adxMedia || frameId !== "phone") return item;
                  return (
                    <div className="dp-adx-card" key={app.id} style={{ "--dp-promo-left": promoLeftColor(app) }}>
                      {item}
                      <ScreenshotCarousel
                        key={band.adxMedia.label}
                        app={app}
                        kind={kind}
                        onOpen={onOpen}
                        adxMedia={band.adxMedia}
                      />
                    </div>
                  );
                })}
              </div>
              {secondApp && showsResultMedia(secondApp) && (
                <div className="dp-result-media" key={"media-" + secondApp.id}>
                  <ScreenshotCarousel
                    key={band.screenshotMedia?.label}
                    band={null}
                    apps={apps}
                    kind={kind}
                    onOpen={onOpen}
                    app={secondApp}
                    previewMedia={band.screenshotMedia}
                  />
                </div>
              )}
              {recommendationApp && (
                <MoreLikeGroup
                  key={"more-" + row.start}
                  apps={apps}
                  excludeId={recommendationApp.id}
                  onOpen={onOpen}
                  anchorIndex={anchorColumn}
                  columns={columns}
                />
              )}
            </React.Fragment>
          );
        }) : items.map((app, index) => renderItem(app, index))}
      </div>
    </section>
  );
}

/* 三行横滑组：每列 3 条整宽 ListItemApp（Page），横滑看下一列。
   列数由条数推出（15 条 → 5 列），条数只写在屏数据里。 */
function AppRowsThree({ band, apps, onShelfMore, onOpen }) {
  const items = pickApps(apps, band.apps);
  if (items.length === 0) return null;
  const columns = [];
  for (let index = 0; index < items.length; index += 3) {
    columns.push(items.slice(index, index + 3));
  }
  return (
    <section className="dp-band" data-band="appRowsThree">
      <BandTitle title={band.title} disclosure={band.disclosure} onMore={items.length && onShelfMore ? () => onShelfMore(band.title, items, band.apps?.pool) : undefined} />
      <div className="dp-app-rows-three">
        {columns.map((column, columnIndex) => (
          <div className="dp-app-rows-three-column" key={`column-${columnIndex}`}>
            {column.map((app, index) => (
              <ListItemAppSpecimen
                key={app.id + "-" + index}
                app={appToRecord(app)}
                mode="page"
                type={band.appType}
                interactiveInstall
                tags={app.tags}
                onInspect={() => onOpen?.(app, band.apps?.pool || "app")}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function MineShelfFailure({ onRetry }) {
  return (
    <div className="dp-mine-shelf-failure">
      <span role="status">数据加载出了点小状况</span>
      <ButtonSpecimen appearance="black" size="m" label="重试" onInspect={(event) => {
        event.stopPropagation();
        onRetry();
      }} />
    </div>
  );
}

/* 图标架：站点 AccessoryImage 一行，配一行小字应用名（「我的小游戏」这类）。 */
function IconShelf({ band, apps, onShelfMore, onOpen, onSelectNav, mineBranch = 0, retryShelf }) {
  const items = pickApps(apps, band.apps);
  /* 小游戏 / 游戏池都走圆形 AccessoryImage；应用池保持圆角方图。 */
  const isGame = band.apps?.pool === "game" || band.apps?.pool === "minigame";
  const isMineGames = band.panel && band.apps?.pool === "minigame";
  return (
    <section className="dp-band" data-band="iconShelf">
      <div className={band.panel ? "dp-mine-panel" : undefined} data-shelf-failed={Boolean(retryShelf) || undefined}
        role={isMineGames ? "button" : undefined}
        tabIndex={isMineGames ? 0 : undefined}
        aria-label={isMineGames ? "我的小游戏，前往秒玩频道" : undefined}
        onClick={isMineGames ? () => onSelectNav?.("play") : undefined}
        onKeyDown={isMineGames ? (event) => {
          if (event.target === event.currentTarget && ["Enter", " "].includes(event.key)) {
            event.preventDefault();
            onSelectNav?.("play");
          }
        } : undefined}>
        <BandTitle title={band.title} disclosure={band.disclosure} onMore={items.length && onShelfMore ? () => onShelfMore(band.title, items, band.apps?.pool) : undefined} />
        {retryShelf ? <MineShelfFailure onRetry={retryShelf} /> : <div className="dp-icon-shelf">
          {items.map((app, index) => (
            <button
              className="dp-icon-shelf-item"
              type="button"
              key={(app.id || app.name || "app") + "-" + index}
              onClick={(event) => {
                if (isMineGames) event.stopPropagation();
                else onOpen?.(app, band.apps?.pool || "app");
              }}
            >
              <span className="dp-shelf-media">
                <AccessoryImage
                  src={app.iconUrl}
                  alt={app.name}
                  size={band.panel ? 40 : 50}
                  game={isGame}
                  loading="lazy"
                />
                {isMineGames && mineBranch === 0 && index >= items.length - 2 && <TagRecommend />}
              </span>
              <small>{app.name}</small>
            </button>
          ))}
        </div>}
      </div>
    </section>
  );
}

function DesktopWidgets({ band, kind }) {
  const assets = kind === "pad"
    ? desktopWidgetAssets.padAssets.filter((asset) => (asset.id === "4x2") === Boolean(band.preview4x2))
    : desktopWidgetAssets.assets;
  return (
    <section className="dp-band dp-desktop-widgets" data-band="desktopWidgets">
      <div className="dp-update-notice">
        <div className="dp-update-notice-content">
          <p>{band.copy}</p>
          <span className="dp-widget-notice-spacer" aria-hidden="true" />
        </div>
      </div>
      <div className="dp-widget-gallery">
        {assets.map((asset) => {
          const type = asset.id;
          return (
            <section className="dp-widget-option" data-widget={type} aria-label={asset.title} key={type}>
              <div className="dp-widget-stage" style={kind === "pad" ? { width: asset.width } : undefined}>
                <img className="dp-widget-artwork" src={assetUrl("/device-preview/widgets/" + asset.file)} alt={asset.title + "预览"} width={asset.width * desktopWidgetAssets.scale} height={asset.height * desktopWidgetAssets.scale} />
              </div>
              <ButtonSpecimen label="增加至桌面" appearance="default" size="M" />
            </section>
          );
        })}
      </div>
    </section>
  );
}

function ListText({ band, onOpenScreen }) {
  const settings = band.mode === "settings";
  const storageKey = "lenovo-preview-settings:" + (band.title || "account");
  const [preferences, setPreferences] = useState(() => {
    if (!settings || typeof window === "undefined") return {};
    try { return JSON.parse(window.localStorage.getItem(storageKey) || "{}") || {}; }
    catch { return {}; }
  });
  const [cacheCleared, setCacheCleared] = useState(false);
  const changePreference = (title, value) => {
    const next = { ...preferences, [title]: value };
    setPreferences(next);
    try { window.localStorage.setItem(storageKey, JSON.stringify(next)); }
    catch { /* 存储不可用时仍可在当前页面切换。 */ }
  };
  if (band.mode === "about-header") return (
    <header className="dp-about-header">
      <AccessoryImage src={assetUrl("/device-preview/about/store-icon.svg")} alt="应用商店" size={50} className="dp-about-logo" />
      <div className="dp-about-header-copy">
        <h2>{band.title}</h2>
        <p>{band.copy}</p>
      </div>
    </header>
  );
  if (band.mode === "about-footer") return (
    <footer className="dp-about-footer">
      {band.entries.map((text) => <p key={text}>{text}</p>)}
    </footer>
  );
  if (settings) return (
    <section className="dp-band dp-settings-group" data-band="listText" data-untitled={!band.title || undefined}>
      <BandTitle title={band.title} size="small" disclosure="none" />
      <div className="dp-list-text dp-settings-list">
        {band.entries.map((entry) => (
          <ListIteText
            key={entry.title}
            size="M"
            withIcon={false}
            dualText={Boolean(entry.description)}
            title={entry.title}
            description={entry.description}
            trailing={entry.toggle ? "switch" : entry.copy || entry.buttonLabel || entry.action === "clear-cache" && cacheCleared ? "text" : null}
            trailingLabel={entry.buttonLabel ? <ButtonSpecimen label={entry.buttonLabel} appearance="default" size="S" /> : entry.href ? <a href={entry.href} target="_blank" rel="noreferrer" onClick={(event) => event.stopPropagation()}>{entry.copy}</a> : entry.action === "clear-cache" ? cacheCleared ? <span role="status">已清除</span> : "" : entry.copy}
            trailingIcon={entry.trailing ? assetUrl("/icons/figma/ic_chevron-right_outline.svg") : null}
            switchValue={preferences[entry.title] !== false}
            onSwitchChange={entry.toggle ? (value) => changePreference(entry.title, value) : undefined}
            onInspect={entry.toggle
              ? () => changePreference(entry.title, preferences[entry.title] === false)
              : entry.target ? () => onOpenScreen?.(entry.target)
              : entry.action === "clear-cache" ? () => setCacheCleared(true) : undefined}
          />
        ))}
      </div>
    </section>
  );
  /* 行文案由屏数据给（站点数据源没有「开关 / 缓存」这类字段，值写在 bands.js 里）。 */
  const rows = (band.entries || []).map((entry) =>
    typeof entry === "string" ? [entry, ""] : [entry.title, entry.copy || ""],
  );
  if (rows.length === 0) return null;
  return (
    <section className="dp-band" data-band="listText">
      <BandTitle title={band.title} disclosure="none" />
      <div className="dp-list-text">
        {rows.map(([label, value]) => (
          <ListIteText
            key={label}
            size="M"
            withIcon={false}
            dualText={false}
            title={label}
            trailing="text"
            trailingLabel={value}
          />
        ))}
      </div>
    </section>
  );
}

/* 搜索输入态：应用行（Page V05 的紧凑图标 + 辅助信息）+ 6 条联想词。
   应用与联想词都取自现有应用池，输入词只改变排序（命中名称 / 简介 / 分类的排在前面），
   不虚构候选内容；命中字符用绿 6 着色。 */
const SEARCH_TERM_COUNT = 6;

const SEARCH_ICON = "/icons/figma/ic_search_outline.svg";

const escapeRegExp = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/* 把命中词包成 <mark>：只着色，不改变字号 / 字重；没有命中时原样返回字符串。 */
const highlightMatch = (value, query) => {
  const text = String(value || "");
  const term = String(query || "").trim();
  if (!term) return text;
  const parts = text.split(new RegExp(`(${escapeRegExp(term)})`, "gi"));
  if (parts.length === 1) return text;
  return parts.map((part, index) => (
    part.toLowerCase() === term.toLowerCase()
      ? <mark className="dp-search-hit" key={"hit-" + index}>{part}</mark>
      : part
  ));
};

/* 搜索行辅助信息（V03 / V05 的 secondaryText）：安装次数 · 包大小。 */
const searchSecondaryText = (app) => {
  const installs = formatInstallCount(app?.installCount);
  const packageSize = formatPackageSize(app?.sizeBytes);
  const installText = installs.value === "—" ? "" : installs.value + installs.unit + "次安装";
  const sizeText = packageSize.value === "—" ? "" : packageSize.value + packageSize.unit;
  return [installText, sizeText].filter(Boolean).join(" · ");
};

/* 搜索结果第一项的特殊推广卡：左侧随机取 functional-2，右侧固定 graphite-1。
   颜色按应用 id / 名称散列，同一应用不会每次重绘换色。
   白名单只有 5 个色相：严禁使用 red / yellow / vividred（三者与推广卡语义冲突），
   也排除 graphite（与右侧固定色同色会让渐变失效）。 */
const PROMO_LEFT_COLORS = [
  "--color-functional-orange-2",
  "--color-functional-green-2",
  "--color-functional-blue-2",
  "--color-functional-teal-2",
  "--color-functional-purple-2",
];

const promoLeftColor = (app) => {
  const text = String(app?.id || app?.name || "");
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `var(${PROMO_LEFT_COLORS[Math.abs(hash) % PROMO_LEFT_COLORS.length]})`;
};

/* 推广卡的第二行比普通结果更长，用紧凑格式保证「推广｜安装次数 · 大小」完整可见：
   万级取整、MB 取整；亿级与 GB 仍保留设计稿的小数。 */
const promotedSecondaryText = (app) => {
  const installs = formatInstallCount(app?.installCount);
  const packageSize = formatPackageSize(app?.sizeBytes);
  const installText = installs.value === "—"
    ? ""
    : (installs.unit === "万"
      ? String(Math.round(Number(installs.value))) + "万"
      : installs.value + installs.unit) + "次安装";
  const sizeText = packageSize.value === "—"
    ? ""
    : packageSize.unit === "MB"
      ? String(Math.round(Number(packageSize.value))) + "MB"
      : packageSize.value + packageSize.unit;
  return [installText, sizeText].filter(Boolean).join(" · ");
};

const searchPoolList = (pool) => {
  const seen = new Set();
  return [...(pool?.app || []), ...(pool?.game || [])].filter((app) => {
    if (!app || seen.has(app.id)) return false;
    seen.add(app.id);
    return true;
  });
};

const searchOrderedApps = (pool, query) => {
  const list = searchPoolList(pool);
  const term = String(query || "").trim().toLowerCase();
  if (!term) return list;
  /* 命中优先级：名称 > 一句话描述 > 分类 > 详细介绍 > 未命中。
     只在同一优先级内保持池子原顺序，避免「微信」的候选先被简介里提到微信的应用占满。 */
  const score = (app) => {
    const name = String(app?.name || "").toLowerCase();
    const tagline = String(app?.tagline || "").toLowerCase();
    const category = String(app?.category || "").toLowerCase();
    const description = String(app?.description || "").toLowerCase();
    if (name.includes(term)) return 0;
    if (tagline.includes(term)) return 1;
    if (category.includes(term)) return 2;
    if (description.includes(term)) return 3;
    return 4;
  };
  return list
    .map((app, index) => ({ app, index, rank: score(app) }))
    .sort((left, right) => left.rank - right.rank || left.index - right.index)
    .map((item) => item.app);
};

function SearchSuggest({ apps, query, frameId, onSubmit, onOpen }) {
  const cardCount = SEARCH_SUGGEST_COUNTS[frameId] || SEARCH_SUGGEST_COUNTS.phone;
  const columns = SEARCH_SUGGEST_COLUMNS[frameId] || 1;
  const ordered = searchOrderedApps(apps, query);
  const cards = ordered.slice(0, cardCount);
  const terms = [];
  for (const app of ordered) {
    const name = String(app.name || "").trim();
    if (name && !terms.includes(name)) terms.push(name);
    if (terms.length >= SEARCH_TERM_COUNT) break;
  }
  return (
    <section
      className="dp-band dp-search-suggest"
      data-band="searchSuggest"
      data-search-state="input"
      data-cols={columns}
    >
      <div className="dp-search-suggest-cards">
        {cards.map((app, index) => {
          const record = appToRecord(app);
          return (
            <ListItemAppSpecimen
              key={app.id + "-" + index}
              app={{
                ...record,
                appName: highlightMatch(record.appName, query),
                /* V05 只有两个字段：应用名称 + 安装次数 / 大小。
                   安装信息放在 description 槽位，不再额外传 secondaryText。 */
                description: searchSecondaryText(app),
              }}
              mode="page"
              compactIcon
              hideDivider
              interactiveInstall
              onInspect={() => onOpen?.(app, "app")}
            />
          );
        })}
      </div>
      <div className="dp-search-suggest-terms" data-mode="page" data-count={terms.length}>
        {terms.map((term) => (
          <ListIteText
            key={term}
            className="dp-search-suggest-item"
            size="S"
            withIcon={false}
            icon={assetUrl(SEARCH_ICON)}
            dualText={false}
            title={highlightMatch(term, query)}
            onInspect={() => onSubmit?.(term)}
          />
        ))}
      </div>
    </section>
  );
}

/* 详情页的「应用详情」正文：默认单行，展开后按末行余量摆放收起按钮。
   元信息按稿分三行：更新时间 / 版本 / 权限 / 隐私 / 审核，开发者，备案号。
   数据池只有开发者，其余字段没有对应数据，统一落空值并在交付说明里列出，
   不把类别或价格挪到这些语义位置。 */
function AppInfoText({ band, apps, appInfoExpanded = false, appInfoPreview, onExpandAppInfo, onToggleAppInfo }) {
  const [app] = pickApps(apps, band.apps || { pool: "app", from: 0, count: 1 });
  const description = String(app?.description || app?.tagline || "");
  const copyRef = useRef(null);
  const textRef = useRef(null);
  const buttonRef = useRef(null);
  const textId = useId();
  const [placement, setPlacement] = useState("hidden");
  const [previewTail, setPreviewTail] = useState("");
  const adaptive = Boolean(onToggleAppInfo);
  useSafeLayoutEffect(() => {
    if (!adaptive) return undefined;
    const copy = copyRef.current;
    const text = textRef.current;
    const button = buttonRef.current;
    if (!copy || !text || !button) return undefined;
    const context = appInfoPreview === "below" ? document.createElement("canvas").getContext("2d") : null;
    const measure = () => {
      if (!copy.clientWidth) return;
      const gap = parseFloat(getComputedStyle(copy).columnGap);
      if (context) {
        // 让样例末行接近排满，再走和真实正文相同的箭头定位逻辑。
        const { fontWeight, fontSize, fontFamily } = getComputedStyle(text);
        context.font = `${fontWeight} ${fontSize} ${fontFamily}`;
        const limit = copy.clientWidth - gap;
        let tail = "";
        for (const char of "支持智能修图和色彩调整让日常照片更清晰自然".repeat(Math.ceil(limit / parseFloat(fontSize)))) {
          if (context.measureText(tail + char).width > limit) break;
          tail += char;
        }
        if (tail !== previewTail) {
          setPreviewTail(tail);
          return;
        }
      }
      if (!appInfoExpanded) {
        // 用整行宽度判断是否需要箭头，避免按钮本身挤窄正文后影响判断。
        setPlacement(text.scrollWidth > copy.clientWidth ? "beside" : "hidden");
        return;
      }
      const bounds = copy.getBoundingClientRect();
      const scale = bounds.width / copy.clientWidth;
      if (!scale) return;
      const range = document.createRange();
      range.selectNodeContents(text);
      const lines = Array.from(range.getClientRects());
      const last = lines.at(-1);
      const lastRight = last && Math.max(...lines.filter((line) => line.bottom === last.bottom).map((line) => line.right));
      const needed = parseFloat(getComputedStyle(button).width) + gap;
      setPlacement(last && (bounds.right - lastRight) / scale >= needed ? "beside" : "below");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(copy);
    document.fonts?.addEventListener("loadingdone", measure);
    document.fonts?.addEventListener("loadingerror", measure);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
      document.fonts?.removeEventListener("loadingerror", measure);
    };
  }, [app, description, appInfoExpanded, adaptive, appInfoPreview, previewTail]);
  if (!app) return null;
  const links = ["权限", "隐私", "审核"];
  /* 更新时间 / 备案号没有数据源：按 appId 做稳定散列，生成每款应用固定的一组样件值。
     用随机值会在 SSR 与浏览器首帧之间跳变，因此这里只保证「看起来随机」、可复现。 */
  const seed = (() => {
    let hash = 2166136261;
    const text = String(app.appId || app.name || "");
    for (let i = 0; i < text.length; i += 1) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  })();
  const updateDate = (() => {
    const base = new Date(Date.UTC(2026, 9, 23));
    const daysAgo = seed % 540;
    const date = new Date(base.getTime() - daysAgo * 86400000);
    return [
      date.getUTCFullYear(),
      String(date.getUTCMonth() + 1).padStart(2, "0"),
      String(date.getUTCDate()).padStart(2, "0"),
    ].join("/");
  })();
  const recordNo = (() => {
    const provinces = ["京", "沪", "粤", "浙", "苏", "川", "鄂", "闽"];
    const province = provinces[seed % provinces.length];
    const year = 2019 + (seed % 8);
    const serial = String(100000 + (seed % 900000));
    const suffix = String(10 + ((seed >>> 8) % 90));
    return province + "ICP备" + year + serial + "号-" + suffix + "A";
  })();
  /* 版本号没有数据源：按 appId 稳定生成一个界面样件值（如 8.0.80）。 */
  const version = [
    8,
    seed % 10,
    String(10 + ((seed >>> 4) % 90)).padStart(2, "0"),
  ].join(".");
  return (
    <section className="dp-band" data-band="appInfoText">
      <div className="dp-app-info">
        <div ref={copyRef} className="dp-app-info-copy"
          data-expanded={adaptive ? appInfoExpanded : appInfoExpanded || undefined}
          data-placement={adaptive ? placement : undefined}>
          <p ref={textRef} id={adaptive ? textId : undefined}>
            {adaptive ? "应用详情：" : <strong>应用详情：</strong>}
            {appInfoPreview ? <>
              {"提供图像编辑工具，支持智能剪裁、画质增强和色彩调整，适合日常照片编辑。".repeat(3)}
              {appInfoExpanded && <br />}
              {appInfoPreview === "beside" ? "操作更轻松。" : previewTail}
            </> : description}
          </p>
          {(adaptive || !appInfoExpanded) && (
            <button
              ref={buttonRef}
              className="ds-button-specimen appearance-ghost-green size-s icon-only dp-app-info-expand"
              type="button"
              hidden={adaptive && !appInfoExpanded && placement === "hidden"}
              aria-label={appInfoExpanded ? "收起应用详情" : "展开应用详情"}
              aria-expanded={appInfoExpanded}
              aria-controls={adaptive ? textId : undefined}
              onClick={onToggleAppInfo || onExpandAppInfo}
            >
              <span
                className="ds-button-leading dp-app-info-expand-icon"
                style={{ "--icon-url": `url("${assetUrl("/icons/figma/ic_chevron-down_outline.svg")}")` }}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
        <div className="dp-app-info-meta">
          <div className="dp-app-info-line">
            <span>更新时间：{updateDate}</span>
            <span className="dp-app-info-separator" aria-hidden="true" />
            <span>版本：{version}</span>
            <span className="dp-app-info-links">
              {links.map((label, index) => (
                <React.Fragment key={label}>
                  {index > 0 && <span className="dp-app-info-separator" aria-hidden="true" />}
                  <span className="dp-app-info-link">{label}</span>
                </React.Fragment>
              ))}
            </span>
          </div>
          <span>开发者：{app.developer || "—"}</span>
          <span>备案号：{recordNo}</span>
        </div>
      </div>
    </section>
  );
}

/* 「我的」页头部：站点 AccessoryImage 承担头像位（无图时退回首字），文案走站点排版。 */
function ProfileHeader({ mineBranch = 0 }) {
  const loggedOut = mineBranch === 3;
  const requestLogin = (event) => event.currentTarget.dispatchEvent(new CustomEvent("login-requested", { bubbles: true }));
  return (
    <section className="dp-band" data-band="profileHeader">
      <div className={`dp-profile${loggedOut ? " is-logged-out" : ""}`}
        role={loggedOut ? "button" : undefined}
        tabIndex={loggedOut ? 0 : undefined}
        aria-label={loggedOut ? "点击登录" : undefined}
        onClick={loggedOut ? requestLogin : undefined}
        onKeyDown={loggedOut ? (event) => {
          if (["Enter", " "].includes(event.key)) {
            event.preventDefault();
            requestLogin(event);
          }
        } : undefined}>
        <AccessoryImage
          src={assetUrl(`/device-preview/mine/profile/${loggedOut ? "ic_user_outline.svg" : "avatar.png"}`)}
          alt={loggedOut ? "未登录用户" : "本地用户"}
          size={56}
        />
        <div className="dp-profile-copy">
          <strong>{loggedOut ? "点击登录" : "Hangy"}</strong>
          <small>{loggedOut ? "登录账号尊享更多优质服务" : maskAccount(profileAccount)}</small>
        </div>
      </div>
    </section>
  );
}

// 按应用标识忽略，不使用版本号或列表位置；后续版本沿用同一偏好。
const updateAppKey = updateIdentity;
const IGNORED_UPDATES_STORAGE = "lenovo-preview.ignored-updates.v1";
const UPDATE_NOTICE_STORAGE = "lenovo-preview.update-notice-dismissed.v1";

function DownloadEmptyState({ title, onFindMore, children }) {
  return (
    <div className="dp-download-empty-state">
      <img src={assetUrl("/device-preview/downloads/empty-files.svg")} alt="" className="dp-download-empty-art" />
      <h4 className="dp-download-empty-title">{title}</h4>
      {children ?? (onFindMore && <button type="button" className="dp-download-empty-btn" onClick={onFindMore}>更多应用</button>)}
    </div>
  );
}

function DownloadList({ band, apps, downloadError = false, onOpen, onShowDeleteModal, hasTask = true, onFindMore, paused = false, tasks, kind, pausedTasks, onToggleTask, mineBranch = 0, ignoredUpdates = [], onIgnoreUpdate, onRestoreUpdate, onOpenScreen, onUpdateDetails, updateStartSignal = 0, updateSession, active }) {
  const [retriedDownload, setRetriedDownload] = useState(false);
  useEffect(() => { setRetriedDownload(false); }, [downloadError]);
  const showDownloadError = downloadError && !retriedDownload;
  const downloadErrorCopy = "一二三四五六七八九十一";
  const isPad = kind === "pad" && band.apps?.pool === "downloadTasks";
  const [showAllUpdates, setShowAllUpdates] = useState({});
  const [expandedUpdates, setExpandedUpdates] = useState({});
  const [updateNoticeDismissed, setUpdateNoticeDismissed] = useState(() => {
    try { return window.localStorage.getItem(UPDATE_NOTICE_STORAGE) === "true"; }
    catch { return false; }
  });
  const isIgnored = band.mode === "ignored-updates";
  const isUpdates = band.mode === "updates" || isIgnored;
  useEffect(() => {
    setExpandedUpdates({});
    setShowAllUpdates({});
  }, [kind, apps.updateColumns, band.mode, mineBranch, active]);
  useEffect(() => {
    if (mineBranch === 2) setUpdateNoticeDismissed(false);
  }, [mineBranch]);
  const items = tasks || (isUpdates ? apps.updateApps || [] : pickApps(apps, band.apps));
  const available = isIgnored ? ignoredUpdates.map((app, index) => ({ app, index }))
    : isUpdates ? items.map((app, index) => ({ app, index })).filter(({ app }) => !ignoredUpdates.some((ignored) => sameUpdateVersion(ignored, app))) : [];
  const empty = !hasTask || (isUpdates && ((!isIgnored && mineBranch === 1) || available.length === 0));
  const updateNotice = band.mode === "updates" && mineBranch === 2 && !updateNoticeDismissed && (
    <div className="dp-update-notice">
      <div className="dp-update-notice-content">
        <p>点击“更新”会下载并安装最新版本，在下载任务中可暂停或删除下载</p>
        <ButtonSpecimen appearance="ghost-green" size="M"
          label={<span className="dp-update-notice-close" aria-label="关闭更新提示" />}
          onInspect={() => {
            setUpdateNoticeDismissed(true);
            try { window.localStorage.setItem(UPDATE_NOTICE_STORAGE, "true"); }
            catch { /* 存储不可用时，本次页面仍可关闭提示。 */ }
          }} />
      </div>
    </div>
  );


  if (empty) {
    return (
      <section className="dp-band" data-band="downloadList">
        {updateNotice}
        <DownloadEmptyState
          title={isIgnored ? "暂无已忽略的更新" : isUpdates ? "暂无待更新应用" : "当前没有下载任务"}
          onFindMore={!isIgnored ? onFindMore : undefined}
        >
          {isUpdates && !isIgnored && ignoredUpdates.length > 0 ? (
            <ButtonSpecimen appearance="ghost-green" size="M" label={`已忽略（${ignoredUpdates.length}）`} onInspect={() => onOpenScreen?.("ignored-updates")} />
          ) : null}
        </DownloadEmptyState>
      </section>
    );
  }

  if (isUpdates) {
    const columns = kind === "pad" ? (apps.updateColumns || 2) : 1;
    const groups = isIgnored ? [{ key: "ignored", items: available }] : [
      { key: "system", title: "系统应用更新", items: available.filter(({ app }) => app.updateGroup === "system") },
      { key: "recommended", title: "推荐更新", items: available.filter(({ app }) => app.updateGroup !== "system") },
    ].filter((group) => group.items.length > 0);
    const previewCount = updatePreviewLimit(columns, groups.length);
    return <section className="dp-band dp-updates-section" data-band="downloadList">
      {updateNotice}
      {groups.map((group, groupIndex) => {
        const expandedGroup = showAllUpdates[group.key] || false;
        const shown = isIgnored || expandedGroup ? group.items : group.items.slice(0, previewCount);
        return <React.Fragment key={group.key}>
      {!isIgnored && <SectionTitleBar title={`${group.title}（${group.items.length}）`} size="large" disclosure="none"
        action={groupIndex === 0 && ignoredUpdates.length ? <ButtonSpecimen appearance="ghost-green" size="M" label={`已忽略（${ignoredUpdates.length}）`} onInspect={() => onOpenScreen?.("ignored-updates")} /> : null} />}
      <div className={"dp-updates-card" + (isIgnored ? " dp-ignored-updates-card" : "")} style={isIgnored ? { "--dp-ignored-used": Math.min(available.length, columns), "--dp-ignored-columns": columns } : undefined}>
        <div className="dp-updates-grid" style={{ "--dp-update-columns": isIgnored ? Math.min(available.length, columns) : columns }}>
          {shown.map(({ app, index }, position) => {
            const key = updateAppKey(app);
            const flow = updateSession?.flowFor(app);
            const failed = !isIgnored && groupIndex === 0 && position === 0 && showDownloadError && (!flow || flow.state === "default");
            const expanded = expandedUpdates[key] ?? false;
            const expandUpdate = () => kind === "pad" ? onUpdateDetails?.({ app, index }) : setExpandedUpdates((prev) => ({ ...prev, [key]: true }));
            return <div className="dp-update-item" key={key} data-divider={position + columns < shown.length}>
              <div className="dp-update-row"><ListItemAppSpecimen
                app={{ ...appToRecord(app), description: `新版本${app.updateVersion || "7.8.47"}` }}
                secondaryText={failed ? downloadErrorCopy : "119M"}
                className={failed ? "dp-download-error-row" : ""}
                hideDescription={failed}
                compactIcon hideDivider
                action={isIgnored ? <ButtonSpecimen appearance="default" label="取消忽略" onInspect={(event) => { event.stopPropagation(); onRestoreUpdate?.(app); }} /> : failed ? <ButtonSpecimen appearance="default" size="M" label="重试" onInspect={(event) => {
                  event.stopPropagation();
                  setRetriedDownload(true);
                  flow?.onAction?.();
                }} /> : <InstallActionButton initialLabel="更新" startSignal={updateStartSignal} flow={flow} />}
                onInspect={() => onOpen?.(app, "app")} /></div>
              <div className="dp-update-copy">
                <div className={"dp-update-description" + (expanded ? " is-expanded" : "")}
                  role={expanded ? undefined : "button"}
                  tabIndex={expanded ? undefined : 0}
                  aria-label={expanded ? undefined : `展开${app.name}更新说明`}
                  onClick={expanded ? undefined : expandUpdate}
                  onKeyDown={expanded ? undefined : (event) => {
                    if (event.target === event.currentTarget && ["Enter", " "].includes(event.key)) {
                      event.preventDefault();
                      expandUpdate();
                    }
                  }}>
                  <span>{app.updateSummary || shortLine(app)}</span>
                  {!expanded && <ButtonSpecimen appearance="ghost-green" size="S" label={<span className="dp-update-chevron" aria-label={`查看${app.name}更新详情`} />} />}
                </div>
                {expanded && <div className="dp-update-expanded-actions">
                  {!isIgnored && <ButtonSpecimen appearance="ghost-green" label="忽略更新" onInspect={() => onIgnoreUpdate?.(app)} />}
                  <ButtonSpecimen appearance="ghost-green" size="S" label={<span className="dp-update-chevron is-up" aria-label="收起更新详情" />} onInspect={() => setExpandedUpdates((prev) => ({ ...prev, [key]: false }))} />
                </div>}
              </div>
            </div>;
          })}
        </div>
        {!isIgnored && group.items.length > previewCount && <div className="dp-updates-expand"><ButtonSpecimen appearance="ghost-green" label={expandedGroup ? "收起全部" : "展开全部"} onInspect={() => setShowAllUpdates((value) => ({ ...value, [group.key]: !value[group.key] }))} /></div>}
      </div>
      </React.Fragment>;
      })}
    </section>;
  }

  return (
    <section className="dp-band" data-band="downloadList">
      <BandTitle title={tasks ? `下载任务（${items.length}）` : band.title || "下载任务（1）"} disclosure={band.disclosure || "none"} />
      <div className="dp-download-list">
        <div className="dp-download-card">
          {(tasks || isPad ? items : items.slice(0, 1)).map((app, index) => {
            // 任务行复用 ListItemApp；Pad 各任务状态来自设计数据。
            const taskApp = {
              appName: app.name || "小红书",
              iconUrl: app.iconUrl,
              description: "", // Figma 原型中无第三行描述
            };
            const failed = index === 0 && showDownloadError;
            const taskPaused = pausedTasks?.[index] ?? (app.downloadPaused || paused);
            return (
              <ListItemAppSpecimen
                key={app.id + "-" + index}
                app={taskApp}
                mode="page"
                compactIcon
                className={failed ? "dp-download-error-row" : ""}
                hideDescription={failed}
                secondaryText={failed ? downloadErrorCopy : taskPaused && app.downloadState !== "complete" ? "暂停中" : app.downloadCopy || "1.3M/85.0M"}
                action={
                  <div className="dp-download-action-group">
                    <button
                      type="button"
                      className="dp-download-close-btn"
                      aria-label="取消下载"
                      disabled={isPad && !onShowDeleteModal}
                      onClick={(e) => {
                        e.stopPropagation();
                        onShowDeleteModal?.(app, index);
                      }}
                    >
                      <i className="dp-download-close-icon" aria-hidden="true" />
                    </button>
                    {failed ? (
                      <ButtonSpecimen appearance="default" size="M" label="重试" onInspect={(event) => {
                        event.stopPropagation();
                        setRetriedDownload(true);
                        onToggleTask?.(index, false);
                      }} />
                    ) : app.downloadState === "installing" ? (
                      <ButtonSpecimen appearance="default" size="M" label="安装中" />
                    ) : (
                      <ProgressButtonSpecimen
                        progress={app.progress ?? (app.downloadState === "complete" ? 100 : 50)}
                        label={taskPaused && app.downloadState !== "complete" ? "继续" : `${app.progress ?? (app.downloadState === "complete" ? 100 : 50)}%`}
                        paused={taskPaused && app.downloadState !== "complete"}
                        onClick={isPad && app.downloadState === "complete" ? undefined : (event) => {
                          event.stopPropagation();
                          onToggleTask?.(index, !taskPaused);
                        }}
                      />
                    )}
                  </div>
                }
                onInspect={() => onOpen?.(app, band.apps?.pool || "app")}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}

// 保留原页签的内部序号，避免改变已有深链、滚动记忆和内容取数。
const DETAIL_GIFT_TAB = 3;
const DETAIL_TAB_ORDER_WITH_GIFTS = [0, DETAIL_GIFT_TAB, 1, 2];
const DETAIL_GIFTS = [
  { id: "celebration", title: "金秋庆典礼包", remaining: 99, content: "通灵符×5、灵玉×888", code: "LNV3-GIFT-0949", expires: "2026/11/01–2027/01/31" },
  { id: "selection", title: "畅玩臻选礼包", remaining: 912, content: "灵玉×888、通宝×16888", code: "LNV3-GIFT-0912", expires: "2026/11/01–2027/03/31" },
];

function DetailGiftRow({ gift, state, immersive = false, onToggle, onClaim, onFeedback }) {
  const { expanded, claimed } = state || {};
  const detailId = useId();
  const lastFieldRef = useRef(null);
  const toggleRef = useRef(null);
  const [toggleBeside, setToggleBeside] = useState(false);
  useSafeLayoutEffect(() => {
    if (!expanded || claimed) return undefined;
    const field = lastFieldRef.current;
    const button = toggleRef.current;
    const measure = () => {
      if (!field.clientWidth) return;
      const bounds = field.getBoundingClientRect();
      const buttonWidth = button.getBoundingClientRect().width;
      const gap = parseFloat(getComputedStyle(button.parentElement).columnGap);
      const range = document.createRange();
      range.selectNodeContents(field);
      const line = Array.from(range.getClientRects()).at(-1);
      setToggleBeside(Boolean(line && bounds.right - line.right >= buttonWidth + gap * bounds.width / field.clientWidth));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(field);
    document.fonts?.addEventListener("loadingdone", measure);
    return () => {
      observer.disconnect();
      document.fonts?.removeEventListener("loadingdone", measure);
    };
  }, [expanded, claimed, gift.expires]);
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(gift.code);
      onFeedback("已成功复制到粘贴板中", true);
    } catch {
      onFeedback("复制失败，请手动复制兑换码");
    }
  };
  return (
    <div className="dp-update-item" data-divider={gift !== DETAIL_GIFTS.at(-1)}>
      <div className="dp-update-row">
        <ListItemAppSpecimen
          app={{ appName: gift.title, description: `剩余${gift.remaining}个` }}
          className="dp-gift-row" compactIcon hideDivider onInspect={onToggle}
          action={<ButtonSpecimen appearance={immersive ? "white" : "default"} size="M" label={claimed ? "已领取" : "领取"}
            state={claimed ? "disabled" : undefined}
            onInspect={(event) => {
              event.stopPropagation();
              onClaim(event.currentTarget);
            }} />}
        />
      </div>
      <div className="dp-update-copy" data-gift-toggle={expanded && !claimed ? toggleBeside ? "beside" : "below" : undefined}>
        <div className="dp-update-description is-expanded dp-gift-details" id={detailId} hidden={!claimed && !expanded}>
          {claimed && <span className="dp-gift-code">兑换码：{gift.code}</span>}
          {expanded && <>
            <span>礼包内容：{gift.content}</span>
            <span>兑换方式：进入游戏，在「福利 → 兑换码」中输入兑换码</span>
            <span ref={lastFieldRef}>有效时间：{gift.expires}</span>
          </>}
        </div>
        <div className={claimed || expanded ? "dp-update-expanded-actions" : "dp-update-description"}>
          {claimed && <ButtonSpecimen key="copy" appearance="ghost-green" size="M" label="复制兑换码" onInspect={copyCode} />}
          {!claimed && !expanded && <span key="summary">礼包内容：{gift.content}</span>}
          <ButtonSpecimen key="toggle" ref={toggleRef} appearance="ghost-green" size="S" iconOnly
            aria-label={`${expanded ? "收起" : "展开"}${gift.title}`} aria-expanded={Boolean(expanded)}
            aria-controls={detailId} onInspect={onToggle}
            label={<span className={`dp-update-chevron${expanded ? " is-up" : ""}`} aria-hidden="true" />} />
        </div>
      </div>
    </div>
  );
}

/* 详情页素材组合：0/1 有 16:9 视频，2/3 纯图片；偶数 9:16，奇数 16:9。
   按 appId 做稳定散列，保证 SSR 与浏览器选到同一种组合，不同应用看起来是随机的。 */
const detailMediaMode = (app) => {
  let hash = 2166136261;
  const text = String(app?.appId || app?.name || "");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const mode = (hash >>> 0) % 4;
  return {
    video: mode < 2,
    orientation: mode % 2 === 0 ? "portrait" : "landscape",
  };
};

function ScreenshotCarousel({ band, apps, kind, onOpen, app: explicitApp, unlisted = false, adxMedia, previewMedia }) {
  const [picked] = pickApps(apps, band?.apps || { pool: "app", from: 0, count: 1 });
  const app = explicitApp || picked;
  /* 截图在数据里是部署根绝对路径（/generated/...），直接放进 src 会绕开子目录部署的
     应用根（妙搭 /app/<id>/），线上就落成域名根的 404。图标在 normalizePool 里已走
     assetUrl，截图同样在这里解析一次。 */
  const adxAsset = (name) => assetUrl("/device-preview/search-adx/" + name);
  const sampleMedia = adxMedia || previewMedia;
  const phoneShots = sampleMedia
    ? [adxAsset(sampleMedia.orientation + ".png")]
    : (app?.screenshots?.phone || []).map(assetUrl);
  const padShots = (sampleMedia ? [] : app?.screenshots?.pad || []).map(assetUrl);
  if (!app || (phoneShots.length === 0 && padShots.length === 0)) return null;
  const { video, orientation } = sampleMedia || detailMediaMode(app);
  const ratioOf = (src) => {
    const stem = String(src).split("/").pop().replace(/\.[^.]+$/, "");
    return app.shotRatios?.[stem];
  };
  /* 有视频时首条是 16:9 视频封面，后面固定 5 张图片；纯图片时固定 5 张。
     素材不足 5 张的应用循环复用已有图片，保证组合完整。 */
  const allShots = [...new Set([...phoneShots, ...padShots])];
  const oriented = allShots.filter((src) => ratioOf(src) === orientation);
  const imageSource = oriented.length
    ? oriented
    : (orientation === "landscape"
      ? (padShots.length ? padShots : phoneShots)
      : (phoneShots.length ? phoneShots : padShots));
  const poster = (sampleMedia && adxAsset("video.png"))
    || allShots.find((src) => ratioOf(src) === "landscape")
    || padShots[0]
    || phoneShots[0]
    || imageSource[0];
  let imagePool = imageSource;
  if (video) imagePool = imagePool.filter((src) => src !== poster);
  const pool = imagePool.length ? imagePool : imageSource;
  const five = Array.from({ length: 5 }, (_, index) => pool[index % pool.length]);
  /* 不在架详情的商店素材只保留一条推广视频：取与视频比例一致的那张截图当封面，
     16:9 / 9:16 各按自己的比例进同一个 16:9 容器。其余组合（视频 + 多图、纯多图）
     仍走原来的多卡横滑 + 露边。 */
  const singleVideo = Boolean(unlisted && video);
  const videoSrc = allShots.find((src) => ratioOf(src) === orientation) || poster;
  const media = singleVideo
    ? [{ src: videoSrc, video: true }]
    : video
      ? [{ src: poster, video: true }, ...five.map((src) => ({ src, video: false }))]
      : five.map((src) => ({ src, video: false }));
  return (
    <section className="dp-band" data-band="screenshotCarousel">
      <div
        className={singleVideo ? "dp-shots dp-shots-single" : "dp-shots"}
        data-kind={kind}
        data-ratio={orientation}
        data-video={video ? "true" : "false"}
        data-single={singleVideo ? "true" : undefined}
      >
        {media.map((item, index) => (
          <div className="dp-shot" data-index={index} key={item.src + "-" + index}>
            <img
              src={item.src}
              alt={(adxMedia ? "ADX 素材样例 " : previewMedia ? "应用截图样例 " : app.name + " 截图 ") + (index + 1)}
              loading={index === 0 ? "eager" : "lazy"}
              decoding="async"
              draggable="false"
            />
            {item.video && (
              <PlayerButton size="s" label="播放" iconSrc={adxMedia ? adxAsset("play.svg") : undefined} onInspect={() => onOpen?.(app, "app")} />
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

/* 星标用 CSS mask 取图标形状、用 currentColor 上色：直接嵌 <img> 时 SVG 内部的黑色填充
   无法被外部 color 覆盖，评分轨道的灰星和评论区的绿星都会落成黑星。
   filled 决定前几颗是实色，其余用 text_4 的浅灰；允许传小数，末颗按半颗呈现。 */
function Stars({ count = 5, filled = count, className = "" }) {
  const list = [];
  for (let i = 0; i < count; i += 1) list.push(i);
  /* 按 0.5 向下取整：4.8 分仍是「4 实 + 1 半」，不四舍五入成满星。 */
  const whole = Math.floor(filled);
  const hasHalf = filled < count && filled - whole >= 0.5;
  return (
    <span className={"dp-stars " + className} aria-hidden="true">
      {list.map((index) => {
        const half = hasHalf && index === whole;
        return (
          <i
            className="dp-star"
            data-empty={index < whole || half ? undefined : "true"}
            data-half={half ? "true" : undefined}
            key={index}
          />
        );
      })}
    </span>
  );
}

function RatingSummary({ band, apps, reviewFilter = 0, onReviewFilter, onWriteReview }) {
  const [app] = pickApps(apps, { pool: "app", from: 0, count: 1 });
  if (!app) return null;
  const score = Number(app.rating) || 0;
  /* 数据池没有逐档评分分布。页样件可以在 band.ratios 里显式给出设计稿的五档占比
     （0–1，按 5 星到 1 星排列），组件本身不按总分反推；没有给就保留整轨空态。 */
  const ratios = Array.isArray(band.ratios) ? band.ratios : null;
  return (
    <section className="dp-band" data-band="ratingSummary">
      <div className="dp-rating-title">
        <SectionTitleBar title={band.title || "综合评分"} size="large" disclosure="none" />
        <ButtonSpecimen
          appearance="ghost-green"
          size="M"
          icon
          label="写评论"
          onInspect={onWriteReview}
        />
      </div>
      <div className="dp-rating">
        <div className="dp-rating-main">
          <strong className="dp-rating-score">{score.toFixed(1)}</strong>
          <small className="dp-rating-count">
            {formatCount(app.ratingCount)} 人参与了评分
          </small>
        </div>
        <div className="dp-rating-bars" data-empty={ratios ? "false" : "true"}>
          {[5, 4, 3, 2, 1].map((star, index) => {
            const ratio = ratios ? Math.min(1, Math.max(0, Number(ratios[index]) || 0)) : 0;
            return (
              <div className="dp-rating-bar" key={star}>
                <Stars count={star} />
                <i style={{ "--dp-rating-ratio": ratio }} />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* 评论筛选 Chips：从评分组里拆成独立的吸顶行，
   才能在评论列表滚动时一直停在 Segmented Tab 下面。 */
function ReviewFilters({ band, reviewFilter = 0, onReviewFilter }) {
  return (
    <section className="dp-band dp-review-filters" data-band="reviewFilters">
      <div className="dp-rating-filters">
        <ShellChipsTabM
          items={band.filters || ["全部", "好评 2487", "差评 877"]}
          active={reviewFilter}
          onChange={onReviewFilter}
        />
      </div>
    </section>
  );
}

/* 评论头像素材：随机用户照片只用于界面样件，不绑定真实账号。 */
const REVIEW_AVATARS = [
  "/avatars/review-women-44.jpg",
  "/avatars/review-men-32.jpg",
  "/avatars/review-women-68.jpg",
  "/avatars/review-men-75.jpg",
  "/avatars/review-women-12.jpg",
  "/avatars/review-men-22.jpg",
  "/avatars/review-women-56.jpg",
  "/avatars/review-men-46.jpg",
];

/* 评论昵称样件：按「段落 + 评论内容 + 序号」稳定散列，刷新不跳变，
   同一屏内不依赖 data 里的固定作者名。 */
const REVIEW_NAMES = [
  "林小满", "海盐汽水", "山间来信", "云上散步", "猫咪不加班", "一颗青柠",
  "夜航星", "小满同学", "木木夕", "风停了", "柠檬不酸", "橘子海",
  "春日迟迟", "北岛来信", "南风知我", "拾光者", "星野", "阿柚",
  "七喜", "白桃乌龙", "鹿鸣", "小时光", "一只栗子", "苏打水",
  "晚风", "慢半拍", "清和", "桃桃", "微光", "南栀",
];

const reviewSeed = (value) => {
  let hash = 2166136261;
  const text = String(value || "");
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/* 评论行：站点没有评论组件，这里按设计稿还原结构（头像 40 / 昵称 / HOT 标签 /
   星级 / 三行正文 / 日期 · 脱敏用户名 / 点赞数）。数据源当前只有应用信息，
   没有用户评论字段，因此样件文案来自屏数据（band.entries），交付说明里标明
   这是界面样件而非真实接口数据；真实评论接入时只需替换 entries。 */
export function ReviewRow({
  entry,
  index,
  kind = "phone",
  expanded = false,
  isPopover = false,
  onToggle,
  onOpen,
  onClose,
}) {
  const interactive = !isPopover;
  const activate = () => {
    if (!interactive) return;
    if (kind === "pad") onOpen?.();
    else onToggle?.();
  };
  /* 点赞是评论行里的独立操作：点击不触发整行展开 / 浮层，图标由描边换实心，
     计数 +1；再点一次取消。动画只在点亮时播一次（缓慢放大抖动后快速回弹）。 */
  const [liked, setLiked] = useState(false);
  const likeCount = Math.max(0, Number(entry.likes) || 0) + (liked ? 1 : 0);
  const toggleLike = (event) => {
    event.stopPropagation();
    setLiked((current) => !current);
  };
  return (
    <article
      className={"dp-review-row" + (expanded ? " is-expanded" : "") + (isPopover ? " is-popover" : "")}
      data-order={index + 1}
      data-expanded={expanded ? "true" : undefined}
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      onClick={interactive ? activate : undefined}
      onKeyDown={interactive ? (event) => {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        activate();
      } : undefined}
    >
      <div className="dp-review-head">
        <AccessoryImage
          src={entry.avatar ? assetUrl(entry.avatar) : undefined}
          alt={entry.author || "用户"}
          size={40}
        />
        <div className="dp-review-meta">
          <div className="dp-review-title">
            <strong>{entry.author || "—"}</strong>
            {entry.hot && (
              <TagWithIcon tone="red" icon="/icons/figma/ic_fire_filled.svg" label="HOT" />
            )}
          </div>
          <div className="dp-review-rating">
            {/* 稿件星级按整数颗亮起：4.5 分显示 4 颗实心 + 1 颗空星。 */}
            <Stars filled={Math.max(0, Math.min(5, Math.floor(Number(entry.rating) || 0)))} />
          </div>
        </div>
      </div>
      <span className="dp-review-divider" aria-hidden="true" />
      <div className={"dp-review-text" + (isPopover ? " system-scrollbar" : "")}>
        <p>{entry.text || ""}</p>
      </div>
      <div className="dp-review-foot">
        <span>{entry.date || "—"} · {entry.user || "—"}</span>
        <button
          className={"dp-review-like" + (liked ? " is-liked" : "")}
          type="button"
          aria-pressed={liked}
          aria-label={liked ? "取消点赞" : "点赞"}
          onClick={toggleLike}
        >
          <span className="dp-review-like-action">
            <i
              className="dp-review-like-icon"
              style={{
                /* 两条路径都由 assetUrl 解析（支持子目录部署）；选中哪一条由
                   .is-liked 在 CSS 里决定，内联样式不直接写 --icon-url，
                   否则会盖掉点赞态的切换。 */
                "--icon-thumb-outline": `url("${assetUrl("/icons/figma/ic_thumb-up_outline.svg")}")`,
                "--icon-thumb-filled": `url("${assetUrl("/icons/figma/ic_thumb-up_filled.svg")}")`,
              }}
              aria-hidden="true"
            />
          </span>
          <span className="dp-review-like-count">{likeCount || "—"}</span>
        </button>
      </div>
    </article>
  );
}

function reviewDisplayEntry(entry, title) {
  const seed = reviewSeed(`${title || "评论"}|${entry.text || ""}`);
  return {
    ...entry,
    author: REVIEW_NAMES[seed % REVIEW_NAMES.length],
    avatar: REVIEW_AVATARS[(seed >>> 5) % REVIEW_AVATARS.length],
  };
}

function ReviewRows({ band, kind = "phone", frameId = "phone", reviewFilter = 0, onReviewOpen }) {
  const rows = Array.isArray(band.entries) ? band.entries : [];
  const [expandedIndex, setExpandedIndex] = useState(null);
  /* 筛选态只保留一个评论列表：默认「全部」才同时出现热门评论与最新评论，
     切换好评 / 差评后隐藏热门评论段，由最新评论段承接筛选结果。 */
  if (reviewFilter !== 0 && String(band.title || "").includes("热门")) return null;
  const filtered = rows.filter((entry) => {
    const rating = Number(entry.rating) || 0;
    if (reviewFilter === 1) return rating >= 4;
    if (reviewFilter === 2) return rating < 4;
    return true;
  });
  /* 热门评论按画板限制首屏条数：Phone / Pad 竖屏 2 条，Pad 横屏 3 条；
     最新评论不设上限，数据有多少展示多少。 */
  const limit = band.limit
    ? (band.limit[frameId] ?? band.limit.pad ?? band.limit.phone ?? filtered.length)
    : filtered.length;
  const visible = filtered.slice(0, limit).map((entry) => reviewDisplayEntry(entry, band.title));
  return (
    <section className="dp-band" data-band="reviewRows" data-count={rows.length}>
      {/* 默认「全部」才显示热门 / 最新两个分区标题；筛选态只保留评论卡片本身。 */}
      {reviewFilter === 0 && (
        <BandTitle title={band.title || "热门评论"} disclosure="none" />
      )}
      {visible.length === 0 ? (
        <div className="dp-review-empty">
          <span>{reviewFilter ? "暂无符合筛选的评论" : "暂无评论数据"}</span>
        </div>
      ) : (
        <div className="dp-review-list">
          {visible.map((entry, index) => (
            <ReviewRow
              entry={entry}
              index={index}
              kind={kind}
              expanded={kind !== "pad" && expandedIndex === index}
              onToggle={() => setExpandedIndex((current) => (current === index ? null : index))}
              onOpen={() => onReviewOpen?.(entry)}
              onClose={() => setExpandedIndex(null)}
              key={(entry.author || "review") + index}
            />
          ))}
        </div>
      )}
    </section>
  );
}

/* ---------- 站点暂缺的槽位 ----------
 * 骨架仍然由站点组件拼（ButtonSpecimen / AccessoryImage / ListIteText / CardGroupApplicationRow），
 * 只是缺少那一个「专用组件」，所以外面压一层 Tagged 显式标注「后续会补充」。
 */

/* 分类筛选条：站点 Tab 组件的 Chips Tab S Responsive 本体（ShellChipsTab，
   结构与类名与组件交付 Demo 逐条一致），条内项来自屏数据（分类名）。
   展开 / 收起与选中态就在这里切，属于组件自带交互，不再另画一版胶囊。 */
function ChipsTab({ band, filterIndex, onFilterChange }) {
  const items = (band.entries || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  const [localActive, setLocalActive] = useState(0);
  const active = filterIndex != null ? filterIndex : localActive;
  const trackRef = useRef(null);
  const handleSelect = (index) => {
    setLocalActive(index);
    onFilterChange?.(index);
  };

  /* 选中项变化时平滑滚动使当前 Chip 居中/完整可见 */
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const activeBtn = track.children[active];
    if (!activeBtn) return;
    /* 只滚动横滑轨道自身，绝不冒泡影响父级页面 */
    const targetLeft = activeBtn.offsetLeft - (track.clientWidth - activeBtn.offsetWidth) / 2;
    track.scrollTo({ left: Math.max(0, targetLeft), behavior: "smooth" });
  }, [active]);

  if (items.length === 0) return null;
  if (band.size === "M" || band.variant === "chips") {
    return (
      <section className="dp-band dp-chips-tab-m" data-band="chipsTab">
        <div className="dp-chips-m-track" role="tablist" aria-label="筛选" ref={trackRef}>
          {items.map((label, index) => (
            <button
              className={"dp-chip-m" + (index === active ? " is-active" : "")}
              key={label}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => handleSelect(index)}
            >
              {label}
            </button>
          ))}
        </div>
      </section>
    );
  }
  return (
    <section className="dp-band dp-chips-tab" data-band="chipsTab">
      <ShellChipsTab items={items} active={active} onChange={handleSelect} kind={band.kind} />
    </section>
  );
}

/* Grid Tab：站点 Tab 组件的 Grid 变体本体（ShellGridTab，与组件交付 Demo 同构）。
   条内项与图标由屏数据给，横排与选中态都是组件自带的。 */
function GridTab({ band, kind }) {
  const items = band.entries || [];
  const [active, setActive] = useState(0);
  if (items.length === 0) return null;
  return (
    <section className="dp-band dp-grid-tab" data-band="gridTab" data-module-group={band.moduleGroup || undefined}>
      <ShellGridTab kind={kind} items={items} active={active} onChange={setActive} />
    </section>
  );
}

/* 分类页 Sidebar 文案 → Apple 官方 genres。分类名是产品语言，genres 是商店分类，
   两者只做一层显式映射；没有映射的（游戏分类）直接按同名 genre 匹配。 */
const CATEGORY_GENRE_MAP = {
  视频播放: ["娱乐"],
  资讯阅读: ["新闻", "图书"],
  摄影美图: ["摄影与录像"],
  社交通讯: ["社交"],
  音乐电台: ["音乐"],
  教育学习: ["教育"],
  购物优惠: ["购物"],
  金融理财: ["财务"],
  实用工具: ["工具", "效率"],
  运动健康: ["健康健美", "体育"],
  教育培训: ["教育"],
};

/* Chips 的 AI 能力标签没有对应的商店分类，按文案关键词做相关性排序；
   命中不足时由同分类的其余应用补齐，切换 chip 仍会换一批数据。 */
const CATEGORY_CHIP_KEYWORDS = {
  智能对话: ["ai", "智能", "助手", "对话"],
  文生图: ["ai", "创作", "图片", "美图", "图像"],
  数字人: ["ai", "数字人", "直播", "虚拟"],
  文生视频: ["ai", "视频", "剪映", "创作"],
};

const CATEGORY_AI_KEYWORDS = ["ai", "智能", "生成", "创作"];

const appSearchText = (app) =>
  [app?.name, app?.tagline, app?.description, ...(app?.genres || [])]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

const matchesAny = (text, words) => words.some((word) => text.includes(word));

/* 分类页应用列表：Sidebar 决定品类，Chips 决定该品类内的相关性排序。
   同一条内容在两次点击之间顺序也会变化，避免出现「切换了但看起来没变」。 */
const categoryAppsFor = (pool, spec, sidebarLabel, chipLabel, sidebarIndex, chipIndex) => {
  if (!spec) return [];
  const key = spec.pool || "app";
  const poolList = pool?.[key] || [];
  if (poolList.length === 0) return [];
  const count = Math.ceil(spec.count || 1);
  const genreTerms = CATEGORY_GENRE_MAP[sidebarLabel] || [sidebarLabel];
  /* AI 能力标签走关键词；游戏分类的 chips 本身就是 Apple genre（模拟 / 休闲 / 动作…），
     直接按同名 genre 过滤，两类入口共用同一套排序。 */
  const chipTerms = CATEGORY_CHIP_KEYWORDS[chipLabel]
    || (chipLabel && chipLabel !== "全部" ? [chipLabel] : []);
  const isPrimary = sidebarIndex === 0;
  const scored = poolList.map((app, index) => {
    const text = appSearchText(app);
    const nameText = [app?.name, app?.tagline].filter(Boolean).join(" ").toLowerCase();
    const genres = app.genres || [];
    const categoryHit = !isPrimary && genreTerms.some((term) => genres.includes(term));
    const aiHit = isPrimary && matchesAny(text, CATEGORY_AI_KEYWORDS);
    const chipHit = chipTerms.length > 0 && matchesAny(text, chipTerms);
    /* 商店分类偶尔会把工具类应用归到「健康健美」这类条目下（如 WPS）。
       同分类命中时，名称本身带分类词的条目（Keep 的「运动」）排在前面。 */
    const nameHit = !isPrimary && nameText.includes(sidebarLabel.slice(0, 2));
    return {
      app,
      index,
      score: (categoryHit || aiHit ? 4 : 0) + (nameHit ? 1 : 0) + (chipHit ? 2 : 0),
    };
  });
  const ranked = scored
    .slice()
    .sort((left, right) => right.score - left.score || left.index - right.index);
  /* 按相关度分段，段内轮换：品类命中的结果永远排在只有 chip 命中的结果之前，
     轮换只改变同段顺序，不把无关应用提到分类前面。 */
  const rotate = (entries, amount) =>
    entries.length === 0
      ? entries
      : entries.slice(amount % entries.length).concat(entries.slice(0, amount % entries.length));
  const buckets = new Map();
  ranked.forEach((entry) => {
    if (!buckets.has(entry.score)) buckets.set(entry.score, []);
    buckets.get(entry.score).push(entry);
  });
  const ordered = [...buckets.keys()]
    .sort((left, right) => right - left)
    .flatMap((score, bucketIndex) =>
      rotate(
        buckets.get(score),
        sidebarIndex * 3 + chipIndex * 2 + bucketIndex,
      ),
    );
  return ordered.slice(0, count).map((entry) => entry.app);
};

/* 分类页：左侧 Sidebar（独立纵向滚动）+ 右侧 Chips Tab S Responsive 与
   ListItemAppPage 应用列表（列表区域独立纵向滚动）。
   Figma 269:59337 / 5168:250083：Phone 左栏固定 88dp、右侧 272dp；
   Pad 左栏占屏宽 1/6，应用列表竖屏 2 列、横屏 3 列。
   Sidebar 的顶部 / 中部 / 底部入口共用同一选中索引，任意时刻只有一行激活；
   Sidebar 与 Chips 仍是两个独立选中态。 */
export function CategoryPage({ band, apps, kind, frameId, onOpen, memory, memoryKey, active = true }) {
  const sidebarEntries = (band.entries || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  const filters = (band.filters || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  const bottomEntries = (band.bottomEntries || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  const [sidebarActive, setSidebarActive] = useState(0);
  const [chipActive, setChipActive] = useState(0);
  /* 展开态下点选 chip 时，收起与定位都在 ShellChipsTab 内同一次点击里完成，
     列表随即换一批数据并回到顶部；不再依赖用户去滚动列表来触发收起。 */
  const appListRef = React.useRef(null);
  /* 分类页右栏是独立滚动容器，二级页返回时同样要回到刚才的位置。 */
  const appListKey = `${memoryKey || `${frameId}:category`}:app-list`;
  const pendingAppScroll = React.useRef(memory?.current?.get(appListKey)?.top ?? null);
  const activeRef = React.useRef(active);
  activeRef.current = active;
  const chipResetArmed = React.useRef(false);
  React.useEffect(() => {
    /* 首次挂载不清滚动：pending 里是返回时要恢复的位置。 */
    if (!chipResetArmed.current) {
      chipResetArmed.current = true;
      return;
    }
    if (appListRef.current) appListRef.current.scrollTop = 0;
    memory?.current?.set(appListKey, { top: 0 });
  }, [chipActive]);
  /* Sidebar 的索引是「智能生成 + 中部分类 + 底部入口」的整列序号，
     应用列表按同一序号取对应的分类名。 */
  const sidebarRows = [band.primary || "智能生成", ...sidebarEntries, ...bottomEntries];
  const sidebarLabel = sidebarRows[sidebarActive] || sidebarRows[0];
  const filterLabel = filters[chipActive] || "全部";
  const items = categoryAppsFor(
    apps,
    band.apps,
    sidebarLabel,
    filterLabel,
    sidebarActive,
    chipActive,
  );
  const itemsKey = items.map((item) => item.id).join("|");
  React.useEffect(() => {
    const node = appListRef.current;
    if (!node) return;
    if (!activeRef.current) return;
    const saved = memory?.current?.get(appListKey)?.top;
    if (saved != null && saved > 0 && node.scrollTop === 0) {
      pendingAppScroll.current = saved;
    }
    const pending = pendingAppScroll.current;
    if (pending != null) {
      const max = node.scrollHeight - node.clientHeight;
      if (max > 0) {
        node.scrollTop = Math.min(pending, max);
        pendingAppScroll.current = null;
      }
    }
    if (pendingAppScroll.current == null) {
      memory?.current?.set(appListKey, { top: node.scrollTop });
    }
  }, [itemsKey, active, appListKey]);
  const columns = SIDEBAR_COLUMNS[frameId] || SIDEBAR_COLUMNS.phone;
  const listColumns = CATEGORY_LIST_COLUMNS[frameId] || CATEGORY_LIST_COLUMNS.phone;
  return (
    <section
      className="dp-category-page"
      data-band="categoryPage"
      data-frame-id={frameId}
      style={{
        "--dp-sidebar-columns": columns,
        "--dp-category-cols": listColumns,
        "--dp-category-rows": Math.max(1, Math.ceil(items.length / listColumns)),
      }}
    >
      <div className="dp-category-sidebar">
        <ShellSidebar
          kind={kind}
          items={sidebarEntries}
          active={sidebarActive}
          onChange={setSidebarActive}
          bottomItems={bottomEntries}
        />
      </div>
      <div className="dp-category-main">
        <ShellChipsTab
          items={filters}
          active={chipActive}
          onChange={setChipActive}
          kind={kind}
          revealSignal={sidebarActive}
        />
        <div
          className="dp-category-apps"
          data-mode="page"
          data-cols={listColumns}
          ref={appListRef}
          onScroll={() => {
            const node = appListRef.current;
            if (node && activeRef.current) {
              memory?.current?.set(appListKey, { top: node.scrollTop });
            }
          }}
        >
          {items.map((app, index) => (
            <ListItemAppSpecimen
              key={app.id + "-" + index}
              app={appToRecord(app)}
              mode="page"
              interactiveInstall
              onInspect={() => onOpen?.(app, band.apps?.pool || "app")}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function QuickEntryRow({ band }) {
  /* 入口文案由屏数据给（与 Figma 游戏稿的四个入口一致，Phone 上第 4 个露边、横滑），
     这里不写死文字；入口本体的样式仍来自站点 ButtonSpecimen。 */
  /* 入口项可以是纯文案，也可以是 { title } 对象，两种都读。 */
  const entries = (band?.entries || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  if (entries.length === 0) return null;
  return (
    <section className="dp-band" data-band="quickEntryRow">
      <div className="dp-quick-entry">
        {entries.map((label) => (
          <span className="dp-quick-entry-item" key={label}>
            <ButtonSpecimen appearance="default" size="M" icon label={label} />
          </span>
        ))}
      </div>
    </section>
  );
}

// 两个管理页共用同一份Pad推荐货架数据。
const managementShelfPool = (pool, app) => {
  const downloadRecommendations = [app[1], app[2], app[3], app[4], app[0], ...app.slice(5), app[1], app[2]];
  const downloadRows = [
    [3, "发现好物，轻松选购"], [4, "看短视频，发现精彩"], [0, "发现灵感，记录生活"],
    [5, "吃喝玩乐，一站安排"], [6, "精准导航，轻松出行"], [7, "品质好物，便捷到家"],
    [8, "随心畅听，发现好歌"], [9, "兴趣视频，精彩相伴"], [10, "分享知识，寻找答案"],
    [11, "热门好剧，随时观看"], [1, "随时联系，分享生活"], [2, "支付便捷，生活省心"],
  ].map(([index, description], position) => ({
    ...app[index], description, tagline: description,
    tags: position === 0 ? [{ label: "50%用户在用", hot: false }, { label: "本周飙升", hot: true }] : null,
  }));
  return { ...pool, downloadRecommendations, downloadRows };
};

function downloadTaskRecords(pool, isPad) {
  const records = isPad ? [
    ["小红书", "xiaohongshu", "downloading", "1.3M/85.0M"],
    ["中国银行", "bank-of-china", "downloading", "1.3M/85.0M"],
    ["QQ", "qq", "downloading", "1.3M/85.0M"],
    ["钉钉", "dingtalk", "installing", "下载完成"],
    ["苏宁易购", "suning", "paused", "暂停中"],
    ["T3出行", "t3", "complete", "85.0M/85.0M"],
  ] : [
    ["小红书", "xiaohongshu"], ["微信", "wechat"], ["支付宝", "alipay"],
    ["淘宝", "taobao"], ["抖音", "douyin"], ["美团", "meituan"],
  ];
  return records.map(([name, asset, state = "downloading", copy = "1.3M/85.0M"]) => ({
    ...pool?.app?.find((app) => (app.name || "").includes(name)),
    id: `download:${asset}`, name,
    iconUrl: assetUrl(`/device-preview/downloads/${asset}.png`),
    downloadState: state, downloadPaused: state === "paused", downloadCopy: copy,
  }));
}

function updateAppRecords(pool) {
  const app = downloadTaskRecords(pool, false);
  const first = [
    { ...app[0], id: "update:0", name: "小红书", iconUrl: assetUrl("/device-preview/mine-management/updates-0.png"), description: "发现生活灵感，分享兴趣日常" },
    { id: "update:1", name: "Notion 日历", iconUrl: assetUrl("/device-preview/mine-management/updates-1.png"), description: "整合多个日历，安排会议日程" },
    { ...app[1], id: "update:2", name: "微信", iconUrl: assetUrl("/device-preview/mine-management/updates-2.png"), description: "消息与音视频通话，连接好友" },
  ];
  const systemKeys = new Set(systemUpdateSamples.map(updateAppKey));
  const recommended = [...first, ...(pool.app || [])].filter((app) => !systemKeys.has(updateAppKey(app))).filter((app, index, all) => all.findIndex((item) => updateAppKey(item) === updateAppKey(app)) === index).slice(0, 21).map((app, index) => {
    const updateNotes = UPDATE_NOTE_SAMPLES[index % UPDATE_NOTE_SAMPLES.length];
    return { ...app, updateGroup: "recommended", updateSummary: updateNotes, updateNotes };
  });
  return [...systemUpdateSamples.map((app) => ({ ...app, iconUrl: assetUrl(app.iconUrl), updateSummary: app.description, updateNotes: app.description })), ...recommended].map((app) => ({ ...app, updateVersion: app.updateVersion || "7.8.47" }));
}

function StatTiles({ band, mineBranch = 0, onOpenScreen, downloadSession, currentUpdateApps = [], kind }) {
  const tilesRef = useRef(null);
  const [iconLimit, setIconLimit] = useState(0);
  const isPad = kind === "pad";
  useEffect(() => {
    if (!isPad || !tilesRef.current) return;
    const tile = tilesRef.current.querySelector(".dp-stat-tile");
    if (!tile) return;
    const measure = () => {
      const style = getComputedStyle(tile);
      const iconSize = parseFloat(style.getPropertyValue("--android-size-40")) + parseFloat(style.getPropertyValue("--android-g-list-item-1")) / 2;
      const gap = parseFloat(style.getPropertyValue("--android-size-8")) + parseFloat(style.getPropertyValue("--android-g-list-item-1")) / 2;
      const width = tile.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      setIconLimit(Math.max(0, Math.floor((width + gap) / (iconSize + gap))));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(tile);
    return () => observer.disconnect();
  }, [isPad]);
  /* 「我的」管理卡：Phone 稿是待更新 / 下载管理两列。
     每列上是标题+说明，下是两枚应用图标叠放；角标挂在标题旁。 */
  const isBranchEmpty = mineBranch === 1;
  const tiles = isBranchEmpty
    ? [
        { title: "待更新", copy: "暂无待更新", badge: null, emptyIcon: "/icons/figma/ic_update_outline.svg" },
        { title: "下载管理", copy: "暂无任务", badge: null, emptyIcon: "/icons/figma/ic_upgrade_filled.svg" },
      ]
    : band?.entries || [];
  if (tiles.length === 0) return null;
  return (
    <section className="dp-band" data-band="statTiles">
      <div className="dp-stat-tiles" data-count={tiles.length} ref={tilesRef}>
        {tiles.map((tile) => {
          const downloads = tile.title === "下载管理" && downloadSession;
          const updates = tile.title === "待更新";
          const updateCount = updateDisplayCount(currentUpdateApps);
          const entry = downloads ? {
            ...tile,
            copy: downloadSession.indexes.length ? `${downloadSession.indexes.length}个任务` : "暂无任务",
            emptyIcon: "/icons/figma/ic_upgrade_filled.svg",
          } : updates ? {
            ...tile,
            copy: currentUpdateApps.length ? `${updateCount}个应用未更新` : "暂无待更新",
            badge: updateCount || null,
            emptyIcon: "/icons/figma/ic_update_outline.svg",
          } : tile;
          const isEmpty = downloads ? downloadSession.indexes.length === 0 : currentUpdateApps.length === 0;
          const stack = downloads
            ? downloadSession.indexes.slice(0, isPad ? iconLimit : 2).map((taskIndex) => downloadSession.apps[taskIndex])
            : currentUpdateApps.slice(0, isPad ? iconLimit : 2);
          return (
            <div
              className="dp-stat-tile"
              key={entry.title}
              onClick={() => {
                if (entry.title === "下载管理") onOpenScreen?.("downloads");
                else if (entry.title === "待更新") onOpenScreen?.("updates");
              }}
              style={{ cursor: "pointer" }}
            >
              <div className="dp-stat-copy">
                <div className="dp-stat-title">
                  <strong>{entry.title}</strong>
                  {entry.badge != null && entry.badge !== "" && (
                    <span className="dp-stat-badge">{entry.badge}</span>
                  )}
                </div>
                <small>{entry.copy}</small>
              </div>
              {isEmpty ? (
                <div className="dp-stat-empty-stack" aria-hidden="true">
                  <span className="dp-stat-empty-back" />
                  <span className="dp-stat-empty-front">
                    <span
                      className="dp-stat-empty-icon"
                      style={{ "--empty-icon-url": `url("${assetUrl(entry.emptyIcon)}")` }}
                    />
                  </span>
                </div>
              ) : (
                <div className="dp-stat-stack" key={stack.map(updateAppKey).join(":")} aria-hidden="true">
                  {stack.map((app, stackIndex) => (
                    <AccessoryImage
                      key={updateAppKey(app)}
                      src={app?.iconUrl}
                      alt=""
                      size={40}
                      className={
                        "dp-stat-stack-icon is-" + (stackIndex === 0 ? "front" : "back")
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          );
        })}
        <span className="dp-stat-divider" aria-hidden="true" />
      </div>
    </section>
  );
}

function StorageCard({ band, apps, onOpenScreen, mineBranch = 0 }) {
  /* 空间管理卡：标题走 SectionTitleBar（仅 chevron），清理插画 + 文案 + 按钮由屏数据给。 */
  const entries = band?.entries || [];
  const title = entries[0]?.title;
  if (!title) return null;
  const illustration = band?.images?.[0];
  const action = band?.action || entries[1]?.title;
  const summary = cleanupSummary(unusedAppCandidates((apps.app || []).slice(0, 12)));
  const hasRecommendations = mineBranch !== 6 && summary.count > 0;
  const storage = mineBranch === 7 ? { ...deviceStorage, usedGb: deviceStorage.totalGb - 2.33 } : deviceStorage;
  const freeGb = Number((storage.totalGb - storage.usedGb).toFixed(2));
  return (
    <section className="dp-band" data-band="storageCard">
      <div className="dp-storage-card" onClick={() => onOpenScreen?.("uninstall")}>
        {/* 空间管理标题：站点 SectionTitleBar large + icon（仅 chevron）。 */}
        <SectionTitleBar title={title} size="large" disclosure="icon" onMore={(event) => { event?.stopPropagation(); onOpenScreen?.("uninstall"); }} />
        <div className="dp-storage-body">
          <div className="dp-storage-main">
            {illustration && (
              <span className="dp-storage-art" aria-hidden="true">
                <img src={assetUrl(illustration)} alt="" />
              </span>
            )}
            <span className="dp-storage-copy">
              <strong>
                {hasRecommendations ? <>
                  <b>{summary.count}</b>
                  <span>个应用推荐卸载</span>
                </> : <span>暂无推荐卸载的应用</span>}
              </strong>
              <small><span>储存空间可用</span><span className={"dp-storage-capacity" + (isLowStorage(storage) ? " dp-storage-low" : "")}><b>{freeGb}</b>GB</span></small>
            </span>
          </div>
          {action && (
            <ButtonSpecimen
              appearance="default"
              size="M"
              label={hasRecommendations ? action : "去查看"}
              onInspect={(e) => {
                e?.stopPropagation?.();
                onOpenScreen?.(hasRecommendations ? { screenId: "uninstall", uninstallFilter: 1 } : "uninstall");
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}

/* 空间管理二级页：存储空间用量卡片（Figma 5241:110679 / 5241:110562） */
function StorageUsage({ band, onOpenScreen, mineBranch = 0 }) {
  const storage = mineBranch === 7 ? { ...deviceStorage, usedGb: deviceStorage.totalGb - 2.33 } : deviceStorage;
  const freeGb = Number((storage.totalGb - storage.usedGb).toFixed(2));
  const action = band.action || "深度清理";
  return (
    <section className="dp-band" data-band="storageUsage">
      <div className="dp-storage-usage-card">
        <div className="dp-storage-usage-top">
          <div className="dp-storage-usage-nums">
            <span className="dp-storage-usage-available">
              <span>可用</span>
              <strong className={"dp-storage-usage-capacity" + (isLowStorage(storage) ? " dp-storage-low" : "")}>
                <span>{freeGb}</span><span>GB</span>
              </strong>
            </span>
            <span className="dp-storage-usage-divider" aria-hidden="true" />
            <span className="dp-storage-usage-total"><span>{storage.totalGb}</span><span>GB</span></span>
          </div>
          <button
            type="button"
            className="dp-storage-usage-clean-btn"
            onClick={() => onOpenScreen?.("uninstall")}
          >
            {action}
          </button>
        </div>
        <div className="dp-storage-usage-bar" role="progressbar" aria-label="存储空间占比">
          <span className="dp-storage-usage-bar-used" />
          <span className="dp-storage-usage-bar-other" />
        </div>
        <div className="dp-storage-usage-legend">
          <div className="dp-storage-usage-legend-item is-app">
            <span className="dp-storage-usage-dot" />
            <small>应用12%</small>
          </div>
          <div className="dp-storage-usage-legend-item is-other">
            <span className="dp-storage-usage-dot" />
            <small>其他26%</small>
          </div>
        </div>
      </div>
    </section>
  );
}

/* 空间管理二级页：可选择的应用卸载列表（Figma 5241:108945 / 5241:108946） */
function UninstallList({
  band,
  filterIndex,
  items = [],
  selectedKeys = new Set(),
  onToggleKey,
  onFindMore,
}) {
  if (!items.length) return (
    <section className="dp-band" data-band="uninstallList">
      <DownloadEmptyState title={filterIndex === 0 ? "没有已安装应用" : "暂无可清理的应用"} onFindMore={onFindMore} />
    </section>
  );
  return (
    <section className="dp-band" data-band="uninstallList">
      <div className="dp-uninstall-card">
        {items.map((app, index) => {
          const key = app.appId || app.bundleId || app.name || String(index);
          const checked = selectedKeys.has(key);
          const sizeText = app.__customSize;
          const version = "版本 7.8." + (40 + index);
          const isLast = index === items.length - 1;
          return (
            <div
              className={"dp-uninstall-row" + (isLast ? " is-last" : "")}
              key={key}
              onClick={() => onToggleKey?.(key)}
              role="checkbox"
              aria-checked={checked}
              tabIndex={0}
            >
              <div className="dp-uninstall-icon-slot">
                <AccessoryImage src={app.iconUrl} alt={app.name} size={56} className="dp-uninstall-icon" />
              </div>
              <div className="dp-uninstall-body">
                <div className="dp-uninstall-copy">
                  <strong className="dp-uninstall-title">{app.name}</strong>
                  <small className="dp-uninstall-meta">{sizeText} ｜ {version}</small>
                  <small className={"dp-uninstall-time" + (filterIndex === 1 ? " is-highlighted" : "")}>3个月以上未使用</small>
                </div>
                <button
                  className={"dp-checkbox" + (checked ? " is-checked" : "")}
                  type="button"
                  aria-label={checked ? "已选中" : "未选中"}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleKey?.(key);
                  }}
                >
                  <span className="dp-checkbox-box">
                    {checked && <span className="dp-checkbox-check" aria-hidden="true" />}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ServiceGrid({ band, onOpenScreen, mineBranch = 0 }) {
  /* 「其他服务」宫格：文案与专用入口图标都由屏数据给，不再用应用图标占位。 */
  const labels = (band?.entries || []).map((entry) =>
    typeof entry === "string" ? entry : entry.title,
  );
  const icons = Array.isArray(band?.entryIcons) ? band.entryIcons : [];
  if (labels.length === 0) return null;
  return (
    <section className="dp-band" data-band="serviceGrid">
      <div className={band.panel ? "dp-mine-panel" : undefined}>
        <BandTitle title={band.title} disclosure={band.disclosure || "none"} />
        <div className="dp-service-grid">
          {labels.map((label, index) => (
            <div className="dp-service-item" key={label}
              role={band.entries[index]?.target ? "button" : undefined}
              tabIndex={band.entries[index]?.target ? 0 : undefined}
              onClick={() => band.entries[index]?.target && onOpenScreen?.(band.entries[index].target)}
              onKeyDown={(event) => { if (band.entries[index]?.target && ["Enter", " "].includes(event.key)) { event.preventDefault(); onOpenScreen?.(band.entries[index].target); } }}>
              <span className="dp-service-icon-wrap">
              {icons[index] ? (
                <span
                  className="dp-service-icon"
                  style={{ "--icon-url": `url("${assetUrl(icons[index])}")` }}
                  aria-hidden="true"
                />
              ) : (
                <span className="dp-service-icon" aria-hidden="true" />
              )}
                {mineBranch === 4 && label === "我的消息" && <span className="badge-demo-count dp-service-badge" aria-label="6条新消息">6</span>}
                {mineBranch === 5 && label === "检查更新" && <span className="badge-demo-dot dp-service-badge" role="img" aria-label="发现新版本" />}
              </span>
              <small>{label}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WallpaperShelf({ band, mineBranch = 0, retryShelf }) {
  const images = band?.images || [];
  if (!retryShelf && images.length === 0) return null;
  return (
    <section className="dp-band" data-band="wallpaperShelf">
      <div className={band.panel ? "dp-mine-panel" : undefined} data-shelf-failed={Boolean(retryShelf) || undefined}>
        <BandTitle title={band.title} disclosure={band.disclosure || "icon"} />
        {retryShelf ? <MineShelfFailure onRetry={retryShelf} /> : <div className="dp-wallpaper-shelf">
          {images.map((src, index) => (
            <div className="dp-shelf-media" key={src + "-" + index}>
              <img
                className="dp-wallpaper-card"
                src={assetUrl(src)}
                alt=""
                loading="lazy"
              />
              {band.panel && mineBranch === 0 && index >= images.length - 2 && <TagRecommend />}
            </div>
          ))}
        </div>}
      </div>
    </section>
  );
}

/* Pad「我的」并排卡：只做布局拼装，左右仍走已有模块渲染器。 */
function MinePair({ band, apps, onOpen, onOpenScreen, onSelectNav, kind, frameId, cols, index, channel, mineBranch, downloadSession, currentUpdateApps, retryShelf }) {
  const Left = BANDS[band?.left?.type];
  const Right = BANDS[band?.right?.type];
  if (!Left || !Right) return null;
  return (
    <section className="dp-band" data-band="minePair" data-pair={band.pair || undefined}>
      <div className="dp-mine-pair">
        <div className="dp-mine-pair-cell">
          <Left
            band={band.left}
            retryShelf={retryShelf?.(band.left.type)}
            apps={apps}
            onOpen={onOpen}
            onOpenScreen={onOpenScreen}
            kind={kind}
            frameId={frameId}
            cols={cols}
            index={index}
            channel={channel}
            mineBranch={mineBranch}
            onSelectNav={onSelectNav}
            downloadSession={downloadSession}
            currentUpdateApps={currentUpdateApps}
          />
        </div>
        <div className="dp-mine-pair-cell">
          <Right
            band={band.right}
            retryShelf={retryShelf?.(band.right.type)}
            apps={apps}
            onOpen={onOpen}
            onOpenScreen={onOpenScreen}
            kind={kind}
            frameId={frameId}
            cols={cols}
            index={index}
            channel={channel}
            mineBranch={mineBranch}
            onSelectNav={onSelectNav}
            downloadSession={downloadSession}
            currentUpdateApps={currentUpdateApps}
          />
        </div>
      </div>
    </section>
  );
}

/* 详情页头部标签（Figma 7383:229404 的 4.1 / 4.2 / 4.3 三组规则 + 6583:203888）：
   常规 / 沉浸式头部最多 3 个标签 = 2 个状态标签 + 1 个「有兼容风险」。
   - 状态标签从 权威(A) / 社交(S) / 时效(T) 三组里抽 2 个，组别必须不同；
   - 「有兼容风险」独立随机出现，不参与上面两条的组别互斥。
   文案按各组生成规则拼，数据池缺字段时用 appId 稳定散列兜底，
   保证同一款应用每次打开看到同一组标签，不会每帧乱跳。 */

/* 与 immersiveHeroAssets 同一套 FNV 散列：同一款应用对同一组规则得到同一个数。 */
const stableHash = (text) => {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

/* 在这些值里取一个稳定随机值：同一 key + 同一 salt 永远得到同一个下标。 */
const stablePick = (list, key, salt) => list[stableHash(key + ":" + salt) % list.length];

/* A 权威标签（4.1）：一级分类榜 TOP* / 人气应用 / 二级分类 TOP* / 编辑精选 / 高分好评。
   应用榜的 TOP 位取 10 以内，与「近 15 天前 10」的规则口径一致。
   顶部三类状态标签都是纯文字，不带图标（只有「有兼容风险」带前置 icon）。 */
const authorityTagFor = (app, key, tone) => {
  const genre = app.genres?.[0] || "";
  const subGenre = app.genres?.[1] || "";
  const candidates = [
    () => (genre ? `${genre}榜TOP${stablePick([1, 2, 3, 5, 8, 10], key, "a1")}` : null),
    () => "人气应用",
    () => (subGenre ? `${subGenre}TOP${stablePick([1, 2, 3, 5, 6], key, "a3")}` : null),
    () => "编辑精选",
    () => ((Number(app.rating) || 0) >= 4 && (Number(app.ratingCount) || 0) >= 100 ? "高分好评" : null),
  ];
  /* 逐个尝试稳定顺序，取第一个能落地的候选，避免文案里出现空分类。 */
  const start = stableHash(key + ":a") % candidates.length;
  for (let step = 0; step < candidates.length; step += 1) {
    const text = candidates[(start + step) % candidates.length]();
    if (text) return { id: "authority", tone, icon: "", text };
  }
  return null;
};

/* S 社交标签（4.2）：[xx]%用户在看 / [xx]%用户在用。
   数据池没有详情页 UV / 下载 UV，按规则表的展示档位（38%~56%）取稳定值。 */
const socialTagFor = (app, key, tone) => {
  const percent = stablePick([56, 55, 46, 45, 44, 43, 42, 41, 40, 39, 38], key, "s");
  const verb = stablePick(["在看", "在用"], key, "sv");
  return { id: "social", tone, icon: "", text: `${percent}%用户${verb}` };
};

/* T 时效标签（4.3）：本周飙升 / 近期更新 / 热门新品 / 限时活动。
   releaseDate / version 在数据池里为空，四项按稳定散列落地，不伪造日期。 */
const timelinessTagFor = (app, key, tone) => {
  const text = stablePick(["本周飙升", "近期更新", "热门新品", "限时活动"], key, "t");
  return { id: "timeliness", tone, icon: "", text };
};

/* 标签只有三类，颜色与优先级都写死在这里（权威 > 社交 > 时效）：
   - 权威 = 蓝（default / blue-1 + blue-6）
   - 社交 = 紫（social / purple-1 + purple-5）
   - 时效 = 青（timeliness / teal-1 + teal-6）
   数组顺序即优先级顺序，不要按名字重排。 */
const STATUS_TAG_GROUPS = [
  { id: "authority", tone: "default", build: authorityTagFor },
  { id: "social", tone: "social", build: socialTagFor },
  { id: "timeliness", tone: "timeliness", build: timelinessTagFor },
];

/* 每类标签是否可出：有真实字段的按字段判定，没有数据源的按 appId 稳定散列模拟，
   保证同一款应用每次打开结果一致。 */
const TAG_ELIGIBLE = {
  /* A1/A2/A3/A4/A5 至少有一条总能落地（分类榜 / 人气应用 / 编辑精选…）。 */
  authority: () => true,
  /* S1/S2 依赖 7 天 UV，数据池没有；按 3/4 应用有 UV 数据模拟。 */
  social: (app, key) => stableHash(key + ":s-elig") % 4 !== 0,
  /* T1~T4 依赖下载环比 / 上架日期 / 活动配置，数据池都没有；按 1/3 命中模拟。 */
  timeliness: (app, key) => stableHash(key + ":t-elig") % 3 === 0,
};

/* 头部状态标签：每类最多 1 个，最多出 2 类，按 权威 > 社交 > 时效 的优先级取。 */
const detailStatusTags = (app) => {
  const key = String(app?.id || app?.appId || app?.name || "app");
  return STATUS_TAG_GROUPS
    .filter((group) => TAG_ELIGIBLE[group.id](app, key))
    .slice(0, 2)
    .map((group) => group.build(app, key, group.tone))
    .filter(Boolean);
};

/* 头部标签列表 = 状态标签（按优先级最多 2 个）+ 随机的「有兼容风险」。
   兼容风险是独立于三类状态标签的红色提示，不占用「最多 2 类」的名额。 */
const detailHeaderTags = (app) => {
  const key = String(app?.id || app?.appId || app?.name || "app");
  const tags = detailStatusTags(app);
  /* 只有它带前置 error 图标，其余状态标签都是纯文字；尾部不加箭头。 */
  if (stableHash(key + ":risk") % 2 === 0) {
    tags.push({
      tone: "warning",
      icon: "/icons/figma/ic_error_filled.svg",
      text: "有兼容风险",
    });
  }
  return tags;
};

/* 详情页头部：80dp 圆角应用图标 + 标题 / 一句话说明 / 榜单标签。
   稿里标题是「应用名 - 副标题」整体，数据池没有这条拼接字段，
   这里按现有 name + tagline 两行还原。标签位用站点 Tag 本体。 */
function DetailHeader({ apps, unlisted = false }) {
  const [app] = pickApps(apps, { pool: "app", from: 0, count: 1 });
  if (!app) return null;
  /* 状态标签 + 兼容风险标签；同一款应用结果固定，不会每次重渲染换一套。 */
  const tags = unlisted ? [] : detailHeaderTags(app);
  return (
    <section className="dp-band" data-band="detailHeader">
      <div className="dp-detail-header">
        <AccessoryImage src={app.iconUrl} alt={app.name} size={80} />
        <div className="dp-detail-copy">
          <strong>{app.name}</strong>
          {unlisted ? (
            /* 不在架详情：应用已从商店下架，没有一句话描述；
               标签固定两个——「推广」走标签本体的常规（石墨）样式，
               「来源：应用宝」走标签本体的蓝色样式。 */
            <span className="dp-detail-tags">
              <TagWithIcon tone="graphite" icon="" label="推广" />
              <TagWithIcon tone="default" icon="" label="来源：应用宝" />
            </span>
          ) : (
            <>
              <small>{shortLine(app)}</small>
              {/* 标签按 Figma 7383:229404 的三组规则生成：最多 3 个，
                  2 个状态标签（权威 / 社交 / 时效，组别互斥）+ 1 个「有兼容风险」。 */}
              <span className="dp-detail-tags">
                {tags.map((tag) => (
                  <TagWithIcon
                    key={tag.text}
                    tone={tag.tone}
                    icon={tag.icon}
                    label={tag.text}
                  />
                ))}
              </span>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

/* 沉浸式详情的页面级头图（Figma 5587:262637）：
   竖屏母版 1080×810、横屏母版 2560×540；详情内高度由版式定
   （竖屏屏幕高 2/5、横屏固定 270），图片始终按宽度铺满后居中裁切，不做拉伸。
   底部渐变把图片接回页面底色。 */
function DetailHero({ apps, frameId, frameHeight }) {
  const height = immersiveHeroHeight(frameId, frameHeight);
  const { display } = immersiveHeroAssets(apps?.app?.[0], frameId);
  return (
    <section
      className="dp-band dp-immersive-hero"
      data-band="detailHero"
      style={{ "--dp-immersive-hero-h": `${height}px` }}
      aria-hidden="true"
    >
      <img className="dp-immersive-hero-image" src={assetUrl(display)} alt="" />
      <span className="dp-immersive-hero-shade" />
    </section>
  );
}

/* 信息条：稿里七格（评分人数+分数+星标 / 安装次数 / 大小 / 年龄限制 /
   签名认证 / 金标认证 / 应用检测）。
   Phone 单格 83.4dp、超出后横向侧滑；Pad 竖屏按可用宽度七等分、内容居中；
   组件整体留 responsive/list_item_padding（Phone 8 / Pad 16）内距。
   安装次数没有公开数据源，用评分人数 × 8 生成可复现的样件值；
   大小取 Apple Lookup 的 fileSizeBytes（MB / GB）；
   三项认证状态沿用设计稿样件的界面文案，等数据源接入后再替换。 */
const trimDecimal = (value, digits) => Number(value)
  .toFixed(digits)
  .replace(/\.0+$/, "")
  .replace(/(\.\d*?)0+$/, "$1");

/* 安装次数：万 / 亿 两档；没有数据时保留空值。 */
const formatInstallCount = (value) => {
  const count = Number(value) || 0;
  if (count >= 100000000) return { value: trimDecimal(count / 100000000, 1), unit: "亿" };
  if (count >= 10000) return { value: trimDecimal(count / 10000, 1), unit: "万" };
  return { value: count ? String(count) : "—", unit: "" };
};

/* 安装包大小：MB / GB 两档；1GB = 1024MB。 */
const formatPackageSize = (value) => {
  const bytes = Number(value) || 0;
  if (bytes >= 1024 ** 3) return { value: trimDecimal(bytes / 1024 ** 3, 2), unit: "GB" };
  if (bytes > 0) return { value: trimDecimal(bytes / 1024 ** 2, 1), unit: "MB" };
  return { value: "—", unit: "" };
};

/* 沉浸式详情的页面底色：沿用小编推荐卡的封面主色采样结果，
 * 再按住图色相 / 饱和度压到暗色页面可用的明度上限（35%）。
 * 设计稿的页面底色 = 头图主色叠 50% 黑；这里先归一化明度，
 * 50% 黑由 CSS 的 color-mix 完成，最终仍是「头图颜色 + 暗色压暗」，
 * 只是不会因为头图很亮而把整页拉成灰蓝。 */
const darkDetailTone = (rgb) => {
  const [red, green, blue] = String(rgb || "")
    .trim()
    .split(/\s+/)
    .map(Number);
  if (![red, green, blue].every(Number.isFinite)) return null;
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;
  let hue = 0;
  if (delta > 0) {
    if (max === r) hue = ((g - b) / delta) % 6;
    else if (max === g) hue = (b - r) / delta + 2;
    else hue = (r - g) / delta + 4;
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));
  const targetLightness = Math.min(lightness, 0.35);
  const chroma = (1 - Math.abs(2 * targetLightness - 1)) * saturation;
  const section = hue / 60;
  const x = chroma * (1 - Math.abs((section % 2) - 1));
  let next = [0, 0, 0];
  if (section < 1) next = [chroma, x, 0];
  else if (section < 2) next = [x, chroma, 0];
  else if (section < 3) next = [0, chroma, x];
  else if (section < 4) next = [0, x, chroma];
  else if (section < 5) next = [x, 0, chroma];
  else next = [chroma, 0, x];
  const offset = targetLightness - chroma / 2;
  return next
    .map((channel) => Math.round(Math.min(1, Math.max(0, channel + offset)) * 255))
    .join(" ");
};

function MetaStats({ apps, unlisted = false }) {
  const [app] = pickApps(apps, { pool: "app", from: 0, count: 1 });
  if (!app) return null;
  const installs = formatInstallCount(app.installCount);
  const packageSize = formatPackageSize(app.sizeBytes);
  const cells = [
    {
      key: "rating",
      label: formatCount(app.ratingCount) + "个评分",
      value: (Number(app.rating) || 0).toFixed(1),
      stars: true,
    },
    { key: "installs", label: "安装次数", value: installs.value, unit: installs.unit },
    { key: "size", label: "大小", value: packageSize.value, unit: packageSize.unit },
    /* 年龄限制取设计稿样件的 18+；Apple Lookup 没有这个字段，等数据源接入再替换。 */
    { key: "age", label: "年龄限制", value: "18+", unit: "岁" },
    { key: "signature", label: "签名认证", icon: "signature", foot: "已认证", chevron: true },
    { key: "gold", label: "金标认证", icon: "gold", foot: "已认证" },
    { key: "scan", label: "应用检测", icon: "shield", foot: "已审核" },
  ];
  /* 不在架详情拿不到认证与检测状态：前 3 格（评分 / 安装次数 / 大小）。 */
  const visibleCells = unlisted ? cells.slice(0, 3) : cells;
  const iconUrls = {
    signature: assetUrl("/icons/figma/ic_signature_filled.svg"),
    shield: assetUrl("/icons/figma/ic_shield-check_filled.svg"),
    gold: assetUrl("/icons/figma/ic_diamond-gold_filled.png"),
  };
  return (
    <section className="dp-band" data-band="metaStats">
      <div className="dp-meta-stats" data-cells={visibleCells.length}>
        <div className="dp-meta-stats-track">
          {visibleCells.map((cell) => (
            <div className="dp-meta-cell" data-cell={cell.key} key={cell.key}>
              <small>{cell.label}</small>
              {cell.icon ? (
                cell.icon === "gold" ? (
                  <img className="dp-meta-icon" src={iconUrls.gold} alt="" aria-hidden="true" />
                ) : (
                  <span
                    className="dp-meta-icon"
                    style={{ "--icon-url": `url("${iconUrls[cell.icon]}")` }}
                    aria-hidden="true"
                  />
                )
              ) : (
                <strong>{cell.value}</strong>
              )}
              {cell.stars ? (
                /* 按小数传值：4.8 分显示 4 实 + 1 半（取到 0.5 档，不四舍五入成满星）。 */
                <Stars filled={Math.max(0, Math.min(5, Number(app.rating) || 0))} />
              ) : cell.unit ? (
                <small className="dp-meta-unit">{cell.unit}</small>
              ) : cell.foot ? (
                <small className="dp-meta-foot">
                  {cell.foot}
                  {cell.chevron ? (
                    <span
                      className="dp-meta-chevron"
                      style={{ "--icon-url": `url("${assetUrl("/icons/figma/ic_chevron-right_outline.svg")}")` }}
                      aria-hidden="true"
                    />
                  ) : null}
                </small>
              ) : null}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* 榜单行的短名称：商店名常带副标题（「小红书 - 你的生活兴趣社区」），
   榜单只显示主名；这里只按既有文本分隔符取首段，不改数据本身。 */
const rankingLabel = (app) => {
  const raw = String(app?.name || app?.appName || "");
  const head = raw.split(/\s*[-–—～:：,，]\s*/)[0].trim();
  return head || raw;
};

/* 火焰标记的行号：按卡标题做确定性散列，SSR 与浏览器首帧结论一致；
   每张榜只保留一个火焰，行号在卡内随机落点。 */
const fireRowFor = (title, length) => {
  if (!length) return 0;
  let hash = 0;
  const text = String(title || "");
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 997;
  return hash % length;
};

/* 热搜榜：直接取站点 main.jsx 的 HotSearchCard 本体（specimen=false）。
   搜索页是两张并列卡（应用榜 / 游戏榜），每张卡自己声明数据池；
   旧屏数据仍然可以走单层 entries，这里保留兼容。 */
function HotSearch({ band, apps }) {
  const specs = Array.isArray(band?.cards) ? band.cards : [];
  const entries = band?.entries || [];
  const cards = specs.length
    ? specs.slice(0, 2).map((spec) => {
      const records = pickApps(apps, {
        pool: spec.pool || "app",
        count: spec.count || 7,
        from: spec.from,
        step: spec.step,
      }).map(toRankedRecord);
      return { title: spec.title, records, terms: records.map(rankingLabel) };
    })
    : (entries.some((entry) => Array.isArray(entry?.terms))
      ? entries
      : [{ title: band?.title || "热门搜索", terms: entries }])
      .map((entry) => ({
        title: typeof entry === "string" ? band?.title || "热门搜索" : entry.title,
        terms: Array.isArray(entry?.terms)
          ? entry.terms
          : [typeof entry === "string" ? entry : entry.title].filter(Boolean),
      }))
      .slice(0, 2)
      .map((entry) => ({
        ...entry,
        records: pickApps(apps, { pool: band?.apps?.pool || "app", from: 0, count: 1 })
          .map(toRankedRecord),
      }));
  if (cards.length === 0) return null;
  return (
    <section className="dp-band dp-hot-search" data-band="hotSearch">
      <div className="dp-hot-search-cards" data-pad-padding={band?.padPadding}>
        {cards.map((card) => (
          <HotSearchCard
            key={card.title}
            apps={card.records}
            terms={card.terms}
            title={card.title}
            specimen={false}
            disclosure={band?.disclosure || "none"}
            fireIndex={fireRowFor(card.title + (card.records[0]?.appName || ""), card.terms.length)}
            onInspect={() => {}}
          />
        ))}
      </div>
    </section>
  );
}

/* 榜单卡组：站点 RankingCardGroup 本体（specimen=false），groups 决定这一屏出现哪几个分组。
   组件自带门禁：单行组要 ≥8 条、3 行组与排行卡要 ≥3 条，不够会退回占位记录，
   所以这里按「这一屏出现哪些分组」把取数补足，再把真实记录映射成组件的记录契约。

   3 行组与排行卡按画板列数排成横滑轨道：3 行组每 3 条一组（Phone 露 1.1 组），
   排行卡每 3 条一张（Phone 露 1.3 张）。列数只来自 layout-rules.js，CSS 不写死。 */
function RankingCards({ band, apps, onShelfMore, onOpen, frameId, onOpenRankTitle }) {
  const groups = band.groups || SECTIONS.rankingCards.groups;
  const isSingle = groups.includes("single");
  const isThree = groups.includes("three");
  const isCard = groups.includes("card");
  const singleColumns = RANKING_SINGLE_COLUMNS[frameId] || RANKING_SINGLE_COLUMNS.phone;
  /* 单行组至少要「整卡数 + 1」条：Pad 横屏 12 张整卡要有第 13 张才露得出图标；
     3 行组 15 条 = 5 组；排行卡 15 条 = 5 张。 */
  const need = isSingle
    ? singleColumns + RANKING_SINGLE_EXTRA
    : isThree || isCard ? 15 : 9;
  const spec = {
    ...band.apps,
    pool: band.apps?.pool || "app",
    count: Math.max(need, band.apps?.count || 0),
  };
  const picked = pickApps(apps, spec);
  const records = picked.map(toRankedRecord);
  if (records.length < 3) return null;
  /* 榜组 / 排行卡里的每一行都是一款应用：行本身进它自己的详情页。
     榜组组件拿到的是榜单记录（appName / packageName），详情屏按应用池取数，
     因此先按名称换回池里的原始记录，主视觉与截图轮播才能跟着被点的应用走。 */
  const sourceByName = new Map(picked.map((item) => [item.name, item]));
  const openApp = onOpen
    ? (record) => onOpen(sourceByName.get(record?.appName) || record, band.apps?.pool || "app")
    : undefined;
  /* 每 3 条组成一组：3 行组是一组三行，排行卡是一张卡内三行。 */
  const chunks = [];
  for (let index = 0; index < records.length; index += 3) {
    chunks.push(records.slice(index, index + 3));
  }
  /* 排行卡配色：九色按轨道顺序伪随机铺开，同一轨道内相邻卡片不重复；
     种子取画板 + 段落标题，重建后颜色不变。 */
  const colors = rankingCardColors(
    isCard ? chunks.length : 0,
    `${frameId}|${band.title || ""}|${band.cardTitle || ""}`,
  );
  const groupColumns = (isThree ? RANKING_THREE_COLUMNS[frameId] : RANKING_CARD_COLUMNS[frameId]) || 1;
  /* x.3 / x.1 档按规则折算：整数部分是完全展开的卡 / 组数，小数位只是
     露边的命名，不参与除数。露边量由 CSS 单独给：排行卡是最小卡宽的 30%，
     3 行组是 screen_margin / 2（Phone 8 / Pad 15）。若把 1.3 / 1.1 直接当除数，
     Pad 上会多露出约 0.3 张卡 / 一部分组，和设计稿对不上。 */
  const designColumns = Math.max(1, Math.floor(groupColumns));
  const trackColumns = designColumns;
  const track = (kind, children) => (
    <div
      className="dp-ranking-track"
      data-kind={kind}
      data-partial={chunks.length < designColumns ? "true" : undefined}
      style={{
        "--dp-ranking-cols": groupColumns,
        "--dp-ranking-count": trackColumns,
        ...(kind === "card"
          ? { "--dp-ranking-card-width": `${RANKING_CARD_WIDTHS[frameId] || RANKING_CARD_WIDTHS.phone}px` }
          : {}),
      }}
    >
      {children}
    </div>
  );
  return (
    <section
      className="dp-band"
      data-band="rankingCards"
      data-module-group={band.moduleGroup || undefined}
      style={{
        "--dp-app-collection-count": singleColumns,
      }}
    >
      <BandTitle title={band.title} disclosure={titleDisclosure(band)} onMore={picked.length && onShelfMore ? () => onShelfMore(band.title, picked, band.apps?.pool) : undefined} />
      {isThree
        ? track("three", chunks.map((chunk, index) => (
          <RankingCardGroup
            key={`three-${index}`}
            apps={chunk}
            groups={["three"]}
            type={band.appType}
            buttonAppearance={band.buttonAppearance}
            specimen={false}
            interactiveInstall
            onOpenApp={openApp}
            colorFamily={colors[index]}
            onInspect={() => {}}
          />
        )))
        : null}
      {isCard
        ? track("card", chunks.map((chunk, index) => (
          <RankingCardGroup
            key={`card-${index}`}
            apps={chunk}
            groups={["card"]}
            type={band.appType}
            /* 卡内标题尾缀固定只有 chevron：应用排行卡与秒玩排行卡
               （minigame_tops / minigame_categories）同一口径，不显示「更多」文字。 */
            cardDisclosure="icon"
            buttonAppearance={band.buttonAppearance}
            specimen={false}
            interactiveInstall
            onOpenApp={openApp}
            /* 排行卡按已有的 cardCopies 逐张取分类名（秒玩「分类精选」的
               真实结构是角色扮演 / 动作冒险等并列卡）；没有 cardCopies.title
               时仍回落到统一的 band.cardTitle，不影响其它频道。 */
            cardTitle={band.cardCopies?.[index]?.title || band.cardTitle}
            colorFamily={colors[index]}
            /* 点卡内标题进排行卡二级页，内容区用二级页面应用列表；
               秒玩来源带 play 语义，列表走「秒玩」按钮与圆形图标。
               只展开这一张卡的 3 条记录（chunk 是榜单记录，先换回池里原始 app，
               否则二级页取不到名称 / 图标）。 */
            onOpenTitle={onOpenRankTitle
              ? () => onOpenRankTitle({
                title: band.cardCopies?.[index]?.title || band.cardTitle || band.title,
                items: chunk.map((record) => sourceByName.get(record?.appName) || record),
                play: band.appType === "秒玩" || band.appType === "小游戏",
                poolKey: band.apps?.pool,
              })
              : undefined}
            onInspect={() => {}}
          />
        )))
        : null}
      {isSingle && (
        <RankingCardGroup
          apps={records}
          groups={["single"]}
          type={band.appType}
          buttonAppearance={band.buttonAppearance}
          specimen={false}
          interactiveInstall
          onOpenApp={openApp}
          onInspect={() => {}}
        />
      )}
    </section>
  );
}

function Keyboard() {
  const rows = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];
  return (
    <Tagged type="keyboard">
      <div className="dp-keyboard" data-slot="keyboard" aria-hidden="true">
        {rows.map((row) => (
          <div className="dp-keyboard-row" key={row}>
            {[...row].map((key) => (
              <span className="dp-key" key={key}>
                {key}
              </span>
            ))}
          </div>
        ))}
      </div>
    </Tagged>
  );
}

/* 搜索页键盘：直接复用「详情 · 写评论」的键盘截图（Phone 362×294、
   Pad 竖屏 800×435、Pad 横屏 1280×249），从底部滑入，替换原来的自绘键位。 */
function SearchKeyboard({ frameId }) {
  const spec = SEARCH_KEYBOARD[frameId] || SEARCH_KEYBOARD.phone;
  return (
    <img
      className="dp-search-keyboard"
      src={assetUrl(spec.src)}
      alt=""
      aria-hidden="true"
      draggable="false"
    />
  );
}

function Sheet() {
  return (
    <Tagged type="sheet">
      <div className="dp-sheet" data-slot="sheet">
        <p className="dp-sheet-title">写评论</p>
        <textarea className="dp-sheet-input" readOnly value="" placeholder="说说你的使用感受" />
        <div className="dp-sheet-actions">
          <ButtonSpecimen appearance="default" size="M" label="取消" />
          <ButtonSpecimen appearance="green" size="M" label="发布" />
        </div>
      </div>
    </Tagged>
  );
}

/* 写评论弹层（Figma 5587:262999）：
   Phone 是从底部向上滑出的抽屉 360×531；Pad 是居中卡片 512×428，
   与评论详情浮窗同一套模糊蒙层。输入、星标与字数都是真实可交互状态。 */
export function WriteReviewSheet({ kind = "phone", frameId = "phone", theme = "light", onClose }) {
  const spec = kind === "pad" ? WRITE_REVIEW.pad : WRITE_REVIEW.phone;
  /* 关闭先播退场动画：遮罩与卡片一起收起后，才真正卸载并回调外层。 */
  const { closing, close } = useExitTransition(onClose);
  /* 键盘：按 Figma 5735:175935 直接放占位图（Phone 362×294、Pad 竖屏 800×435、
     Pad 横屏 1280×249），不自绘键位。 */
  const keyboard = kind === "pad"
    ? (frameId === "pad-landscape"
      ? "/placeholders/keyboard-pad-landscape.png"
      : "/placeholders/keyboard-pad.png")
    : "/placeholders/keyboard-phone.png";
  const [rating, setRating] = useState(0);
  /* 关闭浮钮按压态走 pointer 事件：触摸设备上 CSS :active 不可靠。 */
  const { pressed: closePressed, handlers: closePressHandlers } = usePointerPress();
  const [text, setText] = useState("");
  /* 键盘跟随输入焦点：打开弹窗默认唤起，点「弹窗与键盘以外」的热区收起，
     再点输入框重新展开。 */
  const [keyboardOpen, setKeyboardOpen] = useState(true);
  const fieldRef = React.useRef(null);
  const characterLimit = 140;
  const characterCount = Array.from(text).length;
  /* 计数显示「已输入/140」；输入满 140 时前段数字转 red/6，后段 /140 仍用 text/2。 */
  const isAtLimit = characterCount >= characterLimit;
  /* 写满即截断：按 Unicode 码点截到 140，超出部分直接丢弃，不允许继续输入。 */
  const clampToLimit = (value) => Array.from(value).slice(0, characterLimit).join("");
  /* 星星支持按住左右滑动连选：按下后按指针 X 落在第几颗星换算 1–5，
     滑出单颗星范围仍按同一行计算，松手结束。 */
  const starsRef = React.useRef(null);
  const ratingDragRef = React.useRef(null);
  const ratingFromPointer = (clientX) => {
    const box = starsRef.current?.getBoundingClientRect();
    if (!box || box.width <= 0) return null;
    const ratio = (clientX - box.left) / box.width;
    return Math.min(5, Math.max(1, Math.ceil(ratio * 5)));
  };
  const handleRatingPointerDown = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const next = ratingFromPointer(event.clientX);
    if (next == null) return;
    ratingDragRef.current = event.pointerId;
    starsRef.current?.setPointerCapture?.(event.pointerId);
    setRating(next);
  };
  const handleRatingPointerMove = (event) => {
    if (ratingDragRef.current !== event.pointerId) return;
    const next = ratingFromPointer(event.clientX);
    if (next != null) setRating(next);
    event.preventDefault();
  };
  const handleRatingPointerEnd = (event) => {
    if (ratingDragRef.current !== event.pointerId) return;
    ratingDragRef.current = null;
    starsRef.current?.releasePointerCapture?.(event.pointerId);
  };
  return (
    <div
      className="dp-write-review"
      data-kind={kind}
      data-closing={closing ? "true" : "false"}
      /* 浮层跟应用主题走：沉浸式详情整页是暗色，但弹窗仍按全局深浅模式取色。 */
      data-theme={theme === "dark" ? "dark" : "light"}
      role="dialog"
      aria-modal="true"
      aria-label="写评论"
      style={{
        "--dp-write-width": `${spec.width}px`,
        "--dp-write-height": `${spec.height}px`,
        "--dp-write-field-height": `${WRITE_REVIEW.fieldHeight}px`,
        "--dp-write-submit-width": `${WRITE_REVIEW.submitWidth}px`,
        "--dp-write-keyboard-gap": kind === "pad" ? `${WRITE_REVIEW.keyboardGap}px` : "0px",
      }}
    >
      {/* 弹窗与键盘以外的整块区域：键盘弹着时只收起键盘（不关弹窗），
          键盘已收起时再点才关闭弹窗。 */}
      <button
        className="dp-write-review-backdrop"
        type="button"
        aria-label={keyboardOpen ? "收起键盘" : "关闭写评论"}
        onClick={() => (keyboardOpen ? setKeyboardOpen(false) : close())}
      />
      <div className="dp-write-review-stack">
        <div className="dp-write-review-surface">
          {kind === "pad" ? (
            <ShellTitleBar variant="title" title="写评论" kind="pad" back={false} icons={["close"]} onClose={close} />
          ) : (
          <div className="dp-write-review-titlebar">
            <strong>写评论</strong>
            <button
              className={"dp-write-review-close titlebar-demo-floating" + (closePressed ? " is-pressed" : "")}
              type="button"
              aria-label="关闭写评论"
              onClick={close}
              {...closePressHandlers}
            >
              <span
                className="titlebar-demo-icon"
                style={{ "--icon-url": `url("${assetUrl("/icons/figma/ic_close_outline.svg")}")` }}
                aria-hidden="true"
              />
            </button>
          </div>
          )}
          <div className="dp-write-review-body">
          <div className="dp-write-review-rating">
            <strong>点击星星评分</strong>
            <div
              className="dp-write-review-stars"
              role="radiogroup"
              aria-label="评分"
              ref={starsRef}
              onPointerDown={handleRatingPointerDown}
              onPointerMove={handleRatingPointerMove}
              onPointerUp={handleRatingPointerEnd}
              onPointerCancel={handleRatingPointerEnd}
            >
              {[1, 2, 3, 4, 5].map((value) => (
                <button
                  key={value}
                  className="dp-write-review-star"
                  data-filled={value <= rating ? "true" : undefined}
                  type="button"
                  role="radio"
                  aria-checked={value === rating}
                  aria-label={`${value} 星`}
                  /* 拖动已由容器统一处理；键盘 / 读屏仍可用单颗按钮选中。 */
                  onClick={() => setRating(value)}
                >
                  <i className="dp-write-review-star-icon" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
          <div className="dp-write-review-fieldwrap">
            {/* 点输入区（含内层 textarea）重新唤起键盘；收起状态下点这里也能弹回来。 */}
            <div className="dp-write-review-field" ref={fieldRef} onPointerDown={() => setKeyboardOpen(true)}>
              <ScrollbarTextarea
                value={text}
                placeholder="我要说几句"
                onChange={(event) => setText(clampToLimit(event.target.value))}
              />
              <div className="dp-write-review-count is-solo">
                <span className={isAtLimit ? "is-at-limit" : undefined}>{characterCount}</span>
                <span>/{characterLimit}</span>
              </div>
            </div>
          </div>
          </div>
          <div className="dp-write-review-submit">
            <ButtonSpecimen appearance="green" size="L" label="评论" state="default" onInspect={close} />
            <span className="dp-write-review-indicator" aria-hidden="true" />
          </div>
        </div>
        {keyboardOpen && (
          <img
            className="dp-write-review-keyboard"
            src={assetUrl(keyboard)}
            alt=""
            aria-hidden="true"
            draggable="false"
          />
        )}
      </div>
    </div>
  );
}

/* 屏数据里出现的每一个 type 都必须在这里登记；漏登记的块会在屏上静默消失。 */
const BANDS = {
  featureCard: FeatureCard,
  installHero: InstallHero,
  returningApps: ReturningApps,
  appGrid: AppGrid,
  appShelf: AppShelf,
  gridBanner: GridBanner,
  appRows: AppRows,
  appRowsThree: AppRowsThree,
  gridTab: GridTab,
  iconShelf: IconShelf,
  desktopWidgets: DesktopWidgets,
  privacyModes: PrivacyModes,
  profileHeader: ProfileHeader,
  listText: ListText,
  appInfoText: AppInfoText,
  downloadList: DownloadList,
  screenshotCarousel: ScreenshotCarousel,
  ratingSummary: RatingSummary,
  reviewFilters: ReviewFilters,
  reviewRows: ReviewRows,
  keyboard: Keyboard,
  sheet: Sheet,
  categoryPage: CategoryPage,
  chipsTab: ChipsTab,
  quickEntryRow: QuickEntryRow,
  statTiles: StatTiles,
  storageCard: StorageCard,
  storageUsage: StorageUsage,
  uninstallList: UninstallList,
  serviceGrid: ServiceGrid,
  wallpaperShelf: WallpaperShelf,
  minePair: MinePair,
  detailHeader: DetailHeader,
  detailHero: DetailHero,
  metaStats: MetaStats,
  hotSearch: HotSearch,
  rankingCards: RankingCards,
};


/* 嵌入屏：内容区整块交给独立做好的页面（目前是 band-demo/ 下的探索频道页面）。
   iframe 只在挂载时取一次 src（带 embed 与初始主题），之后切主题走 postMessage，
   不重载文档；容器宽变化时由嵌入页自己重新分档（1 / 3 / 7 栅格）。
   insets 是壳层在内容区上下让出的高度：嵌入页的视口恒等于整机（见 device-preview.css），
   因此这块留白要由嵌入页自己补，观感才与不嵌入时一致。
   嵌入页卡内展开时回一条 { agui: "topicOverlay", open }，外层据此把壳层淡出让位，
   覆盖层于是盖住顶栏搜索与底部导航；换画板 / 换屏时外层回一条 { agui: "closeTopic" }，
   让嵌入页先收起详情（覆盖层里的几何是绝对像素，换尺寸后不再成立）再排新尺寸。 */

/* 嵌入页入口的缓存键。band-demo 的入口文档名固定、分包名是构建哈希，而 dev server 的
   __BUILD_STAMP__ 只在启动时生成一次：band-demo 一旦重新构建（npm run build:band-demo、
   dev 里的监听构建都会重建 public/band-demo），同一个 iframe 地址仍可能命中浏览器里上一版的入口文档，
   里面引用的是已经被删掉的分包，表现就是探索频道整块空白。dev 下每次挂载都换一个键，
   保证取到的入口与磁盘上的最新产物一致；线上仍用构建版本号。 */
function embedCacheKey() {
  const stamp = typeof __BUILD_STAMP__ === "string" ? __BUILD_STAMP__ : "";
  if (import.meta.env?.DEV) {
    return `${stamp}-${Date.now().toString(36)}`;
  }
  return stamp;
}

/* 收尾留白取 token 的 px 值：嵌入页的底部内距由 iframe 自己补，
   宿主只能把「壳层高度 + 收尾距离」作为 insetBottom 传过去。
   SSR 阶段没有 document，返回 0；浏览器挂载后由效果按真实 token 再发一次。 */
function contentTailGapPx() {
  if (typeof document === "undefined") return 0;
  const value = getComputedStyle(document.documentElement).getPropertyValue(CONTENT_TAIL_GAP);
  return Math.max(0, Number.parseFloat(value) || 0);
}

function embedSrc(embed, theme, insets, cacheKey, frameKind) {
  const initial = theme === "dark" ? "dark" : "light";
  /* 首次加载就把壳层留白一起带上：只在挂载后 postMessage，嵌入页会先按 0 留白
     排一版，等消息到达才补上顶栏高度，切回探索时整块内容会先错位再回位。 */
  /* 顶栏 / 二级 Tab 的实际高度 + 探索首行上方的 8dp 内容间距：
     间距计入嵌入页自己的留白，iframe 元素本身不设内边距（见 device-preview.css）。 */
  const insetTop = Math.max(0, insets.top) + Math.max(0, insets.contentGap || 0);
  const insetBottom = Math.max(0, insets.bottom) + contentTailGapPx();
  /* v 只用来让每次发布拿到新的入口文档缓存键：band-demo 的入口文件名固定，
     旧缓存会引用已被替换掉的分包，表现就是探索频道整块空白。 */
  const version = cacheKey ? `&v=${cacheKey}` : "";
  /* dev 下 Vite 对 /band-demo/ 走 SPA 回退，返回的是站点首页（探索频道表现为空白），
     直连 index.html 才命中 public/band-demo；线上反过来，目录地址才会保留 ?embed=1。 */
  const target = import.meta.env?.DEV && embed.devSrc ? embed.devSrc : embed.src;
  return `${assetUrl(target)}?embed=1&frameKind=${frameKind || "phone"}&theme=${initial}&insetTop=${insetTop}&insetBottom=${insetBottom}${version}`;
}

function ScreenEmbed({
  embed,
  theme,
  insets,
  frameKind,
  onOverlay,
  onScroll,
  onReady,
  onOpenApp,
  onOpenEditor,
  resetKey,
  sharedApps,
}) {
  const frameRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  /* 嵌入页换主题 / 换画板后不会触发外层滚动，频道 Tab 的明暗要在这里主动通知外层重算：
     只改嵌入页内部的底色与文字色，外层看不到任何 scroll 事件。 */
  const readyRef = useRef(onReady);
  readyRef.current = onReady;
  /* 打开详情的回调随外层渲染变化，但消息监听不该跟着反复解绑：
     与 readyRef 同样存在 ref 里，监听只在挂载时建立一次。 */
  const openAppRef = useRef(onOpenApp);
  openAppRef.current = onOpenApp;
  /* 小编推荐卡的详情在站点里是「页面内的卡片」（二级屏），同样与浮窗层无关。 */
  const openEditorRef = useRef(onOpenEditor);
  openEditorRef.current = onOpenEditor;
  /* 探索频道与站点共用的应用池：名称 / 图标 / 封面 / 安装次数与大小全部同源。
     嵌入页挂载后会主动来要一次，这里同时保留一份最新值随宿主更新重发。 */
  const sharedAppsRef = useRef(sharedApps);
  sharedAppsRef.current = sharedApps;
  const syncTone = useCallback(() => {
    readyRef.current?.();
  }, []);
  const [src, setSrc] = useState(() => embedSrc(embed, theme, insets, embedCacheKey(), frameKind));
  /* 嵌入页「文档在、内容是空的」时的重载次数：入口命中旧缓存键、引用的分包已被构建替换时，
     换一个新的版本号再取一次，最多两次。 */
  const [reloads, setReloads] = useState(0);
  /* 自动重载用尽仍然空白：屏内给出可读的失败态，替掉「整块白屏、看不出发生了什么」。
     内容出现即清除，不影响正常路径。 */
  const [failed, setFailed] = useState(false);

  const post = useCallback((payload) => {
    frameRef.current?.contentWindow?.postMessage(payload, "*");
  }, []);

  /* 文档加载完成不等于内容渲染完成：入口若命中上一版缓存，分包已被删掉时 onLoad 照样触发，
     只是 iframe 里一片空白。同源时持续检查实际渲染出的节点，判定空白后换新的缓存键重载。
     两个坑：
     1. iframe 刚挂载时先有一次 about:blank 的 load 事件，这时读到的文档是空壳，
        必须等它导航到真实地址再判断，否则会把正常加载误判成空白并反复重载；
     2. 文档对象在导航后会被替换，不能在计时器里复用 effect 开始时抓到的旧引用。
     因此每次检查都重新取当前文档，并留出足够时间等嵌入页渲染出首屏节点。
     跨域读不到文档，就交给浏览器自己的缓存规则，不在这里误判。 */
  useEffect(() => {
    if (!loaded) return undefined;
    const POLL_INTERVAL = 500;
    const MAX_POLLS = 24;
    let cancelled = false;
    let polls = 0;
    let timer = 0;
    const schedule = () => {
      if (cancelled || timer) return;
      timer = setTimeout(check, POLL_INTERVAL);
    };
    const check = () => {
      timer = 0;
      if (cancelled) return;
      let doc = null;
      try {
        doc = frameRef.current?.contentDocument || null;
      } catch (error) {
        doc = null;
      }
      if (!doc) return;
      /* 仍在初始空文档上：继续等导航完成，不要在这里重载。 */
      let href = "";
      try {
        href = doc.location?.href || "";
      } catch (error) {
        /* 跨域时读 location 会抛 SecurityError：读不到就不判空白，
           否则每个 tick 都会把正常页面当成空的，最后反复重载。 */
        return;
      }
      if (!href || href === "about:blank" || doc.readyState === "loading") {
        polls += 1;
        if (polls < MAX_POLLS) schedule();
        return;
      }
      const hasNode = Boolean(doc.body && doc.body.children.length > 0);
      if (hasNode) {
        setFailed(false);
        return;
      }
      polls += 1;
      if (polls < MAX_POLLS) {
        schedule();
        return;
      }
      if (reloads >= 2) {
        setFailed(true);
        return;
      }
      setFailed(false);
      setLoaded(false);
      setReloads((count) => count + 1);
      setSrc(embedSrc(embed, theme, insets, embedCacheKey()));
    };
    schedule();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [loaded, reloads, embed, theme, insets]);

  const retry = useCallback(() => {
    setFailed(false);
    setLoaded(false);
    setReloads(0);
    setSrc(embedSrc(embed, theme, insets, embedCacheKey()));
  }, [embed, theme, insets]);

  useEffect(() => {
    post({ theme: theme === "dark" ? "dark" : "light" });
    if (!loaded) return undefined;
    /* 主题消息到达后嵌入页还要重渲染一帧：隔两帧再取一次，取到的是切换后的实色底。
       再补一次延时兜底，避免首帧字体尚未加载完时读到旧的文字色。 */
    const raf = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame(() => requestAnimationFrame(syncTone))
      : 0;
    const timer = setTimeout(syncTone, 160);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [post, theme, loaded, syncTone]);

  useEffect(() => {
    post({
      agui: "insets",
      top: Math.max(0, insets.top) + Math.max(0, insets.contentGap || 0),
      bottom: Math.max(0, insets.bottom) + contentTailGapPx(),
    });
    if (!loaded) return undefined;
    /* 换画板后嵌入页按新高度重排，同一条消息触发的 scrollState 会晚一帧到达。 */
    const raf = typeof requestAnimationFrame === "function"
      ? requestAnimationFrame(() => requestAnimationFrame(syncTone))
      : 0;
    const timer = setTimeout(syncTone, 320);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      clearTimeout(timer);
    };
  }, [post, insets, loaded, syncTone]);

  useEffect(() => {
    if (!loaded) return;
    post({ agui: "closeTopic" });
  }, [post, loaded, resetKey]);

  /* 应用池到达 / 变化时重发一次：先于嵌入页挂载的推送也不能丢。 */
  useEffect(() => {
    if (!loaded) return;
    post({ agui: "appPool", apps: sharedApps || [] });
  }, [post, loaded, sharedApps]);

  useEffect(() => {
    const onMessage = (event) => {
      if (event.source !== frameRef.current?.contentWindow) return;
      const data = event.data;
      if (!data || typeof data !== "object") return;
      /* 嵌入页自己承担滚动（iframe 视口恒等于整机），滚动状态回传外层：
         外层据此决定顶部 ScrollOverlay 的渐显进度，壳层遮罩因此与不嵌入时同参。 */
      if (data.agui === "scrollState") {
        onScroll?.({
          scrollTop: Math.max(0, Number(data.scrollTop) || 0),
          scrolled: Boolean(data.scrolled),
          more: Boolean(data.more),
          atEnd: Boolean(data.atEnd),
        });
        return;
      }
      /* 嵌入页的应用 / 游戏 / 快应用卡不再铺整页详情截图，改为请求外层站点
         打开自己的详情屏（detail-info）；应用名与图标由外层应用池补齐。 */
      if (data.agui === "openApp") {
        openAppRef.current?.(data.app);
        return;
      }
      /* 嵌入页主动索取应用池：探索频道的卡面与二级页用同一份素材与数据。 */
      if (data.agui === "requestAppPool") {
        post({ agui: "appPool", apps: sharedAppsRef.current || [] });
        return;
      }
      /* 小编推荐单 / 多应用：嵌入页先把卡型交给外层，由外层屏栈打开二级详情页；
         只有外层不存在（独立打开 demo）时嵌入页才走自己的整卡浮窗。 */
      if (data.agui === "openEditor") {
        openEditorRef.current?.(
          data.scheme === "editor-single" ? "editor-single" : "editor-multi",
          data.detail,
        );
        return;
      }
      if (data.agui !== "topicOverlay") return;
      onOverlay?.(Boolean(data.open));
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [onOverlay, onScroll, post]);

  return (
    <>
      <iframe
        ref={frameRef}
        className="dp-embed"
        data-embed-src={assetUrl(embed.src)}
        title={embed.title}
        src={src}
        loading="eager"
        onLoad={() => {
          /* 首次挂载时 iframe 先以 about:blank 触发一次 load，这不是嵌入页就绪。
             此时标记 loaded 会让主题 / 留白消息发进空文档，真实导航完成后也不会重发。 */
          let href = "";
          try {
            href = frameRef.current?.contentDocument?.location?.href || "";
          } catch (error) {
            href = "";
          }
          if (href === "about:blank") return;
          setLoaded(true);
          syncTone();
        }}
      />
      {failed && (
        <div className="dp-embed-failed" role="alert">
          <p className="dp-embed-failed-title">{embed.title}加载失败</p>
          <p className="dp-embed-failed-desc">
            嵌入页没有返回内容，可能是构建产物未同步。重新加载会取最新一份。
          </p>
          <button type="button" className="dp-embed-failed-retry" onClick={retry}>
            重新加载
          </button>
        </div>
      )}
    </>
  );
}

/* 频道 Tab 压在什么底色上：封面卡一律铺满图片、叠一层白字，
   拿文字色反推背景会把亮黄 / 亮蓝封面也当成深色，
   这里改为取命中点附近那一小块图片像素算平均亮度，再决定字体明暗。
   坐标要从宿主视口换算进 iframe 自己的视口（真机画板整体带等比缩放）。
   跨域嵌入读不到内容，返回 null 交回页面主题。 */
function colorChannels(value) {
  const match = /rgba?\(([^)]+)\)/.exec(value || "");
  if (!match) return null;
  const parts = match[1].split(/[\s,/]+/).filter(Boolean).map(Number);
  if (parts.length < 3 || parts.slice(0, 3).some((part) => Number.isNaN(part))) return null;
  return parts;
}

/* 相对亮度（WCAG）：先把 sRGB 通道线性化，再按人眼敏感度加权。
   用它算「黑字 / 白字」的对比度，而不是直接取 RGB 平均值。 */
function relativeLuminance(red, green, blue) {
  const channel = (value) => {
    const unit = Math.min(1, Math.max(0, value / 255));
    return unit <= 0.03928 ? unit / 12.92 : ((unit + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(red) + 0.7152 * channel(green) + 0.0722 * channel(blue);
}

/* 文字色切换只看对比度：页面主题的近黑字 / 近白字先算一遍，
   对比度够（≥ 4.5）就保持主题色；不够才换成另一种，取两者里更高的那个。
   这样亮色封面（比如浅蓝、浅粉）不会因为「不够白」被误判成深色底。 */
const MIN_TEXT_CONTRAST = 4.5;

function toneForLuminance(luminance, theme) {
  if (luminance == null) return null;
  /* 近黑字的对比度 = (L + .05) / .05，近白字 = 1.05 / (L + .05)。 */
  const contrastForDarkText = (luminance + 0.05) / 0.05;
  const contrastForLightText = 1.05 / (luminance + 0.05);
  const themeIsDark = theme === "dark";
  const currentContrast = themeIsDark ? contrastForLightText : contrastForDarkText;
  if (currentContrast >= MIN_TEXT_CONTRAST) return theme;
  const oppositeContrast = themeIsDark ? contrastForDarkText : contrastForLightText;
  if (oppositeContrast <= currentContrast) return theme;
  return themeIsDark ? "light" : "dark";
}

/* 半透明底色要压到下一层上再算亮度：排行卡的底色是 rgba(255,255,255,.12)，
   单看这一层会得到「白」，实际在深色页面底色上是一块接近黑的卡面。 */
function surfaceBrightness(doc, node) {
  const view = doc.defaultView;
  const layers = [];
  for (let surface = node; surface; surface = surface.parentElement) {
    const style = view.getComputedStyle(surface);
    const channels = colorChannels(style.backgroundColor);
    if (channels) {
      const alpha = channels.length < 4 ? 1 : Math.min(1, Math.max(0, channels[3]));
      if (alpha > 0.01) {
        layers.push([channels[0], channels[1], channels[2], alpha]);
        if (alpha >= 0.99) break;
      }
    }
    if (surface === doc.documentElement) break;
  }
  if (!layers.length) return null;
  let out = [255, 255, 255, 1];
  for (let index = layers.length - 1; index >= 0; index -= 1) {
    const [red, green, blue, alpha] = layers[index];
    const merged = alpha + out[3] * (1 - alpha);
    if (merged <= 0) continue;
    out = [
      (red * alpha + out[0] * out[3] * (1 - alpha)) / merged,
      (green * alpha + out[1] * out[3] * (1 - alpha)) / merged,
      (blue * alpha + out[2] * out[3] * (1 - alpha)) / merged,
      merged,
    ];
  }
  return relativeLuminance(out[0], out[1], out[2]);
}

/* 图片明暗采样缓存：同一张图、同一段纵向位置只算一次。
   采样完成后再通知屏重新识别一次，滚动过程中不会因为等待解码而停在上一状态。 */
const coverToneCache = new Map();
const coverTonePending = new Set();
const coverToneListeners = new Set();

function notifyCoverTone() {
  for (const listener of coverToneListeners) listener();
}

/* 卡片底部文字区压着一层黑色渐变遮罩（沉浸卡 / 小编推荐卡）：
   原图那一块可能很亮，但屏幕上看到的是压暗后的颜色，采样时要一起算进去。
   遮罩高度与不透明度来自 CSS 的两层渐变（0 → 50%，单卡 0 → 80%）。 */
function coverScrimAlpha(node, y) {
  const card = node.closest?.(".card-group-immersive, .card-group-editor-single, .card-group-editor-multi");
  if (!card) return 0;
  const gradient = card.querySelector(".card-group-immersive-gradient, .card-group-editor-gradient");
  if (!gradient) return 0;
  const rect = gradient.getBoundingClientRect();
  if (rect.height <= 0 || y < rect.top || y > rect.bottom) return 0;
  const max = gradient.classList.contains("is-single") ? 0.8 : 0.5;
  return max * ((y - rect.top) / rect.height);
}

function sampleCoverTone(image, clientX, clientY, scrim = 0) {
  const src = image.currentSrc || image.src;
  if (!src) return null;
  const rect = image.getBoundingClientRect();
  if (rect.width < 40 || rect.height < 40) return null;
  if (clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom) {
    return null;
  }
  const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
  const across = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
  /* 纵向按 24 档量化：滚动时同一张封面只解码有限次。 */
  const key = `${src}|${Math.round(ratio * 24)}|${Math.round(across * 12)}|${Math.round(scrim * 20)}|${Math.round(rect.width)}x${Math.round(rect.height)}`;
  if (coverToneCache.has(key)) return coverToneCache.get(key);
  if (coverTonePending.has(key)) return "pending";
  coverTonePending.add(key);
  const probe = new Image();
  const finish = (tone) => {
    coverTonePending.delete(key);
    if (tone == null) return;
    coverToneCache.set(key, tone);
    notifyCoverTone();
  };
  probe.crossOrigin = "anonymous";
  probe.onerror = () => finish(null);
  probe.onload = () => {
    try {
      const naturalWidth = probe.naturalWidth || probe.width;
      const naturalHeight = probe.naturalHeight || probe.height;
      if (!naturalWidth || !naturalHeight) return finish(null);
      /* object-fit: cover：先把命中点换算回原图坐标，再取它附近的一条横带。 */
      const scale = Math.max(rect.width / naturalWidth, rect.height / naturalHeight);
      const offsetX = (naturalWidth * scale - rect.width) / 2;
      const offsetY = (naturalHeight * scale - rect.height) / 2;
      const sourceX = (clientX - rect.left + offsetX) / scale;
      const sourceY = (clientY - rect.top + offsetY) / scale;
      const stripWidth = Math.max(8, Math.min(naturalWidth, 64));
      const stripHeight = Math.max(2, Math.min(naturalHeight, 16));
      const sx = Math.min(Math.max(0, sourceX - stripWidth / 2), naturalWidth - stripWidth);
      const sy = Math.min(Math.max(0, sourceY - stripHeight / 2), naturalHeight - stripHeight);
      const canvas = document.createElement("canvas");
      canvas.width = 16;
      canvas.height = 4;
      const context = canvas.getContext("2d", { willReadFrequently: true });
      if (!context) return finish(null);
      context.drawImage(probe, sx, sy, stripWidth, stripHeight, 0, 0, 16, 4);
      const { data } = context.getImageData(0, 0, 16, 4);
      let red = 0;
      let green = 0;
      let blue = 0;
      let count = 0;
      for (let index = 0; index < data.length; index += 4) {
        if (data[index + 3] < 16) continue;
        red += data[index];
        green += data[index + 1];
        blue += data[index + 2];
        count += 1;
      }
      if (!count) return finish(null);
      /* 卡片底部渐变压黑：先把采样色按遮罩比例压暗，再算亮度。 */
      const shade = 1 - scrim;
      finish(relativeLuminance((red / count) * shade, (green / count) * shade, (blue / count) * shade));
    } catch {
      /* 跨域图片会污染 canvas：交回页面主题兜底。 */
      finish(null);
    }
  };
  probe.src = src;
  return "pending";
}

/* 命中点背后真正铺满的那张封面：只认盖住该点、且面积够大的图，
   避免把卡片里的应用图标也当成背景。 */
function coverImageAt(node, x, y) {
  let container = node;
  for (let depth = 0; container && depth < 5; depth += 1, container = container.parentElement) {
    if (container.nodeType !== 1) continue;
    for (const image of container.querySelectorAll("img")) {
      const rect = image.getBoundingClientRect();
      if (rect.width < 80 || rect.height < 80) continue;
      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) continue;
      return image;
    }
  }
  return null;
}

/* 返回 dark / light / pending / null。
   pending 表示封面还没采样完，调用方先保持当前字体色，避免中间闪一帧。 */
function surfaceToneAt(doc, node, x, y, theme) {
  const cover = coverImageAt(node, x, y);
  if (cover) {
    const sampled = sampleCoverTone(cover, x, y, coverScrimAlpha(node, y));
    return sampled === "pending" ? sampled : toneForLuminance(sampled, theme);
  }
  const brightness = surfaceBrightness(doc, node);
  return toneForLuminance(brightness, theme);
}

function readEmbeddedTone(iframe, x, y, theme) {
  let doc;
  try {
    doc = iframe.contentDocument;
  } catch {
    return null;
  }
  if (!doc || typeof doc.elementsFromPoint !== "function") return null;
  const rect = iframe.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const innerX = (x - rect.left) * (iframe.clientWidth / rect.width);
  const innerY = (y - rect.top) * (iframe.clientHeight / rect.height);
  for (const node of doc.elementsFromPoint(innerX, innerY)) {
    if (!node || node.nodeType !== 1) continue;
    const tone = surfaceToneAt(doc, node, innerX, innerY, theme);
    if (tone === "pending") return null;
    if (tone) return tone;
  }
  return null;
}

/* ---------- 屏 ---------- */

/* 精选 / 推荐频道小编卡：页面内缩放浮层。
   与探索频道共用同一套内容（EditorDetailCard）、尺寸、遮罩和动画时长。 */
function EditorDetailFloat({ scheme, hero, blocks, frame, onClose, onOpenApp }) {
  const rootRef = useRef(null);
  const cardRef = useRef(null);
  /* 浮层整层渐隐与其它弹层同一出口：退场 exit 250ms 后再卸载。 */
  const { closing, close } = useExitTransition(onClose);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return undefined;
    const pad = frame.kind === "pad";
    const target = {
      top: pad ? 30 : 0,
      left: pad ? Math.round((frame.width - frame.width * (frame.width > frame.height ? 0.5 : 0.7)) / 2) : 0,
      width: pad ? Math.round(frame.width * (frame.width > frame.height ? 0.5 : 0.7)) : frame.width,
      height: pad ? Math.round(frame.height * 0.9) : frame.height,
    };
    Object.assign(card.style, {
      top: `${target.top}px`,
      left: `${target.left}px`,
      width: `${target.width}px`,
      height: `${target.height}px`,
    });
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return undefined;
    }
    const anim = card.animate(
      [
        { opacity: 0, transform: "scale(.96)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      { duration: MOTION.base.duration, easing: MOTION.base.easing, fill: "both" },
    );
    anim.onfinish = () => anim.cancel();
    return () => anim.cancel();
  }, [frame.id]);

  return (
    <div
      className="dp-editor-float"
      ref={rootRef}
      data-frame-kind={frame.kind}
      data-closing={closing ? "true" : "false"}
    >
      <div className="dp-editor-float-backdrop" onClick={close} aria-hidden="true" />
      <div className="dp-editor-float-card" ref={cardRef}>
        <EditorDetailCard
          scheme={scheme}
          blocks={blocks}
          hero={hero}
          presentation="float"
          appType={hero?.appType || "应用"}
          onOpenApp={onOpenApp}
          frameKind={frame.kind === "pad" ? frame.id : "phone"}
          onClose={close}
          /* 浮层的顶部栏统一由这一层给：Pad 是 30dp 内距的 V05，Phone 是 16dp。 */
          topActions={false}
        />
        {/* TitleBarSecondary · V05（外链 + 关闭）浮在卡片顶部：
            Phone 距顶 16dp，Pad 距上 / 右各 30dp。 */}
        <div
          className="dp-editor-float-titlebar"
          data-kind={frame.kind === "pad" ? "pad" : "phone"}
        >
          <ShellTitleBar
            variant="topic"
            kind={frame.kind === "pad" ? "pad" : "phone"}
            onBack={close}
          />
        </div>
      </div>
    </div>
  );
}

function DetailNotice({ layerRef, frameId, theme, onClose }) {
  const overlayRef = useRef(null);
  useSafeLayoutEffect(() => {
    const overlay = overlayRef.current;
    const layer = layerRef.current;
    const titleBar = layer?.querySelector(':scope > .dp-frame > [data-slot="titleBar"]');
    const more = titleBar?.querySelector('button[aria-label="更多"]');
    if (!more) return undefined;
    const measure = () => {
      const bounds = overlay.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      const button = more.getBoundingClientRect();
      const scaleX = bounds.width / overlay.clientWidth;
      const scaleY = bounds.height / overlay.clientHeight;
      overlay.style.setProperty("--dp-notice-x", `${((button.left + button.right) / 2 - bounds.left) / scaleX}px`);
      overlay.style.setProperty("--dp-notice-y", `${((button.top + button.bottom) / 2 - bounds.top) / scaleY}px`);
      overlay.style.setProperty("--dp-notice-radius", `${Math.max(button.width / scaleX, button.height / scaleY) / 2}px`);
      overlay.style.setProperty("--dp-notice-bottom", `${(button.bottom - bounds.top) / scaleY}px`);
      overlay.style.setProperty("--dp-notice-right", `${Math.max(0, (bounds.right - button.right) / scaleX)}px`);
    };
    measure();
    const observer = new ResizeObserver(measure);
    [overlay, titleBar, more].forEach((element) => observer.observe(element));
    layer.addEventListener("animationend", measure);
    return () => {
      observer.disconnect();
      layer.removeEventListener("animationend", measure);
    };
  }, [frameId, layerRef]);
  useEffect(() => {
    overlayRef.current.querySelector("button")?.focus({ preventScroll: true });
    const handleKey = (event) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);
  return (
    <div ref={overlayRef} className="dp-detail-notice" data-theme={theme} role="dialog" aria-label="新功能提醒"
      style={{ "--dp-notice-width": `${DETAIL_NOTICE_WIDTH}px` }}>
      <img className="dp-detail-notice-line" src={assetUrl("/device-preview/detail-notice-line.svg")} alt="" />
      <div className="dp-detail-notice-card">
        <div className="dp-detail-notice-copy">
          <strong>搬家了</strong>
          <span>收藏、分享、意见反馈搬到这里了</span>
        </div>
        <div className="dp-detail-notice-actions">
          <ButtonSpecimen size="M" label="知道了" onInspect={onClose} />
        </div>
      </div>
    </div>
  );
}

export function DeviceScreen({
  resourceFeedback = null,
  screen,
  frameId = "phone",
  /* 主从分屏的两栏不是完整画板：宽度由分栏规则给出，但组件版式仍分别按
     Compact / Pad Standard 渲染。只覆盖画板尺寸与 id，不改屏数据。 */
  frameOverride = null,
  pool = {},
  theme = "light",
  interactive = false,
  actions,
  search,
  editorHero,
  active = true,
  memory,
  mineBranch = 0,
  mineShelfFailures,
  onRetryMineShelf,
  downloadBranch = 0,
  downloadSession,
  ignoredUpdateSession,
  updateSession,
  uninstallInitialFilter = 0,
  uninstallEmpty = false,
  uninstallEmptyFilter = uninstallEmpty ? 1 : null,
  historyEmpty = false,
  detailNoticeOpen = false,
  liveLinkPreview = false,
  appInfoPreview,
  giftSession,
  giftPreview = false,
  previewPopup,
  onClosePreviewPopup,
  /* 一级导航切换时由外层递增，用来在「同一屏复用」时也重播内容进入动画。 */
  enterToken = 0,
}) {
  const baseFrame = FRAMES.find((item) => item.id === frameId) || FRAMES[0];
  const frame = frameOverride ? { ...baseFrame, ...frameOverride } : baseFrame;
  const shell = screen.shell || {};
  const startupPreview = STARTUP_PREVIEWS.includes(screen.id);
  /* Pad 横屏搜索浮窗的输入态由外层持有：editable 时搜索字段换成真实 input，
     焦点（含闪烁光标）与输入法都由同一个 active 状态驱动。 */
  const searchInput = screen.id === "search" && search?.editable ? search : null;
  /* 搜索页：输入框为空时是搜索前（热搜），一旦有输入立刻切到搜索中（联想列表）。
     搜索结果页不进入这个分支，仍按屏数据的整宽应用行平铺。 */
  const searchTyping = Boolean(searchInput && String(search?.query || "").trim());
  /* 顶栏搜索框显示的实际词：搜索页读输入值，结果页读提交值；没有 search 时仍用屏数据默认值。 */
  const titleQuery = search?.query ?? shell.titleBar?.query;
  /* 搜索页的键盘用「写评论」截图，从底部滑入；其他屏仍走原来的降级键盘。
     键盘开合独立于输入态：点搜索框弹出，点「键盘 + 浮窗之外的热区」收起；
     收起后输入框仍是 344 的输入态，可继续输入。 */
  const showSearchKeyboard = Boolean(
    searchInput?.active && searchInput?.keyboard !== false && screen.id === "search" && active !== false,
  );
  const showKeyboard = Boolean(
    shell.keyboard || (searchInput?.active && !showSearchKeyboard && screen.id !== "search"),
  );
  /* 整屏列数：屏数据可以按画板覆盖（探索页这类卡片瀑布），否则用 layout-rules.js 的默认值。 */
  const cols = screen.columns?.[frame.id] || FRAME_COLUMNS[frame.id] || 1;
  /* 这一屏是否整块嵌入外部页面（屏数据只写 id，产物路径在 layout-rules.js 的 EMBEDS）。 */
  const embed = screen.embed ? EMBEDS[screen.embed] : null;
  const [nav, setNav] = useState(screen.nav || "home");
  const [tab, setTab] = useState(shell.tabs?.active ?? 0);
  /* 精选 / 推荐频道的小编卡：页面内缩放浮层，与探索频道同一套。 */
  const [editorFloat, setEditorFloat] = useState(null);

  /* 浮层属于当前画板，切画板时不能把上一端的开合状态带过去。 */
  useEffect(() => {
    setEditorFloat(null);
  }, [frame.id]);

  const [uninstallFilter, setUninstallFilter] = useState(uninstallEmptyFilter ?? uninstallInitialFilter);
  const [uninstallSelectedKeys, setUninstallSelectedKeys] = useState(() => new Set());

  const [uninstalledKeys, setUninstalledKeys] = useState(() => new Set());
  const [pendingUninstall, setPendingUninstall] = useState(null);
  const [uninstallResult, setUninstallResult] = useState(null);
  const finishUninstall = (removed) => {
    setUninstalledKeys((keys) => new Set([...keys, ...removed]));
    setUninstallSelectedKeys(new Set());
    setUninstallResult({ count: removed.length });
  };
  useEffect(() => {
    if (!pendingUninstall) return;
    const timer = setTimeout(() => {
      setPendingUninstall(null);
      if (previewPopup?.id === "confirm-uninstall") {
        setUninstallSelectedKeys(new Set());
        setUninstallResult({ count: pendingUninstall.length });
        onClosePreviewPopup();
        return;
      }
      finishUninstall(pendingUninstall);
    }, 1000);
    return () => clearTimeout(timer);
  }, [pendingUninstall, previewPopup, onClosePreviewPopup]);
  useEffect(() => {
    if (!uninstallResult) return;
    const timer = setTimeout(() => setUninstallResult(null), 2200);
    return () => clearTimeout(timer);
  }, [uninstallResult]);

  /* 卸载管理应用列表与筛选数据：直接在此同步计算 */
  const uninstallAppsRaw = useMemo(() => {
    if (screen.id !== "uninstall") return [];
    return uninstallEmptyFilter === 0 ? [] : (pool.app || []).slice(0, 12);
  }, [screen.id, pool, uninstallEmptyFilter]);

  const uninstallCandidates = useMemo(() => {
    if (screen.id !== "uninstall" || uninstallAppsRaw.length === 0) return [];
    if (uninstallFilter === 1) {
      return unusedAppCandidates(uninstallAppsRaw);
    }
    if (uninstallFilter === 2) {
      const gbSizes = [2.4, 1.8];
      return uninstallAppsRaw.slice(0, 2).map((app, i) => ({
        ...app,
        __sizeMb: Math.round(gbSizes[i] * 1024),
        __customSize: gbSizes[i] + " GB",
        __customDays: [5, 12][i] + "天前",
      }));
    }
    return uninstallAppsRaw.map((app, i) => {
      const mb = (String(app.appId || app.name || "").length * 17 + i * 13) % 120 + 40;
      return {
        ...app,
        __sizeMb: mb,
        __customSize: mb + "M",
        __customDays: (i * 2 + 1) + "天前",
      };
    });
  }, [screen.id, uninstallAppsRaw, uninstallFilter]);

  const currentUninstallItems = uninstallEmptyFilter === uninstallFilter ? [] : uninstallCandidates.filter((app) => !uninstalledKeys.has(updateAppKey(app)));
  const uninstallListEmpty = screen.id === "uninstall" && currentUninstallItems.length === 0;
  const remainingUninstallApps = uninstallAppsRaw.filter((app) => !uninstalledKeys.has(updateAppKey(app)));
  const uninstallFilterEntries = ["全部", ...[
    ["不常用", uninstallEmptyFilter === 1 ? 0 : unusedAppCandidates(uninstallAppsRaw).filter((app) => remainingUninstallApps.some((candidate) => updateAppKey(candidate) === updateAppKey(app))).length],
    ["占用超过 1GB", uninstallEmptyFilter === 2 ? 0 : remainingUninstallApps.filter((app) => uninstallAppsRaw.slice(0, 2).some((candidate) => updateAppKey(candidate) === updateAppKey(app))).length],
  ].map(([label, count]) => count > 0 ? `${label}（${count}）` : label)];

  const applyUninstallFilter = (index) => {
    setUninstallFilter(index);
    if (index === 1) {
      /* 不常用：默认全选该标签对应的 3 个应用 */
      const keys = uninstallAppsRaw.slice(3, 6).map((a) => a.appId || a.bundleId || a.name);
      setUninstallSelectedKeys(new Set(keys));
    } else if (index === 2) {
      /* 占用超过 1GB：默认全选该标签对应的 2 个应用 */
      const keys = uninstallAppsRaw.slice(0, 2).map((a) => a.appId || a.bundleId || a.name);
      setUninstallSelectedKeys(new Set(keys));
    } else {
      /* 全部标签：默认不预选 */
      setUninstallSelectedKeys(new Set());
    }
  };

  const handleUninstallFilterChange = (index) => applyUninstallFilter(index);

  useEffect(() => {
    if (screen.id === "uninstall") applyUninstallFilter(uninstallEmptyFilter ?? uninstallInitialFilter);
  }, [screen.id, uninstallInitialFilter, uninstallEmptyFilter]);

  const handleToggleUninstallKey = (key) => {
    setUninstallSelectedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  /* 同步计算选中数量和总大小 */
  const uninstallSelectionStats = useMemo(() => {
    if (screen.id !== "uninstall") return { count: 0, totalMb: 0 };
    const selectedItems = currentUninstallItems.filter((item) =>
      uninstallSelectedKeys.has(item.appId || item.bundleId || item.name)
    );
    const totalMb = selectedItems.reduce((acc, cur) => acc + (cur.__sizeMb || 0), 0);
    return { count: selectedItems.length, totalMb };
  }, [screen.id, currentUninstallItems, uninstallSelectedKeys]);
    /* 空间管理二次确认弹窗状态（Figma 5404:187457 Phone / 5738:91273 Pad） */
  const [localUninstallModalOpen, setUninstallModalOpen] = useState(false);
  useEffect(() => {
    if (previewPopup?.id !== "confirm-uninstall") return;
    setUninstallSelectedKeys(new Set(uninstallCandidates.slice(0, 3).map((app) => app.appId || app.bundleId || app.name)));
  }, [previewPopup?.id, uninstallCandidates]);
  const uninstallModalOpen = localUninstallModalOpen || previewPopup?.id === "confirm-uninstall";
  const uninstallLoading = Boolean(pendingUninstall);
  /* 卸载确认弹窗的退场：取消 / 点遮罩播完 exit 才真正关闭。 */
  const closeUninstallModal = useExitTransition(previewPopup ? onClosePreviewPopup : () => setUninstallModalOpen(false));
  const [modalDontRecoverChecked, setModalDontRecoverChecked] = useState(false);
  /* 下载管理（Phone 端）删除确认弹窗与任务状态 */
  const [localDownloadIndexes, setLocalDownloadIndexes] = useState([0]);
  const downloadTaskIndexes = downloadSession?.indexes ?? localDownloadIndexes;
  const setDownloadTaskIndexes = downloadSession?.setIndexes ?? setLocalDownloadIndexes;
  const [downloadDeleteIndex, setDownloadDeleteIndex] = useState(null);
  const downloadHasTask = downloadTaskIndexes.length > 0;
  const [localDownloadPaused, setLocalDownloadPaused] = useState(false);
  const downloadPaused = downloadSession?.paused ?? localDownloadPaused;
  const setDownloadPaused = downloadSession?.setPaused ?? setLocalDownloadPaused;
  const [localIgnoredUpdates, setLocalIgnoredUpdates] = useState([]);
  const sampleUpdate = pool.app?.[0];
  const ignoredUpdates = ignoredUpdateSession?.apps ?? localIgnoredUpdates;
  const setIgnoredUpdates = ignoredUpdateSession?.setApps ?? setLocalIgnoredUpdates;
  const [updateBatch, setUpdateBatch] = useState({ signal: 0, ignored: null });
  const [updatesPaused, setUpdatesPaused] = useState(false);
  // 偏好变化后旧的批量命令失效，取消忽略不会自动启动恢复的应用。
  const updateStartSignal = updateBatch.ignored === ignoredUpdates ? updateBatch.signal : 0;
  const setUpdateStartSignal = (value) => setUpdateBatch((prev) => ({
    signal: typeof value === "function" ? value(prev.signal) : value,
    ignored: ignoredUpdates,
  }));
  const [localUpdateDetail, setUpdateDetail] = useState(null);
  const previewUpdateDetail = previewPopup?.id === "update-detail";
  const updateDetail = previewUpdateDetail ? { app: sampleUpdate || { name: "应用商店" } } : localUpdateDetail;
  const closeUpdateDetail = previewUpdateDetail ? onClosePreviewPopup : () => setUpdateDetail(null);
  /* 更新详情的退场：Pad 居中卡片按 Dialog 收起后再退出。 */
  const updateDetailExit = useExitTransition(closeUpdateDetail);
  useEffect(() => { setUpdateStartSignal(0); setUpdateDetail(null); }, [mineBranch]);
  useEffect(() => {
    if (screen.id !== "updates") setUpdatesPaused(false);
  }, [screen.id]);
  const ignoreUpdate = (app) => {
    setIgnoredUpdates((prev) => prev.some((item) => sameUpdateVersion(item, app)) ? prev : [...prev, app]);
    /* 先播退场再卸载，与点关闭按钮同一出口。 */
    updateDetailExit.close();
  };
  const restoreUpdate = (app) => {
    setIgnoredUpdates((prev) => prev.filter((item) => !sameUpdateVersion(item, app)));
    updateDetailExit.close();
  };
  useEffect(() => {
    if (!localUpdateDetail || !active) return;
    const close = (event) => { if (event.key === "Escape") updateDetailExit.close(); };
    const previous = document.activeElement;
    document.addEventListener("keydown", close);
    return () => { document.removeEventListener("keydown", close); previous?.focus?.(); };
  }, [localUpdateDetail, active, updateDetailExit.close]);
  const isPhoneDownloads = screen.id === "downloads" && frame.kind === "phone";
  const isPadDownloads = screen.id === "downloads" && frame.kind === "pad";
  const [localPadPaused, setLocalPadPaused] = useState({});
  const padPausedTasks = downloadSession?.padPaused ?? localPadPaused;
  const setPadPausedTasks = downloadSession?.setPadPaused ?? setLocalPadPaused;

  // 对齐 Figma 5759:180289 下载管理页各段落专属数据
  const downloadsPool = useMemo(() => {
    if (!["downloads", "updates", "ignored-updates"].includes(screen.id)) return pool;
    const all = pool?.app || [];
    const findByName = (keyword) => all.find((a) => (a.name || "").includes(keyword));

    const wechat = { ...findByName("微信"), name: "微信", iconUrl: assetUrl("/device-preview/downloads/wechat.png") };
    const alipay = { ...findByName("支付宝"), name: "支付宝", iconUrl: assetUrl("/device-preview/downloads/alipay.png") };
    const taobao = { ...findByName("淘宝"), name: "淘宝", iconUrl: assetUrl("/device-preview/downloads/taobao.png") };
    const douyin = { ...findByName("抖音"), name: "抖音", iconUrl: assetUrl("/device-preview/downloads/douyin.png") };

    const meituan = { ...findByName("美团"), name: "美团", iconUrl: assetUrl("/device-preview/downloads/meituan.png") };
    const gaode = { ...findByName("高德地图"), name: "高德地图", iconUrl: assetUrl("/device-preview/downloads/gaode.png") };
    const jingdong = { ...findByName("京东"), name: "京东", iconUrl: assetUrl("/device-preview/downloads/jingdong.png") };
    const qqmusic = { ...findByName("QQ音乐"), name: "QQ音乐", iconUrl: assetUrl("/device-preview/downloads/qqmusic.png") };
    const bili = { ...findByName("哔哩哔哩"), name: "哔哩哔哩", iconUrl: assetUrl("/device-preview/downloads/bilibili.png") };
    const zhihu = { ...findByName("知乎"), name: "知乎", iconUrl: assetUrl("/device-preview/downloads/zhihu.png") };

    // 附带 Figma 专属文案与标签
    const meituanDecorated = {
      ...meituan,
      name: "美团",
      tagline: "吃喝玩乐，一站安排",
      description: "吃喝玩乐，一站安排",
      tags: [
        { label: "50%用户在用", hot: false },
        { label: "本周飙升", hot: true }
      ]
    };
    const gaodeDecorated = {
      ...gaode,
      name: "高德地图",
      tagline: "精准导航，轻松出行",
      description: "精准导航，轻松出行"
    };
    const jingdongDecorated = {
      ...jingdong,
      name: "京东",
      tagline: "品质好物，便捷到家",
      description: "品质好物，便捷到家"
    };
    const qqmusicDecorated = {
      ...qqmusic,
      name: "QQ音乐",
      tagline: "随心畅听，发现好歌",
      description: "随心畅听，发现好歌"
    };
    const biliDecorated = {
      ...bili,
      name: "哔哩哔哩",
      tagline: "兴趣视频，精彩相伴",
      description: "兴趣视频，精彩相伴"
    };
    const zhihuDecorated = {
      ...zhihu,
      name: "知乎",
      tagline: "分享知识，寻找答案",
      description: "分享知识，寻找答案"
    };

    return {
      ...pool,
      app: [
        // 供下载任务用
        { ...findByName("小红书"), name: "小红书", iconUrl: assetUrl("/device-preview/downloads/xiaohongshu.png") },
        // 供猜你喜欢 4 个应用
        { ...wechat, name: "微信" },
        { ...alipay, name: "支付宝" },
        { ...taobao, name: "淘宝" },
        { ...douyin, name: "抖音" },
        // 供热门下载 6 个应用（三行组 2 列）
        meituanDecorated,
        gaodeDecorated,
        jingdongDecorated,
        qqmusicDecorated,
        biliDecorated,
        zhihuDecorated,
        { ...findByName("腾讯视频"), name: "腾讯视频", iconUrl: assetUrl("/device-preview/downloads/tencent.png") }
      ]
    };
  }, [screen.id, pool]);

  const [localDownloadDeleteModalOpen, setDownloadDeleteModalOpen] = useState(false);
  const downloadDeleteModalOpen = localDownloadDeleteModalOpen || previewPopup?.id === "delete-download";
  const downloadDeleteExit = useExitTransition(previewPopup ? onClosePreviewPopup : () => setDownloadDeleteModalOpen(false));
  const closeDownloadDelete = downloadDeleteExit.close;
  useEffect(() => {
    if (!isPhoneDownloads && !isPadDownloads) return;
    if (!downloadSession) {
      setDownloadTaskIndexes(downloadBranch === 2 ? [] : [1, 3].includes(downloadBranch) ? [0, 1, 2, 3, 4] : [0]);
      setPadPausedTasks({});
      setDownloadPaused(false);
    }
    setDownloadDeleteModalOpen(false);
    setDownloadDeleteIndex(null);
  }, [downloadBranch, isPhoneDownloads, isPadDownloads]);


  /* 一级频道 Tab 与二级 Segmented Tab 是两个独立选中态：
     排行屏一级落在「排行」、二级落在第一个榜单，不能共用一个索引。 */
  const [segTab, setSegTab] = useState(shell.segmentedTab?.active ?? 0);
  /* 详情页各段在同一条详情屏里切换：
     只替换 Tab 下方的模块，顶部应用信息不重建，路由也不前进 / 替换。
     切换期间保留上一段的内容做交叉滑动，出得快、进得慢。 */
  const detailGroup = detailGroupForScreen(screen.id);
  const detailTabbed = Boolean(detailGroup);
  const detailTabIds = detailGroup?.tabs || DETAIL_TABS;
  const immersiveDetail = Boolean(detailGroup?.immersive);
  const showGiftTab = detailTabbed && giftPreview && Boolean(giftSession);
  const detailTabOrder = showGiftTab ? DETAIL_TAB_ORDER_WITH_GIFTS : [0, 1, 2];
  const giftApp = pool?.app?.[0];
  // 没有 Android 包名的预览样本用自己的记录标识，不和真实包名共用状态。
  const giftPreviewAppId = giftApp?.id ?? giftApp?.appId ?? giftApp?.bundleId ?? giftApp?.name;
  const giftAppKey = giftApp?.packageName || (giftPreviewAppId != null ? `preview:gift:${giftPreviewAppId}` : undefined);
  /* 不在架详情与普通详情共用版式作用域，差异只由这个标记驱动。 */
  const unlistedDetail = Boolean(detailGroup?.unlisted);
  /* 详情页 TitleBarSecondary 的名称：短应用名，滚动后渐显。 */
  const detailTitle = detailTabbed
    ? String(pool?.app?.[0]?.name || "").split(" - ")[0].split("-")[0].trim()
    : "";
  /* 沉浸式详情整页默认暗色：在帧根节点挂 data-theme="dark"，
     壳层、头部、Tab、列表与按钮全部走既有的暗色 token，不复制一套颜色。 */
  const immersiveHero = immersiveDetail
    ? (() => {
      const { display, tone } = immersiveHeroAssets(pool?.app?.[0], frame.id);
      return {
        ...(IMMERSIVE_DETAIL.hero[frame.id] || IMMERSIVE_DETAIL.hero.phone),
        /* 实际显示高度：竖屏按屏幕高 2/5 推，横屏固定 270。 */
        height: immersiveHeroHeight(frame.id, frame.height),
        asset: display,
        /* 取色源图固定用竖屏原图，横竖屏拿到同一个主色。 */
        toneAsset: tone,
      };
    })()
    : null;
  /* 同一份头图高度既要喂 CSS 变量，也要喂标题渐显距离，这里算一次复用。 */
  const heroHeightValue = immersiveHero?.height || 0;
  const [immersiveTone, setImmersiveTone] = useState(null);
  const [detailTransition, setDetailTransition] = useState(null);
  const detailTransitionTimer = useRef(null);
  const detailScrollTop = useRef(0);
  const detailSwipeStart = useRef(null);
  /* Pad 评论卡片的浮层：只在当前帧渲染一个，点击蒙层 / 关闭按钮退出。 */
  const [localReviewPopover, setReviewPopover] = useState(null);
  const reviewBand = previewPopup?.id === "view-review" ? screen.bands.find((band) => band.type === "reviewRows" && band.entries?.length) : null;
  const reviewPopover = reviewBand ? reviewDisplayEntry(reviewBand.entries[0], reviewBand.title) : localReviewPopover;
  /* 查看评论浮层的退场：遮罩与卡片播完 exit 再退出。 */
  const reviewPopoverExit = useExitTransition(previewPopup ? onClosePreviewPopup : () => setReviewPopover(null));
  const closeReviewPopover = reviewPopoverExit.close;
  /* 写评论弹层：Phone 底部抽屉 / Pad 居中卡片。 */
  const [localWriteReviewOpen, setWriteReviewOpen] = useState(false);
  const writeReviewOpen = localWriteReviewOpen || previewPopup?.id === "write-review";
  /* 评分组 Chips Tab M 的筛选：0 全部 / 1 好评 / 2 差评，两个评论带共用。 */
  const [reviewFilter, setReviewFilter] = useState(0);
  /* 应用详情简介跨页签保留；重新进入详情或换应用时复位。 */
  const [appInfoExpanded, setAppInfoExpanded] = useState(false);
  const [collapsedAppInfoSample, setCollapsedAppInfoSample] = useState(false);
  /* 二级 Segmented Tab 可以只在某一个一级 Tab 下出现：屏数据在 segmentedTab.tabs
     里声明「哪几个一级 Tab 序号下显示它」（游戏频道的排行：精品 / 新游 / 分类没有二级 Tab）。
     没写 tabs 的屏（排行 / 分类）保持「一进屏就有二级 Tab」。
     segTabKey 是它参与取数种子时的取值：二级 Tab 不显示的一级 Tab 一律按 0，
     这样在排行里切过榜单再回精品，精品的内容不会因为残留的二级选中态而换一批。 */
  const segmentedTab = shell.segmentedTab
    && (!shell.segmentedTab.tabs || shell.segmentedTab.tabs.includes(tab))
    ? shell.segmentedTab
    : null;
  const segTabKey = segmentedTab ? segTab : 0;
  /* 卡片组封面的素材频道：底部导航落在「游戏 / 秒玩」的整条频道都是游戏频道；
     别的屏一律常规频道 —— 游戏封面不在别处出现。 */
  const channel = screen.nav === "games" || screen.nav === "play"
    ? "game"
    : "regular";
  /* 秒玩频道：小游戏列表 / 「秒玩」按钮不做应用详情跳转（小编卡片仍可打开小编详情）。
     注意 channel 只区分素材频道（game / regular），不能拿它判断「秒玩」。 */
  const isPlayChannel = screen.nav === "play";
  const [pressed, setPressed] = useState(false);
  /* 内容区是否还有「下面还有内容」和「已经滚到底」：决定底部渐隐遮罩出不出现。 */
  const [edge, setEdge] = useState({ more: false, atEnd: false, scrolled: false });
  /* 详情页顶部遮罩档位跟着吸顶状态切换：
     Segmented Tab 吸顶 → M（144）；Chips Tab 吸顶 → L（200）；其余用页面默认档位。 */
  const [detailOverlaySize, setDetailOverlaySize] = useState(null);
  /* 详情页右上角「更多」菜单：null 关闭，否则是相对画板的 top / right（dp）。 */
  const [detailMenu, setDetailMenu] = useState(null);
  /* 嵌入屏的滚动状态由 iframe 回传：外层看不到它内部的 scrollTop，
     但顶部遮罩与底部渐隐档位必须和本地滚动屏一致。 */
  const [embedEdge, setEmbedEdge] = useState({ more: false, atEnd: false, scrolled: false });
  const scrollRef = useRef(null);
  const showResourceLoading = Boolean(resourceFeedback?.open && screen.id === "featured");
  useSafeLayoutEffect(() => {
    if (showResourceLoading) scrollRef.current?.scrollTo(0, 0);
  }, [showResourceLoading]);
  useSafeLayoutEffect(() => {
    if (!appInfoPreview || !detailTabbed) return undefined;
    setCollapsedAppInfoSample(false);
    setSegTab(0);
    const animation = requestAnimationFrame(() => {
      const scroll = scrollRef.current;
      const info = scroll?.querySelector('.dp-detail-tab-panel.is-active [data-band="appInfoText"]');
      if (!info || !scroll.clientHeight) return;
      const viewport = scroll.getBoundingClientRect();
      const scale = viewport.height / scroll.clientHeight;
      if (scale) scroll.scrollTop += (info.getBoundingClientRect().top - viewport.top) / scale - scroll.clientHeight / 3;
    });
    return () => cancelAnimationFrame(animation);
  }, [appInfoPreview, detailTabbed, frameId, screen.id]);
  /* 每个「画板 + 屏」记一份滚动位置：二级页返回时屏会重建，DOM 的 scrollTop 不保留，
     由这份 map 在内容高度恢复后写回。只在屏处于前台时记录，避免被盖住时的重排覆盖。 */
  const scrollMemoryKey = `${frame.id}:${screen.id}`;
  const pendingScrollRestore = useRef(
    memory?.current?.get(scrollMemoryKey)?.top ?? null,
  );
  const activeRef = useRef(active);
  activeRef.current = active;
  const screenTabSyncRef = useRef(false);
  /* 搜索前 / 搜索中共用一个滚动容器：切换态或改输入词时回到顶部，
     否则会带着上一态的 scrollTop 进入新内容。
     结果页只在「提交词真的变了」时才回顶部：换词后结果整份换掉，
     停在旧位置会看起来像「没刷新」；从详情返回时词没变，仍按原逻辑恢复位置。 */
  const searchResultTerm = screen.id === "search-result" ? shell.titleBar?.query : undefined;
  const previousResultTerm = useRef(searchResultTerm);
  useEffect(() => {
    if (screen.id === "search-result") {
      const changed = previousResultTerm.current !== searchResultTerm;
      previousResultTerm.current = searchResultTerm;
      if (!changed) return;
      /* 换词后旧位置已经没有意义：滚动记忆与「待恢复位置」一起清掉，
         否则 measureEdge 会把旧 scrollTop 写回来，看起来像没刷新。 */
      memory?.current?.delete(scrollMemoryKey);
      pendingScrollRestore.current = null;
      if (scrollRef.current) scrollRef.current.scrollTop = 0;
      return;
    }
    if (screen.id !== "search") return;
    if (scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [screen.id, searchTyping, search?.query, searchResultTerm]);
  /* 嵌入屏：壳层高度实测后写进 --dp-embed-inset-top，iframe 因此顶到机身顶端、高度取整机，
     嵌入页的视口恒等于整机——卡内全屏展开的起点矩形与全屏终点落在同一坐标系，过程中零重排。
     实测用 offsetTop / offsetHeight 而不是 getBoundingClientRect：机身外面套着一层等比缩放，
     rect 会跟着缩放，layout 值不会。 */
  const frameRef = useRef(null);
  useScrollbarActivity(frameRef);
  const contentRef = useRef(null);
  const previousViewRef = useRef(
    `${screen.id}:${screen.tabBands ? screen.shell?.tabs?.active ?? 0 : ""}`
    + `:${screen.segmentedTabBands ? screen.shell?.segmentedTab?.active ?? 0 : ""}`,
  );
  /* 一级导航切换：来源屏是常驻的探索嵌入层时，viewKey 不会变（同一屏）。
     用外层下发的 token 强制重播一次内容进入动画，保证「切过去 / 切回来」都有过渡；
     首次挂载（token = 0）不播，避免直接打开深链时闪一下。 */
  const previousEnterTokenRef = useRef(enterToken > 0 ? enterToken - 1 : enterToken);
  /* 进入动画由自己持有：换页后紧跟着的选中态回位会再跑一次 effect，
     不能在那次重跑里 cancel，否则精选 / 分类这类初始 Tab≠0 的页会闪一下就到终态。 */
  const enterAnimationRef = useRef(null);
  const topOverlayRef = useRef(null);
  /* 二级导航的识别探针：频道 Tab 是否压在深色卡片上。
     只在这里读 DOM 命中结果，组件本体仍只接收 tone 这一个既有主题状态。 */
  const channelTabsRef = useRef(null);
  /* 嵌入屏的滚动回传先于 readNavTone 声明，用 ref 取当前这一版识别函数。 */
  const readNavToneRef = useRef(null);
  const [navTone, setNavTone] = useState(theme);
  const [insets, setInsets] = useState({ top: 0, bottom: 0, contentGap: 0 });
  /* 当前这一屏的壳层高度是否已经量过。排行 / 分类比探索多一行二级 Tab，
     换屏时不能拿上一屏的留白去建 iframe，否则首次排版会先多垫 / 少垫一行。 */
  const insetKey = `${screen.id}:${frameId}`;
  const [measuredInsetKey, setMeasuredInsetKey] = useState("");
  /* 嵌入页卡内展开会回一条 topicOverlay，这里据此把壳层让位给覆盖层。 */
  const [overlay, setOverlay] = useState(false);
  const handleOverlay = useCallback((open) => setOverlay(open), []);
  const handleEmbedScroll = useCallback((state) => {
    const fadeNode = topOverlayRef.current;
    const fadeDistance = fadeNode
      ? parseFloat(getComputedStyle(fadeNode).getPropertyValue("--dp-top-fade-distance")) || 24
      : 24;
    const topFade = Math.min(1, Math.max(0, state.scrollTop / fadeDistance));
    frameRef.current?.style.setProperty("--dp-top-fade", String(topFade));
    setEmbedEdge((current) => (current.more === state.more
      && current.atEnd === state.atEnd
      && current.scrolled === state.scrolled
      ? current
      : { more: state.more, atEnd: state.atEnd, scrolled: state.scrolled }));
    /* 嵌入屏的内容在 iframe 里滚动，外层收不到 scroll 事件：
       用同一条回传消息重算频道 Tab 的明暗。 */
    const nextNavTone = readNavToneRef.current?.();
    if (nextNavTone) setNavTone((current) => (current === nextNavTone ? current : nextNavTone));
  }, []);

  const measureInsets = useCallback((key) => {
    const frameNode = frameRef.current;
    const contentNode = contentRef.current;
    if (!frameNode || !contentNode) return;
    /* 内容区在精选屏会向上 / 向下穿透到壳层底下（负外边距），
       offsetTop / offsetHeight 随之变化，不能再拿它们反推壳层高度。
       这里按 DOM 顺序累加内容区前后的「在流内」兄弟节点高度：
       状态栏 / 搜索栏 / 频道 Tab 属于前面，底部导航属于后面；
       绝对定位的 ScrollOverlay 不参与纵向堆叠，直接跳过。 */
    const inFlow = (node) => {
      const position = getComputedStyle(node).position;
      return position !== "absolute" && position !== "fixed";
    };
    let top = 0;
    for (const child of frameNode.children) {
      if (child === contentNode) break;
      if (inFlow(child)) top += child.offsetHeight;
    }
    let bottom = 0;
    for (let index = frameNode.children.length - 1; index >= 0; index -= 1) {
      const child = frameNode.children[index];
      if (child === contentNode) break;
      if (inFlow(child)) bottom += child.offsetHeight;
    }
    /* 嵌入屏首行上方还要让出 8dp（token）：这段留在嵌入页自己的 padding 里补，
       iframe 元素不设内边距，视口因此恒等于整机，展开遮罩才能盖满屏幕顶。 */
    const gapToken = EMBED_CONTENT_GAP;
    const contentGap = embed
      ? Math.max(0, Number.parseFloat(getComputedStyle(frameNode).getPropertyValue(gapToken)) || 0)
      : 0;
    setInsets((current) => (current.top === top
      && current.bottom === bottom
      && current.contentGap === contentGap
      ? current
      : { top, bottom, contentGap }));
    setMeasuredInsetKey(key);
  }, [embed]);

  /* 频道 Tab 当前压在哪种底上：深色卡片 → dark，常规 / 排行卡 → light，
     其余（页面底色、卡片之间的间距）沿用当前页面主题。
     采样点取 Tab 的纵向中线，先看中心，再看两侧；任一命中深色卡即按深色处理，
     避免横滑卡在边界处来回闪。
     Pad 不参与这套识别：Pad 的频道 Tab 固定在标题栏里，按设计稿始终用页面主题色，
     不随下方滑过的封面翻转字色（2026-10-21 定稿，仅 Phone 保留跟随）。 */
  const readNavTone = () => {
    if (frame.kind === "pad") return theme;
    if (typeof document === "undefined" || typeof document.elementsFromPoint !== "function") {
      return theme;
    }
    const tabsNode = channelTabsRef.current;
    const contentNode = contentRef.current;
    if (!tabsNode || !contentNode) return theme;
    const rect = tabsNode.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return theme;
    const y = rect.top + rect.height / 2;
    const toneAtPoint = (x) => {
      for (const node of document.elementsFromPoint(x, y)) {
        if (!(node instanceof Element)) continue;
        if (tabsNode.contains(node)) continue;
        if (!contentNode.contains(node)) continue;
        if (node.closest(".dp-scroll-top-overlay")) continue;
        /* 探索屏的卡片在嵌入页里：换到 iframe 自己的坐标系再取一次。 */
        if (node.tagName === "IFRAME") return readEmbeddedTone(node, x, y, theme);
        /* 按命中点实际的封面像素 / 背景色判断：沉浸卡、常规卡、小编推荐卡
           都可能是亮色封面，不能按类型直接当成深色。 */
        return surfaceToneAt(document, node, x, y, theme);
      }
      return null;
    };
    const tones = [0.5, 0.35, 0.65].map((ratio) => toneAtPoint(rect.left + rect.width * ratio));
    if (tones.includes("dark")) return "dark";
    /* 封面还在解码：先保持当前字体色，采样完成后再由监听器重算一次。 */
    if (tones.includes("pending")) return null;
    if (tones.includes("light")) return "light";
    return theme;
  };
  readNavToneRef.current = readNavTone;

  /* 封面像素是异步解的：解码完成后主动再识别一次，
     否则滚动停在一张新封面上时会一直沿用上一次的字体色。 */
  useEffect(() => {
    const listener = () => {
      const nextNavTone = readNavToneRef.current?.();
      if (nextNavTone) setNavTone((current) => (current === nextNavTone ? current : nextNavTone));
    };
    coverToneListeners.add(listener);
    return () => coverToneListeners.delete(listener);
  }, []);

  /* 嵌入屏没有外层滚动容器，换屏 / 换主题 / iframe 载入完成时也要主动重算一次，
     否则 Tab 会停在上一屏的明暗状态，直到用户下一次滚动。 */
  const applyNavTone = () => {
    const nextNavTone = readNavToneRef.current?.();
    if (nextNavTone) setNavTone((current) => (current === nextNavTone ? current : nextNavTone));
  };

  const measureEdge = () => {
    const node = scrollRef.current;
    if (!node) return;
    /* 返回上一屏时先把记下的位置写回；内容还没长到目标高度时保留 pending，
       等 ResizeObserver / 下一次滚动再试，避免被浏览器夹到 0。 */
    const pending = pendingScrollRestore.current;
    if (pending != null && activeRef.current) {
      const max = node.scrollHeight - node.clientHeight;
      if (max > 0) {
        node.scrollTop = Math.min(pending, max);
        pendingScrollRestore.current = null;
      }
    }
    const scrollTop = node.scrollTop;
    /* 只在当前屏处于前台时记录；被二级页盖住时内容变化会把 scrollTop 打回 0，
       不能拿这个 0 覆盖返回时要恢复的位置。 */
    if (activeRef.current && pendingScrollRestore.current == null) {
      memory?.current?.set(scrollMemoryKey, { top: scrollTop, tab, segTab });
    }
    const more = node.scrollHeight - node.clientHeight > 1;
    const atEnd = !more || scrollTop + node.clientHeight >= node.scrollHeight - 1;
    /* scrolled：顶部内容区在起点时不显示渐隐遮罩（页面通透，能看到底部内容），
       一开始滚动才渐显。透明度跟着滚动距离连续变化，避免一滚动就整块压白。 */
    const scrolled = scrollTop > 0;
    /* 详情页吸顶判定：Segmented Tab 吸顶 → 顶部遮罩升到 M（144）；
       Chips Tab 吸顶 → 继续升到 L（200）。停靠位置 = 内容盒顶端 + 元素自己的 top 偏移
       （普通详情是 padding 96 + top 0，沉浸式是 padding 0 + top 96，两种写法都成立）。 */
    const inlineTabNode = node.querySelector('[data-band="inlineSegmentedTab"]');
    const chipsNode = node.querySelector('[data-band="reviewFilters"]');
    let overlaySize = null;
    if (inlineTabNode) {
      const portTop = node.getBoundingClientRect().top +
        (parseFloat(getComputedStyle(node).paddingTop) || 0);
      const isStuck = (el) =>
        el.getBoundingClientRect().top
          <= portTop + (parseFloat(getComputedStyle(el).top) || 0) + 0.5;
      const tabStuck = isStuck(inlineTabNode);
      const chipsStuck = Boolean(chipsNode && isStuck(chipsNode));
      overlaySize = chipsStuck ? "l" : tabStuck ? "m" : null;
    }
    setDetailOverlaySize((current) => (current === overlaySize ? current : overlaySize));
    /* 渐显距离走既有高度 token（g-list-item-3 = 8dp），
       不在这里写裸数值。 */
    const fadeNode = topOverlayRef.current;
    const fadeDistance = fadeNode
      ? parseFloat(getComputedStyle(fadeNode).getPropertyValue("--dp-top-fade-distance")) || 24
      : 24;
    const topFade = Math.min(1, Math.max(0, scrollTop / fadeDistance));
    /* 详情页 TitleBarSecondary 的应用名在内容滚过头部后渐显：
       普通详情到 96（头部高度）时全显，沉浸式到内容起点（头图高 − 90）时全显。 */
    const titleFadeDistance = detailTabbed
      ? (immersiveDetail
        ? Math.max(1, heroHeightValue - IMMERSIVE_DETAIL.headerOverlap)
        : 96)
      : 0;
    const titleOpacity = titleFadeDistance
      ? Math.min(1, Math.max(0, scrollTop / titleFadeDistance))
      : 0;
    /* 渐显进度写在画板根上，只有顶部 ScrollOverlay 读这一个值：
       遮罩本身压住滚动内容，壳层（搜索行 / 频道 Tab）始终在其上，
       因此不需要再给壳层铺任何底色。 */
    frameRef.current?.style.setProperty("--dp-top-fade", String(topFade));
    frameRef.current?.style.setProperty("--dp-detail-title-opacity", String(titleOpacity));
    applyNavTone();
    setEdge((current) => (current.more === more && current.atEnd === atEnd && current.scrolled === scrolled
      ? current
      : { more, atEnd, scrolled }));
  };

  const currentUpdateApps = useMemo(() => mineBranch === 1 ? [] : updateAppRecords(pool).filter((app) =>
    !ignoredUpdates.some((ignored) => sameUpdateVersion(ignored, app))
    && !updateSession?.completedKeys.includes(updateAppKey(app))), [pool, mineBranch, ignoredUpdates, updateSession?.completedKeys]);
  /* 当前批量更新的总下载量：已排除忽略与安装完成项；省流量更新按差分包大小计入。 */
  const currentUpdateDownloadMb = useMemo(
    () => updateBatchDownloadMb(currentUpdateApps),
    [currentUpdateApps],
  );

  /* 内容带的选取顺序：屏内二级 Tab（排行应用榜/游戏榜、分类应用/游戏）优先，
     其次才是壳层一级频道 Tab（精品/新游、教育/分类），
     都没有时用屏自己的主内容带。两级替换都是整块换内容，换的是素材与标题，
     模块种类与顺序不动。 */
  const sourceBands = (segTabKey && screen.segmentedTabBands?.[segTabKey])
    || (tab && screen.tabBands?.[tab])
    || screen.bands;

  /* 只在某一类机型出现的带（frame: "pad"）：与当前画板机型不符的直接不渲染。
     剩下的带交给 planBands 分配取数起点：一屏之内互不重复，屏与屏之间也错开。 */
  /* 屏级素材窗口：游戏 / 秒玩共用同一个游戏池、又必须彼此不撞素材，
     屏数据用 poolRange 声明各自吃池里的哪一段（只裁剪取数范围，
     不改池本身的排序，也不改任何素材文件）。 */
  const bandPool = useMemo(() => {
    if (isPhoneDownloads) return downloadsPool;
    if (isPadDownloads) {
      return { ...managementShelfPool(pool, downloadsPool.app), downloadTasks: downloadTaskRecords(pool, true) };
    }
    if (screen.id === "updates" || screen.id === "ignored-updates") {
      const app = downloadsPool.app;
      const updateApps = currentUpdateApps;
      return { ...(frame.kind === "pad" ? managementShelfPool(pool, app) : downloadsPool), updateApps, updateColumns: ROW_COLUMNS[frame.id] };
    }
    if (screen.id === "install-history") {
      const historyApps = segTab === 1
        ? (pool.game || []).slice(0, 20)
        : Array.from({ length: 20 }, (_, index) => ({ id: `history:${index}`, name: "应用名称", description: "一句话描述一句话描述", iconUrl: assetUrl(`/device-preview/mine-management/history-${index}.png`) }));
      return { ...pool, historyApps };
    }
    const range = screen.poolRange && screen.poolRange.game;
    if (!range) return pool;
    const list = pool?.game || [];
    return { ...pool, game: list.slice(range[0], range[1]) };
  }, [pool, screen.id, screen.poolRange, isPhoneDownloads, isPadDownloads, downloadsPool, frame.id, segTab, currentUpdateApps]);

  const hasUpdates = screen.id === "ignored-updates" ? ignoredUpdates.length > 0
    : mineBranch !== 1 && (bandPool.updateApps || []).some((app) => !ignoredUpdates.some((ignored) => sameUpdateVersion(ignored, app)));

  /* 探索频道 iframe 的应用池：与精选卡片、二级详情共用同一份记录与同一套封面库。
     只下发卡面需要的字段，图标 / 封面都已是站点绝对地址（assetUrl 已按 base 展开），
     嵌入页直接引用即可，不再各自维护一套本地素材。 */
  const embedAppPool = useMemo(() => {
    const list = bandPool?.app || [];
    if (list.length === 0) return [];
    return list.map((app, index) => ({
      id: app.id,
      name: app.name,
      tagline: shortLine(app),
      description: String(app.description || app.tagline || ""),
      iconSrc: app.iconUrl || "",
      coverSrc: bannerCover("regular", index) || "",
      installCount: Number(app.installCount) || 0,
      sizeBytes: Number(app.sizeBytes) || 0,
    }));
  }, [bandPool]);

  /* 详情页三段共用同一份头部（Header + 信息条），Tab 以下各自一套模块。
     三段分别 plan，互不覆盖：切换 Tab 只换 panel，不会重排头部。 */
  const detailBandSets = useMemo(
    () => {
      if (!detailTabbed) return null;
      const covers = channel === "game" ? BANNER_COVERS.game.length : BANNER_COVERS.regular.length;
      const build = (list, seedKey) => planBands(
        (list || []).filter((band) => bandMatchesFrame(band, frame)),
        bandPool,
        screenSeed(seedKey),
        0,
        covers,
      );
      /* 沉浸式详情的「应用列表组 / 应用集组」改用站点已有的白色按钮外观：
         只给这两类内容带追加 appearance，不改内容、不改模块数量。 */
      const withDetailVariant = (list) => (immersiveDetail
        ? list.map((band) => (
          band.type === "appGrid" || band.type === "rankingCards"
            ? { ...band, buttonAppearance: "white" }
            : band
        ))
        : list);
      const baseBands = screenById(detailTabIds[0])?.bands || [];
      const baseCut = baseBands.findIndex((band) => band.type === "metaStats");
      const prefix = withDetailVariant(build(
        baseCut >= 0 ? baseBands.slice(0, baseCut + 1) : baseBands,
        `detail:${frame.id}:prefix`,
      ));
      const contents = detailTabIds.map((id, index) => {
        const tabBands = screenById(id)?.bands || [];
        const cut = tabBands.findIndex((band) => band.type === "metaStats");
        return withDetailVariant(build(
          cut >= 0 ? tabBands.slice(cut + 1) : tabBands,
          `detail:${frame.id}:${index}`,
        ));
      });
      return { prefix, contents };
    },
    [detailTabbed, detailTabIds, immersiveDetail, bandPool, channel, frame.kind, frame.id],
  );

  const bands = useMemo(
    () => {
      if (detailBandSets) {
        return [...detailBandSets.prefix, ...(detailBandSets.contents[segTab] || [])];
      }
      /* 屏数据可以声明内容起点来自某个应用分类（开学季从教育类开始），
         只影响取数位置，不改变池的类型与任何组件。 */
      const poolList = bandPool?.app || [];
      const firstFrom = screen.contentStart === "education"
        ? Math.max(0, poolList.findIndex((app) => app.category === "Education"))
        : 0;
      return planBands(
        (sourceBands || []).filter((band) => bandMatchesFrame(band, frame)),
        bandPool,
        screenSeed(`${screen.id}:${frame.id}:${tab}:${segTabKey}`),
        firstFrom,
        channel === "game" ? BANNER_COVERS.game.length : BANNER_COVERS.regular.length,
      );
    },
    [detailBandSets, segTab, sourceBands, frame.kind, frame.id, bandPool, screen.contentStart, screen.id, tab, segTabKey, channel],
  );

  /* 换屏时把导航 / 频道选中态回位。放在 layout effect 里：
     回位触发的第二次渲染在绘制前完成，页面切换动画只会从同一个起点播一次。 */
  useSafeLayoutEffect(() => {
    /* 换屏会把一级 / 二级 Tab 回位，这次 Tab 变化不是用户操作；
       标记一小段时间，避免它触发「切 Tab 回顶部」覆盖返回时要恢复的位置。 */
    screenTabSyncRef.current = true;
    const timer = setTimeout(() => { screenTabSyncRef.current = false; }, 100);
    setNav(screen.nav || "home");
    /* 返回同一屏时恢复离开前的 Tab 选中态；没有记忆才回落到屏默认值。 */
    const saved = !detailTabbed ? memory?.current?.get(scrollMemoryKey) : null;
    const savedTab = Number.isInteger(saved?.tab)
      ? Math.min(saved.tab, Math.max(0, (shell.tabs?.items?.length ?? 1) - 1))
      : null;
    const savedSeg = Number.isInteger(saved?.segTab)
      ? Math.min(saved.segTab, Math.max(0, (shell.segmentedTab?.items?.length ?? 1) - 1))
      : null;
    setTab(savedTab ?? shell.tabs?.active ?? 0);
    setSegTab(savedSeg ?? shell.segmentedTab?.active ?? 0);
    scrollRef.current?.scrollTo?.(0, 0);
    return () => clearTimeout(timer);
  }, [screen.id, screen.nav, shell.tabs, shell.segmentedTab]);

  /* 屏实例重建（二级页返回 / 切频道）时把这一屏上次的滚动位置挂成待恢复。 */
  useSafeLayoutEffect(() => {
    pendingScrollRestore.current = memory?.current?.get(scrollMemoryKey)?.top ?? null;
  }, [scrollMemoryKey]);

  /* 详情页里换了被点的应用（应用池首条变化）：回到「详情」段，
     不把上一款应用的评论 / 推荐选中态带过去。 */
  const activeDetailAppId = pool?.app?.[0]?.id;
  /* 用 null 表示“还没拿到首个真实应用”：数据是异步加载的，
     首次从空池变成 Douyin 不能被当成用户换了应用，否则 deep link 的评论 Tab 会被重置。 */
  const previousDetailAppId = useRef(null);
  useSafeLayoutEffect(() => {
    if (!detailTabbed) {
      previousDetailAppId.current = activeDetailAppId;
      return;
    }
    if (!activeDetailAppId) return;
    if (previousDetailAppId.current == null) {
      previousDetailAppId.current = activeDetailAppId;
      return;
    }
    if (previousDetailAppId.current === activeDetailAppId) return;
    previousDetailAppId.current = activeDetailAppId;
    setSegTab(0);
    setAppInfoExpanded(false);
    detailScrollTop.current = 0;
    scrollRef.current?.scrollTo?.(0, 0);
  }, [activeDetailAppId, detailTabbed]);

  /* 常驻层重新回到前台（从被盖住变回当前屏）时，只把导航 / Tab 选中态回位，
     不动滚动位置 —— 滚动位置正是保活要保住的那一份。 */
  const wasActiveRef = useRef(active);
  useSafeLayoutEffect(() => {
    const reactivated = active && !wasActiveRef.current;
    wasActiveRef.current = active;
    if (!reactivated) return;
    screenTabSyncRef.current = true;
    setTimeout(() => { screenTabSyncRef.current = false; }, 100);
    setNav(screen.nav || "home");
    const saved = !detailTabbed ? memory?.current?.get(scrollMemoryKey) : null;
    setTab(saved?.tab ?? shell.tabs?.active ?? 0);
    setSegTab(saved?.segTab ?? shell.segmentedTab?.active ?? 0);
    /* 被盖住期间内容重排可能把 scrollTop 打回 0：回到前台时按记忆恢复。 */
    const savedTop = memory?.current?.get(scrollMemoryKey)?.top;
    if (savedTop != null && savedTop > 0 && (scrollRef.current?.scrollTop ?? 0) === 0) {
      pendingScrollRestore.current = savedTop;
      measureEdge();
    }
  }, [active, screen.id, screen.nav, shell.tabs, shell.segmentedTab]);

  useSafeLayoutEffect(() => {
    if (showGiftTab) {
      detailScrollTop.current = 0;
      setDetailTransition(null);
      setSegTab(DETAIL_GIFT_TAB);
    } else {
      setSegTab((current) => current === DETAIL_GIFT_TAB ? 0 : current);
    }
  }, [showGiftTab, screen.id]);

  /* 切一级 / 二级 Tab 时内容带整体替换，滚动位置回到顶部，不留在新内容之外的位置。
     详情页的三段只换 Tab 下方模块：顶部应用信息要留在原位，
     因此保留切换前的滚动位置，由下面的 layout effect 写回。 */
  const tabResetArmed = useRef(false);
  useEffect(() => {
    if (detailTabbed) return;
    /* 挂载 / 返回时第一次 effect 不能清滚动：此时 pending 里正是要恢复的位置。 */
    if (!tabResetArmed.current) {
      tabResetArmed.current = true;
      return;
    }
    /* 换屏引起的 Tab 回位不动滚动位置。 */
    if (screenTabSyncRef.current) return;
    scrollRef.current?.scrollTo?.(0, 0);
    if (activeRef.current) {
      memory?.current?.set(scrollMemoryKey, { top: 0, tab, segTab });
    }
  }, [tab, segTab, detailTabbed, screen.id]);

  useSafeLayoutEffect(() => {
    if (!detailTabbed) return;
    const node = scrollRef.current;
    if (!node) return;
    node.scrollTop = detailScrollTop.current;
    measureEdge();
  }, [segTab, detailTabbed]);

  /* 沉浸式详情：头图加载后吸取主色，写成页面底色变量。
     与小编推荐卡共用 sampleCoverColor 的主色算法，不另写一套取色。
     采样用 toneAsset（竖屏原图）而不是当前画板的显示图：
     横屏显示的是预裁的 4.74:1，按它取色会把绿色地平线切掉变成深蓝，
     同一款应用在横竖屏就会是两个底色。 */
  useEffect(() => {
    if (!immersiveHero) {
      setImmersiveTone(null);
      return undefined;
    }
    setImmersiveTone(null);
    return sampleCoverColor(assetUrl(immersiveHero.toneAsset), (tone) => {
      const next = darkDetailTone(tone);
      if (next) setImmersiveTone(next);
    });
  }, [immersiveHero?.toneAsset]);

  /* 内容高度变化（换屏 / 换机型 / 换 Tab / 图片加载完）后重新判断遮罩要不要出现。 */
  useEffect(() => {
    measureEdge();
    applyNavTone();
    const node = scrollRef.current;
    if (!node || typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measureEdge);
    observer.observe(node);
    return () => observer.disconnect();
  }, [bands, frameId, screen.id, tab, segTab, theme]);

  /* 壳层高度随屏而变（有的多一行二级 Tab、有的没有），实测后写成 --dp-inset-top / bottom：
     嵌入屏拿它定位 iframe，精选屏拿它把内容区垫回壳层下方。
     实测放在 layout effect 里：换屏后先量出新壳层再画，iframe 才能在首次加载
     就带上这一屏的留白，不会先按上一屏 / 0 留白排一版再跳。 */
  useSafeLayoutEffect(() => {
    measureInsets(insetKey);
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(() => measureInsets(insetKey));
    if (frameRef.current) observer.observe(frameRef.current);
    if (contentRef.current) observer.observe(contentRef.current);
    return () => observer.disconnect();
  }, [insetKey, measureInsets, frameId, screen.id, tab, segTab]);

  /* 换屏 / 换画板时壳层先回位，避免残留「已让位」的空壳状态。 */
  useEffect(() => {
    setOverlay(false);
    setEmbedEdge({ more: false, atEnd: false, scrolled: false });
    setReviewPopover(null);
    setWriteReviewOpen(screen.id === "detail-write");
    setReviewFilter(0);
    setAppInfoExpanded(false);
    frameRef.current?.style.setProperty("--dp-top-fade", "0");
    frameRef.current?.style.setProperty("--dp-detail-title-opacity", "0");
  }, [screen.id, frameId]);

  useEffect(() => {
    if (!localReviewPopover) return undefined;
    const onKeyDown = (event) => {
      if (event.key === "Escape") closeReviewPopover();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [localReviewPopover, closeReviewPopover]);

  /* 页面切换只给内容区一个浅淡入：底部一级导航、频道 Tab、屏内二级 Tab、
     应用详情 / 搜索等所有换页，新内容都从下方一个 g/list_item_3 处淡入，
     壳层（搜索栏 / Tab / 底部导航）保持不动。
     触发键按「实际展示内容」取：换屏一定变；同一屏内只有 tabBands / segmentedTabBands
     会整体换内容，没有登记内容带的 Tab 只改选中态，不播动画。
     时长与缓动取 MOTION.enter（整屏页面进入档），位移取现有间距变量。 */
  useSafeLayoutEffect(() => {
    const viewKey = `${screen.id}:${screen.tabBands ? tab : ""}:${screen.segmentedTabBands ? segTab : ""}`;
    const tokenChanged = previousEnterTokenRef.current !== enterToken;
    previousEnterTokenRef.current = enterToken;
    if (!tokenChanged && previousViewRef.current === viewKey) return undefined;
    previousViewRef.current = viewKey;
    const node = contentRef.current;
    if (!node || typeof node.animate !== "function") return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;
    const computed = getComputedStyle(node);
    const duration = Number.parseFloat(computed.getPropertyValue("--dp-motion-enter"));
    const easing = computed.getPropertyValue("--dp-ease-enter").trim();
    const distance = computed.getPropertyValue("--android-g-list-item-3").trim() || "0px";
    if (!Number.isFinite(duration) || duration <= 0) return undefined;
    enterAnimationRef.current?.cancel();
    enterAnimationRef.current = node.animate(
      [
        { opacity: 0, transform: `translateY(${distance})` },
        { opacity: 1, transform: "translateY(0)" },
      ],
      { duration, easing: easing || "ease-out" },
    );
    return undefined;
  }, [screen.id, tab, enterToken]);

  useEffect(() => () => {
    /* 不在这里取消进入动画：React StrictMode 的模拟卸载会把它一起取消掉，
       导致新挂载的页面看起来「没有动画」；节点本身卸载后动画会随元素回收。 */
    if (detailTransitionTimer.current) clearTimeout(detailTransitionTimer.current);
  }, []);

  /* 壳层与内容带的交互统一走 actions，屏栈由 InteractiveDevice 持有；
     没有 actions（构建期静态产物）时只切换本地选中态。 */
  const handleTab = (index) => {
    setTab(index);
    if (interactive) actions?.selectTab?.(index);
  };
  const handleSegmentedTab = (index) => {
    if (detailTabbed) {
      const next = detailTabOrder[index];
      if (next == null || next === segTab) return;
      /* 离开评论页时回到默认筛选，避免再次进入时停在“差评”空列表。 */
      setReviewFilter(0);
      setReviewPopover(null);
      /* 只记下切换前的滚动位置：头部 / 信息条 / Tab 不重建，
         内容换掉后由 layout effect 把同一位置写回去。 */
      detailScrollTop.current = scrollRef.current?.scrollTop ?? 0;
      setDetailTransition({
        from: segTab,
        to: next,
        direction: index > detailTabOrder.indexOf(segTab) ? 1 : -1,
        token: Date.now(),
      });
      setSegTab(next);
      if (detailTransitionTimer.current) clearTimeout(detailTransitionTimer.current);
      /* 退出 250ms 内完成，进入 400ms；状态保留到进入结束，
         避免动画中途被移除导致跳帧。 */
      detailTransitionTimer.current = setTimeout(() => {
        detailTransitionTimer.current = null;
        setDetailTransition(null);
      }, MOTION.enter.duration);
      return;
    }
    setSegTab(index);
    if (interactive) actions?.selectSegmentedTab?.(index);
  };
  /* 详情页 Tab 下方内容支持左右侧滑：只在明显的横向手势上换段，
     纵向滚动仍然交给 .dp-scroll，不在手势里做 preventDefault。 */
  const handleDetailTouchStart = (event) => {
    const touch = event.touches && event.touches[0];
    if (!touch) return;
    detailSwipeStart.current = { x: touch.clientX, y: touch.clientY };
  };
  const handleDetailTouchEnd = (event) => {
    const start = detailSwipeStart.current;
    detailSwipeStart.current = null;
    const touch = event.changedTouches && event.changedTouches[0];
    if (!start || !touch) return;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy) * 1.2) return;
    const next = detailTabOrder.indexOf(segTab) + (dx < 0 ? 1 : -1);
    handleSegmentedTab(next);
  };
  const padAllPaused = isPadDownloads && downloadTaskIndexes.filter((index) => [0, 1, 2, 4].includes(index)).every((index) => padPausedTasks[index] ?? index === 4);
  const handleOpen = (app, poolKey, cover) => {
    if (interactive) actions?.openApp?.(app, isPadDownloads ? "app" : poolKey, cover);
  };
  /* 详情页「更多」菜单：锚点取顶栏的更多按钮，整块压在按钮上——
     顶边比按钮高 4dp、右边缘比按钮外扩 6dp；最后按左右各 8dp 的屏幕边距夹住。 */
  const toggleDetailMenu = () => {
    if (detailMenu) {
      setDetailMenu(null);
      return;
    }
    const frame = frameRef.current;
    const button = frame?.querySelector('[aria-label="更多"]');
    if (!frame || !button) return;
    const frameRect = frame.getBoundingClientRect();
    const buttonRect = button.getBoundingClientRect();
    const width = parseFloat(getComputedStyle(frame).width) || frameRect.width;
    const scale = frameRect.width / width || 1;
    const top = (buttonRect.top - frameRect.top) / scale - DETAIL_MENU.offsetTop;
    const rawRight = (frameRect.right - buttonRect.right) / scale - DETAIL_MENU.offsetRight;
    const maxRight = Math.max(
      DETAIL_MENU.minEdge,
      width - DETAIL_MENU.width - DETAIL_MENU.minEdge,
    );
    setDetailMenu({
      top,
      right: Math.min(Math.max(rawRight, DETAIL_MENU.minEdge), maxRight),
    });
  };
  /* 换屏 / 换画板立刻收起菜单；Esc 同样关闭。 */
  useEffect(() => {
    setDetailMenu(null);
  }, [screen.id, frame.id, detailNoticeOpen]);
  useEffect(() => {
    if (!detailMenu) return undefined;
    const onKey = (event) => {
      if (event.key === "Escape") setDetailMenu(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [detailMenu]);
  /* 嵌入页只传识别信息（名称 / 图标 / 描述），真实数据由外层应用池匹配补齐。 */
  const handleEmbeddedOpen = (request) => {
    if (interactive) actions?.openEmbeddedApp?.(request);
  };
  /* 嵌入页的小编推荐 / 榜单跑马灯 / 图文专题：外层统一压入独立详情页。 */
  const handleEmbeddedOpenEditor = (scheme, detail) => {
    if (interactive && frame.kind === "pad") {
      actions?.openEditorDetail?.(scheme, detail?.hero || null, detail?.blocks);
    }
  };

  /* 详情页底部的强调绿安装按钮复用应用列表同一套安装流，保持满宽操作条样式。 */
  const bottomInstallAction = screen.id.startsWith("detail-")
    && shell.bottomAction?.buttons?.some(([label]) => label === "安装")
    ? <InstallActionButton
      appearance="green"
      size="L"
      fluid
      className={`detail-bottom-install${immersiveDetail ? " is-immersive-detail" : ""}`}
    />
    : null;

  /* 底部导航只出现在「登记了 nav 的一级屏」，且与底部操作条 / 键盘互斥；
     三者都不出现时才由机身单独补一条 Home Indicator。 */
  const showNav = screen.nav != null && !shell.bottomAction && !showKeyboard;

  /* 详情页的二级 Tab 跟着内容一起滚（设计稿：Header → 信息条 → Tab → 内容），
     它不再是壳层的一行；只有没标 inline 的屏才继续把 Tab 放在内容区上方。 */
  const inlineSegmentedTab = Boolean(segmentedTab?.inline);

  /* 顶部遮罩档位：按内容区上方的壳层行数取系统组件 S/M/L
     （Phone 1/2/3 行 → 96/144/200）；状态栏是系统常驻层，不计入档位。
     精选页 = 搜索栏 + 频道 Tab 两行 → M 档 144；Pad 有 Segmented Tab 时 M 档 144，
     其余页面取 S 档 96。
     高度与渐变由 shell-components.css 的 system-demo-overlay-* 基础元素提供，
     这里只决定挂哪一档。 */
  const shellLayerCount = [
    shell.titleBar && !(frame.kind === "pad" && shell.tabs),
    shell.tabs,
    inlineSegmentedTab ? null : segmentedTab,
  ].filter(Boolean).length;
  /* 搜索结果页与 Pad 搜索页都是单标题栏 + 长列表：S 档 96dp 会被 86dp
     标题栏吃掉，只剩 10dp 渐隐，滚动时仍会硬切；这里固定用 M 档，
     给内容顶部 58dp 渐隐。Phone 搜索页本来就走 M。 */
  const topOverlaySize = screen.id === "search-result"
    || (screen.id === "search" && frame.kind === "pad")
    ? "m"
    : frame.kind === "pad"
    ? (segmentedTab && !inlineSegmentedTab ? "m" : "s")
    : shellLayerCount >= 3
      ? "l"
      : shellLayerCount === 2
        ? "m"
        : "s";
  /* 只有详情页（Tab 在内容里、会吸顶）才让吸顶状态覆盖默认档位。 */
  const overlaySize = inlineSegmentedTab
    ? (detailOverlaySize || topOverlaySize)
    : topOverlaySize;

  const style = {
    "--dp-frame-width": `${frame.width}px`,
    "--dp-welcome-install-button-width": startupPreview ? `${WELCOME_INSTALL_BUTTON_WIDTH}px` : undefined,
    "--dp-frame-height": `${frame.height}px`,
    "--dp-phone-popup-max-height": `${frame.height * PHONE_POPUP_MAX_HEIGHT_RATIO}px`,
    /* 不在架详情的窄内容列：单视频素材与三格信息条都按 Phone 画板宽（360）排，
       三个画板同宽，尺寸仍取自 FRAMES，不在 CSS 里手写。 */
    "--dp-narrow-content-w": `${(FRAMES.find((item) => item.id === "phone") || frame).width}px`,
    /* 单视频容器按画板宽 16:9 铺开：Phone 360、Pad 竖屏 800；Pad 横屏与竖屏同高，
       因此宽度取竖屏画板宽（800），背景色再左右拉满。 */
    "--dp-pad-portrait-w": `${(FRAMES.find((item) => item.id === "pad-portrait") || frame).width}px`,
    /* 内容区分栏数：屏数据覆盖 → layout-rules.js 的 FRAME_COLUMNS。 */
    "--dp-cols": cols,
    /* 整屏单列时，应用行在段内仍按多列排的列数（Figma Pad 排行稿）。 */
    "--dp-rows-columns": (screen.id === "search-result"
      ? SEARCH_RESULT_COLUMNS[frame.id]
      : ROW_COLUMNS[frame.id]) || 1,
    /* 搜索页键盘高度：同时用于键盘图与滚动容器的收尾内距。 */
    "--dp-search-keyboard-height": `${(SEARCH_KEYBOARD[frame.id] || SEARCH_KEYBOARD.phone).height}px`,
    /* 详情页截图轮播的高度：画板高度的固定比例（Phone 208 / Pad 竖 333 / Pad 横 208），
       比例本身是版式规则，不是手抄的设计值，尺寸仍随画板变化。 */
    "--dp-shot-height": `${Math.round(frame.height * 0.26)}px`,
    /* 嵌入屏的 iframe 顶端偏移＝内容区之上的壳层总高（见 device-preview.css 的 .dp-embed）。 */
    "--dp-embed-inset-top": `${insets.top}px`,
    /* 精选屏内容区穿透到壳层底下后，靠这两个值把首模块垫回壳层下沿、
       并在底部导航之后留出设计稿的 48dp（h-l1）收尾距离。 */
    "--dp-inset-top": `${insets.top}px`,
    "--dp-inset-bottom": `${insets.bottom}px`,
    "--dp-motion-fast": `${MOTION.fast.duration}ms`,
    "--dp-motion-overlay": `${MOTION.overlay.duration}ms`,
    "--dp-motion-base": `${MOTION.base.duration}ms`,
    /* 单应用横滑卡与 3 行横滑行的按压统一取 press 档。 */
    "--dp-motion-press": `${MOTION.press.duration}ms`,
    "--dp-ease-press": MOTION.press.easing,
    "--dp-motion-enter": `${MOTION.enter.duration}ms`,
    "--dp-motion-exit": `${MOTION.exit.duration}ms`,
    "--dp-motion-slow": `${MOTION.slow.duration}ms`,
    "--dp-ease-standard": MOTION.base.easing,
    "--dp-ease-enter": MOTION.enter.easing,
    "--dp-ease-exit": MOTION.exit.easing,
    /* 全站弹层遮罩统一：颜色一律 scrim_dialog_alert；模糊按场景分档 ——
       查看评论 / 更新详情 / 小编详情 12dp，确认类与写评论无模糊。 */
    "--dp-scrim-blur-12": "12px",
    ...(immersiveHero
      ? {
        "--dp-immersive-hero-h": `${immersiveHero.height}px`,
        "--dp-immersive-header-overlap": `${IMMERSIVE_DETAIL.headerOverlap}px`,
        ...(immersiveTone ? { "--dp-immersive-tone-rgb": immersiveTone } : {}),
      }
      : {}),
  };

  /* 分类页是整屏固定分栏（左 Sidebar + 右 Chips / 应用列表），
     与普通滚动页的留白、滚动规则不同。这里按当前内容带判断，
     因此游戏频道与「游戏」二级 Tab 里的分类同样会带上标记。 */
  const categoryLayout = bands.some((band) => band.type === "categoryPage");

  /* inline Tab 插在头部信息之后：详情稿的顺序是 Header → 信息条 → Tab → 页面内容。
     插入点取最后一条 metaStats 之后，Tab 因此和内容一起滚动，
     不占壳层高度，也不影响顶部遮罩档位。 */
  const inlineTabIndex = inlineSegmentedTab
    ? Math.max(0, bands.reduce((last, band, index) => (band.type === "metaStats" ? index : last), 0))
    : -1;

  /* 小编推荐二级页的语义：秒玩用小游戏素材与 999 图标，其它频道仍用应用语义。 */
  const embeddedEditorType = editorHero?.appType || (channel === "play" ? "小游戏" : "应用");
  const embeddedEditorApps = embeddedEditorType === "小游戏"
    ? (bandPool?.game || [])
    : (bandPool?.app || []);
  const embeddedEditorCovers = (
    channel === "game" || channel === "play" ? BANNER_COVERS.game : BANNER_COVERS.regular
  ).map(assetUrl);
  const embeddedEditorBlocks = Array.isArray(editorHero?.__editorBlocks)
    ? editorHero.__editorBlocks
    : null;

  /* 内容带渲染器：详情页的三段 panel 也复用它，模块种类与顺序仍由屏数据决定。 */
  const openShelfMore = interactive ? (title, items, poolKey) => {
    actions?.openShelfMore?.(title, items, isPlayChannel, poolKey);
  } : undefined;
  /* 排行卡（v2_app_rank / minigame_tops）卡内标题：进同一张排行卡二级页，
     内容区用二级页面应用列表（v2_secondary_page_app_list）。 */
  const openRankTitle = interactive ? (spec) => {
    actions?.openRankTitle?.(spec);
  } : undefined;

  const renderBand = (band, index, keyPrefix = "") => {
    const Band = BANDS[band.type];
    if (!Band) return null;
    return (
      <Band
        band={band}
        apps={bandPool}
        channel={channel}
        kind={frame.kind}
        frameId={frame.id}
        frameHeight={frame.height}
        cols={cols}
        index={index}
        /* 秒玩：小游戏列表 / 「秒玩」按钮不做应用详情跳转；小编卡片走 onOpenEditor，不受影响。 */
        onOpen={isPlayChannel ? undefined : handleOpen}
        onShelfMore={openShelfMore}
        onReviewOpen={setReviewPopover}
        reviewFilter={reviewFilter}
        onReviewFilter={setReviewFilter}
        onWriteReview={() => setWriteReviewOpen(true)}
        appInfoPreview={appInfoPreview}
        appInfoExpanded={appInfoPreview ? !collapsedAppInfoSample : appInfoExpanded}
        onToggleAppInfo={appInfoPreview
          ? () => setCollapsedAppInfoSample((collapsed) => !collapsed)
          : () => setAppInfoExpanded((expanded) => !expanded)}
        onOpenEditor={(scheme, hero, rect) => {
          if (!interactive) return;
          if (frame.kind === "pad") actions?.openEditorDetail?.(scheme, hero);
          else setEditorFloat({ scheme, hero });
        }}
        unlisted={unlistedDetail}
        key={`${keyPrefix}${band.type}-${index}`}
      />
    );
  };

  const renderDetailPanel = (index, keyPrefix) => index === DETAIL_GIFT_TAB && showGiftTab
    ? <section className="dp-band dp-detail-gifts" aria-label="礼包列表">
      <div className="dp-updates-card">
        {DETAIL_GIFTS.map((gift) => <DetailGiftRow key={`${giftAppKey}:${gift.id}`} gift={gift}
          state={giftSession.itemState(giftAppKey, gift.id)} immersive={immersiveDetail} onFeedback={giftSession.feedback}
          onToggle={() => giftSession.toggle(giftAppKey, gift.id)}
          onClaim={(trigger) => giftSession.claim(giftAppKey, gift.id, giftApp?.name, trigger)} />)}
      </div>
    </section>
    : (detailBandSets?.contents[index] || []).map((band, position) => renderBand(band, position, keyPrefix));

  return (
    <div
      ref={frameRef}
      className={["dp-frame", `dp-frame-${frame.kind}`, frame.id !== frame.kind ? `dp-frame-${frame.id}` : ""].filter(Boolean).join(" ")}
      style={style}
      /* 沉浸式详情复用普通详情三屏的版式作用域：屏数据用 styleScreen 指定，
         数据 / 取数 / 记忆键仍走真实 screen.id。 */
      data-screen={screen.styleScreen || screen.id}
      data-startup={startupPreview || undefined}
      data-detail={detailTabbed ? "true" : undefined}
      data-immersive={immersiveHero ? "true" : undefined}
      data-unlisted={unlistedDetail ? "true" : undefined}
      data-theme={immersiveHero ? "dark" : undefined}
      data-download-state={isPhoneDownloads || isPadDownloads ? (downloadDeleteModalOpen ? "confirm" : downloadHasTask ? "task" : "empty") : undefined}
      data-layout={categoryLayout ? "category" : undefined}
      /* 当前一级 Tab 序号：游戏频道只有「排行」（2）带二级 Tab，
         内容区留白规则按这个值区分同一屏的不同 Tab。 */
      data-tab={tab}
      data-frame={frame.id}
      data-embed={embed ? "true" : "false"}
      data-search-state={searchTyping ? "input" : undefined}
      data-search-keyboard={screen.id === "search" ? (showSearchKeyboard ? "open" : "closed") : undefined}
      data-scroll-under-chrome={screen.scrollUnderChrome || isPhoneDownloads || isPadDownloads ? "true" : "false"}
      data-editor-detail={screen.editorScheme ? "true" : "false"}
      data-overlay={overlay ? "true" : "false"}
      onPointerDown={() => interactive && setPressed(true)}
      onPointerUp={() => setPressed(false)}
      onPointerCancel={() => setPressed(false)}
      data-pressed={pressed ? "true" : "false"}
    >
      {shell.statusBar && <ShellStatusBar kind={frame.kind} />}
      {shell.titleBar && ((screen.id === "search" || screen.id === "search-result") || !(frame.kind === "pad" && (shell.tabs || screen.editorScheme))) && (
        <ShellTitleBar
          variant={titleBarVariantFor(shell.titleBar)}
          kind={frame.kind}
          title={detailTitle || shell.titleBar.title}
          padTitle={shell.titleBar.padTitle}
          padCenteredSearch={screen.id === "shelf-more" && frame.id === "pad-landscape"}
          query={titleQuery}
          back={shell.titleBar.back}
          icons={shell.titleBar.icons}
          onBack={() => interactive && ((screen.id === "search" || screen.id === "search-result")
            ? actions?.exitSearch?.()
            : actions?.goBack?.())}
          /* 沉浸式详情整页常驻暗色，只有顶部浮钮按设计跟随系统主题；
             标题文字与其余壳层仍取帧上的 data-theme=dark。 */
          floatingSystemTheme={immersiveHero && theme === "light"}
          onSearch={() => interactive && actions?.openSearch?.()}
          onDownload={() => interactive && actions?.titleAction?.("download")}
          onMore={() => {
            if (!interactive) return;
            if (screen.id === "mine") {
              actions?.titleAction?.("settings");
              return;
            }
            toggleDetailMenu();
            actions?.titleAction?.("more");
          }}
          onExternal={() => interactive && actions?.external?.()}
          searchFlow={screen.id === "search" || screen.id === "search-result"}
          searchTabs={screen.id === "search" && frame.id === "pad-landscape" && shell.tabs
            ? { items: shell.tabs.items, active: tab, onChange: handleTab, tone: navTone, containerRef: channelTabsRef }
            : undefined}
          searchEditable={Boolean(search?.editable)}
          searchActive={Boolean(search?.active)}
          onSearchChange={search?.onChange}
          onSearchSubmit={search?.onSubmit}
          onClear={search?.onClear}
          padFixedSearch={Boolean(shell.titleBar?.padFixedSearch) && frame.id === "pad-landscape"}
          padSearchFixed={Boolean(shell.titleBar?.padSearchFixed) && frame.kind === "pad"}
        />
      )}
      {/* Pad 一级页的顶栏是「二级 Tab +（右侧）展开态搜索框」同一行（产品框架），
          Phone 仍是独立一行的频道 Tab。两者都是站点组件，只是排布不同。 */}
      {shell.tabs && frame.kind === "pad" && screen.id !== "search" && (
        <ShellPadTitleBar
          items={shell.tabs.items}
          active={tab}
          onChange={handleTab}
          tone={navTone}
          tabsRef={channelTabsRef}
          query={searchInput ? searchInput.query || "" : titleQuery || ""}
          icons={["download"]}
          /* 浮窗里点搜索框只进入输入态并唤起键盘，不再切换键盘开合；
             收起键盘由「键盘 + 搜索浮窗之外的热区」负责（见浮窗宿主层）。 */
          onSearch={searchInput
            ? () => searchInput.onActivate?.()
            : () => interactive && actions?.openSearch?.()}
          /* 清除只清空输入，不关闭浮窗；没有内容时不渲染这一颗按钮。 */
          onClear={searchInput ? searchInput.onClear : undefined}
          searchEditable={Boolean(searchInput)}
          searchActive={Boolean(searchInput?.active)}
          onSearchChange={searchInput?.onChange}
          onSearchSubmit={searchInput?.onSubmit}
          /* 顶栏空白也是热区：键盘弹着时只收起键盘，键盘已收起才收起整条浮窗。 */
          onDismiss={searchInput
            ? () => (searchInput.keyboard
              ? actions?.dismissSearchKeyboard?.()
              : actions?.dismissSearch?.())
            : undefined}
          onTitleAction={(key) => interactive && actions?.titleAction?.(key)}
          /* Pad 一级频道页保持原「Tab + 展开搜索 + 下载」；V05 只用于二级详情。 */
          variant="default"
          onExternal={() => interactive && actions?.external?.()}
          onClose={() => interactive && actions?.goBack?.()}
        />
      )}
      {shell.tabs && frame.kind !== "pad" && (
        <ShellChannelTabs
          items={shell.tabs.items}
          active={tab}
          onChange={handleTab}
          tone={navTone}
          containerRef={channelTabsRef}
        />
      )}
      {segmentedTab && !inlineSegmentedTab && (
        <ShellSegmentedTabs
          items={segmentedTab.items}
          active={segTab}
          onChange={handleSegmentedTab}
          inline={false}
        />
      )}
      {/* 顶部 ScrollOverlay：系统层，覆盖整机顶端的 96/144/200（Phone）；
          Pad 有 Segmented Tab 时 144，其余 96，
          从屏幕 y=0 起铺；内容在顶部时不显示，开始滚动后渐显。
          壳层（状态栏 / 搜索栏 / Tab）由 CSS 压在遮罩之上。 */}
      {(!embed || screen.scrollUnderChrome) && (
        <div
          className={`dp-scroll-top-overlay system-demo-overlay-${overlaySize}`}
          ref={topOverlayRef}
          data-visible={(embed ? embedEdge.scrolled : edge.scrolled) ? "true" : "false"}
          aria-hidden="true"
        />
      )}
      {/* 内容区外面再包一层：滚动发生在里层 .dp-scroll，遮罩挂在外层，
          因此它贴在「可见区域」的底部，不会跟着内容滚走。 */}
      <div className="dp-content" ref={contentRef} data-embed={embed ? "true" : "false"}>
        {screen.editorScheme ? (
          <EditorDetailCard
            scheme={screen.editorScheme}
            presentation="page"
            hero={editorHero || {
              cover: embeddedEditorCovers[0],
              title: screen.editorScheme === "editor-single" ? "小编推荐单个" : "小编推荐多应用",
              description: screen.editorScheme === "editor-single"
                ? "一款真正能提升效率的应用"
                : "一组覆盖校园常用场景的应用",
              icons: screen.editorScheme === "editor-multi"
                ? (embeddedEditorApps || []).slice(0, 4).map((item) => ({
                  src: item.iconUrl || "",
                  alt: item.appName || item.name || "应用名称",
                }))
                : [],
              app: screen.editorScheme === "editor-single"
                ? appToRecord((embeddedEditorApps || [])[0], embeddedEditorType)
                : null,
            }}
            blocks={embeddedEditorBlocks || editorDetailBlocks(
              screen.editorScheme,
              embeddedEditorApps,
              embeddedEditorCovers,
            )}
            normalize={!embeddedEditorBlocks}
            appType={embeddedEditorType}
            onOpenApp={isPlayChannel ? undefined : (row) => {
              const matched = matchPoolApp(
                embeddedEditorType === "小游戏" ? pool?.game : pool?.app,
                row?.appName,
              );
              handleOpen(matched || {
                id: "editor:" + (row?.appName || "app"),
                name: row?.appName || "应用名称",
                tagline: row?.description || "",
                description: row?.description || "",
                iconUrl: row?.iconUrl || "",
              }, embeddedEditorType === "小游戏" ? "game" : "app");
            }}
            frameKind={frame.id}
            onClose={() => interactive && actions?.goBack?.()}
          />
        ) : embed ? (
          measuredInsetKey === insetKey ? (
            <ScreenEmbed
              embed={embed}
              theme={theme}
              insets={insets}
              frameKind={frame.kind}
              sharedApps={embedAppPool}
              onOverlay={handleOverlay}
              onScroll={handleEmbedScroll}
              onReady={applyNavTone}
              onOpenApp={handleEmbeddedOpen}
              onOpenEditor={handleEmbeddedOpenEditor}
              resetKey={`${screen.id}:${frame.id}`}
            />
          ) : null
        ) : (
          <>
            <div
              className="dp-scroll"
              data-history-empty={screen.id === "install-history" && historyEmpty || undefined}
              data-uninstall-empty={uninstallListEmpty || undefined}
              data-frame={frame.id}
              ref={scrollRef}
              onScroll={measureEdge}
            >
              {screen.id === "featured" && resourceFeedback && <ResourceLoadingPreview theme={theme} {...resourceFeedback} />}
              {screen.id === "install-history" && historyEmpty ? (
                <div className="dp-history-empty">
                  <DownloadEmptyState title="近半年暂无安装记录"
                    onFindMore={() => interactive && actions?.selectNav?.("home")} />
                </div>
              ) : searchTyping ? (
                <SearchSuggest
                  apps={bandPool}
                  query={search.query}
                  frameId={frame.id}
                  onSubmit={search.onSubmit}
                  onOpen={handleOpen}
                />
              ) : detailBandSets ? (
                <>
                  {detailBandSets.prefix.map((band, index) =>
                    renderBand(band, index, "detail-prefix-"))}
                  {segmentedTab && (
                    <div className="dp-band dp-inline-segmented-tab" data-band="inlineSegmentedTab">
                      <ShellSegmentedTabs
                        items={detailTabOrder.map((index) => index === DETAIL_GIFT_TAB ? "礼包" : segmentedTab.items[index])}
                        active={detailTabOrder.indexOf(segTab)}
                        onChange={handleSegmentedTab}
                        inline
                        fitLabels
                      />
                    </div>
                  )}
                  {/* 只有 Tab 下方这一段参与横向切换：
                      头部 / 信息条 / Tab 是同一份 DOM，不随切换重建。 */}
                  <div
                    className="dp-detail-tab-viewport"
                    data-tab={segTab}
                    onTouchStart={handleDetailTouchStart}
                    onTouchEnd={handleDetailTouchEnd}
                  >
                    {detailTransition ? (
                      <div
                        className="dp-detail-tab-panel is-outgoing"
                        data-direction={detailTransition.direction}
                        aria-hidden="true"
                        inert={true}
                      >
                        {renderDetailPanel(detailTransition.from, `detail-out-${detailTransition.token}-`)}
                      </div>
                    ) : null}
                    {/* key 只跟段序号：过渡状态清空时不能重挂载当前面板，
                        否则图片会重新加载，出现闪白。 */}
                    <div
                      className={"dp-detail-tab-panel is-active"
                        + (detailTransition && detailTransition.to === segTab ? " is-entering" : "")}
                      data-direction={detailTransition && detailTransition.to === segTab
                        ? detailTransition.direction
                        : 0}
                      key={`detail-panel-${segTab}`}
                    >
                      {liveLinkPreview && segTab === 0 && (
                        <div className="dp-detail-livelink-slot">
                          <div className="dp-detail-livelink">
                            <img className="dp-detail-livelink-art" src={assetUrl("/device-preview/livelink-art.png")} alt="" />
                            <span className="dp-detail-livelink-copy">超值活动：无畏契约周年庆送好礼，赢VP点券&拯救者平板</span>
                            <span className="dp-detail-livelink-arrow" aria-hidden="true">
                              <img src={assetUrl("/device-preview/livelink-chevron.svg")} alt="" />
                            </span>
                          </div>
                        </div>
                      )}
                      {renderDetailPanel(segTab, `detail-panel-${segTab}-`)}
                    </div>
                  </div>
                </>
              ) : (
                bands.map((band, index) => {
                  const Band = BANDS[band.type];
                  if (!Band) return null;
                  const node = (
                    <Band
                      band={(isPhoneDownloads || screen.id === "updates" && frame.kind === "phone") && band.type === "appGrid" ? { ...band, title: downloadDeleteModalOpen ? "大家都在用" : band.title, scroll: true, apps: { ...band.apps, count: 14, from: 1 } } : screen.id === "uninstall" && band.type === "chipsTab" ? { ...band, entries: uninstallFilterEntries } : band}
                      apps={(isPhoneDownloads || screen.id === "updates" && frame.kind === "phone") && band.type === "appGrid" ? { ...bandPool, app: [...bandPool.app.slice(0, 5), bandPool.app[0], ...bandPool.app.slice(5), bandPool.app[1], bandPool.app[2]] } : bandPool}
                      tasks={(isPhoneDownloads || isPadDownloads) && band.type === "downloadList" ? downloadTaskIndexes.map((index) => (downloadSession?.apps || (isPadDownloads ? bandPool.downloadTasks : bandPool.app))[index]) : undefined}
                      downloadError={screen.id === "downloads" ? downloadBranch === 3 : screen.id === "updates" && mineBranch === 8}
                      hasTask={!(isPhoneDownloads || isPadDownloads) || downloadHasTask}
                      ignoredUpdates={ignoredUpdates}
                      onIgnoreUpdate={ignoreUpdate}
                      onRestoreUpdate={restoreUpdate}
                      updateSession={updateSession}
                      onUpdateDetails={setUpdateDetail}
                      updateStartSignal={updateStartSignal}
                      historyGame={screen.id === "install-history" && segTab === 1}
                      onSearchFeedback={interactive && band.emptyFeedbackQuery !== undefined ? actions?.openSearchFeedback : undefined}
                      searchTerm={screen.id === "search-result" ? shell.titleBar?.query : undefined}
                      paused={downloadPaused}
                      pausedTasks={downloadTaskIndexes.map((index) => padPausedTasks[index])}
                      onToggleTask={(index, paused) => setPadPausedTasks((current) => ({ ...current, [downloadTaskIndexes[index]]: paused }))}
                      onShowDeleteModal={isPhoneDownloads || isPadDownloads ? (_, index) => {
                        setDownloadDeleteIndex(downloadTaskIndexes[index]);
                        setDownloadDeleteModalOpen(true);
                      } : undefined}
                      onFindMore={() => interactive && (screen.id === "ignored-updates" ? actions?.goBack?.() : actions?.openScreen?.("featured"))}
                      channel={channel}
                      kind={frame.kind}
                      frameId={frame.id}
                      cols={cols}
                      index={index}
                      memory={band.type === "categoryPage" ? memory : undefined}
                      memoryKey={band.type === "categoryPage" ? `${scrollMemoryKey}:category` : undefined}
                      active={band.type === "categoryPage" || band.type === "downloadList" ? active : undefined}
                      filterIndex={band.type === "uninstallList" || band.type === "chipsTab" ? uninstallFilter : undefined}
                      onFilterChange={band.type === "chipsTab" ? handleUninstallFilterChange : undefined}
                      previewAction={band.type === "privacyModes" ? previewPopup?.privacyAction : undefined}
                      onPreviewClose={band.type === "privacyModes" ? onClosePreviewPopup : undefined}
                      items={band.type === "uninstallList" ? currentUninstallItems : undefined}
                      selectedKeys={band.type === "uninstallList" ? uninstallSelectedKeys : undefined}
                      onToggleKey={band.type === "uninstallList" ? handleToggleUninstallKey : undefined}
                      /* 秒玩：主内容区的小游戏列表 / 「秒玩」按钮不进入应用详情。 */
                      onOpen={isPlayChannel ? undefined : handleOpen}
                      onShelfMore={openShelfMore}
                      onOpenRankTitle={openRankTitle}
                      onReviewOpen={setReviewPopover}
                      reviewFilter={reviewFilter}
                      onReviewFilter={setReviewFilter}
                      onWriteReview={() => setWriteReviewOpen(true)}
                      appInfoExpanded={appInfoExpanded}
                      onExpandAppInfo={() => setAppInfoExpanded(true)}
                      onOpenScreen={(target) => {
                        if (interactive) actions?.openScreen?.(target);
                      }}
                      onSelectNav={(target) => {
                        if (interactive) actions?.selectNav?.(target);
                      }}
                      onOpenEditor={(scheme, hero, rect) => {
                        /* Pad 直接进入独立二级页；Phone 保留页内浮层。 */
                        if (!interactive) return;
                        if (frame.kind === "pad") actions?.openEditorDetail?.(scheme, hero);
                        else setEditorFloat({ scheme, hero });
                      }}
                      mineBranch={mineBranch}
                      retryShelf={screen.id === "mine" && mineShelfFailures
                        ? (band.type === "minePair"
                          ? (type) => mineShelfFailures[type] ? () => onRetryMineShelf(type) : undefined
                          : mineShelfFailures[band.type] ? () => onRetryMineShelf(band.type) : undefined)
                        : undefined}
                      downloadSession={downloadSession || { indexes: downloadTaskIndexes, apps: downloadTaskRecords(pool, frame.kind === "pad") }}
                      currentUpdateApps={currentUpdateApps}
                      key={`${band.type}-${index}`}
                    />
                  );
                  if (index !== inlineTabIndex) return node;
                  /* 详情页的内联 Tab 与 Header / 信息条同处一个滚动区：
                     设计稿的 56dp 行高在这里由数据带补齐，滚动时整块一起走。 */
                  return (
                    <React.Fragment key={`detail-tab-after-${index}`}>
                      {node}
                      <div className="dp-band dp-inline-segmented-tab" data-band="inlineSegmentedTab">
                        <ShellSegmentedTabs
                          items={segmentedTab.items}
                          active={segTab}
                          onChange={handleSegmentedTab}
                          inline
                        />
                      </div>
                    </React.Fragment>
                  );
                })
              )}
            </div>
            {/* 有底部导航时，底部遮罩由 Bottom Navigation 的 ScrollOverlay 常驻承担，
                这里不再叠一层，避免两块渐隐在交界处形成硬切。 */}
            {!showNav && (
              <div
                className="dp-scroll-overlay"
                data-visible={edge.scrolled && !edge.atEnd ? "true" : "false"}
                aria-hidden="true"
              />
            )}
          </>
        )}
      </div>
      {shell.sheet && <Sheet />}
      {showSearchKeyboard && <SearchKeyboard frameId={frame.id} />}
      {showKeyboard && <Keyboard />}
      {/* 底部导航与底部操作条互斥（真实的二级页面只出现一个）。
          两者都自带 Home Indicator，因此只有都不出现时才单独补一条。 */}
      {showNav && (
        <ShellBottomNav
          kind={frame.kind}
          active={nav}
          onSelect={(id) => {
            setNav(id);
            if (interactive) actions?.selectNav?.(id);
          }}
        />
      )}
      {shell.bottomAction && !uninstallListEmpty && !(["updates", "ignored-updates"].includes(screen.id) && !hasUpdates) && !((isPhoneDownloads || isPadDownloads) && !downloadHasTask) && (
        <ShellBottomAction
          action={bottomInstallAction}
          disabled={screen.id === "uninstall" && uninstallSelectionStats.count === 0}
          buttons={
            screen.id === "uninstall" && uninstallSelectionStats.count > 0
              ? [
                  [
                    `一键卸载（${uninstallSelectionStats.count}个，${
                      uninstallSelectionStats.totalMb >= 1024
                        ? (uninstallSelectionStats.totalMb / 1024).toFixed(1) + "GB"
                        : uninstallSelectionStats.totalMb + "MB"
                    }）`,
                    "button-green",
                  ],
                ]
              : isPhoneDownloads ? [[`${downloadTaskIndexes.length > 1 ? "全部" : ""}${downloadPaused ? "继续" : "暂停"}`, "button-green"]] : isPadDownloads ? [[`${downloadTaskIndexes.length > 1 ? "全部" : ""}${padAllPaused ? "继续" : "暂停"}`, "button-green"]] : screen.id === "updates" ? [[updatesPaused ? "暂停更新" : `一键更新（${currentUpdateDownloadMb} MB）`, "button-green"]] : shell.bottomAction.buttons
          }
          onPress={() => {
            if (!interactive) return;
            if (detailTabbed && giftSession) {
              if (giftSession.installStatus(giftAppKey) !== "installed") giftSession.install(giftAppKey);
              return;
            }
            if (screen.id === "ignored-updates") { setIgnoredUpdates([]); return; }
            if (screen.id === "updates") {
              if (updatesPaused) {
                updateSession?.pauseAll();
                setUpdatesPaused(false);
              } else {
                updateSession?.startAll(currentUpdateApps);
                setUpdateStartSignal((value) => value + 1);
                setUpdatesPaused(true);
              }
              return;
            }
            if (isPadDownloads) {
              const paused = !padAllPaused;
              setPadPausedTasks({ 0: paused, 1: paused, 2: paused, 4: paused });
              return;
            }
            if (isPhoneDownloads) {
              setDownloadPaused((value) => !value);
              return;
            }
            if (screen.id === "uninstall") {
              if (uninstallSelectionStats.count > 0) {
                /* 勾选状态不做记录，每次唤起弹窗时都重新要求勾选 */
                setModalDontRecoverChecked(false);
                setUninstallModalOpen(true);
              }
              return;
            }
            actions?.pressAction?.();
          }}
        />
      )}
      {!showNav && !showSearchKeyboard && (!shell.bottomAction || uninstallListEmpty || (["updates", "ignored-updates"].includes(screen.id) && !hasUpdates) || ((isPhoneDownloads || isPadDownloads) && !downloadHasTask)) && (shell.homeIndicator ?? ALWAYS_SHELL.homeIndicator) && (
        <ShellHomeIndicator />
      )}
      {/* 下载管理 · 删除下载确认弹窗（Figma 5778:181441） */}
      {(isPhoneDownloads || isPadDownloads) && downloadDeleteModalOpen && (
        <div
          className="dp-download-modal-backdrop"
          data-closing={downloadDeleteExit.closing ? "true" : "false"}
          onClick={closeDownloadDelete}
        >
          <div
            className="dp-download-modal-card"
            aria-label="删除下载"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="dp-download-modal-header system-scrollbar">
              <h4 className="dp-download-modal-title">删除下载</h4>
              <p className="dp-download-modal-desc">
                这将清空当前下载进度，确认删除下载任务？
              </p>
            </div>
            <div className="dp-download-modal-actions">
              <ButtonSpecimen size="L" appearance="default" label="取消" onInspect={closeDownloadDelete} />
              <ButtonSpecimen size="L" label="删除下载" onInspect={() => {
                if (previewPopup) return closeDownloadDelete();
                setDownloadTaskIndexes((indexes) => indexes.filter((index) => index !== downloadDeleteIndex));
                closeDownloadDelete();
              }} />
            </div>
            {!isPadDownloads && <ShellHomeIndicator />}
          </div>
        </div>
      )}
      {["updates", "ignored-updates"].includes(screen.id) && frame.kind === "pad" && updateDetail && (
        <div
          className="dp-uninstall-modal-backdrop is-pad dp-update-detail-backdrop"
          data-closing={updateDetailExit.closing ? "true" : "false"}
          onClick={updateDetailExit.close}
        >
          <div className="dp-update-detail" role="dialog" aria-modal="true" aria-label="更新详情" onClick={(event) => event.stopPropagation()}>
            <ShellTitleBar variant="title" title="更新详情" kind="pad" back={false} icons={["close"]} onClose={updateDetailExit.close} />
            <div className="dp-update-detail-body"><div className="dp-update-detail-scroll system-scrollbar" tabIndex={0} aria-label={`${updateDetail.app.name}更新内容`}>
              {updateDetail.app.updateNotes || UPDATE_DETAIL_COPY}
            </div></div>
            {screen.id !== "ignored-updates" && <div className="dp-update-detail-actions"><ButtonSpecimen appearance="ghost-green" size="M" label="忽略更新" onInspect={previewPopup ? updateDetailExit.close : () => ignoreUpdate(updateDetail.app)} /></div>}
          </div>
        </div>
      )}
      {/* 详情页「更多」菜单：白卡 208 宽、内边距 8，条目 40 高；点击卡外或 Esc 关闭。 */}
      {detailMenu && !detailNoticeOpen && (
        <>
          <button
            className="dp-detail-menu-scrim"
            type="button"
            aria-label="关闭菜单"
            onClick={() => setDetailMenu(null)}
          />
          <div
            className="dp-detail-menu"
            role="menu"
            aria-label="更多操作"
            /* 沉浸式详情整页锁暗色，这个菜单是帧的直接子节点会一直取暗色 token；
               浅色系统下打标记，CSS 只把颜色变量换回浅色档，跟随系统主题。 */
            data-system-theme={immersiveHero && theme === "light" ? "light" : undefined}
            style={{ top: `${detailMenu.top}px`, right: `${detailMenu.right}px` }}
          >
            {DETAIL_MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                className="dp-detail-menu-item"
                type="button"
                role="menuitem"
                onClick={() => setDetailMenu(null)}
              >
                <span
                  className="dp-detail-menu-icon"
                  style={{ "--icon-url": `url("${assetUrl(item.icon)}")` }}
                  aria-hidden="true"
                />
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
      {/* Pad 评论卡片浮层：横屏 50% / 竖屏 70% 宽，统一以横屏高度的 50% 封顶。 */}
      {reviewPopover && frame.kind === "pad" && (
        <div
          className="dp-review-popover"
          role="dialog"
          aria-modal="true"
          aria-label="评论详情"
          data-closing={reviewPopoverExit.closing ? "true" : "false"}
          /* 与写评论一致：浮层卡片与遮罩跟随应用主题，不跟沉浸式详情页的暗色。 */
          data-theme={theme === "dark" ? "dark" : "light"}
        >
          <button
            className="dp-review-popover-backdrop"
            type="button"
            aria-label="关闭评论详情"
            onClick={closeReviewPopover}
          />
          <div className="dp-review-popover-card">
            <ShellTitleBar variant="title" title="查看评论" kind="pad" back={false} icons={["close"]} onClose={closeReviewPopover} />
            <ReviewRow
              entry={reviewPopover}
              index={0}
              kind={frame.kind}
              expanded
              isPopover
            />
          </div>
        </div>
      )}
      {writeReviewOpen && (
        <WriteReviewSheet
          kind={frame.kind}
          frameId={frame.id}
          theme={theme}
          onClose={previewPopup ? onClosePreviewPopup : () => setWriteReviewOpen(false)}
        />
      )}
      {editorFloat && (
        <EditorDetailFloat
          scheme={editorFloat.scheme}
          hero={editorFloat.hero}
          frame={frame}
          blocks={editorDetailBlocks(
            editorFloat.scheme,
            editorFloat.hero?.appType === "小游戏" ? (bandPool?.game || []) : (bandPool?.app || []),
            (editorFloat.hero?.appType === "小游戏" || channel === "game"
              ? BANNER_COVERS.game
              : BANNER_COVERS.regular).map(assetUrl),
          )}
          onOpenApp={isPlayChannel ? undefined : (row) => {
            const isMinigame = editorFloat.hero?.appType === "小游戏";
            const matched = matchPoolApp(isMinigame ? pool?.game : pool?.app, row?.appName);
            setEditorFloat(null);
            handleOpen(matched || {
              id: "editor:" + (row?.appName || "app"),
              name: row?.appName || "应用名称",
              tagline: row?.description || "",
              description: row?.description || "",
              iconUrl: row?.iconUrl || "",
            }, isMinigame ? "game" : "app");
          }}
          onClose={() => setEditorFloat(null)}
        />
      )}

      {screen.id === "uninstall" && uninstallResult && !pendingUninstall && (
        <div className="dp-uninstall-toast" role="status" aria-label={`${uninstallResult.count}个应用卸载成功`}>
          <UninstallFeedbackSample kind="toast" theme={theme} label={`${uninstallResult.count}个应用卸载成功`} />
        </div>
      )}
      {/* 空间管理 · 二次确认卸载弹窗与遮罩（位于机身最顶层） */}
      {screen.id === "uninstall" && (uninstallModalOpen || uninstallLoading) && (
        <div
          className={"dp-uninstall-modal-backdrop is-" + (frame.kind === "pad" ? "pad" : "phone")}
          data-closing={closeUninstallModal.closing ? "true" : "false"}
          onClick={() => {
                    if (uninstallLoading) return;
                    setModalDontRecoverChecked(false);
                    closeUninstallModal.close();
                  }}
        >
          <div
            className="dp-uninstall-modal-card"
            data-dialog="uninstall-confirm"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby={uninstallLoading ? undefined : "dp-uninstall-modal-title"}
            aria-label={uninstallLoading ? "正在卸载，请等待..." : undefined}
            aria-busy={uninstallLoading || undefined}
          >
            <div className="dp-uninstall-confirm-content" data-loading={uninstallLoading || undefined}>
            <div className="dp-uninstall-modal-header system-scrollbar">
              <img
                src={assetUrl("/icons/figma/ic_warning_circle.svg")}
                alt=""
                className="dp-uninstall-modal-icon"
                aria-hidden="true"
              />
              <div className="dp-uninstall-modal-title" id="dp-uninstall-modal-title">
                卸载 {uninstallSelectionStats.count} 个应用
              </div>
              <p className="dp-uninstall-modal-desc">
                将卸载应用并删除所有应用数据，如卸载预装应用时可能需二次确认
              </p>
            </div>

            <div className="dp-uninstall-modal-actions">
              <div
                className={"dp-uninstall-modal-check-row" + (modalDontRecoverChecked ? " is-checked" : "")}
                onClick={() => setModalDontRecoverChecked((prev) => !prev)}
                role="checkbox"
                aria-checked={modalDontRecoverChecked}
              >
                <span className="dp-uninstall-modal-check-box">
                  {modalDontRecoverChecked && (
                    <span className="dp-uninstall-modal-check-tick" aria-hidden="true" />
                  )}
                </span>
                <span className="dp-uninstall-modal-check-text">
                  卸载后聊天记录、文件等数据将无法恢复
                </span>
              </div>

              <div className="dp-uninstall-modal-buttons">
                {(frame.kind === "pad" ? ["取消", "确认卸载"] : ["确认卸载", "取消"]).map((label) => (
                  label === "取消"
                    ? <ButtonSpecimen key={label} size="L" appearance="default" label={label} onInspect={closeUninstallModal.close} />
                    : <ButtonSpecimen key={label} size="L" label={label} state={modalDontRecoverChecked ? "default" : "disabled"} onInspect={() => {
                      if (!modalDontRecoverChecked) return;
                      if (previewPopup) {
                        setModalDontRecoverChecked(false);
                        setPendingUninstall([...uninstallSelectedKeys]);
                        return;
                      }
                      const removed = [...new Set(currentUninstallItems
                        .filter((app) => uninstallSelectedKeys.has(app.appId || app.bundleId || app.name))
                        .map(updateAppKey))];
                      setModalDontRecoverChecked(false);
                      setUninstallResult(null);
                      if (removed.length >= 3) setPendingUninstall(removed);
                      else if (removed.length > 0) finishUninstall(removed);
                      setUninstallModalOpen(false);
                    }} />
                ))}
              </div>
            </div>
            </div>
            {uninstallLoading && (
              <div className="dp-uninstall-loading dp-uninstall-loading-in-place">
                <UninstallFeedbackSample kind="loading" theme={theme} label="正在卸载，请等待..." />
                <strong role="status">正在卸载，请等待...</strong>
              </div>
            )}
            {frame.kind === "phone" && <ShellHomeIndicator />}
          </div>
        </div>
      )}

    </div>
  );
}

/* ---------- 嵌入页应用卡 → 详情屏 ----------
 * 嵌入页（band-demo 瀑布流）的卡片标题是短名：「小红书」「B站」「网易云」，
 * 应用池里是 Apple 商店全名：「小红书 - 你的生活兴趣社区」。这里只做名称归一与
 * 最近匹配，真实评分 / 截图 / 开发者仍取池里的记录，不合成素材。 */
const EMBED_APP_ALIASES = [
  ["b站", "哔哩哔哩"],
  ["bilibili", "哔哩哔哩"],
  ["哔哩", "哔哩哔哩"],
  ["网易云", "网易云音乐"],
  ["滴滴", "滴滴出行"],
  ["12306", "铁路12306"],
];

const normalizeAppName = (value) =>
  String(value || "")
    .toLowerCase()
    .replace(/[\s\-—_·:：,.，。!！?？'"“”‘’()（）【】\[\]|/\\]+/g, "");

const matchPoolApp = (list, name) => {
  if (!Array.isArray(list) || list.length === 0) return null;
  const query = normalizeAppName(name);
  if (!query) return null;
  const aliased = EMBED_APP_ALIASES.find(([from]) => query === normalizeAppName(from));
  const needle = aliased ? normalizeAppName(aliased[1]) : query;
  let best = null;
  let bestScore = -1;
  for (const app of list) {
    const candidate = normalizeAppName(app?.name);
    if (!candidate) continue;
    let tier = -1;
    if (candidate === needle) tier = 3;
    else if (candidate.startsWith(needle)) tier = 2;
    else if (needle.startsWith(candidate)) tier = 1;
    else if (candidate.includes(needle) || needle.includes(candidate)) tier = 0;
    if (tier < 0) continue;
    /* 同档取长度差最小的一条：「QQ音乐」不会落到「QQ」。 */
    const score = tier * 1000 - Math.abs(candidate.length - needle.length);
    if (score > bestScore) {
      best = app;
      bestScore = score;
    }
  }
  return best;
};

/* ---------- 站点里的可交互设备 ----------
 * 屏栈与跳转规则全部来自 screens/index.js 的导航图，这里只负责前进 / 后退 / 换根。
 * 被点的应用会临时插到所属数据池首位，详情页的主视觉与截图轮播因此跟着手点的应用走。 */
export function InteractiveDevice({
  resourceFeedback = null,
  frameId = "phone",
  pool = {},
  theme = "light",
  startScreen = "explore",
  resetStackTo = null,
  onScreenChange,
  searchResultPreviewState = "default",
  widgetPreview4x2 = false,
  screenshotMedia,
  adxMedia,
  welcomePreviewRef,
  mineBranch = 0,
  mineShelfFailures,
  onRetryMineShelf,
  downloadBranch = 0,
  onDownloadBranchChange,
  uninstallEmpty = false,
  uninstallEmptyFilter = uninstallEmpty ? 1 : null,
  historyEmpty = false,
  detailNoticeOpen = false,
  liveLinkPreview = false,
  appInfoPreview,
  giftPreview = false,
  giftPreviewState = "default",
  onCloseDetailNotice,
}) {
  const welcomeSource = useRef(TAB_ROOTS.home);
  const detailNoticeLayerRef = useRef(null);
  const [ignoredUpdateApps, setIgnoredUpdateApps] = useState(() => {
    if (typeof window === "undefined") return [];
    try { const saved = JSON.parse(window.localStorage.getItem(IGNORED_UPDATES_STORAGE) || "[]"); return Array.isArray(saved) ? reconcileIgnoredUpdates(saved, updateAppRecords(pool)) : []; }
    catch { return []; }
  });
  useEffect(() => {
    try { window.localStorage.setItem(IGNORED_UPDATES_STORAGE, JSON.stringify(ignoredUpdateApps)); }
    catch { /* 存储不可用时仍保留本次预览会话。 */ }
  }, [ignoredUpdateApps]);
  const updateCandidates = useMemo(() => updateAppRecords(pool), [pool]);
  useEffect(() => {
    setIgnoredUpdateApps((current) => {
      const next = reconcileIgnoredUpdates(current, updateCandidates);
      return next.length === current.length ? current : next;
    });
  }, [updateCandidates]);
  const ignoredUpdateSession = { apps: ignoredUpdateApps, setApps: setIgnoredUpdateApps };
  const [downloadIndexes, setDownloadIndexes] = useState([0]);
  const [downloadPaused, setDownloadPaused] = useState(false);
  const [padPaused, setPadPaused] = useState({});
  // 更新任务由设备会话持有，切页不会重置下载进度或提前扣掉待更新数量。
  const [updateJobs, setUpdateJobs] = useState([]);
  const baseTasks = downloadTaskRecords(pool, frameId !== "phone");
  useEffect(() => {
    setDownloadIndexes(mineBranch === 1 || downloadBranch === 2 ? [] : [1, 3].includes(downloadBranch) ? [0, 1, 2, 3, 4] : [0]);
    setDownloadPaused(false);
    setPadPaused({});
    if (mineBranch === 1) setUpdateJobs((jobs) => jobs.map((job) => job.state === "complete" ? job : { ...job, state: "default", progress: 0 }));
  }, [downloadBranch, mineBranch]);
  const activeJobs = updateJobs.some((job) => ["downloading", "installing"].includes(job.state));
  useEffect(() => {
    if (!activeJobs) return undefined;
    const timer = window.setInterval(() => setUpdateJobs((jobs) => jobs.map((job) => {
      if (job.state === "installing") return { ...job, state: "complete" };
      if (job.state !== "downloading") return job;
      const progress = Math.min(100, job.progress + 5);
      return { ...job, progress, state: progress === 100 ? "installing" : "downloading" };
    })), 420);
    return () => window.clearInterval(timer);
  }, [activeJobs]);
  const updateSession = {
    startAll: (apps) => setUpdateJobs((jobs) => {
      const keys = new Set(apps.map(updateAppKey));
      return [
        ...jobs.map((job) => keys.has(updateAppKey(job.app)) && ["default", "paused"].includes(job.state)
          ? { ...job, state: "downloading" } : job),
        ...apps.filter((app) => !jobs.some((job) => updateAppKey(job.app) === updateAppKey(app)))
          .map((app) => ({ app, state: "downloading", progress: 0 })),
      ];
    }),
    pauseAll: () => setUpdateJobs((jobs) => jobs.map((job) => job.state === "downloading"
      ? { ...job, state: "paused" } : job)),
    completedKeys: updateJobs.filter((job) => job.state === "complete").map((job) => updateAppKey(job.app)),
    flowFor: (app) => {
      const job = updateJobs.find((item) => updateAppKey(item.app) === updateAppKey(app));
      return {
        state: job?.state || "default",
        progress: job?.progress || 0,
        onAction: () => setUpdateJobs((jobs) => {
          const existing = jobs.find((item) => updateAppKey(item.app) === updateAppKey(app));
          if (!existing) return [...jobs, { app, state: "downloading", progress: 0 }];
          return jobs.map((item) => item !== existing ? item : { ...item,
            state: item.state === "downloading" ? "paused" : item.state === "installing" ? "installing" : "downloading" });
        }),
      };
    },
  };
  const taskIndexes = [...downloadIndexes, ...updateJobs.flatMap((job, index) =>
    ["default", "complete"].includes(job.state) ? [] : [baseTasks.length + index])];
  const setTaskPaused = (index, paused) => {
    if (index < baseTasks.length) setPadPaused((current) => ({ ...current, [index]: paused }));
    else setUpdateJobs((jobs) => jobs.map((job, i) => i !== index - baseTasks.length || !["downloading", "paused"].includes(job.state)
      ? job : { ...job, state: paused ? "paused" : "downloading" }));
  };
  const downloadSession = {
    indexes: taskIndexes,
    setIndexes: (update) => {
      const next = typeof update === "function" ? update(taskIndexes) : update;
      setDownloadIndexes(next.filter((index) => index < baseTasks.length));
      // 删除任务只停止下载，不标记更新成功。
      setUpdateJobs((jobs) => jobs.map((job, index) => next.includes(baseTasks.length + index) || job.state === "complete"
        ? job : { ...job, state: "default", progress: 0 }));
      if (next.length === 0) onDownloadBranchChange?.(2);
    },
    paused: downloadPaused,
    setPaused: (update) => {
      const paused = typeof update === "function" ? update(downloadPaused) : update;
      setDownloadPaused(paused);
      setPadPaused(Object.fromEntries(downloadIndexes.map((index) => [index, paused])));
      setUpdateJobs((jobs) => jobs.map((job) => ["downloading", "paused"].includes(job.state)
        ? { ...job, state: paused ? "paused" : "downloading" } : job));
    },
    padPaused: { ...padPaused, ...Object.fromEntries(updateJobs.map((job, index) => [baseTasks.length + index, job.state === "paused"])) },
    setPadPaused: (update) => {
      const next = typeof update === "function" ? update(downloadSession.padPaused) : update;
      Object.entries(next).forEach(([index, paused]) => setTaskPaused(Number(index), paused));
    },
    apps: [...baseTasks, ...updateJobs.map((job) => ({ ...job.app, progress: job.progress,
      downloadState: job.state, downloadCopy: job.state === "installing" ? "下载完成，安装中" : `${job.progress}%` }))],
  };
  const [stack, setStack] = useState(() => [startScreen]);
  const previousFrameId = useRef(frameId);
  const [uninstallInitialFilter, setUninstallInitialFilter] = useState(0);
  /* 一级导航切换计数：探索嵌入页是常驻层，切回时屏 id 不变，
     用它驱动内容区重播一次进入动画，保证与其它频道一致。 */
  const [rootEnterToken, setRootEnterToken] = useState(0);
  const [detailApp, setDetailApp] = useState(null);
  const [giftApps, setGiftApps] = useState({});
  const [giftPrompt, setGiftPrompt] = useState(null);
  const [giftFeedback, setGiftFeedback] = useState(null);
  const giftTrigger = useRef(null);
  useEffect(() => {
    if (!giftFeedback) return undefined;
    const timer = setTimeout(() => setGiftFeedback(null), 2200);
    return () => clearTimeout(timer);
  }, [giftFeedback]);
  const showGiftFeedback = (label, success = false) => setGiftFeedback({ label, success });
  const giftInstallTimers = useRef(new Map());
  useSafeLayoutEffect(() => {
    const timers = giftInstallTimers.current;
    timers.forEach(clearTimeout);
    timers.clear();
    setGiftApps({});
  }, [giftPreviewState]);
  useEffect(() => {
    const timers = giftInstallTimers.current;
    return () => {
      timers.forEach(clearTimeout);
      timers.clear();
    };
  }, []);
  const installGiftApp = useCallback((appKey) => {
    if (!appKey || giftInstallTimers.current.has(appKey)) return;
    const setInstall = (install) => setGiftApps((apps) => ({
      ...apps, [appKey]: { ...apps[appKey], install },
    }));
    setInstall("downloading");
    giftInstallTimers.current.set(appKey, setTimeout(() => {
      setInstall("installing");
      giftInstallTimers.current.set(appKey, setTimeout(() => {
        giftInstallTimers.current.delete(appKey);
        setInstall("installed");
      }, 2000));
    }, 2000));
  }, []);
  const closeGiftPrompt = useCallback((action) => {
    setGiftPrompt(null);
    if (action === "立即安装") installGiftApp(giftPrompt?.appKey);
    requestAnimationFrame(() => giftTrigger.current?.focus({ preventScroll: true }));
  }, [giftPrompt, installGiftApp]);
  const giftItemState = (apps, appKey, giftId) => apps[appKey]?.items?.[giftId]
    ?? (giftPreviewState === "default" && giftId === DETAIL_GIFTS[0].id ? { claimed: true } : {});
  const updateGiftItem = (appKey, giftId, update) => {
    setGiftApps((apps) => {
      const current = apps[appKey];
      return { ...apps, [appKey]: {
        ...current, items: { ...current?.items, [giftId]: update(giftItemState(apps, appKey, giftId)) },
      } };
    });
  };
  const redeemGift = (appKey, giftId) => {
    const item = giftItemState(giftApps, appKey, giftId);
    if (item.claimed) return;
    if (giftPreviewState === "claim-failed") {
      showGiftFeedback("领取失败，请重试");
      return;
    }
    showGiftFeedback("领取成功", true);
    updateGiftItem(appKey, giftId, (current) => ({ ...current, claimed: true }));
  };
  const installStatus = (appKey) => giftApps[appKey]?.install
    ?? (appKey && giftPreview && giftPreviewState === "claim-failed" ? "installed" : undefined);
  const giftSession = {
    itemState: (appKey, giftId) => giftItemState(giftApps, appKey, giftId),
    install: installGiftApp,
    installStatus,
    feedback: showGiftFeedback,
    toggle: (appKey, giftId) => updateGiftItem(appKey, giftId, (item) => ({ ...item, expanded: !item.expanded })),
    claim: (appKey, giftId, appName, trigger) => {
      if (!appKey) return;
      const install = installStatus(appKey);
      if (install === "downloading" || install === "installing") {
        showGiftFeedback("请稍等，正在安装中...");
        return;
      }
      if (install === "installed") {
        redeemGift(appKey, giftId);
        return;
      }
      giftTrigger.current = trigger;
      setGiftPrompt({ appKey, appName });
    },
  };
  /* 每个「画板 + 屏」的滚动位置记忆：二级页返回时屏实例会重建，DOM 自己保不住。 */
  const scrollMemory = useRef(new Map());
  /* Pad 横屏搜索浮窗的输入态：点搜索框只激活输入，不跳屏；
     只有按回车 / 提交且内容非空时才进入搜索结果页。 */
  const [searchActive, setSearchActive] = useState(startScreen === "search");
  /* 键盘开合：与输入态分开记。默认收起；点搜索框弹出，
     点「键盘 + 搜索浮窗之外的热区」收起（不退出输入态、不关浮窗）。 */
  const [searchKeyboardOpen, setSearchKeyboardOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  /* 实际提交过的词：搜索结果页顶栏与结果列表都按这一份取数，
     输入框里还没回车的半截词不会漏到结果页。 */
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchFeedbackOpen, setSearchFeedbackOpen] = useState(false);
  const searchFeedbackTrigger = useRef(null);
  const closeSearchFeedback = useCallback(() => {
    setSearchFeedbackOpen(false);
    requestAnimationFrame(() => searchFeedbackTrigger.current?.focus({ preventScroll: true }));
  }, []);
  /* 收起浮窗先播放渐隐，再真正退栈；避免关闭瞬间硬切。 */
  const [searchClosing, setSearchClosing] = useState(false);
  /* 精选 / 推荐频道点小编卡时的头图数据：封面与卡片一致，二级页不再固定用首图。 */
  const [editorHero, setEditorHero] = useState(null);
  /* 全屏页面栈的双向侧滑：进入时保留下层可见，退出时暂留旧页播放右滑。 */
  const [pageTransition, setPageTransition] = useState(null);
  const [outgoingPage, setOutgoingPage] = useState(null);
  const [underlayPage, setUnderlayPage] = useState(null);
  /* Pad 横屏主从分屏：open 时两栏同时展开；closing 播完以后才真正退栈。 */
  const [splitPhase, setSplitPhase] = useState(null);
  const [splitOutgoing, setSplitOutgoing] = useState(null);
  /* 分屏会话一旦建立就与来源页解耦：左栏切频道不关闭右栏。 */
  const [splitSessionOpen, setSplitSessionOpen] = useState(false);
  /* 收起后继续复用预加载的来源页实例，避免再挂载一次导致 iframe 刷新。 */
  const [retainedSplitSource, setRetainedSplitSource] = useState(null);
  const pageTransitionTimer = useRef(null);
  const pageExitTimer = useRef(null);
  const searchCloseTimer = useRef(null);
  const splitCloseTimer = useRef(null);
  const splitSwapTimer = useRef(null);

  const [shelfMore, setShelfMore] = useState(null);
  const currentId = stack[stack.length - 1];
  const sourceScreen = currentId === "shelf-more" && shelfMore ? shelfMore.screen : screenById(currentId) || SCREENS[0];
  const screen = currentId === "desktop-widgets" && widgetPreview4x2
    ? { ...sourceScreen, bands: sourceScreen.bands.map((band) => ({ ...band, preview4x2: true })) }
    : sourceScreen;
  const detailGroup = detailGroupForScreen(currentId);
  const inDetail = Boolean(detailGroup);
  const splitSourceId = stack.length > 1 ? stack[stack.length - 2] : null;
  const splitActive = Boolean(inDetail && splitSessionOpen && canUsePadSplitViewport(frameId));
  const showDetailNotice = inDetail && detailNoticeOpen;
  const showGiftPrompt = inDetail && giftPreview && Boolean(giftPrompt);
  const blockScreenInput = showDetailNotice || showGiftPrompt;
  const showSearchFeedback = currentId === "search-result"
    && searchResultPreviewState.startsWith("empty-feedback") && searchFeedbackOpen;
  useSafeLayoutEffect(() => {
    setGiftPrompt(null);
    setGiftFeedback(null);
  }, [currentId, detailApp, giftPreview, giftPreviewState]);

  useEffect(() => {
    if (splitActive || splitPhase === "closed" || (!splitPhase && !splitOutgoing)) return;
    setSplitPhase(null);
    setSplitOutgoing(null);
  }, [splitActive, splitPhase, splitOutgoing]);

  /* 来源页一旦不再是当前页，释放收起后保留的实例。 */
  useEffect(() => {
    if (retainedSplitSource && currentId !== retainedSplitSource.id) {
      setRetainedSplitSource(null);
    }
  }, [currentId, retainedSplitSource]);

  useEffect(() => {
    if (currentId !== "search-result" || !searchResultPreviewState.startsWith("empty-feedback")) {
      setSearchFeedbackOpen(false);
    }
  }, [currentId, searchResultPreviewState]);

  useEffect(() => {
    // 货架列表依赖本次点击的数据，刷新链接时仍回到来源页。
    if (currentId !== "shelf-more") onScreenChange?.(currentId);
  }, [currentId, onScreenChange]);

  /* 外部深链 / hash 换屏时把设备内的页面栈切到目标屏。
     只在 resetStackTo 有值（来自深链或 hashchange）时生效，
     设备内自己切频道不会触发，避免与 onScreenChange 互相重置。 */
  const lastResetTarget = useRef(null);
  useEffect(() => {
    if (!resetStackTo || lastResetTarget.current === resetStackTo) return;
    lastResetTarget.current = resetStackTo;
    setStack([resetStackTo]);
    setPageTransition(null);
    setOutgoingPage(null);
    setUnderlayPage(null);
    setSplitPhase(null);
    setSplitOutgoing(null);
    setSplitSessionOpen(false);
    setRetainedSplitSource(null);
  }, [resetStackTo]);

  /* 深链 / 分支栏换屏时把设备内的页面栈同步回落到该屏。
     stack 原本只用 startScreen 初始化一次，外部换屏不会生效；
     不同步时 hash 与设备内屏会脱节，底部 dock 按各自的屏渲染而叠在一起。 */
  const stackSyncedScreen = useRef(startScreen);
  useEffect(() => {
    if (stackSyncedScreen.current === startScreen) return;
    stackSyncedScreen.current = startScreen;
    /* 设备内 push 搜索 / 详情时，外层 startScreen 会被 onScreenChange 同步成新屏；
       此时栈顶已经就是目标屏，不能再重置成单屏，否则 Pad 搜索浮窗会丢掉来源页，
       背景退回探索频道。只有栈顶与目标不一致（真正的深链 / 外部换屏）才回落。 */
    if (currentId === startScreen) return;
    setStack([startScreen]);
    setPageTransition(null);
    setOutgoingPage(null);
    setUnderlayPage(null);
    setSplitPhase(null);
    setSplitOutgoing(null);
    setSplitSessionOpen(false);
    setRetainedSplitSource(null);
  }, [currentId, startScreen]);

  /* 只有整条搜索链路（搜索前 → 输入 → 结果）都退出去之后才丢弃输入态；
     从结果页退回搜索页时保留查询词并恢复到输入态，模拟真实用户回看联想词。 */
  useEffect(() => {
    if (currentId === "search" || currentId === "search-result" || splitSourceId === "search-result") return;
    setSearchActive(false);
    setSearchQuery("");
    setSubmittedQuery("");
    setSearchClosing(false);
  }, [currentId, splitSourceId]);

  useEffect(() => {
    const previous = previousFrameId.current;
    if (previous === frameId) return;
    previousFrameId.current = frameId;
    /* Pad 小编详情是 Pad 专属页面级路由。切回 Phone 时退回到来源页，
       不能让 Pad 的页面栈直接复用成 Phone 详情页。 */
    const isEditorDetail = ["editor-single-detail", "editor-multi-detail"].includes(currentId);
    if (frameId === "phone" && previous.startsWith("pad") && isEditorDetail) {
      setStack((current) => current.length > 1 ? current.slice(0, -1) : [TAB_ROOTS.home]);
      setEditorHero(null);
      setPageTransition(null);
      setOutgoingPage(null);
      setUnderlayPage(null);
      setSplitPhase(null);
      setSplitOutgoing(null);
      setSplitSessionOpen(false);
      setRetainedSplitSource(null);
    }
  }, [frameId]);

  useEffect(() => {
    /* 切画板只清输入词；停在搜索页时键盘继续保持展开。 */
    setSearchActive(stack[stack.length - 1] === "search");
    setSearchQuery("");
    setSubmittedQuery("");
    setSplitPhase(null);
    setSplitOutgoing(null);
    setSplitSessionOpen(false);
    setRetainedSplitSource(null);
  }, [frameId]);

  const activePool = useMemo(() => {
    if (!detailApp) return pool;
    const key = detailApp.__poolKey || "app";
    const list = pool?.[key] || [];
    return { ...pool, [key]: [detailApp, ...list.filter((item) => item.id !== detailApp.id)] };
  }, [pool, detailApp]);

  const push = (id, transition = "forward") => {
    /* 新的前进操作接管当前转场：上一个页面可能还在退场，不能让它继续盖在新页上
       与新的详情并存。 */
    if (pageExitTimer.current) {
      clearTimeout(pageExitTimer.current);
      pageExitTimer.current = null;
    }
    setOutgoingPage(null);
    const startsSplit = !inDetail
      && Boolean(detailGroupForScreen(id))
      && canUsePadSplit(frameId, currentId);
    if (startsSplit) {
      setPageTransition(null);
      setUnderlayPage(null);
      setSplitOutgoing(null);
      setSplitSessionOpen(true);
      /* 分屏层首挂即播放 CSS 入场动画；不依赖两帧状态切换，
         避免 iframe 场景里动画状态停在 opening。 */
      setSplitPhase("open");
    } else {
      /* 普通前进保留原整页转场；小编二级页改用缩放渐显。 */
      setUnderlayPage(showTop ? {
        screen: topScreen,
        pool: topPool,
        search: topSearch,
        editorHero,
      } : null);
      setPageTransition(transition);
      if (pageTransitionTimer.current) clearTimeout(pageTransitionTimer.current);
      pageTransitionTimer.current = setTimeout(() => {
        pageTransitionTimer.current = null;
        setPageTransition(null);
        setUnderlayPage(null);
      }, MOTION.enter.duration);
    }
    /* 详情屏始终只保留一层：卡面与卡内应用行同时冒泡时，第二次 push
       只替换栈顶详情，不再追加第二个详情屏。 */
    setStack((current) => {
      const topId = current[current.length - 1];
      if (detailGroupForScreen(id) && detailGroupForScreen(topId)) {
        return [...current.slice(0, -1), id];
      }
      return [...current, id];
    });
  };
  const replaceTop = (id) => setStack((current) => [...current.slice(0, -1), id]);

  const closeSplit = (after) => {
    if (!splitActive) {
      after?.();
      return;
    }
    const reduced = typeof window !== "undefined"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finish = () => {
      splitCloseTimer.current = null;
      if (splitSourceId && splitSourceScreen) {
        setRetainedSplitSource({
          id: splitSourceId,
          screen: splitSourceScreen,
          pool: splitSourcePool,
        });
        setSplitPhase("closed");
      } else {
        setSplitPhase(null);
      }
      setSplitOutgoing(null);
      setSplitSessionOpen(false);
      after?.();
    };
    if (reduced) {
      finish();
      return;
    }
    setSplitPhase("closing");
    setSplitOutgoing(null);
    if (splitCloseTimer.current) clearTimeout(splitCloseTimer.current);
    splitCloseTimer.current = setTimeout(finish, MOTION.exit.duration);
  };

  const switchRoot = (id) => {
    const nextId = id === "home" ? "explore" : id;
    if (nextId === stack[stack.length - 1] && stack.length === 1) return;
    const apply = () => {
      setStack([nextId]);
      setRootEnterToken((value) => value + 1);
    };
    if (splitActive) closeSplit(apply);
    else apply();
  };
  useImperativeHandle(welcomePreviewRef, () => ({
    select(target) {
      const inStartup = STARTUP_PREVIEWS.includes(currentId);
      if (target && (screen.nav === "home" || inStartup)) {
        if (!inStartup) welcomeSource.current = currentId;
        switchRoot(target);
      } else if (!target && inStartup) {
        switchRoot(welcomeSource.current);
      }
    },
  }));

  useEffect(() => () => {
    if (searchCloseTimer.current) clearTimeout(searchCloseTimer.current);
    if (pageTransitionTimer.current) clearTimeout(pageTransitionTimer.current);
    if (pageExitTimer.current) clearTimeout(pageExitTimer.current);
    if (splitCloseTimer.current) clearTimeout(splitCloseTimer.current);
    if (splitSwapTimer.current) clearTimeout(splitSwapTimer.current);
  }, []);

  /* 浮窗收起：先挂 closing 态播放渐隐，动效结束后再执行退栈或切频道。 */
  const closeSearch = (after) => {
    if (searchCloseTimer.current) return;
    const finish = () => {
      if (after) after();
      else setStack((current) => (current.length > 1 ? current.slice(0, -1) : ["explore"]));
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    setSearchClosing(true);
    searchCloseTimer.current = setTimeout(() => {
      searchCloseTimer.current = null;
      setSearchClosing(false);
      finish();
    }, MOTION.exit.duration);
  };

  /* 全屏页面返回：先把当前顶层页留一份，底层页立刻恢复；旧页向右滑出后再卸载。 */
  const animatePageExit = (apply, mode = "back") => {
    /* 所有页面返回 / 关闭统一向右滑出；Pad 搜索浮窗仍用自身的收起动画。 */
    setUnderlayPage(null);
    if (isPadSearchFloat) {
      setPageTransition(null);
      apply();
      return;
    }
    if (pageTransitionTimer.current) clearTimeout(pageTransitionTimer.current);
    setPageTransition(mode);
    setOutgoingPage({
      screen: topScreen,
      pool: topPool,
      search: topSearch,
      editorHero,
    });
    apply();
    if (pageExitTimer.current) clearTimeout(pageExitTimer.current);
    pageExitTimer.current = setTimeout(() => {
      pageExitTimer.current = null;
      setOutgoingPage(null);
      setPageTransition(null);
    }, MOTION.exit.duration);
  };

  /* 二级页面应用列表（v2_secondary_page_app_list）共用一处：货架「更多」与
     排行卡卡内标题都进同一张二级页。应用与秒玩只差 appType —— 行语义
     （安装 / 秒玩按钮、方形 / 圆形图标）由 appType 决定，不混用两套。
     取数池固定 app：topPool 只覆写 pool.app，且记录本身仍来自各自的
     picked / items，池名不影响业务内容。 */
  const openSecondaryList = (title, items, play, poolKey, back = true) => {
    const samples = play ? [...(pool.minigame || []), ...(pool.game || [])]
      : pool[poolKey] || pool.app || [];
    const seen = new Set();
    const unique = [...items, ...samples].filter((app) => {
      if (!app) return false;
      const key = app.name || app.id;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }).slice(0, Math.max(items.length, 36));
    if (!unique.length) return;
    setShelfMore({
      items: unique,
      screen: {
        id: "shelf-more",
        title,
        scrollUnderChrome: true,
        columns: { "pad-portrait": 1, "pad-landscape": 1 },
        shell: { statusBar: true, titleBar: { title, back, icons: ["search", "download"] } },
        bands: [{
          /* 二级页应用列表：3 个字段（名称 + 一句话描述 + 辅助信息），图标 50dp。 */
          type: "appRows", mode: "shelf-more", moduleGroup: "v2_secondary_page_app_list",
          disclosure: "none", compactIcon: true,
          secondaryText: true, appType: play ? "秒玩" : "应用",
          apps: { pool: "app", count: unique.length, from: 0, step: 1 },
        }],
      },
    });
    scrollMemory.current.delete(`${frameId}:shelf-more`);
    push("shelf-more");
  };

  const replaceDetailScreen = (id) => {
    if (!splitActive || !inDetail) {
      replaceTop(id);
      return;
    }
    /* 分屏内换应用只替换右栏内容：保留旧详情播快出，新详情从右侧轻推入，
       左栏、分割线和外层分栏位置都不动。 */
    if (splitSwapTimer.current) clearTimeout(splitSwapTimer.current);
    setSplitOutgoing({
      screen: topScreen,
      pool: topPool,
      search: topSearch,
      editorHero,
    });
    replaceTop(id);
    splitSwapTimer.current = setTimeout(() => {
      splitSwapTimer.current = null;
      setSplitOutgoing(null);
    }, MOTION.base.duration);
  };

  const actions = {
    /* 栈里只有一屏时（深链 / 直接打开搜索）没有上一屏可退，回到探索页，
       否则搜索页的关闭按钮点了没有反应。 */
    goBack: () => {
      /* 先按当前栈判断，再顺序改状态：setStack 的 updater 会被 React 重复执行，
         不适合在里面调用别的 setState。 */
      const fallback = SCREEN_PARENTS?.[currentId] || "explore";
      const next = stack.length <= 1 ? [fallback] : stack.slice(0, -1);
      if (splitActive) {
        closeSplit(() => setStack(next));
        return;
      }
      const fromResult = currentId === "search-result" && next[next.length - 1] === "search";
      const searchFlow = currentId === "search" || currentId === "search-result";
      const editorDetailFlow = currentId === "editor-single-detail" || currentId === "editor-multi-detail";
      animatePageExit(() => {
        setStack(next);
        /* 从结果页退回搜索页：保留提交词并回到输入态，联想列表跟着重新出现。 */
        if (fromResult) {
          setSearchQuery(submittedQuery);
          setSearchActive(true);
          setSearchKeyboardOpen(true);
        }
      }, searchFlow ? "search-fade" : editorDetailFlow ? "editor-scale" : "back");
    },
    /* 结果页的关闭是「退出整条搜索」：连同下面的搜索页一起退掉，回到来源频道。
       结果页搜索框的点击改走 openSearch（在结果页之上开浮窗），不再走这里。 */
    exitSearch: () => {
      /* 从结果页再开搜索时栈是 [来源, search-result, search]（或 [来源, search, search-result, search]），
         关闭要退到「整条搜索之外」：取搜索链里第一张屏的位置，不能用 lastIndexOf。 */
      const searchIndex = Math.min(
        ...[stack.indexOf("search"), stack.indexOf("search-result")].filter((index) => index >= 0),
      );
      const next = searchIndex > 0
        ? stack.slice(0, searchIndex)
        : [SCREEN_PARENTS?.[currentId] || "explore"];
      const finish = () => {
        setSearchActive(false);
        setSearchKeyboardOpen(false);
        setSearchQuery("");
        setSubmittedQuery("");
        setStack(next);
      };
      if (isPadSearchFloat) {
        setSearchKeyboardOpen(false);
        closeSearch(finish);
        return;
      }
      animatePageExit(finish, "search-fade");
    },
    dismissSearch: () => closeSearch(),
    selectNav: (id) => {
      const target = TAB_ROOTS[id];
      if (target) switchRoot(target);
    },
    selectTab: (index) => {
      if (inDetail) {
        const target = detailGroup?.tabs[index];
        if (target) replaceTop(target);
        return;
      }
      /* Pad 横屏搜索浮窗里的 Tab 行属于底下的来源频道：点 Tab 应收起浮窗并切频道。
         搜索屏自己没有频道 Tab 映射，所以目标要按背景那一屏去查。 */
      if (currentId === "search") {
        const base = [...stack].reverse().find((id) => id !== "search") || "explore";
        const target = SHELL_TAB_TARGETS[base]?.[index];
        if (target) closeSearch(() => switchRoot(target));
        return;
      }
      const target = SHELL_TAB_TARGETS[currentId]?.[index];
      if (target) switchRoot(target);
    },
    /* 二级 Segmented Tab 只改当前屏内部的选中态。
       详情页三段由 DeviceScreen 在同一屏里替换 Tab 下方内容，
       这里不再 replaceTop，避免整屏重挂载与路由变化。 */
    selectSegmentedTab: () => {},
    openSearch: () => {
      if (currentId === "search") {
        /* 已在搜索页：进入输入态并弹出键盘（此时点搜索框 = 重新唤起输入）。 */
        setSearchActive(true);
        setSearchKeyboardOpen(true);
        return;
      }
      /* 结果页点顶栏搜索框：在当前结果页之上开搜索浮窗继续输入。
         不能退栈成 [频道, search]，否则浮窗背景会退回来时频道（看起来像回首页），
         且丢失用户刚看到的那张结果页。 */
      if (currentId === "search-result") {
        setSearchQuery(submittedQuery);
        setSearchActive(true);
        setSearchKeyboardOpen(true);
        push("search");
        return;
      }
      const target = SEARCH_LADDER[currentId] || "search";
      if (target !== currentId) {
        setSearchActive(true);
        setSearchKeyboardOpen(true);
        push(target);
      }
    },
    activateSearch: () => {
      setSearchActive(true);
      setSearchKeyboardOpen(true);
    },
    /* Pad 横屏搜索页：键盘开合。点搜索框弹出键盘（activateSearch / openSearch 负责），
       点「键盘 + 浮窗之外的热区」收起键盘，不退出搜索、不退出输入态。 */
    dismissSearchKeyboard: () => setSearchKeyboardOpen(false),
    openSearchFeedback: (event) => {
      searchFeedbackTrigger.current = event.currentTarget;
      setSearchFeedbackOpen(true);
    },
    changeSearch: (value) => setSearchQuery(value),
    clearSearch: () => {
      setSearchQuery("");
      setSearchActive(true);
      setSearchKeyboardOpen(true);
      /* 结果页清空：同样在结果页之上开搜索浮窗回到搜索前，
         不在栈里替换成搜索屏（否则浮窗背景会退回源频道）。 */
      if (currentId === "search-result") {
        push("search");
      }
    },
    submitSearch: (value) => {
      const text = String(value ?? searchQuery).trim();
      if (!text) return;
      setSearchQuery(text);
      setSubmittedQuery(text);
      setSearchActive(false);
      setSearchKeyboardOpen(false);
      if (currentId === "search-result") return;
      /* 结果页上的搜索浮窗提交只收起浮窗，回到原结果页并按新词重排，
         不再压第二张结果页。 */
      if (currentId === "search" && stack[stack.length - 2] === "search-result") {
        closeSearch();
        return;
      }
      push("search-result");
    },
    pressAction: () => {
      const target = ACTION_TARGETS[currentId];
      if (target) push(target);
    },
    titleAction: (action) => {
      const target = TITLE_ACTION_TARGETS[action];
      if (target) push(target);
    },
    openShelfMore: (title, items, play, poolKey) => {
      // 只补二级页的演示数据，保留来源货架顺序和第一份记录。
      openSecondaryList(title, items, play, poolKey);
    },
    /* 排行卡（v2_app_rank / minigame_tops）卡内标题：与「更多」共用同一张
       二级页，内容区仍是二级页面应用列表；应用与秒玩只是 appType 不同，
       行语义（安装 / 秒玩按钮、方形 / 圆形图标）由 appType 决定，不混用。 */
    openRankTitle: ({ title, items, play, poolKey }) => {
      /* 排行卡二级页左侧是 ButtonFloating 关闭，不是返回箭头。 */
      openSecondaryList(title, items, play, poolKey, "close");
    },
    openScreen: (target) => {
      const screenId = typeof target === "string" ? target : target?.screenId;
      if (!screenId) return;
      setUninstallInitialFilter(target?.uninstallFilter ?? 0);
      if (currentId !== screenId) push(screenId);
    },
    openApp: (app, poolKey, cover) => {
      /* 详情屏的三段内容一律按 app 池取数；游戏记录字段与应用一致，
         也插到 app 池，否则从游戏素材的卡片进详情会退回池里第一条应用。 */
      setDetailApp({
        ...app,
        __poolKey: "app",
        /* 精选卡片的封面 / 头图必须与详情头图同源。 */
        __cover: cover || app.__cover || "",
      });
      /* 每次进入应用详情随机选择普通 / 沉浸式详情。 */
      const detailRoot = pickDetailRoot();
      if (inDetail) replaceDetailScreen(detailRoot);
      else push(detailRoot);
    },
    /* 小编推荐单 / 多应用：二级页是页面内的整卡详情，与探索浮窗同一套内容规则。
       屏数据带着卡型，返回时由屏栈恢复进入前的频道与 iframe 滚动位置。 */
    openEditorDetail: (scheme, hero, blocks) => {
      const target = scheme === "editor-single" ? "editor-single-detail" : "editor-multi-detail";
      setEditorHero(hero ? {
        ...hero,
        __editorBlocks: Array.isArray(blocks) ? blocks : null,
      } : null);
      if (currentId === target) return;
      push(target, "editor-scale");
    },
    /* 嵌入页只给名称 / 图标 / 描述：先按名称在对应池里找真实记录，
       找不到就用卡片自身的信息拼一条最小记录，仍然进同一个详情屏。 */
    openEmbeddedApp: (request) => {
      const name = String(request?.name || "").trim();
      if (!name) return;
      const poolKey = request?.kind === "game" ? "game" : "app";
      /* 嵌入页带过来的 appId 是共享池里的记录 id：先按 id 精确命中，
         没有 id（旧构建）或对不上时再按名称匹配。 */
      const byId = request?.appId
        ? (pool?.[poolKey] || []).find((item) => String(item.id) === String(request.appId))
        : null;
      const matched = byId || matchPoolApp(pool?.[poolKey], name);
      const app = matched || {
        id: "embed:" + normalizeAppName(name),
        name,
        tagline: request?.description || "",
        description: request?.description || "",
        iconUrl: request?.iconSrc || "",
      };
      /* 探索卡片的封面与精选卡片同源：详情头图沿用它，卡片和详情不再两张图。
         只接受站点绝对地址，避免把嵌入页的本地资源当成站点图片。 */
      const cover = typeof request?.coverSrc === "string" && /^https?:\/\//i.test(request.coverSrc)
        ? request.coverSrc
        : "";
      /* 详情屏的三段内容带都按应用池取数；游戏记录字段与应用一致，也插到 app 池，
         否则插入 game 池后详情头会退回池里第一条应用。 */
      setDetailApp({ ...app, __poolKey: "app", __cover: cover || app.__cover || "" });
      const detailRoot = pickDetailRoot();
      if (inDetail) replaceDetailScreen(detailRoot);
      else push(detailRoot);
    },
  };

  /* Pad 横屏的搜索前 / 输入中：按 Figma 4945:160489 做成右侧浮窗，
     底下的来源频道保留为背景（不可交互），只有搜索结果页是整屏。
     从结果页再点搜索时同样开浮窗，浮在结果页之上。 */
  const isPadSearchFloat = frameId === "pad-landscape" && currentId === "search";
  /* 探索频道的内容是整块嵌入页（iframe）：只要它被卸载，回来就是整页重新加载。
     所以带嵌入页的频道屏一旦进过，就作为「常驻层」一直留在树里 ——
     叠搜索、进出详情、甚至切到别的频道再切回来，都只是把别的屏盖在它上面，它自己从不卸载。 */
  const [keptScreenId, setKeptScreenId] = useState(null);
  useEffect(() => {
    if (screen.embed && keptScreenId !== screen.id) setKeptScreenId(screen.id);
  }, [screen, keptScreenId]);
  const stackRootId = stack.length > 1 ? stack[0] : null;
  const keptScreen = keptScreenId ? screenById(keptScreenId) : null;
  /* 底层显示当前页面栈的真实来源页；探索嵌入页只做隐藏保活，
     不能再用它替换其他频道的背景。 */
  const baseScreen = stackRootId
    ? screenById(stackRootId) || SCREENS[0]
    : screen;
  const keptIsBase = Boolean(keptScreen && keptScreen.id === baseScreen.id);
  /* 当前屏就是常驻屏、并且没有压栈页面时，它自己占满整屏；其余情况当前屏叠在上面。 */
  const showTop = !(baseScreen.id === currentId && !stackRootId);
  /* Pad 浮窗的背景页是「进入搜索前的来源频道」：来源就是常驻屏时直接复用它，
     否则单独画一层，常驻屏继续留在底下（不可见）。
     从搜索结果页点搜索框时，栈是 […, search-result, search]，浮窗背景必须是
     紧邻的那张结果页，而不是栈底频道；否则看起来像又回到了首页。 */
  const floatSource = isPadSearchFloat
    ? (stack.length > 1 && screenById(stack[stack.length - 2])?.id === "search-result"
      ? screenById(stack[stack.length - 2])
      : stackRootId
        ? screenById(stackRootId) || SCREENS[0]
        /* 深链直接打开 search 时栈里只有搜索屏，没有来源频道；
           用探索页垫底，浮窗才能借到 Pad 的 Tab + 展开态搜索框。 */
        : (baseScreen.id === "search" ? screenById("explore") || SCREENS[0] : baseScreen))
    : null;
  const floatUsesBase = Boolean(floatSource) && floatSource.id === baseScreen.id;
  const floatBackdrop = floatSource;
  /* 浮窗里的搜索屏借来源频道的 Pad 顶栏（Tab + 展开态搜索框），
     内容区收成单列——搜索浮窗放不下 Pad 的三栏分栏。 */
  const floatSearchScreen = useMemo(() => {
    if (!isPadSearchFloat) return screen;
    /* 来源页没有频道 Tab（基础模式这类一级页）时，搜索浮窗顶栏补回来源页的 Pad 标题，
       避免浮窗打开后左侧只剩空白、看起来像跳离了原页面。 */
    const sourcePadTitle = !floatBackdrop?.shell?.tabs
      ? floatBackdrop?.shell?.titleBar?.padTitle
      : undefined;
    /* 来源是搜索结果页时，左侧标题保留结果页的「搜索结果」；
       搜索框 / 关闭仍由搜索浮窗自己那套控件渲染。 */
    const sourceResultTitle = floatBackdrop?.id === "search-result"
      ? floatBackdrop?.shell?.titleBar?.title
      : undefined;
    return {
      ...screen,
      columns: { ...(screen.columns || {}), "pad-landscape": 1 },
      shell: {
        ...screen.shell,
        ...(floatBackdrop?.shell?.tabs ? { tabs: floatBackdrop.shell.tabs } : {}),
        titleBar: {
          ...screen.shell?.titleBar,
          ...(sourcePadTitle ? { padTitle: sourcePadTitle } : {}),
          ...(sourceResultTitle ? { padTitle: sourceResultTitle } : {}),
        },
      },
    };
  }, [isPadSearchFloat, floatBackdrop, screen]);

  /* 两段式搜索：搜索页在输入态换成 3 卡 + 6 联想词，回车 / 点联想词进结果页；
     结果页顶栏显示实际提交词，内容区整屏平铺，不再开浮窗。 */
  const searchScreen = currentId === "search"
    ? {
      ...(isPadSearchFloat ? floatSearchScreen : screen),
      shell: {
        ...(isPadSearchFloat ? floatSearchScreen : screen).shell,
        titleBar: {
          ...(isPadSearchFloat ? floatSearchScreen : screen).shell?.titleBar,
          query: searchQuery,
        },
      },
    }
    : screen;
  const resultSource = currentId === "search-result" ? screen
    : isPadSearchFloat && floatSource?.id === "search-result" ? floatSource
      : baseScreen.id === "search-result" ? baseScreen
        : splitSourceId === "search-result" ? screenById("search-result") : null;
  const resultScreen = resultSource
    ? {
      ...resultSource,
      shell: {
        ...resultSource.shell,
        /* 结果页顶栏固定显示实际提交词；没有提交词时（例如直接打开预览）
           回落到屏数据自带的默认词，避免顶栏退化成轮播占位词而自己滚动。 */
        titleBar: {
          ...resultSource.shell?.titleBar,
          query: submittedQuery || resultSource.shell?.titleBar?.query || "",
        },
      },
      bands: resultSource.bands.map((band) => ({
        ...band,
        promoted: band.promoted && searchResultPreviewState === "adx",
        adxMedia: searchResultPreviewState === "adx" ? adxMedia : undefined,
        mediaSecond: band.mediaSecond && searchResultPreviewState === "screenshots",
        screenshotMedia: searchResultPreviewState === "screenshots" ? screenshotMedia : undefined,
        showGameResults: band.showGameResults && searchResultPreviewState === "games",
        showDownloadRecommendation: searchResultPreviewState === "download-recommendation",
        searchResultBanner: searchResultPreviewState === "banner" ? "banner" : undefined,
        emptyFeedbackQuery: searchResultPreviewState.startsWith("empty-feedback") ? submittedQuery : undefined,
        emptyFeedbackType: searchResultPreviewState,
      })),
    }
    : null;
  const topScreen = currentId === "search-result" ? resultScreen : searchScreen;
  /* 结果页按提交词的命中优先级重排应用池：名称命中在前，其次一句话描述 / 分类 /
     详细介绍，最后才是未命中的应用。只改顺序，不减少条数，避免出现空结果版式。 */
  const resultPool = useMemo(() => {
    const onResult = topScreen.id === "search-result" || splitSourceId === "search-result";
    if (!onResult) return pool;
    const term = String(submittedQuery || "").trim();
    if (!term) return pool;
    const ordered = searchOrderedApps({ app: pool?.app || [] }, term);
    if (ordered.length < 2) return { ...pool, app: ordered };
    const normalize = (value) => String(value || "").trim().toLowerCase();
    const keywordIndex = (() => {
      const exact = ordered.findIndex((app) => normalize(app.name) === normalize(term));
      if (exact >= 0) return exact;
      return ordered.findIndex((app) => normalize(app.name).startsWith(normalize(term)));
    })();
    /* 精准命中项固定排第二：首条在 ADX 状态展示为推广卡。
       没有精准命中时保持原命中序，第二条仍按命中词高亮。 */
    if (keywordIndex < 0) {
      return { ...pool, app: ordered };
    }
    const keyword = {
      ...ordered[keywordIndex],
      __highlightedName: highlightMatch(ordered[keywordIndex].name, term),
    };
    if (keywordIndex === 1) {
      return { ...pool, app: [ordered[0], keyword, ...ordered.slice(2)] };
    }
    const first = keywordIndex === 0 ? ordered[1] : ordered[0];
    const rest = ordered.filter((app) => app.id !== first.id && app.id !== keyword.id);
    return { ...pool, app: [first, keyword, ...rest] };
  }, [topScreen.id, splitSourceId, submittedQuery, pool]);
  /* 详情屏要读被点应用（activePool 把它插到池首）；普通列表仍用原池，
     避免进详情时列表重排导致返回位置错位。 */
  const topPool = detailGroupForScreen(topScreen.id) || topScreen.id.startsWith("editor-")
    ? activePool
    : topScreen.id === "search-result"
      ? resultPool
      : topScreen.id === "shelf-more" ? { ...pool, app: shelfMore.items } : pool;
  /* 常驻层同理：它是详情页时仍要跟着被点应用更新，列表页则用原池保持顺序。 */
  const basePool = detailGroupForScreen(baseScreen.id) || baseScreen.id.startsWith("editor-")
    ? activePool
    : pool;
  const topSearch = currentId === "search" || currentId === "search-result"
    ? {
      editable: true,
      active: currentId === "search" && searchActive,
      keyboard: searchKeyboardOpen,
      query: currentId === "search-result" ? submittedQuery : searchQuery,
      onActivate: actions.activateSearch,
      onChange: actions.changeSearch,
      onClear: actions.clearSearch,
      onSubmit: actions.submitSearch,
    }
    : undefined;

  /* 左栏始终取详情页的直接来源，而不是页面栈根节点。
     例如 [频道, 搜索结果, 详情] 的左栏必须是搜索结果，不能退回频道。 */
  const splitSourceScreen = splitSourceId === "search-result"
    ? resultScreen
    : splitSourceId === "shelf-more" && shelfMore
      ? shelfMore.screen
      : screenById(splitSourceId) || null;
  const splitSourcePool = splitSourceId === "search-result"
    ? resultPool
    : splitSourceId === "shelf-more" && shelfMore
      ? { ...pool, app: shelfMore.items }
      : pool;
  const switchSplitSource = (sourceId) => {
    if (!sourceId || sourceId === splitSourceId) return;
    setSplitPhase("open");
    setSplitOutgoing(null);
    setSplitSessionOpen(true);
    /* 只替换左栏来源，保留栈顶详情。这样切频道不会收起右栏，
       新频道里的应用卡后续仍通过 openApp 替换当前右详情。 */
    setStack((current) => {
      const detailId = current[current.length - 1];
      return [sourceId, detailId];
    });
  };
  const openSplitSourceSearch = () => {
    const target = splitSourceId === "search-result"
      ? "search"
      : SEARCH_LADDER[splitSourceId] || "search";
    const next = [...stack.slice(0, -1), target];
    closeSplit(() => {
      setSearchQuery(splitSourceId === "search-result" ? submittedQuery : "");
      setSearchActive(true);
      setSearchKeyboardOpen(true);
      setStack(next);
    });
  };
  /* 左栏仍按来源页自己的语义响应，不能复用右详情的 inDetail 分支：
     例如频道 Tab 应切左栏，而详情 Tab 才替换右栏。 */
  const splitMasterActions = {
    ...actions,
    openSearch: openSplitSourceSearch,
    selectNav: (id) => {
      const target = TAB_ROOTS[id];
      if (target) switchSplitSource(target);
    },
    selectTab: (index) => {
      const target = SHELL_TAB_TARGETS[splitSourceId]?.[index];
      if (target) switchSplitSource(target);
    },
    exitSearch: () => {
      const searchIndex = Math.min(
        ...[stack.indexOf("search"), stack.indexOf("search-result")].filter((index) => index >= 0),
      );
      const next = searchIndex > 0 ? stack.slice(0, searchIndex) : ["explore"];
      closeSplit(() => {
        setSearchActive(false);
        setSearchKeyboardOpen(false);
        setSearchQuery("");
        setSubmittedQuery("");
        setStack(next);
      });
    },
  };
  const splitSourceSearch = splitSourceId === "search-result"
    ? {
      editable: true,
      active: false,
      keyboard: false,
      query: submittedQuery,
      onActivate: openSplitSourceSearch,
      onChange: actions.changeSearch,
      onClear: actions.clearSearch,
      onSubmit: actions.submitSearch,
    }
    : undefined;
  const retainedSourceVisible = Boolean(
    !splitActive
    && splitPhase === "closed"
    && retainedSplitSource
    && currentId === retainedSplitSource.id,
  );
  const splitStageSourceScreen = splitActive ? splitSourceScreen : retainedSplitSource?.screen;
  const splitStageSourcePool = splitActive ? splitSourcePool : retainedSplitSource?.pool;
  const splitStageSourceSearch = splitActive ? splitSourceSearch : topSearch;
  const splitStageVisible = Boolean(
    (splitActive && splitSourceScreen)
    || retainedSourceVisible,
  );
  const splitSourceInteractive = retainedSourceVisible;
  const splitWindow = FRAMES.find((item) => item.id === "pad-landscape") || FRAMES[0];
  const splitMasterWidth = Math.round(splitWindow.width * PAD_SPLIT.masterRatio);
  const splitDetailWidth = splitWindow.width - splitMasterWidth;
  const splitMasterLayoutId = splitMasterWidth < PAD_SPLIT.padStandardMinWidth ? "phone" : "pad-portrait";
  const splitDetailLayoutId = splitDetailWidth < PAD_SPLIT.padStandardMinWidth ? "phone" : "pad-portrait";
  const splitMasterFrame = {
    ...(FRAMES.find((item) => item.id === splitMasterLayoutId) || FRAMES[0]),
    width: splitMasterWidth,
    height: splitWindow.height,
  };
  const splitDetailFrame = {
    ...(FRAMES.find((item) => item.id === splitDetailLayoutId) || splitWindow),
    width: splitDetailWidth,
    height: splitWindow.height,
  };

  /* 底层：显示当前页面栈的真实来源页。
     Pad 横屏深链直接打开搜索时栈里只有搜索屏，背景由 floatSource 单独补，
     这里不能再把搜索屏画一遍，否则输入框 / 联想列表 / 键盘都会各出现两份。 */
  const floatSearchOnly = isPadSearchFloat && baseScreen.id === "search";
  const baseLayer = keptIsBase || floatSearchOnly ? null : (
    <div
      key="base"
      className="dp-screen-base"
      ref={!showTop ? detailNoticeLayerRef : undefined}
      inert={blockScreenInput || showSearchFeedback}
      data-backdrop={isPadSearchFloat && floatUsesBase ? "true" : undefined}
      aria-hidden={showTop ? "true" : undefined}
      onClick={isPadSearchFloat && floatUsesBase ? () => actions.dismissSearch() : undefined}
    >
      <DeviceScreen
        screen={baseScreen.id === "search-result" ? resultScreen : baseScreen}
        resourceFeedback={showTop ? null : resourceFeedback}
        historyEmpty={historyEmpty}
        uninstallEmptyFilter={uninstallEmptyFilter}
        frameId={frameId}
        pool={basePool}
        theme={theme}
        interactive={!showTop}
        active={!showTop}
        detailNoticeOpen={showDetailNotice && !showTop}
        liveLinkPreview={liveLinkPreview && inDetail && !showTop}
        appInfoPreview={inDetail && !showTop ? appInfoPreview : undefined}
        giftSession={detailGroupForScreen(baseScreen.id) ? giftSession : undefined}
        giftPreview={giftPreview && inDetail && !showTop}
        actions={actions}
        editorHero={editorHero}
        memory={scrollMemory}
        mineBranch={mineBranch}
        mineShelfFailures={mineShelfFailures}
        onRetryMineShelf={onRetryMineShelf}
        downloadBranch={downloadBranch}
        downloadSession={downloadSession}
        ignoredUpdateSession={ignoredUpdateSession}
        updateSession={updateSession}
        enterToken={rootEnterToken}
        /* 深链直接打开搜索页时，搜索屏本身就在栈底（没有上层），
           同样要拿到输入态，否则点搜索框不会进入联想。 */
        search={baseScreen.id === "search" || baseScreen.id === "search-result" ? topSearch : undefined}
      />
    </div>
  );

  /* 探索 iframe 常驻层：不是底层时隐藏，只保活，不参与背景显示。 */
  const keepAliveLayer = keptScreen ? (
    <div
      key="keepalive"
      className={`dp-screen-base dp-screen-keepalive${keptIsBase ? " is-base" : ""}`}
      inert={blockScreenInput || showSearchFeedback}
      data-backdrop={keptIsBase && isPadSearchFloat && floatUsesBase ? "true" : undefined}
      aria-hidden={showTop || !keptIsBase ? "true" : undefined}
      onClick={keptIsBase && isPadSearchFloat && floatUsesBase ? () => actions.dismissSearch() : undefined}
    >
      <DeviceScreen
        screen={keptScreen}
        frameId={frameId}
        pool={pool}
        theme={theme}
        interactive={keptIsBase && !showTop}
        active={keptIsBase && !showTop}
        actions={actions}
        editorHero={editorHero}
        memory={scrollMemory}
        mineBranch={mineBranch}
        mineShelfFailures={mineShelfFailures}
        onRetryMineShelf={onRetryMineShelf}
        downloadBranch={downloadBranch}
        downloadSession={downloadSession}
        ignoredUpdateSession={ignoredUpdateSession}
        updateSession={updateSession}
        enterToken={rootEnterToken}
      />
    </div>
  ) : null;

  /* Pad 浮窗的来源频道不是常驻屏时，单独补一层背景页（常驻屏那层继续留在底下）。 */
  /* 浮窗背景是「进入搜索前那一屏」的**当前版本**：
     如果那一屏是搜索结果页，必须用 resultScreen / resultPool（已套提交词与重排结果），
     否则背景会退回屏数据里写死的默认屏，看起来不是用户刚才那张结果页。 */
  const backdropIsResult = Boolean(floatSource) && floatSource.id === "search-result";
  const backdropLayer = isPadSearchFloat && !floatUsesBase ? (
    <div key="backdrop" className="dp-screen-backdrop" aria-hidden="true" onClick={() => actions.dismissSearch()}>
      <DeviceScreen
        screen={backdropIsResult ? resultScreen : floatSource}
        frameId={frameId}
        pool={backdropIsResult ? resultPool : activePool}
        theme={theme}
        editorHero={editorHero}
        mineBranch={mineBranch}
        mineShelfFailures={mineShelfFailures}
        onRetryMineShelf={onRetryMineShelf}
        downloadBranch={downloadBranch}
        downloadSession={downloadSession}
        ignoredUpdateSession={ignoredUpdateSession}
        updateSession={updateSession}
      />
    </div>
  ) : null;

  if (isPadSearchFloat) {
    return (
      <div
        className="dp-screen-stack"
        data-mode="float"
        data-layered="true"
        data-closing={searchClosing ? "true" : "false"}
        style={{
          "--dp-search-float-width": `${SEARCH_FLOAT.width}px`,
          "--dp-search-float-inset": `${SEARCH_FLOAT.inset}px`,
          "--dp-search-keyboard-height": `${SEARCH_FLOAT.keyboardHeight}px`,
          "--dp-motion-exit": `${MOTION.exit.duration}ms`,
          "--dp-ease-exit": MOTION.exit.easing,
        }}
      >
        {/* 背景页：保留原来的内容与底部导航，只把顶栏让给前台搜索层，
            并整体关掉指针事件，避免在浮窗底下误触。 */}
        {baseLayer}
        {keepAliveLayer}
        {backdropLayer}
        {/* 键盘 + 浮窗之外的热区：点一下只收起键盘，不退出搜索（键盘未弹时不存在）。
            键盘本身与浮窗内容都在它之上，不会被这层吃掉点击。 */}
        {searchKeyboardOpen ? (
          <div
            key="search-hot-zone"
            className="dp-search-hot-zone"
            aria-hidden="true"
            onClick={() => actions.dismissSearchKeyboard()}
          />
        ) : null}
        <div key="top" className="dp-screen-top dp-search-panel">
          <DeviceScreen
            screen={searchScreen}
            frameId={frameId}
            pool={activePool}
            theme={theme}
            interactive
            actions={actions}
            editorHero={editorHero}
        memory={scrollMemory}
            search={topSearch}
            mineBranch={mineBranch}
            downloadBranch={downloadBranch}
            downloadSession={downloadSession}
        ignoredUpdateSession={ignoredUpdateSession}
        updateSession={updateSession}
            uninstallInitialFilter={uninstallInitialFilter}
          />
        </div>
      </div>
    );
  }

  return (
    <div
      className="dp-screen-stack"
      style={{ "--dp-search-float-width": `${SEARCH_FLOAT.width}px` }}
      data-layered={showTop ? "true" : undefined}
      data-page-transition={pageTransition || undefined}
    >
      {splitStageVisible ? (
        <div
          key="split"
          className="dp-split-stage"
          data-phase={splitPhase || "open"}
          style={{
            "--dp-split-master-width": `${splitMasterWidth}px`,
            "--dp-split-detail-width": `${splitDetailWidth}px`,
            "--dp-motion-fast": `${MOTION.fast.duration}ms`,
            "--dp-motion-base": `${MOTION.base.duration}ms`,
            "--dp-motion-enter": `${MOTION.enter.duration}ms`,
            "--dp-motion-exit": `${MOTION.exit.duration}ms`,
            "--dp-ease-standard": MOTION.base.easing,
            "--dp-ease-enter": MOTION.enter.easing,
            "--dp-ease-exit": MOTION.exit.easing,
          }}
          inert={blockScreenInput || showSearchFeedback || splitPhase === "closing"}
        >
          <div
            className="dp-split-final-source"
            aria-hidden={splitSourceInteractive ? undefined : "true"}
            inert={!splitSourceInteractive}
          >
            <DeviceScreen
              screen={splitStageSourceScreen}
              frameId={frameId}
              pool={splitStageSourcePool}
              theme={theme}
              interactive={splitSourceInteractive}
              active={splitSourceInteractive}
              actions={splitSourceInteractive ? actions : splitMasterActions}
              editorHero={editorHero}
              memory={scrollMemory}
              search={splitStageSourceSearch}
              mineBranch={mineBranch}
              mineShelfFailures={mineShelfFailures}
              onRetryMineShelf={onRetryMineShelf}
              downloadBranch={downloadBranch}
              downloadSession={downloadSession}
              ignoredUpdateSession={ignoredUpdateSession}
              updateSession={updateSession}
              historyEmpty={historyEmpty}
              uninstallEmptyFilter={uninstallEmptyFilter}
            />
          </div>
          {splitActive && splitPhase !== "closing" ? (
            <div className="dp-split-master" data-dp-press-immediate="true">
              <DeviceScreen
                screen={splitSourceScreen}
                frameId={splitMasterLayoutId}
                frameOverride={splitMasterFrame}
                pool={splitSourcePool}
                theme={theme}
                interactive
                active
                actions={splitMasterActions}
                editorHero={editorHero}
                memory={scrollMemory}
                search={splitSourceSearch}
                mineBranch={mineBranch}
                mineShelfFailures={mineShelfFailures}
                onRetryMineShelf={onRetryMineShelf}
                downloadBranch={downloadBranch}
                downloadSession={downloadSession}
                ignoredUpdateSession={ignoredUpdateSession}
                updateSession={updateSession}
                historyEmpty={historyEmpty}
                uninstallEmptyFilter={uninstallEmptyFilter}
              />
            </div>
          ) : null}
          {splitActive ? (
            <div className="dp-split-detail" ref={detailNoticeLayerRef}>
              {splitOutgoing ? (
                <div className="dp-split-detail-panel is-outgoing" aria-hidden="true" inert>
                  <DeviceScreen
                    screen={splitOutgoing.screen}
                    frameId={splitDetailLayoutId}
                    frameOverride={splitDetailFrame}
                    pool={splitOutgoing.pool}
                    theme={theme}
                    interactive={false}
                    active={false}
                    actions={actions}
                    editorHero={splitOutgoing.editorHero}
                    memory={scrollMemory}
                    search={splitOutgoing.search}
                    mineBranch={mineBranch}
                    downloadBranch={downloadBranch}
                    downloadSession={downloadSession}
                    ignoredUpdateSession={ignoredUpdateSession}
                    updateSession={updateSession}
                    historyEmpty={historyEmpty}
                    uninstallEmptyFilter={uninstallEmptyFilter}
                  />
                </div>
              ) : null}
              <div
                className={"dp-split-detail-panel is-current" + (splitOutgoing ? " is-entering" : "")}
                inert={blockScreenInput || showSearchFeedback}
              >
                <DeviceScreen
                  screen={topScreen}
                  frameId={splitDetailLayoutId}
                  frameOverride={splitDetailFrame}
                  pool={topPool}
                  theme={theme}
                  interactive
                  detailNoticeOpen={showDetailNotice}
                  liveLinkPreview={liveLinkPreview && inDetail}
                  appInfoPreview={inDetail ? appInfoPreview : undefined}
                  giftSession={inDetail ? giftSession : undefined}
                  giftPreview={giftPreview && inDetail}
                  actions={actions}
                  editorHero={editorHero}
                  memory={scrollMemory}
                  search={topSearch}
                  mineBranch={mineBranch}
                  downloadBranch={downloadBranch}
                  downloadSession={downloadSession}
                  ignoredUpdateSession={ignoredUpdateSession}
                  updateSession={updateSession}
                  uninstallInitialFilter={uninstallInitialFilter}
                  historyEmpty={historyEmpty}
                  uninstallEmptyFilter={uninstallEmptyFilter}
                />
              </div>
            </div>
          ) : null}
          {/* 状态栏与 Home Indicator 由整机共享，左右只保留各自标题栏和底部业务壳层。 */}
          <div className="dp-split-system-status"><ShellStatusBar kind="pad" /></div>
          <div className="dp-split-system-home"><ShellHomeIndicator /></div>
        </div>
      ) : (
        <>
          {baseLayer}
          {keepAliveLayer}
          {underlayPage ? (
            <div key="underlay" className="dp-screen-underlay" aria-hidden="true" inert={blockScreenInput || showSearchFeedback}>
              <DeviceScreen
                screen={underlayPage.screen}
                frameId={frameId}
                pool={underlayPage.pool}
                theme={theme}
                interactive={false}
                active={false}
                actions={actions}
                editorHero={underlayPage.editorHero}
                memory={scrollMemory}
                search={underlayPage.search}
              />
            </div>
          ) : null}
          {showTop ? (
            <div key="top" className="dp-screen-top" ref={detailNoticeLayerRef} inert={blockScreenInput || showSearchFeedback}>
              <DeviceScreen
                screen={topScreen}
                frameId={frameId}
                pool={topPool}
                theme={theme}
                interactive
                detailNoticeOpen={showDetailNotice}
                liveLinkPreview={liveLinkPreview && inDetail}
                appInfoPreview={inDetail ? appInfoPreview : undefined}
                giftSession={inDetail ? giftSession : undefined}
                giftPreview={giftPreview && inDetail}
                actions={actions}
                editorHero={editorHero}
                memory={scrollMemory}
                search={topSearch}
                mineBranch={mineBranch}
                downloadBranch={downloadBranch}
                downloadSession={downloadSession}
                ignoredUpdateSession={ignoredUpdateSession}
                updateSession={updateSession}
                uninstallInitialFilter={uninstallInitialFilter}
                historyEmpty={historyEmpty}
                uninstallEmptyFilter={uninstallEmptyFilter}
              />
            </div>
          ) : null}
          {outgoingPage ? (
            <div key="outgoing" className="dp-screen-top dp-screen-exiting" aria-hidden="true" inert={blockScreenInput || showSearchFeedback}>
              <DeviceScreen
                screen={outgoingPage.screen}
                frameId={frameId}
                pool={outgoingPage.pool}
                theme={theme}
                interactive={false}
                active={false}
                actions={actions}
                editorHero={outgoingPage.editorHero}
                memory={scrollMemory}
                search={outgoingPage.search}
              />
            </div>
          ) : null}
        </>
      )}
      {showDetailNotice && (
        <DetailNotice key={currentId} layerRef={detailNoticeLayerRef} frameId={frameId}
          theme={detailGroup.immersive ? "dark" : theme} onClose={onCloseDetailNotice} />
      )}
      {showSearchFeedback && (
        <PopupPreview
          popup={SEARCH_FEEDBACK_POPUP}
          kind={frameId === "phone" ? "phone" : "pad"}
          frameId={frameId}
          theme={theme}
          onClose={closeSearchFeedback}
        />
      )}
      {showGiftPrompt && (
        <div className="dp-gift-dialog" data-theme={detailGroup.immersive ? "dark" : theme}>
          <PopupPreview popup={{ id: "gift-claim", title: "礼包领取提示",
            copy: `${giftPrompt.appName || "当前应用"}安装后，才能领取礼包`, buttons: ["返回", "立即安装"] }}
            kind={frameId === "phone" ? "phone" : "pad"} frameId={frameId}
            theme={detailGroup.immersive ? "dark" : theme} onClose={closeGiftPrompt} />
        </div>
      )}
      {inDetail && giftPreview && giftFeedback && (
        <div className="dp-gift-toast" data-pad={frameId !== "phone" || undefined} role="status">
          <span className="visually-hidden">{giftFeedback.label}</span>
          <UninstallFeedbackSample kind="toast" theme={detailGroup.immersive ? "dark" : theme}
            label={giftFeedback.label} toastIcon={giftFeedback.success} />
        </div>
      )}
    </div>
  );
}

export const framesFor = (kind) => FRAMES.filter((frame) => frame.kind === kind);
