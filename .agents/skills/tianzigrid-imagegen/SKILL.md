---
name: tianzigrid-imagegen
description: 田字格图标素材生图。当用户要为频道 / 专题入口生成方形卡片图标、要求"两个元素合成一个整体"、磨砂奶玻璃质感、5:3 透明底 PNG、或深浅模式共用一张图时使用。覆盖提示词模板、配色上限、构图规则、17 组主题映射、生成接口调用与不透明机身 + 双向边的后处理。
---

# 田字格生图

## 何时使用

- 频道 / 专题入口的方形卡片图标（田字格）
- 需要「每组固定两个元素，合成一个整体」的素材
- 需要浅色与深色卡片共用同一张 PNG
- 需要 5:3 透明底、元素取方形构图

## 产出规格

| 项 | 值 |
| --- | --- |
| 画布 | 1600×960（5:3，接口唯一生成规格） |
| 通道 | RGBA，四角 alpha = 0 |
| 机身 alpha | 0.98–1.0（不透明） |
| 内侧亮边 | 1.6px，白 55% |
| 外侧暗边 | 1.2px，还原色 22% |
| 配色 | 2–3 个相邻色系 |
| 构图 | 两元素接触叠合，外接框接近正方形 |

## 工作流

1. 读 `05-docs/tianzigrid-imagegen.md`（唯一权威规则）。
2. 在 `output/imagegen/glass-icons/` 下定义 jobs：组名 / 元素 A / 元素 B / 组合方式 / 色系。
3. 业务主题改 `gen7.py`，游戏主题改 `gen10.py`。
4. 生成：`python3 genN.py <编号>`，先出单张确认，再批量。
5. 后处理：`python3 finish.py <目录>`，输出到该目录下的 `glass/`。
6. 对照检查：`python3 sheet.py <目录>/glass`，同时看浅色与深色底。
7. 汇报尺寸、alpha 范围、色系数，以及浅深两种底色的轮廓可读性。

## 提示词要点

- 磨砂写 `lightly frosted`，不要写 `milky / opal`，否则整块发灰。
- 必须同时要 `thin clear outer skin`、`frosted layer`、`blurred inner volume` 三层。
- 高光只保留 `one broad diffuse highlight`，禁止 `small sharp specular dots`。
- 透光用 `light passes through the body, core glows brighter than the rim`。
- 构图写 `roughly square bounding box` + `never stacked one above the other`。
- 配色写 `two to three harmonious hue families`，超过三色立刻变花。
- 接口只出 5:3；「1:1」只约束元素外接框，宽扁元素换成天然方形的等价物。

## 主题映射

七个业务：绘图设计（调色盘 + 画笔）、儿童乐园（积木 + 气球）、电子阅读（书 + 缎带）、
人气必备（奖杯 + 星）、影音宝库（场记板 + 耳机）、学习提升（学士帽 + 灯泡）、
办公效率（文件夹 + 齿轮）。

十个游戏：

| 主题 | 元素 A + 元素 B | 色系 |
| --- | --- | --- |
| 休闲摸鱼 | 扑克扇形 + 骰子 | 奶油 / 柔红 |
| 竞技风暴 | 塔防炮台 + 盾牌 | 石板蓝 / 暖橙 |
| 高玩认证 | 游戏鼠标 + 背面立体 V | 石墨蓝 / 钴蓝 |
| 开黑速来 | 手持喇叭 + 对话气泡 | 紫罗兰 / 玫粉 |
| 竞速狂欢 | 方向盘 + 小格旗 | 赛车红 / 奶油白 |
| 谋权争霸 | 方形城楼 + 战旗 | 深墨绿 / 古金 |
| 无限次元 | 方形门框 + 立方体（方形构图） | 深靛蓝 / 青 |
| 角色扮演 | 骑士头盔 + 长剑 | 银蓝 / 金 |
| 经营模拟 | 小店 + 金币叠 | 湖青 / 蜜金 |
| 开放世界 | 地球 + 指南针 | 湖蓝 / 沙金 |

语义按用户心智定：休闲摸鱼 = 斗地主这类快速牌局，竞技风暴 = 塔防对战，
高玩认证 = 游戏鼠标上的 V 标，开黑速来 = 喊人用的喇叭。

## 命令

```bash
cd output/imagegen/glass-icons
python3 gen7.py 03          # 单张业务
python3 gen10.py 03         # 单张游戏
python3 finish.py ai7       # 不透明 + 双向边
python3 sheet.py ai7/glass  # 浅深对照图
```

接口配置在 `.env`：IMAGE_BASE_URL、IMAGE_API_KEY、IMAGE_MODEL、IMAGE_SIZE、IMAGE_QUALITY。
model 用 `gpt-image-2.5-c`，size 固定 1600x960，
`quality` 必须显式写 `high` 或 `low`，写 `auto` 会返回 503。

## 常见错误

| 现象 | 原因 | 处理 |
| --- | --- | --- |
| 整块发白、发灰 | 磨砂写太重或 alpha 过低 | 改 `lightly frosted`，机身 alpha 提到 0.98 |
| 太花 | 色系超过 3 个 | 收敛到 2–3 个相邻色系 |
| 像塑料 | 出现锐点高光 | 只保留大面积柔光 |
| 竖着堆 | 缺构图约束 | 加"接近正方形、禁止上下叠" |
| 横向拉长 | 元素本身宽扁 | 换等价方形元素，画布仍保持 5:3 |
| 浅色底没轮廓 | 只有亮边 | 补 1px 外侧暗边 |

## 站点入口

公控库顶部「交付」之后有「生图」。页面由 `scripts/sync-imagegen-rules.mjs`
从 `05-docs/tianzigrid-imagegen.md` 生成，随 `npm run dev` / `build` 自动同步；
改规则只改源文档，不要在页面里手改。
