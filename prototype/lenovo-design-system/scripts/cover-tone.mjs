#!/usr/bin/env node
/* 交付包取色烘焙：用真实 Chrome 在打包阶段算出封面主色。
 *
 * 为什么需要：file:// 下本地图片会污染 canvas，getImageData 抛 SecurityError，
 * 运行时的取色逻辑只能退回兜底色。打包时先把颜色算好写进包里，离线直接查表。
 *
 * 算法必须与源码一致，不能用 Pillow 近似：
 *   cards  —— src/main.jsx 的 sampleCoverColor（下部 55%、32×32、4bit 桶、饱和度/亮度阈值）
 *   accent —— band-demo/src/hooks/useDominantColor.ts（36×36、24 级量化、alpha 与饱和度加权）
 */

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import http from "node:http";
import { spawn } from "node:child_process";

const CHROME_CANDIDATES = [
  process.env.BOSS_PREVIEW_CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

export const findChrome = () => CHROME_CANDIDATES.find((file) => fs.existsSync(file)) || null;

const MIME = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/* 极简 CDP 客户端：只要能开页、求值。用远程调试端口，避免 --dump-dom + 虚拟时间
   在大量图片解码时卡住。 */
const connectCdp = async (chromePath) => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "cover-tone-"));
  const child = spawn(chromePath, [
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-extensions",
    "--disable-background-networking",
    "--remote-debugging-port=0",
    "--user-data-dir=" + profile,
    "about:blank",
  ], { stdio: ["ignore", "ignore", "pipe"] });

  const portFile = path.join(profile, "DevToolsActivePort");
  let port = null;
  for (let attempt = 0; attempt < 150; attempt += 1) {
    if (fs.existsSync(portFile)) {
      const [line] = fs.readFileSync(portFile, "utf8").split("\n");
      if (line && /^\d+$/.test(line.trim())) {
        port = Number(line.trim());
        break;
      }
    }
    await sleep(100);
  }
  if (!port) {
    child.kill();
    throw new Error("Chrome 没有写出调试端口，无法在打包阶段取色。");
  }

  let targets = [];
  for (let attempt = 0; attempt < 150; attempt += 1) {
    try {
      const response = await fetch("http://127.0.0.1:" + port + "/json/list");
      targets = await response.json();
      if (targets.some((item) => item.type === "page" && item.webSocketDebuggerUrl)) break;
    } catch (error) {
      /* Chrome 还没起来 */
    }
    await sleep(100);
  }
  const page = targets.find((item) => item.type === "page" && item.webSocketDebuggerUrl);
  if (!page) {
    child.kill();
    throw new Error("Chrome 没有可用的页面 target，无法在打包阶段取色。");
  }

  const socket = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", () => reject(new Error("CDP WebSocket 连接失败")), { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    let message;
    try {
      message = JSON.parse(event.data);
    } catch (error) {
      return;
    }
    if (!message.id || !pending.has(message.id)) return;
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message || "CDP 调用失败"));
    else resolve(message.result);
  });

  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });

  const close = async () => {
    try {
      socket.close();
    } catch (error) {
      /* ignore */
    }
    child.kill("SIGTERM");
  };

  return { send, close };
};

/* 页面里的取色实现，逐字对应两份源码。 */
const PAGE_SCRIPT = `
function toneCards(img) {
  const size = 32;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  const sourceWidth = img.naturalWidth || img.width;
  const sourceHeight = img.naturalHeight || img.height;
  const startY = Math.max(0, Math.floor(sourceHeight * 0.55));
  context.drawImage(img, 0, startY, sourceWidth, Math.max(1, sourceHeight - startY), 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const buckets = new Map();
  let fallbackRed = 0, fallbackGreen = 0, fallbackBlue = 0, fallbackTotal = 0;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3];
    if (alpha < 16) continue;
    const red = data[index], green = data[index + 1], blue = data[index + 2];
    fallbackRed += red; fallbackGreen += green; fallbackBlue += blue; fallbackTotal += 1;
    const max = Math.max(red, green, blue);
    const min = Math.min(red, green, blue);
    if (max === 0) continue;
    const saturation = (max - min) / max;
    const value = max / 255;
    if (saturation < 0.3 || value < 0.18) continue;
    const key = ((red >> 4) << 8) | ((green >> 4) << 4) | (blue >> 4);
    const bucket = buckets.get(key);
    if (bucket) { bucket[0] += red; bucket[1] += green; bucket[2] += blue; bucket[3] += 1; }
    else buckets.set(key, [red, green, blue, 1]);
  }
  let winner = null;
  for (const bucket of buckets.values()) if (!winner || bucket[3] > winner[3]) winner = bucket;
  if (!winner) {
    if (fallbackTotal === 0) return null;
    winner = [fallbackRed, fallbackGreen, fallbackBlue, fallbackTotal];
  }
  return Math.round(winner[0] / winner[3]) + ' ' + Math.round(winner[1] / winner[3]) + ' ' + Math.round(winner[2] / winner[3]);
}

function toneAccent(img) {
  const size = 36;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) return null;
  context.drawImage(img, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const buckets = new Map();
  const quantize = (value) => Math.round(value / 24) * 24;
  for (let index = 0; index < data.length; index += 4) {
    const alpha = data[index + 3] ?? 0;
    if (alpha < 32) continue;
    const r = data[index] ?? 0, g = data[index + 1] ?? 0, b = data[index + 2] ?? 0;
    const saturation = (Math.max(r, g, b) - Math.min(r, g, b)) / Math.max(1, Math.max(r, g, b));
    const luma = r * 0.299 + g * 0.587 + b * 0.114;
    if (luma > 250 || luma < 4) continue;
    const key = quantize(r) + ', ' + quantize(g) + ', ' + quantize(b);
    buckets.set(key, (buckets.get(key) ?? 0) + (alpha / 255) * (0.5 + saturation));
  }
  let winner = '';
  let winnerScore = -1;
  for (const [key, score] of buckets) if (score > winnerScore) { winner = key; winnerScore = score; }
  if (!winner) return null;
  return winner.split(',').map((part) => Math.max(0, Math.min(255, Math.round(Number(part.trim()))))).join(', ');
}

window.__toneBatch = async function (files) {
  const out = {};
  for (const file of files) {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = file;
    try {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('load'));
      });
      out[file] = { cards: toneCards(img), accent: toneAccent(img) };
    } catch (error) {
      out[file] = { error: 'load' };
    }
  }
  return out;
};
`;

/* 起一个只读的本地静态服务，让 Chrome 走 http 读图，canvas 才不污染。 */
const startServer = (root) =>
  new Promise((resolve, reject) => {
    const server = http.createServer((request, response) => {
      const urlPath = decodeURIComponent(String(request.url || "/").split("?")[0]);
      if (urlPath === "/__blank.html") {
        response.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        response.end("<!doctype html><meta charset=utf-8><title>tone</title><body>");
        return;
      }
      const filePath = path.join(root, urlPath);
      if (!filePath.startsWith(root)) {
        response.writeHead(403);
        response.end();
        return;
      }
      fs.readFile(filePath, (error, data) => {
        if (error) {
          response.writeHead(404);
          response.end();
          return;
        }
        response.writeHead(200, {
          "Content-Type": MIME[path.extname(filePath).toLowerCase()] || "application/octet-stream",
          "Access-Control-Allow-Origin": "*",
        });
        response.end(data);
      });
    });
    server.on("error", reject);
    server.listen(0, "127.0.0.1", () => resolve(server));
  });

/**
 * @param {{ root: string, files: string[], batchSize?: number, onProgress?: (done:number,total:number)=>void }} options
 * @returns {Promise<Record<string,{cards:string|null,accent:string|null}>>}
 */
export const sampleCoverTones = async ({ root, files, batchSize = 40, onProgress }) => {
  const chromePath = findChrome();
  if (!chromePath) {
    throw new Error("找不到 Chrome / Chromium，无法烘焙封面取色。可用 BOSS_PREVIEW_CHROME 指定路径。");
  }
  const server = await startServer(root);
  const port = server.address().port;
  const base = "http://127.0.0.1:" + port + "/";
  const { send, close } = await connectCdp(chromePath);
  const tones = {};
  try {
    await send("Page.enable");
    await send("Page.navigate", { url: base + "__blank.html" });
    await sleep(300);
    await send("Runtime.evaluate", { expression: PAGE_SCRIPT, returnByValue: true });
    let done = 0;
    for (let start = 0; start < files.length; start += batchSize) {
      const batch = files.slice(start, start + batchSize).map((file) => base + file);
      const result = await send("Runtime.evaluate", {
        expression: "window.__toneBatch(" + JSON.stringify(batch) + ")",
        awaitPromise: true,
        returnByValue: true,
        timeout: 300000,
      });
      if (result.exceptionDetails) {
        throw new Error("取色脚本执行失败：" + (result.exceptionDetails.text || "unknown"));
      }
      const values = result.result?.value || {};
      for (const [url, tone] of Object.entries(values)) {
        const relative = sharedRelative(url, base);
        if (!relative) continue;
        if (tone && !tone.error) tones[relative] = { cards: tone.cards, accent: tone.accent };
        else tones[relative] = { cards: null, accent: null };
      }
      done += batch.length;
      if (onProgress) onProgress(Math.min(done, files.length), files.length);
    }
  } finally {
    await close();
    server.close();
  }
  return tones;
};

const sharedRelative = (url, base) => {
  if (!url.startsWith(base)) return null;
  return decodeURIComponent(url.slice(base.length)).split("?")[0].split("#")[0];
};

export const IMAGE_FILE = /\.(png|jpe?g|webp|avif)$/i;
