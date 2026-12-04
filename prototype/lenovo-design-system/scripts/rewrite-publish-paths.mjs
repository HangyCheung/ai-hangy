#!/usr/bin/env node
/**
 * 发布包资源路径改写：适配妙搭子路径部署（/app/<id>/）。
 *
 * 妙搭会往每个 HTML 注入 <base href="/app/<id>/">，因此：
 * - HTML 里的 /icons/... 去掉开头的斜杠，按应用根解析
 * - CSS 里的 url(/icons/...) 改成相对该样式表文件的路径
 * - JS / JSON 不动：运行时已走 assetUrl()，按入口脚本目录解析
 * - 远程资源（//host、http(s)://）不动
 *
 * 只匹配「绝对路径」形态（/ 位于串首或紧跟引号/括号/空白/等号/逗号），
 * 一次吃下整条路径，已改写的相对路径不会被二次拼接。
 */
import { readFileSync, writeFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'output/publish-dist-1023');
const prefixes = ['assets', 'icons', 'player', 'banner', 'immersive', 'generated', 'card-groups', 'product-framework', 'band-demo', 'fonts', 'placeholders'];
const pattern = new RegExp(
  `(?<=^|[\\s"'(=,;])/((?:${prefixes.join('|')})/[^"'&\\s)?,;]+)`,
  'g',
);

const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (/[.](html|css)$/.test(entry.name)) files.push(full);
  }
}
walk(root);

const missing = new Map();
let changedFiles = 0;
let changedRefs = 0;

for (const file of files) {
  const isCss = file.endsWith('.css');
  const source = readFileSync(file, 'utf8');

  const out = source.replace(pattern, (match, target) => {
    const abs = path.join(root, target);
    if (!existsSync(abs) || !statSync(abs).isFile()) {
      missing.set('/' + target, (missing.get('/' + target) || 0) + 1);
      return match;
    }
    changedRefs += 1;
    if (isCss) {
      return path.relative(path.dirname(file), abs).split(path.sep).join('/');
    }
    return target;
  });

  if (out !== source) {
    writeFileSync(file, out);
    changedFiles += 1;
  }
}

console.log(JSON.stringify({ root, scanned: files.length, changedFiles, changedRefs, missing: missing.size }, null, 2));
for (const [target, n] of [...missing].sort((a, b) => b[1] - a[1]).slice(0, 20)) {
  console.log('  missing ' + target + ' x' + n);
}
