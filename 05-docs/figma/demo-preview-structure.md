# 设计稿逐屏结构（Figma · Demo Preview 画布 3185:34113）

> 「真机预览」的拼接依据。这份文件不手写，来自 Figma 画布节点树。
>
> 复现方式：调用 figma_get_metadata(fileKey=JakQ1Sd8r5p7GmDxsX2CyR, nodeId=3185-34113)，
> 取回包 <canvas> 正文，按缩进解析：顶层 frame = 页面（缩进 2），其子树里的 instance /
> component 节点就是「这一屏用了哪些设计系统组件」，同名合并计数。
> 回包偶发被截断成 45 字符（只回当前选中节点），重试即可拿到完整 55 万字符正文。
>
> 画布共 40 个页面 frame：Phone 360×782 × 20，Pad 1280×800（横屏）× 20。
> 设计稿里没有 Pad 竖屏 800×1280 的画板，Pad 竖屏由站点响应式变量派生。

## 一、设计元素 → 站点组件 → 屏数据槽位

真机预览只允许用站点已登记的组件拼接。左边是设计稿图层名，右边是本站承接它的组件 key 与槽位。

| 设计图层名 | 站点组件 key | 屏数据槽位 | 状态 |
| --- | --- | --- | --- |
| 顶部/phone、顶部/pad、顶部下载 · 安装同步 | title-bar-secondary / search | shell.titleBar | 已接 |
| TextTab Responsive | tabs | shell.tabs | 已接 |
| TabSegmented、SegmentedTab | tabs | shell.segmentedTab | 已接 |
| P-BottomNavigationBar | bottom-navigation | shell.bottomNav | 已接 |
| BottomActionBarNormal | bottom-action-bar / button | shell.bottomAction | 已接 |
| Status Bar | system | shell.statusBar | 已接 |
| 应用集组、-AppCollectionElement | list-app-collection | appGrid / appShelf | 已接 |
| 应用列表组、PageList、榜单集、ListItemAppCard Element | list-item-app | appRows | 已接 |
| 多文本列表组、ListIteTextM Element、应用信息详情列表 | list-ite-text | listText / appInfoText | 已接 |
| 重点内容突出卡 | card-groups | featureCard | 已接 |
| 小编卡组、小编推荐/榜单卡单行应用集 | card-groups (editor) / list-app-collection | appShelf | 已接 |
| SectionTitleBar | list-section-title-bar | 各带的标题 | 已接 |
| Rating star | icon | ratingSummary | 已接 |
| Accessory/imageAppicon | accessory-image | screenshotCarousel 等 | 已接 |
| keyboard、pad_keyboard | 无 | keyboard | 降级 · 后续补充 |
| Sheet | 无 | sheet | 降级 · 后续补充 |
| Sidebar（仅 Pad 分类 200×656） | 无 | categoryRail | 降级 · 后续补充 |
| 空间清理、榜单小卡组、探索榜单卡、Component N、CareListApp | 无 | 待定 | 降级 · 后续补充 |

## 二、逐屏结构

### 欢迎页 — 3185:78132 · 360×782
- 直接层：Group 712060450 360×152 · Frame 2147224578 360×630 · BottomActionBarNormal 360×88
- 组件：-AppCollectionElement×24, SectionTitleBar×2, BottomActionBarNormal×1

### 探索 — 3185:78185 · 360×782
- 直接层：Frame 2134283686 360×782 · 顶部/phone 360×134 · 顶部/phone 360×134 · P-BottomNavigationBar 360×76
- 组件：ListItemAppCard Element×10, Component 1×4, 顶部/phone×2, Component 3×1, Component 53×1, Component 4×1, Component 5×1, Component 52×1, P-BottomNavigationBar×1

### 精选 — 3488:231744 · 360×782
- 直接层：Frame 2147224374 360×782 · 顶部/phone 360×134 · P-BottomNavigationBar 360×76 · 顶部下载 · 播放容器 40×40 · 顶部下载 · 交互 40×40
- 组件：重点内容突出卡×20, -AppCollectionElement×14, Frame 2147224361×12, Frame 2147224362×12, Frame 2147224363×12, SectionTitleBar×8, Badge×4, 榜单小卡×4, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, ic_search_outline×1, search_more×1, TextTab Responsive×1, P-BottomNavigationBar×1, 顶部下载 · 安装同步×1, 顶部下载 · 交互×1

### 游戏 — 4044:292562 · 360×782
- 直接层：游戏 360×648 · 顶部/phone 360×134 · P-BottomNavigationBar 360×76 · 顶部下载 · 播放容器 40×40 · 顶部下载 · 交互 40×40
- 组件：重点内容突出卡×18, -AppCollectionElement×14, Frame 2147224361×12, Frame 2147224362×12, Frame 2147224363×12, SectionTitleBar×8, Badge×4, 榜单小卡×4, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, ic_search_outline×1, search_more×1, TextTab Responsive×1, P-BottomNavigationBar×1, 顶部下载 · 安装同步×1, 顶部下载 · 交互×1

### 妙玩 — 4044:295282 · 360×782
- 直接层：妙玩 360×648 · 顶部/phone 360×134 · P-BottomNavigationBar 360×76 · 顶部下载 · 播放容器 40×40 · 顶部下载 · 交互 40×40
- 组件：重点内容突出卡×20, -AppCollectionElement×14, Frame 2147224361×12, Frame 2147224362×12, Frame 2147224363×12, SectionTitleBar×8, 榜单小卡×4, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, ic_search_outline×1, search_more×1, TextTab Responsive×1, P-BottomNavigationBar×1, 顶部下载 · 安装同步×1, 顶部下载 · 交互×1

### 排行 — 3198:79072 · 360×782
- 直接层：Frame 2147224586 360×592 · 顶部/phone 360×190 · TextTab Responsive 360×48 · P-BottomNavigationBar 360×76
- 组件：PageList×18, 顶部/phone×1, TextTab Responsive×1, P-BottomNavigationBar×1

### 下载管理 — 3198:79207 · 360×782
- 直接层：Frame 2147224524 360×724 · 顶部/phone 360×142
- 组件：SectionTitleBar×1, Group 2134282732×1, Group 2134282733×1, Group 2134282734×1, Group 2134282735×1, Group 2134282736×1, Group 2134282737×1, 应用集组×1, 顶部/phone×1

### 设置 — 3198:79248 · 360×782
- 直接层：Frame 2147224707 360×891 · 多文本列表组 360×128 · 顶部/phone 360×86
- 组件：ListIteTextM Element×15, SectionTitleBar×3, 顶部/phone×1

### 应用更新 — 3198:79289 · 360×782
- 直接层：Frame 2147224519 360×775 · 顶部/phone 360×86 · BottomActionBarNormal 360×88
- 组件：CareListApp×3, SectionTitleBar×2, 应用集组×1, 顶部/phone×1, BottomActionBarNormal×1

### 卸载管理 — 3198:79405 · 360×782
- 直接层：Frame 2147224519 360×695 · 下载管理 360×1097 · 顶部/phone 360×142 · BottomActionBarNormal 360×88
- 组件：PageList×13, SectionTitleBar×1, 顶部/phone×1, BottomActionBarNormal×1

### 分类 — 3198:83647 · 360×782
- 直接层：Frame 2147224674 360×56 · 顶部/phone 360×134 · TextTab Responsive 360×48 · Frame 2147224676 360×592 · space 328×88 · P-BottomNavigationBar 360×76
- 组件：Button×28, Accessory/imageAppicon×12, DividerInRow×12, TabSegmented×1, 顶部/phone×1, TextTab Responsive×1, Chips Tab S Responsive×1, P-BottomNavigationBar×1

### 搜索 — 3198:84522 · 360×782
- 直接层：顶部/phone 360×86 · Frame 2147224416 360×654
- 组件：-AppCollectionElement×28, SectionTitleBar/榜单卡片×2, 顶部/phone×1, SectionTitleBar×1

### 搜索_输入 — 3198:84915 · 360×782
- 直接层：顶部/phone 360×86 · Frame 2147224416 360×438 · keyboard 360×294
- 组件：ic_search_outline×6, DividerInRow×6, ListItemAppCard Element×3, 顶部/phone×1, keyboard×1

### 搜索_输出 — 3198:84964 · 360×782
- 直接层：Frame 2147224416 360×782 · 顶部/phone 360×86
- 组件：榜单集/3个字段（搜索结果）×17, list×1, 顶部/phone×1

### 我的 — 3312:106434 · 360×782
- 直接层：Frame 2147224636 360×782 · P-BottomNavigationBar 360×76 · Frame 2147224704 360×86
- 组件：小游戏图标×5, Frame 2147224361×4, Frame 2147224362×4, Frame 2147224363×4, DividerInRow×2, ic_chevron-right_outline×2, Badge×1, Accessory/IconWhithBg×1, Button×1, SectionTitleBar×1, P-BottomNavigationBar×1, Status Bar×1, icon×1, ic_settings_outline×1

### 详情页_详情 — 3581:248713 · 360×782
- 直接层：Frame 2147224431 360×782 · BottomActionBarNormal 360×88 · 顶部/phone 360×86
- 组件：icon×5, Frame 2147224361×4, Frame 2147224362×4, Frame 2147224363×4, SectionTitleBar×2, 小编推荐×2, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, Frame 2147224324×1, oic_chevron_down×1, BottomActionBarNormal×1, 顶部/phone×1

### 详情页_评论 — 3581:248790 · 360×782
- 直接层：Frame 2147224609 360×782 · BottomActionBarNormal 360×88 · BottomActionBarNormal 360×88 · 顶部/phone 360×86
- 组件：icon×36, Rating star×15, -ListRight / 0 SingleSelection×5, icon-leading×5, SectionTitleBar×2, Tag×2, BottomActionBarNormal×2, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, DividerInRow×1, 🟡 IconButtonUnderstated×1, TextSupportive×1, -SectionTitleBarRight / Disclosure×1, ChipsTab×1, 顶部/phone×1

### 详情页_推荐 — 3581:249364 · 360×782
- 直接层：Frame 2147224431 360×783 · BottomActionBarNormal 360×88 · 顶部/phone 360×86
- 组件：-AppCollectionElement×14, Frame 2147224361×12, Frame 2147224362×12, Frame 2147224363×12, icon×5, SectionTitleBar×4, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, BottomActionBarNormal×1, 顶部/phone×1

### phone_详情页_写评论 — 3601:251382 · 360×782
- 直接层：Frame 2147224431 360×244 · BottomActionBarNormal 360×88 · Frame 2147224380 360×138 · 简介 360×1510 · 顶部/phone 360×86 · Rectangle 1329139892 360×800 · Sheet 360×531 · BottomActionBarNormal 360×88
- 组件：icon×5, SectionTitleBar×3, BottomActionBarNormal×2, Frame 2147224361×2, Frame 2147224362×2, Accessory/imageAppicon×1, icon _tag×1, 应用信息详情列表×1, TabSegmented×1, ChipsTab×1, Frame 2147224364×1, 顶部/phone×1, oui_bg_modal×1, .SheetTitleBar×1, ListItem×1, ScrollBar×1, DividerInRow×1, .Input Cursor×1

### 欢迎页 — 4052:91426 · 1280×800
- 直接层：Group 712060450 1280×152 · Frame 2147224578 1280×340 · BottomActionBarNormal 1280×88
- 组件：-AppCollectionElement×24, SectionTitleBar×2, BottomActionBarNormal×1

### 探索 — 4052:97521 · 1280×800
- 直接层：Frame 2147224354 1280×800 · P-BottomNavigationBar 1280×88 · 顶部/pad 1280×86
- 组件：ListItemAppCard Element×10, Component 4×2, Component 68×2, Component 69×2, Component 1×2, Component 3×2, Component 50×1, Component 26×1, Component 27×1, P-BottomNavigationBar×1, 顶部/pad×1

### 推荐 — 4553:44743 · 1280×800
- 直接层：Frame 2147224370 1280×800 · P-BottomNavigationBar 1280×88 · 顶部/pad 1280×86
- 组件：-AppCollectionElement×19, 重点内容突出卡×16, Frame 2147224361×15, Frame 2147224362×15, Frame 2147224363×15, SectionTitleBar×8, Badge×4, 榜单小卡×4, P-BottomNavigationBar×1, 顶部/pad×1

### 排行 — 4109:128112 · 1280×800
- 直接层：顶部/pad 1280×86 · SegmentedTab 1280×56 · Frame 2147224712 1280×658 · P-BottomNavigationBar 1280×88
- 组件：PageList×54, 顶部/pad×1, SegmentedTab×1, P-BottomNavigationBar×1

### 分类 — 4109:128764 · 1280×800
- 直接层：Frame 2147224672 1280×700 · space 328×88 · P-BottomNavigationBar 1280×88 · Frame 2147224700 1280×142
- 组件：PageList×54, Button×16, Chips Tab S Responsive×1, P-BottomNavigationBar×1, 顶部/pad×1, SegmentedTab×1

### 学习 — 4085:94338 · 1280×800
- 直接层：Frame 2147224370 1280×800 · P-BottomNavigationBar 1280×88 · 顶部/pad 1280×86
- 组件：-AppCollectionElement×19, 重点内容突出卡×16, Frame 2147224361×15, Frame 2147224362×15, Frame 2147224363×15, SectionTitleBar×8, Badge×4, 榜单小卡×4, P-BottomNavigationBar×1, 顶部/pad×1

### 搜索 — 4109:133807 · 1280×800
- 直接层：Frame 2147224354 1280×820 · 顶部/pad 1280×86 · P-BottomNavigationBar 1280×88 · 详情页 400×676
- 组件：-AppCollectionElement×28, SectionTitleBar/榜单卡片×2, Component 50×1, 探索榜单卡×1, Component 4×1, Component 26×1, Component 68×1, Component 69×1, 顶部/pad×1, P-BottomNavigationBar×1, SectionTitleBar×1

### 搜索_输入 — 4109:133854 · 1280×800
- 直接层：顶部/pad 1280×86 · Frame 2147224354 1280×820 · P-BottomNavigationBar 1280×88 · 详情页 400×676 · pad_keyboard 1280×249
- 组件：ic_search_outline×6, DividerInRow×6, ListItemAppCard Element×3, 顶部/pad×1, Component 50×1, 探索榜单卡×1, Component 4×1, Component 26×1, Component 68×1, Component 69×1, P-BottomNavigationBar×1, pad_keyboard×1

### 我的 — 4098:124202 · 1280×800
- 直接层：Frame 2147224643 1280×714 · P-BottomNavigationBar 1280×88 · Frame 2147224704 1280×86
- 组件：小游戏图标×5, Frame 2147224361×5, Frame 2147224362×5, Frame 2147224363×5, DividerInRow×2, ic_chevron-right_outline×2, Badge×1, Accessory/IconWhithBg×1, Button×1, SectionTitleBar×1, P-BottomNavigationBar×1, Status Bar×1, icon×1, ic_settings_outline×1

### 搜索_输出 — 4225:170780 · 1280×800
- 直接层：Frame 2147224511 1280×799 · 顶部/pad 1280×86
- 组件：PageList×12, ListItemApp_CardADX×1, Status Bar×1, TextTab Responsive×1, Title Search Field l1×1

### 设置 — 4320:196426 · 1280×800
- 直接层：Frame 2147224706 1280×800 · 顶部/phone 1280×86
- 组件：ListIteTextM Element×15, SectionTitleBar×3, 顶部/phone×1

### 下载管理 — 4391:180587 · 1280×800
- 直接层：Frame 2147224714 1280×658 · 顶部/phone 1280×142
- 组件：-AppCollectionElement×19, Frame 2147224361×5, Frame 2147224362×5, Frame 2147224363×5, SectionTitleBar×3, Group 2134282732×1, Group 2134282733×1, Group 2134282734×1, Group 2134282735×1, Group 2134282736×1, Group 2134282737×1, 顶部/phone×1

### 卸载管理 — 4454:163476 · 1280×800
- 直接层：Frame 2147224511 1280×457 · BottomActionBarNormal 1280×88 · 顶部/phone 1280×142
- 组件：PageList×13, icon×1, TextSupportive×1, oic_arrowtriangle_down_fill×1, oic_chevron_right×1, BottomActionBarNormal×1, 顶部/phone×1

### 应用更新 — 4476:166322 · 1280×800
- 直接层：Frame 2147224715 1283×800 · 顶部/phone 1280×86
- 组件：-AppCollectionElement×19, CareListApp×6, Frame 2147224361×5, Frame 2147224362×5, Frame 2147224363×5, SectionTitleBar×4, 顶部/phone×1

### 详情页_评论 — 4185:173944 · 1280×800
- 直接层：顶部 1280×150 · Frame 2147224709 1280×714 · BottomActionBarNormal 1280×88
- 组件：icon×78, Rating star×15, -ListRight / 0 SingleSelection×12, icon-leading×12, Tag×3, SectionTitleBar×2, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, oic_chevron_left×1, .search_s×1, oic_ellipsis_3×1, TextTab Responsive×1, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, DividerInRow×1, 🟡 IconButtonUnderstated×1, TextSupportive×1, -SectionTitleBarRight / Disclosure×1, ChipsTab×1, BottomActionBarNormal×1

### 详情页_写评论 — 4563:49717 · 1280×800
- 直接层：顶部 1280×150 · Frame 2147224709 1280×714 · BottomActionBarNormal 1280×88 · Rectangle 1329139892 1280×800 · Sheet 512×428 · pad_keyboard 1280×249
- 组件：icon×78, Rating star×15, -ListRight / 0 SingleSelection×12, icon-leading×12, Tag×3, SectionTitleBar×2, .Input Cursor×2, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, oic_chevron_left×1, .search_s×1, oic_ellipsis_3×1, TextTab Responsive×1, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, DividerInRow×1, 🟡 IconButtonUnderstated×1, TextSupportive×1, -SectionTitleBarRight / Disclosure×1, ChipsTab×1, BottomActionBarNormal×1, oui_bg_modal×1, .SheetTitleBar×1, ListItem×1, ScrollBar×1, Button×1, pad_keyboard×1

### 详情页_详情 — 4185:174281 · 1280×800
- 直接层：顶部 1280×150 · Frame 2147224431 1280×714 · BottomActionBarNormal 1280×88
- 组件：卡片/详情/横×6, Frame 2147224361×5, Frame 2147224362×5, Frame 2147224363×5, 小游戏/视频卡×4, SectionTitleBar×2, 小编推荐×2, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, oic_chevron_left×1, .search_s×1, oic_ellipsis_3×1, TextTab Responsive×1, Accessory/imageAppicon×1, icon _tag×1, 应用信息详情列表×1, TabSegmented×1, oic_chevron_down×1, BottomActionBarNormal×1

### 详情页_推荐 — 4185:174368 · 1280×800
- 直接层：Frame 2147224644 1280×714 · 顶部 1280×150 · BottomActionBarNormal 1280×88
- 组件：-AppCollectionElement×19, icon×5, Frame 2147224361×5, Frame 2147224362×5, Frame 2147224363×5, SectionTitleBar×2, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, oic_chevron_left×1, .search_s×1, oic_ellipsis_3×1, TextTab Responsive×1, BottomActionBarNormal×1

### 详情页_推荐 — 4331:99097 · 1280×800
- 直接层：Frame 2147224431 1280×168 · 顶部 1280×150 · Frame 2147224598 1280×200 · 简介 1280×436 · BottomActionBarNormal 1280×88 · Rectangle 1329139892 1280×800 · Sheet 512×346
- 组件：icon×47, Rating star×15, -ListRight / 0 SingleSelection×7, icon-leading×7, Tag×4, SectionTitleBar×3, Accessory/imageAppicon×1, icon _tag×1, oic_chevron_right×1, TabSegmented×1, ScrollOverlay-Top-to-Bottom×1, Status Bar×1, oic_chevron_left×1, .search_s×1, oic_ellipsis_3×1, TextTab Responsive×1, ChipsTab×1, BottomActionBarNormal×1, oui_bg_modal×1, .SheetTitleBar×1

### 游戏 — 4343:25305 · 1280×800
- 直接层：Frame 2147224370 1280×800 · P-BottomNavigationBar 1280×76 · 顶部/pad 1280×86
- 组件：-AppCollectionElement×19, 重点内容突出卡×16, Frame 2147224361×15, Frame 2147224362×15, Frame 2147224363×15, SectionTitleBar×8, Badge×4, 榜单小卡×4, P-BottomNavigationBar×1, 顶部/pad×1

### 秒玩 — 4343:27191 · 1280×800
- 直接层：Frame 2147224370 1280×800 · P-BottomNavigationBar 1280×88 · 顶部/pad 1280×86
- 组件：-AppCollectionElement×19, 重点内容突出卡×18, Frame 2147224361×15, Frame 2147224362×15, Frame 2147224363×15, SectionTitleBar×8, 榜单小卡×4, P-BottomNavigationBar×1, 顶部/pad×1

## 三、用法

改屏数据（src/screens/index.js）时，先查本文对应 frame 的「直接层」与「组件」两行，
按上表映射成槽位。表里没有的设计元素一律登记成降级槽位，屏内标注「后续会补充」。

不要用自造骨架去「像」设计稿 —— 上一轮还原度上不去，直接原因就是屏数据写的是近似结构，
而不是设计稿的真实拼法。逐个核对「组件」那行的实例名与计数，就能判断一屏拼得对不对。

## 四、逐屏段落核对（可复跑）

本文的表是「人读版」；机器版由脚本从同一份节点树直接算出来，避免手抄误差：

```bash
node scripts/figma/verify-screens-vs-figma.mjs            # 全量对照表
node scripts/figma/verify-screens-vs-figma.mjs --strict    # 有未登记差异就非零退出
node scripts/figma/extract-demo-structure.mjs --sections phone
```

脚本口径：每条画板先按「壳层段（Status Bar / Home Indicator / 各类 Tab / SegmentedTab）」和
空段过滤，再把整列同尺寸零间距的行并成一段（设计稿常把一列卡片画成 N 个独立小 frame），
最后与 `src/screens/index.js` 的屏数据按机型比较段数。

当前结果：**40 项对照中 30 项段数完全一致**；其余 10 项是「容器口径差异」——
设计稿把多个逻辑块画在同一容器里（或把一列卡片拆成多个小 frame），站点按自己的段渲染，
块数一致。每一条都在脚本的 `KNOWN_DIFF_REASONS` 里写明原因，`--strict` 因此通过。

其中一条不只是口径：`detail-recommend` 的「大家都在用」应用集数量，
设计稿 Phone 是 14 个、Pad 是 19 个，屏数据已按机型分流（与 `downloads` 同一套写法）。

## 五、用户补充（稿外，不进逐屏对照）

设计稿之外由用户口述追加的页面级补充，登记在此以免与「稿里没有」混淆：

- 游戏频道「排行」的二级 Segmented Tab（畅销榜 / 热门榜 / 飙升榜，3 等分）：
  Figma 稿里游戏频道「排行」与精选同构、没有二级 Tab（游戏 Phone 4044:292562；
  Pad 的 SegmentedTab 属首页排行屏，不是游戏频道）。该条为 2026-10-20 用户口述补充，
  实现方式是把首页排行已在用的 Segmented Tab 组件再挂一份，屏数据写在
  src/screens/index.js 游戏屏的 shell.segmentedTab（含 tabs: [2]，只在「排行」下显示）。

