#!/usr/bin/env node
// dev 编排：先备齐三份产物，再并行跑「嵌入页监听构建」与「宿主 dev server」。
//
// 为什么要监听：探索频道是 iframe 引用的构建产物（public/band-demo），不是 Vite 直接编译的
// 模块，源码改了必须重新构建才看得到。以前这步在另一个仓库里，只能在那边手动跑；
// 现在两处源码同仓，这里起一个 vite build --watch 常驻，改 band-demo/src 下的文件就会重建。
// 已经打开的探索屏不会自动刷新，切屏或刷页面即可（dev 下每次挂载都换缓存键）。
//
// 用法：npm run dev

import path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const nodeBin = process.execPath;
/* 端口默认沿用 4173（AGENTS.md 登记值）；本机端口被占时可 DEV_PORT=4180 npm run dev 临时换一个。 */
const devPort = process.env.DEV_PORT || "4173";
const log = (message) => process.stdout.write(message + "\n");

function run(script) {
  execFileSync(nodeBin, [path.join(projectRoot, "scripts", script)], {
    cwd: projectRoot,
    stdio: "inherit",
  });
}

/* 1) 一次性产物：嵌入页、token CSS、真机预览数据 —— 与原来的 npm run dev 顺序一致。 */
run("build-band-demo.mjs");
run("build-tokens.mjs");
run("build-device-preview.mjs");

/* 2) 常驻：嵌入页源码改动 → 重建 public/band-demo。 */
const watch = spawn(nodeBin, [path.join(projectRoot, "scripts", "build-band-demo.mjs"), "--watch"], {
  cwd: projectRoot,
  stdio: "inherit",
});

/* 3) 宿主的 Vite dev server（端口 4173，局域网可访问）。 */
const server = spawn(
  path.join(projectRoot, "node_modules", ".bin", "vite"),
  ["--host", "0.0.0.0", "--port", devPort],
  { cwd: projectRoot, stdio: "inherit" },
);

let shuttingDown = false;
function shutdown(code) {
  if (shuttingDown) return;
  shuttingDown = true;
  watch.kill("SIGTERM");
  server.kill("SIGTERM");
  process.exit(code);
}

watch.on("exit", (code) => {
  if (shuttingDown) return;
  log("[dev] 嵌入页监听构建退出（code " + code + "），宿主 dev server 继续运行；保存文件后需要重跑 npm run dev。");
});
server.on("exit", (code) => shutdown(code ?? 0));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => shutdown(0));
}

