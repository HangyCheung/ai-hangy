# Lenovo Color Token 导入与使用规范

## 1. 桌面文件说明

当前建议导入这 4 个文件：

| 类型 | Light | Dark | 说明 |
| --- | --- | --- | --- |
| 基础色 token | `lenovo-color-base-light-figma.tokens.json` | `lenovo-color-base-dark-figma.tokens.json` | 承载真实色值，例如 `green-6`、`red-1`、`graphite-8` |
| 语义变量 token | `lenovo-color-semantic-light-grouped-no-alias.tokens.json` | `lenovo-color-semantic-dark-grouped-no-alias.tokens.json` | 承载语义命名和分组，例如 `u-base/bg/base-1`、`u-accent/accent-6-bg` |

不建议继续导入旧文件：

- `lenovo-color-light.tokens.json`
- `lenovo-color-dark.tokens.json`
- `lenovo-color-light-figma-flat.tokens.json`
- `lenovo-color-dark-figma-flat.tokens.json`
- `lenovo-color-semantic-light-figma.tokens.json`
- `lenovo-color-semantic-dark-figma.tokens.json`

## 2. 推荐导入顺序

### Light 模式

1. 导入 `lenovo-color-base-light-figma.tokens.json`
2. 导入 `lenovo-color-semantic-light-grouped-no-alias.tokens.json`

### Dark 模式

1. 导入 `lenovo-color-base-dark-figma.tokens.json`
2. 导入 `lenovo-color-semantic-dark-grouped-no-alias.tokens.json`

基础色必须先导入，语义变量后导入。这样在规范理解上保持“基础色在下，语义色在上”的关系。

## 3. 为什么 semantic 使用 no-alias 版本

Figma 原生 Variables 导入可以正常识别基础色 token，但目前对跨文件 alias 引用不稳定。

也就是说，下面这种真实引用关系在导入时会报错：

```json
{
  "$value": "{green-6}"
}
```

因此当前 semantic 文件采用 no-alias 兜底方案：

- 命名和分组保持语义层级
- 色值使用实际颜色对象
- 不写 aliasData

这样可以保证导入成功。后续如果需要建立真实引用关系，可以在 Figma 内手动将 semantic 变量绑定到 base 变量，或先导出一个 Figma 原生 alias 样例，再按 Figma 导出的结构批量生成。

## 4. 基础色命名规范

基础色采用扁平命名，和色板 T 度保持一致。

### Dynamic 色

```text
red-1 ~ red-8
orange-1 ~ orange-8
green-1 ~ green-8
yellow-1 ~ yellow-8
blue-1 ~ blue-8
teal-1 ~ teal-8
purple-1 ~ purple-8
vividred-1 ~ vividred-8
graphite-1 ~ graphite-8
```

### Neutral 色

```text
neutral-1 ~ neutral-8
```

### Brand Green

```text
brand-green-1 ~ brand-green-8
```

### Gradient Overview

```text
gradient_red
gradient_orange
gradient_green
gradient_yellow
gradient_blue
gradient_teal
gradient_purple
gradient_vividred
gradient_graphite
```

## 5. T 度使用规范

Dynamic 色阶遵循 `8 -> 1` 的层级：

| T 度 | 用途 |
| --- | --- |
| `8` | 文本色，最高可读级 |
| `7` | 点击态、强调前景 |
| `6` | 基准色，主色核心 |
| `5` | Variant，情绪反馈、轻强调 |
| `4` | 禁用、弱状态 |
| `3` | 背景色 |
| `2` | 更弱背景色 |
| `1` | 最弱背景色、大面积浅底 |

使用原则：

- Dynamic 色占界面比例建议不超过 20%。
- Dynamic 色用于系统取色、状态辅助、运营氛围和 AI 容器，不替代品牌绿。
- 安装、更新、安全、完成等关键状态仍由 `brand-green-*` 承担。
- 大面积背景优先使用 `neutral-*` 或语义变量，不直接使用高饱和 Dynamic 色。

## 6. Semantic 分组结构

semantic 文件按截图中的层级组织，主要包含以下分组：

```text
u-base/
u-advanced/
u-accent/
styles/
```

### u-base

用于基础界面层级。

```text
u-base/bg/base-1
u-base/bg/base-2
u-base/bg/base-3

u-base/text/text-0
u-base/text/text-1
u-base/text/text-2
u-base/text/text-3
u-base/text/text-4

u-base/line/line-1
u-base/line/line-2
u-base/line/line-3

u-base/fill-element/fill-element-1
u-base/fill-element/fill-element-2
u-base/fill-element/fill-element-3
```

使用范围：

- `bg/base-*`：页面底、容器底、弱层级底色
- `text-*`：标题、正文、副标题、辅助信息、不可用状态
- `line-*`：分割线、边界线、弱描边
- `fill-element-*`：按钮底、列表选中底、轻容器底

### u-accent

用于品牌动作和关键状态。

```text
u-accent/accent-1-bg-light-large-area
u-accent/accent-2-bg-light
u-accent/accent-3-bg-light-small-area
u-accent/accent-4-bg-light
u-accent/accent-5-bg
u-accent/accent-6-bg
u-accent/accent-7-fg
```

使用范围：

- `accent-1 ~ accent-3`：大面积浅绿背景、小面积状态底
- `accent-4`：禁用或弱化状态
- `accent-5`：变体状态、轻强调
- `accent-6`：安装、更新、继续、完成等主动作
- `accent-7`：点击态、前景强调

### styles/bg

用于图片叠层、运营图遮罩和内容保护。

```text
styles/bg/image-overlay-thin
styles/bg/image-overlay-regular
styles/bg/image-overlay-thick
styles/bg/image-overlay-gradient
styles/bg/image-overlay-gradient-top
```

使用范围：

- 图片上承载文字时使用 overlay
- 运营 banner 图片需要压暗、提高清晰度时使用
- 不用于普通页面背景

### styles/gradient

用于轻光场、运营氛围、AI 辅助感知。

```text
styles/gradient/red
styles/gradient/orange
styles/gradient/green
styles/gradient/yellow
styles/gradient/blue
styles/gradient/teal
styles/gradient/purple
styles/gradient/vividred
styles/gradient/graphite
styles/gradient/immersive-s1
styles/gradient/immersive-s2
styles/gradient/immersive-s3
```

使用范围：

- 首页主视觉
- Pad 首页背景
- 搜索聚焦态
- AI 推荐生成态
- 下载、完成、安全反馈的轻氛围

不建议用于：

- 普通应用列表
- 评论正文
- 权限说明
- 版本信息
- 大面积纯装饰背景

### styles/AI

用于 AI 生成、推荐、理解中的状态表达。

```text
styles/AI/gradient-1-6
styles/AI/gradient-1-2
styles/AI/gradient-1-1
styles/AI/gradient-2-6
styles/AI/gradient-2-2
styles/AI/gradient-2-1
styles/AI/gradient-radial-6
styles/AI/gradient-radial-2
styles/AI/gradient-radial-1
```

使用范围：

- AI 推荐生成中
- AI 搜索理解中
- 智能摘要、智能分发、智能管理提示

动效或渐变应轻量，不能抢主 CTA。

## 7. Light / Dark 使用原则

Light 和 Dark 使用同一套 token 名称，但色值不同。

例如：

```text
green-6
```

在 Light 中是品牌基准绿，在 Dark 中是更适合黑底的高亮绿。这样 Figma 中可以保持同名变量，只切换 mode。

使用原则：

- 不要为 Phone / Pad 分两套颜色 token。
- Phone / Pad 共享同一套颜色语言。
- 设备差异通过布局、密度、栅格和容器宽度解决，不通过颜色 token 分裂解决。

## 8. 导入后检查项

导入完成后建议检查：

1. 基础色是否出现 `red-1 ~ red-8`、`green-1 ~ green-8`。
2. semantic 是否出现 `u-base`、`u-accent`、`styles` 分组。
3. Light / Dark 是否 token 名称一致。
4. `brand-green-6` 是否为主品牌色。
5. `u-accent/accent-6-bg` 是否用于安装、更新、继续、完成。
6. 普通文本不要直接使用 Dynamic 色，优先使用 `u-base/text/*`。
7. 页面底色不要直接使用品牌绿，优先使用 `u-base/bg/*`。

## 9. 当前限制

当前 semantic 文件是 no-alias 版本，也就是语义变量没有在 Figma 内形成真实 alias 绑定。

如果后续必须实现真实引用：

1. 在 Figma 中手动创建一个基础色变量，例如 `green-6`。
2. 再创建一个语义变量，例如 `u-accent/accent-6-bg`，并让它引用 `green-6`。
3. 从 Figma 导出这个变量 JSON。
4. 按 Figma 导出的 alias 结构批量重建完整 semantic 文件。

这样能避免继续猜测 Figma 内部 alias 字段。
