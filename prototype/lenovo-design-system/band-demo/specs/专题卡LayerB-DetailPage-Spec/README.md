# 专题卡 Layer B 详情页 — 高精度还原 Spec

## 文件清单

| 文件 | 用途 |
|------|------|
| `LAYER_B_SPEC.xml` | 完整 XML 规范（849行），含页面结构、基础元素、Markdown规范、间距系统、数据模型、设计Token映射 |
| `reference.html` | 高精度 HTML 参考页，可直接浏览器打开，含全部元素实例 + 深浅主题切换 |
| `elements/` | 独立基础元素 Spec（单独 CSS + HTML） |
| `README.md` | 本文件 |

## 快速预览

```bash
open reference.html    # 浏览器预览完整详情页
open reference.html    # 按 'D' 键切换深浅主题
```

## 页面结构

```
┌─ 前言模块 (pt:20, px:16) ──┐
│  Tags (gap:8px, ≥1个)        │
│  prefaceText (≤100字)        │
├─ 分割线 (1px, margin:0 16) ─┤
├─ 内容模块 (py:20, px:16) ──┤
│  .section (内gap:12px)       │
│    h1(20px) / h2(18px)       │
│    paragraph (14px, #666)    │
│    unorderedList (缩进22px)   │
│    16:9配图 (aspect-ratio)    │
│    单应用 (复用RankingItem)    │
│    多应用 (gap:4px)            │
│  ↓ section间gap: 20px         │
├─ 底部独立应用 (py:20, px:16) ┤
│  80×80 icon + 18px标题 + 安装 │
├─ 浮层应用卡片 (absolute) ────┤
│  滚动显隐, blur玻璃效果      │
├─ 底部导航栏 (64px) ─────────┤
│  分享 │ 收藏 │ 点赞          │
│  180px 底部留白               │
└──────────────────────────────┘
```

## Markdown 文本规范

| 格式 | 字号 | 行高 | 字重 | 浅色 | 深色 |
|------|------|------|------|------|------|
| h1 | 20px | 1.3 | 700 | `#191919` | `#e0e0f0` |
| h2 | 18px | 1.3 | 700 | `#191919` | `#e0e0f0` |
| body | 14px | 1.6 | 500 | `#666666` | `rgba(224,224,240,0.6)` |
| bold | — | — | 700 | 继承 | 继承 |

## 基础元素

| 元素 | 关键CSS | 使用方式 |
|------|---------|----------|
| **Tag 标签** | 14px, radius 8px, padding 3px 6px, gap 8px | `kind: 'tag'` → 前言模块置顶 |
| **16:9配图** | aspect-ratio: 16/9, radius 20px, border | `kind: 'image'` → 内容区随机穿插 |
| **单应用list** | bg `#f5f7fb`, padding 8px 12px, 复用RankingItem | `kind: 'singleApp'`, `appItem: CardListItem` |
| **多应用list** | 无背景, gap 4px, 复用RankingItem × N(≤5) | `kind: 'multiApp'`, `appItems: CardListItem[]` |
| **底部应用** | 80×80 icon, 18px标题, 48px绿色按钮 | `bottomApp: BottomAppCard` |
| **浮层卡片** | blur(25px), absolute bottom:84px, slide过渡 | 滚动自动显隐 |
| **底部导航** | 64px, grid 3cols, 16px icons | `BottomBar` 组件 |

## 间距速查

| 间距 | 值 |
|------|------|
| 模块上下内边距 | 20px |
| 模块左右内边距 | 16px |
| 标签之间 gap | 8px |
| 标签到文本 gap | 12px |
| Section 之间 gap | 20px |
| Section 内部 gap | 12px |
| 列表项 gap | 4px |
| 列表缩进 | 22px |
| 题目-描述 gap | 4px |
| 底部留白 | 180px |

## 数据模型

```typescript
interface TopicDetailContent {
  tags: string[];                    // 标签, ≥1个
  prefaceText?: string | InlineText[]; // 前言, ≤100字
  blocks: DetailBlock[];             // 内容区元素
  bottomApp?: BottomAppCard;          // 底部应用
}

type DetailBlockKind =
  | 'h1' | 'h2' | 'paragraph'
  | 'unorderedList' | 'image'
  | 'singleApp' | 'multiApp';

interface DetailBlock {
  kind: DetailBlockKind;
  text?: string | InlineText[];
  items?: string[];          // unorderedList
  src?: string; alt?: string; // image
  appItem?: CardListItem;    // singleApp
  appItems?: CardListItem[]; // multiApp
}

interface InlineText {
  text: string;
  bold?: boolean;
}
```

## 主题切换

深浅主题通过 `document.documentElement.dataset.theme = 'dark'` 控制。
所有颜色在 CSS 中通过变量和 `[data-theme='dark']` 选择器双套覆盖。
