// 分类页内容区 · 独立交付 Demo。
//
// 只导出分类页的内容区：左侧 Sidebar + 右侧 Chips Tab S Responsive 与
// ListItemAppPage 应用列表。三种画板复用真机预览同一份 CategoryPage
// （src/device-preview.jsx）与同一份屏数据（src/screens/bands.js），
// 这里不另写任何布局或视觉。
//
// 该文件同时用于浏览器挂载与 scripts/build-category-content.mjs 的 SSR，
// 因此模块顶层不得访问 document / window。

import React from "react";
import { createRoot } from "react-dom/client";
import { CategoryPage } from "./device-preview.jsx";

/* 内容区画板：宽度取真机画板，高度取内容区可用的整块高度。
   分栏、列数、行高全部由 CategoryPage 与 device-preview.css 决定。 */
export function CategoryContentBoard({ band, apps, frameId, kind }) {
  return (
    <div
      className={"dp-frame dp-frame-" + kind + (frameId !== kind ? " dp-frame-" + frameId : "")}
      data-screen="category"
      data-layout="category"
      data-scroll-under-chrome="true"
      data-embed="false"
      data-frame={frameId}
    >
      <div className="dp-content" data-embed="false">
        <div className="dp-scroll" data-frame={frameId}>
          <CategoryPage
            band={band}
            apps={apps}
            kind={kind}
            frameId={frameId}
          />
        </div>
      </div>
    </div>
  );
}

/* 浏览器侧：按服务端写好的 data 启动，逐个画板挂载。
   Chips 是否溢出、要不要出现展开按钮只能在浏览器里量出来，服务端首帧先按不溢出的静态稿输出；
   这里用 createRoot 直接接管，避免拿「量完之后的 DOM」去 hydrate 造成必然的不一致。
   应用池与内容带由构建脚本注入 window.__CATEGORY_DEMO__。 */
if (typeof document !== "undefined") {
  const demo = window.__CATEGORY_DEMO__;
  if (demo) {
    document.querySelectorAll("[data-category-board]").forEach((node) => {
      const frame = demo.frames.find((item) => item.id === node.dataset.categoryBoard);
      if (!frame) return;
      /* React 19 不允许在已有 DOM 的容器上直接 createRoot；
         预渲染内容只作首帧占位，接管前清空。 */
      node.replaceChildren();
      createRoot(node).render(
        <CategoryContentBoard
          band={demo.band}
          apps={demo.apps}
          frameId={frame.id}
          kind={frame.kind}
        />,
      );
    });
  }
}
