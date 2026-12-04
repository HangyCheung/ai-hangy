#!/usr/bin/env node
// 真机预览 · 数据与素材整备。
//
// 输入：scripts/fetch-app-assets.mjs 的产物（Apple 官方商店 search + lookup API）
//   generated/device-preview/media/<kind>/<kind>-apps.json   文案 / 分类 / 评分 / 截图地址
//   generated/device-preview/media/<kind>/NN.png             512×512 原始方形图标
//
// 输出（生成器 scripts/build-device-preview.mjs 直接消费）：
//   generated/device-preview/media/<kind>/NN.png      就地降到 256×256（图标最大只显示 82dp）
//   generated/device-preview/media/shots/*.jpg        详情页截图，只取轮播真正用到的那几条
//   generated/device-preview/data/apps.json           应用池
//   generated/device-preview/data/games.json          游戏池
//
// 两条规则：
//   1. 图标与截图的路径一律写成站点根绝对路径（/generated/...），
//      因为产物页面在 generated/device-preview/ 下，相对路径会解析错。
//   2. 截图只下载「会被渲染出来的那几条」：池的前几个条目 × 前几张，
//      并且按显示高度挑最小可用尺寸，避免把几十 MB 塞进仓库。
//
// stdout 输出一行 JSON 供调用方解析。

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const mediaDir = path.join(projectRoot, "generated", "device-preview", "media");
const dataDir = path.join(projectRoot, "generated", "device-preview", "data");
const shotsDir = path.join(mediaDir, "shots");
const ICON_SIZE = 256;
// 截图最长边上限：Pad 竖屏画板上截图显示高度约 333px，720 已有 2 倍余量。
const SHOT_LONG_EDGE = 720;
const USER_AGENT = "lenovo-device-preview-assets/1.0";

// 池种类 → 需要截图的条目数与每台设备的截图数。
// 全池备图：详情页截图轮播取「被点应用」的截图，卡片封面（沉浸卡 / 榜单卡）也取
// 被点应用的首张真实截图，因此每个条目都要有图 —— 只备前几条会让大多数卡片
// 退回同一张兜底素材，屏上就会出现「一整屏卡片封面都一样」。
const SHOT_PLAN = {
  /* 详情页至少 5 张图；首图可能是视频时留到 6 张。
     同一应用没有 6 张 iPad 截图时，用手机截图补齐，保证 Pad 画板同样够数。 */
  apps: { records: Infinity, phone: 6, pad: 6 },
  games: { records: Infinity, phone: 6, pad: 6 },
};

const readJson = (file) => JSON.parse(fs.readFileSync(file, "utf8"));

const firstSentence = (text) => {
  const flat = String(text || "").replace(/\s+/g, " ").trim();
  if (!flat) return "";
  const match = flat.match(/^.{4,60}?[。.!?！？](?=\s|$)/);
  const picked = match ? match[0] : flat.slice(0, 48);
  return picked.length > 60 ? picked.slice(0, 59) + "…" : picked;
};

const pixelWidth = (file) => {
  const info = execFileSync("sips", ["-g", "pixelWidth", "-g", "pixelHeight", file], { encoding: "utf8" });
  const width = info.match(/pixelWidth:\s*(\d+)/);
  const height = info.match(/pixelHeight:\s*(\d+)/);
  return {
    width: width ? Number(width[1]) : 0,
    height: height ? Number(height[1]) : 0,
  };
};

/* 长边超限就地等比缩小（sips 直接覆盖原文件），保证素材体积与显示尺寸相称。 */
const shrink = (file, limit) => {
  const { width, height } = pixelWidth(file);
  if (Math.max(width, height) <= limit) return false;
  execFileSync("sips", ["-Z", String(limit), file], { stdio: "ignore" });
  return true;
};

const iconPath = (kind, file) =>
  "/generated/device-preview/media/" + kind + "/" + file;
const shotPath = (name) => "/generated/device-preview/media/shots/" + name;

async function download(url, file) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length) throw new Error("empty body");
      fs.writeFileSync(file, buffer);
      return buffer.length;
    } catch (error) {
      if (attempt === 2) throw error;
      await new Promise((resolve) => setTimeout(resolve, 800 * (attempt + 1)));
    }
  }
  return 0;
}

async function collectShots(records, kind) {
  const plan = SHOT_PLAN[kind];
  const output = new Map();
  for (let index = 0; index < Math.min(plan.records, records.length); index += 1) {
    const record = records[index];
    const picked = { phone: [], pad: [], ratios: {} };
    const phoneShots = (record.screenshots && record.screenshots.phone) || [];
    const padShots = (record.screenshots && record.screenshots.pad) || [];
    const dedupe = (list) => [...new Set(list.filter(Boolean))];
    const devices = [
      /* 先用自己的设备截图；不足 6 张时用另一设备的截图补齐。
         iPhone-only 应用没有 iPad 截图，Pad 画板因此也拿得到真实素材。 */
      ["phone", dedupe([...phoneShots, ...padShots]), plan.phone],
      ["pad", dedupe([...padShots, ...phoneShots]), plan.pad],
    ];
    for (const [device, urls, limit] of devices) {
      const usable = urls;
      for (let shot = 0; shot < Math.min(limit, usable.length); shot += 1) {
        const stamp = String(record.appId) + "-" + device + "-" + (shot + 1);
        const file = path.join(shotsDir, stamp + ".jpg");
        if (!fs.existsSync(file)) {
          // Apple 有的截图是 392×696 的 PNG（单张近 180KB），统一转成 JPEG 再落盘，
          // 同时把长边压到 SHOT_LONG_EDGE：显示高度只有一两百像素，原图纯属浪费体积。
          const temp = path.join(shotsDir, stamp + ".tmp");
          try {
            await download(usable[shot], temp);
            execFileSync(
              "sips",
              ["-s", "format", "jpeg", "-s", "formatOptions", "72", "-Z", String(SHOT_LONG_EDGE), temp, "--out", file],
              { stdio: "ignore" },
            );
          } catch (error) {
            process.stderr.write("warn: 截图下载失败 " + stamp + ": " + error.message + "\n");
            continue;
          } finally {
            if (fs.existsSync(temp)) fs.rmSync(temp, { force: true });
          }
          if (!fs.existsSync(file)) continue;
        }
        const { width, height } = pixelWidth(file);
        picked.ratios[stamp] = width >= height ? "landscape" : "portrait";
        picked[device].push(shotPath(stamp + ".jpg"));
      }
    }
    output.set(String(record.appId), picked);
  }
  return output;
}

async function buildPool(kind) {
  const metaFile = path.join(mediaDir, kind, kind + "-apps.json");
  if (!fs.existsSync(metaFile)) {
    throw new Error(
      "缺少 " + path.relative(projectRoot, metaFile) + "；先运行\n" +
        "  node scripts/fetch-app-assets.mjs --count " + (kind === "apps" ? 52 : 20) +
        " --kind " + kind + " --meta --out generated/device-preview/media/" + kind,
    );
  }
  const meta = readJson(metaFile);
  const records = Array.isArray(meta.apps) ? meta.apps : [];

  // 图标降到 256：真机预览里图标最大显示 82dp，512 只是白白多占体积。
  let shrankIcons = 0;
  for (const record of records) {
    const file = path.join(mediaDir, kind, record.icon || "");
    if (!record.icon || !fs.existsSync(file)) continue;
    if (shrink(file, ICON_SIZE)) shrankIcons += 1;
  }

  const shots = await collectShots(records, kind);
  for (const file of fs.readdirSync(shotsDir)) {
    if (file.endsWith(".tmp")) {
      fs.rmSync(path.join(shotsDir, file), { force: true });
      continue;
    }
    shrink(path.join(shotsDir, file), SHOT_LONG_EDGE);
  }

  /* 旧数据里的安装包大小来自 Apple Lookup；重新生成截图时没有重新请求 sizeBytes，
     因此按 appId 继承旧值，避免把真实大小重置成空。 */
  const previousFile = path.join(dataDir, kind + ".json");
  const previousApps = fs.existsSync(previousFile)
    ? (JSON.parse(fs.readFileSync(previousFile, "utf8")).apps || [])
    : [];
  const previousById = new Map(previousApps.map((app) => [String(app.appId), app]));

  const apps = records.map((record) => {
    const picked = shots.get(String(record.appId)) || { phone: [], pad: [] };
    return {
      appId: record.appId,
      bundleId: record.bundleId,
      name: record.name,
      pool: kind === "games" ? "game" : "app",
      tier: record.tier ?? null,
      category: record.category,
      genres: record.genres || [],
      developer: record.developer,
      price: record.price,
      rating: record.rating,
      ratingCount: record.ratingCount,
      /* 安装包大小取 Apple Lookup 的 fileSizeBytes；
         安装次数没有公开接口，这里用评分人数 × 8 生成可复现的界面样件值，
         正式接入商店安装量后直接替换 installCount。 */
      sizeBytes: Number(
        record.sizeBytes ?? previousById.get(String(record.appId))?.sizeBytes,
      ) || null,
      installCount: record.ratingCount ? Math.round(Number(record.ratingCount) * 8) : null,
      description: record.description || "",
      tagline: firstSentence(record.description),
      storeUrl: record.storeUrl,
      iconLocal: record.icon ? iconPath(kind, record.icon) : "",
      screenshots: { phone: picked.phone, pad: picked.pad },
      /* 每条截图的真实方向；详情页按 9:16 / 16:9 组合选素材时用它过滤，
         避免把手机竖图硬裁成 16:9。key 是不带扩展名的文件 stem。 */
      shotRatios: picked.ratios || {},
    };
  });

  const outFile = path.join(dataDir, kind + ".json");
  fs.mkdirSync(dataDir, { recursive: true });
  fs.writeFileSync(
    outFile,
    JSON.stringify(
      {
        generated_at: new Date().toISOString(),
        source: meta.source,
        kind,
        count: apps.length,
        apps,
      },
      null,
      2,
    ) + "\n",
  );
  return { kind, records: apps.length, shrankIcons, withShots: shots.size, file: outFile };
}

fs.mkdirSync(shotsDir, { recursive: true });
const pools = [];
for (const kind of ["apps", "games"]) pools.push(await buildPool(kind));

const sizeOf = (dir) => {
  if (!fs.existsSync(dir)) return 0;
  return fs.readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    const full = path.join(dir, entry.name);
    return total + (entry.isDirectory() ? sizeOf(full) : fs.statSync(full).size);
  }, 0);
};

process.stdout.write(
  JSON.stringify({
    ok: true,
    pools,
    mediaBytes: sizeOf(mediaDir),
  }) + "\n",
);
