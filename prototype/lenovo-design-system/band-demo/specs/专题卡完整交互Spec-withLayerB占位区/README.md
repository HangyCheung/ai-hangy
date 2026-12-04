# 专题卡完整交互 Spec — Layer B 为 WebView H5 占位区

> **版本 2.0** | 1:1 对齐 Demo 代码 `cards.tsx:520-560`, `TopicCardExpandSlide.tsx:1-691`

## 文件清单

| 文件 | 用途 |
|------|------|
| `TOPIC_CARD_EXPAND_SPEC.xml` | 完整 XML 规范 (~660行)：动画常量、缓动曲线、卡片CSS(1:1)、展开/收起序列、Shell结构、LayerB占位区 |
| `reference.html` | 高精度 HTML 参考页（210行），浏览器直接打开，点击卡片展开/收起 |
| `elements/` | 独立元素 Spec：卡片、Shell、WebView占位区 |
| `README.md` | 本文件 |

## 快速预览

```bash
open reference.html
```

- 点击下方卡片 → 展开 400ms
- 点击遮罩 / ✕ 按钮 → 收起 500ms
- 按 `D` 键 → 切换 浅色/深色 主题
- 切换 "手机/平板" 标签 → 全屏/浮窗 模式

## 内容划分（原生 vs WebView）

```
┌─ Shell (fixed, flex column, overflow:hidden) ─┐
│  ✕ 关闭按钮 (overlay, z:10)                    │
│  ┌─ ScrollArea (flex:1, overflow-y:auto) ──┐   │
│  │  ┌─ Layer A: Hero ── 原生 ────────────┐  │   │
│  │  │  TopicFeaturedCard (386px)           │  │   │
│  │  │  304px stage + 82px footer + 4icons  │  │   │
│  │  ├─ Layer B ── **WebView H5** ────────┤  │   │
│  │  │  🌐 前言 → 内容 → 底部应用          │  │   │
│  │  │  规范见 专题卡LayerB-DetailPage-Spec  │  │   │
│  │  └──────────────────────────────────────┘  │   │
│  └────────────────────────────────────────────┘   │
│  ┌─ 浮层卡片 (absolute, 滚动触发) ──────────┐   │
│  │  blur(25px) 玻璃效果, slide 过渡          │   │
│  └───────────────────────────────────────────┘   │
└───────────────────────────────────────────────────┘
```

| 层面 | 负责方 | 
|------|--------|
| 卡片 (TopicFeaturedCard) | 原生 |
| 展开/收起/下拉动画 | 原生 |
| Layer A (Hero) | 原生 |
| **Layer B (H5 详情页)** | **WebView 加载 H5** |
| 浮层应用卡片 | 原生 |
| 底部导航栏 | **无**（展开后不显示） |

## 卡片规格 (TopicFeaturedCard)

| 属性 | 值 | 来源文件:行 |
|------|-----|------------|
| 总高度 | 386px | `cards.module.css:453` |
| Stage 高度 | 304px | `cards.module.css:795` |
| Footer 高度 | 82px (top: 304px) | `cards.module.css:841` |
| 卡片背景 | `linear-gradient(180deg, rgba(0,0,0,.5), rgba(0,0,0,.5)), rgb(var(--card-accent-rgb))` | `cards.module.css:455-457` |
| 圆角 | 16px | `cards.module.css:8` |
| 阴影 | `0 2px 20px 4px rgba(0,0,0,.05)` | `cards.module.css:7` |

### Hero 层 (304px)

| 元素 | CSS 类 | 关键样式 |
|------|--------|---------|
| Stage | `.topicFeaturedStage` | `position:absolute; top:0; height:304px` |
| 图片 | `.heroImage` | `object-fit:cover; width/height:100%` |
| 遮罩 | `.topicHeroShade` | 150px 双层渐变: `rgba(0,0,0,0)→0.5` + `rgb(accent)` |
| 文本区 | `.topicFeaturedText` | `padding:0 16px 16px; gap:4px; z-index:1` |

### 文本样式

| 元素 | 字号 | 字重 | 行高 | 颜色 |
|------|------|------|------|------|
| Eyebrow | 12px | 500 | 16px | `rgba(255,255,255,0.72)` + `mix-blend-mode:overlay` |
| Title | 20px | 700 | 24px | `#ffffff` |
| Description | 12px | 500 | 16px | `rgba(255,255,255,0.8)` |

### Footer 图标 (82px)

| 属性 | 值 |
|------|-----|
| 布局 | 4列 grid, `justify-items:center` |
| 单元格 | 50×50px, radius 14px, padding 1px |
| 背景 | `linear-gradient(135deg, #fff 0%, rgba(255,255,255,.1) 50%, rgba(255,255,255,.5) 100%)` |
| 阴影 | `0 4px 16px 0 rgba(0,0,0,0.1)` |
| 图标图 | `object-fit:cover; border-radius:inherit` |

## 关键动画参数

| 参数 | 值 |
|------|------|
| 展开时长 | **400ms** `cubic-bezier(0, 0, 0.2, 1)` |
| 收起时长 | **500ms** `cubic-bezier(0.22, 1, 0.36, 1)` |
| 卡片按压 | **180ms** `cubic-bezier(0.22, 1, 0.36, 1)`, scale 0.96 |
| 遮罩淡入 | **0.28s** `ease` |
| Shell 淡出 | **180ms** `ease-out` |
| 圆角收0时间点 | **70%** (RADIUS_END_OFFSET = 0.7) |
| 下拉回弹 | **300ms** `cubic-bezier(0.22, 1, 0.36, 1)` |
| 下拉关闭阈值 | **100px** / **0.45 px/ms** |

## 视口适配

| 模式 | 判定 | 宽 | 高 | 圆角 | 阴影 | 下拉手势 |
|------|------|-----|------|------|------|---------|
| 全屏 | `getColCount(vw) === 1` (≤600px) | 100vw | 100vh | 0 | `0 24px 60px rgba(0,0,0,.18)` | ✅ 启用 |
| 浮窗 | `getColCount(vw) >= 3` (>600px) | `max(vw,vh)×50%` | `vh×90%` | 16px | `0 8px 48px rgba(0,0,0,.25)` | ❌ 禁用 |

## Shell 容器 (展开后)

| 属性 | 值 |
|------|-----|
| position | fixed, z-index:1001 |
| display | flex, column |
| overflow | hidden (裁剪圆角) |
| ScrollArea | flex:1, overflow-y:auto |
| 背景 | `#ffffff` (浅) / `#222433` (深) |

## Z-Index 层级

| 层 | 值 |
|------|-----|
| Backdrop | 1000 |
| Shell | 1001 |
| 浮层卡片 (shell内) | 5 |
| 关闭按钮 (shell内) | 10 |
| LayerA Hero (scroll内) | 3 |

## 深色模式

| 元素 | 浅色 | 深色 |
|------|------|------|
| Shell 背景 | `#ffffff` | `#222433` |
| WebView 背景 | `#ffffff` | `#222433` |
| 浮层卡片 | `rgba(255,255,255,0.8)` | `rgba(34,36,51,0.8)` |
| 遮罩 | `rgba(0,0,0,0.25)` | 同 (通用) |

## Layer B — WebView H5 占位区

展开后 Layer B 内容由安卓 WebView 加载的 H5 页面提供。
H5 页面完整规范见：**`专题卡LayerB-DetailPage-Spec`**

H5 包含三个模块：前言 (Tags + 分割线) → 内容 (随机元素) → 底部独立应用。

展开时 marginTop 从 `originRect.height` → `0`（贴 hero 底部）。
收起时 marginTop 恢复为 `originRect.height`（避免 body 跳动）。

> **注意：展开后不展示底部导航栏。浮层卡片由原生层实现，滚动超过 hero 高度时出现。**
