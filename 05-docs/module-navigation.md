# 模块查看导航

更新日期：2026-11-09。用于回答“在哪里看预览、查规则、改实现、找交付入口”。本页只维护入口，不复制业务数值。

## 使用顺序与规则归属

1. 先读 [AGENTS.md](../AGENTS.md)，它是项目协作规则的唯一权威来源。
2. 在下表按页面、业务卡片或组件名称找入口；链接到本地站点前需启动服务。
3. 当前业务规则读对应 Spec；公共适配规则读本文公共规则表。没有独立 Spec 的页面明确标记为“尚无独立业务 Spec”，不能把原型样例或历史记录当成已确认规则。
4. 实现说明、实施记录只用于定位代码和追溯；与现行 Spec 冲突时按 Spec，公共规则按 AGENTS.md 及其指定来源。

启动服务：在 `prototype/lenovo-design-system` 执行 `npm run dev`，默认端口4173。

预览链接默认 Phone 浅色。Pad 竖屏替换 `frame=phone` 为 `frame=pad-portrait`，横屏为 `frame=pad-landscape`；深色替换 `theme=light` 为 `theme=dark`。有交互前置条件的状态通过页面入口操作，不保证深链能重建任务或选中数据。

## 页面入口

页面清单对应 [screens/index.js](../prototype/lenovo-design-system/src/screens/index.js)；内容编排见 [screens/bands.js](../prototype/lenovo-design-system/src/screens/bands.js)，通用渲染和交互见 [device-preview.jsx](../prototype/lenovo-design-system/src/device-preview.jsx)，样式见 [device-preview.css](../prototype/lenovo-design-system/src/device-preview.css)。隐私与模式的专用内容见 [privacy-modes.jsx](../prototype/lenovo-design-system/src/privacy-modes.jsx)，弹窗预览入口见 [popup-preview.jsx](../prototype/lenovo-design-system/src/popup-preview.jsx)。以下“尚无独立业务 Spec”只说明文档覆盖，不表示该页面已经完整实现或验收。

| 页面／screen ID | 真机预览 | 规则与实现线索 |
| --- | --- | --- |
| 装机必备 · `welcome` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=welcome&theme=light) | 尚无独立业务 Spec；查屏数据和通用渲染 |
| 探索 · `explore` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=explore&theme=light) | 尚无独立业务 Spec；内容由 [band-demo](../prototype/lenovo-design-system/band-demo/) 嵌入，见[实施记录](device-preview-plan.md) |
| 精选 · `featured` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec；画板下方「资源加载态」可查看 Phone／Pad 横竖屏的 [PullToRefresh 加载反馈](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=6839-197756)：反馈条高 62dp，加载 2.5 秒后淡出淡入切换为「已为你推荐新的资源」，停留 1.5 秒后平滑收起 |
| 排行 · `ranking` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=ranking&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec |
| 分类 · `category` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=category&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec |
| 游戏 · `game` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=game&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec |
| 秒玩 · `play` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=play&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec |
| 学习 · `study` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=study&theme=light) | [卡片模块导航](#卡片模块与交付定位)、[公共规则](#公共规则与交付入口)；尚无完整独立频道业务 Spec |
| 我的 · `mine` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=mine&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 搜索 · `search` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=search&theme=light) | [搜索三态现行规则](search-page-rule.md) |
| 搜索 · 结果 · `search-result` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=search-result&theme=light) | [搜索三态现行规则](search-page-rule.md) |
| 下载管理 · `downloads` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=downloads&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 应用更新 · `updates` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=updates&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 已忽略更新 · `ignored-updates` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=ignored-updates&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 安装记录 · `install-history` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=install-history&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 空间管理 · `uninstall` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=uninstall&theme=light) | [我的体系 Spec](../spec/mine-page-spec.md)；[更新／安装记录实现说明](mine-update-history-implementation.md) |
| 设置 · `settings` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=settings&theme=light) | 尚无独立业务 Spec；[屏数据](../prototype/lenovo-design-system/src/screens/bands.js)；隐私确认见[弹窗 Spec](../spec/popup-dialog-spec.md) |
| 隐私与模式 · `privacy-modes` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=privacy-modes&theme=light) | 尚无独立业务 Spec；[屏数据](../prototype/lenovo-design-system/src/screens/bands.js)；隐私确认见[弹窗 Spec](../spec/popup-dialog-spec.md) |
| 关于我们 · `about` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=about&theme=light) | 尚无独立业务 Spec；[屏数据](../prototype/lenovo-design-system/src/screens/bands.js)；隐私确认见[弹窗 Spec](../spec/popup-dialog-spec.md) |
| 联系信息 · `contact-info` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=contact-info&theme=light) | 尚无独立业务 Spec；[屏数据](../prototype/lenovo-design-system/src/screens/bands.js)；隐私确认见[弹窗 Spec](../spec/popup-dialog-spec.md) |
| 添加桌面小部件 · `desktop-widgets` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=desktop-widgets&theme=light) | 尚无独立业务 Spec；[屏数据](../prototype/lenovo-design-system/src/screens/bands.js)；隐私确认见[弹窗 Spec](../spec/popup-dialog-spec.md) |
| 详情页 · 详情 · `detail-info` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-info&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 评论 · `detail-reviews` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-reviews&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 相关推荐 · `detail-recommend` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-recommend&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 沉浸式详情 · `detail-immersive-info` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-immersive-info&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 沉浸式评论 · `detail-immersive-reviews` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-immersive-reviews&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 沉浸式推荐 · `detail-immersive-recommend` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-immersive-recommend&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 详情页 · 不在架详情 · `detail-unlisted-info` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-unlisted-info&theme=light) | [不在架详情说明](detail-unlisted-brief.md)；[弹窗 Spec](../spec/popup-dialog-spec.md)；尚无完整独立详情业务 Spec |
| 详情页 · 不在架评论 · `detail-unlisted-reviews` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-unlisted-reviews&theme=light) | [不在架详情说明](detail-unlisted-brief.md)；[弹窗 Spec](../spec/popup-dialog-spec.md)；尚无完整独立详情业务 Spec |
| 详情页 · 不在架推荐 · `detail-unlisted-recommend` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-unlisted-recommend&theme=light) | [不在架详情说明](detail-unlisted-brief.md)；[弹窗 Spec](../spec/popup-dialog-spec.md)；尚无完整独立详情业务 Spec |
| 详情页 · 写评论 · `detail-write` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=detail-write&theme=light) | [弹窗 Spec](../spec/popup-dialog-spec.md)（说明／评论浮层）；主体尚无独立业务 Spec，查屏数据和实现 |
| 小编推荐 · 单应用 · `editor-single-detail` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=editor-single-detail&theme=light) | [AGENTS.md §10](../AGENTS.md#10-小编推荐二级详情路由--全局规则)；[模块命名与路由](module-groups.md) |
| 小编推荐 · 多应用 · `editor-multi-detail` | [打开](http://127.0.0.1:4173/#device-preview?frame=phone&screen=editor-multi-detail&theme=light) | [AGENTS.md §10](../AGENTS.md#10-小编推荐二级详情路由--全局规则)；[模块命名与路由](module-groups.md) |

## “我的”体系卡片定位

以下均在 [“我的”真机预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=mine&theme=light)；分支状态从画板下方 Chips 切换。实现符号用于在 `src/device-preview.jsx` 中搜索，不依赖易变行号。

| 模块 | 当前规则位置 | 实现符号／数据 |
| --- | --- | --- |
| 用户头像、昵称、脱敏账号、未登录 | [Spec：账号](../spec/mine-page-spec.md#qa-02-登录态头像文案) | `ProfileHeader`；`src/mine-page-data.js` 的 `maskAccount` |
| 待更新／下载管理图标 | [Spec：管理卡](../spec/mine-page-spec.md#qa-03--qa-04-待更新卡片)、[Pad图标规则](../spec/mine-page-spec.md#pad-管理卡图标展示) | `StatTiles`；`updateAppRecords`；`downloadTaskRecords` |
| 空间管理卡、低空间状态、去清理／去查看 | [Spec：空间管理](../spec/mine-page-spec.md#qa-05-空间管理卡片)、[空态](../spec/mine-page-spec.md#空间清理空态) | `StorageCard`；`src/mine-page-data.js` |
| 我的小游戏／我的壁纸 | [Spec：数量及补齐](../spec/mine-page-spec.md#9-我的小游戏与我的壁纸展示数量2026-11-03-确认) | `IconShelf`／`WallpaperShelf`／`MinePair` |
| 其他服务、新消息／发现新版本 | [Spec：当前实现](../spec/mine-page-spec.md#3-当前原型事实不是新增业务决策) | `ServiceGrid`；服务图标在 `public/device-preview/mine/services/` |
| 应用更新：系统／推荐分组、批量操作 | [Spec §7](../spec/mine-page-spec.md#7-应用更新列表与批量操作2026-11-03-确认) | `DownloadList`／`updateAppRecords`／`InteractiveDevice` 的 `updateSession` |
| 空间管理：筛选、多选、空态、卸载确认 | [Spec：空间清理](../spec/mine-page-spec.md#空间清理空态)、[弹窗 Spec](../spec/popup-dialog-spec.md) | `ChipsTab`／`UninstallList`／`DeviceScreen`；`uninstallFilter`、`uninstallModalOpen` |

## 组件与基础变量

组件列表对应 [component-registry.js](../prototype/lenovo-design-system/src/component-registry.js)。规格、变体与来源先看站点组件页；源码实现主要在 [main.jsx](../prototype/lenovo-design-system/src/main.jsx)，引用与包映射查登记表 `componentReferences`，不从历史演示样件另造组件。

| 组件 | 站点入口 |
| --- | --- |
| 按钮 | [#button](http://127.0.0.1:4173/#button) |
| 搜索 | [#search](http://127.0.0.1:4173/#search) |
| Switch | [#switch](http://127.0.0.1:4173/#switch) |
| Tag | [#tag](http://127.0.0.1:4173/#tag) |
| Menu | [#menu](http://127.0.0.1:4173/#menu) |
| Toast | [#toast](http://127.0.0.1:4173/#toast) · [定位与层级规格](../spec/toast-spec.md) |
| Tab | [#tabs](http://127.0.0.1:4173/#tabs) |
| List | [#list](http://127.0.0.1:4173/#list) |
| 卡片组 | [#card-groups](http://127.0.0.1:4173/#card-groups) |
| 徽章 | [#badge](http://127.0.0.1:4173/#badge) |
| 图标 | [#icon](http://127.0.0.1:4173/#icon) |
| System | [#system](http://127.0.0.1:4173/#system) |
| Bottom Navigation | [#bottom-navigation](http://127.0.0.1:4173/#bottom-navigation) |
| Bottom Action Bar | [#bottom-action-bar](http://127.0.0.1:4173/#bottom-action-bar) |
| Checkbox | [#checkbox](http://127.0.0.1:4173/#checkbox) |
| Empty State | [#empty-state](http://127.0.0.1:4173/#empty-state) |
| Pull to Refresh | [#pull-to-refresh](http://127.0.0.1:4173/#pull-to-refresh) |
| Accessory Image | [#accessory-image](http://127.0.0.1:4173/#accessory-image) |
| TitleBarSecondary | [#title-bar-secondary](http://127.0.0.1:4173/#title-bar-secondary) |
| Player | [#player](http://127.0.0.1:4173/#player) |
| Sidebar | [#sidebar](http://127.0.0.1:4173/#sidebar) |

| 规范／流程 | 站点入口 |
| --- | --- |
| 全局交互规范（弹窗 · 转场 · 刷新 · 阴影） | [#popup-motion](http://127.0.0.1:4173/#popup-motion) · [合并稿](merged-popup-motion-spec.md) |

| 基础变量／数据 | 站点入口 |
| --- | --- |
| 颜色 | [#colors](http://127.0.0.1:4173/#colors) |
| 间距 | [#spacing](http://127.0.0.1:4173/#spacing) |
| Responsive | [#responsive](http://127.0.0.1:4173/#responsive) |
| Sizing | [#sizing](http://127.0.0.1:4173/#sizing) |
| Width | [#width](http://127.0.0.1:4173/#width) |
| Height & Radius | [#height-radius](http://127.0.0.1:4173/#height-radius) |
| 字体 | [#typography](http://127.0.0.1:4173/#typography) |
| 颜色与效果样式 | [#styles](http://127.0.0.1:4173/#styles) |
| 应用数据源 | [#app-data](http://127.0.0.1:4173/#app-data) |

变量源见 [tokens/variables/latest](../tokens/variables/latest/) 与 [tokens/styles/latest](../tokens/styles/latest/)；token 使用说明见 [导入与使用指南](../token-import-and-usage-guide.md)。生成目录不是手工维护源。

## 卡片模块与交付定位

稳定标识以 [module-groups.js](../prototype/lenovo-design-system/src/module-groups.js) 为准，屏数据通过 `moduleGroup` 引用；查找屏内 `data-module-group` 可对应模块。命名与路由说明见 [module-groups.md](module-groups.md)，尺寸、取整、露边以公共规则为准，不以历史表格覆盖现行规则。

| 模块 ID | 名称 | 查看位置／交付生成器 |
| --- | --- | --- |
| `v2_highlight_immersive` | V2-重点突出位卡-沉浸式 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_icon_text` | V2-Grid Tab | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_app_one` | V2-单行横滑应用集 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_app_three` | V2-榜单卡组-3行组 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_editor_app` | V2-小编推荐-多应用 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_app_rank` | V2-排行卡 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_highlight_normal` | V2-重点突出位卡-常规 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_editor_text` | V2-小编推荐-文本 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_editor_one_app` | V2-小编推荐-单应用 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_mine_management` | V2-我的主页-核心管理卡片组 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=mine&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-mine-storage-delivery.mjs) |
| `v2_download_manager` | V2-下载管理-任务与应用推荐组 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=downloads&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-download-manager-delivery.mjs) |
| `v2_storage_uninstall` | V2-空间管理与卸载确认弹窗 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=uninstall&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-mine-storage-delivery.mjs) |
| `v2_highlight_game_booking` | V2-游戏预约 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_grid_banner` | V2-田字格卡组 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-featured-modules.mjs) |
| `v2_secondary_page_app_list` | V2-二级页面应用列表 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=featured&theme=light)（点任意标题右侧「更多」进入） · 无单模块包 |
| `v2_search_result_app_list` | V2-搜索结果应用列表 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=search-result&theme=light) · 无单模块包 |
| `v2_app_rank_list` | V2-排行应用列表 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=ranking&theme=light) · 无单模块包 |
| `minigame_horizontal_media_list` | Minigame-重点内容突出卡-沉浸式 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=play&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-play-delivery.mjs) |
| `minigame_topics` | Minigame-小编推荐-多应用 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=play&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-play-delivery.mjs) |
| `minigame_column_icon_list` | Minigame-榜单卡组-3行组 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=play&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-play-delivery.mjs) |
| `minigame_tops`（别名 `minigame_categories`） | Minigame-榜单卡组-排行卡 | [预览](http://127.0.0.1:4173/#device-preview?frame=phone&screen=play&theme=light) · [生成器](../prototype/lenovo-design-system/scripts/build-play-delivery.mjs) |

## 公共规则与交付入口

| 查什么 | 当前入口 |
| --- | --- |
| 项目规则、验证范围 | [AGENTS.md](../AGENTS.md) |
| 页面壳层／Phone与Pad适配 | [page-shell-adaptation.md](../prototype/lenovo-design-system/docs/page-shell-adaptation.md) |
| 横向卡片取整、露边、数量不足 | [global-horizontal-card-rule.md](global-horizontal-card-rule.md)；[推导与实测](card-groups-responsive-rule.md) |
| 滚动末尾留白 | [scroll-tail-clearance-rule.md](scroll-tail-clearance-rule.md) |
| Grid Tab | [grid-tab-adaptation-rule.md](grid-tab-adaptation-rule.md) |
| 弹窗尺寸、遮罩、详情例外 | [popup-dialog-spec.md](../spec/popup-dialog-spec.md)；[弹窗预览](http://127.0.0.1:4173/#popup-preview) |
| 应用详情 · 礼包状态、布局和领取流程 | [gift-tab-spec.md](../spec/gift-tab-spec.md) |
| 新版菜单命名与ID | [menu-information-naming.md](menu-information-naming.md) |
| Android XML、Demo、ZIP格式 | [AGENTS.md §8](../AGENTS.md#8-研发交付包规则触发即执行全局通用)、[交付标准](delivery-package-standard.md)、[交付规则](delivery-package-rule.md) |
| XML与下载入口 | [站点 Android XML](http://127.0.0.1:4173/#xml)、[来源追溯](http://127.0.0.1:4173/#source)；生成产物在 `prototype/lenovo-design-system/generated/`，包内容以各包 manifest 为准 |
| 搜索／详情／秒玩／弹窗交付实现 | `scripts/build-search-delivery.mjs`／`build-detail-delivery.mjs`／`build-play-delivery.mjs`／`build-popup-dialog-delivery.mjs`（均在应用目录） |
| 工具协作与长会话交接 | [workflow.md](workflow.md)、[handoff-list-modules.md](handoff-list-modules.md)（List交接，非全项目现行规格） |

## 维护约定

新增页面时同步本页页面表与 `SCREENS`；新增组件时同步组件表与登记表；调整业务规则只修改对应 Spec，导航保留链接。实施日志注明日期及被替代规则；不得把同一规则复制到多个 README。本文的入口完整性不代表每个页面已具备完整业务 Spec、已交付或已验收。
