// List 交互 Demo 入口。
//
// 该入口不重新实现任何视觉，直接挂载内容区 (#list) 使用的同一套组件，
// 因此「预览 Demo」「下载资源包 demo/」与内容区逐字一致：
// 变体、间距、圆角、颜色变量、按压反馈全部复用同一份实现。
//
// 同一文件既用于浏览器挂载，也用于 build-list-demo.mjs 的 SSR 预渲染，
// 因此模块顶层不得直接访问 document / window。
//
// 通过 <body data-list-demo-scope="..."> 选择要展示的范围：
//   all                 → 完整 List 目录（基础元素 / 变体）
//   app-collection      → AppCollection · M / S
//   list-item-app       → ListItemApp · Page / Card（含 5 个 Page 变体）
//   list-ite-text       → ListIteText · M / S（含 7 个变体）
//   section-title-bar   → SectionTitleBar M / S

import React from "react";
import { createRoot } from "react-dom/client";
import {
  ListCatalog,
  ListModuleHeading,
  ListFoundationAppCollectionCard,
  ListFoundationListItemAppCard,
  ListFoundationListIteTextCard,
  ListVariantsListItemAppCard,
  ListVariantsListIteTextCard,
  SectionTitleBarVariants,
} from "./main.jsx";

const LIST_MODULE_COPY = {
  foundation: {
    index: "01",
    kicker: "FOUNDATION · ELEMENTS",
    title: "基础元素",
    description:
      "四类基础元件独立呈现，点击任意元素可在右侧查看尺寸、颜色、变量与 Android 资源。",
  },
  variants: {
    index: "02",
    kicker: "VARIANTS · FLAT",
    title: "变体",
    description:
      "只展示单个元件规格，所有变体平铺，不混入组合和独立状态模块。",
  },
};

function buildScope({ scope, apps, onInspect }) {
  const foundation = {
    "app-collection": (
      <ListFoundationAppCollectionCard key="foundation-app-collection" apps={apps} onInspect={onInspect} />
    ),
    "list-item-app": (
      <ListFoundationListItemAppCard key="foundation-list-item-app" apps={apps} onInspect={onInspect} />
    ),
    "list-ite-text": (
      <ListFoundationListIteTextCard key="foundation-list-ite-text" apps={apps} onInspect={onInspect} />
    ),
    "section-title-bar": (
      <SectionTitleBarVariants key="foundation-section-title-bar" onInspect={onInspect} />
    ),
  };
  const variants = {
    "list-item-app": (
      <ListVariantsListItemAppCard key="variants-list-item-app" apps={apps} onInspect={onInspect} />
    ),
    "list-ite-text": (
      <ListVariantsListIteTextCard key="variants-list-ite-text" apps={apps} onInspect={onInspect} />
    ),
  };
  return {
    foundation: foundation[scope] ? [foundation[scope]] : [],
    variants: variants[scope] ? [variants[scope]] : [],
  };
}

export function ListDemo({ scope: scopeProp, apps: appsProp }) {
  const apps =
    appsProp ||
    (typeof window !== "undefined" && window.__LIST_DEMO_APPS__) ||
    [];
  const scope =
    scopeProp ||
    (typeof document !== "undefined" && document.body.dataset.listDemoScope) ||
    "all";
  // Demo 不承载右侧参数面板，点击只用于查看按压/选中反馈。
  const onInspect = () => {};

  if (scope === "all") {
    // scope=all 直接复用内容区根结构，不再额外包一层 .list-catalog，
    // 保证 Demo 与内容区 #list 的 DOM 层级完全一致。
    return <ListCatalog apps={apps} onInspect={onInspect} />;
  }

  const { foundation, variants } = buildScope({ scope, apps, onInspect });
  return (
    <div className="list-catalog list-demo-scope">
      {foundation.length > 0 && (
        <section className="list-module list-module-foundation">
          <ListModuleHeading {...LIST_MODULE_COPY.foundation} />
          <div className="list-module-card-grid list-foundation-elements-grid">
            {foundation}
          </div>
        </section>
      )}
      {variants.length > 0 && (
        <section className="list-module list-module-variants">
          <ListModuleHeading {...LIST_MODULE_COPY.variants} />
          <div className="list-variants-layout">{variants}</div>
        </section>
      )}
    </div>
  );
}

const rootElement =
  typeof document === "undefined"
    ? null
    : document.getElementById("list-demo-root");
if (rootElement) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <ListDemo />
    </React.StrictMode>,
  );
}
