/* 小编推荐 · 二级详情页（页面内的卡片）
 *
 * 探索频道浮窗里的小编推荐卡点进来落在这里。样式与浮窗共用同一套规则：
 *   - 页面背景 ui-basic/bg/base-1；详情卡 / 内容面 ui-basic/bg/base-2；
 *     滚动悬浮单应用卡 ui-basic/bg/base-3；
 *   - Phone 卡片铺满；Pad 独立页横屏左右分栏、竖屏上下分区平铺；
 *   - 内容元素按卡型白名单取用：
 *       小编单应用：标题 / 文本 / 图片 / 底部独立应用卡 / 滚动悬浮单应用卡
 *       小编多应用：标题 / 文本 / 图片 / 单应用组 / 多应用组
 *   - 标题 / 文本 / 图片 / 底部卡：上下 p_list_item_2，左右 screen_margin；
 *     单应用组 / 多应用组：上下 p_list_item_1，左右 app_grid_padding；
 *     悬浮单应用卡：四边 screen_margin；内容区整体上下 responsive/list_item_padding。
 * 应用行统一复用站点 ListItemAppSpecimen（56dp 图标、80dp 行高、整行按压缩小）。
 */
import React, { useEffect, useRef, useState } from "react";
import { InstallActionButton, ListItemAppSpecimen, sampleCoverColor } from "./main.jsx";
import { ShellTitleBar } from "./shell-components.jsx";
import { assetUrl } from "./asset-url.js";
import { EDITOR_DETAIL_LAYOUT } from "./layout-rules.js";
import "./editor-detail.css";

const shortLine = (app, limit = 28) => {
  const source = String(app?.description || app?.tagline || app?.intro || "");
  const first = source.split("\n").map((line) => line.trim()).find(Boolean) || "";
  return first.length > limit ? `${first.slice(0, limit)}…` : first;
};

/* 应用行的一句话描述（ListItemAppPage Element 的第三字段）用编辑口径，
   不用商店里的长段推荐语；商店 tagline 只在没有词条时截第一句兜底。 */
const SHORT_DESC = {
  知乎: "高质量问答社区",
  微信: "沟通与支付一体化",
  QQ: "群文件与屏幕共享",
  支付宝: "支付、理财与服务",
  美团: "吃喝玩乐全都有",
  哔哩哔哩: "年轻人的视频社区",
  小红书: "标记我的生活",
  夸克: "搜索、网盘与扫描",
  抖音: "记录美好生活",
  高德地图: "导航与出行服务",
  淘宝: "万能的购物平台",
  京东: "品质购物与物流",
  微博: "热点资讯随时追",
  网易云音乐: "音乐与歌单社区",
  百度网盘: "文件存储与分享",
  钉钉: "协同办公与通知",
};

/* 应用池是真实商店数据，名称带商店后缀（「小红书 - 你的生活兴趣社区」）；
   详情里的列表行用短名，与真实客户端的应用名一致。 */
const appLabel = (app) => {
  const name = String(app?.name || app?.appName || "应用");
  return name.split(" - ")[0].split("-")[0].trim() || name;
};

const toRow = (app) => ({
  appName: appLabel(app),
  iconUrl: app?.iconUrl || app?.iconLocal || "",
  description: SHORT_DESC[appLabel(app)] || shortLine(app, 22),
});

const pickApps = (apps, names, fallbackFrom = 0, count = 1) => {
  const list = Array.isArray(apps) ? apps : [];
  const found = names
    .map((name) => list.find((app) => appLabel(app).includes(name)))
    .filter(Boolean);
  for (let index = 0; found.length < count && index < list.length; index += 1) {
    const candidate = list[(fallbackFrom + index) % list.length];
    if (candidate && !found.includes(candidate)) found.push(candidate);
  }
  return found.slice(0, count);
};

/* 两个卡型的正文：小编推荐是「一篇文章 + 一组应用」，正文比卡片更长，
   首屏先给标题 / 文本，再穿插应用组。数据里的顺序就是阅读顺序。 */
export function editorDetailBlocks(scheme, apps = [], covers = []) {
  const single = pickApps(apps, ["知乎", "微信", "哔哩哔哩"], 0, 1)[0];
  const multi = pickApps(apps, ["微信", "QQ", "支付宝", "美团", "哔哩哔哩"], 3, 5);
  const singleRows = pickApps(apps, ["知乎", "哔哩哔哩", "微信"], 0, 3).map(toRow);
  const multiRows = multi.map(toRow);
  const cover = covers[0] || "";
  /* 正文配图避开顶部头图用的那张，避免同一张图在首屏出现两次。 */
  const inlineCovers = covers.filter((src) => src && src !== cover);
  const inline = inlineCovers[0] || cover;
  const inlineAlt = inlineCovers[1] || inline;
  const primary = single ? toRow(single) : singleRows[0];

  if (scheme === "editor-single") {
    return [
      { kind: "title", text: "一款能陪你读完一学期的应用" },
      {
        kind: "text",
        text: "这周断断续续试了七八款效率工具，最后留在手机里的只有知乎。它不是那种打开就能立刻给出答案的工具，但一门课从预习、找资料到期末复习，几乎每个环节都能用得上。尤其是遇到老师一句带过、教材又写得很抽象的概念，先看看有没有同专业的人认真解释过，往往比反复啃同一页更快。",
      },
      { kind: "image", src: inline, alt: "详情配图" },
      {
        kind: "text",
        text: "我自己的用法是把它当成“入口”，而不是终点。搜到一个问题之后，顺着高赞回答里的关键词继续查教材、论文或者公开课，最后把真正有用的那几段整理进自己的笔记。收藏夹按课程命名，一门课一个，期末翻起来不会像现在这样，几百条收藏躺在同一个文件夹里谁也找不到。",
      },
      ...(primary ? [{ kind: "singleApp", app: primary }] : []),
      {
        kind: "text",
        text: "碰到需要跟着画面一步步操作的实验、软件安装或者习题讲解，我会转到哔哩哔哩找一节完整的课。倍速看一遍、再自己动手做一遍，比只看文字步骤更容易记住关键操作；收藏时顺手写一句这节讲了什么，期末复习能省下重新翻视频的时间。",
      },
      {
        kind: "text",
        text: "微信更多是兜底：班级群、课程群和社团群都在里面，重要的通知和文件不会漏。把群按课程置顶，文件统一收进群文件，再关掉不重要的推送，打开微信时就不会被几十条闲聊淹没，找一份作业也不用翻半小时聊天记录。",
      },
      {
        kind: "text",
        text: "关注列表也值得清理一遍。刚注册的时候容易见一个关注一个，结果首页全是碎片化的段子和情绪输出。后来只留下三五个和专业课相关的领域，再屏蔽掉明显带货的账号，首页的信息密度一下就上来了，碎片时间刷十分钟也能有点收获。",
      },
      {
        kind: "text",
        text: "真正需要提醒的是别把收藏当成学会。看到一条讲得很清楚的回答，当天就照着做一遍：把里面的方法套到自己的作业上，或者用它解释一遍给同学听。说不清楚的地方再回去补，这样一轮下来，留在脑子里的东西比收藏夹里多得多。",
      },
      { kind: "image", src: inlineAlt, alt: "详情配图" },
      {
        kind: "text",
        text: "如果只想在手机里留一个和学习有关的应用，我会先留它。不是因为它能解决所有问题，而是它足够安静：没有强推的通知，没有必须每天签到才能解锁的功能，打开之后就是搜索框和问题列表。对容易分心的人来说，这种克制本身就是一种效率。",
      },
      {
        kind: "text",
        text: "最后说一个很小的习惯：每次查完一个问题，顺手在笔记里写一句“这次是怎么找到答案的”。是搜索词起效了，还是某个答主的主页值得长期关注？积累几周之后，你会发现自己找资料的速度明显变快，也不再需要靠漫无目的地刷首页来碰运气。",
      },
      /* 内容最底部固定是底部独立应用卡；滚动悬浮单应用卡排在它前面。 */
      ...(primary ? [{ kind: "floatingApp", app: { ...primary, ctaLabel: "安装" } }] : []),
      ...(primary ? [{ kind: "bottomApp", app: primary }] : []),
    ];
  }

  return [
    {
      kind: "text",
      text: "这组应用是按“一天的使用顺序”排的：早上看通知、白天查资料、傍晚处理支付和吃饭，晚上再和同学同步进度。不是每个都得装，按你目前最卡的那一环挑一两款就够了。",
    },
    { kind: "title", text: "本周效率应用合集" },
    {
      kind: "text",
      text: "先说结论：如果只能留三个，我会选微信、支付宝和哔哩哔哩。前两个负责把日常的沟通和支付跑通，最后一个负责在长时间学习之后换换脑子。剩下的几款按需补充，不必为了“看起来很高效”而全部装上。",
    },
    { kind: "image", src: inline, alt: "详情配图" },
    {
      kind: "text",
      text: "早上最容易浪费时间的是在各个群里翻通知。把班级群、社团群和课程群分别置顶，免打扰只留给不重要的群，起床之后花两分钟就能把当天要处理的事过一遍。文件类的往来尽量走群文件，别让一份作业在五个聊天窗口里各存一个版本。",
    },
    ...(singleRows[0] ? [{ kind: "singleApp", app: singleRows[0] }] : []),
    {
      kind: "text",
      text: "知乎更适合找同校同好和课程经验：社团招新、约自习、找一起打球的人，都能先搜一轮同校话题，比在几百人的大群里发一句“有人吗”有效得多。用的时候把个人信息的可见范围收紧一点，只对真正想参与的圈子开放。",
    },
    {
      kind: "text",
      text: "到了饭点和周末，支付与本地生活类的应用就派上用场。提前把常去的店、常走的路线和常用的收货地址存好，临时要找优惠或者下单时能少翻好几层菜单。和同学拼单之前先把口味、地址和预算发清楚，也能避免点完再改。",
    },
    ...(multiRows.length ? [{ kind: "multiApp", apps: multiRows }] : []),
    {
      kind: "text",
      text: "这五款的分工其实很清楚：微信负责日常沟通和收通知，QQ 的群文件与屏幕共享在小组作业时更顺手，支付宝处理班费、打印店和校园卡充值，美团解决吃饭和周末安排，哔哩哔哩则用来找课程讲解和放松。它们不需要同时打开，按场景切换就行。",
    },
    {
      kind: "text",
      text: "装完之后建议花十分钟做一次整理：把不常用的通知关掉，把常用功能放到底栏，再给每个应用设一个明确的使用场景。应用越多，越需要一个“什么时候打开它”的理由，否则它们只会把注意力切得更碎。",
    },
    { kind: "image", src: inlineAlt, alt: "详情配图" },
    {
      kind: "text",
      text: "一周之后再回头看：哪些应用这周真的打开过，哪些只是装完就忘？把后一类卸掉，留下真正参与了生活的几款。工具的价值不在于数量，而在于你能否在需要的时候立刻想起它、并且一打开就能完成手头这件事。",
    },
  ];
}

const ALLOWED = {
  "editor-single": new Set(["title", "text", "image", "singleApp", "bottomApp", "floatingApp"]),
  "editor-multi": new Set(["title", "text", "image", "singleApp", "multiApp"]),
};

const isAppGroup = (block) => block.kind === "singleApp" || block.kind === "multiApp";

/* 白名单 + 阅读顺序兜底：标题下面一定有文本，应用组之间始终穿插文本，
   小编单应用的第一个内容元素固定为单应用组。 */
export function normalizeBlocks(scheme, blocks = []) {
  const allowed = ALLOWED[scheme] || ALLOWED["editor-multi"];
  const filtered = blocks.filter((block) => allowed.has(block.kind));
  /* 小编单应用：第一个内容元素固定是单应用组；小编多应用：第一个模块优先展示文本。 */
  const headKind = scheme === "editor-single" ? null : "text";
  const head = headKind ? filtered.find((block) => block.kind === headKind) : null;
  const ordered = head && filtered[0] !== head
    ? [head, ...filtered.filter((block) => block !== head)]
    : filtered;

  const withTitleText = [];
  ordered.forEach((block) => {
    withTitleText.push(block);
    if (block.kind !== "title") return;
    const next = ordered[ordered.indexOf(block) + 1];
    if (!next || next.kind !== "text") {
      withTitleText.push({
        kind: "text",
        text: `围绕「${block.text}」，我们把最常用的几款放在一起，按自己的使用习惯取用即可。`,
      });
    }
  });

  const separated = [];
  withTitleText.forEach((block) => {
    const prev = separated[separated.length - 1];
    if (isAppGroup(block) && prev && isAppGroup(prev)) {
      separated.push({
        kind: "text",
        text: "这几款各有分工，按你平时用得最多的场景挑一两款就够了。",
      });
    }
    separated.push(block);
  });
  /* 小编多应用：最后一项固定是「合集」多应用组——
     内容为上方所有单应用组 / 多应用组的应用并集，且合集中上一项必须是文本。 */
  if (scheme === "editor-multi") {
    const body = separated.slice();
    if (body[body.length - 1]?.kind === "multiApp") body.pop();
    const union = [];
    const seen = new Set();
    body.forEach((block) => {
      const apps = block.kind === "singleApp"
        ? [block.app]
        : block.kind === "multiApp" ? block.apps : [];
      apps.forEach((app) => {
        if (!app) return;
        const key = `${app.appName || ""}|${app.iconUrl || ""}`;
        if (seen.has(key)) return;
        seen.add(key);
        union.push(app);
      });
    });
    if (union.length) {
      if (body[body.length - 1]?.kind !== "text") {
        body.push({ kind: "text", text: "把上面提到的应用放在一起，方便按顺序查看和安装。" });
      }
      body.push({ kind: "multiApp", apps: union });
      return body;
    }
  }
  /* 小编单应用：单应用组是第 6 类元素，但不得出现在内容区最顶部或最底部。 */
  if (scheme === "editor-single") {
    const body = separated.slice();
    const singleIndex = body.findIndex((block) => block.kind === "singleApp");
    if (singleIndex === 0) {
      const [single] = body.splice(0, 1);
      const textIndex = body.findIndex((block) => block.kind === "text");
      body.splice(Math.max(1, textIndex + 1), 0, single);
    }
    if (body[body.length - 1]?.kind === "singleApp") {
      const [single] = body.splice(body.length - 1, 1);
      const bottomIndex = body.findIndex((block) => block.kind === "bottomApp");
      if (bottomIndex >= 0) body.splice(bottomIndex, 0, single);
      else body.push(single, { kind: "text", text: "把这款应用放在最后再说明一次，方便直接安装。" });
    }
    return body;
  }
  return separated;
}

function AppRow({ app, onInspect, onOpenApp, appType = "应用", interactiveInstall = false }) {
  const isGame = appType === "秒玩" || appType === "小游戏";
  const installGreen = interactiveInstall && !isGame;
  return (
    <ListItemAppSpecimen
      app={app}
      type={appType}
      buttonAppearance={installGreen ? "green" : undefined}
      interactiveInstall={installGreen}
      onInspect={onOpenApp
        ? () => onOpenApp(app)
        : (onInspect ? () => onInspect(app) : undefined)}
    />
  );
}

/* 二级页头图区：与探索频道卡片的头部同一套结构。
 * 单应用：通栏封面 + 底部压暗 + 标题 / 说明，高度固定 392dp；
 * 多应用：通栏封面 + 标题 / 说明 + 分隔线 + 4 列应用图标，高度固定 392dp。
 * 高度按 Figma 5133:234444 / 585:273790，切 Pad 也不随宽度缩放。 */
function EditorHero({ scheme, hero, onOpenApp, appType = "应用" }) {
  const isGame = appType === "秒玩" || appType === "小游戏";
  const [gradientRgb, setGradientRgb] = useState(null);
  useEffect(() => {
    setGradientRgb(null);
    return sampleCoverColor(hero?.cover, setGradientRgb);
  }, [hero?.cover]);
  const icons = scheme === "editor-multi" && Array.isArray(hero?.icons)
    ? hero.icons.slice(0, 4)
    : [];
  const singleApp = scheme === "editor-single" ? hero?.app || null : null;
  const standardSource = Array.isArray(hero?.icons) ? hero.icons : [];
  const standardRow = standardSource.length
    ? Array.from({ length: 6 }, (_, index) => standardSource[index % standardSource.length])
    : [];
  const standardRows = [standardRow, standardRow].map((row) => [...row, ...row]);
  const standardStyle = hero?.cardStyle === "standard" ? {
    "--editor-card-preview-width": hero.cardWidth ? `${hero.cardWidth}px` : "100%",
    "--editor-card-preview-ratio": hero.cardWidth && hero.cardHeight
      ? `${hero.cardWidth} / ${hero.cardHeight}`
      : "1 / 1.125",
    "--editor-card-preview-start": hero.gradientStart || "var(--color-ui-basic-fill-element-2)",
    "--editor-card-preview-end": hero.gradientEnd || "var(--color-ui-basic-fill-element-2)",
  } : undefined;

  /* 榜单跑马灯左栏必须保留原卡的标题、双轨图标与渐变，不能再套小编详情头图。 */
  if (hero?.cardStyle === "standard") {
    return (
      <div
        className="editor-detail-hero editor-detail-card-preview is-standard"
        data-card-preview="true"
        data-editor-hero
        style={standardStyle}
      >
        <div className="editor-detail-card-preview-tracks" aria-hidden="true">
          {standardRows.map((row, rowIndex) => (
            <div
              className={`editor-detail-card-preview-track ${rowIndex === 0 ? "is-forward" : "is-reverse"}`}
              key={`row-${rowIndex}`}
            >
              {row.map((icon, index) => (
                <span className="editor-detail-card-preview-icon" key={`${icon.alt || "icon"}-${index}`}>
                  <img src={icon.src} alt="" />
                </span>
              ))}
            </div>
          ))}
        </div>
        <div className="editor-detail-card-preview-copy">
          {hero.eyebrow ? <span>{hero.eyebrow}</span> : null}
          {hero.title ? <strong>{hero.title}</strong> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className="editor-detail-hero"
      data-editor-hero
      data-editor-scheme={scheme}
      data-theme="dark"
      style={gradientRgb ? { "--card-gradient-single-rgb": gradientRgb, "--card-gradient-multi-rgb": gradientRgb } : undefined}
    >
      {hero?.cover ? (
        <img className="editor-detail-hero-image" src={hero.cover} alt={hero.alt || ""} />
      ) : null}
      {/* 与封面同源的取色遮罩：单应用 79dp 压暗、多应用 77dp 压在图标行上方。 */}
      <span
        className={`card-group-editor-gradient ${scheme === "editor-multi" || singleApp ? "is-multi" : "is-single"}`}
        aria-hidden="true"
      />
      {hero?.title || hero?.description ? (
        <div className="editor-detail-hero-copy">
          <span className="editor-detail-hero-copy-inner">
            {hero.title ? <strong>{hero.title}</strong> : null}
            {hero.description ? <small>{hero.description}</small> : null}
          </span>
        </div>
      ) : null}
      {icons.length ? (
        <div className={`editor-detail-hero-icons ${isGame ? "is-game" : ""}`.trim()}>
          {icons.map((icon, index) => (
            <span className={`editor-detail-hero-icon ${isGame ? "is-game" : ""}`.trim()} key={`${icon.alt || "icon"}-${index}`}>
              <img src={icon.src} alt={icon.alt || ""} />
            </span>
          ))}
        </div>
      ) : null}
      {singleApp ? (
        <div className="editor-detail-hero-app-row">
          {/* 头部这一行应用与内容区列表一样，点击整行进对应应用详情。 */}
          <ListItemAppSpecimen
            app={singleApp}
            type={appType}
            dark
            hideDivider
            disablePress
            onInspect={onOpenApp ? () => onOpenApp(singleApp) : undefined}
          />
        </div>
      ) : null}
    </div>
  );
}

function Block({ block, onInspect, onOpenApp, appType = "应用" }) {
  switch (block.kind) {
    case "title":
      return (
        <div className="editor-detail-block" data-editor-block="title">
          <h2 className="editor-detail-title">{block.text}</h2>
        </div>
      );
    case "text":
      return (
        <div className="editor-detail-block" data-editor-block="text">
          <p className="editor-detail-text">{block.text}</p>
        </div>
      );
    case "image":
      return (
        <div className="editor-detail-block" data-editor-block="image">
          <span className="editor-detail-image">
            {block.src ? <img src={block.src} alt={block.alt || ""} loading="lazy" /> : null}
          </span>
        </div>
      );
    case "singleApp":
      return (
        <div className="editor-detail-app-group" data-editor-block="singleApp">
          <AppRow app={block.app} onInspect={onInspect} onOpenApp={onOpenApp} appType={appType} />
        </div>
      );
    case "multiApp":
      return (
        <div className="editor-detail-app-group is-multi" data-editor-block="multiApp">
          {block.apps.map((app) => (
            <AppRow key={app.appName + app.iconUrl} app={app} onInspect={onInspect} onOpenApp={onOpenApp} appType={appType} />
          ))}
        </div>
      );
    case "floatingApp":
      /* 滚动悬浮单应用卡是贴在滚动视口底部的覆盖层（见 FloatingAppOverlay），
         正文里不占滚动高度。 */
      return null;
    case "bottomApp":
      /* 底部独立应用卡固定在内容最底部，作为最后一个内容块参与滚动。 */
      return (
        <div className="editor-detail-block" data-editor-block="bottomApp">
          <BottomAppCardView app={block.app} appType={appType} />
        </div>
      );
    default:
      return null;
  }
}

/* 底部独立应用卡本体（Figma 5133:235384）：80dp 应用图标 + 名称 + 一句话描述 + 安装。
   它属于内容流，固定在正文最后。 */
function BottomAppCardView({ app, appType = "应用" }) {
  if (!app) return null;
  const isGame = appType === "秒玩" || appType === "小游戏";
  return (
    <div className="editor-detail-bottom-card">
      <span className={`editor-detail-bottom-icon ${isGame ? "is-game" : ""}`.trim()}>
        {app.iconUrl ? <img src={app.iconUrl} alt="" /> : null}
      </span>
      <span className="editor-detail-bottom-copy">
        <strong>{app.appName}</strong>
        <small>{app.description}</small>
      </span>
      {isGame ? (
        <button type="button" className="editor-detail-bottom-action is-game">
          秒玩
        </button>
      ) : (
        <InstallActionButton
          appearance="green"
          size="L"
          initialLabel={app.ctaLabel || "安装"}
          className="editor-detail-bottom-install"
        />
      )}
    </div>
  );
}

/* 滚动悬浮单应用卡：贴在滚动视口底部的紧凑行，进入 / 驻留 / 退出跟随滚动。 */
function FloatingAppOverlay({ app, cardRef, appType = "应用" }) {
  if (!app) return null;
  return (
    <div className="editor-detail-bottom-overlay">
      <div className="editor-detail-bottom-layer" ref={cardRef} data-visible="false">
        <div className="editor-detail-floating-surface">
          <AppRow app={app} appType={appType} interactiveInstall />
        </div>
      </div>
    </div>
  );
}

/**
 * 小编推荐二级页：页面底色 base-1，详情卡 / 内容面 base-2。
 * Phone 铺满并整卡滚动；Pad 独立页按横屏左右分栏、竖屏上下分区平铺。
 */
export function EditorDetailCard({
  scheme,
  blocks,
  hero,
  onInspect,
  onOpenApp,
  frameKind,
  onClose,
  onExternal,
  topActions = true,
  appType = "应用",
  presentation = "page",
  normalize = true,
}) {
  const scrollRef = useRef(null);
  const bodyRef = useRef(null);
  const floatingRef = useRef(null);
  const [scrolled, setScrolled] = useState(false);
  const ordered = normalize ? normalizeBlocks(scheme, blocks || []) : (blocks || []);
  const floatingApp = scheme === "editor-single"
    ? ordered.find((block) => block.kind === "floatingApp")?.app
    : undefined;

  /* 滚动悬浮单应用卡：
     - 单应用组完全滚出顶部后才向上渐显；
     - 底卡的 app 图标刚进入视口底部时立刻向下退场；
     - 进 / 退都按固定时长，不随滚动距离拉长。 */
  useEffect(() => {
    const scrollEl = scrollRef.current;
    const bodyEl = bodyRef.current;
    const cardEl = floatingRef.current;
    if (!floatingApp || !scrollEl || !bodyEl || !cardEl) return undefined;
    const reduced = typeof window !== "undefined"
      && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let shown = null;
    const update = () => {
      frame = 0;
      /* 单应用内容区已没有单应用组：以内容区第一项（标题）滚出顶部作为显示起点。 */
      const triggerBlock = bodyEl.firstElementChild;
      if (!triggerBlock) return;
      const viewport = scrollEl.getBoundingClientRect();
      const singleGone = triggerBlock.getBoundingClientRect().bottom < viewport.top;
      const bottomCard = bodyEl.querySelector('[data-editor-block="bottomApp"]');
      const bottomIcon = bottomCard
        ? (bottomCard.querySelector(".editor-detail-bottom-icon") || bottomCard)
        : null;
      /* 底卡图标刚露头就开始退场；用图标而不是整卡，退场时机更早、更快。 */
      const bottomRevealed = bottomIcon
        ? bottomIcon.getBoundingClientRect().top < viewport.bottom
        : false;
      const show = singleGone && !bottomRevealed;
      if (show === shown) return;
      shown = show;
      cardEl.style.transitionDuration = reduced ? "0ms" : (show ? "160ms" : "110ms");
      cardEl.style.transform = show ? "translateY(0)" : "translateY(100%)";
      cardEl.style.opacity = show ? "1" : "0";
      cardEl.dataset.visible = show ? "true" : "false";
    };
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(update);
    };
    update();
    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      scrollEl.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [floatingApp, ordered.length]);

  const splitPage = presentation === "page" && String(frameKind || "").startsWith("pad");
  const landscapePage = splitPage && frameKind === "pad-landscape";
  const splitStyle = splitPage ? {
    "--editor-content-max-width": `${EDITOR_DETAIL_LAYOUT.padContentMaxWidth}px`,
    "--editor-hero-share": `${(EDITOR_DETAIL_LAYOUT.heroRatio[frameKind] || 0.5) * 100}%`,
  } : undefined;
  const heroNode = <EditorHero scheme={scheme} hero={hero} onOpenApp={onOpenApp} appType={appType} />;
  const bodyNode = (
    <div className="editor-detail-body" ref={bodyRef}>
      {ordered.map((block, index) => (
        <Block key={`${block.kind}-${index}`} block={block} onInspect={onInspect} onOpenApp={onOpenApp} appType={appType} />
      ))}
    </div>
  );

  /* Phone 与旧 Pad 浮层保持原结构，不参与 Pad 独立页的平铺改造。 */
  if (!splitPage) {
    return (
      <div
        className="editor-detail"
        data-editor-scheme={scheme}
        data-frame-kind={frameKind || "phone"}
        data-presentation={presentation}
        data-layout="stack"
      >
        <div className="editor-detail-card">
          {topActions && String(frameKind || "").startsWith("pad") ? (
            <div className="editor-detail-close-layer">
              <ShellTitleBar variant="topic" kind="pad" onExternal={onExternal} onBack={onClose} />
            </div>
          ) : null}
          <div className="editor-detail-scroll" ref={scrollRef}>
            {heroNode}
            {bodyNode}
          </div>
          {floatingApp ? <FloatingAppOverlay app={floatingApp} cardRef={floatingRef} appType={appType} /> : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className="editor-detail"
      data-editor-scheme={scheme}
      data-frame-kind={frameKind || "phone"}
      data-presentation={presentation}
      data-layout="split"
      style={splitStyle}
    >
      <div className="editor-detail-card">
        {landscapePage ? (
          <>
            <div className={`editor-detail-hero-pane${hero?.cardStyle ? " is-card-preview" : ""}`}>{heroNode}</div>
            <div className="editor-detail-content-pane">
              {topActions ? (
                <div className="editor-detail-titlebar-float">
                  <ShellTitleBar variant="topic" kind="pad" onExternal={onExternal} onBack={onClose} />
                </div>
              ) : null}
              <div
                className="editor-detail-scroll"
                ref={scrollRef}
                onScroll={(event) => {
                  const next = event.currentTarget.scrollTop > 0;
                  setScrolled((current) => (current === next ? current : next));
                }}
              >
                {bodyNode}
              </div>
              <div
                className="editor-detail-scroll-overlay system-demo-overlay-s"
                data-visible={scrolled ? "true" : "false"}
                aria-hidden="true"
              />
              {floatingApp ? <FloatingAppOverlay app={floatingApp} cardRef={floatingRef} appType={appType} /> : null}
            </div>
          </>
        ) : (
          <>
            {topActions ? (
              <div className="editor-detail-close-layer">
                <ShellTitleBar variant="topic" kind="pad" onExternal={onExternal} onBack={onClose} />
              </div>
            ) : null}
            <div
              className="editor-detail-scroll"
              ref={scrollRef}
              onScroll={(event) => {
                const next = event.currentTarget.scrollTop > 0;
                setScrolled((current) => (current === next ? current : next));
              }}
            >
              <div className={`editor-detail-portrait-hero${hero?.cardStyle ? " is-card-preview" : ""}`}>{heroNode}</div>
              <div className="editor-detail-portrait-content">{bodyNode}</div>
            </div>
            <div
              className="editor-detail-scroll-overlay editor-detail-scroll-overlay-portrait system-demo-overlay-s"
              data-visible={scrolled ? "true" : "false"}
              aria-hidden="true"
            />
            {floatingApp ? <FloatingAppOverlay app={floatingApp} cardRef={floatingRef} appType={appType} /> : null}
          </>
        )}
      </div>
    </div>
  );
}
