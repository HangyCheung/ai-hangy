# 真机预览 · 飞书妙搭发布流水线

线上地址：https://fcw63oyllq.feishu.link/app/app_17f2dkv1ge0
应用 ID：`app_17f2dkv1ge0`（html 应用「安卓3.0视觉升级 · 组件预览」，发布内容保留真机预览与弹窗预览；
两者在页面工具栏左上角切换，真机预览的画板 / 屏 / 深浅会写回链接）

**日常发布只需要一条命令**（约 2–3 分钟，覆盖同一个链接）：

```
npm run publish:preview
```

脚本 `scripts/publish-preview.mjs` 会串起下面第 1–7 步并在包体超限时中止。
本地改文件不会自动上线，必须执行一次发布。

## 打包步骤（每次发布照做）

1. `npm run build` —— 重建 dist（含 band-demo、tokens、真机预览静态产物）。
2. 复制 dist 到发布目录，剔除组件页专用产物：
   `generated/packages`、`generated/card-groups-source`、`generated/play-packages`、
   `generated/figma-app-icons`、`generated/featured-*`、`generated/play-modules-demo`、
   `card-groups/`、`generated/list-demo`、`generated/card-groups-demo`、
   `generated/specs`、`generated/styles`，以及 `generated/device-preview/*.html`（运行时不用静态整屏页）。
   **不要删 `generated/data/`**：真机预览启动时会强制读 `generated/data/minigames.json`，
   缺文件会直接落到「真机预览数据还没生成」的报错页（2026-10-29 踩过）。
3. 压图（妙搭限制：单 HTML ≤10MB、tar.gz ≤20MB、未压缩总量 ≤200MB）：
   - `python3 scripts/compress-preview-assets.py --root <dir> --json`
   - `python3 scripts/optimize-publish-images.py <dir>/band-demo/assets 900 45`
   - `python3 scripts/optimize-publish-images.py <dir>/banner 900 50`
   - `python3 scripts/convert-shots-to-avif.py <dir> 400 24`（详情页截图转 AVIF 并改写引用）
4. 字体子集：`python3 scripts/subset-publish-fonts.py <dir>`
   按发布包实际会渲染的字符（band-demo JS + 站点 JS + 应用数据 JSON）重新裁切 HYQiHei。
   **不要**直接拿 `public/fonts` 的站点子集替换 band-demo 字体，会缺字掉回 PingFang。
5. `node scripts/rewrite-publish-paths.mjs <dir>`（适配 `/app/<id>/` 子路径）。
6. 根 `index.html` 注入 `<script>window.__PREVIEW_ONLY__ = true;</script>`。
7. `tar czf` 自检体积后发布：
   `lark-cli apps +html-publish --app-id app_17f2dkv1ge0 --path <dir> --as user`

## 图片与字体稳定性（2026-10-28）

- 图片：band-demo 卡片图统一 `loading="lazy" decoding="async"`，首屏不再一次性打几千个请求；
  站点与 band-demo 都挂了一次「加载失败自动重试」（带 `?retry=1`，每个元素只重试一次），
  CDN 抖动或签名过期时不需要用户手动刷新。
- 字体：DM Sans / DM Mono 从 Google Fonts 改为本地自托管（`public/fonts`、`band-demo/src/assets/fonts`），
  避免国内网络拉不到时数字与拉丁字母退回系统字体。

## 已知边界

- 组件页资源（packages / android XML / accessory-apps）不在包内，控制台会有 2 个 404，属预期。
- 详情页截图压到 400px / 质量 24，仅够预览；要看原图请用本地 `dist`。
- 发布后若个别文件仍 404，通常是发布被其它任务覆盖，重新执行第 7 步即可。
