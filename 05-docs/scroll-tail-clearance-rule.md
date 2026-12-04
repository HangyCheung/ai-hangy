# 真机预览 · 滚动页收尾留白规则（v1.0 · 2026-10-23）

> **适用范围**：真机预览里所有可纵向滚动的页面 —— 普通内容区、分类页左右两栏、
> 搜索浮窗、探索嵌入页、小编推荐详情。
> **状态**：2026-10-23 定稿。
> **不在本轮范围**：卡片高度、卡内内距、颜色、圆角、字号；这些仍按各组件既有规格。

## 1. 一句话规则

滚动容器底部必须留出「底部固定壳层高度 + `h_l1`（48dp）」的收尾空间；
如果内容本身不穿到底部壳层下面，就只补 48dp。滚到底时，末条内容不能贴着
底部导航、底部操作条或屏幕底边。

留白挂在**滚动容器**上，不挂在最后一条内容或卡片组上。任何页面不得清零，
也不得只保留底部壳层高度。

## 2. Token 对照

| 规则里的称呼 | CSS 变量 | Phone | Pad |
| --- | --- | --- | --- |
| 收尾距离 `tail_gap` | `--android-h-l1` | 48dp | 48dp |
| 底部固定壳层高度 | `--dp-inset-bottom`（运行时实测） | 导航 / 操作条 / Home Indicator 高度 | 同左 |

不新增尺寸 token。Phone 与 Pad 使用同一个 48dp 收尾距离。

## 3. 分页面公式

| 页面类型 | 滚动容器底部内距 |
| --- | --- |
| 普通滚动页，内容不穿壳层 | `h_l1` |
| 内容穿到壳层底下（`scroll-under-chrome`） | `inset-bottom + h_l1` |
| 分类页左栏、右栏 | 两栏各自 `inset-bottom + h_l1` |
| 探索嵌入页 | 宿主传 `insetBottom + h_l1`，嵌入页补在自己的滚动末尾 |
| 小编推荐详情 | `.editor-detail-scroll` 末尾补 `h_l1` |
| 搜索浮窗 | 按普通滚动页处理，补 `h_l1` |

## 4. 实现位置

- `device-preview.css` 的 `.dp-scroll`：基础收尾内距 `h_l1`。
- `device-preview.css` 的 `scroll-under-chrome` 规则：`inset-bottom + h_l1`。
- `.dp-frame-pad .dp-scroll` 不得再把 `padding-block` 清零。
- 分类页 `.sidebar-demo-list` 与 `.dp-category-apps`：各自补 `inset-bottom + h_l1`。
- 详情页 `.dp-scroll` 使用 `grid-auto-rows: max-content`，避免
  `.dp-detail-tab-viewport` 溢出后把底部收尾内距盖掉。
- `device-preview.jsx` 的 `contentTailGapPx()`：读取 `CONTENT_TAIL_GAP`，
  把 `insetBottom + h_l1` 同时用于 iframe 初始地址和运行时 `agui: insets` 消息。
- `editor-detail.css` 的 `.editor-detail-scroll`：补 `h_l1`。

## 5. 验收口径

把页面滚到最大滚动位置，量「最后一条内容的底边」到「底部壳层顶边」的距离；
没有底部壳层时，量到最后一条内容到屏幕底边的距离。设计值必须不小于 48dp。

2026-10-23 实测：

| 场景 | 实测结果 |
| --- | --- |
| Phone 排行 / 我的 / 详情 | 48dp |
| Phone 装机必备 / 应用更新 | 48dp（操作条上方） |
| Phone 设置 / 下载管理 / 搜索结果 | 48dp（Home Indicator 上方） |
| Pad 竖屏排行 / 详情 | 48dp（按画板缩放换算） |
| 分类页左栏 / 右栏 | 134dp = 86 + 48（2026-11-10 起） |
| 探索嵌入页 `insetBottom` | 134dp（2026-11-10 起） |
| 小编推荐详情 | 48dp |

2026-11-10 起 BottomNavigationBar 壳层改为 `insets.bottom + 14 + 56`，手势导航为 86dp；
上表原 136dp（88 + 48）随之变为 134dp（86 + 48），公式不变。

## 6. 禁止项

- 不得把收尾内距写成 0，或只写底部壳层高度。
- 不得把留白加到最后一卡的 `margin-bottom` 上。
- 不得为了补留白新增卡片、变体、内容或第三层背景。
- 不得新增颜色、间距、圆角、字号字面值；48dp 只取 `--android-h-l1`。
- 底部渐隐遮罩仍按「滚到底收起」处理，不得用假渐隐代替真实留白。

## 7. 已知差异

探索嵌入页自身底部还有约 12dp 内距，所以宿主传 134dp 时，最后一张卡片到
底部导航的实际视觉距离约为 60dp，略大于规则下限 48dp。规则按「不低于 48dp」
验收；如果要求精确 48dp，需要调整 band-demo 嵌入页的内部底部内距。
