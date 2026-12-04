# 田字格生图规范（2 元素合成 1 个整体）

用于频道 / 专题入口的方形卡片图标。每组固定两个元素，合并成一个整体，输出透明底 PNG。
触发词：生图、田字格、频道图标、两元素、磨砂玻璃、透明底、深浅模式共用。

## 画布与导出

| 项 | 参数 |
| --- | --- |
| 画布 | 1600×960（5:3，接口唯一生成规格） |
| 通道 | RGBA，四角 alpha = 0 |
| 机身 alpha | 0.98–1.0，通透感靠颜色与内发光 |
| 内侧亮边 | 1.5px，白 60% |
| 外侧暗边 | 1px，黑 10% |
| 用途 | 单张图同时适配浅色卡与深色卡 |

接口只会输出 5:3，不存在 1:1 画布。这里说的「1:1」只约束元素本身的构图：
两元素的合并外接框要接近正方形，落在 5:3 画布中间，左右留透明边。
不要为了凑方图去补画布或裁切。

## 输入规格

| 字段 | 说明 |
| --- | --- |
| 组名 | 中文主题名，同时作为文件名前缀 |
| 元素 A / 元素 B | 两个具体物件，必须能物理接触 |
| 组合方式 | 说明两者如何贴合、叠放或穿插 |
| 色系 | 2–3 个相邻色系，禁止超过 3 个 |

## 提示词模板

完整模板见 `output/imagegen/glass-icons/PROMPT_TEMPLATE.md`，与 `gen.py` 的 `TEMPLATE` 逐字一致。核心约束：

```text
Style/medium: 3D render of frosted translucent acrylic icon, tinted translucent resin with a soft
  matte-satin sheen, soft silicone-gel softness
Materials: thin clear polished outer skin with a crisp bright contour line + lightly frosted layer
  + blurred inner volume; light passes through the body and lights it from within, the core glows
  brighter than the rim; the colour fills the whole body, only a hairline at the edge lightens
Surface finish: frosted matte-satin shell with a soft diffuse sheen, still colourful and translucent,
  no glossy plastic polish
Opacity: roughly 60 to 75 percent opaque, thicker edges and core are denser
Lighting: one broad diffuse highlight upper left, gentle fill lower right, thin rim light,
  no small sharp specular dots
Color: two to three harmonious hue families, clear luminous pastel, no grey cast, no muddy tone
Composition: two elements form one combined unit, touching and overlapping, roughly square bounding box,
  never stacked one above the other
Background: transparent with real alpha channel
```

## 材质分层

| 层 | 表现 | 写错的后果 |
| --- | --- | --- |
| 外壳 | 1–1.5px 亮边，白 60% | 没有亮边就变棉花糖 |
| 中层 | 轻磨砂、弥散高光 | 写 milky / opal 会整块发灰 |
| 内核 | 雾化体积 + 内发光 | 没有内核就没有通透感 |

## 配色规则

- 2–3 个相邻色系，最多 3 个，四色以上立刻变花。
- 主体明度保持 80% 以上，饱和度中等；单色系会显得单调。
- 低饱和只允许出现在外缘，不能压到主体。
- 同一套图里避免相邻两张撞色：暖红给竞速，墨绿给策略，钴蓝给认证，湖青给经营。

## 构图规则

- 两个元素必须接触、叠合，读成一个整体。
- 整体外接框接近正方形，禁止竖长堆叠，也禁止横向拉长。
- 元素之间不留空隙，也不允许第三层背景。
- 「1:1」指元素外接框，不是画布：不要把宽扁元素硬塞进正方形画布。

## 七个业务主题

| 文件 | 主题 | 元素 A + 元素 B（组合方式） | 色系 |
| --- | --- | --- | --- |
| 01-draw-design | 绘图设计 | 调色盘 + 画笔斜放在盘面上 | 珊瑚 / 蜜桃 / 薄荷 |
| 02-kids-park | 儿童乐园 | 积木 + 气球别在左上角，外框接近正方 | 薄荷青 / 珊瑚 |
| 03-ereading | 电子阅读 | 书整体斜 20°，缎带平贴页面 | 奶油 / 雾蓝 / 玫瑰 |
| 04-popular | 人气必备 | 奖杯斜 20°，星贴在杯口右侧 | 蜂蜜金 / 香槟 |
| 05-media | 影音宝库 | 场记板 + 耳机挂在板沿 | 薰衣草 / 粉紫 |
| 06-learning | 学习提升 | 学士帽斜 20°，灯泡斜靠帽檐 | 靛蓝 / 暖黄 / 金流苏 |
| 07-office | 办公效率 | 文件夹 + 齿轮压在封面上 | 长春花蓝 / 青蓝 |

## 十个游戏主题

| 文件 | 主题 | 元素 A + 元素 B（组合方式） | 色系 |
| --- | --- | --- | --- |
| 01-casual-relax | 休闲摸鱼 | 三张扑克扇形排开 + 骰子压在前牌上（斗地主类） | 奶油 / 柔红 |
| 02-competitive-storm | 竞技风暴 | 塔防炮台 + 圆盾靠在基座 | 石板蓝 / 暖橙 |
| 03-pro-certified | 高玩认证 | 游戏鼠标（俯视微斜）+ 背面立体大写 V | 石墨蓝 / 钴蓝 |
| 04-team-up | 开黑速来 | 手持喇叭 + 飘出的对话气泡 | 紫罗兰 / 玫粉 |
| 05-racing | 竞速狂欢 | 方向盘 + 小格旗插在上缘 | 赛车红 / 奶油白 |
| 06-strategy | 谋权争霸 | 三/四视角方形城楼 + 战旗绕垛口（方形构图，不要高塔） | 深墨绿 / 古金 |
| 07-dimension | 无限次元 | 圆角方形门框 + 立方体穿门而过（方形构图） | 深靛蓝 / 青 |
| 08-rpg | 角色扮演 | 骑士头盔 + 长剑斜挡面甲 | 银蓝 / 金 |
| 09-simulation | 经营模拟 | 三/四视角小店 + 金币叠放在墙边 | 湖青 / 蜜金 |
| 10-open-world | 开放世界 | 地球 + 指南针压在地球上 | 湖蓝 / 沙金 |

语义按用户心智定，不要按字面画抽象符号：休闲摸鱼是快速牌局，竞技风暴是塔防对战，
高玩认证是游戏鼠标上的 V 标，开黑速来是喊人用的喇叭。

## 生成命令

```bash
cd output/imagegen/glass-icons
python3 gen7.py            # 七组业务主题
python3 gen7.py 03         # 只重跑第三张
python3 gen10.py           # 十组游戏主题（内置 4 次 500 重试）
python3 gen10.py 03        # 只重跑第三张
python3 finish.py ai7      # 不透明机身 + 双向边
python3 finish.py games
python3 sheet.py ai7/glass # 浅色 / 深色对照图
python3 sheet.py games/glass
```

接口读取同目录 .env：IMAGE_BASE_URL、IMAGE_API_KEY、IMAGE_MODEL、IMAGE_SIZE、IMAGE_QUALITY。
model 用 `gpt-image-2.5-c`，size 固定 1600x960，
quality 必须写 high 或 low，写 auto 返回 503。

## 后处理（不透明机身 + 双向边）

模型给的身体是 60–75% 半透明，直接放到深色卡上会整块发灰。`finish.py` 做三件事：

1. 机身 alpha 拉到 0.985，只保留抗锯齿轮廓；
2. 内圈 1.6px 提亮到 0.55，做出玻璃厚边的菲涅尔亮边；
3. 外圈 1.2px 压暗 0.22、alpha 0.30，给浅色底一个可读的轮廓。

只调一条亮边不够：白边在浅底上看不见、在深底上过亮。双向边让浅色底靠暗边立轮廓，
深色底靠亮边立轮廓。

## 验收清单

| 检查项 | 通过标准 |
| --- | --- |
| 尺寸 | 1600×960（5:3） |
| 通道 | RGBA，四角 alpha = 0 |
| 机身 | alpha 0.98–1.0 |
| 组合 | 两元素一体，外接框接近正方形 |
| 配色 | 不超过 3 个色系 |
| 深浅 | 浅色卡与深色卡都能看清轮廓 |
| 内容 | 无文字、无水印、无多余物件 |

## 维护

- 提示词唯一来源：`gen.py` 的 `TEMPLATE`；改完同步 `PROMPT_TEMPLATE.md` 和本文。
- 主题唯一来源：`gen7.py` / `gen10.py` 的 `JOBS`；新增主题同时补本文表格和 skill。
- 页面入口：公控库顶部「交付」之后的「生图」，由 `scripts/sync-imagegen-rules.mjs`
  把本文转成 HTML，随 `npm run dev` / `build` 自动同步，不要在页面里手改。
