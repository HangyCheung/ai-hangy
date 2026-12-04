/* 精选 11 个模块组的交付 Demo。
 * 结构与母版同源，样式直接读 styles.css / device-preview.css；
 * only = v2_* 时只渲染该模块，供每个模块独立打包。 */
import React, { useState } from "react";
import {
  AccessoryImage,
  AppCollectionCard,
  CardGroupEditorAppSingle,
  CardGroupApplicationRow,
  CardGroupEditorMulti,
  CardGroupEditorSingle,
  CardGroupGridBanner,
  CardGroupImmersive,
  CardGroupRegular,
  CardGroupSupportiveCopy,
  ListItemAppSpecimen,
  RankingCardGroup,
  SectionTitleBar,
} from "./main.jsx";
import { ShellGridTab } from "./shell-components.jsx";
import { GRID_BANNER } from "./layout-rules.js";
import { rankingCardColors } from "./ranking-card-colors.js";
import { EditorDetailCard, editorDetailBlocks } from "./editor-detail.jsx";

const shortLine = (app) => {
  const first = String(app?.description || app?.intro || "")
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean) || "";
  return first.length > 28 ? `${first.slice(0, 28)}…` : first;
};

const appForRow = (app) => ({
  ...app,
  appName: app.appName || app.name,
  description: shortLine(app),
});

const GRID_TABS = [
  { title: "壁纸", icon: "/icons/figma/grid-tab/ic_wallpaper-zone_filled.svg" },
  { title: "AI 专区", icon: "/icons/figma/grid-tab/ic_ai-zone_filled.svg" },
  { title: "人气热游", icon: "/icons/figma/grid-tab/ic_popular-games_filled.svg" },
  { title: "装机必备", icon: "/icons/figma/grid-tab/ic_essential-apps_filled.svg" },
  { title: "快应用", icon: "/icons/figma/grid-tab/ic_quick-apps_filled.svg" },
];

const GRID_BANNER_ENTRIES = [
  { title: "游戏专区", art: "./assets/grid-banner/material-01.png" },
  { title: "新游首发", art: "./assets/grid-banner/material-02.png" },
  { title: "应用专区", art: "./assets/grid-banner/material-03.png" },
  { title: "会员福利", art: "./assets/grid-banner/material-04.png" },
  { title: "安全专区", art: "./assets/grid-banner/material-05.png" },
  { title: "爱心公益", art: "./assets/grid-banner/material-06.png" },
  { title: "AI 专区", art: "./assets/grid-banner/material-07.png" },
];

/* 与真机预览同一套稳定散列：同一张卡每次渲染取同一组配色，卡与卡之间错开。 */
const gridBannerPair = (seed, index) => {
  const text = `${seed}-${index}`;
  let hash = 0;
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 100000;
  const first = hash % GRID_BANNER.palette.length;
  const step = 1 + (Math.floor(hash / GRID_BANNER.palette.length) % (GRID_BANNER.palette.length - 1));
  const second = (first + step) % GRID_BANNER.palette.length;
  return [GRID_BANNER.palette[first], GRID_BANNER.palette[second]];
};

function ModuleSection({ id, moduleId, title, note, children, disclosure = "icon-text" }) {
  return (
    <section className="md-section" id={id} data-module={id}>
      {title && <SectionTitleBar title={title} size="large" disclosure={disclosure} />}
      {children}
      <footer className="md-section-meta">
        <code className="md-module-id">{moduleId}</code>
        <span>{note}</span>
      </footer>
    </section>
  );
}

const cardTrack = (children) => (
  <div className="dp-cards md-card-track">{children}</div>
);

export function FeaturedModulesDemo({
  apps = [],
  games = [],
  regularCovers = [],
  gameCovers = [],
  editorApps = [],
  coverTones = [],
  only = null,
  /* 只有小编推荐三个模块需要页面内二级详情；其它模块的单模块 Demo
     不渲染这两页，避免交付包里混入与本模块无关的内容。 */
  editorPages = true,
}) {
  const [gridActive, setGridActive] = useState(0);
  /* 小编推荐二级页：页面内整卡，不是浮窗。单选 / 多选共用同一份内容规则。
     openEditor 记录卡型与头部数据，头图跟随被点击的那张卡。 */
  const [openEditor, setOpenEditor] = useState(null);
  const scrollBeforeOpen = React.useRef(0);
  const appCards = apps.slice(0, 5);
  const shelfApps = apps.slice(0, 13);
  const threeApps = apps.slice(0, 15);
  const gameCards = games.slice(0, 5);
  const rankingColors = rankingCardColors(5, "featured-modules-demo");
  const gradientStyle = (index, variable) => (
    coverTones[index] ? { style: { [variable]: coverTones[index] } } : {}
  );
  /* 二级页头图数据：封面跟随被点击的卡，标题 / 说明按卡型给固定文案；
     多应用额外带上卡片底部那一行 4 个图标。 */
  const editorHero = (cover, title, description, icons = [], app = null) => ({
    cover,
    title,
    description,
    icons,
    app,
  });

  const openEditorDetail = (scheme, hero) => {
    if (typeof window !== "undefined") scrollBeforeOpen.current = window.scrollY;
    setOpenEditor({ scheme, hero });
    if (typeof window !== "undefined") window.requestAnimationFrame(() => window.scrollTo(0, 0));
  };
  const closeEditorDetail = () => {
    setOpenEditor(null);
    const top = scrollBeforeOpen.current;
    /* 双帧：第一帧列表才从 hidden 恢复 display，第二帧文档高度回到原值，
       此时再滚才不会被上一帧的短文档截断（否则回到列表时位置会少一截）。 */
    if (typeof window !== "undefined") {
      window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => window.scrollTo(0, top));
      });
    }
  };
  /* 卡片本体是 article，键盘进入与点击走同一条跳转。 */
  /* v2_editor_text 的二级页在单应用 / 多应用之间随机；v2_editor_app 固定多应用。 */
  const editorInteraction = (scheme, interaction = {}, hero = null, random = false) => ({
    ...interaction,
    "data-editor-card": scheme,
    ...(random ? { "data-editor-random": "true" } : {}),
    role: "button",
    tabIndex: 0,
    onClick: () => {
      const chosen = random && Math.random() < 0.5 ? "editor-single" : (random ? "editor-multi" : scheme);
      openEditorDetail(chosen, typeof hero === "function" ? hero(chosen) : hero);
    },
    onKeyDown: (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      const chosen = random && Math.random() < 0.5 ? "editor-single" : (random ? "editor-multi" : scheme);
      openEditorDetail(chosen, typeof hero === "function" ? hero(chosen) : hero);
    },
  });

  const immersiveSection = (
    <ModuleSection
      id="immersive"
      moduleId="v2_highlight_immersive"
      title="重点推荐"
      disclosure="none"
      note="v2_highlight_immersive · 重点突出位卡-沉浸式 · 封面 + 播放 + 应用行"
    >
      {cardTrack(appCards.map((app, index) => (
        <CardGroupImmersive
          key={`immersive-${app.packageName || index}`}
          cover={regularCovers[index] || regularCovers[0]}
          play
          interaction={gradientStyle(index, "--card-gradient-immersive-rgb")}
          appRow={(
            <CardGroupApplicationRow
              icon={app.iconUrl}
              appName={app.appName}
              description={shortLine(app)}
              dark
              button="安装"
            />
          )}
        />
      )))}
    </ModuleSection>
  );

  const gridSection = (
    <ModuleSection
      id="icon-text"
      moduleId="v2_icon_text"
      title={null}
      note="v2_icon_text · Grid Tab · 图标 + 文字入口"
    >
      <div className="md-grid-bar">
        <ShellGridTab kind="phone" items={GRID_TABS} active={gridActive} onChange={setGridActive} />
      </div>
    </ModuleSection>
  );

  const appOneSection = (
    <ModuleSection
      id="app-one"
      moduleId="v2_app_one"
      title="大家都在用"
      note="v2_app_one · 横向应用架 · 末张 APP icon 露 screen_margin / 2"
    >
      <div className="dp-app-shelf md-app-shelf" data-module-group="v2_app_one">
        {shelfApps.map((app, index) => (
          <AppCollectionCard
            key={`shelf-${app.packageName || index}`}
            app={{ appName: app.appName, description: shortLine(app), iconUrl: app.iconUrl }}
            size="M"
            type="应用"
          />
        ))}
      </div>
    </ModuleSection>
  );

  /* v2_grid_banner：SectionTitleBar 标题 + 田字格卡横滑组。
     单卡 160×160，双色 level-2 渐变背景，标题距顶 30，素材安全区 160×106。 */
  const gridBannerSection = (
    <ModuleSection
      id="grid-banner"
      moduleId="v2_grid_banner"
      title="热门专区"
      disclosure="none"
      note="v2_grid_banner · 田字格卡组 · 2.1 / 4.1 / 6.1 张，末张露 screen_margin / 2"
    >
      <div className="dp-grid-banner-track md-grid-banner-track">
        {GRID_BANNER_ENTRIES.map((entry, index) => {
          const [from, to] = gridBannerPair("热门专区", index);
          return (
            <CardGroupGridBanner
              key={`grid-banner-${index}`}
              title={entry.title}
              art={entry.art}
              from={`var(${from})`}
              to={`var(${to})`}
              interaction={{ "data-grid-banner": "true" }}
            />
          );
        })}
      </div>
    </ModuleSection>
  );

  const appThreeSection = (
    <ModuleSection
      id="app-three"
      moduleId="v2_app_three"
      title="发现实用好应用"
      note="v2_app_three · 榜单卡组 · 3 行组 · 下一组第一行 APP icon 露 screen_margin / 2"
    >
      <div className="dp-ranking-track md-three-track" data-kind="three">
        {Array.from({ length: 5 }, (_, index) => (
          <RankingCardGroup
            key={`three-${index}`}
            apps={threeApps.slice(index * 3, index * 3 + 3)}
            specimen={false}
            groups={["three"]}
            threeTrack={false}
            type="应用"
          />
        ))}
      </div>
    </ModuleSection>
  );

  const editorAppSection = (
    <ModuleSection
      id="editor-app"
      moduleId="v2_editor_app"
      title="精选游戏推荐"
      disclosure="none"
      note="v2_editor_app · 小编推荐 · 多应用"
    >
      {cardTrack(appCards.map((app, index) => {
        const cover = regularCovers[index] || regularCovers[0];
        const iconApps = Array.from({ length: 4 }, (_, offset) => (
          editorApps[(index + offset) % Math.max(1, editorApps.length)]
          || apps[(index + offset) % Math.max(1, apps.length)]
        ));
        const heroIcons = iconApps.map((iconApp) => ({
          src: iconApp?.iconUrl || "",
          alt: iconApp?.appName || iconApp?.name || "应用名称",
        }));
        return (
          <CardGroupEditorMulti
            key={`editor-app-${app.packageName || index}`}
            cover={cover}
            interaction={editorInteraction(
              "editor-multi",
              gradientStyle(index, "--card-gradient-multi-rgb"),
              editorHero(cover, "小编推荐", shortLine(app), heroIcons),
            )}
            copy={(
              <CardGroupSupportiveCopy
                title="小编推荐"
                description={shortLine(app)}
                dark
              />
            )}
            icons={heroIcons.map((icon, offset) => (
              <AccessoryImage
                key={`${index}-${offset}`}
                src={icon.src}
                alt={icon.alt}
                size={50}
                className="is-app-ring"
              />
            ))}
          />
        );
      }))}
    </ModuleSection>
  );

  /* v2_editor_one_app：只有小编推荐 · 单应用卡，点进去固定是单应用详情。 */
  const editorAppSingleSection = (
    <ModuleSection
      id="editor-appsingle"
      moduleId="v2_editor_one_app"
      title="精选游戏推荐"
      disclosure="none"
      note="v2_editor_one_app · 小编推荐·单应用"
    >
      {cardTrack(
        appCards.map((app, index) => {
          const cover = regularCovers[index] || regularCovers[0];
          return (
            <CardGroupEditorAppSingle
              key={`editor-appsingle-${app.packageName || index}`}
              cover={cover}
              interaction={editorInteraction(
                "editor-single",
                editorHero(cover, "小编推荐", shortLine(app), [], appForRow(app)),
              )}
              copy={(
                <CardGroupSupportiveCopy
                  title="小编推荐"
                  description={shortLine(app)}
                  dark
                />
              )}
              app={appForRow(app)}
            />
          );
        }),
      )}
    </ModuleSection>
  );

  const rankingSection = (
    <ModuleSection
      id="ranking"
      moduleId="v2_app_rank"
      title="人气应用榜"
      disclosure="none"
      note="v2_app_rank · 排行卡 · 整数卡宽与整数露边"
    >
      <div className="dp-ranking-track md-ranking-track" data-kind="card">
        {rankingColors.map((color) => (
          <RankingCardGroup
            key={`ranking-${color}`}
            apps={appCards.slice(0, 3)}
            specimen={false}
            groups={["card"]}
            cardTitle="热门应用"
            colorFamily={color}
          />
        ))}
      </div>
    </ModuleSection>
  );

  const regularSection = (
    <ModuleSection
      id="regular"
      moduleId="v2_highlight_normal"
      title="精选游戏推荐"
      disclosure="none"
      note="v2_highlight_normal · 常规卡 · 封面 + 应用行"
    >
      {cardTrack(appCards.map((app, index) => (
        <CardGroupRegular
          key={`regular-${app.packageName || index}`}
          cover={regularCovers[index] || regularCovers[0]}
          appRow={(
            <CardGroupApplicationRow
              icon={app.iconUrl}
              appName={app.appName}
              description={shortLine(app)}
              button="安装"
            />
          )}
        />
      )))}
    </ModuleSection>
  );

  const editorTextSection = (
    <ModuleSection
      id="editor-text"
      moduleId="v2_editor_text"
      title="精选游戏推荐"
      disclosure="none"
      note="v2_editor_text · 小编推荐·文本"
    >
      {cardTrack([
        ...appCards.slice(0, 3).map((app, index) => {
          const cover = regularCovers[index] || regularCovers[0];
          const heroIcons = Array.from({ length: 4 }, (_, offset) => (
            apps[(index + offset + 2) % Math.max(1, apps.length)]
          )).map((iconApp) => ({
            src: iconApp?.iconUrl || "",
            alt: iconApp?.appName || iconApp?.name || "应用名称",
          }));
          return (
            <CardGroupEditorSingle
              key={`editor-text-${app.packageName || index}`}
              cover={cover}
              interaction={editorInteraction(
                "editor-single",
                gradientStyle(index, "--card-gradient-single-rgb"),
                (chosen) => editorHero(
                  cover,
                  chosen === "editor-single" ? "小编推荐" : "小编推荐 · 多应用",
                  shortLine(app),
                  chosen === "editor-multi" ? heroIcons : [],
                  chosen === "editor-single" ? appForRow(app) : null,
                ),
                true,
              )}
              copy={(
                <CardGroupSupportiveCopy
                  title="小编推荐"
                  description={shortLine(app)}
                  dark
                  button="查看"
                />
              )}
            />
          );
        }),
        ...appCards.slice(0, 2).map((app, index) => {
          const cover = regularCovers[index + 3] || regularCovers[0];
          const iconApps = Array.from({ length: 4 }, (_, offset) => (
            editorApps[(index + offset + 2) % Math.max(1, editorApps.length)]
            || apps[(index + offset) % Math.max(1, apps.length)]
          ));
          const heroIcons = iconApps.map((iconApp) => ({
            src: iconApp?.iconUrl || "",
            alt: iconApp?.appName || iconApp?.name || "应用名称",
          }));
          return (
            <CardGroupEditorMulti
              key={`editor-text-multi-${app.packageName || index}`}
              cover={cover}
              interaction={editorInteraction(
                "editor-multi",
                gradientStyle(index + 3, "--card-gradient-multi-rgb"),
                (chosen) => editorHero(
                  cover,
                  chosen === "editor-single" ? "小编推荐" : "小编推荐 · 多应用",
                  shortLine(app),
                  chosen === "editor-multi" ? heroIcons : [],
                  chosen === "editor-single" ? appForRow(app) : null,
                ),
                true,
              )}
              copy={(
                <CardGroupSupportiveCopy
                  title="小编推荐 · 多应用"
                  description={shortLine(app)}
                  dark
                  button="查看"
                />
              )}
              icons={heroIcons.map((icon, offset) => (
                <AccessoryImage
                  key={`${index}-multi-${offset}`}
                  src={icon.src}
                  alt={icon.alt}
                  size={50}
                  className="is-app-ring"
                />
              ))}
            />
          );
        }),
      ])}
    </ModuleSection>
  );

  const bookingSection = (
    <ModuleSection
      id="reservation"
      moduleId="v2_highlight_game_booking"
      title="游戏预约"
      note="v2_highlight_game_booking · 常规卡 + ListItemApp Page 两字段"
    >
      {cardTrack(gameCards.map((game, index) => (
        <CardGroupRegular
          key={`reservation-${game.bundleId || index}`}
          cover={gameCovers[index] || gameCovers[0]}
          appRow={(
            <ListItemAppSpecimen
              app={appForRow(game)}
              secondaryText="2027年12月 · 2785人预约"
              compactIcon
              hideDivider
              hideDescription
              buttonLabel="预约"
            />
          )}
        />
      )))}
    </ModuleSection>
  );

  const sections = [
    ["v2_highlight_immersive", immersiveSection],
    ["v2_icon_text", gridSection],
    ["v2_app_one", appOneSection],
    ["v2_grid_banner", gridBannerSection],
    ["v2_app_three", appThreeSection],
    ["v2_editor_app", editorAppSection],
    ["v2_editor_one_app", editorAppSingleSection],
    ["v2_app_rank", rankingSection],
    ["v2_highlight_normal", regularSection],
    ["v2_editor_text", editorTextSection],
    ["v2_highlight_game_booking", bookingSection],
  ];
  const visible = sections
    .filter(([id]) => !only || id === only)
    .map(([id, node]) => React.cloneElement(node, { key: id }));

  const editorPanels = [
    ["editor-single", "小编推荐 · 单应用"],
    ["editor-multi", "小编推荐 · 多应用"],
  ];

  return (
    <div className="md-demo" data-mode="phone" data-only={only || undefined}>
      <div className="md-device" hidden={Boolean(openEditor)}>{visible}</div>
      {editorPages && editorPanels.map(([scheme, label]) => (
        <div
          className="md-editor-page"
          key={scheme}
          data-editor-page={scheme}
          hidden={openEditor?.scheme !== scheme}
        >
          <div className="md-editor-bar">
            <button type="button" className="md-editor-back" data-editor-close onClick={closeEditorDetail}>
              返回
            </button>
            <span>{label}</span>
          </div>
          <div className="md-editor-frame">
            <EditorDetailCard
              scheme={scheme}
              hero={(openEditor?.scheme === scheme && openEditor.hero) || {
                cover: regularCovers[0],
                title: scheme === "editor-single" ? "小编推荐单个" : "小编推荐多应用",
                description: scheme === "editor-single"
                  ? "一款真正能提升效率的应用"
                  : "一组覆盖校园常用场景的应用",
                icons: scheme === "editor-multi"
                  ? editorApps.slice(0, 4).map((iconApp) => ({
                    src: iconApp?.iconUrl || "",
                    alt: iconApp?.appName || iconApp?.name || "应用名称",
                  }))
                  : [],
              }}
              blocks={editorDetailBlocks(scheme, editorApps, regularCovers)}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
