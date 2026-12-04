# Design Tokens 与 Figma 导出（项目约定）

本文档为仓库内 **tokens 合并、Figma 可导入 JSON、Variables 导出** 的单一说明源。更新流程或命令时请同步修改本文档与 `package.json` 中的 `tokens:*` 脚本。

## 规范源与合并产物

| 文件 | 说明 |
|------|------|
| `design/tokens/android-variables-full.json` | Figma **Variables 全量导出**（唯一规范源，ASCII 文件名） |
| `design/tokens/android-design-tokens.unified.json` | 由桌面 5 个 `*.tokens.json` **合并**生成；顶层 **`基元` / `语义`**；`modes` 为 **亮/暗**、**手机/平板** |
| `scripts/figma-variables-resolver.js` | 解析 `android-variables-full.json`，多模式、别名 |
| `scripts/merge-android-tokens.mjs` | 读取 `~/Desktop` 下 5 个文件，写出 unified（同步桌面与仓库） |
| `scripts/tokens-figma-export.mjs` | **Figma 相关导出统一入口**（见下节子命令） |
| `scripts/figma-color-value.mjs` | 字符串色值 → Figma 色对象（`colorSpace` / `components` / `alpha` / `hex`） |

## Yarn 命令一览

在仓库根目录执行：

| 命令 | 作用 |
|------|------|
| `yarn tokens:merge` | 桌面 5 个 `*.tokens.json` → `unified`（`design/tokens/` + `~/Desktop/`） |
| `yarn tokens:peek` | 用 resolver 打印几条解析样例 |
| `yarn tokens:figma` | 生成 **`Figma可导入-unified-DTCG.tokens.json`**（基元+语义；调色板/语义色；色值为 Figma 对象） |
| `yarn tokens:figma:split` | 生成 **5 个** 拆分文件（见下文） |
| `yarn tokens:figma:bundle` | 从桌面 5 文件合并为「亮+phone」「暗+pad」两个 DTCG（无 `$extensions`） |
| `yarn tokens:figma:all` | 依次：`figma` + `bundle` + `export-desktop` |
| `yarn tokens:export-desktop` | 从 `android-variables-full.json` 写 **Variables** 用单行 JSON 到桌面（插件匹配 `fileName`） |

## 桌面合并所需 5 个文件（`tokens:merge`）

置于 **`~/Desktop/`**：

- `phone.tokens.json`、`pad.tokens.json`
- `亮模式.tokens.json`、`暗模式.tokens.json`
- `基础数值.tokens.json`

## `tokens:figma:split` 生成的 5 个可导入 JSON

输出目录：**桌面根目录** + **`~/Desktop/figma-import/`**（各一份）。

| 文件名 | 含义 |
|--------|------|
| `Figma可导入-颜色-浅色.tokens.json` | 根键 **`颜色`**，仅 **亮** 模式值；与深色文件 **路径一一对应** |
| `Figma可导入-颜色-深色.tokens.json` | 根键 **`颜色`**，仅 **暗** 模式值 |
| `Figma可导入-尺寸-手机.tokens.json` | 根下 **文字/间距/圆角/大小/按钮/卡片**（不含颜色），仅 **手机** |
| `Figma可导入-尺寸-平板.tokens.json` | 同上结构，仅 **平板** |
| `Figma可导入-基元.tokens.json` | 根键 **`基元`**，对应基础数值；含 Figma 色对象 |

拆分产物：**无** `$extensions` / `$description`；颜色为 **Figma 对象**，便于 Import tokens。

## CLI 等价（`tokens-figma-export.mjs`）

```bash
node scripts/tokens-figma-export.mjs unified    # 同 tokens:figma
node scripts/tokens-figma-export.mjs split        # 同 tokens:figma:split
node scripts/tokens-figma-export.mjs bundle     # 同 tokens:figma:bundle
node scripts/tokens-figma-export.mjs variables  # 同 tokens:export-desktop
node scripts/tokens-figma-export.mjs all          # unified + bundle + variables
```

## 勿直接导入

- **`android-design-tokens.unified.json`**：含 `$schema`/`$meta` 与顶叶 **`modes`**，不是 DTCG 单值 `$value`，Figma Import tokens 易失败。应使用 **`yarn tokens:figma`** 或 **`yarn tokens:figma:split`** 产物。

## 说明文件位置

- 随 `tokens:figma` / `tokens:figma:bundle` 会更新：**`~/Desktop/figma-import/README.md`**
- 设计侧索引：**`design/README.md`**（解析约定、命名易混项等）

## 前端与 Band Grid

运行时颜色/间距以 **`src/tokens/index.ts`** 与 **`src/styles/global.css`** 为准，与 `android-variables-full.json` 对齐；与 unified 为并行文档，修改 Figma 后按需同步手写层。
