# 全局交互规范

> 版本：2026-11-26
> 覆盖范围：遮罩与弹窗、页面转场、下拉刷新与上滑加载、阴影、动效档位与验收

## 1. 遮罩与弹窗尺寸

### 1.1 遮罩颜色与层级

所有应用内弹层遮罩统一取 `ui_advanced/scrim_dialog_alert`：浅色 `#00000052`，深色 `#00000099`。遮罩覆盖整个设备画板，无渐变。层级固定为页面 → 遮罩 → 弹窗，遮罩不得压住弹窗本体。深色只换 token 取值，模糊分档、层级和动效不变。

应用内弹窗只使用 Dialog Alert 遮罩，不再有深色 70%、更新详情 25% 黑等颜色特例。

### 1.2 模糊分档

| 场景 | 遮罩 | 模糊 |
| --- | --- | --- |
| 标准确认／提示、删除下载、卸载确认、隐私确认、礼包领取、搜索反馈 | Dialog Alert | 无 |
| 查看评论（Pad） | Dialog Alert | 12dp |
| 更新详情（Pad） | Dialog Alert | 12dp |
| 小编推荐详情浮层 | Dialog Alert | 12dp |
| 写评论 · Phone | Dialog Alert | 无 |
| 写评论 · Pad | Dialog Alert | 无 |
| 详情页「更多」菜单 | 透明 | 无 |

实现映射：`--dp-scrim-blur-12` 为 `12px`；真机预览的查看评论、更新详情共用该变量。弹窗预览页是独立页面，不加载 `device-preview.css`；它的通用遮罩基元使用 Dialog Alert、无模糊，当前没有为查看评论／更新详情补 12dp 模糊。小编推荐详情在 `band-demo` 内嵌层仍使用旧模糊值，未随真机外壳统一。

### 1.3 宽度与高度

尺寸均为 dp，指弹窗面板。参考画板为 Phone 360×800、Pad 竖屏 800×1280、Pad 横屏 1280×800。

| 面板类型 | Phone | Pad 竖屏／横屏 |
| --- | --- | --- |
| 标准提示、确认、满意度第一步与 NPS | 全宽贴底，当前宽 360dp；随内容自适应，最高为画板高度 60%（当前 480dp）。标准确认／提示的底部安全区计入总高 | 宽 480dp，居中，随内容自适应；共用预览容器保留上下各 30dp 的可用空间约束，删除下载与卸载使用各自容器 |
| 发现新版本 | 沿用标准宽高，触顶后仅说明区滚动 | 宽 480dp，最高为短边 80%（当前均为 640dp），仅说明区滚动 |
| 隐私确认 | 沿用标准宽高 | 宽 480dp，最高为画板短边 50%（当前均为 400dp） |
| 满意度追问、搜索反馈 | 全宽贴在键盘上方，输入卡含计数行高 216dp | 宽 480dp，在键盘上方居中，输入卡含计数行高 160dp |
| 更新详情、查看评论 | 更新说明在列表行内展开，评论在卡片内展开 | 竖屏宽取画板宽 70%（560dp），横屏取 50%（640dp）；居中，最高为短边 50%（400dp），正文区滚动 |
| 写评论 | 面板布局基准 360×448dp，输入卡高 216dp | 竖屏宽 560dp，横屏宽 640dp；面板基础高度 456dp，受短边 50% 上限约束（当前 400dp），输入区可收缩，在键盘上方居中 |

Phone 标准确认／提示的高度上限来自 `PHONE_POPUP_MAX_HEIGHT_RATIO = 0.6`，包含 Home Indicator／安全区；Pad「发现新版本」上限来自 `PAD_UPDATE_POPUP_MAX_HEIGHT_RATIO = 0.8`。触顶后只滚动内容区，标题、应用信息和操作区保持可见。

## 2. 弹窗动效

### 2.1 Phone 半模态

| 阶段 | 参数 |
| --- | --- |
| 遮罩入场 | `opacity` 0→1，250ms，`cubic-bezier(.2, 0, 0, 1)` |
| 卡片入场 | `translateY(100%) → 0`，250ms，同一缓动 |
| 遮罩退场 | `opacity` 1→0，250ms，`cubic-bezier(.4, 0, 1, 1)` |
| 卡片退场 | `translateY(0) → 100%`，250ms，同一退场缓动 |

写评论的卡片与键盘是一整列，进退场必须整列一起移动。卸载 Loading 沿用确认态尺寸、位置和遮罩，不重播入场。

### 2.2 Pad Dialog

| 阶段 | 参数 |
| --- | --- |
| 遮罩入场 | `opacity` 0→1，250ms，standard |
| 卡片入场 | `scale(.96) → 1` + 淡入，250ms，standard |
| 遮罩退场 | `opacity` 1→0，250ms，exit |
| 卡片退场 | `scale(1) → .96` + 淡出，250ms，exit |

Pad 标准确认宽度 480dp 居中；更新详情、查看评论、写评论沿用各自比例宽度，动画一致。

### 2.3 特殊弹层

| 弹层 | 入场 | 退场 |
| --- | --- | --- |
| 详情页「更多」菜单 | 卡片 `scale(.9) → 1.03 → 1`，250ms，`cubic-bezier(.34, 1.36, .64, 1)`；透明遮罩淡入 150ms | 淡出 150ms，不做缩放回退 |
| 小编推荐详情浮层 | 遮罩淡入 250ms；卡片 `scale(.96) → 1` + 淡入 250ms、standard | 遮罩与卡片淡出 250ms、exit；卡片同步 `scale(1) → .96` |

### 2.4 满入快出与减少动态效果

入场 250ms 播满，退场 250ms 收起，动画播完才卸载节点；不得出现有进无出。`prefers-reduced-motion: reduce` 下所有弹层直接到终态，不播入场与退场，关闭立即生效。

关闭入口共用 `useExitTransition`；退场期间只接受首次关闭，完成后清除关闭状态，以便同一入口再次打开。

## 3. 页面转场

| 对象 | 进入 | 退出 |
| --- | --- | --- |
| 一级频道内容 | `opacity` 0→1 + `translateY(8dp) → 0`，400ms，`cubic-bezier(.33, 0, .67, 1)` | 直接替换内容，不单独播放 |
| 二级页面 push | 新页内容 `opacity` 0→1 + `translateY(8dp) → 0`，400ms；壳层不动 | — |
| 二级页面 pop | — | 顶层 `translateX(100%)` + `opacity → .2`，250ms exit；底层 `scale(.994) → 1`，250ms base |
| 搜索链路关闭 | — | 只做 `opacity` 1→0，250ms exit，不侧滑 |
| Pad 横屏搜索浮窗关闭 | — | 浮窗与投影 `opacity` → 0，250ms exit；搜索框 344→288 同步收回 |
| 详情页内二级 Tab | 新面板 `translateX(±40dp) → 0` + 淡入，400ms enter | 旧面板反向位移 + 淡出，250ms exit |
| 顶部 ScrollOverlay | `opacity` 跟手显隐，80ms linear，起步 8dp | — |
| 底部 ScrollOverlay | `opacity` 250ms base，滚到底收起 | — |

动画只改 `transform` 与 `opacity`，不改 `width`、`height`、`margin`。搜索框 344／288 是两套顶栏的静态宽度，切换瞬间换值，不做补间。

## 4. 刷新与加载

### 4.1 下拉刷新

复用 `PullToRefresh`，不新增组件或变体。本体 360×72dp、图标 20dp、图文间距 4dp、文字 14dp regular、色 `text_1`。

| 项 | 数值 |
| --- | --- |
| 阻尼 | 0.5 |
| 指示器位移上限 | 72dp |
| 触发阈值 | 48dp |
| 刷新旋转 | 900ms linear 无限循环 |
| 最短停留 | 600ms |
| 成功态停留 | 1000ms |
| 收起 | 250ms |
| 失败 | 直接收起 250ms + Toast |

仅在滚动容器 `scrollTop === 0` 且向下拖拽时触发；未达 48dp 松手不刷新，回弹初始态。不显示「刷新失败」文案，失败走 Toast。

### 4.2 上滑加载

footer 复用 `EmptyState / Loading Horizontal` 与 `ListIteText` 文字样式，不新增组件。

| 项 | 数值 |
| --- | --- |
| 预加载阈值（整宽应用行） | 距底 80dp |
| 预加载阈值（文本行／小列表） | 距底 56dp |
| footer 高度 | 56dp |
| footer 淡入 | 150ms |

加载中忽略重复触发；换页／换关键词重置为未加载。加载失败显示「加载失败，点击重试」，整行可点，不自动重试；到底显示「没有更多了」，出现后常驻。footer 之后仍保留 48dp 收尾留白。

> 状态：下拉刷新与上滑加载仍是待落地规范值，未按已实现验收。

## 5. 阴影

### 5.1 `shadow_card`

- X 0、Y 11dp、模糊 50dp、扩展 0，颜色 `#1A000000`（黑 10%）。
- 变量：`--effect-shadow-card`。
- 用于详情页「更多」菜单、搜索浮窗本体与投影层、小编推荐详情浮层卡片、删除下载确认弹窗、卸载确认弹窗（默认状态）。

### 5.2 `shadow_floating`

- 第一层：X 0、Y 6dp、模糊 20dp、扩展 0，`#0D000000`（黑 5%）。
- 第二层：X 0、Y 2dp、模糊 10dp、扩展 0，`#05000000`（黑 2%）。
- 变量：`--effect-shadow-floating`。
- 用于查看评论浮层、写评论弹层、隐私确认弹窗、搜索框、顶栏浮动按钮、底部导航条。

阴影只能引用这两个语义变量，不得写 `box-shadow` 字面量；阴影不参与动效，随卡片位移或缩放，不单独淡入。0.6dp 内描边仍用 `inset box-shadow` + `ui-basic/line-*`。

## 6. 动效档位

| 档位 | 时长 | 缓动 | 用途 |
| --- | --- | --- | --- |
| fast | 150ms | `cubic-bezier(.2, 0, 0, 1)` | 遮罩显隐、状态切换、按压底色 |
| overlay | 80ms | linear | ScrollOverlay 跟手渐显 |
| base | 250ms | `cubic-bezier(.2, 0, 0, 1)` | 弹层出入场、Tab 切换 |
| enter | 400ms | `cubic-bezier(.33, 0, .67, 1)` | 整屏页面进入 |
| slow | 400ms | `cubic-bezier(.2, 0, 0, 1)` | 搜索浮窗、投影渐显 |
| exit | 250ms | `cubic-bezier(.4, 0, 1, 1)` | 退出 |

所有时长与缓动的唯一来源是 `src/layout-rules.js` 的 `MOTION`；CSS 不写时长字面量。`popup-preview.css` 通过 `--dp-motion-*` / `--dp-ease-*` 变量引用同一套值。

## 7. 入口与实现映射

### 7.1 弹窗预览入口

入口来源为 `src/popup-preview.jsx` 的 `POPUP_CASES`，当前共 21 项。列表不含满意度追问这个后续步骤。标签按可用宽度自动换行，设备舞台按标签区实测高度预留空间，不另做横向滚动条。

| 类别 | 入口 |
| --- | --- |
| 标准确认／提示 | notification、update、update-long、tools、games、wallpaper、themes、promotion、mobile-data、gift-claim |
| 调研／反馈 | satisfaction、search-feedback、nps |
| 业务确认 | delete-download、confirm-uninstall、privacy-basic、privacy-full、privacy-withdraw |
| 详情／编辑 | update-detail、view-review、write-review |

更新详情、查看评论仅在 Pad 横竖屏显示弹窗；Phone 在原页面内展开。已忽略更新详情不设独立预览入口。

### 7.2 代码位置

| 内容 | 文件 |
| --- | --- |
| 弹窗预览案例与遮罩 | `src/popup-preview.jsx`、`src/popup-preview.css` |
| 真机业务弹窗与遮罩 | `src/device-preview.jsx`、`src/device-preview.css` |
| 隐私确认 | `src/privacy-modes.jsx` |
| 设备与高度参数 | `src/layout-rules.js` |
| 动效变量注入 | `src/device-preview-page.jsx` |
| 阴影与颜色 token | `generated/tokens.css` |

## 8. 合并差异与检验结果

| 项目 | 附件／旧文档 | 本合并稿采用 | 结果 |
| --- | --- | --- | --- |
| 弹窗入口数 | 附件未给完整入口清单；旧稿数字与代码不一致 | 21 项，按 `POPUP_CASES` 实际数量 | 已修正 |
| 查看评论、更新详情、小编推荐详情模糊 | 附件写旧模糊值 | 12dp | 按仓库现行 |
| Phone 写评论模糊 | 附件写有模糊 | 无模糊 | 按仓库现行 |
| Phone 标准弹窗高度 | 60%／480dp | 60%／480dp | 一致 |
| Pad 标准弹窗 | 480dp 居中 | 480dp 居中 | 一致 |
| 遮罩颜色 | 旧文档单源表仍列两种遮罩 | 全部使用 Dialog Alert | 新稿不沿用旧口径 |
| 弹窗动效 | 250ms 入场／250ms 退场 | 一致 | 已实现 |
| 下拉刷新与上滑加载 | 参数待落地 | 保留参数并标注待落地 | 未按已实现验收 |
| 小编推荐详情实现 | `band-demo` 内嵌层仍为旧模糊值；`device-preview.css` 注释写 12dp 但不跨 iframe 生效 | 文档采用 12dp | 代码差异待后续修复 |
| 弹窗预览页模糊 | `popup-preview.css` 通用遮罩声明无模糊，没有按案例补 12dp；真机预览的查看评论／更新详情才有 12dp | 文档按真机规则写 12dp | 预览页实现差异待后续修复 |

检验依据：`POPUP_CASES` 共 21 项；`PHONE_POPUP_MAX_HEIGHT_RATIO = 0.6`；`PAD_UPDATE_POPUP_MAX_HEIGHT_RATIO = 0.8`；`MOTION` 六档与本文表格一致；`device-preview.css` 与 `popup-preview.css` 均包含 `dp-sheet-in/out`、`dp-dialog-in/out` 与 Dialog Alert 遮罩基元；`generated/tokens.css` 的 `scrim_dialog_alert` 浅深值与阴影变量与本文一致。

本文是合并后的速查与索引，弹窗详细验收仍以 `spec/popup-dialog-spec.md` 为准。

站点入口：`#popup-motion`，页面名称为“全局交互规范”，由 `scripts/sync-popup-motion-rules.mjs` 同步为 `src/generated/popup-motion-rules.html`；页面不另写规则文本。

## 9. 验收

1. 三画板各抽一个 Phone 半模态与一个 Pad Dialog，确认遮罩同帧、入场 250ms、退场 250ms。
2. 真机预览的查看评论、更新详情检查 12dp；弹窗预览页当前无该模糊覆盖；小编推荐详情内嵌层仍为旧模糊值。Phone／Pad 写评论确认无模糊。
3. 21 项案例逐项可打开，更新详情与查看评论在 Phone 不出现弹窗。
4. 下拉刷新未达 48dp 不刷新，成功态停留 1000ms 后收起；上滑加载距底 80dp 出现 footer，footer 后仍保留 48dp 收尾留白。
5. 系统开启「减少动态效果」后，弹层与页面转场直接到终态且无闪烁。
6. 遮罩、阴影只引用 token，不出现颜色或阴影字面量；深浅模式切换不改变模糊分档与动效。
