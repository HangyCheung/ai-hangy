import React from "react";
import { RankingCardGroup, SectionTitleBar } from "./main.jsx";

/* 秒玩频道的 3 行组演示：小游戏语义、圆形图标、蓝色「秒玩」按钮。
   5 组，每组 3 条；卡宽与露边由 md-three-track 的 CSS 控制。 */
export function PlayThreeDemo({ groups }) {
  return (
    <div className="md-demo" data-mode="phone">
      <div className="md-device">
        <section className="md-section">
          <SectionTitleBar title="发现好玩游戏" size="large" disclosure="icon-text" />
          <div className="dp-ranking-track md-three-track" data-kind="three">
            {groups.map((apps, index) => (
              <RankingCardGroup
                key={index}
                apps={apps}
                specimen={false}
                groups={["three"]}
                threeTrack={false}
                type="小游戏"
                onInspect={() => {}}
              />
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
