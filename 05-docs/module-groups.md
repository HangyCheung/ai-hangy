# 卡片模块命名与历史规则

> 当前完整模块清单与预览／交付入口见[模块查看导航](module-navigation.md#卡片模块与交付定位)。本页保留精选频道的命名和历史数值表；横滑尺寸、露边及数量不足以[全局横滑规则](global-horizontal-card-rule.md)和AGENTS.md为准，不以本表的旧小数覆盖现行规则。
>
> 权威数据：`prototype/lenovo-design-system/src/module-groups.js`。
> 屏数据通过 `moduleGroup` 字段引用这里的 id；真机预览节点同时输出 `data-module-group`。
> 研发、设计、测试沟通统一使用 `v2_*`（应用）/ `minigame_*`（秒玩）标识。

## 卡片类型字段

| group_type_code | group_type_name |
| --- | --- |
| `v2_highlight_immersive` | V2-重点突出位卡-沉浸式 |
| `v2_icon_text` | V2-Grid Tab |
| `v2_app_one` | V2-单行横滑应用集 |
| `v2_app_three` | V2-榜单卡组-3行组 |
| `v2_editor_app` | V2-小编推荐-多应用 |
| `v2_app_rank` | V2-排行卡 |
| `v2_highlight_normal` | V2-重点突出位卡-常规 |
| `v2_editor_text` | V2-小编推荐-单个 |
| `v2_editor_one_app` | V2-小编推荐-单应用 |
| `v2_highlight_game_booking` | V2-游戏预约 |
| `v2_grid_banner` | V2-田字格卡组 |
| `v2_secondary_page_app_list` | V2-二级页面应用列表 |
| `v2_search_result_app_list` | V2-搜索结果应用列表 |
| `v2_app_rank_list` | V2-排行应用列表 |

应用卡片使用 `v2_` 开头的 `group_type_code` 与 `V2-` 开头的 `group_type_name`；
秒玩 / 小游戏卡片独立使用 `minigame_` 开头的 `group_type_code` 与 `Minigame-` 开头的展示名。
`group_type_code` 是研发使用的稳定标识，`group_type_name` 是展示名。

| ID | 模块 | 标题 | 卡片 | 适配 | 露边 |
| --- | --- | --- | --- | --- | --- |
| `v2_highlight_immersive` | 重点突出位卡-沉浸式 | 精选首位不显示 SectionTitleBar；位于其他非头部位置时必须显示 SectionTitleBar，标题由屏数据提供 | CardGroupImmersive · 封面 + 播放 + 应用行 | 328 / 362 / 396dp 宽 · 246dp 高；Phone 1.1 / Pad 竖屏 2.1 / Pad 横屏 3.1 | Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp |
| `v2_icon_text` | Grid Tab | 无段落标题；模块只有 Grid Tab 本体 | Grid Tab · 图标 + 文字入口 | Phone 360 / Pad 800 / Pad 横屏 1280 宽 · 40dp 高；按宽度铺满内容区 | 无露边 |
| `v2_app_one` | 横向应用架 | SectionTitleBar 标题 + 单行 AppCollection | AppCollectionCard · M 档 | 卡宽 82.66 / 93.75 / 102.16dp；整卡数 Phone 4 / Pad 竖屏 8 / Pad 横屏 12 | 下一张图标露出 Phone 8dp / Pad 竖屏 15dp / Pad 横屏 15dp |
| `v2_app_three` | 榜单卡组 · 3 行组 | SectionTitleBar 标题 + 每组 3 条 ListItemApp Page | RankingCardGroup · 3 行组 | 组宽 336 / 377.5 / 411.66dp；组数 Phone 1 / Pad 竖屏 2 / Pad 横屏 3；组间距 0 | 下一组第一行 APP icon 露出 8 / 15 / 15dp（等于 `screen_margin / 2`）；组边缘对应 20 / 27 / 27.03dp |
| `v2_editor_app` | 小编推荐 · 多应用 | SectionTitleBar 标题 + 卡内小编推荐文案 | CardGroupEditorMulti · 封面 + 文案 + 4 个应用图标 | 328 / 362 / 396dp 宽 · 246dp 高；内容卡片并列三档 | Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp |
| `v2_app_rank` | 排行卡 | 卡内 SectionTitleBar 大 + 3 条 ListItemApp Card | RankingCardGroup · 排行卡 | 整数卡宽 Phone 261 / Pad 竖屏 315 / Pad 横屏 365dp · 246dp 高；最小宽 261dp | Phone 75dp / Pad 竖屏 108dp / Pad 横屏 107dp |
| `v2_highlight_normal` | 常规卡 | SectionTitleBar 标题 + 封面应用行 | CardGroupRegular · 封面 + 应用行 | 328 / 362 / 396dp 宽 · 228dp 高；内容卡片并列三档 | Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp |
| `v2_editor_text` | 小编推荐 · 单个 | SectionTitleBar 标题 + 卡内小编推荐主标题与辅助文案 | CardGroupEditorSingle · 封面 + 文案 | 328 / 362 / 396dp 宽 · 184dp 高；内容卡片并列三档 | Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp |
| `v2_highlight_game_booking` | 游戏预约 | SectionTitleBar「游戏预约」+ 常规卡 | CardGroupRegular + ListItemApp Page 两字段：应用名 → 预约时间 | 328 / 362 / 396dp 宽 · 228dp 高 · 图标 50dp；文本组间距 3px，无分隔线，按钮「预约」 | Phone 8dp / Pad 竖屏 14dp / Pad 横屏 14dp |
| `v2_grid_banner` | 田字格卡组 | SectionTitleBar 标题 + 田字格卡横滑组 | GridBannerCard · 双色渐变背景 + 顶部居中标题 + 底部 160×106 裁切素材（按设计素材窗口裁切，不整图缩放） | Phone 160×160dp / Pad 竖屏 172.75×160dp / Pad 横屏 189.83×160dp；标题 title3/bold 20dp，只有距顶 30dp 的上内距；素材安全区 160×106dp；轨道末端留 screen_margin 安全区 | Phone 8dp / Pad 竖屏 15dp / Pad 横屏 15dp（等于 `screen_margin / 2`） |

## 应用列表类模块组（3 个）

三者版式同源：整宽 `ListItemAppPage` 行，**单列 / 双列 / 三列只随窗口宽度变**
（Phone 1 / Pad 竖屏 2 / Pad 横屏 3），行列间距 0，内容区左右内距 4 / 18dp，
不做横滑露边，也不是卡片组。差别只有字段数与图标尺寸：

| group_type_code | 模块 | 入口来源 | 字段 | 图标 |
| --- | --- | --- | --- | --- |
| `v2_secondary_page_app_list` | 二级页面应用列表 | `v2_app_three` / `v2_icon_text` / `minigame_column_icon_list` 的「更多」进入的二级页 | 3 个：名称 + 辅助信息 + 一句话描述（一句话描述可替换 Tag 标签） | 50×50dp |
| `v2_search_result_app_list` | 搜索结果应用列表 | 搜索页提交后的结果页 | 3 个：名称 + 辅助信息 + 一句话描述（一句话描述可替换 Tag 标签） | 50×50dp |
| `v2_app_rank_list` | 排行应用列表 | 排行频道（应用榜 / 游戏榜） | 2 个：名称 + 一句话描述；或名称 + Tag 标签 | 56×56dp |

- 三者在屏数据里都走 `appRows` + `mode: "page"`，真机预览输出对应的 `data-module-group`。
- `v2_secondary_page_app_list` 与 `v2_search_result_app_list` 用 `compactIcon` 切到 50dp 图标
  （`--android-size-50` + `r/m2`）；`v2_app_rank_list` 不传该字段，走 Page 行默认 56dp
  （`--android-size-56` + `r/m3`）。
- 三者都不进单模块交付包（`delivery: false`），与 `build-featured-modules.mjs` 的
  11 个交付模块分开维护。

### 排行卡标题二级页

`v2_app_rank` 与 `minigame_tops` / `minigame_categories` 的卡内标题（文字 + 尾缀）
点击后进同一张排行卡二级页，内容区固定用 `v2_secondary_page_app_list`。
应用与秒玩共用这张页面，只靠行语义区分：

| 来源 | `appType` | 行语义 |
| --- | --- | --- |
| 应用排行卡 `v2_app_rank` | 应用 | 安装按钮 · 方形图标 50dp |
| 秒玩排行卡 `minigame_tops` / `minigame_categories` | 秒玩 / 小游戏 | 蓝色「秒玩」按钮 · 圆形图标 50dp |

- 二级页标题取被点的**卡内标题**（秒玩「分类精选」是「角色扮演」「动作冒险」等），
  不取外层段落标题。
- 卡面空白处的点击仍进第一行应用的详情，原行为不变；只有标题行改为进列表页。
- 组件页排行卡标题仍走检查面板，不接这条跳转。

## 秒玩 / 小游戏模块组（4 个）

秒玩使用小游戏专用命名，不能复用应用侧的 `v2_*`。
`minigame_tops` 与 `minigame_categories` 已合并为同一套 UI，任一名都指向同一张排行卡；
`minigame_categories` 作为别名保留，用于兼容旧数据。

| group_type_code | 模块 | 卡片 | 适配 |
| --- | --- | --- | --- |
| `minigame_horizontal_media_list` | 重点内容突出卡 · 沉浸式 | MinigameCardImmersive · 封面 + 播放 + 应用行 | 328 / 362 / 396dp 宽 · 246dp 高；圆形小游戏图标 + 蓝色「秒玩」按钮 |
| `minigame_topics` | 小编推荐 · 多应用 | MinigameCardEditorMulti · 封面 + 65dp 文案 + 0.6dp 分隔线 + 74dp 四图标区 | 328 / 362 / 396dp 宽 · 246dp 高；图标 50dp 圆形，按实际图标数均分 |
| `minigame_column_icon_list` | 榜单卡组 · 3 行组 | MinigameCardThreeRow · 每组 3 条 ListItemApp Page | 组宽 Phone 336 / Pad 竖屏 378 / Pad 横屏 412dp；组间距 0 |
| `minigame_tops`（别名 `minigame_categories`） | 榜单卡组 · 排行卡 | MinigameCardRanking · 卡内标题 + 3 条应用行 | 整数卡宽 Phone 261 / Pad 竖屏 315 / Pad 横屏 365dp · 246dp 高 |

## 确认范围

- 应用内容区 11 个卡片模块组、3 个应用列表模块组、秒玩 / 小游戏 4 个模块组都有稳定命名、卡片结构和适配规则。
- 10 个卡片模块有露边规则；`v2_icon_text` 是整宽入口行，无露边。
- 标题按位置和屏数据声明：`v2_highlight_immersive` 在精选首位没有独立段落标题；
  放到其他非头部位置时必须显示 SectionTitleBar。其余 10 个模块有 SectionTitleBar 或卡内标题。

## 小编推荐二级详情路由

| 模块 | 二级页 |
| --- | --- |
| `v2_editor_one_app` | 固定进入 `editor-single-detail`（小编推荐 · 单应用详情） |
| `v2_editor_app` | 固定进入 `editor-multi-detail`（小编推荐 · 多应用详情） |
| `v2_editor_text` | 随机进入上述两个详情页之一，是它们的另一个入口；头部跟随选中的卡型 |

Pad 点击任一小编卡片直接进入独立二级页，不使用页内浮窗。二级页整页平铺：
横屏图片区 / 内容区各占 50%，竖屏图片区 40% / 内容区 60%；两种方向的内容轨道
最大展示宽度均为 560dp。Phone 仍保留原页内浮层。

Pad 竖屏头图背景及底部应用信息区底色左右通栏；标题 / 描述、单应用行内容或
多应用图标轨道收进与正文一致的 560dp 居中轨道，不把底色带一起缩窄。头图随正文
向上滚走；关闭 / 外部动作 Title Bar 固定在页面顶部，容器高度固定 56dp，不随头图
隐藏。滚动后顶部显示 96dp 的 ScrollOverlay-Top-to-Bottom。Status Bar 与 Home
Indicator 不额外铺底色，机身根容器保持透明。

Pad 小编详情内容区铺满整机，Status Bar 与 Home Indicator 绝对覆盖，不占文档流。
Pad 横屏左侧背景图四边铺满，底部应用信息填充色也左右与底部全铺；只有叠加内容
（标题文案、单应用行或多应用图标轨道）左右与底部各留 `screen_margin`（30dp）；
右侧顶部为与内容等宽的 56dp Title Bar 操作浮窗，
容器左右无额外 padding；正文与其间距 0 且首个内容组上内距 8dp。右侧滚动层铺满整栏，
正文位于遮罩下方，向上滚动到画板边缘时裁切。遮罩只在右侧 50% 内容栏内、从画板
最顶边开始显示 96dp 的 ScrollOverlay-Top-to-Bottom，未滚动时隐藏。Phone 保持原
浮层和整卡滚动规则。Pad 页面级小编详情切到 Phone 时退回来源页，不能复用 Pad
页面栈；切换画板同时清空另一端未关闭的浮层。小编详情进入 / 退出统一使用
`scale(.96)→1 + fade-in` 与 `scale(1)→.96 + fade-out`，不使用横向推入 / 推出。

## 精选页内容区顺序（2026-10-28）

精选页按以下 15 段排列；`v2_app_three` 重复出现，负责把卡片组隔开，末尾固定以三行组收口。

1. `v2_highlight_immersive`（无标题）
2. `v2_icon_text`（无标题）
3. `v2_app_one`（大家都在用）
4. `v2_app_three`（发现实用好应用）
5. `v2_editor_app`（精选游戏推荐）
6. `v2_app_rank`（人气应用榜）
7. `v2_highlight_normal`（精选游戏推荐）
8. `v2_app_three`（发现实用好应用）
9. `v2_grid_banner`（热门专区）
10. `v2_app_three`（发现实用好应用）
11. `v2_editor_text`（精选游戏推荐）
12. `v2_app_three`（发现实用好应用）
13. `v2_editor_one_app`（精选游戏推荐）
14. `v2_app_three`（发现实用好应用）
15. `v2_highlight_game_booking`（游戏预约）

其它一级频道仍使用 `featuredChannel` 的默认骨架，不跟随这份精选顺序。
