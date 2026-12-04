import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AppCollectionCard,
  CardGroupApplicationRow,
  CardGroupGridBanner,
  CardGroupRegular,
  RankingCardGroup,
} from "./main.jsx";
import "./shortage-matrix.css";
import "./device-preview.css";

const COVERS = Array.from({ length: 6 }, (_, index) => `/banner/regular-0${index + 1}.jpg`);
const MATERIALS = Array.from({ length: 7 }, (_, index) => `/grid-banner/material-0${index + 1}.png`);
const MATERIAL_TITLES = ["游戏专区", "新游首发", "应用专区", "会员福利", "安全专区", "爱心公益", "AI 专区"];
const TONES = [
  ["--color-functional-red-2", "--color-functional-blue-2"],
  ["--color-functional-purple-2", "--color-functional-blue-2"],
  ["--color-functional-orange-2", "--color-functional-red-2"],
  ["--color-functional-vividred-2", "--color-functional-yellow-2"],
  ["--color-functional-green-2", "--color-functional-teal-2"],
  ["--color-functional-teal-2", "--color-functional-blue-2"],
  ["--color-functional-blue-2", "--color-functional-purple-2"],
];

const short = (text) => {
  const first = String(text || "").split("\n").map((line) => line.trim()).find(Boolean) || "";
  return first.length > 26 ? `${first.slice(0, 26)}…` : first;
};
const iconOf = (app) => app?.iconLocal || app?.iconUrl || "";
const recordOf = (app) => ({
  packageName: app?.appId || app?.name || "",
  appName: app?.name || "",
  description: short(app?.description),
  iconUrl: iconOf(app),
});

function ContentTrack({ apps, design, count }) {
  return (
    <div className="dp-cards" style={{ "--dp-card-count": design }}>
      {Array.from({ length: count }, (_, index) => {
        const app = apps[(index * 2) % apps.length];
        return (
          <CardGroupRegular
            key={index}
            cover={COVERS[index % COVERS.length]}
            appRow={(
              <CardGroupApplicationRow
                icon={iconOf(app)}
                appName={app.name}
                description={short(app.description)}
              />
            )}
          />
        );
      })}
    </div>
  );
}

function GridTrack({ design, count }) {
  return (
    <div className="dp-grid-banner-track" style={{ "--dp-card-count": design }}>
      {Array.from({ length: count }, (_, index) => {
        const pair = TONES[index % TONES.length];
        return (
          <CardGroupGridBanner
            key={index}
            title={MATERIAL_TITLES[index % MATERIAL_TITLES.length]}
            art={MATERIALS[index % MATERIALS.length]}
            from={`var(${pair[0]})`}
            to={`var(${pair[1]})`}
          />
        );
      })}
    </div>
  );
}

function ShelfTrack({ apps, design, count }) {
  return (
    <div className="dp-app-shelf" style={{ "--dp-app-collection-count": design }}>
      {Array.from({ length: count }, (_, index) => {
        const app = apps[index % apps.length];
        return (
          <AppCollectionCard
            key={index}
            app={{ appName: app.name, description: short(app.description), iconUrl: iconOf(app) }}
            size="M"
            type="应用"
          />
        );
      })}
    </div>
  );
}

function ThreeTrack({ apps, design, count }) {
  return (
    <div className="dp-ranking-track" data-kind="three" style={{ "--dp-ranking-count": design }}>
      {Array.from({ length: count }, (_, groupIndex) => (
        <RankingCardGroup
          key={groupIndex}
          apps={[0, 1, 2].map((offset) => recordOf(apps[(groupIndex * 3 + offset) % apps.length]))}
          specimen={false}
          groups={["three"]}
          threeTrack={false}
          type="应用"
          onInspect={() => {}}
        />
      ))}
    </div>
  );
}

function RankTrack({ apps, design, count, cardWidth }) {
  return (
    <div
      className="dp-ranking-track"
      data-kind="card"
      style={{ "--dp-ranking-count": design, "--dp-ranking-card-width": `${cardWidth}px` }}
    >
      {Array.from({ length: count }, (_, cardIndex) => (
        <RankingCardGroup
          key={cardIndex}
          apps={[0, 1, 2].map((offset) => recordOf(apps[(cardIndex * 3 + offset) % apps.length]))}
          specimen={false}
          groups={["card"]}
          cardTitle="热门应用"
          type="应用"
          onInspect={() => {}}
        />
      ))}
    </div>
  );
}

const WIDTHS = [
  {
    key: "pad800",
    label: "Pad 竖屏 800dp",
    width: 800,
    scale: 0.52,
    rankWidth: 315,
    design: { content: 2, grid: 4, shelf: 8, three: 2, rank: 2 },
    metrics: { content: "卡宽 362 · 间距 16 · 露边 14", grid: "卡宽 173 · 间距 16 · 露边 14", shelf: "卡宽 94 · 间距 0 · 图标露边 13", three: "组宽 378 · 间距 0 · 组边缘露 26", rank: "卡宽 315 · 间距 16 · 露边 108" },
    heights: { content: 260, grid: 196, shelf: 176, three: 268, rank: 268 },
  },
  {
    key: "pad1280",
    label: "Pad 横屏 1280dp",
    width: 1280,
    scale: 0.4,
    rankWidth: 365,
    design: { content: 3, grid: 6, shelf: 12, three: 3, rank: 3 },
    metrics: { content: "卡宽 396 · 间距 16 · 露边 14", grid: "卡宽 190 · 间距 16 · 露边 14", shelf: "卡宽 102 · 间距 0 · 图标露边 17", three: "组宽 412 · 间距 0 · 组边缘露 26", rank: "卡宽 365 · 间距 16 · 露边 107" },
    heights: { content: 260, grid: 196, shelf: 176, three: 268, rank: 268 },
  },
];

const ROWS = [
  {
    key: "content",
    label: "内容卡片（沉浸 / 常规 / 小编推荐 / 游戏预约）",
    render: (apps, width, count) => (
      <ContentTrack apps={apps} design={width.design.content} count={count} />
    ),
  },
  {
    key: "grid",
    label: "田字格卡组（v2_grid_banner）",
    render: (apps, width, count) => <GridTrack design={width.design.grid} count={count} />,
  },
  {
    key: "shelf",
    label: "横向应用架（v2_app_one）",
    render: (apps, width, count) => (
      <ShelfTrack apps={apps} design={width.design.shelf} count={count} />
    ),
  },
  {
    key: "three",
    label: "榜单卡组 · 3 行组（v2_app_three）",
    render: (apps, width, count) => (
      <ThreeTrack apps={apps} design={width.design.three} count={count} />
    ),
  },
  {
    key: "rank",
    label: "排行卡（v2_app_rank）",
    render: (apps, width, count) => (
      <RankTrack apps={apps} design={width.design.rank} count={count} cardWidth={width.rankWidth} />
    ),
  },
];

function Cell({ label, width, scale, height, children }) {
  return (
    <div className="mx-cell">
      <div className="mx-label">{label}</div>
      <div className="mx-viewport" style={{ width: width * scale, height: height * scale }}>
        <div className="dp-frame-pad mx-canvas" style={{ width, transform: `scale(${scale})` }}>
          {children}
        </div>
      </div>
    </div>
  );
}

function Matrix() {
  const [apps, setApps] = useState([]);
  useEffect(() => {
    fetch("/generated/device-preview/data/apps.json", { cache: "no-cache" })
      .then((response) => response.json())
      .then((data) => setApps((data.apps || data || []).slice(0, 20)))
      .catch(() => setApps([]));
  }, []);
  if (apps.length === 0) return <div className="mx-loading">加载应用数据…</div>;
  return (
    <main className="mx-page">
      <h1>所有卡片 · 800 / 1280 状态矩阵</h1>
      <p>
        两档分别展示 1 张、2 张、3 张和正常状态（完整展示数 N + 1 张，带露边）。
        卡片都保持设计卡宽并左对齐，不使用等分拉伸；卡宽由容器宽度和当前档位公式实时计算。
        内容卡片一行代表 v2_highlight_immersive / v2_highlight_normal / v2_editor_app / v2_editor_text / v2_editor_one_app / v2_highlight_game_booking，它们共用同一套内容卡片列宽规则。
      </p>
      <div className="mx-rule">
        <b>取整规则：</b>卡宽先按公式算出，再四舍五入到 1dp；露边取取整后的实际整数余量。
        公式：卡宽 = round((容器宽 − screen_margin − N × 间距 − 目标露边) ÷ N)。
        <table>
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
      <div className="mx-rule">
        <b>秒玩频道（固定 8 段）</b>
        <p style={{ margin: "8px 0 0" }}>秒玩只使用内容卡片、3 行组、小编推荐多应用和排行卡四种模块，全部套用上面的取整后宽度。</p>
        <table>
          <thead><tr><th>#</th><th>模块</th><th>段落标题</th><th>套用规则</th></tr></thead>
          <tbody>
            <tr><td>1</td><td>v2_highlight_immersive</td><td>无标题</td><td>内容卡片 328 / 362 / 396</td></tr>
            <tr><td>2</td><td>v2_app_three</td><td>发现好玩游戏</td><td>3 行组 336 / 378 / 412</td></tr>
            <tr><td>3</td><td>v2_editor_app</td><td>精选小游戏</td><td>内容卡片 328 / 362 / 396</td></tr>
            <tr><td>4</td><td>v2_app_three</td><td>发现好玩游戏</td><td>3 行组 336 / 378 / 412</td></tr>
            <tr><td>5</td><td>v2_app_rank</td><td>秒玩热榜（热门小游戏）</td><td>排行卡 261 / 315 / 365</td></tr>
            <tr><td>6</td><td>v2_app_three</td><td>本周热门</td><td>3 行组 336 / 378 / 412</td></tr>
            <tr><td>7</td><td>v2_editor_app</td><td>轻松一下</td><td>内容卡片 328 / 362 / 396</td></tr>
            <tr><td>8</td><td>v2_app_three</td><td>大家都在玩</td><td>3 行组 336 / 378 / 412</td></tr>
          </tbody>
        </table>
        <p style={{ margin: "8px 0 0" }}>不出现：Grid Tab、横向应用架、小编推荐 · 文本 / 单应用、常规卡、田字格、游戏预约。</p>
      </div>
      {WIDTHS.map((width) => (
        <section className="mx-section" key={width.key}>
          <h2>{width.label}</h2>
          {ROWS.map((row) => (
            <div className="mx-row" key={row.key}>
              <div className="mx-row-head">
                <strong>{row.label}</strong>
                <span>
                  N={width.design[row.key]} · {width.metrics[row.key]}
                </span>
              </div>
              <div className="mx-cells">
                {[1, 2, 3, width.design[row.key] + 1].map((count, index) => (
                  <Cell
                    key={count}
                    label={index === 3 ? `正常（N+1=${count}）` : `${count} 张`}
                    width={width.width}
                    scale={width.scale}
                    height={width.heights[row.key]}
                  >
                    {row.render(apps, width, count)}
                  </Cell>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}
    </main>
  );
}

createRoot(document.getElementById("matrix-root")).render(<Matrix />);
