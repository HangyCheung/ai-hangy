/* 深浅模式切换的渐显实现（样式见 src/theme-fade.css）。
 *
 * 主题是挂在某一层节点上的 data-theme，换主题等于这一层及子级的 token 值一起变。
 * 直接改 data-theme 会让所有颜色在同一帧硬切；这里在切换前给该节点挂 .theme-fade，
 * 让颜色类属性按 MOTION.base 插值，250ms 后摘掉，不影响平时的 hover / 按压过渡。
 *
 * 组件卡的 Demo 在独立 iframe 文档里，跨文档的样式不继承，所以把同一份 CSS 注入进去。
 */
import THEME_FADE_CSS from "./theme-fade.css?inline";

const THEME_FADE_CLASS = "theme-fade";
const THEME_FADE_MS = 250;
const IFrame_STYLE_ID = "codex-theme-fade-style";
const pending = new WeakMap();
/* iframe 首次同步主题时直接落值：组件 Demo 默认是浅色，若主站是深色，
   首帧再渐显会看成一次「加载闪白」，所以只对之后的真实切换做过渡。 */
const syncedDocs = new WeakSet();

function reduceMotion() {
  return (
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/* 给 root 挂上渐显类，在类生效之后再执行主题变更。
   root 可以是主站的 documentElement、真机预览的 .dpv-device，或 iframe 的 documentElement。 */
export function applyThemeWithFade(root, apply) {
  if (!root || typeof apply !== "function" || reduceMotion()) {
    apply?.();
    return;
  }
  root.classList.add(THEME_FADE_CLASS);
  /* 先强制一次样式计算：transition 规则要在换色之前落到元素上，首帧才会插值。 */
  void root.offsetWidth;
  apply();
  const previous = pending.get(root);
  if (previous) clearTimeout(previous);
  pending.set(
    root,
    setTimeout(() => {
      root.classList.remove(THEME_FADE_CLASS);
      pending.delete(root);
    }, THEME_FADE_MS + 60),
  );
}

function ensureFadeStyle(doc) {
  if (!doc || doc.getElementById(IFrame_STYLE_ID)) return;
  const style = doc.createElement("style");
  style.id = IFrame_STYLE_ID;
  style.textContent = THEME_FADE_CSS;
  (doc.head || doc.documentElement).append(style);
}

/* iframe 文档换主题：样式只注入一次，颜色没变化时不做任何事。 */
export function applyDocumentTheme(doc, theme) {
  const root = doc?.documentElement;
  if (!root || !theme) return;
  if (root.dataset.theme === theme) {
    syncedDocs.add(doc);
    return;
  }
  ensureFadeStyle(doc);
  if (!syncedDocs.has(doc)) {
    syncedDocs.add(doc);
    root.dataset.theme = theme;
    return;
  }
  applyThemeWithFade(root, () => {
    root.dataset.theme = theme;
  });
}
