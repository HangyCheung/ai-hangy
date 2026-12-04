# Band 卡片内容矩阵（命名与槽位）

与代码 **`src/types/card-content.ts`** 一致：非法 `(内容类型, 规格)` 不得进入布局数据；校验用 `assertValidContentSpan` / `assertValidBandCellContent`。

## 规格 `CardSpan`

布局与数据字面量：`1x2` | `1x4` | `2x4`（列×行，与 [`README.md`](../README.md) 一致）。

> **已移除**：`1x1`（XS，小方块）与 `2x2`（banner，2列×2行大卡）。`CardSpan` 类型、`cardSpanDisplayLabel`、`resolveColSpan` 及本矩阵均已同步更新。

**界面展示名**（`cardSpanDisplayLabel`）：`1x2`→**S**，`1x4`→**M**，`2x4`→**L**。

## 内容类型 `ContentKind`

| 中文 | 标识 |
|------|------|
| 应用 | `app` |
| 游戏 | `game`（槽位与 `app` 相同） |
| 快应用 | `quickApp` |
| 小游戏 | `miniGame` |
| 壁纸 | `wallpaper`（仅 `1x4`） |
| 壁纸榜单 | `wallpaperRanking` |
| 榜单 | `ranking`（主体细分：`RankingSubject` = `app` \| `game` \| `quickApp` \| `miniGame`） |

## 设计组件名

`bandCardComponentName(kind, span)`：`BandCard.{contentKind}.{span}`，例如 `BandCard.app.1x4`。

## 元素槽位 `CardElementSlot`

| 标识 | 含义 |
|------|------|
| `icon` | 图标 |
| `title` | 名称 |
| `cta` | 主按钮 |
| `description` | 描述 |
| `heroImage` | 大图/背景 |
| `downloadCount` | 下载次数 |
| `appSize` | 应用大小 |
| `rankTitle` | 榜单名 |
| `favoriteCount` | 收藏次数 |
| `media` | 图片或视频（小游戏 2×4） |

## 有效组合与槽位顺序

### `app` / `game`

| 规格 | 槽位 |
|------|------|
| `1x2` | `icon`, `title`, `cta`, `description` |
| `1x4` | `heroImage`, `icon`, `title`, `cta`, `description`, `downloadCount` |
| `2x4` | 同上 + `appSize` |

### `quickApp`

| 规格 | 槽位 |
|------|------|
| `1x2` | `icon`, `title`, `cta`, `description` |
| 其他 | 不支持 |

### `miniGame`

| 规格 | 槽位 |
|------|------|
| `1x2` | `icon`, `title`, `cta` |
| `2x4` | `media`, `icon`, `title`, `cta`, `description` |
| 其他 | 不支持 |

### `wallpaper`

| 规格 | 槽位 |
|------|------|
| `1x4` | `heroImage`, `title`, `favoriteCount` |
| 其他 | 不支持 |

### `wallpaperRanking`

| 规格 | 槽位 |
|------|------|
| `2x4` | `rankTitle`, `description`, `heroImage` |
| 其他 | 不支持 |

### `ranking`

| 规格 | 槽位 |
|------|------|
| `1x4` | `rankTitle`, `icon`, `title`, `cta`, `description` |
| `2x4` | `rankTitle`, `icon`, `title`, `cta`, `description` |
| 其他 | 不支持 |

## API 摘要

- `getSlots(kind, span)` → `CardElementSlot[]` | `null`
- `isValidContentSpan` / `assertValidContentSpan`
- `assertValidBandCellContent`（`BandCell` 上 `data.contentKind` 可选）
- `listValidContentVariants()` 枚举全部合法组合
