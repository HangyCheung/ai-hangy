# List 模块 · 交接 Brief

用途：长会话跨 task 交接。新 task 开始时先读本文件，再按 AGENTS.md 的验证范围协议动手。

## 1. 当前状态（已完成）

内容区 #list 现在只有两个模块：

| 模块 | id | 内容 |
|---|---|---|
| 基础元素 | #foundation | ELEMENT 01 AppCollection · M / S；02 ListItemApp · Page / Card；03 ListIteText · M / S；04 SectionTitleBar |
| 变体 | #variants | VARIANT 01 ListItemApp Page · 5 个变体；VARIANT 02 ListIteText M·7个变体 |

- 「组合」模块已按要求整体删除（左侧目录锚点、模块 section、ListCompositions 组件与导出）。
- 布局：基础元素 top 0 / 高 2537；变体 top 2577 / 高 2076；目录总高 4653.84（删除前 7373.77）。
- 4 个交付包已重建，包内 demo/app.js 与 demo 逐字节一致。

## 2. 统一卡片母版（所有模块共用）

- 卡片高度 200dp；底部辅助信息带高度 52dp；内容区占剩余高度。
- 组件只在内容区内垂直居中：距卡片顶部与距辅助信息带的间距相等。
- 卡片圆角 24dp；左右内边距 24dp。
- 辅助信息带铺满卡片宽度并吸附底部；不得出现第三层背景。
- hover 虚线只显示在组件变体上，不显示在外层卡片容器。
- 底部辅助信息带背景使用 ui-basic/fill/element_1（浅色与深色模式都要能区分出来）。
- 标签（tag）左右 padding 8dp，宽度自适应。

## 3. 各组件既定规格（勿回退）

- SectionTitleBar 卡片：padding-inline 12dp。
- V02 ListIteText Switch：轨道 44×24 / 圆点 18×18 / 内缩 3dp / 圆角 full；
  on 用 functional_green_6，off 用 ui-basic/fill/element-2。
- ListIteText · M / S：有 icon 时文本紧跟 icon，间距 0；无 icon 时文本左对齐，
  左右 padding 分别为 12 与 4；尾缀文本在行内居中右对齐；线条吸附容器底部、
  从文本列左侧拉通，不是固定长度；S 的数字用 font/d-din-exp 14，容器 16×16，字重加粗。
- ListIteText M·7个变体与 ListIteText · M / S 使用同一母版，保持一致。

## 4. 路径与命令

- 应用根目录：prototype/lenovo-design-system
- 内容区源码 src/main.jsx；样式 src/styles.css；demo 壳 src/list-demo.jsx；
  打包 scripts/build-list-demo.mjs
- dev（4173）：npm run dev
- 重建交付包：npm run build:tokens
- 完整构建：npm run build
- 交付包：generated/packages/ 下 list-app-collection、list-item-app、list-ite-text、
  list-section-title-bar 四个 zip
- 禁用：npm run audit:list

## 5. 验证工具

- Playwright 探针放在 /tmp/pwprobe2/，每个文件是一个 async page => {...} 函数。
- 运行：
  cd /tmp/pwprobe && export PLAYWRIGHT_CLI_SESSION=pwfix && bash ~/.codex/skills/playwright/scripts/playwright_cli.sh run-code "$(cat /tmp/pwprobe2/yNNN.js)"
- 每个探针开头必须启用 Network.setCacheDisabled（Vite 会缓存 generated/ 下的产物）。
- 可复用探针：y437.js 逐卡片 computed style 比对；y443.js 交付包 404 检查；
  y447.js / y448.js 模块结构与「内容区 vs demo」一致性。

## 6. 待办与可选清理

- 已删除死代码（2026-09-29）：`primaryDemoSelectors`、`ButtonLivePreview`、
  `InstallStateShowcase`、`ListCombinationPreview`、`ListFoundationPreview`、
  `ListDelivery`、`ComponentVisual`。删除后 20 个页面 0 console error。
- styles.css 里 `.list-combination-*`（12 处）、`.list-foundation-*`、`.install-state-*`、
  `.button-preview-controls`、`.visual-generic`、`.demo-frame-wrap`、`.token-reference-list`、
  `.delivery-actions` 已确认在当前 DOM 中无命中，属遗留样式；未清理，留给后续单独一轮。
- 变体模块描述里「不混入组合和独立状态模块」的措辞可更新。
- `src/styles.css.bak` 是历史备份文件（已被 .gitignore 忽略），确认无用后可删。

## 7. 组件页内容区（2026-09-29 新增）

### 7.1 结构与作用域

- 组件页内容区统一复用 list 模板类：外层 `.component-content-modules`，模块用
  `<section class="list-module component-content-module" id=...>` + `ListModuleHeading`，
  大组卡用 `.list-group-card` + `.list-card-header`，变体卡用 list 卡片母版
  `.list-page-variant`（200dp + 52dp 辅助信息带）。层级、内距、圆角与 list 一致。
- **list 内容区（ListCatalog 及其基础元素卡、两个变体卡）本轮零改动**，属模板级。
- 组件页模块由「页面编排表」`componentModulePlan[page]` 驱动，逐模块渲染
  `<ComponentModuleSection>` → `<ComponentGroupCard>` → `<ComponentVariantCard>`。
  只有 `foundation` 与 `variants` 两个模块；`#card-groups` 只有 `#variants`，
  `#icon` 用 `#catalog`「图标目录」+ `#selected`「选中图标」。
- 旧的「基础引用与研发交付」交付卡（含 tokens / code / delivery 三段）已整体删除，
  20 个组件页正文里不再出现该文案。
- 变体大组卡里，同级分组 ≥2 个时在卡头标题下方出 tabs；≥5 个时胶囊自适应换行。
- 右侧栏统一「预览 Demo + 下载资源包」；组件页右栏只保留 InspectorPanel。
  右侧栏的「ON THIS PAGE / DETAILS」分节目录已按用户要求整体删除（`componentSections`、
  `defaultComponentSections`、`pageSections` 与 `toc` state 一并移除），不要恢复。

### 7.2 组件本体与页面编排分离

- 新增 `src/component-content-modules.css`，是纯编排层：只定义 `.component-content-modules`、
  `.component-module-card-grid`、`.component-module-card-body`、`.component-variant-frame`
  与 tabs 换行规则。**不定义、不覆盖任何组件本体样式。**
- 组件本体在 iframe 里原样呈现：`isolateComponentFrame()` 只隐藏非目标节点、把祖先链改成
  `display:contents`、把目标节点居中，必要时等比 `scale()` 缩放进卡片；不改尺寸、颜色、圆角。
- hover 虚线由隔离层注入到组件本体上（`[data-component-isolated]:hover`），
  外层卡片容器不出现虚线。
- 目录统一由 `componentPageSections(page)` 派生；旧的 `#preview` / `#tokens` / `#code` /
  `#delivery` 锚点与 `component-meta-strip` 已全部移除。

### 7.3 注意点

- 主题切换：`isolateComponentFrame` 会把父页 `data-theme` 同步进 iframe。
  **验证时必须点顶栏 `.theme-toggle`**；直接在 DevTools 里改 `documentElement.dataset.theme`
  不会更新 React state，iframe 不会跟随，容易误判为 bug。
- `CardApplicationGroups` 内部原有的 `id="preview"` 已删除，避免与 `#variants` 重复锚点。
- 深色模式下组件卡片统一用 `--surface`，不再叠加 `ui-basic/bg/base_3`。

### 7.4 card-groups 内容区已对齐 list 模板（2026-09-29 完成）

- `#variants` 里的 4 个组（重点内容突出卡 / 小编推荐 / 榜单卡组 / 热搜榜单卡）
  由上下堆叠改为**一张大组卡 + 卡头 tabs**：外层 `article.list-group-card` →
  `header.list-card-header`（`list-card-header-copy` 内的 `strong` 卡名 + `small` 当前组
  Figma 出处 + `.segmented-control.list-page-mode-tabs` 四个 tab + `list-card-kicker`
  显示 `GROUP · 0N`）→ `div.card-group-tab-panel` 渲染当前组内容。
- `RankingCardGroup` / `HotSearchCard` 去掉了各自的外层 `.card-application-group`
  与 `GROUP · 0N` 小标题，改为直接返回 `.ranking-group-grid`，分组标题与编号上移到卡头。
- 编排层新增（component-content-modules.css）：`.card-group-tab-panel` 负责把画布
  居中并沿用 24dp 内距；`.ranking-group-grid` 在大组卡内改为
  `repeat(auto-fit, minmax(328px, 368px))` 居中。
- styles.css 删除了因 DOM 改用 list 类而失效的 `.card-application-groups`、
  `.card-application-group-grid`、`.card-application-group`、
  `.card-application-group-header*` 与 `.card-application-group.is-ranking` /
  `.is-hot-search`、`@media (max-width:800px)` 里的 `.card-application-group-grid`。
- 卡片本体标记（`card-group-canvas` / `card-group-immersive` / `ranking-specimen` 等）
  未改动，`ComponentPage` 的 `card-groups` 分支只在最外层包了一层
  `.list-module-card-grid`。
- **list 内容区本轮仍零改动。**

### 7.5 icon 页右栏（2026-09-29 修复）

- `generated/packages/` 下没有 `icon` 目录与 `icon.zip`（dist 里同样不存在），
  旧右栏会输出指向不存在包的预览/下载链接。
- `componentRailActions` 对 `page === "icon"` 单独返回 `{ demoHref: "", downloads: [],
  note: "图标为独立资源…" }`；`InspectorPanel` 在 `demoHref` 为空时渲染
  `.list-rail-action-note` 说明块，不再产出失效链接。

### 7.6 待确认 / 未清理

- **card-groups 大组卡自身仍有 1px 描边**：`.list-group-card` 与其他 list 大组卡一样
  带 1px `border`，与「模块下的大组卡无描边」的表述存在冲突。该状态在本轮之前即存在、
  且与 list 模板一致，属模板级，未在本轮改动；如需去掉要单独确认并同步改 list 模板。
- styles.css 里 `.list-combination-*` 等遗留样式（见第 6 节）未清理。
- `src/styles.css.bak` 历史备份未删除。
- 既有「有包无页面」情况：`divider`、`scrollbar`、`scroll-overlay`（不在 20 页目录里，
  未处理）。

### 7.7 组件页预览模块（2026-09-29 新增）

- 新增「页面编排表」`componentPreviewPlan[page]`（src/main.jsx，`pvStep` 工厂相邻）。
  共 14 个页面：button / search / switch / menu / toast / bottom-navigation / player /
  checkbox / pull-to-refresh / empty-state / tabs / bottom-action-bar / title-bar-secondary /
  system。其余页面（含 badge / tag / accessory-image）按用户决定不加预览，编号保持 01/02。
- 模块编号：有预览时预览 = 01，`componentModulePlan` 里的原 01/02 顺移为 02/03
  （`ComponentPage` 内 `String(Number(module.index) + 1).padStart(2, "0")` 派生，
  不改 plan 数据）。预览模块唯一，只在内容区最顶部出现一次。
- 预览模块内容：`ComponentPreviewCard` 渲染单个交互样件。
  - `steps`：状态流数组，每项 `{ label, selector, activate }`；点击组件本体推进到
    下一步，再按该步 `activate` 点击 Demo 状态控件（JS 渲染型 Demo 必须先点控件）。
  - `steps` 长度为 1 时表示状态变化完全由 Demo 自身交互承担（菜单按压、下拉刷新等）。
  - `hide`：隐藏非组件本体的 Demo 辅助节点（Toast 的 controls/live、system 的 note 等）。
  - button 用 `install: true` 走页面层 `InstallButtonPreview`（不走 iframe），
    传 `hideControls` 隐藏 `.install-preview-controls`；该组件由自身状态机驱动
    安装 → 下载 → 暂停 / 继续 → 打开，完成后再次点击回到默认安装。
  - 底部辅助信息带显示当前状态：button 显示安装状态，多步页显示 `step.label`，
    单步页回落显示 `flow`。
- `isolateComponentFrame()` 本轮重写：
  - `clearIsolation()` 只清隔离层自己写的 inline `display` / `margin` / `transform`
    与 `data-codex-*` 标记，不再误伤 Demo 自身样式。
  - `doc.__codexIsolate` / `doc.__codexReisolate` 转发，避免 MutationObserver 持有旧闭包。
  - 舞台改用 flex 居中（原先 grid 会把超高内容的下半裁掉）。
  - 等比缩放 `FIT_INSET = 5`（容下 hover 虚线 4dp 偏移 + 1dp 线宽），
    仅当 `fitScale < 0.998` 时写 transform。
- Menu 预览保留 list 风格菜单卡片本体（`.menu`：208dp、0.6dp 描边、r_l2、
  card shadow、3 个菜单项），整体只放在预览模块，不在基础元素/变体里重复。
- `component-content-modules.css` 新增 `.component-install-preview*` 规则：
  去掉演示框 border / 背景 / padding 与状态标注，仅编排层，不改组件本体。
- 已验证（Playwright 探针）：14 页预览卡 top/bottom 均在卡片内居中、无裁切；
  search / switch / checkbox / empty-state / title-bar-secondary / toast / player
  多步推进状态与预期一致；Button 安装流完整走通；深浅色下预览卡背景统一 `--surface`；
  14 页 0 console error。
- **list 内容区本轮仍零改动。**

### 7.8 组件页内容区第 2 轮改造（2026-09-29 完成）

三条新增规则，后续所有组件页沿用，不再逐轮讨论：

1. **静置卡只读。** 基础元素与变体卡只展示「当前状态」，点击组件本体不推进状态；
   交互只保留在顶部预览模块。实现在 `isolateComponentFrame()` 的 `readOnly` 分支：
   捕获阶段吞掉 iframe 内的指针 / 键盘 / 触摸事件，但**不能**改用
   `pointer-events: none`，否则组件本体的 hover 虚线会一起失效。页面编排层自己的
   程序化 `activate` 走 `data-component-activating` 标记放行，只放行那一次。
   `activate` 为「切换」语义（例 Player 的 `is-pressed` 靠点击来回翻转）时传
   `activateOnce`，主题切换重新隔离只点一次，避免状态被翻回去。
2. **预览模块扁平化。** 一个预览模块只有一条样件时，大组卡本身就是那张卡，
   不再套第二层 200dp 卡片；当前状态收进卡头右侧的状态胶囊
   （`.component-card-header-aside` / `.component-preview-state`），不单独占一条
   底部信息带。将来一个预览模块里出现多条样件时，才按 list 卡片母版一张一条平铺。
3. **衍生本体归入基础元素。** 与本体同源、只是换结构或换尺寸的分组，一律并进
   「基础元素」，用卡头 tabs 分组；只有真实存在的状态差异才留在「变体」。

本轮结构变更（`src/main.jsx` 的 `componentModulePlan`）：

- **Button**：基础元素 = 4 组。Button 本体用 `groups[].subsets` 按 7 种结构分节
  （Text S / Text M / Text L / Icon + Text S / Icon + Text M / Icon S / Icon M，
  每节 7 种风格，共 49 张卡，V 序号跨分节连续）；ButtonLink 2 张、ProgressButton 3 张、
  ButtonFloating 1 张各成一组。变体 = 3 组（安装状态 10 张 / 按压 7 张 / 禁用 7 张）。
- **安装流**：`INSTALL_FLOW_SAMPLES` 用基础元素拼出 10 张静置卡
  （安装、等待、进度 0%、50%、100%、暂停 / 继续、安装中、打开、重试、更新），
  由 `InstallStateSample` 渲染，不走 iframe。用户拍板：**进度过程中点击暂停后，
  百分比数字位显示「继续」，语义就是暂停态**；Figma 没有独立的「继续」节点。
  按压 / 禁用两组用 `styleIndex + 1` 对齐 Demo 表格行（表格 row 含表头），
  按压卡传 `activateOnce: true`。
- **Switch / Checkbox**：基础元素只留默认态，禁用态移到「变体」模块。
- **Tabs**：基础元素 3 组 TextTab(4) / Segmented(3) / Chips(2)，**删除变体模块**。
- **Tag**：基础元素 2 组 纯文字(6) / Tag + Icon(3)，**删除变体模块**
  （Tag 没有独立的选中 / 禁用规格）。
- **AccessoryImage**：基础元素 3 组 应用(4) / 快应用(4) / IconWithBg(2)，**删除变体模块**。
- **System**：基础元素 2 组 Scrollbar(1) / ScrollOverlay(4)，**删除变体模块**。
- `ComponentGroupCard` 支持 `groups[].subsets`：组内再分节时标题复用 list 的
  `.list-subset-heading`，卡片网格沿用同一条 `.list-page-variant-grid` 轨道。
- `.component-module-card-body` 左右内距改为 0：大组卡 `.list-group-card` 本身已带
  24dp 内距，之前叠加导致内容行起点比卡头标题多缩进 24dp；现在两者 x 对齐。
- 编排层胶囊宽度自适应：`.list-page-mode-tabs` 按钮 `flex: 0 0 auto`、按内容撑开、
  放不下换行。list 母版的定宽胶囊会把「Button · 按钮本体」这类长分组名挤到重叠。
  作用域只在 `.component-content-modules` 内，list 内容区不受影响。

已验证（Playwright 探针，只验改动点）：

- 17 个组件页模块 / 分组结构遍历：Button 基础元素 7 分节 × 7 风格 = 49 张，
  变体 10 + 7 + 7；Tabs / Tag / AccessoryImage / System 只剩基础元素模块。
- 18 页静置卡只读：每页取前 3 张卡，`click` 后 iframe DOM 签名全部 `changed: false`。
- 预览模块可交互：Button 安装流、Search、Switch、Toast、Menu、Tabs、
  BottomNavigation、Player、Checkbox、PullToRefresh、EmptyState、
  BottomActionBar、TitleBarSecondary 均能推进到下一状态。
- 14 页预览 + 4 页深浅色截图复核：卡片背景统一 `--surface`，按钮预览内容行高度
  148dp 与 list 变体卡内容行一致。
- 全流程 0 console error。
- **list 内容区本轮仍零改动。**

### 7.9 组件页内容区第 3 轮（2026-09-29 完成）· 基础元素的真实结构

第 2 轮把「衍生本体 + 本体结构」全塞进一张大组卡：卡头 tabs 切 4 组、
卡内再用 `.list-subset-heading` 分 7 节。**这与 list 的结构不一致，本轮已纠正。**

对齐 list 的实测结构（模板级，不得再改）：

- `#foundation` = 1 个卡片网格 + **N 张并列大组卡**，一张卡 = 一个元件，
  kicker 连续 `ELEMENT · 01…0N`。list 是 4 张：AppCollection · M / S、
  ListItemApp · Page / Card、ListIteText · M / S、SectionTitleBar。
- 卡内表现同层级差异的两种合法方式：
  1. **卡头 tabs**（`.list-page-mode-tabs`，位置在标题下面）：例 SectionTitleBar 的 M / S；
  2. **卡内分节**（`.list-subset-heading` 平铺）：例 AppCollection 的 M / S。
- `#variants` = N 张并列大组卡，kicker `VARIANT · 01…0N`，
  同层级分组同样用卡头 tabs（例 ListItemApp Page 的应用 / 应用深色 / 小游戏）。

本轮结构变更（`src/main.jsx` 的 `componentModulePlan`，新增 `groupCard()` 编排助手）：

| 页面 | 基础元素现在的卡 |
|---|---|
| Button | 01 **Button · 按钮本体**（卡头 tabs = 7 种结构 Text S / Text M / Text L / Icon + Text S / Icon + Text M / Icon S / Icon M，每个 tab 内 7 种风格）；02 ButtonLink(2)；03 ProgressButton(3)；04 ButtonFloating(1) |
| Tag | 01 Tag · 标签本体(6)；02 TagWithIcon(3) |
| Tabs | 01 TextTab(4)；02 Segmented(3)；03 Chips(2) |
| System | 01 Scrollbar(1)；02 ScrollOverlay(4) |
| AccessoryImage | 01 AccessoryImage（卡头 tabs = 应用 / 快应用，各 4 档尺寸）；02 IconWithBackground(2) |
| Player / BottomNavigation | 单卡 + 卡头 tabs（S / M、Phone / Pad），与 SectionTitleBar 同构，保持不变 |

渲染层改动：

- `ComponentModule` 由「一个 module 一张卡」改为 **`module.cards[]` 渲染多张并列卡**；
  仍只有 `module.groups` 的旧 plan 走兼容分支（一张卡），行为不变。
- 卡网格改用 `.component-module-card-grid.is-single`：**一行一张大组卡**。
  原因是卡内变体卡固定 360dp，两张并排需 744dp，双列时大组卡只有约 372dp，
  内容会被裁掉；list 侧同样由 `.list-foundation-elements-grid` 的
  `minmax(360px, 1fr)` 保证 one named module per row。
- 变体卡名称改用 `module.cardTitle`（缺省回落模块名），
  使变体卡信息带显示「Button · 按钮本体」这类具体元件名。
- `.component-subset-stack` 与 `ComponentGroupCard` 的 subsets 分支保留（当前无 plan 使用），
  list 母版类零改动。

已验证（只验改动点）：

- 18 页结构遍历：Button 基础元素 = 4 张并列卡（本体卡 tabs 7）+ 变体 1 张；
  Tag 2 张；Tabs 3 张；System 2 张；AccessoryImage 2 张；其余页面结构不变。
- 卡头 tab 交互遍历（button / tabs / accessory-image / system / tag / player /
  bottom-navigation）：每个 tab 点击后卡片数、iframe `is-ready`、可见数全部正确，0 console error。
- 18 页静置卡只读回归：每页前 3 张卡点击后 iframe DOM 签名全部 `changed: false`。
- hover 虚线回归（switch / button / tabs）：`dashed 1px` + `outline-offset 4px` 正常。
- 深浅色比对：组件页大组卡 / 卡头 / 卡内背景与 #list 实测一致
  （dark 下均为 `--surface` = #1d211e）。
- `npm run build` 通过（build:tokens + vite build + copy）。
- **组件本体、基础元素 Demo 与 list 内容区本轮零改动，只改页面编排表与编排层渲染。**

### 7.10 组件页内容区第 5 轮（2026-09-29 完成）· ProgressButton 与预览对齐 + 白色态

问题：基础元素 ELEMENT · 03 ProgressButton 抓的是 Demo 里那枚大胶囊（`.demo-progress`），
与顶部交互预览模块的 M 进度按钮不是同一个东西；且只覆盖默认配色，遗漏了白色态。
本轮按预览纠正，并补上白色配色。

编排层改动（`src/main.jsx` 的 `componentModulePlan` + `src/component-content-modules.css`）：

- ELEMENT · 03 ProgressButton 卡改为**与预览同源的 M 样件**（`progressButtonItems()`
  复用 `INSTALL_FLOW_SAMPLES` 的 install 进度状态），不再抓 Demo `.demo-progress`。
- 卡头 tabs = **默认 / 白色**两套配色（即用户说的「切换按钮展示」），每个 tab 内 4 个状态：
  0% / 50% / 100% / 继续（暂停后百分比数字变「继续」）。
- 白色样件补一层深色承托 `.progress-button-surface.component-progress-inverse`
  （沿用预览模块已有的反白底 `#191919`，只加 8dp 内距）。原因：白色进度按钮是
  40% 白底 + 白字、为深色/蒙层底设计，直接放在浅色 `--surface` 上完全不可见。
- `ComponentVariantCard` 的 inspect 元数据：样件卡 `node` 显示「页面编排层 · … 样件」，
  不再显示 `Demo · undefined`。

已验证（只验改动点）：

- 默认态与白色态的尺寸/圆角/色值/字号与预览 `InstallButtonPreview` 的
  `ds-progress-button` 实测完全一致（66×32、radius 999px、同色值），卡内 iframe 数 = 0。
- 卡头 tab 点击后 `n=4 / ready=4 / visible=4`，active 正确，0 console error。
- 深色下白色承托底 = `#191919`、padding 8dp，白色按钮仍 `rgba(255,255,255,0.4)`，0 error。
- `npm run build` 通过。
- **组件本体、基础元素 Demo 与 list 内容区本轮零改动，只改页面编排表与编排层渲染。**

### 7.11 组件页内容区第 6 轮（2026-09-29 完成）· Tag 基础元素只留三色占位标签

问题：`ELEMENT · 01 Tag · 标签本体` 展示的是具体语意例句（编辑精选 / 本周飙升 /
50% 用户在用…），共 6 张，且同一颜色重复两张。基础元素只需要说明元件的结构与配色，
标签内部不必写具体语意。

本轮改动（只动 `src/main.jsx`）：

- 卡片改为 **3 张、一色一张**：权威标签（functional/blue）、时效标签（functional/vividred）、
  社交标签（functional/purple），文案统一为占位字段；卡头 note 同步改为
  「权威 / 时效 / 社交三色 · 纯文字 3 张，标签内用占位文案。」
- 占位文案在**编排层**替换：`cvItem()` 新增 `text` 字段，`isolateComponentFrame()`
  隔离出 Demo 元件后把可见文字改成占位字段（`ComponentVariantCard` 透传 `variant.text`）。
  这样卡片仍是 Demo 内原样组件本体 + 组件自己的 CSS（尺寸 / 圆角 / 三色 token 与 Demo 完全一致），
  占位只覆盖文字，组件源码、Demo 页面与 Android 资源（`lenovo_tag_*.xml`）保持原样。
- Inspector 元数据：带占位文案的卡在 node 里显示 `Demo · <selector> · 占位文案「…」`。

已验证（只验改动点）：

- Tag 基础元素 = ELEMENT · 01（3 张，权威 / 时效 / 社交）+ ELEMENT · 02 TagWithIcon（3 张，未改动）。
- 卡内三枚标签实测与 Demo 本体同一元素同类名同色值：
  `tag-demo-authority` rgba(13,114,255,.1) / rgb(13,114,255)、
  `tag-demo-timeliness` rgba(250,37,90,.1) / rgb(250,80,114)、
  `tag-demo-social` rgba(157,71,255,.1) / rgb(168,102,255)，radius 4dp、字号 10px。
  2026-10-26 按 Tag 规格统一为固定 18dp 高（此前记录的 20dp 作废）：站点 Demo、
  真机预览标签位（`.dp-detail-tag`）与 `lenovo_tag_*.xml` 全部改为 18dp，
  Android 侧引用基础变量 `size_18`。
- 深色下走组件自己的深色对（例权威标签 rgba(10,133,255,.14) / rgb(10,133,255)），卡片底色 `--surface`。
- hover 虚线仍是 `dashed 1px` + `outline-offset 4px`；18 页结构遍历 + 0 console error。
- `npm run build` 通过。
- **组件本体 / Demo（含 `scripts/build-tokens.mjs` 与 Android 资源）、list 内容区本轮零改动。**

### 7.12 组件页内容区第 7 轮（2026-09-29 完成）· Tabs 交互预览补成四种规格

问题：Tabs 页顶部「交互预览」只有一条样件（Text Tab / 4），而 Tabs 有四种同等级规格
（文本 / 图片 / 分段 / Chips）。用户给的两个选项是「补成 4 个」或「删掉预览、改在基础元素
里交互」；按既定规则（交互只放在顶部独立预览模块，基础元素 / 变体只展示当前状态）取前者。

本轮改动（只动 `src/main.jsx` 的页面编排层）：

- `componentPreviewPlan.tabs` 由单条 `steps` 改为 `entries` 四条，一条一张卡：
  `Text Tab`（4 项等分）、`Text Tab / Image`（首项图片槽位）、`Segmented Tab`（3 项分段）、
  `Chips Tab M`（横向 5 项）。Text 5 项 / 5+ 滚动、Segmented 2 / 4 项、Chips S 仍留在
  基础元素模块，不重复进预览。
- `ComponentPreviewModule` 改为「一条样件一张卡」：单条时仍是原来那张扁平卡
  （`component-preview-card-flat`，内容行 148dp），多条时按同一条卡母版平铺，
  kicker 依次 `PREVIEW · 01…04`，卡头右侧胶囊写该规格的当前状态。
  模块描述改由 `preview.description` 提供（单条页面文案不变）。
- 原 `ComponentPreviewCard`（`VariantCard` + 200dp 母版 + 底部信息带）与模块内联的扁平卡
  合并成同一个组件：预览模块里**每一张预览卡都是同一形态**，不会再出现
  「第一张扁平、后面几张母版」的混排，也修掉了 `entries.length > 1` 时第一张被渲染两遍的问题。
  该组件的 hooks / 隔离逻辑 / inspect 元数据与改动前逐字一致。

已验证（只验改动点）：

- Tabs 页 `#preview` = 4 张卡，kicker 01–04、标题、note、状态胶囊如字段定义；
  每张卡 1 个 iframe 且 `is-ready`，`component-module-card-body` 高度 = 148dp，0 console error。
- 四张卡隔离出的样件分别实测为 `.tabs-demo-specimen.tabs-demo-text`（Text / 4）、
  `.tabs-demo-text` + 1 个图片槽位（Image）、`.tabs-demo-segmented`（3 项）、
  `.tabs-demo-chips`（全部 / 智能对话 / 文生图 / 数字人 / 文生视频）。
- 在图片 Tab 卡内点击第 2 项，选中态由第 1 项切到第 2 项（before/after 实测），
  说明点击交互走的是 Demo 自身逻辑，页面层不额外放状态按钮。
- 深色下 4 张预览卡窗口内 `data-theme=dark`，卡片底色 `--surface`（#000）、
  卡头 `#1d211e`，0 console error；单条预览页（Button / Menu / Switch / Checkbox /
  Player）标题、kicker、状态胶囊、148dp 内容行、24dp 圆角与改动前一致。
- 18 页结构遍历：除 Tabs（preview 4 张）外，其余带预览的 14 个组件页仍是 preview 1 张，0 error。
- `npm run build` 通过（build:tokens + vite build + copy）。
- **组件本体 / Demo（含 `scripts/build-tokens.mjs` 与 Android 资源）、list 内容区、CSS 本轮零改动。**

### 7.13 组件页内容区第 8 轮（2026-09-29 完成）· 卡片组热搜榜去掉最后一条的分割线

问题：卡片组 →「热搜榜单卡」的内容区 10 行每条都画 1dp 分割线，最后一条下方也有一条，
落在卡片底部内距上方，看起来像悬空线。

本轮改动（只动 `src/styles.css` 一行规则，作用域 `.hot-search-content`）：

- 新增 `.hot-search-content .list-ite-text:last-child .list-ite-text-main::after { content: none; }`，
  分割线只保留在行与行之间；原 `.hot-search-content .list-ite-text-main::after` 规则与色值
  `var(--color-ui-basic-line-1)` 未改。

已验证（只验改动点）：

- 前 9 行 `::after` 仍为 `content: ""` / 1px / `rgba(0,0,0,.06)`，第 10 行 `content: none`，0 console error。
- 卡片截图逐像素比对：改动前后只有最后一条分割线那一行像素不同（y=441，242.0 → 254.8），
  其余 0–440 行完全一致，卡片底边描边未受影响。
- 深色模式下同样只剩行间分割线，卡片底色仍为 `rgba(255,255,255,.12)`。
- 卡片组四个 tab（重点内容突出卡 2 / 小编推荐 2 / 榜单卡组 1 / 热搜榜单卡 1）结构不变，0 error。
- 无新增 token 取值（只写 `content: none`），颜色仍来自 `--color-ui-basic-line-1`。
- **组件本体 / Demo（含 `scripts/build-tokens.mjs` 与 Android 资源）、list 内容区本轮零改动。**

待用户确认的遗留项：打包 Demo（`generated/packages/card-groups/demo`）里热搜榜每行
`border-radius: 0`、无 `.list-ite-text-main` 结构，即 Demo 本体行间本来没有分割线，
与规格文案「行不添加背景、分隔线或圆角」一致；组件页是按 ListIteText 行契约补的线。
本轮按用户点名的范围只去掉了最后一条，行间其余 9 条保留，是否要与 Demo 完全对齐待确认。

### 7.14 卡片组响应式展示规则（2026-09-29 起草，规则文档，非代码改动）

新增规则文档：`05-docs/card-groups-responsive-rule.md`（草案 v0.1，待拍板 6 项）。
依据用户口述的 5 条卡片组响应式规则整理，补了 token 对照、档位判定、可执行的计算模型、
参考机型核算表和侧滑行为细则。

关键结论（起草时的核算结果，均已写入文档）：

- 档位建议按**窗口可用宽度**判定（< 600 / 600–1080 / ≥ 1080），不用「竖屏 / 横屏」，
  折叠屏、分屏、自由窗口都能覆盖；分档后必须过最小宽度校验，不满足降一档。
- 计算模型：`cardW = (W_avail − n × gap − peek) / n`；`peek` 逐组取值。
  2026-10-20 修订：3 行组 Phone 20dp / Pad 27dp；内容卡片并列 = `screen_margin − gap`
  （Phone 8 / Pad 14）；排行卡 = 30% × 最小宽度（78.3dp，Phone 实露 75dp）。详见规则文档 §4.1。
- 实算：phone 412 以上全部达标；**360dp 参考机型上第 1、2、3 行会破最小宽度**
  （312 < 328、320 < 332、241.7 < 261），已给出 A/B/C/D 四种兜底方案，建议方案 C（phone 档单独定义最小值）。
- 与现有组件规格的三处冲突待确认：热搜最小宽度 210 vs 组件规格 261；3行组最小 332 vs 组件规格 328；
  单行组规则缺失。
- 本轮只写文档，**未改任何代码**；规则确认后再单独起一轮做原型 `#card-groups` 的露边 / 侧滑改造。

后续（同日）：规则已同步进卡片组设计资源包。`scripts/build-tokens.mjs` 的 card-groups spec 新增
`responsiveLayout` 字段，并新增渲染函数 `responsiveLayoutMarkdown()`；只在组件声明了该字段时输出，
其余组件资源包输出逐字不变（已核 button / list / tabs / tag 均无该节）。落地位置：
`generated/packages/card-groups/README.md` 新增「## 响应式展示规则（草案 v0.1 · 待确认）」、
`generated/packages/card-groups/IMPLEMENTATION.md` 新增「## 3.1 Responsive Layout Contract」、
`generated/packages/card-groups/spec.json` 新增 `responsiveLayout` 对象；zip 已随之重建。
packages 与 specs 均为构建产物（`.gitignore` 已忽略 `generated/`），源头改动只有 `scripts/build-tokens.mjs`。
该节当前标注为草案：设计确认待办项后，把 spec 里的 `status` 改为 `confirmed` 并清空 `open`，即可转为验收依据。

资源包内的响应式规则与组件本体无关：本轮未改 Demo HTML、Android layout / drawable / dimens，
也未改原型页面 `#card-groups` 的渲染。

### 7.15 Grid Tab 并入 Tab 组件页（2026-10-08 完成）

Grid Tab 是 Tab 的第五种同等级规格，**并入 `#tabs` 组件页**，不单独开页。
Figma 容器 `2866:59698`，Phone `2866:59634`（360×40）/ Pad `2866:59699`（800×40），
Element 默认 `2830:69707` / 按压 `2845:72581`。

- **并入方式（`src/main.jsx`）**：`componentPreviewPlan.tabs` 增加第 5 条 `cardTitle: "Grid Tab"`
  预览卡（单步：点击 Element 查看按压态）；`componentModulePlan.tabs` 的 `#foundation`
  增加 `ELEMENT · 04` 卡（两个 `cvGroup` 项同屏平铺）。
  未新增 `#grid-tab` 页面：`navGroups` / `componentNumbers` / `componentReferences` /
  `componentModulePlan["grid-tab"]` 均未添加。
- **基础元素同屏展示（不做卡头 tabs）**：`ELEMENT · 04` 的 `groups` 只有一组，两张变体卡
  上下排列在同一个网格里；通过 `groupCard(...)` 新增的 `extra` 参数传
  `{ variantGridClass: "grid-tab-variant-grid" }`，由 `src/component-content-modules.css`
  收成单列并让变体卡撑满整行（`grid-template-columns: minmax(0,1fr)`）。
- **原生尺寸展示（Pad 800dp 的关键修复）**：`cvItem` 新增第 8 参 `extra`；
  `isolateComponentFrame` 新增 `fitToStage`（默认 `true`）。两张 Grid Tab 变体卡都传
  `{ fitToStage: false }`，`fit()` 直接 return，不再按卡片宽度等比缩小。
  隔离层在 `fitToStage=false` 时改为 `overflow-x:auto` + `justify-content:safe center`
  + `padding-inline:5px`，本体放不下就在卡片内横向滚动。
  实测：Phone `offsetWidth 360 / transform none`，Pad `offsetWidth 800 / transform none`
  （此前是 `rectW 660 + matrix(0.825)`，即被缩放，Pad 宽度与高度都不是 800×40）。
- **按压态 = 单个 Element**：预览卡点击落在 Element 自身，`grid-tab-demo-element.is-pressed`
  只切换被点的那一个（默认 `ui-basic/text/1` + `weight/regular`；按压 `ui-basic/text/3` +
  `weight/bold`；Icon 用 `opacity .33` 表达按压，不换资源）。整条 bar 不联动。
- **每个 Element 只 1 个 Icon**：Demo Markup 每个 `.grid-tab-demo-element` 内只有一张
  `<img>`（`icons/figma/grid-tab/c46aa.svg`），实测 `iconsPerEl` 全为 1。
- **静置卡横向滚动**：只读卡原本无条件吞滚轮；现在先在 `event.target` 祖先里找
  `scrollWidth > clientWidth` 的横向滚动容器（兜底 `doc.scrollingElement`），找到就把滚轮
  转成横向滚动，找不到才 `preventDefault()`。保留 Phone「Element 跟随内容可左右滑动」语义。
- **间距变量**：容器左右内距用 `responsive/screen-margin`（Phone 16 / Pad 30）；
  Element 之间用 `responsive/list-item-padding`（Phone 8 / Pad 16，数值与 Figma
  `spacing/list_item_gap` 一致；Figma 变量列表未单独暴露 `list_item_padding` 绑定）。
  其余：`p/list-item/3`=14（2026-10-20 由 12dp 调整为 14dp，见 §7.20）、`h/m3`=40、
  `g/list-item/1`=4、`size/20`=20、圆角 `r/m1`=12。
  颜色 `ui-advanced/fill/list-item-card`、`ui-basic/text/1`、`ui-basic/text/3`。
- **构建产物**：`scripts/build-tokens.mjs` 的 `grid-tab` spec / `writeGridTabResources()` /
  独立 `grid-tab.zip` 与 `generated/packages/grid-tab/` 仍在（资源包交付不并入 `tabs`）；
  `componentDemoMarkup` 的 `grid-tab` 分支保留，`tabs` 分支复用同一份 Grid Tab 本体
  （`gridTabDemoCss` / `gridTabDemoScript` 在两个 id 下都注入）。
  图标 `icons/figma/grid-tab/{c46aa,debc9}.svg`。
- **已验证（只验改动点，未跑全量）**：headless Chrome 实测 Phone bar `gap 8 /
  padding-inline 16 / 5 个 Element / elW 104`、Pad bar `gap 16 / padding-inline 30 /
  elW 135`（`30 + 5×135 + 4×16 = 799`，等分填充正确）、两者 `transform none` 且
  原生 `offsetWidth 360 / 800`；预览卡点 Element 1 次仅第 2 项变 `is-pressed`、再点第 4 项
  第 2 项仍保持、再点第 2 项第 2 项复原；`#foundation` 卡头 04 张依次为
  `TextTab / Segmented / Chips / Grid Tab`；`#tabs` 0 console error。
- **风险 / 注意**：卡片内容区实测 670px（1440 视口），800dp 的 Pad 本体放不下，
  按原生尺寸展示时右侧会被卡片裁掉一部分、需要横向滚动才能看全（这是刻意取舍：
  等比缩小会让 40dp 高与 20dp Icon 与 Phone 不一致）。`spacing/list_item_padding`
  在 Figma 变量里没有独立绑定，按用户指令用作 Element 间距；圆角用 `r/m1`（12dp）
  替代未生成的 `radius/scale/l1`。工作区仍有上一轮「产品框架」的未提交改动，本轮未触碰。

### 7.16 Grid Tab 静置卡鼠标拖拽横滑 + 预览补 Chips Tab S（2026-10-08 完成）

用户反馈两点：基础元素里 Grid Tab 的 Phone 360dp 侧滑没了；预览模块缺 Chips Tab S
及其展开 / 收起交互。两处都只在 `src/main.jsx` 内改，未动 `scripts/build-tokens.mjs`。

- **只读卡新增 pointer 拖拽横滑（`isolateComponentFrame` 只读分支）**：此前只读卡把
  `pointerdown/move/up` 全吞掉，滚轮可滚但鼠标没有横向轴，导致 Phone 360dp 的
  Element 条拖不动。现在在只读分支里加 `horizontalScroller(start)` + 拖拽状态机：
  `pointerdown`（左键）记录起点与 `scrollLeft` 并 `preventDefault()`（拦掉 img 原生拖拽
  与文字选择），`pointermove` 超过 2px 阈值后同步 `scrollLeft = startLeft - (clientX - startX)`，
  `pointerup/pointercancel` 清空；全程仍 `stopPropagation + stopImmediatePropagation`，
  拖动不会顺手触发 Demo 选中态。`wheel` 处理器改为复用同一个 `horizontalScroller`。
- **`canScrollX` 必须带 overflow 约束**：候选要同时满足「`scrollWidth > clientWidth + 1`」
  且「computed `overflow-x ∈ {auto,scroll}`」。隔离层给 `html/body` 写了 `overflow-x` 相关规则，
  普通静置卡的 `html` 有约 8px 的 `scrollWidth - clientWidth` 差（卡片边框），若只看溢出量
  会让普通卡被拖动几像素，因此用 overflow 值过滤。
- **`pointermove` 用 `buttons === 0` 兜底**：鼠标在卡片外松开时收不到 `pointerup`，
  靠 `buttons === 0` 结束拖动，否则之后单纯的移动会被一直当成拖拽。
- **预览新增 Chips Tab S 卡（`componentPreviewPlan.tabs`）**：排在 Chips Tab M 与
  Grid Tab 之间，`selector` 指向 `.tabs-demo-card:nth-child(5) .tabs-demo-specimen`。
  **故意不给 `activate`**：不加 `activate` 才不会把 `is-expanded` 预翻成展开；点击右侧箭头
  由 Demo 自身脚本（`[data-tabs-demo-expand]`）处理，预览卡非只读、事件直达 Demo，
  收起 / 展开都能点。同时更新该分节注释与 `description`（「四种规格」→「五种规格（Chips 分 M / S）」）。
- **Chips Tab S Demo 交互本就存在**（`scripts/build-tokens.mjs` 的 `tabsDemoScript`）：
  `[data-tabs-demo-expand]` → `.tabs-demo-chips-s.is-expanded`，`min-height 42 → 76`、
  `flex-wrap nowrap → wrap`、箭头 `ic_chevron-down_outline.svg ↔ ic_chevron-up_outline.svg`，
  `data-component-source="815:78986"`。本轮只是补上预览入口，未改 Demo。
- **已验证（只验改动点，未跑全量；headless Chrome，1440 视口）**：
  - Grid Tab Phone bar 鼠标右→左拖 140px → `bar.scrollLeft 0 → 140`，`bodySL / rootSL` 均为 0
    （事件锁在 bar 上，整卡没被挪动）；修复前 `scrollLeft` 恒为 0。
  - 回归：普通静置卡拖动后 `elSL / bodySL / rootSL` 全为 0（TextTab `.is-scrollable`、Chips M）。
  - 预览卡标题顺序 `Text Tab / Text Tab · Image / Segmented Tab / Chips Tab M / Chips Tab S / Grid Tab`；
    点箭头 → 收起 `is-expanded false / aria-expanded false / min-height 42px / nowrap /
    ic_chevron-down_outline.svg / 5 chips`；展开 `true / true / 76px / wrap / ic_chevron-up_outline.svg`；
    再点回收起。`#tabs` 0 console error。
  - Grid Tab 按压态复测仍好：点第 2 个 Element 只第 2 项变 `is-pressed`，`iconsPerEl` 全为 1。
- **风险 / 注意**：Phone bar 在基础元素卡内原生 360dp（`iframe` 内横向滚动）；
  Pad 800dp 因卡片内容区约 670px 放不下，靠隔离层 `overflow-x:auto`（`fitToStage:false`）
  在卡内横滑查看，拖 Pad 卡实际滚的是 iframe body（查看溢出，非元素交互），符合「Pad 不支持互动」。
  预览卡内 Grid Tab Phone bar 受预览卡宽度（约 322px）夹持、非原生 360dp，属既定取舍。

### 7.17 Tab 四类规格拆分交付包 + Grid Tab 规则 / 布局修复（2026-10-08 完成）

用户要求把 Tab 里的 TextTab、Segmented、Chips、Grid Tab 分别打成 4 个交付 ZIP（含变体与交互，
沿用既有拆包逻辑），并追问 grid-tab 包内规则写清楚没有。改动都在
`scripts/build-tokens.mjs`，未动 `src/`。

- **新增 3 个包规格**：`componentPackages` 里在既有 `tabs` 规格之后插入
  `tabs-text`（Text Tab /4 · /5 · /5+ Scroll · Image）、`tabs-segmented`（Segmented /2 · /3 · /4）、
  `tabs-chips`（Chips Tab M · Chips Tab S Responsive）；Grid Tab 复用既有 `grid-tab` 包。
  原合一 `tabs` 规格保留不动，只新增 zip，不改变既有包内容。
- **Demo 按包 id 分流**：`tabsDemoCss` / `tabsDemoScript` 的启用条件从 `id === "tabs"`
  扩到 4 个 id；默认选中态按 id 给（`tabs-text`→`text-4`、`tabs-segmented`→`segmented-2`、
  `tabs-chips`→`chips`）；卡片列表按 id 只渲染本族（TextTab + 图片 Tab / Segmented /
  Chips M + S）。`componentDemoMarkup` 的 tabs/grid-tab 分支放开到 5 个 id，
  仅 `tabs` 保留内嵌 Grid Tab 本体，3 个新子包只出各自 tabs stage。
- **grid-tab 规则修正（spec.json / README / IMPLEMENTATION 同源）**：
  - Phone 端补上滚动容器：`writeGridTabResources` 的 `strip()` 新增 `scroll` 参数，
    Phone 端改为 `HorizontalScrollView`（`layout_width 360dp` + `clipToPadding=false` +
    `paddingStart/End = spacing_screen_margin_phone` + `scrollbars=none`）包住
    `wrap_content` 内层 LinearLayout；Pad 端仍是 `LinearLayout match_parent`。
    此前规则写了「可左右滑动」但 layout 没有滚动容器，超出 360dp 会被裁切。
  - 规则措辞收紧：「两端间距」改为明确的「Phone / Pad 两端容器左右内距 + Element 间距」
    并加「不得写死数值」；按压态补上「android/components 第 5 个 Element 是静态样件，
    运行时由 state_pressed / 触摸态驱动」。
  - Demo 按压态改为真实换资源：点 Element 切 `is-pressed` 同时把 `<img>` 从
    `c46aa.svg` 换成 `debc9.svg`，松开切回；删掉原先用 `opacity .33` 伪造按压的 CSS。
- **已验证（只验改动点，未跑全量）**：`npm run build:tokens` 通过；headless Chrome 渲染 4 个
  包 demo 的 DOM —— `tabs-text` 只有 TextTab + 图片 Tab 卡（无 grid 元素）、
  `tabs-segmented` 只有 Segmented 卡、`tabs-chips` 只有 Chips M / S 卡且展开按钮在位、
  `grid-tab` 出 phone/pad 两条 bar 与按压。逐个 `unzip -l` 核对包内含
  `demo/index.html` / `spec.json` / `IMPLEMENTATION.md` / `android/components/*.xml` 与图标；
  4 个 zip `unzip -t` 全 OK。基础变量实测对得上（`h_m3`40 / `r_m1`12 / `p_list_item_3`12 /
  `g_list_item_1`4 / `size_20`20 / screen-margin 16·30 / list-item-padding 8·16）。
- **交付落盘**：`tabs-text.zip` / `tabs-segmented.zip` / `tabs-chips.zip` / `grid-tab.zip`
  已拷到桌面 `/Users/hangy/Desktop/` 与既有交付目录 `/Users/hangy/Desktop/lenovo-design-system/`。
- **风险 / 注意**：3 个子包内联的是同一份通用 tabs demo CSS/JS，含未用到的死分支，仅体积略大；
  Android 侧按压仍是「默认 / 按压两套资源 + 静态样件」，未生成 `state_pressed` selector，
  接入即成按压效果需再补 selector drawable；Phone 端滚动条设为 `scrollbars=none`（标签栏惯例）。

### 7.18 飞书妙搭线上站点更新（2026-10-08 完成）

用户追问飞书妙搭链接（`https://fcw63oyllq.feishuapp.com/app/app_17f2dkv1ge0/#card-groups`）是否更新。
排查结论：**此前从未执行过妙搭发布**，线上仍是更早的构建（`index-CXHQMSap.js`，410 KB，搜不到 Grid Tab），
与本地最新源码/构建不一致；仓库内也没有记录该链接或 app_id（发布一直靠对话手工执行）。

- **授权**：妙搭应用属个人资产，必须 `--as user`；当时 lark-cli user 令牌已过期
  （refresh token 2026-10-07 到期）。走 device flow 重新授权（`--domain apps`，拿到 `spark:app:read/write`）。
- **发布**：`npm run build` 重建 `prototype/lenovo-design-system/dist`，再执行
  `lark-cli apps +html-publish --app-id app_17f2dkv1ge0 --path dist --as user`，返回 `ok: true`。
- **验证**：发布后线上资源 hash 换为 `index-ByvPKaV6.js` / `index-BS29_76O.css`；
  下载线上 bundle 与本地 `dist` 同文件 `cmp` 结果 IDENTICAL（字节一致）。
- **风险**：本次覆盖了原线上版本，旧构建未留存，不可回退；刷新页面需强制刷新清缓存。

### 7.19 Grid Tab 适配规范改为「按容量判定」+ 适配规范文档（2026-10-09 完成）

用户指出「展示数量 / 横滑」规则不该写死个数（pad 竖屏 6 个、pad 横屏 9 个这类说法），
要求按严谨定义写出来，并把适配规范落成 MD 文档。改动都在
`scripts/build-tokens.mjs` 的 `grid-tab` 规格内，未动 `src/`，未动其他组件。

- **rules 文本重写（5 条 → 8 条）**：核心从「按机型写死个数」改为「按容器可用宽度算容量」：
  元素数量 n 由业务数据决定（XML 里 5 个仅是样件）；单个 Element 一律 `wrap_content`；
  容量 `n_max = floor((W + gap) / (w + gap))`，其中 `W = 容器宽度 − 2 × screen_margin`、
  `w = p/list-item/3 × 2 + size/20 + g/list-item/1 + 文字宽`，按运行时实测宽度计算，不得按机型 /
  方向 / 资源目录写死个数；`n ≤ n_max` 时 Phone 自然宽度左对齐、Pad 等分填充，
  `n > n_max` 时两端都转自然宽度 + 横滑并保留 next-peek；交互边界明确为 Phone 支持点击
  （有按压态）与横滑、Pad 不响应点击但溢出时同样可横滑。
- **布局修正**：Phone 滚动容器宽度 `360dp` → `match_parent`（不再把参考机型宽度当规格，
  与其它组件一致）；Element 文字补 `android:singleLine="true"` + `android:ellipsize="end"`，
  避免超长功能名撑破整条。`componentSpec.description` 同步更新。
- **新增文档**：`05-docs/grid-tab-adaptation-rule.md`（v0.1，134 行），含 Token 对照、计算模型、
  参考机型核算表（360 / 412 / 800 / 1024 / 1280 × 4/5/6 字标签）、两端行为细则、文字溢出约束、
  与 Android 交付物的对应、6 条待确认项。另拷到桌面 `/Users/hangy/Desktop/`。
- **已验证（只验改动点，未跑全量）**：`npm run check`（build:tokens + audit:base）通过，
  base contract OK（10 XML sources / 111 non-color / 99 Light / 99 Dark）；`git diff` 只含
  `build-tokens.mjs` 的 rules 文本、description、Element`singleLine`、phone 容器宽度四处，
  无越界改动；生成的 `lenovo_grid_tab_phone.xml` 已无 `360dp`、两份 XML 均含 `singleLine`；
  zip 与桌面 `grid-tab.zip` 已同步刷新。
- **妙搭站点已同步**：`npm run build` + `lark-cli apps +html-publish --app-id app_17f2dkv1ge0
  --path dist --as user` 返回 `ok: true`；线上 `generated/packages/grid-tab/spec.json` 已为 8 条新
  rules（curl 核对），线上 zip 为 29811 字节（与本地 29812 一致）。
- **待确认（见文档 §8）**：按压 selector 未生成；字重无法用 selector 表达；next-peek 取值；
  Pad 少量项过度拉伸；元素数量上限；预览仍是 360 / 800 参考机型静态样件。

### 7.20 组合规范间距规则补充 + 网站变量表对齐 Figma（2026-10-16 完成）

用户要求检查「组合规范」里标题与卡片组 / 标题与列表组的组合间距用了哪些变量，按 Figma 组合样件的
两处标注补成规则，并把网站变量表对齐 Figma 变量，最后同步发布到妙搭。

- **规则（新增 `05-docs/combination-spacing-rule.md` v1.0）**：标题与组内容间距 0；卡片组顶部动态
   padding 用 `responsive/list_item_padding`（Phone 8dp / Pad 16dp）；卡片内容本身上下 padding 用
   `spacing/p_list_item_2`（8dp）。此前只存在于 Figma 标注，仓库文档未收录。
- **本地网站（Vite dev :4173，源为 `src/main.jsx` 的基础变量页）**：这不是 Figma，也不是飞书，
   用户口中的「网站的变量」= 本地站点的 间距 / Responsive / Sizing / Width / Height & Radius 页。
- **网站变量表（`src/main.jsx` 改动点）**：`p/list_item_3` 12→14；补 `p/list_item_5`(18dp)、
   `p/button/m1·m2·l1`(6·12·16dp)、`size/14·18·22·26`；新增 `spacing/app_item_padding` 8/14；
   `app_group_padding` Phone 12→14；AppCollection M/S 规格 padding 说明由写死 8dp 改为动态 8/14。
   至此五张变量表与 Figma 变量集合逐项一致（spacing 14 / responsive 9 / sizing 12 / width 3 /
   height-radius 17）。
- **已验证（只验改动点，未跑全量）**：`npm run check` 通过（Generated 676 tokens；base contract OK，
   10 XML sources / 113 non-color / 99 Light / 99 Dark）；`curl localhost:4173/src/main.jsx` 能看到
   新值，dev server 已热更新。
- **误发布的飞书站点**：本轮一度误以为「网站」是妙搭，执行过
   `lark-cli apps +html-publish --app-id app_17f2dkv1ge0 --path dist --as user`（`ok: true`，
   覆盖为当时的 `index-xKGfL_Qy.js`）。这是多余动作；`dist` 现已重建为 `index-Cd9SNRGQ.js`，
   飞书线上比本地少一版（缺 `p/button/*`），如需一致再补发布一次即可。
- **风险**：飞书线上被覆盖过一版，旧构建未留存；本地站点刷新页面即可看到新值。

### 7.21 卡片组素材换成 Apple 官方真实素材（2026-10-19 完成）

用户要求「卡片封面也改用 Apple 的真实素材」。`public/card-groups/` 的 4 张封面与 6 张卡内图标此前是随
基线入库的第三方图（游戏宣传画 / 活动主视觉 / 抽象插画 / 各家应用图标），仓库查不到来源，本轮全部替换。

- **做法**：新增 `scripts/build-card-group-media.py` 素材整备脚本。封面 = 应用在商店里的手机截图按序横向
  拼接后整体裁到卡面尺寸；图标 = `itunes.apple.com/lookup` 的 `artworkUrl512`。输出文件名与像素尺寸
  与原文件逐一相同，`src/main.jsx:1781-1809` 与 `src/device-preview.jsx:83-86` 都按固定文件名引用，
  页面与组件零代码改动。
- **来源记录**：新增 `public/card-groups/SOURCES.md`，逐文件列出 Apple appId 与原始图片 URL。
- **本轮取用**：immersive-bg ← 三角洲行动 3 张截图（1920×1080）；regular-bg ← 爱奇艺 3 张（1170×650）；
  editor-single-bg ← MIX滤镜大师 3 张（736×414）；editor-multi-bg ← Colorful Widget 2 张（736×712）；
  immersive-app ← 三角洲行动（512×512）；regular-app ← 爱奇艺（480×468）；editor-app-1~4 ← 淘宝特价版 /
  京东特价版 / 天天基金 / Colorful Widget。卡内图标与封面同源，同一张卡不再出现「封面一个应用、图标另一个」。
- **联动**：`npm run build:card-gradients` 重跑（immersive / editor-multi 换图后主色变了，immersive 现采样
  到 rgb(58,54,38)）。
- **已验证（只验改动点，未跑全量）**：#card-groups 的重点内容突出卡与小编推荐两组、真机预览 featured 屏
  （phone）截图核对：暗色蒙层下文字可读、卡内图标圆角正常、四张封面清晰；`git diff --stat` 确认只动了
  这 10 个 png（外加新增脚本与 SOURCES.md），未误伤其他模块。
- **风险**：图标与截图版权归各开发者，仅作 demo 指示性展示，不得当作自有品牌或暗示背书；Apple lookup
  查不到会直接报错、不静默跳过。素材是运行时静态文件，换图后依赖 `generated/` 的产物需重建。

### 7.22 真机预览状态栏 / Home Indicator 改用 Figma 官方素材（2026-10-19 完成）

用户指出真机预览的系统顶部 Status Bar 与底部 Home Indicator「不对」，要求以 Figma node 1191:114565
的 Status Bar / Home Indicator 为准，保证真机真实性。

- **权威来源**：Figma 文件 JakQ1Sd8r5p7GmDxsX2CyR 的 SECTION「Status Bar/Home Indicator」
  （1191:114565），内含两个 symbol：Status Bar（187:12513，360 × 30）与 HomeIndicator
  （848:155138，360 × 16）。
- **Status Bar**：外层 padding 8 / 20 / 4 + space-between；左侧时间 12.233px / 行高 17.476px、
  墨色 ui_basic/text/2；右侧图标组 43.689 宽、gap 0.874，三个图标各 13.9806 见方，
  顺序 wifi / cellular / 竖向 battery。站点此前是 CSS 手画的 4 根信号柱 + 3 段描边 wifi +
  横向电池，本轮换成该组件的官方导出 SVG：
  - 新增 `public/icons/figma/status-bar/ic_wifi_filled.svg`、`ic_cellular_filled.svg`、
    `ic_battery_vertical_filled.svg`（去掉导出里的 preserveAspectRatio / overflow / fill-opacity
    字面量，透明度改由 CSS 的颜色 token 控制）。
  - `src/shell-components.jsx` 的 ShellStatusBar：三组手画 DOM → 三个
    `<i class="system-demo-status-icon">` + 内联 `--icon-url`（与底部导航图标同一套 mask 写法）。
  - `src/shell-components.css` 的 status-bar 段：手机 padding-inline 由 14 改为 20（pad 画板仍走 30），
    墨色由 text-1 改为 text-2，删掉 signal / wifi / battery 三组手画规则。
- **Home Indicator**（848:155138）：容器 16 高、横条 72 × 4、圆角 full、fill ui_basic/text/3、
  距底 4、backdrop-blur 10px。几何原本已与 Figma 一致，本轮只补上 `backdrop-filter: blur(10px)`。
- **重建**：`npm run build:preview`（59 个产物），静态整屏页已带上新状态栏。
- **已验证（只验改动点，未跑全量）**：`/tmp/pngprobe.py` 像素探针比对真机预览 2x 截图与 Figma 1x
  快照 —— 时间列 21..43 vs 20..45、wifi 296.5..309 vs 296..310、cellular 313..323.5 vs 312..323、
  battery 330..335.5 vs 330..335、墨行 11..22.5 vs 11..22；Home Indicator 横条 rows 8..11.5 /
  cols 144..215.5（宽 72）与 Figma 完全一致。暗色 / 亮色、phone / pad 画板均截图核对。
- **未同步**：`scripts/build-tokens.mjs` 里同源的 home indicator 两行仍无 blur，组件页内 4 个交付包
  因此不变。若要让组件页与真机预览完全同源，需改那两行并重跑 `npm run build:tokens`。
- **风险**：状态栏图标是各厂商商标，仅作指示性展示；真机预览尺寸（360 × 30 / 360 × 16）与
  `src/component-registry.js` 变体登记未动，只改画法。

### 7.23 真机预览卡片组封面改用本机 banner 素材库（2026-10-19 完成）

用户口径：真机预览里的卡片组封面此前用的是 Apple 商店截图拼接（「详情页截图」类素材），不符合
banner 卡片组的封面形态；封面一律取本机素材库 `/Users/hangy/Pictures/banner`，其中的
`游戏封面/` 只出现在游戏频道，`常规/` 用于其余频道。

- **素材整备**：新增 `scripts/build-banner-media.py`。输入 `~/Pictures/banner/{游戏封面,常规}`
  （`--src` 可换根目录），16:9 居中裁切 → 1280×720、JPEG q82（渐进、优化），透明通道压白底、
  按 EXIF 转正；输出 `public/banner/game-NN.jpg` / `regular-NN.jpg`（59 张，6.0 MB），
  同时生成 `public/banner/SOURCES.md`（逐文件原始文件名与像素）与 `src/banner-covers.js`
  （封面清单，头部注明生成物勿手改）。编号按素材库内文件名字典序，站点侧只按序号取，
  中文文件名不进仓库。宽高与质量只在脚本里声明，UI 代码不出现像素。
- **页面改动**（`src/device-preview.jsx`，只动封面取数）：删掉 `COVER` 表与 `coverFor`（Apple
  商店截图优先那一段），改为 `bannerCover(channel, seed)` —— 按频道分池、种子是「本带取数起点 +
  卡序」，同一条带内相邻封面不撞、相邻带也不会又从头来；四种卡片组（重点突出卡 / 常规卡 /
  小编推荐单卡与多卡）统一走 `cover(index)`。频道判定在 `DeviceScreen` 里按 `screen.nav` 得出：
  游戏频道 → `game`；秒玩被 `tabBands` 换掉的 Tab（快应用）→ `regular`，未换的那个 Tab
  （小游戏）→ `game`；其余屏一律 `regular`，游戏封面不在别处出现。
- **已验证（只验改动点，未跑全量）**：用探针脚本逐屏读 `img.card-group-cover` 的 src ——
  game（精品 / 新游）、秒玩小游戏 Tab、game pad 横屏：只有 `/banner/game-*`；featured（phone / pad）、
  学习两个 Tab、秒玩快应用 Tab：只有 `/banner/regular-*`。59 个封面文件与清单逐一对应、无缺失无重复；
  `npm run build:preview` 重出 59 个产物无报错，静态整屏页已引用 `/banner/*.jpg`；featured 与 game
  的 phone 屏截图核对：封面为 banner 库插画 / 游戏主视觉，暗色蒙层下文字可读。
- **未动**：组件页 `#card-groups` 的卡面仍走 `public/card-groups`（Apple 官方素材），不在本轮范围；
  探索屏整屏是嵌入的 band demo，它的卡片组封面来自 `band-demo/src/assets/cards/专题封面` 与
  `游戏背景` —— 与本机 banner 库是同一份素材（常规 43 张逐一对应，游戏 16 张完全一致），无需改。
- **风险**：`public/banner`（6.0 MB）尚未入 git，真机预览这套文件整体也未提交；封面是第三方插画与
  游戏宣传图，仅作 demo 指示性展示，不得当作自有品牌或暗示背书；16:9 是四种卡面（1.5~2.2）的折中档，
  个别素材居中裁切会切到主体，换序号即可，无需改代码。

### 7.24 真机预览应用池改为大牌优先排序（2026-10-20 完成）

用户指出真机预览的应用图标偏小众，要求优先展示大牌、下载量高、认知度高的应用。

- **排序数据**：新增 `scripts/app-popularity.mjs`，维护 60 个品牌搜索词与三级认知度
  （tier 1 超级应用 12 条 / tier 2 国民级 24 条 / tier 3 主流知名 24 条）。Apple 商店 API
  没有下载量字段，实际排序规则是「人工分层优先，同层按 `userRatingCount`（评分人数，下载量的
  可用代理）降序」，清单外应用按评分人数排在后面补位。
- **取数改动**（`scripts/fetch-app-assets.mjs`）：`--kind apps` 时把 60 个品牌词并入搜索词，
  按应用名去副标题后做「完全同名 → 前缀 → 包含」三级匹配，避免别名误配；最终仍取 52 条，
  应用池不再随机洗牌。记录里新增 `tier` 字段，供预览层判断榜首窗口。游戏池（`--kind games`）
  的搜索词与随机逻辑未动。
- **展示改动**（`src/device-preview.jsx`）：应用池按榜单连续取（步长 1），每屏第一条应用带从
  池首（榜首）起取，后续带顺延，因此首屏第一眼与整排图标都是大牌；游戏池仍用互质步长打散。
  同一屏内仍不重复应用。
- **已验证（只验改动点，未跑全量）**：重新取数 52 条，tier 1/2/3 全部命中（本轮 59/60 个品牌词
  有结果，1 个因 Apple 429 限流跳过）；`node scripts/build-device-preview-data.mjs` 与
  `npm run build:preview` 成功；`npm run audit:preview` 为 `ok: true`（20 屏 / 3 画板 / 0 error）。
  截图核对：装机必备首排美团 / 支付宝 / 微博 / 京东，精选首屏微博 + 京东 / 爱奇艺 / 优酷 / 剪映 /
  腾讯视频，排行与秒玩同样为大牌，详情页固定抖音；未再出现老黄历、Fomz、纸条星球等长尾应用。
- **风险**：品牌分层是人工维护的清单，新增品牌需改 `app-popularity.mjs`；Apple 搜索受 429 限流时
  个别品牌词可能本轮缺失，重跑即可。图标与文案是各开发者商标与官方商店内容，仅作指示性展示。

### 7.25 真机预览排行 / 分类三问修复（2026-10-20 完成）

用户报三条：①二级导航的排行 / 分类切 Tab 后数据不变；②这两屏的顶栏与底部导航不是精选频道那套壳层，
看不到渐变的 `ScrollOverlay-Top-to-Bottom`；③排行内容区的行不是设计稿的 ListItemAppPage Element。

- **改了什么**（6 处，均为屏数据 / 渲染层，未动 CSS 与壳层组件）：
  1. `src/screens/bands.js`：新增 `GAME_CATEGORY_NAMES`（Apple 游戏 genres 按频次排序）与文末
     `SEGMENTED_TABS`（ranking / category 各两套二级 Tab 内容带）。
  2. `src/screens/index.js`：ranking / category 两屏挂上 `segmentedTabBands`，并补 `scrollUnderChrome: true`。
  3. `src/layout-rules.js` `validateScreen`：把 `segmentedTabBands` 的每条带并入 `groups`，槽位白名单照旧校验。
  4. `src/device-preview.jsx`：`sourceBands` 改为二级优先；`screenSeed` / `planBands` 依赖 / 滚动回顶 /
     `measureEdge` / `measureInsets` / 进入动效 `viewKey` 全部纳入 `segTab`。
  5. `scripts/audit-device-preview.mjs`：数据池检查覆盖 `bands + tabBands + segmentedTabBands`，
     `usedTypes` 同步纳入。
  6. 文档：`05-docs/device-preview-plan.md` 新增 §17。
- **怎么验证的（只验改动点，未跑全量）**：`npm run audit:preview` → `ok: true`（21 屏 / 3 画板 / 0 error / 0 warning）。
  CDP 探针读真实 DOM：ranking Phone 点「游戏榜」后 19 行由抖音 / 高德 / 小红书 / 微信 →
  无畏契约 / 心动小镇 / 块块爱旅行 / 飞机大厨；category Phone 点「游戏」后宫格 12 张由抖音 / 高德 / 小红书 →
  开心消消乐 / 王者荣耀 / 洋果子店，筛选条由 智能生成 / 视频播放… → 模拟 / 休闲 / 娱乐 / 动作 / 益智解谜；
  两屏 `data-scroll-under-chrome="true"`，顶部 overlay 档位 `system-demo-overlay-l`（Phone）/ `m`（Pad），
  滚动后 `--dp-top-fade: 1`、起点为 0。
- **问题 ③ 的结论**：Figma node `3198:79074` 与站点探针逐项相同 —— 行 80dp、图标 56dp 四周 12、
  文案与分割线同起 x=80、线 0.6dp（`--android-stroke-width`）、色 `ui-basic/line/1`（rgba(0,0,0,.06)）；
  组件页 `#list` 的 6 个 Page 行与真机预览同值，未见偏差。
- **风险**：新增内容带只复用既有字段，未扩 `BAND_FIELDS`；`bands.js` 的 `categoryRail` 仍标 `frame: "pad"`，
  与 Figma Phone 分类稿的左轨不一致，不属本轮三问，待另行确认；`device-preview.css` 里被 `styles.css`
  覆盖的分隔线规则仍是死代码，本轮未动。

### 7.26 游戏频道 Tab 停留本屏 + Segmented Tab / DividerInRow 间距（2026-10-20 完成）

用户报三条：①点游戏频道的「分类」「排行」会跳到首页那套屏；②Segmented Tab 上下 padding 应为
`p_list_item_2`（8dp），现在为 0；③`ListItemAppPage` Element 的 `DividerInRow` 右端应留一个
`list_item_gap`。另要求改完同步到本地网站变量。

- **改了什么**（4 处）：
  1. `src/screens/index.js` `SHELL_TAB_TARGETS.game`：`["game","game","ranking","category"]`
     → `["game","game","game","game"]`，四个一级 Tab 都在本屏换内容，底部导航始终在「游戏」。
  2. `src/screens/bands.js`：抽出 `GAME_RANKING_BANDS` / `GAME_CATEGORY_BANDS`，`CHANNEL_TABS.game`
     与 `SEGMENTED_TABS.ranking|category` 共用同一份；未扩 `BAND_FIELDS`。
  3. `src/device-preview.css`：`.tabs-demo-segmented` 补 `padding-block: var(--android-p-list-item-2)`；
     新增 `.dp-frame-pad` 作用域的 DividerInRow 右端覆盖（`list_item_gap_pad` 16dp）。
  4. `src/styles.css`：`.list-item-app-specimen.is-page::after` 右端 `right: 0` →
     `right: var(--android-spacing-list-item-gap-phone, 8px)`。
- **怎么验证的（只验改动点）**：`npm run audit:preview` → `ok: true`（21 屏 / 3 画板 / 0 error / 0 warning）。
  CDP 探针读真实 DOM：游戏频道 Phone 点「排行」→ `screen` 仍 `game`、activeTab 2、底部导航仍 `games`、
  19 行（首条 QQ飞车）；点「分类」→ `game`、activeTab 3、12 张宫格、标题「全部」；点「新游」→「今日新游」；
  切回「精品」→「大家都在玩」。所有相关屏 Segmented Tab `padT = padB = 8px`（Phone 左右 14 / Pad 30）。
  分割线：ranking/category Phone `right 8px`、Pad `right 16px`，左端 `80px`、线宽 `0.59375px`；
  `ranking-three` 仍 `12px` 未被误伤；组件页 `#list` Page 样件同为 `right 8px / left 80px`。
- **网站变量同步**：`spacing/list_item_gap` 已在网站基础元素表与 `tokens/variables` 各文件中登记为
  Phone 8 / Pad 16，`p/list_item_2` 为 8dp，与实现一致，本轮无需新增变量。
- **风险**：`styles.css` 那条是全局胜出规则，组件页 `#list` 的 Page 样件也一并右收 8dp（原画到边）；
  这与 Figma 全部形态一致，故保留。若只想改真机预览，需把该条移进 `device-preview.css` 作用域。

### 7.27 游戏频道「排行」补三档榜单 Segmented Tab（2026-10-20 完成）

用户报两条：①游戏频道的「排行」缺 Segmented Tab，要 3 等分，档位是畅销榜 / 热门榜 / 飙升榜；
②游戏频道的「排行」「分类」内容页要与首页的排行 / 分类一样。

- 改了什么（2 处代码 + 1 处条数）：
  1. src/screens/index.js 游戏屏 shell 增加 segmentedTab：items 畅销榜/热门榜/飙升榜、active 0、tabs [2]；
     tabs 是新字段，声明「只在序号 2（排行）这个一级 Tab 下显示二级 Tab」。
  2. src/device-preview.jsx：解析 segmentedTab（含 tabs 过滤）并引入 segTabKey（不显示时按 0），
     改写二级 Tab 渲染条件、取数种子、useMemo 依赖与顶部 ScrollOverlay 档位计数共 5 处；
     不新增组件、不进 BAND_FIELDS、未扩屏数据校验。
  3. src/screens/bands.js 的 GAME_RANKING_BANDS：Pad 条数 18 改 20（游戏池满池），Phone 仍 19 与首页一致。
- 怎么验证的（只验改动点）：npm run audit:preview 里 game / ranking / category 三屏 0 error
  （21 屏 / 3 画板；另有 6 条报错全部落在 search 屏，是并行改动留下的字段未进白名单，与本轮无关，未动）。
  CDP 探针 Phone：精品无二级 Tab / 15 行；排行 activeTab = 排行、seg = 畅销榜·热门榜·飙升榜、19 行、
  overlay = system-demo-overlay-l；三榜首条各不相同且来回切换稳定；分类无二级 Tab；
  Segmented Tab padding-block = 8px（p_list_item_2）、padding-inline Phone 14 / Pad 30；
  DividerInRow Phone right 8px / Pad right 16px、left 80px。Pad 排行 20 行、同为 3 档榜单。
- 网站变量同步：本轮未新增任何 token（Segmented Tab 的 p_list_item_2 与 list_item_gap 第 6 轮已登记）。
- 风险：三档榜单名来自用户口述，Figma 稿里没有；游戏池仅 20 条，Pad 排行最多 20 行（首页 Pad 是 27 行），
  条数受池限制无法与首页完全一致。

### 7.28 游戏「排行」与首页排行同宽（2026-10-20 完成）

用户报：首页排行的列表页与游戏排行的列表页看起来不一样，首页是对的，游戏的排行 list 宽度不对。

- 根因：整宽行列表的横向内距由一条按屏 id 的规则分档 ——
  `.dp-frame[data-screen="ranking"] .dp-band > .dp-app-rows` 走 app_grid_padding（Phone 4 / Pad 18），
  其余屏走 screen_margin（Phone 16 / Pad 30）。游戏频道屏 id 是 `game`，命中后者，
  于是同一份 GAME_RANKING_BANDS 在两处分别是 328 / 352（Phone）与 519 / 764（Pad）。
  实测 home 排行行宽 352（margin-inline 4）、游戏排行 328（margin-inline 16）。
- 改了什么（1 处，只加 CSS）：src/device-preview.css 增补两条 `[data-screen="game"]` 规则，
  让排行整宽行改用同一套 app_grid_padding；选择器同时限定 `[data-mode="page"]` 与 `:not(.dp-category)`，
  避免误伤同屏两处仍要走 screen_margin 的整宽行：「分类」Tab 的 dp-category 段落、以及精品 / 新游的卡片行。
  未改任何屏数据、未新增 token、未动组件。
- 怎么验证的（只验改动点）：CDP 实测 Phone 游戏排行 margin-inline 4 / 行宽 352（与首页排行一致）；
  Pad 竖屏 18 / 764（首页 Pad 排行同为 18）；游戏 Pad「分类」Tab 仍 30 / 495，
  与首页分类（screen=category，30 / 495）逐值相同；扫过游戏屏四个 Tab，
  精品 / 新游无 .dp-app-rows，排行与分类是仅有的两处整宽行。npm run audit:preview 全绿（21 屏 0 error）。
- 网站变量同步：用的是既有 app_grid_padding（Phone 4 / Pad 18）与 screen_margin，未新增变量。
- 风险：规则仍按屏 id 归类，若以后再有别的屏挂排行列表，需要一并把 data-screen 加进该规则；
  更彻底的做法是给排行为类型的带一个结构性标记，本轮按「只改点名处」不动。

### 7.29 搜索页「热搜精选」应用集改用 S 档卡（2026-10-20 完成）

用户报：搜索频道页搜索前的「热搜精选」AppCollection，size 应该用 S，现在用的是 M。

- 改了什么（3 处，均只加不删）：
  1. `src/layout-rules.js` `BAND_FIELDS` 白名单在 `"titleSize"` 之后加一个 `"size"`，
     声明「应用宫格里应用集的卡档位（S / M）：只传站点组件已有的 size 取值，不承载设计值，
     缺省 M（其余宫格沿用），搜索页热搜精选声明 S」。
  2. `src/device-preview.jsx` `AppGrid`（约 L425）：加 `const size = band.size === "S" ? "S" : "M";`，
     `<AppCollectionCard size="M" />` 改为 `size={size}`。
  3. `src/screens/bands.js` `BANDS.search[0]` 的 `grid("app", "热搜精选", 28, {...})` 加 `size: "S"`。
     同屏第二段 `hotSearch`、独立横向应用架 `appShelf`、详情页单卡均未动，仍为 M。
- 怎么验证的（只验改动点）：CDP 探针读真实 DOM。搜索 Phone 28 张卡全部 `app-collection-card size-s`，
  卡宽 76、图标 50×50、圆角 14（`--android-r-m2`）；两行横滑结构完好
  （`grid-template-rows: 127px 127px`、`grid-auto-flow: column`、`column-gap 0`、
  `padding-inline-start 4px`、scrollWidth 1068 / clientWidth 360）。
  对照 featured Phone 仍全部 `size-m`、卡宽 82.66、图标 56×56 / 16。
  `npm run build:tokens` 成功；`npm run audit:preview` 里 search / featured / game / ranking / category 0 error。
  （同批出现的 8 条 error 全在 play 屏 `featureCard` / `rankingCards` 未识别字段 `coverOffset`，
  属工作区并行未完成的改动，与本轮无关，未动。）
- 网站变量同步：本轮未新增任何 token。S 档的卡宽 76 / 图标 50×50 / 圆角 `r_m2`(14)、
  名称与按钮字体档位都来自 `styles.css` 里既有的 `.app-collection-card.size-s` 规则，
  横向内距仍是既有 `app_grid_padding`，本地网站变量表无需新增。
- 风险：Figma 稿搜索页应用集本就是 S，本轮按用户口述 + 稿对齐；
  `npm run check` 里 `audit:base` 仍报 `code.xml base contract mismatch / extra: stroke_width`，
  与本轮无关，需另行处理。

### 7.30 搜索页「热搜精选」按整卡数 + 图标露边反算卡宽（2026-10-20 完成）

用户报：§7.29 换成 S 档后，忘了「4 的倍数（4.1 / 8.1 / 12.1）+ 末卡露出应用 8 / 15 像素」这条规则，
卡宽仍吃站点组件的固定值。

- 改了什么（2 个文件，只加不删）：
  1. `src/device-preview.jsx` `AppGrid`：签名加 `frameId`；新增
     `const shelfColumns = APP_COLLECTION_COLUMNS[frameId] || APP_COLLECTION_COLUMNS.phone;`，
     横滑分支的 inline style 从 `{ "--dp-grid-rows": rows }` 改成同时写
     `"--dp-app-collection-count": shelfColumns`。宫格（非横滑）分支不变。
  2. `src/device-preview.css`：`.dp-app-grid[data-scroll="true"]` 里加
     `--dp-app-collection-icon-peek`（Phone = `screen_margin / 2`）、把 `grid-auto-columns`
     从 `max-content` 换成反算式（图标宽用 S 档的 `size_50`），并加一条
     `.dp-app-grid[data-scroll="true"] > .app-collection-card` 放开卡宽
     （站点组件那层带 `!important` 的固定宽，横向应用架的同一处覆写也是这么处理的）；
     `.dp-frame-pad` 前缀下把 peek 换成 Pad 的 `screen_margin / 2`；
     另外给 `.dp-search-panel` 里的同类网格补一条：整卡数 4 + Phone 的 peek。
- 怎么验证的（只验改动点）：CDP 读真实 DOM，三画板 ——
  Phone 4 整卡 / 卡宽 82.875 / 图标 50 / 末卡图标露出 8.06；
  Pad 竖屏 8 整卡 / 93.17 / 15.05；Pad 横屏搜索屏是 400dp 浮窗，
  4 整卡 / 88.66 / 露出 8.05。两行结构、`column-gap 0`、起始内距
  `app_grid_padding`（Phone 4 / Pad 18）、28 张卡、轨道可横滑均保持不变。
- 网站变量同步：本轮未新增任何 token。`screen_margin`（16 / 30）、`size_50`、
  `app_grid_padding`（4 / 18）都是既有变量，整卡数来自 `layout-rules.js` 既有的
  `APP_COLLECTION_COLUMNS`，本地网站变量表无需新增。
- 风险：Pad 横屏的搜索屏是 Figma 定的 400dp 浮窗，放不下 12 整卡，浮窗内回落到 Phone 口径
  （4 整卡 / 露 8dp）；若以后浮窗尺寸改成整屏宽，这条覆盖需要一并调整。

### 7.31 搜索屏两处「模块上内距」落点纠正（2026-10-20 完成）

用户报：搜索屏「热搜精选」区域多了一层上内距；「热搜榜单卡」的 16dp 被加到了卡片内标题上方。

- 改了什么（2 个文件）：
  1. `src/styles.css` `.hot-search-card`：`padding-block` 从 `16 16` 改成 `0 16`。
     标题上方不再留卡片自己的内距，只保留卡片下沿收口的 16dp（`spacing/p_list_item_4`）。
     组合规范（`05-docs/combination-spacing-rule.md` §2）里这份间距属于「卡片组顶部」，
     落在包含两张卡的整段区域上，不属于卡片内部标题上方。
  2. `src/device-preview.css` 新增两条：
     - `.dp-frame[data-screen="search"] .dp-band[data-band="appGrid"] { padding-block-start: 0 }`
       —— 热搜精选紧贴二级 Tab，不带模块上内距（只作用于搜索屏）。
     - `.dp-band[data-band="hotSearch"], .dp-frame-pad .dp-band[data-band="hotSearch"]`
       `{ padding-block-start: var(--android-p-list-item-4) }` —— 把 16dp 放到整段区域顶部。
       必须写在 `.dp-frame-pad .dp-band` 之后，同权重时靠顺序取胜。
- 怎么验证的（只验改动点）：CDP 读真实 DOM，phone + pad-portrait 两画板 ——
  热搜精选段上内距 0 / 标题 0 / 格子 0；热搜榜单卡段上内距 16dp / 卡片组上内距 0 /
  卡内 `padding-block` = `0px 16px` / 卡内标题上内距 0。两画板一致。
  `npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token。段上内距 `--android-p-list-item-4`（16dp）、
  模块上内距 `--android-spacing-list-item-padding-phone/pad`（8 / 16）都是既有变量；
  本地网站变量表无需新增。
- 风险：`.hot-search-card` 在组件页（card-groups demo / 组件页热搜榜单卡）同样生效，
  不是只有真机预览；`0 16` 是纠正此前把组顶部内距错放进卡片的一版，组件页观感同步变正确。

### 7.32 真机机身外壳：纯黑 + Pad 圆角 32 + 外框统一 12 + 去掉侧键（2026-10-21 完成）

用户定稿：浅色模式机身色改纯黑（深色不变）、Pad 圆角改 32、外框厚度全部改 12、
去掉左右装饰侧键。

- 改了什么（3 个文件，全部在真机预览的展示层）：
  1. `src/layout-rules.js` `DEVICE_CHROME`：`bezel` 从 `0.032`（短边比例）改成设计值 `12`；
     `radius` 从 `{ phone: 0.145, pad: 0.052 }` 改成 `{ phone: 52, pad: 32 }`；
     删除 `button`（侧键长 / 厚 / 位置）字段。
  2. `src/device-preview-page.jsx`：`readChrome` 直接取设计值，不再按画板短边换算；
     移除 `buttonLength / buttonThickness / buttonOffset` 三个 `--dpv-*` 变量与两个
     `.dpv-button` span。
  3. `src/device-preview-page.css`：浅色机身色 `--dpv-hardware` 从 `color-graphite-8`
     换成 `--color-on-lightcolor`（固定纯黑）；删除 `--dpv-hardware-button`、`.dpv-button`
     及其 `is-volume` / `is-power` 规则。深色模式仍取 `color-graphite-2`。
- 怎么验证的（只验改动点）：CDP 读真实 DOM 还原画板坐标 —— Phone 外框 12 / 圆角 52 /
  机身 rgb(0,0,0)；Pad 竖屏 12 / 32 / rgb(0,0,0)；Pad 横屏 12 / 32 / rgb(0,0,0)；
  深色 Phone 12 / 52 / rgb(43,46,51)（未变）。四边外框等宽，侧键节点 0。
  三个画板截图确认观感；`npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token。`--color-on-lightcolor`（#000000）与
  `--color-graphite-2` 都是既有变量；外框与机身圆角属展示外壳，按既有约定不占 token，
  本地网站变量表无需新增。
- 风险：外框从「按短边比例」改成「固定 12」后，Pad 的机身外框由 26 变 12、
  视觉上更薄；`screenRadius = radius − bezel`（Phone 40 / Pad 20）随之变化，
  屏幕四角仍与机身内缘贴合。侧键移除后机身只剩纯框，无其它交互依赖该节点。

### 7.33 Phone 底部导航改为 5 项，与 Pad 一致（2026-10-21 完成）

用户要求：Phone 端底部导航也默认展示 5 个，同 Pad 保持一致。

- 改了什么（1 个文件）：`src/shell-components.jsx` 的 `BOTTOM_NAV_ITEMS`。
  Phone 从 4 项（首页 / 游戏 / 秒玩 / 我的）改为 5 项（首页 / 游戏 / **学习** / 秒玩 / 我的），
  与 Pad 共用同一份 `NAV_ITEMS_5` 清单；徽标仍落在「我的」。
  列等分沿用既有 `--bottom-navigation-count` 变量，样式未动。
- 怎么验证的（只验改动点）：CDP 读真实 DOM —— Phone 导航项 5 个、
  `grid-template-columns` 为 5 等分（各 62px，舞台缩放后）、「我的」带徽标；
  点「学习」换根成功，学习页内容带完整（featureCard / gridTab / appShelf / 多段 rankingCards）、
  指示条落在第 3 列。Pad 竖屏仍 5 项无变化。截图确认 Phone 首页与学习页两处观感。
  `npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token。导航项数由组件既有的
  `--bottom-navigation-count` 驱动，图标都取既有 `ic_*_filled.svg`，「学习」图标
  `ic_education_filled.svg` 也是既有资源；本地网站变量表无需新增。
- 风险：`study` 屏仍标 `padOnly: true`，只影响构建期归档与深链解析 ——
  Phone 端从导航点进去能正常渲染，直接深链 `screen=study` 仍会回落。
  组件页「Bottom Navigation」的 Phone · 4 项 / Pad · 5 项是组件本体的既定变体，
  按 AGENTS §1.3 未动。

### 7.34 Pad 取消频道 Tab 文字色跟随背景，Phone 保留（2026-10-21 完成）

用户定稿：删除 Pad 下 Text Tab 按背景亮度切换字色的处理，Phone 端保留。

- 改了什么（1 个文件，1 处判断）：`src/device-preview.jsx` 的 `readNavTone` 开头加
  `if (frame.kind === "pad") return theme;`，并在上方注释写明定稿口径 ——
  Pad 的频道 Tab 固定在标题栏里，始终用页面主题色。Phone 的采样链路
  （`elementsFromPoint` → `surfaceToneAt` / `readEmbeddedTone` → `toneForLuminance`）未动。
  组件层 `ShellChannelTabs` 的 `data-theme={tone}` 与样式也未动，只是 Pad 不再产出 dark。
- 怎么验证的（只验改动点）：CDP 滚动嵌入页读 `data-theme` 与实际文字色 ——
  Pad 竖屏 / Pad 横屏在滚动 0 / 200 / 600 / 1200 / 2000 处全部保持 light +
  `rgba(0,0,0,.898)`（改前 Pad 竖屏在 200 / 1200 会翻成 dark + 白色）；
  Phone 在同一组位置仍是 200 / 600 为 dark + 白色、1200 / 2000 回到 light，未回归。
  截图确认 Pad 竖屏滚到 200 时字色仍为深色。`npm run build:tokens` 成功；
  `npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token，改动只涉及「用哪个主题的既有文字色变量」，
  本地网站变量表无需新增。
- 风险：Pad 上深色封面滑到标题栏下方时，深色字会压在深色封面上（对比度不足），
  这是本次定稿接受的观感；若后续给 Pad 标题栏加实底，这一段就不会再露出来。

### 7.35 ScrollOverlay-Top-to-Bottom up l 渐停点对齐 Figma（2026-10-21 完成）

用户给出 Figma 节点 `882-175896`（`遮罩位置=up l`，360×200），要求断点与稿件一致。

- Figma 事实：该变体渐变手柄起点在元素高度 50% 处、终点落在底沿，面板里显示的
  `11% / 59% / 100%` 是手柄空间的位置；换算到元素高度即 `55.52% / 79.284% / 100%`。
  颜色依次为 `ui_advanced/gradient/scroll_overlay_s3`(rgba(247,248,249,0.98)) /
  `_s2`(0.6) / `_s1`(0.01)。
- 改了什么（1 个文件，1 条规则）：`src/shell-components.css` 的 `.system-demo-overlay-l`
  从 `s3 0% / s3 50% / s2 74.893% / s1 100%` 改成
  `s3 0% / s3 55.52% / s2 79.284% / s1 100%`，并在基线注释里补上该变体的换算说明。
  S（96dp）/ M（144dp）两档未动。
- 怎么验证的（只验改动点）：CDP 读真实 DOM 的 computed `background-image` ——
  Phone 排行（三层壳层 → L 档）为 `linear-gradient(rgba(247,248,249,0.98) 0%,
  rgba(247,248,249,0.98) 55.52%, rgba(247,248,249,0.6) 79.284%, rgba(247,248,249,0.01) 100%)`，
  高度 200px；Pad（M 档）仍为 `50% / 75.159% / 100%`，未被波及。
  截图确认 Phone 排行滚到 140dp 时遮罩实色段变长、过渡区下移。
  `npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token，s1 / s2 / s3 都是既有变量，只改了停点百分比。
- 风险：L 档实色段从 50%（100dp）延长到 55.52%（111dp），过渡带整体下移约 9dp；
  这个基础元素同时供组件页 System · ScrollOverlay 卡片使用，组件页观感同步变化。

### 7.36 开关搜索不再刷新探索频道（2026-10-21 完成）

用户报：探索频道点搜索、再关掉搜索，频道会整页刷新一次，要求去掉这个交互。

- 原因：搜索是把当前屏换掉（`stack` 顶换成 `search`），`DeviceScreen` 的 `screen` 一变，
  探索屏的整块嵌入页（`screen.embed = "band-demo"` 的 iframe）就跟着卸载，
  关掉搜索时重新挂载并重建 iframe —— 滚动位置、卡片顺序、封面全部重来，看起来就是刷新。
  复现：给 iframe 的 `contentWindow` 打标记，开关一次搜索后标记丢失、节点换了新的。
- 改了什么（2 个文件）：
  1. `src/device-preview.jsx` `DeviceLive`：把「频道层」和「搜索层」拆成同一栈里的两层，
     频道层放在稳定的树位置（`searchBaseId` = 栈里最近一屏非搜索屏，深链无来源时回落 explore），
     搜索 / 搜索结果只是叠在它上面的 `.dp-screen-top`。频道层在搜索期间 `visibility: hidden`
     且 `interactive={false}`，但组件不卸载，iframe 因此存活。Pad 横屏浮窗改用同一套频道层当背景页。
  2. `src/device-preview.css`：`.dp-search-stack` → `.dp-screen-stack`，新增 `.dp-screen-base` /
     `.dp-screen-top` 两层定位；整屏搜索下频道层 `visibility: hidden`（不用 display / 条件渲染，
     嵌入页才不会重建），Pad 浮窗下沿用原来的背景页规则（背景不可交互、顶栏让给搜索层）。
- 怎么验证的（只验改动点）：CDP 给探索页 iframe 打实时标记并先滚到 300dp ——
  打开搜索后标记仍在（`mark-1`）、iframe 不是 `no-iframe`；关闭搜索后标记仍是 `mark-1`、
  节点同一个、`scrollTop` 仍为 300（改前：打开即 `no-iframe`，关闭得到没有标记的新节点）。
  Pad 横屏浮窗同样：打开 / 关闭之后标记都在、节点同一个、`data-mode="float"` 正常。
  Phone 搜索页与 Pad 浮窗截图观感与改前一致。`npm run build:tokens` 成功；
  `npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token（只改挂载结构与两层定位），本地网站变量表无需新增。
- 风险：搜索打开期间频道层是「隐藏但存活」，比原来多保留一个屏的 DOM 与 iframe；
  退出搜索、切频道后仍按原逻辑卸载。搜索结果页（`search-result`）也走同一套保活。

### 7.37 频道根屏常驻：进出详情也不再重建探索嵌入页（2026-10-21 完成）

接着 §7.36，用户补充：探索频道点卡片进详情、再返回，探索仍会刷新一次，要求返回时同样不刷新。

- 原因：§7.36 只把「搜索 / 搜索结果」当成盖在频道上的层；详情屏（`detail-info`）等仍是直接换屏，
  栈底频道屏照样卸载，嵌入页随之重建。
- 改了什么（2 个文件）：把保活口径从「搜索层」扩大到「整条栈」——
  1. `src/device-preview.jsx`：`searchBaseId` 换成 `stackRootId = stack.length > 1 ? stack[0] : null`，
     频道根屏固定取栈底那一屏（深链 `startScreen` 仍按原样作底层）；
     只要栈里多于一屏，根屏就以 `.dp-screen-base` 常驻，当前屏作为 `.dp-screen-top` 叠在上面；
     栈回到一屏时根屏自己就是当前屏，不额外渲染顶层。Pad 横屏浮窗背景页同样取这个根屏。
  2. `src/device-preview.css`：`.dp-screen-stack[data-search="true"]` 改成 `[data-layered="true"]`，
     即「只要叠了上层页面就把根屏隐藏但保留」，注释同步为通用口径。
- 怎么验证的（只验改动点）：CDP 给探索嵌入页打标记、先滚到 260dp，再用嵌入页自己的
  `openApp` 消息打开详情（栈变两层，`.dp-screen-top` 出现）→ 标记仍在；点返回后
  同一个 iframe 节点、标记仍是 `mark-explore`、`scrollTop` 仍为 260，`data-layered` 回到空。
  搜索链路回归：开 / 关搜索后标记仍 `mark-1`、同一节点、滚动 300 保持。
  详情页截图确认频道根屏隐藏时没有透出。`npm run build:tokens` 成功；
  `npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token。
- 风险：进入详情期间会同时保留频道屏与详情屏两份 DOM（嵌入页那份含 iframe）；
  换频道（`switchRoot`）时栈重置为一屏，旧根屏随即卸载，不会累积。

### 7.38 探索频道改为常驻层：切频道回来也不刷新（2026-10-21 完成）

用户补充：切到别的频道、再切回探索，探索同样会刷新，要求也不刷新。

- 原因：§7.37 的常驻只覆盖「同一频道上的压栈页面」；底部导航 / 频道 Tab 走 `switchRoot`，
  栈重置成一屏后根屏换成新频道，探索屏（含嵌入 iframe）随之卸载。
- 改了什么（2 个文件）：
  1. `src/device-preview.jsx`：新增 `keptScreenId` 状态，带 `embed` 的频道屏（目前只有探索）
     一旦进入过就常驻在 `.dp-screen-base`，不再随 `switchRoot` 卸载；其余任何屏都以
     `.dp-screen-top` 叠在它上面，`showTop` 由「常驻屏是不是当前屏、有没有压栈」决定。
     Pad 浮窗背景页仍取来源频道：来源就是常驻屏时复用它（`data-backdrop="true"`），
     否则单独渲染一层 `.dp-screen-backdrop`，常驻屏继续藏在底下。
     另给 `DeviceScreen` 加 `active` 入参：常驻层重新回到前台时只把导航 / 频道选中态
     按屏数据回位，**不动滚动位置**（不滚动才保得住保活的意义）。
  2. `src/device-preview.css`：`.dp-screen-backdrop` 与常驻层同层定位；
     `[data-layered="true"] > .dp-screen-base` 统一隐藏（不再区分是否搜索）；
     Pad 浮窗里 `[data-backdrop="true"]` 的常驻层保持可见，背景页与浮窗沿用原有规则。
- 怎么验证的（只验改动点）：CDP 给探索嵌入页打标记、先滚到 420dp ——
  点底部导航「游戏」再点「首页」：同一个 iframe 节点、标记仍 `mark-switch`、
  `scrollTop` 仍 420，`data-layered` 回到空，常驻层底栏选中回到「首页」（改前第二下点击
  落在隐藏层上不生效、选中态还停在「游戏」）。搜索开 / 关、详情进出两条链路回归通过。
  Pad 横屏从游戏频道开搜索：背景页单独一层且内容是游戏（Tab 为 精品 / 新游 / 排行 / 分类），
  常驻的探索屏处于 `visibility: hidden`。截图确认 Phone 游戏频道无底层透出。
  `npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：本轮未新增任何 token。
- 风险：探索屏从首次进入起会一直挂着（含 iframe），内存占用比原来高；
  Pad 从非探索频道开搜索时会同时挂「常驻探索 + 来源频道」两份屏。
  导航 / Tab 选中态的「回位」只在常驻层重新变前台时触发，不影响普通屏。

### 7.39 小编推荐单个卡改用与多应用卡相同的封面取色（2026-10-21 完成）

用户要求：小编推荐卡组里「单个卡」的渐变遮罩取色逻辑，与「多应用卡」保持一致。

- 改前：`CardGroupEditorSingle` 不取色，`.card-group-editor-gradient.is-single` 是写死的
  `rgba(0,0,0,0) → rgba(0,0,0,.8) 63.262%`（79dp 高）；多应用卡则是
  「封面主色渐变 0→100%」+「50% 黑色压暗」两层叠加。
- 改了什么（4 个文件）：
  1. `src/main.jsx` `CardGroupEditorSingle`：改用与多应用卡同一个 `sampleCoverColor`，
     采样结果写 `--card-gradient-single-rgb`。
  2. `src/styles.css`：`.card-group-editor-single` 补兜底变量 `--card-gradient-single-rgb: 0 0 0`；
     把单卡加入 `--card-scrim-50` 的两条规则（含 `@supports color-mix` 版本）；
     `.is-single` 渐变改成与多应用卡同构的两层：`transparent → var(--card-scrim-50)` +
     `rgb(var(--card-gradient-single-rgb) / 0) → rgb(...)`，高度仍 79dp。
     顺带去掉原规则里写死的 rgba 黑，压暗层改走 `on-lightcolor` token。
  3. `src/card-groups-demo.jsx`：把取色结果的封面 2 写成 `--cg-cover-2`（单个卡用的就是 `cover(2)`）。
  4. `scripts/build-card-groups-demo.mjs`：静态 Demo 壳补两条桥接规则
     （`--cg-cover-2` 兜底 0 0 0、`.cg-demo .card-group-editor-single` 映射到 single 变量）。
- 怎么验证的（只验改动点）：CDP 读真实 computed 值 ——
  真机预览 featured 屏：单卡 `--card-gradient-single-rgb: 66 102 245`、多卡 `6 119 253`，
  两者的 `background-image` 结构完全同构（`transparent → 50% 黑` + `封面色 0 → 100%`），
  `--card-scrim-50` 都是 `color-mix(#000000 50%, transparent)`；
  构建后的静态 Demo 单卡取到 `24 56 119`（`--cg-cover-2`），梯度结构同上。
  截图确认单卡遮罩随封面变蓝、文案仍清晰。`npm run build:tokens` 成功；
  `npm run audit:preview` 20 屏 0 error / 0 warning。
- 网站变量同步：未新增 token。新增的是 CSS 变量 `--card-gradient-single-rgb`（运行时取色容器，
  不是设计变量），颜色仍来自 `--color-on-lightcolor` 与封面色；本地网站变量表无需新增。
- 风险：单卡遮罩由「80% 黑」变成「50% 黑 + 封面主色」，浅色封面下底部文案对比度会比原来低，
  与多应用卡同口径；若某张封面过亮，需要按封面素材本身调，不在这里加特殊分支。
### 7.40 分类页左右结构 + Sidebar 新增（2026-10-21 完成）

用户要求按 Figma 269:59337 / 316:108416 / 317:111177 还原分类页：

- 改了什么：
  1. 新增组件 Sidebar（C-021，sidebar），登记在 src/component-registry.js，
     Android 产出 lenovo_sidebar_phone.xml / lenovo_sidebar_pad.xml。
  2. src/device-preview.jsx 的 CategoryPage 改为「左 Sidebar + 右 Chips Tab S + ListItemAppPage」，
     Sidebar 的顶部、中部、底部入口共用同一个选中索引（任意时刻只有一行 active），
     Sidebar 与 Chips 各维护自己的选中态。
  3. src/device-preview.css 分类页改为整屏固定分栏，左栏与右列表各自滚动。
  4. src/layout-rules.js 增加 SIDEBAR_COLUMNS / CATEGORY_LIST_COLUMNS。
  5. 修正分类页 .dp-scroll 被 Scroll Under Chrome 内距覆盖的问题，内容区恢复整高。
  6. 去掉 ic_chevron-down/up_outline.svg 里 Figma 导出的 24x24 黑底与画布残影，
     Chips 展开按钮由灰方块恢复成箭头。
  7. Sidebar 点击态按 5168:250000 修正：选中行 base_1 + r_full + text-1，
     未选中行恢复 list-item-card 白底 + text-2；点击到其他行时旧行恢复白底，
     新行换成 base_1 块。整栏与顶/中/底容器不再铺白底。
  8. 右栏补内距：Chips Tab S Responsive 左右 app_group_padding（Phone 14 / Pad 30）、
     上下 p_list_item_2（8）；应用列表左右 app_grid_padding（Phone 4 / Pad 18）、
     上下 0。Pad 行内重复的 18dp 缩进同步移除。
  9. ListItemAppPage 按压态按 981:140440 改为整行 80% 不透明度 + 内容层
     scale(0.96)，DividerInRow 留在根节点不参与缩放；安装按钮只触发自身按压。
- 规格：Phone Sidebar 固定 88dp、应用行 72dp、图标 40dp、1 列；
  Pad Sidebar 为屏宽 1/6、应用行 80dp、图标 56dp，竖屏 2 列 / 横屏 3 列。
  Chips 字号 Phone 12 / Pad 14（list-secondary），按钮高 Phone 26 / Pad 32
  （responsive-height-list_item），支持展开收起。
- Token 来源：Sidebar 颜色来自 --color-ui-basic-bg-base-1、
  --color-ui-advanced-fill-list-item-card、--color-ui-basic-text-1 / text-2；
  右栏内距来自 --android-spacing-app-group-padding-phone / pad、
  --android-p-list-item-2、--android-spacing-app-grid-padding-phone / pad。
  本轮未新增组件、内容或变体。
- 怎么验证的：npm run build:tokens、build:preview、audit:preview（0 error / 0 warning）、
  npm run build 均通过；Playwright 实测三档画板的分栏宽度、行高、图标、列数、
  Chips 展开后列表下移、两处独立滚动，以及页面无纵向滚动 / 横向溢出。
- 网站变量同步：未新增 token。Phone 88dp 无单一 token，源码用 size_40 + h_l1，
  Android 布局因不能表达加法写 88dp；Pad 用 match_parent 由宿主分配。
- 风险：audit:base 仍有既有 code.xml base contract mismatch / extra: stroke_width，与本次无关。
  Pad 分类数据只有 12 条，内容区下方会留白，属数据量而非布局问题。


### 7.41 搜索页「热搜精选」两行改为各自独立横滑（2026-10-22 完成）

用户报：搜索页热搜精选的两排应用现在侧滑时是一起动的，应该分开、支持分开滑动。

- 改了什么（2 个源码文件 + 2 份规则文档）：
  1. `src/device-preview.jsx` `AppGrid`：横滑分支不再把 28 张卡放进一个 column 流的 grid，
     而是按 `rows` 拆成每行一个 `.dp-app-grid[data-scroll="true"]`，外层新增
     `.dp-app-grid-rows` 只做纵向堆叠；卡片按 `index % rows` 分行，保持原来的「先竖后横」顺序。
     非横滑宫格仍走原来的单 grid 分支，未动。
  2. `src/device-preview.css`：新增 `.dp-app-grid-rows`（`display:grid; gap:0; min-width:0`）；
     `.dp-app-grid[data-scroll="true"]` 的 `grid-template-rows` 从
     `repeat(var(--dp-grid-rows), max-content)` 收成单行 `max-content`，
     `--dp-grid-rows` 不再被引用。卡宽公式、露边、内距、吸附规则全部沿用。
  3. `05-docs/card-groups-responsive-rule.md` §4.1 补充「每行独立轨道」口径。
- 怎么验证的（只验改动点）：Playwright 读真实 DOM + 截图，Phone / Pad 竖屏 / Pad 横屏。
  Phone 每行 14 张卡、行高 127、卡宽 82.88、图标 50×50、轨道 scrollWidth 1164 / clientWidth 360，
  两行 `overflow-x: auto` 均可滑；把第 1 行 `scrollLeft` 设为 160 后，第 1 行停在 166，
  第 2 行仍为 0（独立滚动）。首屏第一行仍是抖音 / 小红书 / 哔哩哔哩…，第二行仍是
  高德地图 / 微信 / 拼多多…，与拆轨道前的顺序一致。热门榜单卡、段上内距 0 未受影响。
- Token 来源：本轮未新增任何变量。行宽沿用既有卡宽公式（`--android-size-50`、
  `screen_margin`、`app_grid_padding`、`--dp-app-collection-count`），行容器只声明结构。
- 风险：`.dp-app-grid-rows` 目前只有搜索页这一处横滑应用集使用；以后若再给其他屏加
  `rows > 1 + scroll`，也会自动按行拆成独立轨道，这是本轮期望的行为。

### 7.42 搜索链路补全：输入 / 联想 / 结果 / 返回恢复（2026-10-22 完成）

用户报：搜索前页面是对的，但搜索框缺少「用户输入中」和「搜索结果」两态，交互要模拟真实用户操作；
搜索结果页 Pad 横屏不要浮窗（浮窗只用于搜索前和联想词页），结果整屏平铺，
平铺列表换成整宽应用行列表。

- 改了什么（3 个源码文件 + 1 份屏数据）：
  1. `src/shell-components.jsx`：搜索框改为真实 `<input>`（Phone 独立搜索栏与 Pad 顶栏共用），
     支持聚焦、输入、清除、回车提交；沿用原 `search-demo-field` 外壳与既有图标、字色、
     圆角、高度变量，没有新造输入框样式。`onSubmit` 只在非空时触发。
  2. `src/device-preview.jsx`：`InteractiveDevice` 新增 `searchActive / searchQuery /
     submittedQuery` 三份状态。搜索页在输入态把内容带换成 `SearchSuggest`：3 条
     `ListItemAppSpecimen mode="card"` + 6 条 `ListIteText size="M"` + 键盘；候选与联想词
     全部取自现有 `app / game` 应用池，只按命中名称 / 简介 / 分类做前置排序，没有手写候选数据。
     回车或点联想词 → `submitSearch` → 压入 `search-result`；结果页顶栏与列表都用
     `submittedQuery`，未回车的半截词不会漏进结果。从结果页返回时恢复查询词并回到输入态，
     3 卡 + 6 词重新出现且输入框保持焦点；离开搜索链路或切 Phone / Pad 画板时清空全部搜索态。
     `goBack` 改为先在 updater 外算好下一栈，再顺序改状态，避免在 `setStack` updater 里
     调用其他 setState。
  3. `src/screens/bands.js`：`search-result` 内容带改为现有 `page()`（整宽应用行、
     `mode="page"`）：Phone 16 条单列，Pad 12 条。`src/device-preview.css` 给结果屏整宽行
     单独声明内距：Phone 用 `--android-spacing-list-item-padding-phone`（8），
     Pad 用 `--android-spacing-app-grid-padding-pad`（18）；行 / 列间距 0，Pad 列数沿用
     `ROW_COLUMNS`（竖屏 2 列、横屏 3 列）。
  4. Pad 横屏浮窗范围收窄：`isPadSearchFloat` 只在 `currentId === "search"` 成立，
     即搜索前与联想输入态才有 `.dp-search-panel`；`search-result` 不再走浮窗，整屏平铺。
     深链直接打开 `screen=search` 时栈里没有来源频道，`floatSource` 用探索页兜底，
     浮窗才能借到 Pad 的 Tab + 展开态搜索框；正常从探索进入的路径不受影响。
- 怎么验证的（只验搜索模块）：`npm run build:preview` 通过（56 products / 19 screens）；
  `npm run audit:preview` 通过（0 error / 0 warning）。Playwright 实测：
  Phone 输入态 `data-search-state="input"`，3 卡 / 6 词 / 键盘 / 真实 input 均在；
  提交「微信」后 16 条结果、全部 `data-mode="page"`、无浮窗；返回后查询值与输入态完整恢复。
  Phone 结果左右内距 8、行宽 344、行高 80、行间距 0。Pad 横屏从探索进入时搜索前与输入态
  有浮窗，回车后浮窗消失，12 条结果 3 列、列间距 0；深链直接打开 `screen=search` 同样
  可进入输入态并在提交后切到整屏结果。热搜精选两排仍各自独立横滑（改第一排 `scrollLeft`
  到 83 后第二排仍为 0），三档画板均复测。
- Token 来源：输入态间距 `--android-spacing-app-grid-padding-phone / pad`、
  `--android-spacing-list-item-gap-phone / pad`、`--android-p-list-item-4`、
  `--android-p-list-item-2`；结果内距 `--android-spacing-list-item-padding-phone`、
  `--android-spacing-app-grid-padding-pad`；浮窗 400 / 676 / 30 / 249 取自既有
  `layout-rules.js` 的 `SEARCH_FLOAT`。本轮未新增任何 design token。
- 未多增删组件 / 变体：输入态与结果页只复用已登记的 ListItemApp · Page / Card、
  ListIteText · M、SectionTitleBar 与现有搜索栏 / 键盘样件，没有新增或删除组件、
  内容类型或变体，也没有恢复「组合」模块。
- 风险：结果列表取的是现有应用池并按命中项前置，顶栏显示实际提交词，但列表不做严格
  语义过滤（未命中的应用仍排在后面）。若要求「结果只保留查询匹配项」，需要再定结果
  为空时的展示口径。

### 7.43 探索频道 Pad 展开：顶部白边与浮窗尺寸（2026-10-22 完成）

用户报：Pad 下展开专题卡时，机身顶端有一条白边；窗口的宽高规则也不对。

- 根因：`.dp-embed` 上挂着 `padding-block-start`（探索首行 8dp 内容间距），
  iframe 内可视区因此变成「整机高度 − 8dp」，而嵌入页展开遮罩是
  `position: fixed; inset: 0`，只能盖到可视区底，顶端漏出 iframe 的底色。
  另外普通专题卡浮窗旧规则是「屏宽 50% × 可用高度 90%」，和 Figma 节点不符。
- 改了什么：
  1. `src/device-preview.css`：`.dp-embed` 不再设纵向内边距，iframe 视口恒等于整机
     （360×800 / 800×1280 / 1280×800），顶端偏移仍由 `--dp-embed-inset-top` 控制。
  2. `src/layout-rules.js`：新增 `EMBED_CONTENT_GAP`，把探索首行 8dp 登记为
     `--android-spacing-list-item-padding-phone` 的引用，不在 CSS 里写字面值。
  3. `src/device-preview.jsx`：`insets` 增加 `contentGap`，与 `top` 一起作为
     `insetTop` 传给嵌入页；初始 URL 与后续 `agui: insets` 用同一套值，
     这段留白由嵌入页自己补在内容里，不再占用 iframe 高度。
  4. `二期改版/src/components/band-grid/TopicCardExpandSlide.tsx`：普通专题卡
     Pad 浮窗改为 Figma 定稿尺寸，横屏 552×720、竖屏 552×994，画板内居中；
     小编推荐卡维持宽 70% / 高 90%。
- 怎么验证的（只验改动点）：`npm run build:preview`、`npm run audit:preview` 通过
  （0 error / 0 warning）；二期改版 `vite build` 通过。Playwright 实测三档画板
  深浅两套主题，外框 / 内屏 / iframe 顶边偏移均为 0，iframe 视口分别为
  360×800、800×1280、1280×800；探索首行内容顶仍在壳层下 8dp。
  Pad 横屏浮窗 552×720、竖屏 552×994，均居中；Phone 展开为 360×800 全屏。
- Token 来源：本轮未新增变量。8dp 走 `--android-spacing-list-item-padding-phone`，
  其余尺寸沿用既有组件 / 壳层 token；552 / 720 / 994 是 Figma 版式值，
  现有 token 无对应档位，登记在 `TopicCardExpandSlide.tsx` 的浮窗规则里。
- 未多增删组件 / 变体：没有新增或删除组件、内容类型、变体，也没有恢复「组合」模块。
- 风险：普通专题卡浮窗从「50% 屏宽 × 90% 屏高」改为固定 552 宽，与 Figma 一致；
  若以后出现比 552 更窄的 Pad 档位，需要给这条规则补一档下限。

### 7.44 探索频道小游戏榜图标去掉闪电角标（2026-10-22 完成）

用户要求：删除探索频道「小游戏榜」列表项 app icon 右下角的闪电角标。

- 改了什么：`二期改版/src/components/band-grid/cards.tsx` 的 `RankingItem` 去掉
  `showQuickBadge` 传参，只影响榜单项的图标角标；图标本身仍按小游戏保留圆形
  （`forceRound`），右侧「秒玩」按钮（v04 蓝色 M）不变。
- 怎么验证的：二期改版 `vite build` 通过；站点 `npm run audit:preview` 0 error / 0 warning。
  Playwright 实测 Pad 横屏探索页：22 张榜单卡（应用榜 / 小游戏榜）每张 5 个图标，
  含闪电角标的图标数为 0；深浅两套主题一致。
- Token 来源：本轮未改样式，未新增或删除变量。
- 未多增删组件 / 变体：`IconBadge` 的角标能力保留，其他调用点（compact 卡等）未动。
- 风险：`quickLaunchAssets.glyph` 现在只被 `IconBadge` 的角标分支引用，该分支暂时
  没有调用点会命中；以后若要恢复角标，把 `showQuickBadge` 传回来即可。
