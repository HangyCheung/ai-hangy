# BottomNavigationBar 底部间距规则（v1.1 · 2026-11-10）

> **适用范围**：Phone / Pad 的一级页面底部导航（BottomNavigationBar）及其壳层。
> **状态**：2026-11-10 定稿，替代此前「导航条 + 4dp + Home Indicator」的固定 88dp 口径。
> **不在本轮范围**：导航项数量、图标、选中态、徽标、字体；这些仍按组件既有规格。

## 1. 一句话规则

导航条本体固定 **320 × 56dp**，水平居中；导航条**底边到系统底部 insets 顶边固定 14dp**。
间距按 insets 推导，不能写成距屏幕底边的绝对距离。

## 2. 计算公式

```
底部壳层高度 = insets.bottom + 14 + 56
导航条底边距屏幕底边 = insets.bottom + 14
```

| 导航形态 | insets.bottom | 导航条底边距屏幕底边 | 底部壳层高度 |
| --- | --- | --- | --- |
| 手势导航 | 16dp | 30dp | 86dp |
| 三键导航 | 48dp（常见值，以实际机型为准） | 62dp | 118dp |

导航条始终 320 × 56dp，不随屏幕宽度或 insets 改变尺寸；inset 变大时整条导航一起上移。

## 3. Token 对照

| 规则里的称呼 | CSS 变量 | Android 资源 | 值 |
| --- | --- | --- | --- |
| 导航条宽度 | `--android-width-button-progress` | `@dimen/width_button_progress` | 320dp |
| 导航条高度 | `--android-h-l3` | `@dimen/h_l3` | 56dp |
| 导航条到 inset 顶边 | `--android-size-14` | `@dimen/size_14` | 14dp |
| 手势导航 inset（预览） | `--android-h-s1` | `@dimen/h_s1` | 16dp |
| Home Indicator 高度 | `--android-h-s1` | `@dimen/h_s1` | 16dp |

不新增尺寸 token；320 / 56 / 14 / 16 都取既有基础变量。

## 4. 实现位置

- 真机预览：`src/shell-components.css` 的 `.bottom-navigation-demo-device`。
  容器高度写作 `calc(var(--bottom-navigation-inset-height) + var(--android-size-14) + var(--android-h-l3))`，
  `--bottom-navigation-inset-height` 默认取 `--android-h-s1`（手势导航 16dp）。
  宿主需要三键口径时覆写这个变量（例如 48px），导航条与容器高度一起变。
- 组件页 / 交付 Demo：`scripts/build-tokens.mjs` 的 `bottomNavigationDemoCss`，使用同一组变量与公式。
- Android 布局：`writeBottomNavigationResources()` 生成的 `lenovo_bottom_navigation_bar_*.xml`。
  根节点 `wrap_content`，导航条 `h_l3` 高、`marginBottom=size_14`，下面接 inset 占位块；
  接入时由宿主把占位块高度替换为真实 `insets.bottom`（或给根节点加同值底部内距）。

## 5. 验收口径

1. 量导航条本体宽高：320 × 56dp。
2. 量导航条底边到系统底部 insets 顶边：14dp。
3. 切换手势导航 / 三键导航：导航条随 inset 上移，320 × 56dp 不变，间距仍为 14dp。
4. 内容区收尾留白仍按 `05-docs/scroll-tail-clearance-rule.md`：
   `insets.bottom + h_l1`，其中 `insets.bottom` 取导航壳层实际高度。

## 6. 与旧口径的差异

- 旧：容器固定 88dp，导航条与 Home Indicator 之间固定 4dp；三键导航下会压到系统导航区。
- 新：容器 = insets.bottom + 14 + 56；手势导航为 86dp，三键导航随 inset 增大。
- 受影响的实测值：分类页左右栏、探索嵌入页的收尾 `insetBottom` 从 136dp 变为 134dp（手势导航），
  公式 `inset-bottom + h_l1` 不变。

## 7. 禁止项

- 不得把导航条写成 `bottom: X dp` 这类距屏幕底边的绝对值。
- 不得把 14dp 写进导航条内部 padding 或最后一个导航项，它属于导航条与系统 inset 之间的外边距。
- 不得把导航条宽度改成 `100%` / `match_parent`；320dp 固定，外层遮罩才铺满。
- 不得新增组件、变体或第三种导航形态；三键导航只改 inset，不新增变体。
