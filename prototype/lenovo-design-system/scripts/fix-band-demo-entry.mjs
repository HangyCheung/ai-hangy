#!/usr/bin/env node
// 部署修正：托管方在子目录部署时会给每个 HTML 的 <head> 注入站点根级 <base>，
// 而 band demo 的入口资源写的是 ./assets/...。若不处理，/band-demo/ 页面会去
// 根目录找 assets（404）。这里只改构建产物 dist/band-demo/index.html，
// 把相对资源显式指到 ./band-demo/assets/；dev 模式不走本脚本，仍是 ./assets/。

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
/* 默认修 dist；发布包可用参数指定，同一份逻辑复用到 output/publish-*。 */
const targetRoot = process.argv[2] ? path.resolve(process.argv[2]) : path.join(projectRoot, "dist");
const bandDir = path.join(targetRoot, "band-demo");
const entry = path.join(bandDir, "index.html");

if (!fs.existsSync(entry)) {
  process.stderr.write("[band-demo] 缺少 dist/band-demo/index.html，跳过入口修正。\n");
  process.exit(0);
}

const html = fs.readFileSync(entry, "utf8");
/* 入口里的脚本 / 样式文件名是固定的，发布覆盖后浏览器可能仍拿旧缓存；
   这里给它们带上本次构建的版本查询，旧内容不会再被复用。 */
const stamp = Date.now().toString(36);
const fixed = html
  .replace(/(src|href)="\.\/assets\//g, '$1="./band-demo/assets/')
  .replace(/href="\.\/favicon\.svg"/g, 'href="./band-demo/favicon.svg"')
  .replace(/(src|href)="(\.\/band-demo\/assets\/[^"]+\.(?:js|css))"/g, '$1="$2?v=' + stamp + '"');

fs.writeFileSync(entry, fixed);
process.stdout.write("[band-demo] 已修正入口资源前缀：" + entry + "\n");

/* 图片由打包器写成 new URL(`x.webp`, import.meta.url)：脚本被托管方重定向到 CDN 后，
   import.meta.url 是 CDN 地址，图片绕过站点签名直接打 CDN 会 403。
   这里把资源基址改成站点自己的 band-demo/assets/，让每次取图都走站点签名重定向。 */
const assetsDir = path.join(bandDir, "assets");
if (fs.existsSync(assetsDir)) {
  for (const file of fs.readdirSync(assetsDir)) {
    if (!/^index-.*\.js$/.test(file)) continue;
    const bundlePath = path.join(assetsDir, file);
    let bundle = fs.readFileSync(bundlePath, "utf8");
    if (!bundle.includes("import.meta.url") || bundle.includes("__BAND_ASSET_BASE__")) continue;
    bundle =
      'const __BAND_ASSET_BASE__=new URL("band-demo/assets/",document.baseURI);\n' +
      bundle.replaceAll(",import.meta.url)", ",__BAND_ASSET_BASE__)");
    fs.writeFileSync(bundlePath, bundle);
    process.stdout.write("[band-demo] 已修正图片基址：" + bundlePath + "\n");
  }
}
