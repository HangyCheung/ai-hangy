# 全局动效与刷新规范（v1.0 · 2026-11-25）

> **适用范围**：真机预览三画板（Phone 360×800 / Pad 竖屏 800×1280 / Pad 横屏 1280×800）的全部页面、弹层与列表。
> **状态**：v1.0 统一口径，收敛现有实现里的三套时长与两套遮罩写法。
> **不在本轮范围**：组件自身的按压态（≤8dp 撤销阈值、96% 缩放）、主题切换插值、卡片 hover；这些按各组件规格。

## 0. 单一来源

| 层 | 唯一来源 | 说明 |
| --- | --- | --- |
| 时长 / 缓动 | `src/layout-rules.js:383` 的 `MOTION` | 真机预览经 `src/device-preview.jsx:5707-5715` 注入 `--dp-motion-*` / `--dp-ease-*` |
| 遮罩颜色 | `ui_advanced/scrim_sheet`、`ui_advanced/scrim_dialog_alert` | 浅 `#00000029` / `#00000052`，深 `#00000052` / `#00000099` |
| 位移量 | `g_list_item_3`（8dp）、`size_40`（40dp）、`h_l1`（48dp）、`h_l3`（56dp）、`h_xl`（80dp） | 动效只引用既有尺寸档，不新造像素 |

### 0.1 动效档位

| 档位 | 时长 | 缓动 | 用途 |
| --- | --- | --- | --- |
| `fast` | 150ms | `cubic-bezier(0.2, 0, 0, 1)` | 遮罩显隐、状态文字切换、按压底色 |
| `overlay` | 80ms | `linear` | ScrollOverlay 跟手渐显 |
| `base` | 250ms | `cubic-bezier(0.2, 0, 0, 1)` | **弹层入场 / 退场**、页面内 Tab 切换、回退底层恢复 |
| `enter` | 400ms | `cubic-bezier(0.33, 0, 0.67, 1)` | 整屏页面进入、频道切换、详情 Tab 进入 |
| `slow` | 400ms | `cubic-bezier(0.2, 0, 0, 1)` | 搜索浮窗 / 投影渐显 |
| `exit` | 250ms | `cubic-bezier(0.4, 0, 1, 1)` | 页面 / 浮层退出、搜索浮窗渐隐 |

**统一原则**：动画只改 `transform` 与 `opacity`，不改 `width/height/margin`。搜索框 344 / 288 是两套顶栏的静态宽度，切换瞬间换值、不做补间；系统开启「减少动态效果」时全部跳过，直接到终态。

---

## 1. 下拉刷新与上滑加载

### 1.1 适用范围（按屏判定，不按组件判定）

| 能力 | 启用的页面 | 不启用 |
| --- | --- | --- |
| 下拉刷新 | 一级频道根页（探索 / 精选 / 排行 / 分类 / 游戏 / 秒玩 / 学习）、二级列表页、搜索结果页、下载管理、更新管理、已忽略列表、安装历史 | 搜索输入态、全部详情页（标准 / 沉浸式 / 未上架）、小编推荐详情、设置类静态页（设置 / 隐私与模式 / 关于 / 联系信息 / 桌面组件）、写评论 |
| 上滑加载 | 搜索结果、二级页面应用列表、排行应用列表、分类页右栏、下载管理、更新管理、安装历史 | 一级频道根页（模块化内容一次给全）、详情页、设置类静态页 |

一级频道根页没有「加载更多」，因为内容由固定模块带组成；二级列表与结果类页面才有分页。

### 1.2 下拉刷新

组件直接复用 `PullToRefresh`（`generated/packages/pull-to-refresh`，Figma 1293:144954），**不新增组件、不新增变体**。本体 360×72dp、图标 20dp、图文间距 `g_list_item_1`（4dp）、文字 `size_subtitle_14` / `regular`、色 `text_1`。

> 本节的组件尺寸、旋转 900ms 来自既有包与 demo；**阻尼系数 0.5、600ms 最短停留、1000ms 成功停留、失败走 Toast 是本次新定的交互参数**（代码里目前没有任何下拉刷新逻辑，无从实测），落地前需产品确认。

| 阶段 | 规则 | 时长 · 缓动 |
| --- | --- | --- |
| 跟手 | 指示器位移 = 手指位移 × 0.5（阻尼），上限 = 组件本体高度 72dp；只改 `translateY` | 无动画，逐帧跟手 |
| 阈值判定 | 位移 ≥ `h_l1`（48dp）→ 切 `release`（「释放即可刷新」）；未达 → 停在 `pull down` | 文案与图标交叉淡入淡出 `fast` |
| 释放触发 | 达阈值 → 进入 `loading`（「正在刷新…」），指示器停在 72dp | 回弹 `base` |
| 刷新中 | 旋转 900ms `linear` `infinite`（与 PullToRefresh demo、EmptyState Loading 同值）；**最短停留 600ms**，请求更慢则等请求返回 | — |
| 成功 | 切 `success`（「刷新成功」）保持 **1000ms** | 切换 `fast` |
| 收起 | 高度与透明度归零，内容回到 `scrollTop = 0` | `base` 250ms |
| 失败 | 直接收起，不显示「刷新失败」；错误提示走 Toast | `base` 250ms |

触发前置条件（缺一不触发）：纵向滚动容器 `scrollTop === 0`；向下拖拽；不在侧滑卡片轨道内（轨道 `touch-action` 已吃掉纵向手势）；弹层未打开。

### 1.3 上滑加载

footer 复用 `EmptyState / Loading Horizontal`（300×24dp：24dp 图标 + `g_list_item_2` 6dp 间距 + `size_16`）与 `ListIteText` 文字样式，**不新增组件**。

| 项 | 规则 |
| --- | --- |
| 预加载阈值 | 距内容底部 ≤ `h_xl`（80dp，整宽应用行列表）；文本行 / 小列表用 `h_l3`（56dp） |
| footer 容器 | 高 `h_l3`（56dp），内容水平垂直居中；上下内距由容器自身承担，不再叠加卡片组间距 |
| 加载中 | `Loading Horizontal`；**不显示「加载中」文字**（复用组件自带的 Loading 文案位） |
| 加载失败 | 「加载失败，点击重试」，`size_subtitle_14` / `text_2`，整行可点重试；不做自动重试 |
| 到底 | 「没有更多了」，`size_subtitle_12` / `text_3`，出现后常驻不淡出 |
| 防重 | `loading` 期间忽略一切重复触发；切换页面 / 换关键词重置为未加载 |
| 出现 / 切换 | `opacity` 0→1 | `fast` 150ms |
| 与收尾留白 | footer 位于滚动容器内，其后仍按 `05-docs/scroll-tail-clearance-rule.md` 补 `insets + h_l1`；footer 不再另加底部内距 |

---

## 2. 弹窗遮罩与出入场

### 2.1 颜色统一，模糊按场景分档

**颜色**：所有弹层遮罩一律取 `--color-ui-advanced-scrim-dialog-alert`
（浅色 `#00000052` / 深色 `#00000099`），覆盖整个设备画板，无渐变。
不再有「深色压 70%」「更新详情 25% 黑」等颜色特例。

**模糊**：不是所有遮罩都模糊，按场景分三档。

| 场景 | 模糊 |
| --- | --- |
| 标准确认 / 提示、删除下载、卸载确认、隐私确认、礼包领取、搜索反馈（Phone + Pad） | 无 |
| 查看评论（Pad） | 12dp（`--dp-scrim-blur-12`） |
| 写评论 · Phone | 无模糊 |
| 写评论 · Pad | 无 |
| 更新详情（Pad） | 12dp（`--dp-scrim-blur-12`） |
| 小编推荐详情浮层 | 12dp（`--dp-scrim-blur-12`） |
| 详情页「更多」菜单 | 无（透明遮罩） |

深色只换 token 取值，模糊分档、层级与动画不变。

`popup-preview.css`（弹窗预览页）与 `device-preview.css`（真机预览）各存一份实现，
因为弹窗预览页不加载 `device-preview.css`；两边取值必须一致。

### 2.2 Phone 弹窗（Sheet）

| 阶段 | 参数 |
| --- | --- |
| 遮罩入场 | `opacity` 0→1 · **250ms** · `cubic-bezier(0.2, 0, 0, 1)` |
| 卡片入场 | `translateY(100%) → 0`，**不加透明度** · **250ms** · 同上 |
| 遮罩退场 | `opacity` 1→0 · **250ms** · `cubic-bezier(0.4, 0, 1, 1)` |
| 卡片退场 | `translateY(0) → 100%` · **250ms** · 同上 |
| 卸载后 | 动画结束才卸载节点 |

带键盘的写评论：卡片与键盘是一整列，退场必须整列一起下滑；只滑卡片会让键盘留在原地错位。

### 2.3 Pad 弹窗（Dialog）

| 阶段 | 参数 |
| --- | --- |
| 遮罩入场 | `opacity` 0→1 · **250ms** · `cubic-bezier(0.2, 0, 0, 1)` |
| 卡片入场 | `scale(.96) → 1` + `opacity` 0→1 · **250ms** · 同上 |
| 遮罩退场 | `opacity` 1→0 · **250ms** · `cubic-bezier(0.4, 0, 1, 1)` |
| 卡片退场 | `scale(1) → .96` + `opacity` → 0 · **250ms** · 同上 |

Pad 标准确认宽度 480dp 居中；更新详情、查看评论、写评论沿用各自的比例宽度，动画一致。

### 2.4 两类特殊弹层

| 弹层 | 入场 | 退场 |
| --- | --- | --- |
| 详情页「更多」菜单 | 卡片 `scale(.9) → 1.03 → 1` + `opacity`，250ms，`cubic-bezier(.34,1.36,.64,1)`，`transform-origin: 100% 0`；透明遮罩淡入 150ms | 淡出 150ms，不做缩放回退 |
| 小编推荐详情浮层 | 遮罩淡入 250ms；卡片 `scale(.96) → 1` + `opacity` 0→1，250ms、`standard` | 遮罩与卡片淡出 250ms、`exit`，卡片同步 `scale(1) → .96` |

「满入快出」= 入场 250ms 播满 + 退场 250ms 收起，两者都用同一档时长，靠缓动区分观感：
入场 `standard`（先快后缓、收得稳），退场 `exit`（越走越快、干脆消失）。

**特例**：卸载 Loading 沿用确认态尺寸、位置与遮罩，**不重播入场**（`spec/popup-dialog-spec.md` §1）。

### 2.5 减少动态效果

`prefers-reduced-motion: reduce` 下所有弹层直接到终态，不播入场与退场，关闭立即生效。
| --- | --- | --- |
| 详情页「新功能提醒」`dp-detail-notice` | 无任何动画（`device-preview.css:6681`） | 遮罩 `opacity` 0→1 `fast`；提示卡 `scale(.96)→1` + `opacity` `base` |
| Pad 更新详情 `dp-update-detail` | 无入场动画（`device-preview.css:7692`），遮罩只声明 `transition: opacity 200ms` 却没有透明度变化 | 按 Dialog 补 `base` 250ms |

---

## 3. 页面进入与退出

### 3.1 一级频道切换（底部导航 / 频道 Tab）

| 对象 | 动画 |
| --- | --- |
| 内容区 | `opacity` 0→1 + `translateY(g_list_item_3 = 8dp)` → 0，`enter` 400ms |
| 壳层（状态栏 / 顶栏 / 底部导航） | 不动 |
| 退出 | 不单独播放，直接替换内容 |

### 3.2 二级页面 push / pop

| 动作 | 动画 |
| --- | --- |
| push（详情 / 二级列表 / 搜索结果 / 搜索） | 新页内容 `opacity` 0→1 + `translateY(8dp)` → 0，`enter` 400ms；壳层不动 |
| pop | 顶层 `translateX(100%)` + `opacity` → .2，`exit` 250ms；底层 `scale(.994) → 1` + `opacity` .55 → 1，`base` 250ms |
| 搜索链路关闭 / 退出 | 只做 `opacity` 1→0，`exit` 250ms，**不做侧滑** |
| 小编推荐详情进入 / 退出 | 进入 `scale(.96) → 1 + opacity 0→1`，`enter` 400ms；退出 `scale(1) → .96 + opacity→0`，`exit` 250ms；**不做横向推入 / 推出** |
| Pad 横屏搜索浮窗关闭 | 浮窗与投影 `opacity` → 0，`exit` 250ms；搜索框 344→288 同步收回 |

### 3.3 详情页内二级 Tab

| 动作 | 动画 |
| --- | --- |
| 进入新面板 | `opacity` 0→1 + `translateX(±size_40 = 40dp)` → 0，`enter` 400ms（向右切为 +40，向左切为 −40） |
| 旧面板退出 | 反向位移 + `opacity` → 0，`exit` 250ms |
| 状态保留 | 两个面板同帧播放；400ms 后清理退场面板，避免动画中途被移除跳帧 |

### 3.4 搜索打开链路（Pad 横屏浮窗）

| 对象 | 动画 |
| --- | --- |
| 浮窗本体 | `opacity` 0→1，`slow` 400ms |
| 浮窗投影 | `opacity` 0→1，`slow` 400ms（与浮窗同帧） |
| 搜索框 | 无宽度补间：来源框 344 与新浮窗字段 288 静态换值，左缘同为 x=1060（1280 画板） |
| 键盘 | `translateY(100%) → 0`，`base` 250ms |
| 收起 | 浮窗 / 投影 `opacity`→0，`exit` 250ms，播完才退栈；搜索框无收回补间 |

Phone 与 Pad 竖屏没有搜索框宽度动画（`flex: 1` 满宽），只有 button → input 的换态。

### 3.5 其它页面级动效

| 对象 | 动画 |
| --- | --- |
| 顶部 ScrollOverlay | `opacity` 跟手显隐，`overlay` 80ms `linear`，起步距离 8dp |
| 底部 ScrollOverlay | `opacity` `base` 250ms，滚到底收起 |
| 详情页顶栏标题渐显 | `opacity` 80ms `linear`，跟滚动进度 |
| 点赞 | `slow + fast` = 550ms `base` 缓动，缩放 1→1.23→1 带 ±5° 抖动 |
| Toast | 无入场 / 退场动画，停留 2200ms 后直接卸载 |

### 3.6 Pad 横屏应用详情主从分屏

| 动作 | 动画 |
| --- | --- |
| 从来源页打开应用详情 | 左栏宽度 `100% → 50%`，右详情 `translateX(100%) → 0`；两者同帧，`enter` 400ms |
| 关闭 / 返回来源页 | 最终全宽来源页预先挂载但不可见；关闭时直接显示并移除收窄左栏，右详情 `translateX(0) → 100%`，`exit` 250ms。收起后保留同一个来源页实例直到离开该页，不得重挂载、双页渐隐或到末帧再切列 |
| 左栏 / 右详情内更换应用 | 左栏与分割线不动；左栏应用卡点击立即触发，不等待普通横滑卡 250ms 的延迟导航；旧详情 `opacity → 0` + `translateX(-8dp)` 150ms，新详情 `opacity 0 → 1` + `translateX(24dp) → 0` 250ms |
| 分割线 | 随右栏左缘移动；固定 `android-stroke-width`（0.6dp）+ `ui-basic/line-1`，不单独淡入 |
| 系统壳层 | 状态栏与 Home Indicator 整机共享，不参与左右栏位移动画 |
| 减少动态 | `prefers-reduced-motion: reduce` 时直接切换终态 |

分栏比例与触发页面门禁见 `AGENTS.md` §5.10。分屏动画开始前先确定来源页；
分类、搜索联想 / 热搜、秒玩、小编详情以及小于 8 寸 / 非 Pad 横屏首次进入仍走 §3.2
的整页转场。分屏会话建立后，左栏切换频道只替换左栏来源，不关闭、不重播右详情推入动画。

---

## 4. 分场景速查

| 场景 | 遮罩色 | 模糊 | 入场 | 退场 |
| --- | --- | --- | --- | --- |
| Phone 标准确认 / 提示 | Dialog Alert | 无 | `translateY(100%)→0` 250ms | `→100%` 250ms |
| Pad 标准确认 / 提示 | Dialog Alert | 无 | `scale(.96)→1` + fade 250ms | `scale→.96` + fade 250ms |
| 深色任意弹窗 | Dialog Alert 深色档 | 随场景 | 同上 | 同上 |
| 删除下载 / 卸载确认 / 隐私确认 | Dialog Alert | 无 | Sheet 250ms | Sheet 250ms |
| 写评论（Phone） | Dialog Alert | 无模糊 | 卡片 + 键盘整体上滑 250ms | 整列下滑 250ms |
| 写评论（Pad） | Dialog Alert | 无 | `scale(.96)→1` 250ms | `scale→.96` 250ms |
| 查看评论（Pad） | Dialog Alert | 12dp | `scale(.96)→1` 250ms | `scale→.96` 250ms |
| 更新详情（Pad） | Dialog Alert | 12dp | `scale(.96)→1` 250ms | `scale→.96` 250ms |
| 礼包领取 / 搜索反馈 | Dialog Alert | 无 | Sheet（Phone）/ Dialog（Pad）250ms | 250ms |
| 更多菜单 | 透明 | 无 | `scale(.9→1.03→1)` 250ms 过冲 | fade 150ms |
| 小编推荐详情 | Dialog Alert | 12dp | `scale(.96)→1` + fade 250ms | `scale→.96` + fade 250ms |

---

## 5. 收敛状态（2026-11-25）

| # | 问题 | 状态 |
| --- | --- | --- |
| D1 | 卸载确认 240ms + `cubic-bezier(.16,1,.3,1)` | ✅ 改为 `dp-sheet-in` / `dp-dialog-in`，250ms + standard |
| D2 | 删除下载 250ms + `cubic-bezier(.16,1,.3,1)` | ✅ 改为 `dp-sheet-in` + standard |
| D3 | 写评论 Pad 卡片用 `enter` 400ms | ✅ 收敛到 250ms + standard，与其它弹窗一致 |
| D4 | 弹层关闭即卸载、无退场 | ✅ 全部接入 `useExitTransition` 与 `dp-*-out`，250ms exit |
| D5 | 更新详情遮罩 `rgba(0,0,0,0.25)` + 12dp 字面量 | ✅ 颜色统一到 `scrim_dialog_alert`；12dp 模糊保留为 `--dp-scrim-blur-12` |
| D6 | 确认弹窗无效的 `transition: opacity 200ms` | ✅ 已删除，改为真正的 scrim fade |
| D7 | 新功能提醒无动画 | ⬜ 未改（本轮只统一弹窗与页面转场，径向挖空提醒保持原样） |
| D8 | Pad 更新详情无入场动画 | ✅ 补 `dp-dialog-in` / `dp-dialog-out` |
| D9 | 下拉刷新 / 加载更多未接入 | ⬜ 未接入（§1 参数待产品确认后再落地） |
| D10 | `prefers-reduced-motion` 覆盖不全 | ⚠️ 部分：`useExitTransition` 在 reduced-motion 下立即回调；CSS 侧新增基元尚未逐个补 `animation: none` |

### 本轮已解决的实现坑（供后续维护参考）

1. **`data-closing` 挂载位置决定选择器写法。** 弹层根节点自带 `data-closing` 时，
   必须写成 `.root[data-closing="true"] .child`；写成 `[data-closing="true"] .root .child`
   永远不命中。
2. **弹窗预览页不加载 `device-preview.css`。** 它只加载 `popup-preview.css`，
   因此遮罩色、分档模糊与四条 `dp-*-in/out` 基元必须在 `popup-preview.css` 自带一份。
3. **少一个 CSS 变量会让整条 `animation` 声明失效。** `device-preview-page.jsx` 的
   `MOTION_VARS` 原先只注入 fast / base，导致引用 `--dp-motion-exit` 的退场规则
   在弹窗预览页静默失效；现已补齐六档时长与三条缓动。
4. **写评论 Phone 的键盘必须跟着卡片一起走。** 只给卡片加下滑会让键盘留在原位，
   退场中出现半截错位；现改为整列 `.dp-write-review-stack` 下滑。

---

## 6. 验收

1. 三画板各抽一个 Sheet 弹层与一个 Dialog 弹层，录屏确认入场 250ms、退场 250ms、遮罩同帧。
2. 下拉刷新：未达 48dp 松手无刷新；达阈值松手进 loading；成功态 1000ms 后收起；滚动位置回顶。
3. 上滑加载：距底 80dp 内出现 footer；到底出现「没有更多了」且常驻；footer 之后仍保留 48dp 收尾留白。
4. 二级页 push / pop 各一次，确认壳层不动、顶层滑出不残留。
5. 系统「减少动态效果」开启后，上述全部直接到终态且无闪烁。
6. 遮罩取值与浅深色两张 token 表逐项比对，不得出现字面量 `rgba(...)`。

## 7. Android 侧落地建议

沿用 `build-search-motion-delivery.mjs` 已建立的命名约定，新增一份全局动效资源，不散落在各模块：

| 资源 | 内容 |
| --- | --- |
| `res/values/integers_motion.xml` | `mo_motion_fast 150` / `mo_motion_overlay 80` / `mo_motion_base 250` / `mo_motion_enter 400` / `mo_motion_slow 400` / `mo_motion_exit 250` |
| `res/interpolator/mo_ease_standard.xml` | `PathInterpolator(0.2, 0, 0, 1)` |
| `res/interpolator/mo_ease_enter.xml` | `PathInterpolator(0.33, 0, 0.67, 1)` |
| `res/interpolator/mo_ease_exit.xml` | `PathInterpolator(0.4, 0, 1, 1)` |
| `res/animator/mo_sheet_in.xml` / `mo_sheet_out.xml` | `translationY` 100% ↔ 0，取 `mo_motion_base` |
| `res/animator/mo_dialog_in.xml` / `mo_dialog_out.xml` | `scaleX/Y` .96 ↔ 1 + `alpha` |
| `res/animator/mo_scrim_in.xml` / `mo_scrim_out.xml` | `alpha` 0 ↔ 1，取 `mo_motion_base`（退场 `mo_motion_exit`） |
| `res/animator/mo_page_enter.xml` | `translationY` `g_list_item_3` → 0 + `alpha` |
| `res/animator/mo_page_exit.xml` | `translationX` 0 → 屏宽 + `alpha` → .2 |

`PullToRefresh` 与加载 footer 只在无 `SwipeRefreshLayout` 的业务页自绘；有原生下拉容器时只对齐阈值与时长，不重写交互。