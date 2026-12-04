/* 精选频道 · 重点内容突出卡 / 常规 · 模块组导出
 *
 * 这里只拼装模块结构：SectionTitleBar（模块标题）+ CardGroupRegular 横滑组。
 * 卡片本体、标题栏、图标行、按钮全部取 main.jsx 的导出组件；列数取
 * layout-rules.js 的 CARD_TILE_COLUMNS；左右内距、模块纵向节奏沿用
 * device-preview.css 的 .dp-band / .dp-cards 规则。
 * 因此这份 Demo 与真机预览同源，不存在第二份卡片实现。
 */
import React from "react";
import { CARD_TILE_COLUMNS } from "./layout-rules.js";
import {
  CardGroupApplicationRow,
  CardGroupRegular,
  SectionTitleBar,
} from "./main.jsx";

export function FeaturedRegularModule({
  apps = [],
  covers = [],
  title = "精选游戏推荐",
  disclosure = "icon-text",
  count = 5,
  appType = "应用",
  frameId = "phone",
}) {
  /* 列数带小数（Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1），整数部分参与宽度折算，
     小数位只负责露出下一张卡的边。规则只在 layout-rules.js 里声明。 */
  const columns = CARD_TILE_COLUMNS[frameId] || 1;
  const total = Math.max(Number(count) || 0, 1);
  const items = Array.from({ length: total }, (_, index) => apps[index] || null);

  return (
    <section
      className="dp-band"
      data-band="featureCard"
      data-tiles={columns}
      data-cards-mode="peek"
      style={{
        "--dp-card-cols": columns,
        "--dp-card-count": Math.max(1, Math.floor(columns)),
      }}
    >
      {title && (
        <SectionTitleBar title={title} size="large" disclosure={disclosure} />
      )}
      <div className="dp-cards">
        {items.map((app, index) => (
          <CardGroupRegular
            key={`${app?.packageName || "app"}-${index}`}
            /* 封面由构建脚本按真机预览同一套 bannerCover 取数后传进来，
               这里只负责把包内相对路径塞给组件。 */
            cover={covers[index] || covers[0] || ""}
            appRow={(
              <CardGroupApplicationRow
                icon={app?.iconUrl || ""}
                appName={app?.appName || "应用名称"}
                description={app?.description || "一句话描述"}
                type={appType}
                interactiveInstall
              />
            )}
          />
        ))}
      </div>
    </section>
  );
}
