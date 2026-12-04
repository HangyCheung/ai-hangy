# 走查问题清单 · <APK versionName>

> 研发只看这一份：每条问题写清「哪里错 → 设计变量 → 实机现状 → 怎么改 → 怎么验」。
> 过程记录（L0 / L1 / L2、覆盖率、证据清单）在 `QA.md`，不进这份。

## 问题清单

问题按模块分组：先写 `module`，报告会按模块生成标题，模块下面平铺问题；
每条问题必须有 `title` 主标题。没有 `diff` 行就不是问题；设计列必须写变量名，不能只写数字。

```issue
id: A1
module: 应用列表
module-code: v2_app_one
title: 行底距多 8dp，列表被顶开
priority: P1
where: 分类页 · 应用列表 · 行根
symptom: 按下没有任何视觉反馈
diff: padding-top | spacing/list_item_padding · 8dp | 16dp（硬编码）
diff: 行底距 | spacing/list_item_padding · 8dp | 0
fix: view_three_row_app_collection.xml:5 删除 paddingTop="@dimen/spacing_list_item_padding"
fix: 保留 paddingStart/End="@dimen/spacing_app_grid_padding"
verify: paddingTop=0；标题底 = 卡顶；三档一致
phone: design=shots-annotated/A1-design-phone.png real=shots-annotated/A1-real-phone.png delta=+8dp
pad-portrait: design=shots-annotated/A1-design-pad-portrait.png real=shots-annotated/A1-real-pad-portrait.png delta=+8dp
pad-land: design=shots-annotated/A1-design-pad-land.png real=shots-annotated/A1-real-pad-land.png delta=+8dp
impact: 同卡型全频道
```

## 填写约束

- `diff` 每行一个属性，格式固定为「属性 | 设计变量 · 值 | 实机现状」；实机是硬编码时注明「硬编码」。
- `module` 必填，只写模块名（如「应用列表」「排行卡」），不要重复频道；频道由 `where` 第一段自动显示在模块标题右侧。
- `module-code` 可选：有 `group_type_code` 就写（如 `v2_app_rank`），显示在模块名后面。
- 状态为「验证通过 / 已通过 / 通过 / 已解决 / 已关闭」的条目不写进 `REPORT.md`；过程记录留在 `QA.md`。
- `title` 一句话说清问题，不要只写属性名。
- 设计列只认 token 名加值，例如 `spacing/list_item_padding · 8dp`、`color/ui-basic/text-1 · #E5000000`。
- `fix` 必须给出文件或资源名和具体操作；能替换成资源时写 `@dimen/...` / `@color/...` / `@style/...`。
- `verify` 写成可断言的结论：属性等于多少、变量是否命中、三档是否一致。
- 一条问题只讲一件事；超过 3 个 `diff` 拆成多张卡。
- 图片裁到模块范围，红框标差异；三档对照行 `phone` / `pad-portrait` / `pad-land` 必须齐全，
   每行都要有 `design=` 与 `real=`。只写 Phone 视为未完成，`--strict` 直接失败。
- 确实不支持某档时，写 `unsupported: pad-land` 与 `unsupported-evidence: <APK 资源证据>`，
   不要直接删行；该档在报告里标为未覆盖，不算通过。
