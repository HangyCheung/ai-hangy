# 研发交付包规则

> 触发词：打包、下载、压缩包、交付包、ZIP、DEMO、导出、交付、给研发、资源包。
> 用户说出这些词时，组件预览 Demo 与模块交付包都按本规则生成，不再询问格式。

## 结构

每个包只包含当前模块：

```text
v2_xxx/
  README.md
  ADAPTATION_RULES.md
  spec.json
  DELIVERY_MANIFEST.json
  CHANGELOG.md
  demo/
  android/
  tokens/
  docs/
    IMPLEMENTATION.md
    REFERENCES.md
    VISUAL_ACCEPTANCE.md
    XML_RESTORATION.md
```

## Android XML

- 模块入口：`android/components/lenovo_v2_<id>.xml`
- 内容布局：`android/components/lenovo_v2_<id>_content.xml`
- 标题布局：`android/components/lenovo_list_section_title_bar.xml`
- 入口 XML 顶部必须有无需解析即可复制的关键词与规则注释。
- XML 顶部、`spec.json`、`DELIVERY_MANIFEST.json` 必须同时写明
  `group_type_code`（`v2_` 开头的稳定标识）与 `group_type_name`（V2- 开头的展示名）。
- XML 中的注释不得包含连续两个短横线。

## 关键词注释

```text
LENOVO V2 MODULE DELIVERY
Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包
Module / Title / Card / Size / Adaptation / Peek
Entry / Content / Restore
```

## 必检项

- XML 通过 `xmllint`。
- zip 通过 `unzip -t`。
- 包内只出现当前模块的 `v2_*` 标识。
- `spec.json` 含 `androidLayout`、`layoutDependencies`、变体尺寸与规则。
- `DELIVERY_MANIFEST.json` 列出包内全部文件。
