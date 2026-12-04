# 字体 / 字重 / 样式：研发现状与设计系统差异

> 对照对象：研发《字体字重与样式梳理》（Appstore5 仓库）与本项目当前设计系统
> （`tokens/variables/latest/font.xml`、`tokens/variables/android-component-variables.xml`、
> `prototype/lenovo-design-system/src/styles.css`）。
> 对照日期：2026-11-09。

## 结论

字体族、16 个字号档位、主要行高基本一致，真正的差异集中在字重：

- **当前设计系统只有 400 / 600 两档，研发仍在使用 400 / 500 / 600 三档。**
- 研发侧 500（Medium）在 XML 中直接声明 20 处；按 `@style/` 引用统计，
  Medium 变体合计 30 处引用，其中 `Type.Title1.Medium` 17 处是主体。
- 研发的 `Bold` 实际是 600，不是 700；这一点与设计系统一致。
- 排行卡名称 `Type.RankingCard.Name` 研发是 500，设计系统是 600，属确定的单点差异。
- 研发还有 174 处布局直接写 `android:textStyle="bold"`，既不用 HYQiHei，也不走 `Type.*`，
  最终是系统 sans-serif + 合成粗体；这是文档自己标出的最大观感偏差，但不在本次字重收敛范围内。

## 逐项对照

| 维度 | 研发现状 | 设计系统当前 | 差异判断 |
|---|---|---|---|
| 字重档位 | 400 / 500 / 600 | 400 / 600 | **核心差异**：500 已并入 600，研发未同步 |
| `Bold` 实际值 | 600（Semibold，不是 700） | 600 | 一致 |
| 字体族 | HYQiHei；数字用 D-DIN Exp | HYQiHei；数字用 D-DIN Exp | 设计意图一致 |
| 字号档位 | Display2 40 / Display1 32 / Title4 24 / Title3 20 / Title2 18 / Title1 16 / Subtitle3 14 / Subtitle2 12 / Subtitle1 10 / Button3 16 / Button2 14 / Button1 12 / Body2 16 / Body1 14 / Tabs2 16 / Tabs1 12 | 同左，16 档完整对应 | 一致 |
| 行高 / 行距 | Display2 50sp；Title1 22sp；Button3 22sp；Tabs2 22sp；Subtitle1 1.2；Body1 / Body2 1.5 | 同左 | 一致 |
| 样式数量 | `Type.*` 52 个变体，引用 23 个，29 个零引用 | 16 档 × 2 字重 + RankingCard 4 = 36 个样式 | 研发多出 Medium、CategoryChips、CategoryAppName、Tag.Caption 等；多数零引用 |
| RankingCard.Name | 16dp / 500 / 22dp | 16dp / 600 / 22dp | **确定差异**，研发需改为 600 |
| RankingCard 其他 | Title 600；Description 400；Action 400 | 同左 | 一致 |
| Button1 | Medium 3 处、Regular 2 处，两者实际都是 400 | Bold 600 / Regular 400 | **定义差异**；需确认 Button1 是否真的使用 Bold |
| 174 处 `textStyle="bold"` | 系统 sans-serif + 合成粗体，不指定字体族 / 字号 / `Type.*` | 设计系统要求走 HYQiHei token | **最大遗留偏差**，但属历史布局，不是本次字重同步能覆盖的 |
| 游离字体族 | `sans` 1 处、`sans-serif` 1 处 | 不允许 | 需清理 |
| 字体文件 | 仓库无 ttf/otf，依赖联想 ROM 内置 HYQiHei | Web 侧随包 55S / 70S woff2（55S 待换 60S） | Android 交付仍依赖 ROM；换机或非联想 ROM 有回退风险 |
| API 26 / 27 | `android:textFontWeight` 不生效，500 回落 400 | 同样使用 `textFontWeight` | 共同风险，不是研发单方偏差 |

## 需要研发同步的改动

1. **删除 Medium 档，所有 `.Medium` 引用改到 `.Bold`（600）。**
   优先处理 `Type.Title1.Medium`（17 处）、`Type.Title3.Medium`（4 处）、
   `Type.Title2.Medium`（2 处），以及 Title4 / Subtitle2 / Button2 / Button1 / Body1 各 1 处。
2. **`Type.RankingCard.Name` 从 500 改为 600。**
3. **确认 `Type.Button1` 的字重。** 研发当前 Medium / Regular 都是 400；
   设计系统的 `Button1.Bold` 是 600。若页面确实用到 12sp 粗体按钮，需要改成 600；
   若没有使用场景，保持 Regular 400 即可，但要删掉名不副实的 Medium。
4. **清理 174 处 `android:textStyle="bold"`。** 这些布局没有指定 `fontFamily`，
   实际不是 HYQiHei 600。能归入 `Type.*` 的改用对应样式；暂不能归入的，
   至少补 `android:fontFamily="@string/font_hyqihei"`，避免继续用系统 sans-serif。
5. **清理 2 处 `sans` / `sans-serif` 游离写法。**
6. **29 个零引用样式先不要直接删。** 其中包含设计导出的预留档位，
   等设计确认保留范围后再做资源精简，避免误删后续要用的档位。

## 设计侧需要先自查的两处

这两处不是研发的问题，但会让「同步后仍对不上」：

- `tokens/variables/latest/font.xml` 写的是 `weight_regular = 60S`、`weight_bold = 70S`，
  这与设计口径一致：Regular 400 = 60S，Bold 600 = 70S。
  但 Web `styles.css` 的 400 实际加载的是 `HYQiHei-55S-7.woff2`（Book），
  这是预览侧的错误，需要把 55S 换成 60S。
- `prototype/lenovo-design-system/README.md` 仍写着字重保留 `60S`、`70S`、`80S`，
  与本次收敛后的两档不一致，属文档残留。

## 证据位置

- 研发文档：`~/Library/Containers/com.bytedance.macos.feishu/Data/Downloads/字体字重与样式梳理.md`
- 字重 token：`tokens/variables/latest/font.xml`
- Android 交付样式：`tokens/variables/android-component-variables.xml`
- Web 字体加载：`prototype/lenovo-design-system/src/styles.css`
- 生成 token：`prototype/lenovo-design-system/generated/tokens.css`
- 项目走查规则：`05-docs/global-walkthrough-checklist.md`（只认 400 / 600）
