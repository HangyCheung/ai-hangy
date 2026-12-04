# 安卓 3.0 视觉升级 · 项目规则（权威来源）

本文件是本项目协作规则的唯一权威来源。开始任何改动前先读本文件；
规则要变，改这里，不要靠聊天历史反复传递。

## 1. 全局通用强制性原则（每轮改完必查）

1. 颜色、间距、圆角、字重、字体必须来自基础变量（design token），禁止硬编码。
2. 组件同样必须使用基础变量参数。
3. 变体与组合只能由基础元素和组件拼接，不得新增或删除任何组件、内容或变体。
4. 只改用户点名的那一处，不得顺手重构其他模块（历史返工几乎都源于此）。
5. 每轮完成后必须再过一遍：核对 token 来源、核对没有多删多增，并在回复里给出核对结果。

## 2. 验证范围协议（控制耗时与 token）

- 默认只验证改动所涉及的那一个模块或卡片，不跑全量回归。
- 全量验证（6 张卡片 computed style 全属性比对 + 4 个交付包 404 检查 + 重建产物）
  仅在用户明确说「全量 / 整体复查 / 全部检查」时执行。
- 准备执行全量前，先用一句话说明将跑哪些检查，再跑。

## 3. 工作区与命令

- 应用根目录：prototype/lenovo-design-system
- 内容区源码：src/main.jsx ｜ 样式：src/styles.css ｜ demo 壳：src/list-demo.jsx
  ｜ 打包脚本：scripts/build-list-demo.mjs
- 探索频道嵌入页：band-demo/（独立 Vite + TS 应用，入口 index.html、源码 src/、
  素材 src/assets/；构建产物 public/band-demo）｜ 构建：npm run build:band-demo
  ｜ 监听构建：npm run dev:band-demo（npm run dev 会自动起一个）
- dev 服务器：npm run dev（端口 4173）
- 重建交付包：npm run build:tokens
- 完整构建：npm run build
- 交付包：generated/packages/ 下的 list-app-collection、list-item-app、
  list-ite-text、list-section-title-bar 四个 zip
- 禁用：npm run audit:list（用户已明确禁止）

## 4. Git 基线与回滚

- prototype/ 已纳入 git。dist/、generated/、output/、node_modules/ 为构建产物，已忽略
  （generated/packages/*.zip 每次构建字节都不同）。
- 改动前先 git status / git diff 建立基线；改完用 git diff 判断是否误改别处，
  用它替代全量测量。

## 5. 不可回退的既定规格

- SectionTitleBar 卡片 padding-inline: 12dp。
- V02 Switch：轨道 44×24、圆点 18×18、内缩 3dp、圆角 full；
  on = functional_green_6，off = ui-basic/fill/element-2。
- 内容区模块固定为三类，编号按出现顺序顺排：#preview（预览，组件页可选）、
  #foundation（基础元素）、#variants（变体）；「组合」模块已删除，不要恢复。
- 预览模块：只在组件页最顶部出现一个，编号 01，放一个最常用规格的交互样件
  （点击组件本体走一条完整状态流）；无预览的页面从 01 起排基础元素、02 起排变体。
- 有预览时基础元素从 02 起、变体从 03 起；按压 / 重试 / 更新 / 禁用等边界态只留在变体模块。
- 右侧栏不再输出「ON THIS PAGE」分节目录，组件页右栏只保留 InspectorPanel。
- 统一卡片母版：卡片 200dp、底部辅助信息带 52dp、圆角 24dp、左右内边距 24dp；
  组件只在内容区垂直居中，辅助信息带吸附底部，不得出现第三层背景。
- hover 虚线只显示在组件变体上，不显示在外层卡片容器。

### 5.1 真机预览（独立页面，与组件页模块体系互不干涉）

- 真机预览是独立路由页面（与「产品框架」同级），三种画板：Phone 360×800dp、
  Pad 竖屏 800×1280dp、Pad 横屏 1280×800dp。
- 不进入组件页模块编号体系：不占用 #preview / #foundation / #variants 任何编号，
  不使用 200dp 卡片母版；「组合」模块仍不得恢复。第 1.3 条约束的是组件清单
  （组件类型 / 变体 / 内容类型），页面模板层不受此限。
- 真机预览只能引用 src/component-registry.js 里已登记的组件与变体；槽位只写 key，
  禁止内联 selector、禁止引用手写样件。缺组件就报错并升级为规则变更，不得就地自造。
- 组件在真机里以裸组件出现在页面背景上，不套卡片容器；页面层级为
  「页面背景 → 页面内容 → 组件本体」，第 5 节「不得出现第三层背景」只约束内容区卡片母版。
  页面与内容底色一律引用既有 token，不得新造。
- 真机预览的组件来源必须与组件页卡片同源（同一份 generated/packages/<id>/demo/）；
  顶栏显示来源包 id + 生成时间，过期标红。
- Pad 一级页没有二级导航时，顶栏左侧标题只由页面数据显式声明 `titleBar.padTitle` 触发
  （目前仅秒玩），右侧搜索框固定 288dp；二级页（搜索 / 详情 / 设置等）不得传这个字段，
  保持原有搜索栏，也不得用通用的 `title` 推断标题。

### 5.2 真机预览 · 侧滑卡片组露边（2026-10-20 定稿）

- 3 行组：露边按下一组第一行 APP icon 可见宽度定义，目标为 `screen_margin / 2`；
  组宽取整后实际为 Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp。组边缘露边 = icon 露边 + 12dp 图标内距，
  即 Phone 20dp / Pad 26dp / Pad 横屏 26dp。
- 内容卡片并列（重点内容 / 小编推荐）：卡宽 = (内容宽 − (N−1) × gap) ÷ N，
  露边 = `screen_margin` − gap；Phone 328 / 8 / 露 8，Pad 竖 362 / 16 / 露 14，Pad 横 396 / 16 / 露 14。
- 排行卡：卡宽与露边均取整数。Phone 261dp / 露 75dp；Pad 竖屏 315dp / 露 108dp；
  Pad 横屏 365dp / 露 107dp。
- 田字格卡组（`v2_grid_banner`）：整卡数 Phone 2 / Pad 竖屏 4 / Pad 横屏 6，
  间距取 `responsive/list_item_padding`（Phone 8 / Pad 16），末张露边目标为 `screen_margin / 2`：
  取整后实际 Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp。卡宽 = (轨道内容宽 − N × gap − 露边) ÷ N，
  即 Phone 160dp / Pad 竖屏 173dp / Pad 横屏 190dp；单卡 160dp 高，
  标题只有距顶 30dp 的上内距，素材安全区 160×106dp。轨道末端保留 screen_margin 安全区
  （Phone 16dp / Pad 30dp），滑到底时最后一张卡不贴屏幕右边。
- 固定宽横滑组（单行应用 / 图标架 / 单行组 / 快捷入口）不做露边反算；
  应用行 3 行组与探索频道不露边。
- 档位小数（1.1 / 2.1 / 3.1）只作命名，列宽除数一律取整数。
- 内容不足（n < N）：卡宽只按当前档位设计 N 计算，实际 n 不参与除法；
  尾部补 `N − n` 个透明空槽并固定保留露边位置。空槽不绘制卡片内容、不可点击 / 聚焦，
  也不出现假数据；n = 0 时整段不渲染。预览中的虚线空槽与绿色露边条只是标注，最终 UI 不绘制。
- 完整推导与实测表见 `05-docs/card-groups-responsive-rule.md` §4.1。
- 所有横向侧滑卡片的取整、数量不足与交互规则以 `05-docs/global-horizontal-card-rule.md` 为准；本节数值与这份全局规则一致。

### 5.3 真机预览 · 滚动页收尾留白（2026-10-23 定稿）

- 适用所有可纵向滚动的页面：普通内容区、分类页左右两栏、搜索浮窗、探索嵌入页、
  小编推荐详情。
- 统一公式：滚动容器 `padding-block-end` = 底部固定壳层高度 + `h_l1`（48dp）。
  - 内容穿到壳层底下（`scroll-under-chrome`）：`inset-bottom + h_l1`。
  - 内容不穿壳层、滚动容器止于壳层上沿：只补 `h_l1`，壳层高度已在容器外。
  - 分类页左栏与右栏各自滚动：两栏都取 `inset-bottom + h_l1`。
  - 探索嵌入页：宿主把 `insetBottom + h_l1` 传给 iframe，由嵌入页补在自己的滚动末尾。
  - 小编推荐详情：在 `.editor-detail-scroll` 末尾补 `h_l1`。
- 留白挂在滚动容器上，不挂在最后一条内容或卡片组上；任何页面不得清零，
  也不得只保留壳层高度。滚到底时末条信息必须完整露出，并与底部导航 / 操作条 /
  屏幕底边至少留 48dp；底部渐隐遮罩仍按「到底收起」处理。
- 48dp 统一取 `--android-h-l1`，Phone / Pad 同值，不新增尺寸 token。
- 完整公式、实现位置与实测表见 `05-docs/scroll-tail-clearance-rule.md`。

### 5.4 应用内弹窗（Alert / Dialog）

- 总规范见 [应用内弹窗规格](spec/popup-dialog-spec.md)。按「标准确认／提示」与「详情／编辑」区分，不按 Alert / Dialog 名称区分尺寸和遮罩。
- Phone 标准确认／提示按内容自适应，总高目标不超过画板 60%（含安全区，当前 480 dp）。`PHONE_POPUP_MAX_HEIGHT_RATIO` 已接入弹窗预览、删除下载、卸载确认和隐私确认；触顶后只滚动内容区，操作区和安全区固定。应用更新触顶后仅滚动说明区。
- Pad 标准弹窗横竖屏均 480 dp 居中；内容左右各 30 dp，四类配图距弹窗边缘各 16 dp。横排双按钮的推荐操作在右。
- 应用内弹窗遮罩统一使用 Dialog Alert token，模糊按场景配置，出入场按 §5.7 和弹窗总规范执行。

### 5.5 BottomNavigationBar 底部间距（2026-11-10 定稿）

- 组件本体固定 320 × 56dp，Phone / Pad 同宽同高、水平居中，不随屏幕宽度拉伸。
- 导航条底边到系统底部 insets 顶边固定 14dp；不得写成距屏幕底边的绝对距离。
- 底部壳层高度 = `insets.bottom + 14 + 56`：手势导航（inset 16dp）为 86dp，
  三键导航随 inset 增大（如 inset 48dp 时为 118dp）；导航条随 inset 上移，
  内容区避让与底部渐隐都按实际壳层高度计算。
- 预览用 Home Indicator 的 16dp 代表手势导航 inset；宿主可用
  `--bottom-navigation-inset-height` 覆写。14dp 取 `--android-size-14`，
  56dp 取 `--android-h-l3`，320dp 取 `--android-width-button-progress`。
- 三键导航只改 inset，不新增组件或变体；完整公式与验收口径见
  `05-docs/bottom-navigation-spacing-rule.md`。

### 5.6 内容区 / 秒玩模块标题与按压定稿（2026-11-17）

- 所有带 SectionTitleBar 的内容区 / 秒玩模块：标题栏固定 40dp（`h/m3`），
  标题 16sp/22sp/600（`Type.Title1.Bold`），标题到内容 0，内容组上内距 0；
  模块上内距 Phone 8 / Pad 16，首段无标题英雄卡与 Grid Tab 的 8dp 例外仍按 Figma 2263:69982。
- 行按压只缩放内容层到 96%，DividerInRow 固定在行根节点、仅 opacity 0.8；
  指针移动超过 8dp 立即撤销按压，避免上滑误触；按钮上的按下不触发整行按压。
- 安装 / 秒玩 / 预约 / 进度按钮每次 pointerdown 都要有按压态，与安装阶段无关。
- 排行卡整卡描边用 `ui-basic/line-1` 0.6dp 内描边；卡内 ListItemApp Card 不显示行按压。
  卡内标题尾缀两侧统一只保留 chevron：应用侧（`v2_app_rank`）与秒玩侧
  （`minigame_tops` / `minigame_categories`）同一口径，均不显示「更多」文字
  （2026-11-18 修订；原「秒玩侧固定更多 + chevron」已废止）。
- `v2_editor_one_app` 行图标 56dp / `r/m3`；`minigame_topics` 文本区 65dp +
  0.6dp 分隔线 + 74dp 四图标区。
- `minigame_tops` 与 `minigame_categories` 是同一套排行卡 UI，不得拆成两种卡片或两套尺寸。

### 5.7 全局动效、刷新与遮罩（2026-11-25 定稿）

- 动效档位唯一来源是 `src/layout-rules.js` 的 `MOTION`（fast 150 / overlay 80 /
  base 250 / enter 400 / slow 400 / exit 250），不得在 CSS 里写时长字面量。
- 弹层出入场统一 250ms，满入快出：入场用 `standard` 缓动，退场用 `exit` 缓动，
  都必须播完再卸载。Phone 是 Sheet（卡片 `translateY(100%)→0`），Pad 是 Dialog
  （`scale(.96)→1` + fade）。写评论 Phone 的卡片与键盘是一整列，必须整列一起下滑。
- 遮罩颜色全站统一取 `ui_advanced/scrim_dialog_alert`（浅 #00000052 / 深 #00000099），
  不再有 Sheet 色与深色 70% 特例。**模糊按场景分档，不是所有遮罩都模糊**：
  标准确认 / 提示、删除下载、卸载确认、隐私确认、礼包领取、搜索反馈、Pad 写评论一律无模糊；
  Phone 写评论无模糊；查看评论、更新详情与小编推荐详情 12dp（`--dp-scrim-blur-12`）。
  弹窗预览页不加载 `device-preview.css`，`popup-preview.css` 必须自带同一套取值与动效基元。
- 页面进入 `enter` 400ms（内容 `translateY 8dp` + fade，壳层不动），
  返回 `exit` 250ms（顶层右滑出入 + 底层 `scale(.994)→1`），搜索链路只淡出不侧滑。
- 下拉刷新复用 PullToRefresh，阈值 `h_l1` 48dp、最短停留 600ms、成功态 1000ms；
  上滑加载 footer 复用 EmptyState Loading Horizontal，预加载阈值 80dp（整宽行）。
- 完整口径、分场景速查、Phone/Pad 弹窗参数与已解决的实现坑见
  `05-docs/global-motion-spec.md`；弹窗章节以 `spec/popup-dialog-spec.md` §3 为准。

### 5.8 响应式断点与 Pad 窗口模式（2026-11-26 定稿）

- 页面布局只按**应用当前窗口的可用宽度**分档，不按设备是否为 Pad、屏幕方向或物理屏幕宽度判断。
  Pad 全屏、分屏、自由浮窗复用同一规则：窗口变窄就降档，变宽就升档；容器仍须按内容可用宽度
  再做最小宽度校验，不足时继续降档。
- 项目窗口宽度档位：
  - `< 600dp`：Compact，采用 Phone 页面结构与 Phone token；
  - `600dp ≤ W < 1080dp`：Pad Standard，采用 Pad 页面结构；
  - `W ≥ 1080dp`：Pad Wide，采用 Pad 宽屏结构。
  `1080dp` 是项目大屏档位，不是 Android 系统断点。
- Android 页面级断点用 `layout-w600dp` / `layout-w1080dp` 选择布局，横竖差异只补 `-land`
  作为版式修饰，**不得用 `-land` 反推窗口宽度**。`layout-sw600dp` 只允许用于确实依赖窗口短边的
  设备级资源，不得作为 Pad 页面、分屏或自由浮窗的布局断点。
- 浮窗屏、搜索浮层、弹窗、侧滑面板等浮动容器，宿主外壳按当前窗口档位选择；容器内部另按自身
  可用内容宽度判断，不得直接把外层 Pad 的列数、间距或卡宽套进窄浮窗。

### 5.9 强调绿安装按钮（2026-12-02 定稿）

- 安装 / 更新语义的强调绿按钮统一复用 `InstallActionButton` 与 `useInstallFlow`，
  覆盖 S / M / L 三档：S = 54×26dp、M = 66×32dp、L = 150×48dp，均使用固定尺寸槽位。
- 默认与按压保持 `functional_green_6 → functional_green_7`；点击后直接进入下载，
  不设等待 / `preparing` 状态。下载 100% 后先显示「去安装」，点击后进入「安装中」，
  系统完成后再显示「打开」。打开、重试、更新保持默认绿底白字，只有按压瞬间变深绿。
- 所有安装进度统一复用标准 `ProgressButton` 默认态：浅色轨道 `fill/element-2`、
  `functional_green_6` 左侧填充、左白右绿分割文字；0% / 50% / 100% / 暂停在 S / M / L
  三档都使用这一套，不得改成整颗绿色底或额外加深填充。
- 详情页底部安装按钮（应用详情底栏、小编单应用详情底部独立应用卡）的进度轨道
  必须在 `fill/element-2` 下再垫 `bg/base-2`，避免透明轨道直接透出页面背景；
  沉浸式详情例外，必须使用头图取色生成的 `--dp-immersive-page`，不得使用 `base_2`。
  ADX、悬浮卡与正文应用行不追加这层底色。
- 进度文字字号字重与 Button 档位一致：S = 12sp/400、M = 14sp/400、L = 16sp/600；
  不得让进度标签继承通用的 16sp/600。
- 强调绿安装按钮的按压只变色、不做缩放；普通态与进度态都不使用 `scale` 缩小。
- 应用列表、搜索结果 ADX、AppCollection、详情等位置的安装按钮必须使用这一套逻辑；
  后点安装的推荐卡组仍只保留一张并跟随最后一次点击。
- 提交、发布、反馈等非安装语义的绿色按钮只保留统一按压态，不套安装状态流。

### 5.10 Pad 横屏应用详情分屏（2026-12-03 定稿）

- 仅 Pad 横屏、设备尺寸不小于 8 寸且当前可用宽度达到 1080dp 时，应用详情进入
  左列表 / 右详情的主从分屏；Phone、Pad 竖屏、小于 8 寸和窄窗口继续沿用整页详情。
- 分栏固定 50 / 50，不提供拖拽。1280dp 画板为左右各 640dp；8 寸常见
  约 1138dp 可用宽度下为左右各 569dp。左右分别按自身宽度选择 Compact /
  Pad Standard，不得沿用外层 1280dp 的 Pad 横屏版式。
- 可触发来源：探索、搜索结果、排行、精选、游戏、学习、我的（含下载、更新、
  安装记录）以及 `shelf-more` 应用列表二级页。应用卡片 / 应用行只有指向应用详情时
  才分屏；专题、活动、小编详情仍整页打开。
- 分类、搜索联想 / 热搜、秒玩、小编详情页不触发分屏。任何入口都必须以详情页的
  直接来源页判定，不能拿页面栈根节点或设备方向代替。
- 分屏期间左栏保持可交互：点击左栏应用卡 / 应用行时不得收起右栏，也不得关闭当前
  详情，而是立即把被点应用替换到右栏；不沿用普通横滑卡 250ms 的延迟导航。
  左栏顶部频道 Tab 与底部导航也只替换左栏来源页并保留右详情，不需要先收起；
  即使切到分类等非首次触发频道，分屏会话仍保持，后续应用卡照常替换右栏。
  右详情内点推荐应用、相似应用或继续探索同样只替换右栏，不得再叠第二层分屏；
  左栏宽度、滚动位置和选择上下文保持不变。
- 分割线固定 `android-stroke-width`（0.6dp）+ `ui-basic/line-1`，不增加黑色粗线、
  遮罩或投影。状态栏与 Home Indicator 由整机共享，左右栏只各自保留标题栏和底部业务壳层。
- 打开时左栏宽度同步收缩、右栏从右侧推入，使用 `enter` 400ms。最终全宽来源页在
  分屏打开后预先挂载但不可见；关闭时直接显隐切换并移除收窄左栏，仅让右详情
  `exit` 250ms 滑出。收起后继续复用同一个来源页实例，直到用户真正离开该页；
  不得卸载重挂载触发刷新，也不得同时保留两套可见页面做渐隐渐显。
  右栏内换应用只做 250ms 局部推入，不重播整组分栏动画。
- 动效实现尊重 `prefers-reduced-motion`；完整时序见
  `05-docs/global-motion-spec.md` §3.6。

## 6. 长会话交接

- 会话过长时请在新 task 继续；交接内容以 05-docs/handoff-list-modules.md 为准。

## 7. 真实应用图标填充（Apple 官方源）· 默认自动执行

- 凡是涉及「填充 / 占位 / 应用图标 / 应用名 / 一句话描述 / 公控库」的请求，
  默认自动填充，不必再问用户要不要填、也不要只给方案。
- 目标：Figma 文件 JakQ1Sd8r5p7GmDxsX2CyR 的应用卡槽位（图标位 + 名称层 + 描述层）。
- 数据来源：Apple 官方商店 API（`itunes.apple.com`）。取数脚本 =
  `prototype/lenovo-design-system/scripts/fetch-app-assets.mjs`；
  不再依赖 `app-icon-filler` 技能（已删除）。
- 标准流程：读当前选中（只读）→ 按阅读顺序排槽位 → 槽位数即取图数 →
  跑 `node prototype/lenovo-design-system/scripts/fetch-app-assets.mjs --count <N> --out <dir>`
  （游戏槽位加 `--kind games`，应用槽位加 `--kind apps`）→
  `figma_upload_assets`（count=N，nodeIds=有序槽位，scaleMode=FILL）→
  POST 本地文件 → 按 manifest 第 i 条写回名称层/描述层。
- 硬约束：
  - 图标位必须是方形画框 + 圆角 + 开启 clip content（原始方图不透明无透明通道）。
  - 名称层/描述层按位置与图层名回退识别（name/应用名 优先，含「描述」次之），
    不靠图层名判断内容；写前先 `loadFontAsync`。
  - 一次最多 60 个槽位，超出按 60 分批；nodeIds 拒绝实例内简写 ID 时改用
    `use_figma` + `getNodeByIdAsync` 写 fills，并清掉临时图层。
  - 只取真实应用官方图标，不自造/合成图标；Apple lookup 查不到就报错，不静默跳过。
  - 游戏与应用分开取（`--kind games` / `--kind apps`），不混用。
- 边界：图标是各开发者商标，仅作指示性展示，不得当作自有品牌或暗示背书。

## 8. 研发交付包规则（触发即执行，全局通用）

- 触发词：打包、下载、压缩包、交付包、ZIP、DEMO、导出、交付、给研发、资源包。
  用户说出这些词时，默认按本节生成，不再询问交付格式。组件页预览 Demo 的下载同样适用。
- 单模块一包：每个包只包含该模块自己的规则、Demo、Android XML 和依赖资源；
  不把其他模块的规则、组件 XML 或素材混进同一个包。
- 横向侧滑交付宽度按 `05-docs/global-horizontal-card-rule.md` 的公式取整到 1dp；
  数量不足时左对齐、保留整数卡宽，不拉伸、不补占位；0 项整段不渲染。
  每包附 `docs/GLOBAL_CARD_RULE.md`；用户附件存档为 `05-docs/delivery-package-standard.md`。
- 标准结构（固定）：
  `demo/`、`android/`、`tokens/`、`docs/`、`README.md`、`ADAPTATION_RULES.md`、
  `spec.json`、`DELIVERY_MANIFEST.json`、`CHANGELOG.md`。
  其中 `docs/` 放 `IMPLEMENTATION.md`、`REFERENCES.md`、`VISUAL_ACCEPTANCE.md`、
  `XML_RESTORATION.md`。
- 模块 XML 必须是「标题栏 + 内容」两层：入口 `lenovo_v2_<id>.xml` include
  `lenovo_list_section_title_bar.xml` 与 `lenovo_v2_<id>_content.xml`。
- 原生容器层只编排框架、标题与内容插槽；业务内容、组件与样式在内容层。
  页面布局按 §5.8 使用 `layout` / `layout-w600dp` / `layout-w1080dp` 隔离，
  方向差异只作 `-land` 版式修饰，不得用 `-land` 反推窗口宽度。
  切图、Vector Drawable、Selector、Styles 必须收拢至标准资源目录，引用闭合。
- Demo 只抽离纯内容区，不包含状态栏、宿主顶栏、系统手势条等全局壳层；
  模块自身业务操作保留。支持画板平铺、独立视口与深浅模式切换。
  必须可用 `file://` 直接打开；脚本、样式、矢量、遮罩及图片自包含，禁止依赖
  开发服务器、外部网络或浏览器受限的模块/资源加载。SVG 可使用 Base64 Data URI。
- 每个模块入口 XML 顶部必须写入可复制的关键词与规则注释，包含：
  模块 ID / 中文名 / 触发关键词 / 标题、卡片、尺寸、适配、露边规则 /
  Figma 节点来源 / 维护指引 / 入口布局 / 内容布局 / XML 还原说明路径。注释使用 XML `<!-- ... -->`，
  不得包含 `--` 序列。
- 卡片类型统一使用 `group_type_code` 与 `group_type_name`：应用卡片用 `v2_` 开头的
  稳定标识与 `V2-` 开头的展示名；秒玩 / 小游戏卡片用 `minigame_` 开头的稳定标识与
  `Minigame-` 开头的展示名；XML 注释、`spec.json`、`DELIVERY_MANIFEST.json`
  与规则文档都必须同时写明这两个字段。
- `spec.json` 必须记录 `androidLayout`、`layoutDependencies`、变体尺寸和规则；
  `DELIVERY_MANIFEST.json` 必须列出包内全部文件。
- 生成命令：模块包 `npm run build:featured-modules`；组件包 `npm run build:tokens`。
- 交付前必须检查：XML 通过 `xmllint`、zip 通过 `unzip -t`、包内只出现当前模块自己的
  标识（应用 `v2_*` / 小游戏 `minigame_*`）。
- 规格需包含版本、依赖及文件指纹。必须执行原生资源编译/链接与随包代码编译检查，
  以及缺失资源扫描；明确区分语法、编译、浏览器验证与真机视觉验收，不得相互替代。

## 9. 菜单信息页面命名（新版商店 ID）· 全局规则

- 菜单信息页面统一按「菜单中文名【新版商店 ID】」命名：一级菜单用
  `parent_id`，二级 / 三级菜单用 `menu_id`，例如 `首页【200021】`、
  `排行【20002140】`、`应用【20002141】`。
- 图中圆括号内的数字是旧版商店 ID，已弃用。菜单名称、层级数据、页面元素、
  Figma 图层、XML、`spec.json`、交付说明和检索匹配都不得再引用旧版 ID。
- `page_element_id` 与 `page_element_name` 是两个独立字段，不并入菜单显示名。
  页面元素名沿用图中已有的层级下划线命名，例如 `首页_排行_应用`。
- Phone 与 Pad 使用同一套新版 ID 和命名，不因设备另行编号。
- 保留原菜单层级、中文名、出现顺序；不得按中文名去重，也不得为图中没有
  给出 `page_element_id` 的父级补造数值。「我的」尚未给出二 / 三级 ID，保持未知，
  不得用其他菜单 ID 代替。
- `【已有】` 是状态标记，不是 ID 或菜单名的一部分；`探索`、`18881`、
  `探索频道` 的 ID 与名称仍按对应字段使用。
- 本规则只约束命名与 ID 映射，不改变卡片、组件、变体、尺寸、间距和 token。
- 完整逐行映射与使用示例见 `05-docs/menu-information-naming.md`。

## 10. 小编推荐二级详情路由 · 全局规则

- `v2_editor_one_app`（小编推荐 · 单应用）固定进入 `editor-single-detail`，
  即「小编推荐 · 单应用」详情页。
- `v2_editor_app`（小编推荐 · 多应用）固定进入 `editor-multi-detail`，
  即「小编推荐 · 多应用」详情页。
- `v2_editor_text`（小编推荐 · 文本）不是第三种详情页，它是上述两个详情页的
  另一个入口：点击后随机进入 `editor-single-detail` 或 `editor-multi-detail`。
- 随机进入后，详情头部必须跟随选中的卡型：进入单应用详情时头部使用单应用卡结构
  （封面 + 文案 + 单应用行）；进入多应用详情时头部使用多应用卡结构
  （封面 + 文案 + 4 个应用图标）。
- 小编单应用卡片的点击热区拆开：点封面 / 图片进入小编单应用二级详情；
  点卡内单应用行进入该应用详情且不出现行按压态；点安装只推进安装进度，
  不得冒泡触发整卡或应用跳转。卡内安装按钮保持卡片本体的白色外观
  （游戏为蓝色秒玩），不得改成强调绿。
- 小编单应用详情头图内的应用行可点击进入应用详情，但不出现行按压态。
- 三个入口共用同一套 `EditorDetailCard` 与内容白名单，不得为文本卡片另建第三种详情。
- Pad 点击任一小编卡片直接压入独立二级页，不再使用页内浮窗；探索嵌入页通过
  `openEditor` 消息交给外层屏栈，Phone 仍保留原浮层。
- 探索频道的榜单跑马灯 `ranking-marquee` 与图文专题卡复用同一套小编详情独立页：
  Pad 下同样压入 `editor-multi-detail`，横屏保持左侧卡片信息 / 右侧内容 50 / 50，
  不得退回页内浮窗；右侧内容分别保留榜单应用列表与图文专题正文。
- Pad 独立页整页平铺，不使用居中 70% / 50% × 90% 卡片：横屏图片区 / 内容区各占 50%，
  竖屏图片区 40% / 内容区 60%；两种方向的内容轨道最大展示宽度均为 560dp。
- Pad 竖屏头图背景及底部应用信息区底色必须左右通栏；标题 / 描述、单应用行内容或
  多应用图标轨道收进与正文一致的 560dp 居中轨道，不得把底色带一起缩窄。
- Pad 竖屏头图随正文一起滚动；关闭 / 外部动作 Title Bar 固定在页面顶部且容器高度
  固定 56dp，不得随头图滚出视口。滚动后顶部显示 96dp 的
  ScrollOverlay-Top-to-Bottom。Status Bar 与 Home Indicator 不额外铺底色，
  机身根容器同样保持透明。
- Pad 小编详情的内容区必须铺满整机：Status Bar 与 Home Indicator 以绝对定位覆盖，
  不得作为独立 flex 行占高度，也不得在画面上下形成空白带。
- Pad 横屏左侧背景图四边铺满；底部应用信息填充色同样左右与底部全铺。只有叠加内容
  中的标题文案、单应用行或多应用图标轨道左右和底部各留 `screen_margin`（30dp）。
  右侧内容区顶部为与内容等宽的
  Title Bar 操作浮窗，固定 56dp 高，容器左右无额外 padding；正文紧接其下，
  间距为 0，正文首个内容组上内距 8dp。
- Pad 横屏正文滚动后，只在右侧 50% 内容栏内显示从画板最顶边开始的 96dp
  ScrollOverlay-Top-to-Bottom；正文滚动层铺满整栏并位于遮罩下方，滚到画板边缘时裁切，
  未滚动时不显示遮罩。
- Phone 小编详情保持原有浮层、整卡滚动和壳层规则，不参与 Pad 平铺改造。
- 画板切换不得复用另一端的小编详情状态：Pad 页面级小编详情切到 Phone 时必须退回
  来源页，Phone 重新从卡片进入自己的浮层；切帧同时清空上一端未关闭的浮层。
- 所有小编详情进入 / 退出统一使用缩放渐隐渐显：进入 `scale(.96)→1 + fade-in`，
  退出 `scale(1)→.96 + fade-out`；不得使用横向推入 / 推出或纵向位移。
- Pad 独立页保留底部 Home Indicator；竖屏关闭 / 外部动作组固定在页面右上角。

## 11. 搜索页三态（搜索前 / 搜索中 / 搜索结果）· 全局规则

- 搜索输入态统一采用输入框 + 语音 / 搜索按钮 + 最右侧关闭按钮，无左侧返回和交互框架切换控件。
  关闭退出整条搜索；复用现有 SearchField 与 ButtonFloating。Pad 横屏保留来源频道左侧菜单，搜索操作区靠右。
- 搜索页只有三态，共用同一条搜索栏：搜索前、搜索中（输入 / 联想）、搜索结果。
  点顶部搜索即进入搜索前并弹出键盘；输入非空字符立刻切到搜索中。
  不新增搜索栏样式，不新增组件或变体，不恢复「组合」模块。
  搜索三态统一复用 SearchField + ButtonFloating；
  输入态为空时右侧独立按钮展示语音入口（Figma 7426:126035，只展示不接交互）；
  输入文本后该按钮切为搜索图标，框内右侧展示清空；清空后独立按钮切回语音入口。
- 搜索前：热搜精选（28 个应用、2 行横滑、S 档卡）+ 应用榜 / 游戏榜两张卡
  （各 7 条）。应用集紧贴顶栏，不带模块上内距；榜单卡组的 16dp 落在整段顶部。
- 搜索中：Phone 与 Pad 横屏浮窗 3 条应用行，Pad 竖屏 6 条；所有画板再加 6 条
  ListIteText S 的 icon 变体（16dp 搜索图标 + 四周 12dp，整块左右 `app_grid_padding`）。
  应用行用 Page V05（50 图标 + 应用名称 + 安装信息两个字段，无分隔线），
  应用名称、一句话描述与联想词文本的命中字符用绿 6 高亮；
  候选只取自现有应用 / 游戏池，空提交不跳转。
  Pad 竖屏的应用行与联想词都排 2 列，Phone 与 Pad 横屏浮窗排 1 列。
  搜索中首段不带模块上内距，应用行与联想词间距 0；联想词 icon 用 `text/1`，
  分割线紧贴 40dp 容器底部。
- 搜索结果：压栈的二级页，整宽应用行列表，无段落标题；搜索框显示实际提交词；Pad 横屏顶栏左侧显示「搜索结果」。
  应用行用 Page V03（50 图标 + 安装信息），按显式行排列：Phone 每排 1 个、
  Pad 竖屏 2 个、Pad 横屏 3 个；左右内距 4 / 18，行列间距 0。结果列表紧贴标题栏，不带顶部外距。
- 搜索页与搜索结果页走 `scrollUnderChrome`：滚动容器整机高度，顶部 padding = 壳层 86，
  底部 padding = 键盘 / Home Indicator + 48；内容可滚过顶栏和底部壳层。
  Pad 横屏搜索浮窗只在宽 400 的容器内滚动，高度由上下两端锚定推出，不写死 676。
- 搜索结果预览的 ADX 状态第一条展示推广卡（Figma 1013:105292）：80dp、`r/l1`（20dp），
  设计稿描边 `visible=false` 不渲染，故不画描边；左侧从 functional-2 白名单
  （orange / green / blue / teal / purple，**严禁 red、yellow、vividred**，并排除 graphite）
  按 app id 散列取色、右侧固定 `graphite-1` 的横向渐变，无底部分割线；
  按钮固定 Button V03 绿色底；第二行固定以「推广｜」开头，后接安装次数与大小。
  Phone 的 ADX 可切换无图、9:16 截图、16:9 截图、视频 + 16:9 截图、视频 + 9:16 截图；
  带素材时轮播在同一张渐变卡内。Pad 只展示无图。
- 搜索结果第二条固定为精准关键词命中项（名称精确匹配优先，其次前缀匹配），
  整条应用名称用绿 6；Phone 第二条下方展示详情素材轮播：
  5 张 9:16（3.1）、5 张 16:9（1.1）、16:9 视频 + 5 张 9:16（1.1）、
  16:9 视频 + 5 张 16:9（1.1）；Pad 不展示这组素材。带素材的应用行不画 DividerInRow。
- 搜索结果真机预览在机身下方依次切换「默认状态」「应用截图」「秒玩、游戏预约」「ADX」「下载推荐」「Banner」「缺省反馈」。
  默认仅展示正常结果列表。Phone 的「应用截图」可切换上述四种组合，初始为 9:16 截图，与 ADX 分别保留选择。
  「应用截图」与 ADX 共用截图和视频封面样例。
  游戏状态在前两条后加入秒玩、游戏预约各一条样例，复用 ListItemApp Page。
  秒玩为 50dp 圆形图标、名称和简介，按钮蓝字；游戏预约为 50dp `r/m2` 圆角图标、
  名称和「上线年月 · 预约人数」，按钮绿字；两种按钮都不触发安装推荐。
- 「下载推荐」在首排下方直接预览现有推荐卡组，不触发安装。「Banner」使用登记的快捷 Banner 素材
  和 AccessoryImage 组合，放在结果列表首个槽位，后续应用按原顺序排布。
- 搜索结果预览的「缺省反馈」主选项包含「普通未找到」「暂停维护」「敏感应用」三个子选项；初始为普通未找到，切换主选项后保留上次选择，Phone / Pad 横竖屏一致。三类状态复用未找到及去反馈组件；正式触发以接口返回类型为准，暂停维护说明中的应用名沿用旧版取值逻辑（预览暂以提交词演示），敏感应用示例说明为「变号软件很危险，让他们先回火星呆一下！」。
- 「缺省反馈」以 EmptyState 替代结果列表，说明文案读当前提交词；未提交时提示「试试其他关键词」。
  点击「去反馈」直接打开搜索反馈表单（Figma 6777:180395），与满意度追问共用弹窗组件，问题选项单选，打开即聚焦输入框并弹出键盘。
- 同一排任意一个点安装，在这一整排下面插入「下载这个应用的人还喜欢」卡片组（全局只保留 1 张，
  永远跟随最后一次点安装的应用，旧位置的卡片移除；这一排所有应用行不画 DividerInRow）：
  白卡 `r/l1`、40dp 小标题 + AppCollection S 单行；屏边距 14 / 30、上下 8，内容列表左右 / 底部 8，
  整卡数 Phone 4 / Pad 竖屏 8 / Pad 横屏 12，末卡 app icon 露出 8 / 15（screen_margin / 2）。
  卡片顶部三角尖角 12 × 8dp，底边贴白卡上沿、尖端朝上，水平中心对齐被点应用 50dp 图标中心。
- 搜索三态顶栏复用搜索框和浮动按钮。Pad 横屏来源频道顶栏与搜索结果顶栏搜索框均为 344dp + 16dp 间距 + 40dp 按钮；
  搜索浮窗顶栏输入框为 288dp，三者左侧对齐。Pad 横屏保留内容浮窗。结果页点搜索框在当前结果页之上展开搜索浮窗（保留提交词，不退回来时频道 / 首页），
  点清空回到搜索前并弹出键盘；搜索按钮与回车共用提交逻辑，空提交不跳转，结果页再次提交不重复压栈。
- 结果页是确认后的内容：搜索框文字用 `text/1`，顶部 / 底部滚动渐隐与全站一致，
  滚动后出现；顶部遮罩固定 M 档 144dp，避免 86dp 标题栏后只剩 10dp 渐隐造成硬切。
  三态顶栏最右侧关闭均直接退出整条搜索，回到来源频道。
- 搜索页与结果页的关闭 / 退出统一 250ms 渐隐（opacity 1→0），不做侧滑；
  Pad 横屏搜索浮窗仍使用自身的渐隐收起。
- 搜索页 TitleBarSecondary / 状态栏 / HomeIndicator 容器不铺底色，页面背景直接透出；
  内部 SearchField / ButtonFloating 仍保留自身白色渐变填充，不计入容器底色。
- 画板形态：Phone 与 Pad 竖屏整屏；Pad 横屏只有搜索前 / 搜索中做成
  宽 400dp、距右 30dp 的浮窗，搜索结果整屏平铺。浮窗内版式与卡宽回落 Phone 口径。
  浮窗高度不写死：上沿 = 壳层 + 8dp、下沿 = 屏幕边距 30dp 双向锚定，
  1280×800 画板上为 676dp，屏幕更矮（如最小 Pad 8 寸）时自动收矮，
  不得用固定 676dp 把浮窗撑到屏幕外。Android 侧用 `layout_marginTop` +
  `layout_marginBottom` 两端锚定，不用固定 `layout_height`。
- 键盘：三画板都复用「详情 · 写评论」键盘截图（Phone 294dp / Pad 竖屏 435dp /
  Pad 横屏 249dp），绝对贴底、从下向上滑入；键盘图自带 Home Indicator。
- 关闭：三态顶栏关闭均退出搜索链路并清空输入；结果页点搜索框保留提交词并在结果页之上展开搜索浮窗；切换画板清空输入。
- 每个画板从头到尾的模块顺序、逐模块规则、逐屏尺寸与 Pad 横屏浮窗的
  容器适配逻辑，见 `05-docs/search-page-rule.md`。

## 12. 模块组命名（应用 / 秒玩）· 全局规则

- 应用卡片与秒玩 / 小游戏卡片使用两套独立命名，不能互相代替：
  应用卡片 `group_type_code` 用 `v2_` 开头、`group_type_name` 用 `V2-` 开头；
  秒玩 / 小游戏卡片 `group_type_code` 用 `minigame_` 开头、
  `group_type_name` 用 `Minigame-` 开头。
- 秒玩只有 4 个模块组：重点内容突出卡 · 沉浸式
  （`minigame_horizontal_media_list`）、小编推荐 · 多应用（`minigame_topics`）、
  榜单卡组 · 3 行组（`minigame_column_icon_list`）、榜单卡组 · 排行卡
  （`minigame_tops` / `minigame_categories`）。
- `minigame_tops` 与 `minigame_categories` 已合并为同一套 UI，任一个名字都指向
  同一张排行卡；`minigame_tops` 为主 code，`minigame_categories` 作为别名保留，
  用于兼容旧数据。不得再把两者拆成两种卡片或两套尺寸。
- 秒玩不得复用应用侧的 `v2_*` 标识；屏数据 `moduleGroup`、真机预览
  `data-module-group`、`spec.json`、`DELIVERY_MANIFEST.json`、XML 注释和规则文档
  统一使用本节命名。
- 命名表的唯一权威是 `prototype/lenovo-design-system/src/module-groups.js`，
  对照说明见 `05-docs/module-groups.md`。本节只约束命名与映射，
  不改变卡片、组件、变体、尺寸、间距或 token。

### 12.1 应用列表类模块组（2026-11-18 定稿）

- 三个整宽应用行列表按出现页面分开命名，不能互相代替，也不并入 11 个卡片模块组：
  - `v2_secondary_page_app_list` · `V2-二级页面应用列表`：
    从 `v2_app_three` / `v2_icon_text` / `minigame_column_icon_list` 的「更多」
    进入的二级页内容区（单列 / 双列 / 三列）。
  - `v2_search_result_app_list` · `V2-搜索结果应用列表`：搜索结果页内容区。
  - `v2_app_rank_list` · `V2-排行应用列表`：排行频道内容区。
- 三者版式同源：整宽 `ListItemAppPage` 行，列数只随窗口宽度变（Phone 1 /
  Pad 竖屏 2 / Pad 横屏 3），行列间距 0，左右内距 4 / 18dp，无露边、不横滑。
- 差别只在字段数与图标尺寸：
  - `v2_app_rank_list`：2 个字段（名称 + 一句话描述）或加 Tag 标签；图标 56×56dp。
  - `v2_search_result_app_list` / `v2_secondary_page_app_list`：3 个字段
    （名称 + 辅助信息 + 一句话描述），一句话描述可替换 Tag 标签；图标 50×50dp。
- 屏数据统一走 `appRows` + `mode: "page"`，真机预览必须输出对应的
  `data-module-group`；三组均为 `delivery: false`，不进单模块交付包。

### 12.2 排行卡标题二级页（2026-11-18 定稿）

- `v2_app_rank`（应用排行卡）与 `minigame_tops` / `minigame_categories`
  （秒玩排行卡）的**卡内标题**（标题文字与右侧尾缀）点击后进同一张排行卡二级页；
  该二级页内容区固定使用 `v2_secondary_page_app_list`（二级页面应用列表）。
- 应用与秒玩共用这张页面，靠行语义区分，不新建第二张页面：
  - 应用来源：`appType=应用`，安装按钮、方形图标；
  - 秒玩 / 小游戏来源：`appType=秒玩` 或 `小游戏`，蓝色「秒玩」按钮、圆形图标。
- 二级页标题取被点的卡内标题（秒玩「分类精选」即「角色扮演」「动作冒险」等），
  不是外层段落标题。
- 卡面空白处的点击仍进第一行应用的详情（原行为不变）；只有标题行改为进列表页。
- 组件页的排行卡标题仍走检查面板，不接这条跳转。

## 13. 全局通用走查清单（每次走查必须按此执行）

走查分两条流程，先按信号路由；完整 skill 见 `.agents/skills/walkthrough-two-flows/SKILL.md`。

| 用户信号 | 流程 | 产出 |
| --- | --- | --- |
| APK / 真机 / 三档 / L1 / L2 / 全量 / 整体复查 / 对比设计稿 | A：APK 真机走查 | 三档证据、QA.md、REPORT.md、issues.json、飞书 HTML 报告 |
| Demo / 公控库 / 修复单 / 研发修复单 / 布局落点 / 资源落点 / `@dimen` / `@color` / `@style` / 19 ID 修复 / 精简走查 / 一页式 / 四段式 | B：Demo 修复单走查 | 一页式四段研发修复单 + 飞书 HTML |
| 只说了「走查 / 复查 / 核对 / 验收」 | 有 APK / 真机 / 三档信号走 A；只有 demo / 公控库 / 修复单走 B；两者都有先 A 后 B | 按选定流程 |

推荐名：**四段式走查 → 研发修复单**。流程 B 只写「模块位置 / 现状 / 怎么改 / 改成什么」，每条落到 layout 文件与 `@dimen/@color/@style` 资源名；不带截图墙、筛选器、三档证据卡，不能写「APK 已通过」。页面结构与命名见 `05-docs/global-walkthrough-checklist.md` §8。

以下为流程 A（APK 真机走查）的强制要求：

- 触发词：走查、复查、核对、对比设计稿、验收。用户说出即按本节执行，不再确认格式。
  APK `versionCode` 或设计 demo commit 变化才重跑；两者都没变不重复走查。
- 走查卡型 / 模块 / 页面前，先读 `05-docs/global-walkthrough-checklist.md`，
  按 §0 的八阶段推进，按 §6.4 的 L1 12 项逐项取证，并按 §6.7 追加卡型专项；
  小编推荐单 / 多应用详情必须逐项填写 E01–E05。不得凭截图印象直接下结论。
- 规则同时展示在公控库顶部导航「走查」（`http://localhost:4173/#walkthrough`）；
  该页由 `prototype/lenovo-design-system/scripts/sync-walkthrough-rules.mjs`
  从 `05-docs/global-walkthrough-checklist.md` 生成，随 `npm run dev` / `build` 自动同步。
  改规则只改源文档，不得在站点里手改生成的 HTML。
- 走查前必须先完成阶段 0 环境搭建：设备与三档、APK 安装与版本核对、demo 服务、
  采集工具、交付目录、git 基线，结果写入 `env.txt`；八项校验不过不进入走查。
- APK 取环境里最新上传的一份：优先用本轮给定路径，没给时按 `_work/*/apk/*.apk`
  与工作区根目录的 `*.apk` 取 mtime 最新，再用 `versionCode` 复核；路径与 sha256 写入 `env.txt`。
- 设计基准只认公控库真机预览（`http://localhost:4173/#device-preview`），
  与最新 APK 按同模块、同档位 1 对 1 对照；组件页 200dp 卡片不能替代真机预览。
- 变量绑定按三层核对：Figma 变量名 → token / Android 资源名 → 引用处；
  数值相等但代码里是字面量或另一套变量，记绑定差异。
- 走查结束只交付飞书链接：先 `lark-cli apps +create --app-type html` 新建本轮应用，
  用新 `app_id` 渲染 `index.html`（必须带 `--strict` 通过）并发布到该应用；
  每轮链接必须不同，严禁复用历史 report app（含 `app_17hedqgsd4f`）覆盖旧报告；
  同一轮返修可在本轮 app 内重发。链接可打开且内容与本地一致就算完成，不再生成 zip 或 MANIFEST。
- 报告 HTML 必须带信息条、按优先级 / 状态筛选、状态徽标、图片放大与 `#ID` 锚点，并保留打印样式；
  这些由 `build-walkthrough-report.mjs` 生成，不得手写降级版本。
- 研发版 `REPORT.md` 按模块分组：每条问题必须有主标题（编号 / 主标题 / 优先级 / 模块 / 位置 /
  现象 / 差异 / 怎么改 / 验收 / 证据图 / 影响面）；一个模块一张卡、卡内问题平铺，
  不再卡套卡，三档证据直接排在问题下面；频道只做模块标题右侧的辅助信息；有 `group_type_code` 时写在模块名后面。
  验证通过 / 已关闭的条目不进研发版，`QA.md` 保留完整记录。
  L0 / L1 / L2、变量绑定与覆盖结论写进 `QA.md`，不进研发版；同时输出 `issues.json` 供研发智能体读取。
- 差异必须写成「属性 | 设计变量 · 值 | 实机现状」，改法必须落到文件或 `@dimen/@color/@style` 资源名，
  只给数字间距不算完成。
- 研发版从 `05-docs/_templates/walkthrough-report-template.md` 复制到
  `_work/walkthrough-<round>-<date>/REPORT.md`；过程记录从
  `05-docs/_templates/walkthrough-qa-template.md` 复制到 `QA.md`；缺 L0 视为未开工。
- 每个模块必须同时记录：`group_type_code`、中文名、所属频道、页面位置、
  设计 demo 截图、实机截图（Phone / Pad 竖 / Pad 横）。三档缺一不可：
  只交 Phone 视为未完成；Pad 两档必须来自真实 Pad 设备 / 模拟器，不能用 Phone 改分辨率冒充。
  缺档只能在 APK 明确不支持且附资源证据时标「未覆盖」，不算通过。
- 截图必须来自该模块真实出现的频道与页面：设计图不能拿同卡型在别的频道的
  实例顶替；实机图未下发就写「未下发」，不得用别的模块占位。
- 间距必须拆成 5 层分别量：模块上内距 / 标题栏高度 / 标题到内容组间距 /
  内容组上内距 / 卡片内部内距。禁止把「模块上内距」和「卡片组上内距」混写。
- 字体必须写实际渲染的字号、行高、字重、颜色；不能只写 style 名，
  `Type.Title1.Bold` / `Type.Title1.Regular` 在 APK 里未声明 `textStyle` 时按 400 计。项目只保留 400 / 600 两档字重，`Medium` 已并入 `Bold`。
- 按压态必须有两张证据图（未按压 / 按压中），并写明 opacity、scale、时长、
  是否带动同组其它行。
- 小编详情 E01–E05 专项有缺项或状态证据不全时，不得以三档静态截图齐全标记
  `tier complete` / 已完成；具体检查和证据门槛见 `global-walkthrough-checklist.md` §6.7.1。
- 每个模块的 `QA.md` 必须附 `05-docs/global-walkthrough-checklist.md` 第 6 节的通用设计走查表：
  逐行填 L1 的 12 项，按卡型追加 L2 专项行，写明设计值、token 名、实机值、证据等级与结论；
  留空的格子不得计入「已解决」。
- 每条研发版问题必须包含「位置 / 现象 / 差异 / 怎么改 / 验收 / 证据图」；
  差异写成「属性 | 设计变量 · 值 | 实机现状」，未实测的项写「待确认」并说明缺什么。
- 每条差异必须配设计 / 实机对照图；标注图可选，没有不影响交付。
  有标注图时放在 `shots-annotated/`，图内框出差异位置并写「设计值 → 实机值（Δ）」。
- 对外只发飞书链接；本地保留 `REPORT.md`、`issues.json`、`QA.md`、`shots-*/` 与
  `index.html`，不再打包。
- 走查报告完成后，用 `git diff` 复核只改了本轮点名的模块与规则文件。
