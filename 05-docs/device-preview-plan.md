---
id: device-preview-plan
title: "真机预览 · 实施方案"
status: Accepted  # Draft | Proposed | Accepted | Deprecated | Superseded
date: 2026-10-18
---

# 真机预览 · 实施方案

ADR-001 的落地稿。ADR 定的是「规则边界与展示来源」（独立页面 + 生成式同源），
本文定的是「**怎么做、放在哪、放多少内容、素材从哪来**」。已按用户两轮拍板收敛，
第四轮拍板后改为「单台虚拟设备」形态，P0–P5 已全部实现。

本文保留早期实施记录。应用内确认、提示、详情和评论弹窗的现行布局及遮罩以[应用内弹窗规格](../spec/popup-dialog-spec.md)为准。

文档定位：本文件是按时间累积的实施记录，不是全部页面的现行规格索引。先从[模块查看导航](module-navigation.md)定位当前Spec、公共规则与源码；历史阶段的尺寸、数量和交互若已被现行规格替代，不再作为实现依据。

## 0. 用户拍板记录

### 第一轮（7 条）

1. **屏全做**：设计稿里每一屏都做。
2. **Phone 画板 = 360 × 800**（稿子 360×782，按站点规格取整）。
3. **Pad 竖屏要做**：按 Pad 横屏版式推 800 × 1280。
4. **键盘 / Sheet / 详情页 hero**：站点没有 → 真机预览里**降级处理 + 显式标注**。
5. **交互动效按当下主流规范**定义。
6. 全部改用技能池数据源，删除 165 条真实应用 CSV；**游戏和应用集分开**。
7. 问「你觉得应该怎么做」。

### 第二轮（本轮）

1. **硬约束（最高优先）**：真机预览里**所有组件的变量都必须来自本站**；
   站点没有的组件，在真机预览里**给出提示**，后续再补。（落实见 §5 / §8）
2. **文案**：从**真实商店**取；取不到时兜底用 **AI 生成**。
3. **素材不止图标**：首页 hero 主视觉、榜单插画、详情页截图轮播、卡片封面**都要真实数据**；
   技能池不完整就用 **Apple 官方商店**（`apps.apple.com/cn/iphone/today`），**哪个完整度高用哪个**。
4. **永久删除**：技能池不完善 → 停用并删除，**改用 Apple 官方数据**（含 phone / pad 两套）。
5. **Pad 竖屏**：可以，按站点现有规则推。
6. **数据源取舍**：`skills-store-fetch-icon` 与 Apple 官方，**谁完整度高用谁**。
7. 有其他问题再问。

→ 本轮已实测两个源的完整度，结论见 §6。技能池只有图标，**Apple 官方源完胜**，据此改源。

### 第三轮（本轮回复，已执行）

1. **技能可被替换 → 已永久删除**：`app-icon-filler` 只被 `AGENTS.md §7` 引用，未纳入
   `skills-lock.json`、不在 git 里。它的取数脚本本来就走 Apple lookup，池子只是 126 条 id 清单，
   所以可完全用 Apple 替换。已落地 `scripts/fetch-app-assets.mjs`（Apple 取数，含游戏/应用分池），
   `AGENTS.md §7` 已改指向该脚本，技能目录已删除（本地留了可删的备份，见 §6.1）。
2. **素材边界接受**：Apple 素材仅作 demo 演示用。
3. **hero / 榜单插画**：Apple 有详情截图（Phone 6–10 张 + iPad 若干），但**没有编辑插画**
   （Today 编辑流 CN 实测 404）→ 用 Apple 详情截图拼接充当，纯插画槽位才兜底 AI。
4. **构建期联网**：改为**按需取数 + 缓存**，不进 `npm run build`，构建保持离线快速。

### 第四轮（最终形态，已实现）

用户看完首版后明确纠正形态：**真机预览页只能有「一台」虚拟设备**，不是画板墙、不是多屏并排。

1. **一台设备居中**：页面中央只有一块屏幕，机身外壳取 `DEVICE_CHROME` 的设计值
   （外框 12、外圆角 Phone 52 / Pad 32），再乘舞台缩放显示。
2. **顶部左侧切尺寸**：Phone 360×800 / Pad 竖屏 800×1280 / Pad 横屏 1280×800，三选一。
3. **顶部右侧切深浅**：只切这台屏幕的主题，不动站点主题。
4. **屏内全场景交互**：底部导航换根、点卡片进详情、详情二级 Tab、返回、搜索，全部可点。
5. **组件同源**：屏内挂的是 `src/device-preview.jsx` 里的**站点真实组件**（不是静态截图、
   不是另一份实现），组件一改预览跟着改。

→ 据此 §2 的 59 个整屏产物**不再直接展示**，只作为构建期校验与归档产物保留；
   页面层（`device-preview-page.jsx`）不引用它们。

## 1. 设计稿对照（Figma node `3185:34113`，画布 Demo Preview）

| 项 | 值 |
| --- | --- |
| fileKey | `JakQ1Sd8r5p7GmDxsX2CyR` |
| nodeId | `3185:34113`（name = `Demo Preview`，18392 × 4908） |
| Phone 画板 | 稿 360 × 782 → **本方案取 360 × 800**，19 屏 |
| Pad 横屏画板 | 1280 × 800，20 屏 |
| Pad 竖屏画板 | 稿无 → **本方案推 800 × 1280**，20 屏 |
| 附挂 | `demo_kit` section：安装按钮 7 态、顶部下载 6 态、卡片组、SectionTitleBar 样件 |

壳层实测（Phone）：`顶部/phone` 86dp（带搜索/二级 Tab 为 134/142）、
`P-BottomNavigationBar` 360×76 @y706、`BottomActionBarNormal` 360×88 @y694，两者互斥。
壳层实测（Pad）：`顶部/pad` 1280×86、底部 1280×88 @y712、`screen_margin` = 30dp
（`SectionTitleBar` 实测 x=30 / width=1220）。
自洽校验：`重点内容突出卡` 396 宽 + 间距 16，1220 可视 → 3.1 张（露边 14dp），
与真机预览现行口径「Pad 横屏 3.1 / 露边 14dp」一致 → **现有适配数字本就是按这份稿子定的**。

## 2. 屏 × 画板矩阵（产物清单）

19 + 20 + 20 = **59 个整屏产物**（Phone 少一屏：稿子里「学习」是 Pad 独有）。

| # | 屏（规范名 / 稿中别名） | Phone | Pad 横 | Pad 竖 | 备注 |
| --- | --- | --- | --- | --- | --- |
| 01 | 欢迎页 | ✔ | ✔ | ✔ | 装机向导，底部 ActionBar 非导航栏 |
| 02 | 探索 | ✔ | ✔ | ✔ | 二级 Tab 首页 |
| 03 | 推荐（Phone 稿作「精选」） | ✔ | ✔ | ✔ | 命名统一取「推荐」 |
| 04 | 排行 | ✔ | ✔ | ✔ | Pad 用 SegmentedTab |
| 05 | 分类 | ✔ | ✔ | ✔ | |
| 06 | 游戏 | ✔ | ✔ | ✔ | |
| 07 | 妙玩（Pad 稿作「秒玩」） | ✔ | ✔ | ✔ | 命名统一取「妙玩」 |
| 08 | 学习 | ✘ | ✔ | ✔ | Pad 独有 |
| 09 | 搜索 | ✔ | ✔ | ✔ | Pad 有右侧 400dp detail 面板 |
| 10 | 搜索·输入 | ✔ | ✔ | ✔ | 带键盘（降级） |
| 11 | 搜索·输出 | ✔ | ✔ | ✔ | |
| 12 | 我的 | ✔ | ✔ | ✔ | Pad 双列卡片 |
| 13 | 设置 | ✔ | ✔ | ✔ | |
| 14 | 下载管理 | ✔ | ✔ | ✔ | |
| 15 | 应用更新 | ✔ | ✔ | ✔ | |
| 16 | 卸载管理 | ✔ | ✔ | ✔ | |
| 17 | 详情页·详情 | ✔ | ✔ | ✔ | hero 降级 |
| 18 | 详情页·评论 | ✔ | ✔ | ✔ | |
| 19 | 详情页·推荐 | ✔ | ✔ | ✔ | |
| 20 | 详情页·写评论 | ✔ | ✔ | ✔ | 带 Sheet + 键盘（均降级） |

命名不一致的三处（精选/推荐、妙玩/秒玩、详情页子屏命名）在生成器里统一成规范名，
别名写进屏数据的 `alias` 字段，不丢稿子信息。

## 3. 站点现状 vs 稿子

**已有对应（直接引用，零新增）**

| 稿中名 | 站点 key |
| --- | --- |
| `SectionTitleBar` | `list-section-title-bar` |
| `-AppCollectionElement` | `list-app-collection` |
| `PageList` | `list-item-app` |
| `ListIteTextM Element` | `list-ite-text` |
| `TextTab` / `SegmentedTab` | `tabs` |
| `SearchField` | `search` |
| `安装按钮` / Button | `button` |
| `P-BottomNavigationBar` | `bottom-navigation` |
| `BottomActionBarNormal` | `bottom-action-bar` |
| `重点内容突出卡` / `小编卡组` / `榜单小卡组` | `card-groups` |
| `Status Bar` / `ScrollOverlay` | `system` |
| `顶部/phone` / `顶部/pad` | `title-bar-secondary` + `search` 组合 |

**站点没有（本方案降级 + 标注，见 §8）**：系统键盘（360×294 / 1280×249）、
Sheet 弹层（`Sheet` + `oui_bg_modal` + `.SheetTitleBar`）、详情页 hero（详情卡 + 截图轮播 + 评分区）。

## 4. 功能放在哪里

**独立路由 `#device-preview`**，与 `#product-framework` 同级，**不进组件页**。

- 原因：整屏既不是 `#foundation` 也不是 `#variants`，塞进组件页就是复活已删除的「组合」模块
  （AGENTS.md §5），且整屏尺寸远超 200dp 卡片母版。ADR-001 决策 1 已定此调。
- 导航：在 `src/component-registry.js` 的 `navGroups` 里新增一组
  **「真机预览」**（置于「基础变量」之后、「研发交付」之前），组内只放 **1 个入口**
  「真机预览」（`#device-preview`）；换屏 / 换尺寸 / 换主题都是页内行为，不做成导航项。
- 右栏：**不输出 ON THIS PAGE**（AGENTS.md §5），页面自带左侧屏列表。
- 页面结构（`src/device-preview-page.jsx`，第四轮定稿）：

```
顶部工具条（左 → 右）：
  尺寸切换 [Phone 360×800 | Pad 竖屏 800×1280 | Pad 横屏 1280×800]
  当前屏名 + 缩放百分比
  组件待补折叠项（仅当当前屏用到站点暂缺的槽位时才出现）
  深浅切换 [浅色 | 深色]
────────────────────────────────────────────
舞台：一台虚拟设备居中（机身 + 唯一一块屏幕），屏幕内是站点真实组件
```

- 屏幕用 `transform: scale()` 做整体自适应（clamp 0.24–1），屏内坐标与设计值保持 1:1，
  缩放只发生在渲染层，不改变任何 token。
- 深链只用来选初始状态，不参与路由：`#device-preview?frame=pad-landscape&screen=study&theme=dark`。
- `main.jsx` 只加：`navGroups` 一行入口 + `React.lazy` 挂 `device-preview-page.jsx`
  + pageDescriptions 一条。不碰任何组件页渲染。

## 5. 架构：直接同源（ADR-001 方案 B 的落地形态）

不做「一屏挂多个 iframe」—— ScrollOverlay 铺满整屏、底部导航吸底、卡片阴影落页面背景
都是页面级效果，iframe 的层叠上下文穿不过去。

**最终做法：屏幕里直接渲染站点真实组件**。`device-preview.jsx` 从 `main.jsx` 取
`AppCollectionCard` / `ListItemAppSpecimen` / `SectionTitleBar` 等**同一个 React 实现**，
排布成整屏。组件一改，预览当轮 HMR 就变 —— 同源是运行期结构保证，不是靠构建戳兜住的新鲜度。

```
src/main.jsx ──── 站点真实组件（唯一实现）
      │
      ├→ 组件页卡片（现状不变）
      └→ src/device-preview.jsx  壳层 + 内容带，引用上面的组件
            ├→ device-preview-page.jsx   单台设备页面层（站点入口）
            └→ scripts/build-device-preview.mjs  ── 构建期 SSR 校验 + 归档产物
                                                    （不参与页面层渲染）
```

```
src/
  component-registry.js      ✔ 已落地（纯数据，Node 可 import；含「真机预览」导航组）
  layout-rules.js            ✔ 已落地（FRAMES / DEVICE_CHROME / SECTIONS / DEGRADED / MOTION / resolveShell）
  screens/index.js           ✔ 已落地（20 屏槽位编排 + 屏间跳转图）
  device-preview.jsx / .css  ✔ 已落地（壳层 + 内容带 + 交互设备，构建期 SSR 与运行期共用）
  device-preview-page.jsx/.css ✔ 已落地（单台设备的页面层）
  main.jsx                   ✔ 只加了导航组入口 + React.lazy 路由 + pageDescriptions 一条
scripts/
  build-device-preview.mjs   ✔ 已落地（构建期 SSR，校验屏数据 + 归档 59 个整屏产物）
  fetch-app-assets.mjs       ✔ 已落地（Apple 官方 API，取代 app-icon-filler 技能）
  build-device-preview-data.mjs ✔ 已落地（Apple 取数 → 图标 / 截图 / 文案）
  audit-device-preview.mjs   ✔ 已落地（屏数据契约审计，npm run audit:preview）
  watch-generated.mjs        ✔ 已落地（生成物变化时重跑 SSR 归档）
generated/device-preview/    ✔ 产物（已在 .gitignore）
```

**三条硬约束**（第一、二条就是用户决策 1 与「组件变、预览跟着变」的结构保证）

1. 屏数据 / 组件标记只能引用 `component-registry.js` 已登记的 key 与变体，
   **缺 key 直接构建失败**，不允许就地自造，也不允许引用手写样件。
2. Phone / Pad 差异必须走 `layout-rules.js`，**不得在屏数据里手抄间距/颜色/圆角/字重** ——
   `generated/tokens.css` 里 `@media` 数量为 0，Phone/Pad 是两组 token 并存
   （`--android-spacing-screen-margin-phone` / `-pad`）。这条把「组件变量全部来自本站」
   变成机器可验的约束，而不是人工约定。
3. 站点没有的组件走 §8 的降级槽位，槽位在构建期**强制要求 `degraded: true` 与 `note`**，
   漏标直接构建失败 → 保证「缺组件必有提示」。

## 6. 内容数据：单一来源 = Apple 官方商店

### 6.1 结论：改用 Apple 官方源，技能池与旧 CSV 一并停用（决策 4 / 6）

本轮实测两个源的完整度：

| 维度 | `skills-store-fetch-icon` 池 | Apple 官方 API |
| --- | --- | --- |
| 条目 | 126（静态） | 按需查询，无上限 |
| 图标 | ✔（本地 png） | ✔ `artworkUrl512` |
| 详情页截图 | ✘ | ✔ `screenshotUrls`（iPhone，实测 6–10 张）+ `ipadScreenshotUrls` |
| 长文案 | ✘（只有一句 desc） | ✔ `description`（实测微信 557 字） |
| 包名 | ✘ | ✔ `bundleId`（如 com.tencent.xin） |
| 类目 / 游戏判定 | 混在应用里，game 仅 12 | ✔ `primaryGenreName` / `genres`，`genreId=6014` 取游戏 |
| 评分 / 量级 | ✘ | ✔ `averageUserRating` + `userRatingCount` |
| 开发方 / 价格 | ✘ | ✔ `artistName` / `formattedPrice` |
| 稳定性 | 静态文件 | API 稳定（RSS 榜单源实测不稳定，不用） |

技能池**只有图标**，在决策 2、3 上都是空的 → 按决策 4 **停用该数据来源**，旧 165 条 CSV 一并删除，
`app-icon-filler` 技能**已删除**（它只服务 Figma 填充，且取数本来就依赖 Apple）。
唯一来源改为 **Apple 官方 API**（`itunes.apple.com`）。

**取数脚本已落地**：`prototype/lenovo-design-system/scripts/fetch-app-assets.mjs`（Node，无第三方依赖）。
实测通过：多轮类目搜索命中 100+ 应用、37 个游戏，图标 + 截图 + 文案 + bundleId 一次取齐。

- **分池（决策 6 的落地）**：按 `primaryGenreName === "Games"` 或 `genres` 含「游戏」判定，
  `--kind apps | games | mixed` 三选一，**两池互斥**，不再有「游戏混进应用」的问题。
- **图标**：`artworkUrl512` 派生 `<base>/<N>x<N>bb.png`，输出 `01.png…` + `manifest.json`
  （字段与旧技能一致：`index / file / app_id / name / desc / category / country / store_title / source_url`，
  其中 `desc` 取 Apple 描述首句，作为 Figma 描述层 / 列表副文案）。
- **元数据**：`--meta` 追加 `apps.json`，含 `bundleId / 截图(phone,pad) / 长文案 / 分类 / 评分 /
  开发方 / 价格 / storeUrl`，即真机预览的数据源。
- **落盘**：`generated/device-preview/media/<apps|games>/` 与 `.../data/apps.json`（构建期生成，不入库）。
- **联网策略（本轮决策 4）**：按需执行、结果缓存；`npm run build` **不联网**，保持离线快速。
- **撤销**：技能备份在 `output/_archive/app-icon-filler/`（`output/` 已 gitignore），真不需要可删。

### 6.2 素材覆盖：哪些来自真实数据、哪些需要兜底（决策 2 / 3）

| 素材 | 来源 | 状态 |
| --- | --- | --- |
| 应用图标 | Apple `artwork` | ✔ 真实 |
| 详情页截图轮播（Phone / Pad） | Apple `screenshotUrls` / `ipadScreenshotUrls` | ✔ 真实 |
| 卡片封面 / 首页应用卡 | Apple 截图或图标排版 | ✔ 真实 |
| 应用名 / 描述 / 分类 / 评分 | Apple | ✔ 真实 |
| 榜单数据 | Apple 类目热门（以评分量级 / 榜单排序） | ✔ 真实 |
| **首页 hero 主视觉** | Apple CN 无编辑内容（Today feed 实测 404） | 兜底：应用截图拼接，或 AI 生成 |
| **榜单插画** | 同上 | 兜底：同上 |

### 6.3 数量

**72 条 = 应用 52 + 游戏 20**，每条带 6–10 张详情截图。
依据：Phone 单屏可见图标最多约 28、Pad 约 48；20 屏无重复铺满约需 48，72 有富余且单屏内不重复。
游戏池用 `genreId=6014` 现取，不再受「池里只有 12 条」限制。
文案（应用名 / 描述）从 Apple 取，不进屏数据，保证「换源即可换文案」。

## 7. 交互动效规范（决策 5）

按 Material 3 / Android 3.0 默认定义，写入 `layout-rules.js` 的 `MOTION` 段：

| 档 | 时长 | 用途 |
| --- | --- | --- |
| fast | 150ms | 按压态、指示器、淡入淡出 |
| base | 250ms | 页面内转场、Tab 切换 |
| slow | 400ms | 全屏转场、Sheet 弹出 |

缓动：进入 `cubic-bezier(0.2, 0, 0, 1)`；退出 `cubic-bezier(0.4, 0, 1, 1)`；
滚动边界用弹簧回弹；页面转场用 shared axis。

**通用**：滚动惯性 + 到顶回弹；`ScrollOverlay` 随滚动位移渐进显隐（96/144/200dp 三档）；
按压态回弹；安装按钮 6 态状态流；顶部下载入口 6 态；页面进出转场（列表 → 详情）。

**Phone 专有**：二级 Tab 横滑 + 指示器连续位移；键盘弹出上推内容（降级态用静态占位 + 上移）；
搜索结果实时刷新。

**Pad 专有**：横竖屏旋转保留滚动锚点与当前 tab，不回到顶部；master-detail 左选右变；
Sheet 弹出 + 遮罩渐入 + 点遮罩关闭（降级为静态层）；指针 hover 态；
卡片架拖动 + 惯性 + 吸附对齐。

## 8. 降级与标注清单（决策 1 / 4）

真机预览里一律**显式标注**：构建期注入角标 + 屏数据里 `degraded: true` + `note`（漏标构建失败）。

| 缺口 | 影响屏 | 降级做法 |
| --- | --- | --- |
| 系统键盘 | 10 搜索·输入、20 写评论 | 用 `system` 安全区高度占位 + 角标「键盘组件待补」 |
| Sheet 弹层 | 20 写评论 | 页面级绝对定位层 + 既有遮罩色 token 占位 + 角标 |
| 详情页 hero | 17–20 详情页四屏 | `accessory-image` + 文本节点拼骨架 + 角标，不新造组件 |

工具条上的「降级标注」开关可整体隐藏/显示角标，方便对外演示时切换。

## 9. 性能与优化建议

**必须守住的一条**：59 个产物**共用同一份 CSS**，否则 256KB × 59 ≈ 15MB。
做法：`device-preview.css` 单文件 + 每个产物只内联自己的槽位 markup 与 `data-screen`。

**现有网页可优化/删除/修改项**（与真机预览解耦，单独提）：

- 删：旧数据链 —— `data/accessory/` 三 CSV、`generated/data/accessory-apps.json`、
  `AppDataPage` 与导航「应用数据源」页（换源后无用的第 5 处手抄）。
- 改：`build-tokens.mjs` 约 25 处文案里「165 条真实应用」等字样改成中性描述，
  避免 5 个交付包 README 出现已删数据的出处。
- 改：真机预览页做成 `React.lazy`，不拖慢首屏。
- 留：`ProductFrameworkPage` 不动（规则说明页，与真机预览职责不同）。
- 加：`npm run dev` 当前只在启动跑一次 `build:tokens`，加 `watch-generated.mjs` 补新鲜度。

## 10. 执行计划（P0–P5 全部已完成）

| 阶段 | 内容 | 产出 |
| --- | --- | --- |
| P0 ✔ | `layout-rules.js`（含 MOTION）+ `screens/index.js`（20 屏数据） | 版式与屏数据唯一来源 |
| P1 ✔ | `build-device-preview.mjs`（构建期 SSR）→ Phone 跑通 | 首个可用产物 |
| P2 ✔ | 补 Pad 横/竖版式规则，全 59 屏生成 | 全屏矩阵（归档） |
| P3 ✔ | `device-preview.jsx/.css` + 路由 + 降级标注 + 动效 | 可交互页面 |
| P4 ✔ | `fetch-app-assets.mjs` + `build-device-preview-data.mjs` 取数（分池 + 图标/截图摄取 + 缓存） | 真实内容（52 应用 + 20 游戏） |
| P5 ✔ | `watch-generated.mjs` + `audit-device-preview.mjs` | 新鲜度 + 审计 |

> P1 的 `component-markup.mjs` 已取消：最终不做「组件 → 静态 markup」这一层，
> 屏幕里直接渲染站点真实 React 组件，同源更彻底，也少一份要维护的实现。

## 11. 验收（默认只验改动点，不跑全量）

- `npm run audit:preview`：屏数据契约审计（槽位白名单、跳转目标存在、无硬编码设计值）。
- `npm run build:preview`：20 屏 × 3 尺寸全部生成、无缺失组件 key、CSS 只一份。
- 交互抽查（第四轮实测通过）：底部导航 Tab 换根（2026-10-21 起 Phone / Pad 均为 5 项）、
  点卡片进详情、详情二级 Tab 三项、
  返回、搜索入口；深色下机身/灵动岛/Home Indicator 取色正确。
- 同源验证：改一个组件源 → 组件页卡片与真机屏内同时变化（走 HMR，无需重建）。

## 12. 已确认（本轮）

1. **技能已被 Apple 替换并永久删除**：`app-icon-filler` 只被 `AGENTS.md §7` 引用、不在 git / 不在
   `skills-lock.json`；其取数本来就依赖 Apple lookup，池子只是 126 条 id 清单。已用
   `scripts/fetch-app-assets.mjs` 取代它，`AGENTS.md §7` 已改指向新脚本，技能目录已删除。
2. **素材边界接受**：Apple 素材仅作 demo 演示，不对外宣推、不当作自有品牌。
3. **hero / 榜单插画**：Apple 有详情截图（Phone 6–10 张 + iPad 若干），**优先用真实截图拼接**；
   只有纯装饰插画槽位才用 AI 兜底。
4. **构建期联网**：按需执行 + 缓存，`npm run build` 不联网。

## 13. 剩余待确认

### 已收敛（第三轮，用户把判断权交给我，据此定口径）

1. **素材入库策略** —— 图标与截图**都落 `generated/device-preview/media/`**（`generated/` 已
   gitignore，构建期生成、不入库），屏数据里同时保留 Apple CDN URL 作回退。
   图标体量小（72 × 512 ≈ 1–3MB），直接本地化；截图只下载**屏数据真正引用到的那几张**
   （不是每个应用的 6–10 张全下），因此实际入库约 120 张、约 5–8MB，不会撑爆仓库。
2. **详情页截图** —— **下载到本地**。理由：真机预览是给人上手演示用的，Apple CDN 断网就白屏，
   而按第 1 条只取引用到的图，本地化成本可控。CDN URL 仍写进数据，本地缺失时自动回退。
3. **数据规模** —— **72 条（应用 52 + 游戏 20）**。Phone 单屏最多可见约 28 个图标、Pad 约 48，
   20 屏铺满去重后约需 48 条，72 条有富余且保证单屏内不重复；不再加量，避免无谓的下载与体积。

> 三个口径都不改 §5 的三条硬约束，也不改产物数量（仍是 59 个），确认即可开跑 P1。

## 14. 壳层尺寸的同源方式（本轮新增结论）

写 P0 时发现：壳层尺寸**不需要新造 token，也不该在 CSS 里写死**，站点交付物里已经有权威值。

`generated/packages/<组件>/spec.json` 的 `variants[]` 带 `{ name, width, height, resource }`，
由 `build-tokens.mjs` 从同一份组件登记数据生成 —— 组件页、下载包、真机预览因此读的是同一处定义。

| 壳层 | 组件 spec | Phone | Pad |
| --- | --- | --- | --- |
| Status Bar | `system` / Status Bar | 360 × 30 | 360 × 30 |
| Home Indicator | `system` / Home Indicator | 360 × 16 | 360 × 16 |
| 顶栏 | `title-bar-secondary` / Phone·Pad | 320 × 56 | 800 × 86 |
| 二级 Tab 行 | `tabs` / Text Tab / 4 | 360 × 48 | 360 × 48 |
| 排行分段 Tab | `tabs` / Segmented Tab / 3 | 360 × 56 | 360 × 56 |
| 底部导航 | `bottom-navigation` / Phone·Pad | 320 × 86 | 320 × 86 |
| 底部操作条 | `bottom-action-bar` / 数量=1 | 360 × 88 | 360 × 88 |
| 搜索框 | `search` / Resting | 288 × 40 | 288 × 40 |

与设计稿实测一致：顶部 86dp（Pad）、二级 Tab 134 = 86 + 48。底部导航自 2026-11-10 起
按「insets.bottom + 14 + 56」推导，手势导航为 86dp；底部操作条仍为 88dp。`screen_margin`
（Phone 16 / Pad 30）与 `list_item_gap`（Phone 8 / Pad 16）本来就有响应式 token，直接用。

落地：`src/layout-rules.js` 的 `SHELL` 只声明「哪个壳层用哪个组件的哪个变体」，
`resolveShell(kind, specs)` 构建期解析成实际尺寸（已实测：phone / pad 两个形态全部命中，无缺失）。

## 15. P0 状态

`src/layout-rules.js` 已落地（121 行）：`FRAMES`（三画板）、`SHELL` + `resolveShell`、
`GRID`、`MOTION`、`SECTIONS`（槽位白名单，只能引用已登记组件 key）、`DEGRADED`、
`validateScreen`（缺 key / 漏标降级直接报错）。下一步 P1 即可开工。

## 16. 本轮：逐屏结构对齐（为什么慢、怎么提速、对齐到什么程度）

### 16.1 病因

前几轮的屏数据是从截图 + 肉眼手抄来的近似结构，一屏写 3~4 段；设计稿真实是 9~11 段。
少掉的那些段就是还原度上不去的那 50%。慢的主因也是这个流程：为了比对结构反复整屏截图，
图片进上下文既贵又看不出差异。

### 16.2 提速手段

把设计稿节点树落盘成文件（`05-docs/figma/raw/demo-preview-3185-34113.xml`，565 KB），
再写两个脚本从节点树直接算结构，全程零截图、零手抄：

- `scripts/figma/extract-demo-structure.mjs` — 导出每屏的「直接层 / 组件 / 文案」清单，
  可 `--tree <画板名>` 看单屏树、`--sections phone|pad` 看段落表。
- `scripts/figma/verify-screens-vs-figma.mjs` — 逐屏比对设计稿段数与屏数据段数，
  差异分「待补（pending）」和「口径差异（knownDiff，已写明原因）」两类，`--strict` 可当门禁。

配合的读取纪律：不再用图片回归做结构比对，结构一律走脚本输出。

### 16.3 用户六条要求的落地

1. 先对齐底层框架：新增 `src/layout-rules.js`（`FRAMES` / `SHELL` / `GRID` / `MOTION` /
   `SECTIONS` / `DEGRADED` / `validateScreen`），屏数据只能引用白名单槽位与已登记组件 key。
2. 再对齐 Figma：按 `verify-screens-vs-figma.mjs` 的输出逐屏改 `src/screens/bands.js`。
3. 首页「探索」频道整块换成 band demo（现为仓库内 `band-demo/`，见 16.5），不再用站点卡片自拼。
4. 精选 / 游戏精品+新游 / 秒玩小游戏+快应用 / Pad 教育共用一套模块，只在素材与标题上分开
   （`CHANNEL_TABS` + `channel()`）。
5. 素材去重：`planBands` 按屏 + 机型 + Tab 派生稳定种子，`pickApps` 用步长错开取池，
   保证同一屏内不出现重复应用、相邻屏不出现高度相似的一屏。
6. 组件库现有的先拼：`SECTIONS` 里没有对应组件的槽位一律登记成降级态并在屏内标注。

### 16.4 当前对齐结果

- `node scripts/figma/verify-screens-vs-figma.mjs --strict` → `ok:true`：
  40 项中 30 项段数完全一致，10 项是已登记的口径差异（原因逐条写在脚本的 KNOWN_DIFF_REASONS）。
- 一条额外修正：`detail-recommend` 的「大家都在用」应用集按机型分流（Phone 14 / Pad 19）。
- `npm run audit:preview` → `ok:true`（20 屏 / 3 画板 / 28 槽位 / 0 error）。
- `npm run build:preview` → `ok:true`（59 个产品、20 屏、来源 apple）。

### 16.5 探索频道：整块嵌入 band-demo

按用户要求，探索频道的内容区 1:1 用 band demo（原 `/Users/hangy/Cursor/二期改版`，现已并入本仓库 `band-demo/`），
站内不再自拼一套卡片：

- 屏数据：`src/screens/index.js` 的 explore 只写 `embed: "band-demo"`；`bands` 仍登记设计稿段数，
  供 `verify-screens-vs-figma.mjs --strict` 继续比对（phone 11 段 / pad 5 段）。
- 产物路径：`src/layout-rules.js` 的 `EMBEDS` → `/band-demo/index.html`；由 `public/band-demo`
  提供（`npm run build:band-demo` 从 `band-demo/` 构建，产物已进 .gitignore）。
- 壳层仍是站点组件：状态栏 / 顶栏 / 频道 Tab / 底部导航由站点渲染，只有内容区是 iframe，
  壳层的组件与变量照旧随站点变。
- 深浅模式：站点切主题时向 iframe `postMessage({ theme })`，嵌入页不重载；`?embed=1` 时
  二期不渲染自己的视图切换 / 刷新 / 主题按钮 / 栅格指示器。
- 列档：真机框用 CSS `zoom` 缩放，iframe 内部视口恒为 360 / 800 / 1280，因此列档稳定 ——
  Phone 1 卡/行；Pad 竖屏 2 卡/行且平分（嵌入时 `BandGrid` 传 `equalSplit`，
  `band-demo/src/components/band-grid/placement.ts` 用 `[1,1]` 占比）；Pad 横屏 3 卡/行（沿用 band demo 的 `[3,2,2]` 节奏）。
- 刷新方式：`npm run build:band-demo` 从 `band-demo/` 重新构建产物并校验入口带 embed 支持；
  `npm run dev` / `npm run build` 启动时会先跑一次，dev 下还会常驻 `vite build --watch`。
- 已知边界：内容区是独立文档，站点自己的卡片组件改动不会影响它；探索频道的素材与文案
  以二期 band demo 为唯一来源（用户确认「完全 1:1」）。
- DOM 探针抽查 `detail-recommend` 的 phone / pad-landscape：段数与降级标注均符合预期。

## 17. 二级导航 Tab 的内容带与壳层统一（2026-10-20）

用户提了三条：①排行 / 分类切二级 Tab 后页面数据不变；②排行 / 分类的顶栏与底部导航
没用精选频道那套壳层，看不到渐变的 `ScrollOverlay-Top-to-Bottom`；③排行内容区的行
不是设计稿那套 ListItemAppPage Element。

### 17.1 二级 Tab 内容带 `segmentedTabBands`

屏数据新增可选字段 `segmentedTabBands: { <二级 Tab 序> : band[] }`，内容写在
`src/screens/bands.js` 的 `SEGMENTED_TABS`，由 `src/screens/index.js` 挂到 ranking / category 两屏。
取带优先级是 **二级优先**：`segmentedTabBands[segTab]` → `tabBands[tab]` → `bands`
（`src/device-preview.jsx` 的 `sourceBands`）。切二级 Tab 时同步变化的有：`screenSeed`（拼上 `:segTab`）、
`planBands` 的依赖、滚动回顶、`measureEdge` / `measureInsets` 重算，以及进入动效的 `viewKey`
（`屏 : 一级 Tab : 二级 Tab`）。新增带只使用既有字段
（type / slot / entries / apps / frame / mode / title / count / pool / from / step），未扩 `BAND_FIELDS`。

- `ranking`：应用榜 = 应用池 19 行、游戏榜 = 游戏池 19 行（Phone）；Pad 竖屏各 18 行。
- `category`：应用 / 游戏各一套「分类筛选条 + 宫格」（Phone 应用 12 / 游戏 12；Pad 竖屏应用 44 / 游戏 20），
  游戏 Tab 的筛选条换成 Apple 官方 genres（`GAME_CATEGORY_NAMES`），另在 Pad 加分类左轨。
- `validateScreen` 把 `segmentedTabBands` 的每条带并入 `groups`，槽位白名单照旧校验；
  `scripts/audit-device-preview.mjs` 的数据池与 usedTypes 统计一并纳入。

### 17.2 排行 / 分类的壳层对齐精选频道

两屏补 `scrollUnderChrome: true`：内容区穿透到壳层之下，顶栏与底部导航压在其上，顶部出现
`.dp-scroll-top-overlay`（Phone 档 `system-demo-overlay-l` 200px、Pad 档 `m` 144px），
起点 `opacity: 0`，滚动后 `--dp-top-fade: 1` 渐显；底部沿用 `ShellBottomNav` 自带的
`ScrollOverlay-Bottom-to-Top`。`device-preview.css` 与壳层组件本次未改，只补了屏数据的开关。

### 17.3 排行行 = ListItemAppPage Element（几何核对）

Figma node `3198:79074`（排行 Phone 稿第一条 PageList 实例）与站点探针逐项相同：

| 项 | Figma | 真机预览 / 组件页 |
| --- | --- | --- |
| 行结构 | `PageList` → `ListItemAppPage Element` → `Frame` | `.list-item-app-specimen.is-page` |
| 行高 | 80 | 80（`h/xl`） |
| 图标 | 56 × 56，四周内缩 12 | `--list-item-app-page-icon-area: calc(56px + 12px * 2)` |
| 文案起点 | x = 80 | `.list-item-app-copy` left = 80 |
| 分割线 | `DividerInRow` x = 80，右端留一个 `list_item_gap`（Phone 8 / Pad 16） | `::after` left 80 / right `list_item_gap` |
| 线宽 / 线色 | 0.6 / `ui-basic/line/1` | `--android-stroke-width`（0.6px，缩放容器里报 0.59375px）/ `rgba(0, 0, 0, .06)` |

搜索态另走 `has-50-icon`（50 + 12 × 2），与稿子的搜索行一致。分隔线的胜出规则在
`src/styles.css` 的 `.list-item-app-specimen.is-page::after`（带 `!important`），
`device-preview.css` 里的同名规则被覆盖，属死代码，本次未动。

## 18. 游戏频道「分类 / 排行」停留本屏 + Segmented Tab / DividerInRow 间距（2026-10-20）

用户提了三条：①游戏频道点「分类」「排行」会跳回首页那套排行 / 分类屏；②Segmented Tab 上下的
padding 应为 `p_list_item_2`（8dp），现在为 0；③`ListItemAppPage` Element 的 `DividerInRow`
右端应留一个 `list_item_gap` 的间距。补充要求：改完同步到本地网站（非飞书）。

### 18.1 游戏频道四个一级 Tab 都在本屏换内容

`src/screens/index.js` 的 `SHELL_TAB_TARGETS.game` 原先把「排行 / 分类」指向首页那一套
`ranking` / `category` 屏，切 Tab 就换了屏、频道归属也跟着变。现改为
`["game", "game", "game", "game"]`：四个一级 Tab 都停在本屏换内容带，底部导航始终停在「游戏」。

### 18.2 一级 / 二级共用同一份内容带

`src/screens/bands.js` 把「游戏排行」「游戏分类」两块内容带抽成 `GAME_RANKING_BANDS` /
`GAME_CATEGORY_BANDS` 两个常量，`CHANNEL_TABS.game` 与 `SEGMENTED_TABS.ranking|category`
共用同一份（一级 Tab 与二级 Tab 两个入口内容一致，不重复维护）。只复用既有字段，
未扩 `BAND_FIELDS`。

### 18.3 Segmented Tab 上下 padding = `p_list_item_2`

`.dp-frame .tabs-demo-segmented` 补 `padding-block: var(--android-p-list-item-2)`（8dp）。
左右仍是原 `padding-inline`（Phone 14 / Pad 30）。

### 18.4 DividerInRow 右端内缩一个 `list_item_gap`

`.list-item-app-specimen.is-page::after`（`src/styles.css` 的胜出规则）右端由 `right: 0`
改为 `right: var(--android-spacing-list-item-gap-phone, 8px)`；Pad 在 `device-preview.css`
用 `.dp-frame-pad` 作用域覆盖为 `--android-spacing-list-item-gap-pad`（16dp）。
`ranking-three`（排行 3 行组）保持与按钮右端对齐的 `size_12`，本次未动。

实测（缩放容器里以 computed style 数字为准）：Phone `right: 8px`、Pad `right: 16px`，
左端仍 `80px`、线宽 `0.59375px`。该规则同时作用于组件页 `#list` 的 Page 样件，
与 Figma 一致（所有形态都收 `list_item_gap`）。


## 19. 游戏频道「排行」补三档榜单 Segmented Tab（2026-10-20）

用户提两条：①游戏频道的「排行」缺 Segmented Tab，要 **3 等分**，三个档位是
**畅销榜 / 热门榜 / 飙升榜**；②游戏频道的「排行」「分类」内容页要与首页的排行 / 分类一样。

### 19.1 三档榜单名来自用户口述，稿里没有

Figma 稿里游戏频道「排行」与精选同构，没有二级 Tab（游戏 Phone 4044:292562；
Pad 的那条 SegmentedTab 4109:128112 属首页排行屏，不是游戏频道）；
畅销榜 / 飙升榜 两个词在稿与仓库里都搜不到。按 §1.3「变体与组合只能由基础元素和组件拼接」，
这里没有新增组件：把首页排行已经在用的 Segmented Tab 组件再挂一份到游戏排行，
档位名由用户给定，属设计补充，不是与稿冲突。

### 19.2 segmentedTab.tabs：二级 Tab 只在指定一级 Tab 下出现

屏数据新增可选字段 segmentedTab.tabs: number[]：声明「在哪几个一级 Tab 序号下显示二级 Tab」。
游戏频道写 tabs: [2]，于是只有「排行」有榜单条，精品 / 新游 / 分类仍是
「频道 Tab + 内容」两行结构；首页排行 / 分类不写 tabs，保持「一进屏就有二级 Tab」。
解析放在渲染层（src/device-preview.jsx），不进 BAND_FIELDS、不走屏数据校验。

配套两条：二级 Tab 不显示时取数种子取 segTabKey = 0（在排行切过榜单再回精品，
精品内容不会因残留选中态换一批）；顶部 ScrollOverlay 档位按解析后的层数算，
游戏排行由 2 层变 3 层，Phone 自动升 L 档 200，与首页排行一致。

### 19.3 三档榜单的数据变化方式

游戏排行没有独立的 segmentedTabBands：三档共用 GAME_RANKING_BANDS，
切档只改 screenSeed 的取数起点，因此结构不变、顺序不同（同一屏内不重复游戏）。
实测 Phone：畅销榜首条 QQ飞车、热门榜 洋果子店ROSE～面包店开幕了、飙升榜 幸福小日子，
来回切回畅销榜数据一致；切档不影响精品 / 新游的内容。

### 19.4 排行 / 分类内容页与首页同构，取数仍用 game 池

两条内容带的结构与首页完全同源：排行 = 整宽 ListItemAppPage 行（page），
分类 = 分类筛选条 + Pad 左轨 + 分类宫格（chipsTab + categoryRail + grid）。
差异只在取数池（game）与条数：首页应用池 52 条，游戏池只有 20 条，
所以 Pad 首页排行 27 行、游戏排行取满池 20 行（超过 20 会重复同一游戏），
Phone 沿用与首页相同的 19 行；分类 Phone 宫格 12 张与首页相同，Pad 20 张 = 满池
（首页是 44 张）。分类名用游戏池 Apple 官方 genres（GAME_CATEGORY_NAMES），
不用首页的应用分类名。

### 19.5 排行整宽行的横向内距必须同源（2026-10-20 补）

「结构同源」不够，内距也要同源：整宽行列表的横向边距由 device-preview.css 一条按屏 id
的规则分档 —— 排行屏走 app_grid_padding（Phone 4 / Pad 18），其余屏走 screen_margin
（Phone 16 / Pad 30）。游戏频道屏 id 是 game，原先命中后者，同一份排行带在首页行宽 352、
游戏行宽 328。补两条 data-screen="game" 规则把排行整宽行归到 app_grid_padding 后两处等宽
（Phone 4 / 352，Pad 竖屏 18 / 764）。

选择器带 [data-mode="page"] 与 :not(.dp-category)：游戏屏里还有两处整宽行必须留在
screen_margin ——「分类」Tab 的 dp-category 段落（与首页分类同源，Pad 30 / 495）与
精品 / 新游的卡片行。判定口径：凡「与首页某一屏同构」的段落，内距也要与那一屏同源，
不能只看结构。

## 20. 搜索页「热搜精选」应用集改 S 档（2026-10-20）

搜索频道未输入态的「热搜精选」两行横滑应用集，Figma 稿里用的是 S 档应用集卡，
实现上当时沿用了常规宫格的 M 档，卡宽 82 / 图标 56 比稿大一档。本轮把它改回 S。

### 20.1 档位从哪来：屏数据字段 size

`AppCollectionCard` 的 size 原本写死 `"M"`。新增一个只传取值的屏数据字段 `size`：
屏数据声明 → `AppGrid` 解析 → 透传给 `AppCollectionCard`，取值与样式仍只来自站点组件
`.app-collection-card.size-s` / `.size-m`，不承载任何设计值（不进 token 体系）。
字段已登记进 `src/layout-rules.js` 的 `BAND_FIELDS` 白名单，写法与既有的 `titleSize` 一致。

- 实现路径：`src/screens/bands.js` 的 `BANDS.search[0]`（热搜精选）加 `size: "S"`；
  `src/device-preview.jsx` 的 `AppGrid` 增 `const size = band.size === "S" ? "S" : "M";`，
  `<AppCollectionCard size={size} />`。缺省仍是 M，所有其他宫格不受影响。
- 未改的地方：独立横向应用架 `appShelf`（L460 附近）与详情页单卡仍是 M；
  同屏第二段 `hotSearch`（应用榜 / 游戏榜）未动。

### 20.2 实测（只验改动点）

CDP 探针读真实 DOM：搜索屏 Phone 28 张卡全部 `size-s`，卡宽 76、图标 50×50、圆角 14
（`--android-r-m2`）；两行横滑结构完好（`grid-template-rows: 127px 127px`、
`grid-auto-flow: column`、`column-gap 0`、`padding-inline-start 4px` = 既有 `app_grid_padding`，
scrollWidth 1068 / clientWidth 360）。对照 featured 屏仍是 `size-m`、卡宽 82.66、图标 56×56 / 16，未受影响。
  `npm run audit:preview`：search / featured / game / ranking / category 0 error。

## 21. 搜索页「热搜精选」改用整卡数 + 图标露边反算卡宽（2026-10-20）

§20 把「热搜精选」应用集改成了 S 档，但当时卡宽仍是站点组件的固定值（S 档 76dp），
没有按项目既有的「整卡数 + 末卡图标露边」规则算。本轮把卡宽交回公式。

规则本身（`05-docs/card-groups-responsive-rule.md` §4.1、`src/layout-rules.js` 的
`APP_COLLECTION_COLUMNS`）没变：整卡数必须是 4 的倍数（Phone 4 / Pad 竖屏 8 / Pad 横屏 12），
末卡要露出下一张卡的**图标**一部分（Phone 8dp / Pad 15dp，取 `screen_margin / 2`）。
本轮只补上「两行横滑应用集」这一处还没套用该规则的载体。

### 21.1 与单行应用组的差异只有两处

- 图标宽从 56dp 换成 S 档的 50dp（`size_50`）：公式里的 `size_56` 换成 `size_50`；
  图标在卡内水平居中，所以露边按 `(卡宽 − 图标宽) ÷ 2` 折算。
- 行数由屏数据给（`rows: 2`），列仍取 4 的倍数，放不下的列留在轨道里横滑。

卡宽 =（轨道内容宽 + 图标宽 ÷ 2 − 图标露边）÷（整卡数 + 0.5），除数里的 0.5 是图标居中
带来的半卡偏移。实现落在 `.dp-app-grid[data-scroll="true"]`：整卡数由 JS 写成
`--dp-app-collection-count`（`APP_COLLECTION_COLUMNS[frameId]`），露边由 CSS 从
`screen_margin` 派生，卡自身放开站点组件的固定宽（与横向应用架同一处理）。

### 21.2 Pad 横屏的搜索屏是 400dp 浮窗

Figma 把 Pad 横屏的「搜索前 / 搜索中」做成右下的 400dp 浮窗（`SEARCH_FLOAT`），
400dp 放不下 12 整卡（单卡只剩 30 多 dp，50dp 图标会互相压叠并溢出浮窗）。
因此浮窗内的应用集回落到 Phone 口径：4 整卡 + 露 8dp。浮窗里的榜卡同样是单列、
走 Phone 的 16dp 屏边距，与这里保持同一套口径。

### 21.3 实测（三画板，CDP 读真实 DOM）

| 画板 | 整卡数 | 卡宽 | 图标 | 末卡图标露出（实测） |
| --- | --- | --- | --- | --- |
| Phone 360 | 4 | 82.875dp | 50 | 8.06dp |
| Pad 竖屏 800 | 8 | 93.17dp | 50 | 15.05dp |
| Pad 横屏（400dp 浮窗） | 4 | 88.66dp | 50 | 8.05dp |

结构未变：两行、`column-gap 0`、起始内距走 `app_grid_padding`（Phone 4 / Pad 18）、
28 张卡、轨道可横滑（Phone scrollWidth 1164 / clientWidth 360）。
与 §4.1 表里 M 档的单行组值（82.66 / 93.75）几乎重合，因为 S 档图标小 6dp 带来的偏移
恰好被公式里的 `图标宽 ÷ 2` 抵掉 —— 是公式的自然结果，不是抄来的数字。

### 21.4 未改

站点组件 `styles.css` 未动（覆写只写在真机这一层）；`layout-rules.js` 未动
（`APP_COLLECTION_COLUMNS` 已存在）；屏数据只保留 §20 的 `size: "S"`，未新增字段。
本轮未新增任何 token。

## 22. 搜索屏两处「模块上内距」的落点纠正（2026-10-20）

用户报两处：热搜精选区域多了一层上内距；热搜榜单卡的 16dp 加在了卡片内标题上方。

### 22.1 热搜精选紧贴二级 Tab

`.dp-band` 默认给每个内容带一个模块上内距（`spacing_list_item_padding`，Phone 8 / Pad 16）。
搜索屏第一段是「热搜精选」两行横滑应用集，设计稿里它紧贴二级 Tab，不带这一段间距。
新增一条：`.dp-frame[data-screen="search"] .dp-band[data-band="appGrid"] { padding-block-start: 0 }`。
只在搜索屏生效；其它屏的 `appGrid`（首页宫格、游戏宫格等）不受影响。

### 22.2 热搜榜单卡的 16dp 是「卡片组顶部」，不是卡内标题上方

依据 `05-docs/combination-spacing-rule.md` §2「卡片组顶部：动态 padding 8/16」，
这份间距属于**包含两张卡（应用榜 / 游戏榜）的整段区域**，不是卡片自身标题上方的内距。

- 站点组件 `src/styles.css` `.hot-search-card` 的内距从 `16 16` 改成 `0 16`：
  去掉标题上方的 16dp，只保留卡片下沿收口的 16dp（`spacing/p_list_item_4`）。
- 真机层 `src/device-preview.css` 给该段补上组顶部内距：
  `.dp-band[data-band="hotSearch"] { padding-block-start: var(--android-p-list-item-4) }`，
  Pad 版选择器同值并列，保证 Pad 断点下不被 `.dp-frame-pad .dp-band` 压回。

### 22.3 实测（CDP 读真实 DOM，phone / pad-portrait）

| 段 | 段上内距 | 标题上内距 | 格子上内距 | 卡内 `padding-block` |
| --- | --- | --- | --- | --- |
| 热搜精选 `appGrid` | 0 | 0 | 0 | — |
| 热搜榜单卡 `hotSearch` | 16dp | 0 | 卡片组 0 | 0 / 16dp |

两画板一致。`npm run build:tokens` 成功；`npm run audit:preview` 20 屏 0 error / 0 warning。

### 22.4 未改 / token

未新增 token：段上内距沿用既有 `--android-p-list-item-4`（16dp），
模块上内距沿用既有 `--android-spacing-list-item-padding-phone/pad`（8 / 16）。
未新增或删除任何组件、变体、内容。

## 23. 真机机身外壳：纯黑 + 圆角 32 + 外框统一 12（2026-10-21）

用户定稿的三处机身外壳调整（外壳是展示层，不属于设计系统组件，仍不占 token）：

1. **浅色模式机身色改纯黑**：`--dpv-hardware` 从 `color-graphite-8`（#646D79）换成
   `--color-on-lightcolor`（固定纯黑 #000000，「需要反色情况」的语义 token）。深色模式不变，
   仍取 `color-graphite-2`（#2B2E33）。
2. **Pad 机身外圆角改 32**：`DEVICE_CHROME.radius.pad` 从 `0.052`（短边比例）改成设计值 32；
   Phone 仍为 52。屏幕圆角 = 机身圆角 − 外框，Phone 40 / Pad 20。
3. **外框厚度统一 12**：`DEVICE_CHROME.bezel` 从 `0.032`（短边比例）改成设计值 12，
   Phone 与 Pad（竖屏 / 横屏）一致；原比例下 Pad 短边 800 会算成 26。
4. 去掉机身左右两侧的装饰侧键（音量键 / 电源键）：`DEVICE_CHROME.button`、
   `--dpv-button-*` 变量与 `.dpv-button` 样式一并移除，页面层不再渲染这两个 span。

实测（CDP 读真实 DOM，还原到画板坐标）：Phone 外框 12 / 圆角 52 / 机身 rgb(0,0,0)；
Pad 竖屏 12 / 32 / rgb(0,0,0)；Pad 横屏 12 / 32 / rgb(0,0,0)；深色模式 Phone 仍为 12 / 52 / rgb(43,46,51)。
四边外框实测等宽（缩放后左右 4.656 / 4.672px，差值是取整误差）。侧键节点数 0。

## 24. Phone 底部导航改为 5 项，与 Pad 一致（2026-10-21）

用户定稿：Phone 端底部导航也默认展示 5 个，与 Pad 保持一致。

`src/shell-components.jsx` 的 `BOTTOM_NAV_ITEMS` 原来 phone 4 项（首页 / 游戏 / 秒玩 / 我的），
pad 5 项；本轮把两份都指向同一份 5 项清单（首页 / 游戏 / 学习 / 秒玩 / 我的），
徽标仍在「我的」。列的等分走既有的 `--bottom-navigation-count`，不需要改样式。

实测（CDP 读真实 DOM）：Phone 导航项 5 个、`grid-template-columns` 5 等分（各 62px，缩放后），
「我的」带徽标 1；点「学习」换根到学习页，内容带完整（featureCard / gridTab / appShelf /
多段 rankingCards），指示条落在第 3 列。Pad 竖屏仍为 5 项，无变化。

边界：`study` 屏数据仍标 `padOnly: true`，只影响构建期归档产物与深链解析 ——
Phone 端通过导航点进去可以正常渲染，直接深链到 `screen=study` 仍会被回落到默认屏。

## 25. Pad 取消频道 Tab 的文字色跟随（2026-10-21）

上一轮确认过：频道 Tab（Text Tab）有一套按背景亮度切字色的机制 —— `readNavTone` 在 Tab 行
纵向中线取 3 个点，`surfaceToneAt` / `readEmbeddedTone` 取封面像素或背景色，
`toneForLuminance` 按 4.5 对比度决定 light / dark，结果写到 `data-theme`。
Pad 上它同样会触发：滚动到深色卡经过 Tab 行下方时字色会翻成白色。

本轮按定稿收窄适用范围：`readNavTone` 开头对 `frame.kind === "pad"` 直接返回 `theme`，
Pad 的频道 Tab 始终用页面主题色；Phone 的采样逻辑原样保留。

实测（CDP 滚动嵌入页，读 `data-theme` 与文字色）：

| 画板 | 0 | 200 | 600 | 1200 | 2000 |
| --- | --- | --- | --- | --- | --- |
| Pad 竖屏 | light | light | light | light | light |
| Pad 横屏 | light | light | light | light | light |
| Phone | light | dark | dark | light | light |

Pad 三处采样点不再翻转，文字始终保持 `rgba(0,0,0,.898)`；Phone 在 200 / 600 仍为白色（未回归）。

## 26. 顶部 ScrollOverlay L 档渐停点对齐 Figma（2026-10-21）

Figma 节点 `882-175896`（`遮罩位置=up l`，360×200）的渐变手柄起点在元素高度 50% 处，
面板显示的 `11% / 59% / 100%` 是手柄空间坐标，换算到元素高度是 `55.52% / 79.284% / 100%`。

`.system-demo-overlay-l` 原来写 `s3 0 / 50%`、`s2 74.893%`、`s1 100%`，现对齐为
`s3 0 / 55.52%`、`s2 79.284%`、`s1 100%`。S / M 两档不动。

实测：Phone 排行（三层壳层走 L 档）computed `background-image` 与上述一致、高度 200px；
Pad 走 M 档仍是 `50% / 75.159% / 100%`。

## 27. 搜索改成叠在频道层上，开关不再重建嵌入页（2026-10-21）

探索频道的内容是整块嵌入页（iframe）。原来搜索是把当前屏换掉，`screen` 一变嵌入页就卸载，
关掉搜索再挂回来——滚动位置与内容全部重来，看起来像刷新。

现在 `DeviceLive` 里分成两层：频道层固定在同一树位置（`searchBaseId` 取栈里最近一屏非搜索屏，
深链无来源时回落 explore），搜索 / 搜索结果只作为 `.dp-screen-top` 叠在上面。
整屏搜索下频道层 `visibility: hidden` + `pointer-events: none`，Pad 横屏浮窗下它就是背景页。

实测（CDP，iframe 打标记 + 先滚 300dp）：打开搜索后标记仍在、关闭后仍是同一节点、
`scrollTop` 保持 300；Pad 浮窗同样。改前打开搜索即 `no-iframe`，关闭得到新节点。

## 28. 频道根屏常驻：进出详情同样不重建嵌入页（2026-10-21）

§27 只覆盖了搜索，详情等压栈页面仍是直接换屏。本轮把保活口径改成「整条栈」：
`stackRootId = stack.length > 1 ? stack[0] : null`，栈底那一屏作为频道根屏常驻
（`.dp-screen-base`），当前屏作为 `.dp-screen-top` 叠在上面；栈回到一屏时根屏就是当前屏。
CSS 的隐藏条件从 `data-search` 改成 `data-layered`。

实测：探索嵌入页打标记 + 先滚 260dp → 用 `openApp` 打开详情（出现顶层屏）→ 标记仍在；
返回后同一 iframe 节点、标记不变、`scrollTop` 仍 260；搜索开 / 关回归通过。

## 29. 探索频道常驻：切频道回来也不重建（2026-10-21）

§28 的常驻只覆盖同一频道上的压栈页面，`switchRoot` 换频道时根屏仍会被换掉。
本轮把带 `embed` 的频道屏（目前只有探索）记在 `keptScreenId` 里，一旦进入过就一直挂在
`.dp-screen-base`；其余任何屏都以 `.dp-screen-top` 叠在上面。

Pad 浮窗背景页仍取来源频道：来源是常驻屏时复用它，否则单独画一层 `.dp-screen-backdrop`。
`DeviceScreen` 新增 `active` 入参，常驻层回到前台时只回位导航 / Tab 选中态，不动滚动位置。

实测：探索打标记 + 滚 420dp → 切「游戏」再切「首页」：同一 iframe 节点、标记不变、
`scrollTop` 仍 420、底栏选中回到首页；搜索与详情链路回归通过；
Pad 横屏从游戏开搜索时背景页是游戏、探索屏隐藏。

## 关联


- 关联 ADR: `05-docs/decisions/ADR-001-device-preview.md`
- 关联文档: `05-docs/grid-tab-adaptation-rule.md`、`AGENTS.md` §5
- 设计稿: Figma `JakQ1Sd8r5p7GmDxsX2CyR` node `3185:34113`
- 对照图: `output/figma-ref/00-canvas-overview.png`、
  `01-phone-home__pad-home__pad-mine.png`、`02-phone-search__pad-search__pad-detail.png`

