# Grid Tab · 适配规范（v0.1）

> **适用范围**：基础元素 / Tabs 里的 Grid Tab —— Phone 与 Pad 两个变体的「元素尺寸与间距、
> 可见个数、平铺或横滑、按压」。
> **状态**：2026-10-15 修订（v0.2）。规则已落进 `scripts/build-tokens.mjs` 的 `grid-tab` 规格
> （`rules` 数组，同时输出到交付包的 `spec.json` 与 `README.md`）。
> **本版修订**：补齐研发反馈的三处缺口 —— Element 垂直尺寸与上下内距、按各项实测宽度求和判定、
> Phone / Pad 平铺均分的统一口径。
> **不在本轮范围**：Element 的圆角、字号、图标尺寸与颜色 —— 仍按 §2 的既有 token 执行。

## 1. 一句话规则

**不要用「几个」定义可见数量，用「装不装得下」定义。** 每个 Element 先按内容
计算**实测自然宽**并逐个求和：最后一项仍放得下时，Phone / Pad 都把可用宽度等分；
最后一项放不下时，两端都改成自然宽度 + 横向滚动，并露出下一项的一小段边。

为什么不能用固定个数：可见数量同时取决于**屏幕宽度**和**功能名的字数**，这两个都是变量，
而且**同一行里各功能的字数并不相同**，所以不存在一个能与文案无关的固定个数。
「pad 竖屏 6 个」「pad 横屏 9 个」只是某块屏 + 某种文案长度下的**结果**，换个屏或改个文案就失效。

## 2. Token 对照（规则里统一用这套名字）

| 规则里的称呼 | Android 资源 | CSS 变量 | Phone | Pad |
| --- | --- | --- | --- | --- |
| 屏幕边缘留白 `screen_margin` | `spacing_screen_margin_phone` / `_pad` | `--android-spacing-screen-margin-*` | 16dp | 30dp |
| 元素间距 `list_item_padding` | `spacing_list_item_padding_phone` / `_pad` | `--android-spacing-list-item-padding-*` | 8dp | 16dp |
| Element 左右内距 `p/list-item/3` | `p_list_item_3` | `--android-p-list-item-3` | 14dp | 14dp |
| 图标边长 `size/20` | `size_20` | `--android-size-20` | 20dp | 20dp |
| 图标与文字间距 `g/list-item/1` | `g_list_item_1` | `--android-g-list-item-1` | 4dp | 4dp |
| Element 高 `h/m3` | `h_m3` | `--android-h-m3` | 40dp | 40dp |
| Element 圆角 `r/m1` | `r_m1` | `--android-r-m1` | 12dp | 12dp |
| 文字样式 | `@style/Type.Subtitle3.Regular` / `.Bold` | `--android-style-type-subtitle3-*` | 14sp | 14sp |

**不得出现字面数值**。上表的 dp 值只用于核算，实现时一律引用 token。

> **垂直方向没有独立内距 token**：Element 高度由 `h/m3`（40dp）固定，图标（`size/20`）
> 与文字（Subtitle3）用 `gravity=center_vertical` 垂直居中，所以上下内距是
> `(h/m3 − 内容高) / 2` 的**派生结果**（图标行约占 10dp），不需要也不应该新出一个 token。
> Grid Tab 整行高度 = `h/m3` = 40dp；它与外部（模块 / 卡片）的上下留白由宿主容器控制，
> 本组件不额外加 `paddingTop / paddingBottom`。详见 §5.1。

## 3. 计算模型

```
第 i 项自然宽   w_i = 2 × p/list-item/3 + size/20 + g/list-item/1 + 第 i 项文字实测宽
可用宽度        W   = 容器宽度 − 2 × screen_margin
间距            gap = list_item_padding
平铺条件        Σ(i=1..n) w_i + (n − 1) × gap ≤ W
```

因为**每一项的功能名不同、`w_i` 也不同**，所以判定不能拿一个统一的 `w` 去算「能放几个」，
而是把该行**实际项**的宽度逐个相加，和 `W` 比：

- **求和 ≤ W → 平铺**（整行刚好放得下）；
- **求和 > W → 横滑**（至少最后一项放不下）。

如果把 `n_max` 当成一个参考数字（用于业务评估文案长度上限），定义为：
把候选文案按实测宽度**升序排列**，能同时塞进 `W` 的最大个数 `k`，
即满足 `Σ(i=1..k) w_i + (k − 1) × gap ≤ W` 的最大 `k`。
**它只是评估用的参考值，运行时判定一律用上面的「求和 ≤ W」，不要用 `n_max` 反推实现。**

`n` 是该行实际的功能项数量，由业务数据决定；交付 XML 里的 5 个 Element 只是样件，不是规格。

> **§4 表里的 4 / 5 / 6 字（108 / 122 / 136dp）是怎么来的**：那是**举例宽度**，
> 用来验证「同一块屏、不同文案长度 → 不同容量」这条结论，**不是给实现取值的规格**。
> 实现一律用运行时 `TextView` 的实测宽度（`measureText` / `getMeasuredWidth`），
> 不得把 108 / 122 / 136 写进代码或按字数查表。

其中 `gap` = `list_item_padding`，`文字宽` 随功能名字数变化（14sp 中文字约 14dp/字）。

> **为什么按运行时实测宽度算，而不是按机型写个数**：Android 上没有「360 / 800」这种运行时概念，
> Pad 判定靠 `sw600dp` 资源限定符选到 30dp 的 `screen_margin`；容量还会随窗口（分屏、自由窗口、
> 折叠屏展开）变化。个数必须在布局阶段用实测宽度算，不能写死。

## 4. 参考机型核算（仅用于验证结论，不是取值规格）

下表假设**该行所有标签字数相同**，按 §3 的 `n_max` 参考定义实算，用来验证
「同一块屏、不同文案长度 → 不同容量」这条结论。`w` 分别取 4 字（108dp）、5 字（122dp）、
6 字（136dp）；这三个宽度是**假设值**，实现时不要采用。

| 屏幕 | 可用宽 W | 间距 | 4 字标签 n_max | 5 字标签 n_max | 6 字标签 n_max |
| --- | --- | --- | --- | --- | --- |
| Phone 360dp | 328dp | 8dp | 2 | 2 | 2 |
| Phone 412dp | 380dp | 8dp | 3 | 2 | 2 |
| Pad 竖屏 800dp | 740dp | 16dp | 6 | 5 | 4 |
| Pad 1024dp | 964dp | 16dp | 7 | 7 | 6 |
| Pad 横屏 1280dp | 1220dp | 16dp | 9 | 8 | 8 |

口径说明：

- 表里数字是**等字数假设下**的 `n_max` 参考值；真实场景里一行内各功能字数不同，
  必须回到 §3 的「求和 ≤ W」判定，不能用本表的个数。
- 「Pad 竖屏 6 个」「Pad 横屏 9 个」都能在表里对上（前者是 800dp + 4 字，后者是 1280dp + 4 字），
  但同一块屏换文案就从 9 掉到 8 —— 这正是不该把个数写进规则的原因。
- Phone 上 4 字标签容量是 2（360dp）/ 3（412dp），这个数字随屏幕宽度浮动，不是固定值。

## 5. 两端行为细则

| | Phone | Pad |
| --- | --- | --- |
| 元素宽度 | 平铺时 `0dp` + `weight=1`（等分）；横滑时 `wrap_content` | 平铺时 `0dp` + `weight=1`（等分）；横滑时 `wrap_content` |
| 装得下 | 等分填充容器（口径见 §5.2） | 等分填充容器（口径见 §5.2） |
| 装不下 | 自然宽度 + 横滑 | 自然宽度 + 横滑 |
| 垂直尺寸 | 行高 `h/m3`，内容垂直居中（口径见 §5.1） | 同 Phone |
| 点击 | 支持（有按压态） | 支持（有按压态，只作触摸反馈） |
| 横滑 | 支持 | 支持（横滑属于排布行为，不是点击交互） |
| 容器宽度 | `match_parent`（不写死 360dp） | `match_parent` |


### 5.1 垂直尺寸与上下间距（分层定义）

**基本原则：上下间距只属于「模块层」，元素层不持有上下间距。**

- 元素层：Element **高度固定**为 `h/m3` = 40dp，**不随内容变化**；
  图标（`size/20`）与文字用 `android:gravity="center_vertical"` 在 40dp 内**垂直居中**，
  所以上方、下方的内距是派生结果 `(h/m3 − 内容高) / 2`（图标行约 10dp），**不单独定义上下内距 token**；
  Element 只显式定义**左右内距** `p/list-item/3`（14dp），**不要写 `paddingTop / paddingBottom`**。
- 模块层：Grid Tab **整行高度 = `h/m3` = 40dp**；它与外部（上/下相邻模块、卡片）的纵向间距由
  **模块 / 宿主容器**负责，默认引用 `spacing/app_group_padding`（Phone 14dp / Pad 30dp）。
  本组件自身不额外加垂直 padding。
- **页面拼接时**：模块默认带的上下间距，在模块拼成一个完整页面时由**宿主 / 拼接层统一置 0**；
  元素侧无需感知，也不需要为此新增 token。
- 如果实现方改用 `wrap_content` 作为 Element 高度，则**必须**显式补
  `paddingTop = paddingBottom = (h/m3 − size/20) / 2`，否则会丢掉 40dp 的高度基准 ——
  推荐直接用固定高度加居中，避免这个坑。

### 5.2 平铺均分的口径

Phone / Pad 平铺时「均分」的都是**可用宽度 `W`**（= 容器宽度 − 2 × `screen_margin`），
**不是**把空白再摊一遍，也不是「先按内容排、剩余空白平分」：

```
每项宽度 = ( W − (n − 1) × gap ) / n
         = ( 容器宽度 − 2 × screen_margin − (n − 1) × list_item_padding ) / n
```

- 间距 `gap` 先被扣除，剩下的宽度在 `n` 项之间**等分**，所以**每项宽度完全相同**，与各自文字长短无关；
- 实现方式：容器 `layout_width="match_parent"` + 左右 `padding = screen_margin`（Phone 16dp / Pad 30dp）；
  Element `layout_width="0dp"` + `layout_weight="1"`；第 2 项起 `layout_marginStart = list_item_padding`
  （Phone 8dp / Pad 16dp）。`LinearLayout` 的 weight 分配的正是 `W − Σgap` 的剩余部分，
  结果与上面的公式一致；
- 等分后项内内容（图标 + 文字）整体水平居中：`gravity="center"`；
- 注意区分：**两端平铺态都是等分**（不看单项内容），**只有横滑态才是跟随内容**。
- **少项拉伸**：`n` 很小时（例如 2 项）等分会把 Element 拉得很宽，属已知取舍；
  是否需要给 Element 一个最大宽度见 §8。

**横滑容器的通用要求（两端一致）：**

- 滚动容器左右内距 = `screen_margin`，用 `clipToPadding="false"` 让内容可以滑到屏幕边缘，
  最后一项不贴边、不被裁一半；
- 不显示滚动条（`android:scrollbars="none"`）；
- 末尾保留 **next-peek**（露出下一项的一小段），提示「右边还有内容」。peek 宽度建议取
  `screen_margin / 2`（与卡片组规则一致），属派生值，见 §8。

## 6. 文字与溢出约束

- 文字单行、超出末尾省略：`android:singleLine="true"` + `android:ellipsize="end"`；
- Element 宽度由内容决定，因此**必须约束文字长度**，否则一个超长功能名会吃掉整条；
- 建议文案长度上限 4–6 个汉字；超过时由业务侧截断或改短，组件侧只做省略不换行；
- 如果后续需要「强制最长宽度」（例如 6 字就封顶），要新增一个设计 token（如
  `max_element_width`）后再引用，**不要直接写死数值**。

## 7. 与 Android 交付物的对应

交付包 `generated/packages/grid-tab/`：

- 平铺态（Phone / Pad 相同）：`LinearLayout`（`match_parent`，
  左右 `spacing_screen_margin_*`），Element `0dp` + `weight=1`，
  项间距 `spacing_list_item_padding_*`；
- 横滑态（Phone / Pad 相同）：`HorizontalScrollView`（`match_parent`，左右同一份
  `spacing_screen_margin_*`）包一层 `wrap_content` 的 `LinearLayout`，Element 全部
  `wrap_content`，项间距 `spacing_list_item_padding_*`；
- `lenovo_grid_tab_phone.xml` 是 Phone 5 项样件，5 个自然宽项在 360dp 内放不下，
  因此静态展示横滑态；`lenovo_grid_tab_pad.xml` 是 Pad 5 项样件，在 800dp 内放得下，
  因此静态展示等分态。运行时必须按 §3 的实测总宽在两态之间切换；
- 第 5 个 Element 是**按压态静态样件**（换 `debc9` 图标 + text/3 + Bold 字重）；
  运行时按压需由 `state_pressed` / 触摸态驱动切换，目前包内尚未生成 selector，见 §8；
- 两份 XML 里的 Element 都是 5 个，仅作样件。
- 两份 XML 的 Element 都**不设** `paddingTop / paddingBottom`：高度由 `h/m3`（40dp）固定，
  内容 `gravity="center"` 垂直居中；左右内距仍为 `p/list-item/3`。

## 8. 待确认 / 待补

1. **按压 selector 未生成**：规则已声明按压态由 `state_pressed` 驱动，但包内只有两套静态资源，
   没有 icon 的 `selector` 和文字色的 `ColorStateList`。要「接入即生效」需补这两个资源，
   并给子视图加 `android:duplicateParentState="true"`（按压目标是最外层 Element）。
2. **字重无法用 selector 表达**：`regular → bold` 属于 `style` 切换，不是状态列表能驱动的；
   要么在代码里切，要么从规则里去掉「按压变字重」这一条。需拍板。
3. **next-peek 取值**：建议 `screen_margin / 2`（Phone 8dp / Pad 15dp），目前无独立 token，
   需确认是否要单独出一个 `spacing_grid_tab_peek_phone / _pad`。
4. **Pad 少量项过度拉伸**：`n` 很小时（例如 2 个）等分会把 Element 拉得很宽。
   是否需要给 Element 一个最大宽度（到顶后改为左对齐或居中）？需要的话要新出 token。
5. **元素数量上限**：本规范只管排布，未定义「一行最多几项」；如果业务上要限上限，需单列一条。
6. **预览仍是 360 / 800 参考机型**：HTML demo 里 Phone bar 固定 360px、Pad bar 固定 800px，
  是 Figma 参考机型的静态样件，不是运行时行为；线上规则以 §3 的计算模型为准。
7. **上下间距的颗粒度**：本文按「模块层默认上下间距复用 `spacing/app_group_padding`（Phone 14dp / Pad 30dp）」
   来写。但该 token 现有注解是「应用组间距」，语义偏「组与组之间」。需确认「模块」与「应用组」是否同一颗粒度 ——
   若是则直接复用，若要区分则新立一个模块级 token（如 `spacing/module_gap`）。

## 9. 研发反馈答复（2026-10-15）

| 研发提问 | 结论 |
| --- | --- |
| 1. Element 只定义了左右内距，没定义上下间距 | **上下间距只属于模块层，元素层不持有。** 元素高度固定 `h/m3`=40dp、内容垂直居中，上下内距是派生值 `(h/m3−内容高)/2`（约 10dp），不新增 token；模块级上下间距默认用 `spacing/app_group_padding`（Phone 14 / Pad 30），页面拼接时由宿主统一置 0。见 §5.1。 |
| 2. 各项字数不同，`n_max` 要实算还是取 4/5/6 字示例 | **实算**。用各项 `w_i` 求和判定：`Σw_i + (n−1)×gap ≤ W` 才平铺。108/122/136dp 只是 §4 核算表的假设宽度，**不进代码、不按字数查表**。见 §3。 |
| 3. 平铺时到底分什么 | Phone / Pad 都分**可用宽度 `W`**（容器宽 − 2×`screen_margin`），gap 先扣除：每项宽 = `(W − (n−1)×gap) / n`，各等宽。不是分剩余空白。见 §5.2。 |

## 10. 变更记录

- 2026-10-09 v0.1：首版。把规则从「按机型写死个数」改为「按容量判定」；Phone 容器宽度
  从写死 `360dp` 改为 `match_parent`；Element 文字补 `singleLine` + `ellipsize`；
  rules 文本重写为 8 条并同步进交付包。
- 2026-10-15 v0.2：按研发反馈补齐三处 —— 明确 Element 垂直尺寸与上下内距（派生值，不新增 token）；
  §3 判定改为「各项实测宽求和 ≤ W」，并说明 §4 的 4/5/6 字宽度仅为假设值；§5.2 写清平铺均分
  的是可用宽度 `W`（含公式与实现方式）。rules 文本同步更新并重建交付包。
- 2026-10-15 v0.2（补）：§5.1 改为「分层定义」——明确上下间距属于模块层、元素层不持有；
  模块级默认引用 `spacing/app_group_padding`，页面拼接时置 0；§9 答复表同步；§8 新增颗粒度待确认项。
- 2026-10-20 v0.3：`p/list_item_3` 已由 12dp 调整为 14dp（与 tokens / Figma 同步）。
  Token 对照表、§5.1 与 §4 的示例宽度（108 / 122 / 136dp）随之更新，容量表按新值重算。
- 2026-12-02 v0.4：Phone 平铺口径改为与 Pad 一致：最后一项放得下时等分可用宽度，
  最后一项放不下时才整条切换为自然宽度横滑。
