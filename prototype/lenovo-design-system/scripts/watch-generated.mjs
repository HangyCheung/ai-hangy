#!/usr/bin/env node
// 真机预览 · 生成物新鲜度看门狗。
//
// 为什么需要：npm run dev 只在启动时跑一次 build:tokens / build:preview。
// 之后改组件或改屏数据时，运行期页面（HMR）会自动更新，但构建期归档的
// generated/device-preview/ 产物不会。这个脚本把这条裂缝补上：
// 监视源目录，防抖后重跑生成器，不引入任何第三方依赖。
//
// 用法：npm run watch:preview   （与 npm run dev 并行开一个终端即可）

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DEBOUNCE_MS = 300;

const watchTargets = [
  path.join(projectRoot, "src"),
  path.join(projectRoot, "generated", "packages"),
].filter((target) => fs.existsSync(target));

if (watchTargets.length === 0) {
  process.stderr.write("没有可监视的目录：先跑 npm run build:tokens\n");
  process.exit(1);
}

let timer = null;
let running = false;
let queued = false;

const run = () => {
  if (running) {
    queued = true;
    return;
  }
  running = true;
  const stamp = new Date().toTimeString().slice(0, 8);
  process.stdout.write("[" + stamp + "] 重建真机预览产物…\n");
  const child = spawn(
    process.execPath,
    [path.join(projectRoot, "scripts", "build-device-preview.mjs")],
    { cwd: projectRoot, stdio: "inherit" },
  );
  child.on("exit", (code) => {
    running = false;
    if (code !== 0) process.stderr.write("构建失败，退出码 " + code + "\n");
    if (queued) {
      queued = false;
      run();
    }
  });
};

const schedule = () => {
  if (timer) clearTimeout(timer);
  timer = setTimeout(() => {
    timer = null;
    run();
  }, DEBOUNCE_MS);
};

for (const target of watchTargets) {
  const recursive = fs.statSync(target).isDirectory();
  fs.watch(target, { recursive }, schedule);
}

process.stdout.write(
  "监视中：" + watchTargets.map((item) => path.relative(projectRoot, item)).join(" / ") + "\n",
);
run();

