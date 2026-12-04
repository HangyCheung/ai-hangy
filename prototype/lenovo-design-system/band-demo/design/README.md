# 设计规范（Figma Variables 导出）

**Band Grid 布局引擎、内置 S/M/L 解析（`morphKey` + 屏宽）、响应式列数与卡片规格** 以仓库根目录 **[`README.md`](../README.md)** 为完整说明书（与 `src/components/band-grid` 实现同步）。

**Tokens 合并、Figma 可导入 JSON、全部 `yarn tokens:*` 命令与五拆文件名**以 **[`docs/TOKENS-AND-FIGMA.md`](../docs/TOKENS-AND-FIGMA.md)** 为准（项目文档）；本文侧重变量语义与解析约定。

## 目录

| 路径 | 说明 |
|------|------|
| [`band-card-content-matrix.md`](band-card-content-matrix.md) | **Band 卡片**：内容类型 × 规格、槽位命名、设计组件名（与 `src/types/card-content.ts` 一致） |
| `tokens/android-variables-full.json` | **唯一规范源**：Figma「Variables 全量导出」，文件名用 ASCII |
| `tokens/android-design-tokens.unified.json` | **合并版**：`yarn tokens:merge` 生成；顶层 **基元 / 语义**；`modes` 为 **亮/暗**、**手机/平板** |
| `../scripts/figma-variables-resolver.js` | 解析别名与多模式（集合名 `颜色`/`属性` 等仍为 Figma 原名） |
| `../scripts/tokens-peek.mjs` | 快速校验解析结果 |
| `../scripts/merge-android-tokens.mjs` | 从 `~/Desktop` 5 个 `*.tokens.json` 写入 unified |
| `../scripts/tokens-figma-export.mjs` | **Figma 导出统一入口**（见下表） |
| `../scripts/figma-color-value.mjs` | unified→DTCG 时字符串色值 → Figma 色对象 |

从 Figma 更新后：**覆盖** `android-variables-full.json`，再按需同步 `src/tokens` 与 `src/styles/global.css`。

## 命令一览

| yarn 命令 | 作用 |
|-----------|------|
| `tokens:merge` | 桌面 5 个 tokens → `unified`（仓库 + 桌面） |
| `tokens:peek` | 打印 resolver 解析样例 |
| `tokens:figma` | **Import tokens 用**：`Figma可导入-unified-DTCG.tokens.json`（勿直接拖 unified） |
| `tokens:figma:bundle` | 桌面 5 文件合并为亮+phone / 暗+pad 两个 DTCG |
| `tokens:figma:all` | 依次执行 `figma` + `bundle` + `export-desktop` |
| `tokens:figma:split` | **5 个**可导入 JSON：颜色浅色/深色、尺寸手机/平板（路径一一对应）、基元 |
| `tokens:export-desktop` | Variables 全量单行 JSON → 桌面（认 `fileName` 的插件） |

说明全文：`~/Desktop/figma-import/README.md`（随 `tokens:figma` 或 `tokens:figma:bundle` 更新）。

## 合并 unified 所需桌面文件

`phone.tokens.json`、`pad.tokens.json`、`亮模式.tokens.json`、`暗模式.tokens.json`、`基础数值.tokens.json`

## 集合与模式（variables-full）

- **颜色**：亮模式 / 暗模式  
- **属性**：phone / pad  
- **基础(已隐藏)**：被引用的底层基元  

## 命名与语义（易混项）

| Figma 变量名 | 说明 |
|--------------|------|
| `颜色/背景/背景` | 语义主背景链，常指向「白」 |
| `颜色/中性色/背景` | **列表/页面灰底**更应对齐此项 |
| `颜色/卡片/应用卡` | 卡片填充，亮模式多为白 |

通栏灰底应对齐 **`颜色/中性色/背景`**，勿与 **`颜色/背景/背景`** 混用。

## 本仓库内已修正的导出名（重导后可能需再改）

1. `VariableID:605:17252`：壁纸卡片宽命名与数值对齐。  
2. `间距/主框体/异形-*`：原「异端」改为「异形」。  
3. `fileName` 与 `android-variables-full.json` 一致。

## 解析器约定

- `getVariableByName(name, modesByCollectionName, collectionName?)`：重名时传第三参集合名。  
- 多模式示例：`{ 颜色: '亮模式', 属性: 'phone' }`。
