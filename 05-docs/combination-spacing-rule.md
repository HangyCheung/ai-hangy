# 组合规范 · 标题与卡片组 / 列表组间距规则

> 适用范围：`SectionTitleBar`（标题）与下方内容组拼成「组合」时——即应用集/卡片组（标题 + 卡片组）
> 与列表组（标题 + 列表组）两类组合。
> 口径来源：Figma 组合规范页（Android 3.0 视觉升级 · Card Group / List 页的组合样件）。
> 规则里出现的变量名一律用语义名，落地值见下表。

## 1. Token 对照

| 规则里的称呼 | Android 资源 | CSS 变量 | Phone | Pad |
| --- | --- | --- | --- | --- |
| 卡片内容内距 `spacing/p_list_item_2` | `p_list_item_2` | `--android-p-list-item-2` | 8dp | 8dp |
| 卡片组顶部内距 `responsive/list_item_padding` | `spacing_list_item_padding_phone` / `_pad` | `--android-spacing-list-item-padding-*` | 8dp | 16dp |

## 2. 标题卡片组间距规则

标题（`SectionTitleBar`）与下方**卡片组**组合时：

1. **卡片内容本身上下**：padding 8 —— 用 `spacing/p_list_item_2`。
2. **标题与卡片**：间距 0 —— 标题栏与卡片组之间不留空隙，标题栏 40dp 高度自带留白。
3. **卡片组顶部**：动态 padding 8/16 —— 用 `responsive/list_item_padding`（Phone 8dp / Pad 16dp），
   Pad 断点与全局一致，取 `min-width: 721px`。

## 3. 标题列表组间距规则

标题（`SectionTitleBar`）与下方**列表组**组合时：

1. **标题与卡片**：间距 0。
2. **卡片组顶部**：动态 padding 8/16 —— 用 `responsive/list_item_padding`（Phone 8dp / Pad 16dp）。

## 4. 标题 Tab 组间距规则（Segmented Tab，2026-10-20 补充）

SegmentedTab 行与其下方内容组拼成「组合」时（排行 / 分类这类二级导航）：

1. **SegmentedTab 行的上下 padding**：8 —— 用 `spacing/p_list_item_2`（Phone / Pad 均 8dp）。
   左右仍走各行自己的 `padding-inline`（Phone 14dp / Pad 30dp）。
2. **Tab 行与下方内容组**：间距 0 —— 内容组紧跟 Tab 行，不额外留白。

## 5. 与现状的差异

- 规则原先只在 Figma 组合样件上以标注形式存在，仓库侧文档（`card-groups-responsive-rule.md` 等）未收录，本条为补充；
  组件本体规格不变，只补「标题 ↔ 组内容」的拼接间距口径。
- `responsive/list_item_padding` 在 Figma 变量里 Phone 别名 `p_list_item_2`（8dp）、Pad 别名 `p_list_item_4`（16dp）。
- 「卡片组顶部」这份间距落在**包含整组卡片的区域**上，不是落在某一张卡片内部的标题上方。
  搜索页的「热搜榜单卡」是典型载体：两张并列卡（应用榜 / 游戏榜）外面那一段才是它的落点，
  卡内标题上方必须为 0。真机预览的落点在 `.dp-band[data-band="hotSearch"]`，
  卡片自身只保留下沿收口的 16dp（`spacing/p_list_item_4`）。

## 6. 变更记录

- 2026-10-16 v1.0：按 Figma 组合规范的两处标注（列表组间距规则 / 卡片组间距规则）整理成两条可执行规则，并补齐 token 对照与落地值。
- 2026-10-20 v1.1：补充「标题 Tab 组间距规则」——Segmented Tab 上下 padding 用 `spacing/p_list_item_2`（8dp），对应真机预览里二级导航行的回归修复。
- 2026-10-20 v1.2：明确「卡片组顶部」的落点是整段区域而非卡内标题上方，并给出搜索页「热搜榜单卡」的落点（真机预览 `.dp-band[data-band="hotSearch"]`）。

