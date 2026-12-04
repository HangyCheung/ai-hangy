# 桌面小部件 · 3× 切图与压缩

设计来源：[Phone](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=6195-222018)、[Pad 横屏](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=6195-222032)、[Pad 竖屏](https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=6195-222048)。Pad 横竖屏共用切图。

| 原图 | Figma 节点 | 逻辑尺寸 | 3× 像素 |
| --- | --- | --- | --- |
| compact@3x.png | 6195:222026 | 160×91 | 480×273 |
| grid@3x.png | 6195:222030 | 160×219 | 480×657 |
| pad-compact@3x.png | 6839:198358 | 329×118 | 987×354 |
| pad-grid@3x.png | 6839:198334 | 328×268 | 984×804 |
| pad-4x2@3x.png | 6885:201991 | 420×182 | 1260×546 |

4×2 为 Pad 横竖屏共用的独立预览状态。通过机身下方切换，选中时只显示该卡片；默认状态保留原有两款，Phone 不提供状态切换。

本目录保留 Figma 原始切图。真机预览仅展示位图，图内文案与按钮图形不可操作；每张图下方保留「增加至桌面」按钮。页面间距、圆角和字体仍使用既有 token。

## 接入流程

1. 在 Figma 从以上小部件节点以 PNG、3× 导出，覆盖本目录相应原图。更新设计后同步核对节点与内部坐标。
2. 可通过官方 Homebrew tap 安装 [pngdeer](https://github.com/heydeer/pngdeer)：`brew install heydeer/tap/pngdeer`。
3. 在 `prototype/lenovo-design-system` 运行：

```sh
node scripts/prepare-desktop-widget-assets.mjs
```

CLI 默认从 PATH 查找，也可用 `PNGDEER_BIN` 指定路径。本次实测版本为官方 Homebrew tap 提供的 0.2.1，安装包 SHA-256 为 `02b256e26059a01925095de3cee202f24ddaed5c3a366cea24e11031d67a02e4`（macOS arm64）。

4. 脚本先校验 3× 尺寸，再以 `--target 90` 生成 PNG 候选。只有命令成功、`miss=false`、实测分数至少 90、透明通道完全一致且文件更小才采用。否则用 sharp 无损压缩，并逐像素核对 RGBA；如果体积反而增加则保留原始文件。
5. 网页引用 `public/device-preview/widgets/` 内的处理结果；同目录 `compression-report.json` 记录尺寸、节点、原始与最终体积、SHA-256、候选质量及最终处理方式。最后核对 Phone、Pad 横竖屏的实际渲染与交互。

## 本次处理

网页图均通过 sharp 无损压缩，尺寸与源图一致，解码后的 RGBA 像素逐一核对通过。体积和指纹见 `public/device-preview/widgets/compression-report.json`。
