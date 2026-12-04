#!/usr/bin/env node
// 妙搭对每个 HTML 注入 <base href="/app/<id>/">，HTML 里的 ./x、../x 会按应用根解析。
// 本脚本把这些相对引用按 HTML 实际所在目录解析后，改写成应用根相对路径。
import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';

const root = path.resolve(process.argv[2] || 'output/publish-dist-1022b');
const files = [];
function walk(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.html')) files.push(full);
  }
}
walk(root);

let changedFiles = 0;
let changedRefs = 0;
const missing = new Map();
const attr = /(href|src)="([^"]*)"/g;

for (const file of files) {
  const dir = path.dirname(file);
  const source = readFileSync(file, 'utf8');
  let out = '';
  let last = 0;
  let count = 0;

  for (const hit of source.matchAll(attr)) {
    const value = hit[2];
    if (!value.startsWith('./') && !value.startsWith('../')) continue;
    const [bare, query = ''] = value.split('?');
    out += source.slice(last, hit.index);
    // 浏览器按注入的 <base href="/app/<id>/"> 解析 ./ 与 ../，先按应用根判定
    const fromRoot = path.resolve(root, bare);
    if (existsSync(fromRoot) && statSync(fromRoot).isFile()) {
      out += hit[0];
      last = hit.index + hit[0].length;
      continue;
    }
    const abs = path.resolve(dir, bare);
    if (!existsSync(abs) || statSync(abs).isDirectory()) {
      missing.set(value, (missing.get(value) || 0) + 1);
      out += hit[0];
    } else {
      const rel = path.relative(root, abs).split(path.sep).join('/');
      out += `${hit[1]}="${rel}${query ? '?' + query : ''}"`;
      count += 1;
    }
    last = hit.index + hit[0].length;
  }
  out += source.slice(last);
  if (count > 0) {
    writeFileSync(file, out);
    changedFiles += 1;
    changedRefs += count;
  }
}

console.log(JSON.stringify({ scanned: files.length, changedFiles, changedRefs, missing: missing.size }, null, 2));
for (const [v, n] of [...missing].sort((a, b) => b[1] - a[1]).slice(0, 15)) console.log('  missing ' + v + ' x' + n);
