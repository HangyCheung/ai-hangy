/* 卡片组下载包 Demo · 与内容区母版同源
 *
 * 这里不重新实现任何卡片：结构直接取 main.jsx 导出的 CardGroup* / RankingCardGroup /
 * HotSearchCard，间距、圆角、颜色、字体全部来自 styles.css 的 .card-group-* / .ranking-* /
 * .hot-search-* 规则。改母版即改 Demo，不存在第二份实现。
 *
 * 素材走 demo/assets/ 的相对路径，解压后可直接离线打开；封面沿用资源包内已有的
 * card-groups 素材，应用图标 / 名称 / 描述取同一条应用数据源。
 */
import React from "react";
import {
  AccessoryImage,
  CardGroupApplicationRow,
  CardGroupEditorMulti,
  CardGroupEditorSingle,
  CardGroupImmersive,
  CardGroupRegular,
  CardGroupSupportiveCopy,
  HotSearchCard,
  RankingCardGroup,
} from "./main.jsx";
import { BANNER_COVERS } from "./banner-covers.js";

const asset = (name) => `./assets/${name}`;
/* 封面与组件页完全同源：都取 banner 素材库的常规池前四张，
   不在这里另存一份旧封面。 */
const cover = (index) =>
  asset(String(BANNER_COVERS.regular[index] || "").split("/").pop());
const noop = () => {};

export function CardGroupsDemo({ apps = [], coverTones = [], only = null }) {
  const appAt = (index) => apps[index] || null;
  const appIcon = (index) => appAt(index)?.iconUrl;
  const appName = (index) => appAt(index)?.appName || "应用名称";
  const appCopy = (index) => appAt(index)?.description || "一句话描述一句话描述";
  const applicationRow = (icon, extra = {}) => (
    <CardGroupApplicationRow icon={icon} {...extra} />
  );
  const supportiveCopy = (extra = {}) => <CardGroupSupportiveCopy {...extra} />;
  const multiIcons = Array.from({ length: 4 }, (_, offset) => appAt(4 + offset));
  /* 构建期取色结果覆盖三张带渐变遮罩的卡：沉浸式（封面 0）、
     小编推荐单个（封面 2）与小编推荐多应用（封面 3）。
     单个与多应用同一套取色，只差卡片几何。 */
  const coverTone = (index) => coverTones[index] || null;
  const toneStyle = {};
  if (coverTone(0)) toneStyle["--cg-cover-0"] = coverTone(0);
  if (coverTone(2)) toneStyle["--cg-cover-2"] = coverTone(2);
  if (coverTone(3)) toneStyle["--cg-cover-3"] = coverTone(3);

  const immersiveCard = (game = false) => (
    <CardGroupImmersive
      cover={cover(0)}
      play
      appRow={applicationRow(appIcon(0), {
        appName: appName(0),
        description: appCopy(0),
        dark: true,
        button: "安装",
        ...(game ? { type: "小游戏", buttonAppearance: "white" } : {}),
      })}
    />
  );
  const editorMultiCard = (game = false) => (
    <CardGroupEditorMulti
      cover={cover(3)}
      type={game ? "小游戏" : "应用"}
      copy={supportiveCopy({
        title: "小编推荐",
        description: appCopy(3),
        dark: true,
      })}
      icons={multiIcons.map((item, offset) => (
        <AccessoryImage
          key={offset}
          src={item?.iconUrl || asset(`editor-app-${offset + 1}.png`)}
          alt={item?.appName || "应用名称"}
          size={50}
          game={game}
          className="is-app-ring"
        />
      ))}
    />
  );
  const demoRoot = (content) => (
    <div className="cg-demo" style={Object.keys(toneStyle).length > 0 ? toneStyle : undefined}>
      {content}
    </div>
  );

  /* 下载包按模块拆分：只渲染该模块本体，结构与母版同源。
     秒玩 · 小游戏使用小游戏语义：蓝色「秒玩」/ 白色按钮与圆形图标。 */
  if (only === "immersive") {
    return demoRoot(
      <section className="cg-demo-section">
        <h2>重点内容突出卡 · 沉浸式</h2>
        <p>Figma 227:27141 · 328 × 246dp · 秒玩 · 小游戏</p>
        <div className="card-group-canvas is-featured">{immersiveCard(true)}</div>
      </section>,
    );
  }
  if (only === "editorMulti") {
    return demoRoot(
      <section className="cg-demo-section">
        <h2>小编推荐 · 多应用</h2>
        <p>Figma 227:27764 · 328 × 246dp · 秒玩 · 小游戏</p>
        <div className="card-group-canvas is-editor">{editorMultiCard(true)}</div>
      </section>,
    );
  }
  if (only === "rankingThree") {
    return demoRoot(
      <section className="cg-demo-section">
        <h2>榜单卡组 · 3行组</h2>
        <p>Figma 2290:83511 · 5 组 · 每组 ListItemApp Page ×3 · 秒玩 · 小游戏</p>
        <RankingCardGroup apps={apps} onInspect={noop} specimen={false} threeTrack groups={["three"]} type="小游戏" />
      </section>,
    );
  }
  if (only === "rankingCard") {
    return demoRoot(
      <section className="cg-demo-section">
        <h2>榜单卡组 · 排行卡</h2>
        <p>Figma 2290:83511 · 328 × 246dp · 最多 3 个 ListItemApp Card · 秒玩 · 小游戏</p>
        <RankingCardGroup apps={apps} onInspect={noop} specimen={false} groups={["card"]} type="小游戏" />
      </section>,
    );
  }

  return (
    <div className="cg-demo" style={Object.keys(toneStyle).length > 0 ? toneStyle : undefined}>
      <section className="cg-demo-section">
        <h2>重点内容突出卡</h2>
        <p>Figma 227:27232 · 沉浸式 / 常规</p>
        <div className="card-group-canvas is-featured">
          {immersiveCard()}
          <CardGroupRegular
            cover={cover(1)}
            appRow={applicationRow(appIcon(1), {
              appName: appName(1),
              description: appCopy(1),
              button: "安装",
            })}
          />
        </div>
      </section>

      <section className="cg-demo-section">
        <h2>小编推荐</h2>
        <p>Figma 230:27814 · 单个 / 多应用</p>
        <div className="card-group-canvas is-editor">
          <CardGroupEditorSingle
            cover={cover(2)}
            copy={supportiveCopy({
              title: "小编推荐",
              description: appCopy(2),
              dark: true,
              button: "查看",
            })}
          />
          {editorMultiCard()}
        </div>
      </section>

      <section className="cg-demo-section">
        <h2>榜单卡组</h2>
        <p>Figma 2290:83511 · 单行组 / 3行组 / 排行卡</p>
        <RankingCardGroup apps={apps} onInspect={noop} />
      </section>

      <section className="cg-demo-section">
        <h2>热搜榜单卡</h2>
        <p>Figma 345:129899 · 小标题 + 内容区</p>
        <HotSearchCard apps={apps} onInspect={noop} />
      </section>
    </div>
  );
}
