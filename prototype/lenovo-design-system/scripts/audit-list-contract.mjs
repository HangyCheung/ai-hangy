import fs from "node:fs";

const root = new URL("..", import.meta.url);
const main = fs.readFileSync(new URL("src/main.jsx", root), "utf8");
const css = fs.readFileSync(new URL("src/styles.css", root), "utf8");
const failures = [];

const requireText = (value, label) => {
  if (!main.includes(value)) failures.push("缺少结构：" + label);
};

requireText('<ListIteTextPreview apps={apps} onInspect={onInspect} onlySize="M" />', "ListIteText M 基础元素");
requireText('<ListIteTextPreview apps={apps} onInspect={onInspect} onlySize="S" />', "ListIteText S 基础元素");
requireText("<SectionTitleBarVariants onInspect={onInspect} />", "SectionTitleBar 变体");
requireText("ListItemApp Page · 5 个变体", "ListItemApp Page 五种变体");
requireText("ListIteText · 7 个变体", "ListIteText 七种变体");
requireText("TrailingElementPreview", "TrailingElement 四种尾缀");
requireText("<ButtonSpecimen", "共享 ButtonSpecimen");
requireText("<AppCollectionCard", "共享 AppCollectionCard");
requireText("<ListItemAppSpecimen", "共享 ListItemAppSpecimen");
requireText("名称→Button 12dp", "AppCollection 文本到按钮间距说明");
requireText('!isCard && !event.target.closest("button")', 'ListItemApp Card 不触发按压态');
requireText("!isCard && pointerPressed", "ListItemApp Card 不渲染按压内容态");
requireText("图层属性 · 间距", "独立图层属性间距面板");
requireText("LIST_SPACING_TOKENS", "间距基础变量白名单");
requireText("disabled={!spacingValid || !spacingDirty}", "非法间距时保存按钮置灰");
requireText("lenovo-list-spacing-overrides", "间距配置持久化键");
requireText("--list-app-collection-text-button-gap", "AppCollection 文本到按钮间距运行时映射");

if (main.includes("function ListPressStatePreview")) failures.push("仍保留独立的按压态静态预览");
const listCss = css.slice(css.lastIndexOf("/* List layout contract"));
if (listCss.includes("gap: 40px") || listCss.includes("background: #202421") || listCss.includes("background: #ffffff")) {
  failures.push("List 最终样式仍包含未经 token 化的关键布局或颜色值");
}
if (!css.includes("--list-layout-group-gap: var(--android-size-24)")) failures.push("统一组间距未绑定基础变量");
if (!css.includes("background: var(--color-ui-basic-fill-element-1) !important")) failures.push("变体辅助信息未绑定 element_1 token");
if (!css.includes("background: transparent !important")) failures.push("Page 变体编号和标签仍有背景色");
if (css.includes("background: #111512 !important")) failures.push("辅助信息带仍使用硬编码深色背景");
if (!css.includes("grid-template-rows: 56px var(--android-g-list-item-3, 8px) 16px var(--android-g-list-item-4, 12px) 32px !important")) failures.push("AppCollection M 文本到按钮间距未使用 12dp 基础变量");
if (!css.includes("grid-template-rows: 50px var(--android-g-list-item-3, 8px) 16px var(--android-g-list-item-4, 12px) 26px !important")) failures.push("AppCollection S 文本到按钮间距未使用 12dp 基础变量");

if (failures.length) {
  console.error(failures.map((item) => "✗ " + item).join("\\n"));
  process.exit(1);
}

console.log("✓ List contract audit passed");
