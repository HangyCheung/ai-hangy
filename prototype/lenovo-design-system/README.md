# Lenovo Android 3.0 Phone / Pad Design System

This is a previewable, token-driven component library foundation for the Lenovo Android 3.0 visual refresh.

The scope is Android Phone and Android Pad only. The HTML page is only a preview and governance surface; engineering delivery should use Android XML resources and XML layout snippets.

## Token Source

All component-facing base variables come from these 10 XML sources in `tokens/variables/latest`:

- `light-colors.xml` / `dark-colors.xml`
- `font.xml`
- `height_radius.xml`
- `responsive_tokens.xml` / `responsive.xml`
- `sizing.xml`
- `spacing.xml`
- `token_primitives.xml`

独立样式资源位于 `tokens/styles/latest`：`color_styles.xml` 保存 Paint Style 渐变，`effect_styles.xml` 保存 Effect Style 阴影。它们作为样式资源单独生成到 `generated/styles`，不并入 `code.xml` 的 10 个基础变量来源。
- `width.xml`

They are merged into `generated/android/code.xml`. Component implementation resources are kept separately in `generated/android/component-resources.xml`.

## Usage

```bash
npm run build:tokens
npm run dev
```

Open `http://localhost:4173`.

Generated Android XML resources:

- `generated/android/code.xml`
- `generated/android/component-resources.xml`
- `generated/android/base-colors/values/colors.xml`
- `generated/android/base-colors/values-night/colors.xml`
- `generated/android/drawable/*.xml`
- `generated/android/components/*.xml`

## 模块、规则与实现定位

先看[统一模块导航](../../05-docs/module-navigation.md)，按名称查找页面、卡片、组件和基础变量的预览、规格、源码与交付入口。

- “我的”、待更新／下载管理、空间管理与清理、小游戏／壁纸：[当前业务 Spec](../../spec/mine-page-spec.md)。
- 系统／推荐应用更新、已忽略更新及安装记录：[业务 Spec §7](../../spec/mine-page-spec.md#7-应用更新列表与批量操作2026-11-03-确认)、[实现说明](../../05-docs/mine-update-history-implementation.md)。
- 应用内弹窗：[当前弹窗 Spec](../../spec/popup-dialog-spec.md)。
- 搜索三态：[现行规则](../../05-docs/search-page-rule.md)。

页面入口与壳层声明在 `src/screens/index.js`，内容编排在 `src/screens/bands.js`，渲染与交互在 `src/device-preview.jsx`，页面样式在 `src/device-preview.css`。组件登记与来源映射在 `src/component-registry.js`，组件本体主要在 `src/main.jsx`。探索内容由 `band-demo/` 嵌入。

本README只维护定位，不重复业务数值。原型数据不等同于真实服务能力；已实现、未决边界及验收范围以各规格自身声明为准。

## Contribution Rule

一级页面顶部、内容区、底部导航的适配约束见 [`docs/page-shell-adaptation.md`](docs/page-shell-adaptation.md)。

New components should consume semantic variables first. If a required design decision is missing, add it to the token source before hard-coding values in components.

Do not add isolated color values in component XML. Add or map a token first, then reference it through `@color/...` or `@dimen/...`.

Theme pairing rule: every Light color must have its matching Dark semantic token at the same path and position. Components must use the paired semantic token, never a Light-only value or a hard-coded color. This applies equally to surfaces, gradients, borders, text, and icons; icon fills and tints must follow the same Light/Dark mapping.

Component output must follow the source usage specs on the desktop:

- `token-usage-guide.md`
- `Lenovo-Color-Token-导入与使用规范.md`
- `字体Token使用说明.md`
- `android-3-spacing-radius-variables-usage.md`

For first-party shared controls:

- Use `u-base/*` for neutral surfaces, text, lines, and element fills.
- Use `u-accent/accent-6-bg` for install, update, continue, complete, and primary actions.
- Use `u-accent/accent-7-fg` for pressed or emphasized foreground states.
- Do not use `styles/gradient/*`, `styles/AI/*`, or Dynamic base colors inside ordinary shared controls. Those are reserved for visual scenes, AI states, operation banners, or status-specific components.
- Use `spacing/padding/*`, `spacing/gap/*`, `radius/component/*`, `radius/rect/*`, and `sizing/height/*` instead of numeric dimensions.
- Use HYQiHei typography token paths. The token source keeps weights as `60S`, `70S`, and `80S`.

Before delivery, run `npm run check`. This rebuilds the ten-source `code.xml` contract and validates Light/Dark parity, responsive references, Android resource references, and component ZIP packages. Record source changes, Figma traceability, generated outputs, and audit results in `internal/history/`.

Every component update must be followed by `npm run save:state`. This regenerates every component ZIP from the current source, refreshes the HTML Demo and Android resources, and records the update. Before any web download, the site must open a confirmation preview: component ZIPs show their packaged HTML Demo, while XML/style/SVG resources show the current resource context. Closing or returning to edit cancels the download. Only after confirmation does the web download action perform its preflight acceptance check: manifest completeness, ten-source base contract, Light/Dark pairing, Phone/Pad resources, spec-to-demo token mapping, and component-specific HTML/XML consistency. A failed check blocks the download.
