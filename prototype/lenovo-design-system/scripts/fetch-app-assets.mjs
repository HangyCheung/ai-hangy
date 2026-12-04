#!/usr/bin/env node
/* Apple 官方商店资源摄取器 —— 取代 app-icon-filler 技能。
 *
 * 为什么存在：真机预览要的素材（图标 / 详情截图 / 文案 / 包名 / 分类 / 评分）
 * 全部来自 Apple 官方 API 一次取齐；技能池只有图标、且游戏只有 12 条，已停用。
 *
 * 用法（在 prototype/lenovo-design-system 下执行）：
 *   node scripts/fetch-app-assets.mjs --count 20 --kind apps  --out generated/device-preview/media/apps
 *   node scripts/fetch-app-assets.mjs --count 20 --kind games --out generated/device-preview/media/games
 *   node scripts/fetch-app-assets.mjs --count 3 --meta --out /tmp/x        # 带详情元数据
 *
 * 产出：
 *   <out>/01.png…            按序编号的方形图标（原始未裁切，槽位需方形画框 + 圆角 + clip content）
 *   <out>/manifest.json      与旧技能同字段，Figma 填充流程可直接续用
 *   <data>/apps.json         仅 --meta 时：bundleId / 截图 / 长文案 / 分类 / 评分（真机预览数据源）
 *
 * 只用 Node 内置模块与全局 fetch，无第三方依赖。
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { POPULAR_APPS } from "./app-popularity.mjs";

const SEARCH_ENDPOINT = "https://itunes.apple.com/search";
const LOOKUP_ENDPOINT = "https://itunes.apple.com/lookup";
const USER_AGENT = "lenovo-device-preview-assets/1.0";
const SIZES = new Set(["256", "512", "1024"]);
const LOOKUP_CHUNK = 50;

// 覆盖 24 个类目的种子词；游戏单独走 --kind games。
const DEFAULT_TERMS = [
  "社交", "购物", "金融", "音乐", "视频", "学习", "办公", "出行", "拍照",
  "新闻", "生活", "工具", "健康", "美食", "理财", "聊天", "阅读", "天气",
  "游戏",
];

function parseArgs(argv) {
  const options = {
    count: null,
    kind: "mixed",
    size: "512",
    out: path.join("generated", "device-preview", "media"),
    seed: 1,
    terms: DEFAULT_TERMS,
    meta: false,
    data: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    const next = () => {
      i += 1;
      if (i >= argv.length) throw new Error("missing value for " + token);
      return argv[i];
    };
    if (token === "--count" || token === "-n") options.count = Number(next());
    else if (token === "--kind") options.kind = next();
    else if (token === "--size") options.size = next();
    else if (token === "--out") options.out = next();
    else if (token === "--seed") options.seed = Number(next());
    else if (token === "--terms") options.terms = next().split(",").map((s) => s.trim()).filter(Boolean);
    else if (token === "--meta") options.meta = true;
    else if (token === "--data") options.data = next();
    else if (token === "--help" || token === "-h") options.help = true;
    else throw new Error("unknown argument: " + token);
  }
  return options;
}

async function getJson(url, attempt = 0) {
  try {
    const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
    if (!response.ok) throw new Error("HTTP " + response.status);
    return await response.json();
  } catch (error) {
    if (attempt < 2) {
      await new Promise((resolve) => setTimeout(resolve, 1200 * (attempt + 1)));
      return getJson(url, attempt + 1);
    }
    throw new Error("request failed: " + url + " (" + error.message + ")");
  }
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a += 0x6d2b79f5;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function isGame(result) {
  return result.primaryGenreName === "Games" ||
    (Array.isArray(result.genres) && result.genres.includes("游戏"));
}

/* 应用名去掉「- 副标题」后比对，避免「爱奇艺-《…》」这类商店名匹配不上。 */
const normalizeAppName = (name) =>
  String(name || "").split(/[-–—－|｜]/)[0].replace(/\s+/g, "").toLowerCase();

const ratingCountOf = (result) => Number(result?.userRatingCount) || 0;

/* 3 = 完全同名，2 = 名称前缀，1 = 名称包含；层级越高越优先。 */
function nameMatchLevel(result, term) {
  const base = normalizeAppName(result.trackName);
  const key = String(term || "").replace(/\s+/g, "").toLowerCase();
  if (!base || !key) return 0;
  if (base === key) return 3;
  if (base.startsWith(key)) return 2;
  if (base.includes(key)) return 1;
  return 0;
}

/* 大牌优先：先按人工认知度分层（tier 升序），同层按评分人数降序；
 * 清单外的应用按评分人数排在后面补位。Apple 不提供下载量，评分人数是可用代理。 */
function orderAppsByPopularity(pool) {
  const remaining = new Map(pool.map((result) => [String(result.trackId), result]));
  const ranked = [];
  for (const entry of POPULAR_APPS) {
    let best = null;
    let bestLevel = 0;
    for (const result of remaining.values()) {
      const level = nameMatchLevel(result, entry.term);
      if (level === 0) continue;
      if (level > bestLevel || (level === bestLevel && ratingCountOf(result) > ratingCountOf(best))) {
        best = result;
        bestLevel = level;
      }
    }
    if (!best) continue;
    remaining.delete(String(best.trackId));
    ranked.push({ result: best, tier: entry.tier });
  }
  ranked.sort((a, b) => {
    if (a.tier !== b.tier) return a.tier - b.tier;
    const byRatings = ratingCountOf(b.result) - ratingCountOf(a.result);
    if (byRatings !== 0) return byRatings;
    return String(a.result.trackName).localeCompare(String(b.result.trackName), "zh-CN");
  });
  const rest = [...remaining.values()].sort((a, b) => ratingCountOf(b) - ratingCountOf(a));
  return { ordered: [...ranked.map((item) => item.result), ...rest], ranked };
}

/** 按种子词抓候选，按 trackId 去重。返回 { apps: [], games: [] } */
async function gatherCandidates(terms) {
  const seen = new Map();
  const failures = [];
  for (const term of terms) {
    const query = new URLSearchParams({
      term,
      country: "cn",
      entity: "software",
      limit: "50",
    });
    try {
      const payload = await getJson(SEARCH_ENDPOINT + "?" + query.toString());
      for (const result of payload.results || []) {
        if (result && result.trackId != null) seen.set(String(result.trackId), result);
      }
    } catch (error) {
      failures.push(term + ": " + error.message);
    }
  }
  const apps = [];
  const games = [];
  for (const result of seen.values()) (isGame(result) ? games : apps).push(result);
  return { apps, games, failures, scanned: seen.size };
}

async function lookupFull(ids) {
  const found = new Map();
  for (let start = 0; start < ids.length; start += LOOKUP_CHUNK) {
    const chunk = ids.slice(start, start + LOOKUP_CHUNK);
    const query = new URLSearchParams({ id: chunk.join(","), country: "cn" });
    const payload = await getJson(LOOKUP_ENDPOINT + "?" + query.toString());
    for (const result of payload.results || []) {
      if (result && result.trackId != null) found.set(String(result.trackId), result);
    }
  }
  return found;
}

function iconUrlCandidates(result, size) {
  const artwork = result.artworkUrl512 || result.artworkUrl100 || result.artworkUrl60;
  if (!artwork) return [];
  const base = artwork.slice(0, artwork.lastIndexOf("/"));
  return [
    base + "/" + size + "x" + size + "bb.png",
    base + "/" + size + "x" + size + "bb.jpg",
    artwork,
  ];
}

async function downloadIcon(result, size, stem) {
  const errors = [];
  for (const url of iconUrlCandidates(result, size)) {
    const extension = url.includes(".") ? url.slice(url.lastIndexOf(".") + 1).toLowerCase() : "png";
    const safe = ["png", "jpg", "jpeg", "webp"].includes(extension) ? extension : "png";
    try {
      const response = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
      if (!response.ok) throw new Error("HTTP " + response.status);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length) throw new Error("empty body");
      const file = stem + "." + safe;
      await writeFile(file, buffer);
      return { file: path.basename(file), sourceUrl: url, bytes: buffer.length };
    } catch (error) {
      errors.push(url + " -> " + error.message);
    }
  }
  throw new Error("all artwork variants failed for " + path.basename(stem) + ": " + errors.join("; "));
}

/** 取描述首句，作为 Figma 描述层 / 列表副文案的真实内容。 */
function firstSentence(text) {
  if (!text) return "";
  const flat = String(text).replace(/\s+/g, " ").trim();
  const match = flat.match(/^.{4,60}?[。.!?！？](?=\s|$)/);
  const picked = match ? match[0] : flat.slice(0, 48);
  return picked.length > 60 ? picked.slice(0, 59) + "…" : picked;
}

function screenshotUrls(result, device) {
  const key = device === "pad" ? "ipadScreenshotUrls" : "screenshotUrls";
  return Array.isArray(result[key]) ? result[key] : [];
}

async function main(argv) {
  const options = parseArgs(argv);
  if (options.help) {
    console.log("usage: node scripts/fetch-app-assets.mjs --count N [--kind apps|games|mixed] [--size 256|512|1024] [--out DIR] [--seed S] [--meta] [--data PATH]");
    return 0;
  }
  if (!options.count || options.count < 1) {
    console.error("error: --count must be at least 1");
    return 2;
  }
  if (!SIZES.has(options.size)) {
    console.error("error: --size must be one of 256, 512, 1024");
    return 2;
  }
  if (!["apps", "games", "mixed"].includes(options.kind)) {
    console.error("error: --kind must be apps, games or mixed");
    return 2;
  }

  /* 应用池先补一轮大牌搜索词：泛类搜索（「购物」「金融」）经常先返回长尾应用，
   * 只靠类目词抓不到足够的头部品牌。游戏池不需要，保持原有种子词。 */
  const searchTerms = options.kind === "apps"
    ? [...new Set([...POPULAR_APPS.map((entry) => entry.term), ...options.terms])]
    : options.terms;
  const { apps, games, failures, scanned } = await gatherCandidates(searchTerms);
  if (failures.length) console.error("warn: " + failures.length + " seed term(s) failed, continuing: " + failures.join(" | "));

  let pool;
  if (options.kind === "games") pool = games;
  else if (options.kind === "apps") pool = apps;
  else pool = [...apps, ...games];

  if (pool.length < options.count) {
    throw new Error("only " + pool.length + " " + options.kind + " candidates from Apple (need " + options.count + "); scanned " + scanned);
  }

  let picked;
  let tierById = new Map();
  if (options.kind === "apps") {
    /* 应用按「大牌分层 → 评分人数」排序，不再随机洗牌；游戏池仍走随机以保持素材分散。 */
    const { ordered, ranked } = orderAppsByPopularity(pool);
    const tier1 = ranked.filter((item) => item.tier === 1).length;
    const tier2 = ranked.filter((item) => item.tier === 2).length;
    const tier3 = ranked.filter((item) => item.tier === 3).length;
    pool = ordered;
    picked = ordered.slice(0, options.count);
    tierById = new Map(ranked.map((item) => [String(item.result.trackId), item.tier]));
    console.error("apps: " + ranked.length + " popular matched (tier1 " + tier1 + " / tier2 " + tier2 + " / tier3 " + tier3 + "); rest by rating count");
  } else {
    const random = mulberry32(options.seed);
    const shuffled = [...pool];
    for (let i = shuffled.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    picked = shuffled.slice(0, options.count);
  }
  const pickedIds = picked.map((result) => String(result.trackId));

  console.error("apple: scanned " + scanned + " apps (" + apps.length + " apps / " + games.length + " games); picking " + options.count + " " + options.kind);
  const resolved = await lookupFull(pickedIds);

  await mkdir(options.out, { recursive: true });
  const items = [];
  const records = [];
  for (let index = 0; index < pickedIds.length; index += 1) {
    const id = pickedIds[index];
    const result = resolved.get(id) || picked[index];
    const stem = path.join(options.out, String(index + 1).padStart(2, "0"));
    const icon = await downloadIcon(result, options.size, stem);
    const game = isGame(result);
    const genre = (Array.isArray(result.genres) && result.genres[0]) || result.primaryGenreName || "other";
    items.push({
      index: index + 1,
      file: icon.file,
      app_id: id,
      name: result.trackName,
      desc: firstSentence(result.description),
      category: genre,
      country: "cn",
      store_title: result.trackName,
      source_url: icon.sourceUrl,
    });
    if (options.meta) {
      records.push({
        appId: id,
        bundleId: result.bundleId || null,
        name: result.trackName,
        pool: game ? "game" : "app",
        tier: tierById.get(id) ?? null,
        category: result.primaryGenreName || "other",
        genres: result.genres || [],
        developer: result.artistName || null,
        price: result.formattedPrice || null,
        rating: result.averageUserRating ?? null,
        ratingCount: result.userRatingCount ?? null,
        /* App Store 公开的安装包大小；安装次数没有公开字段，由下游补样件值。 */
        sizeBytes: Number(result.fileSizeBytes) || null,
        description: result.description || "",
        storeUrl: result.trackViewUrl || null,
        icon: icon.file,
        screenshots: {
          phone: screenshotUrls(result, "phone"),
          pad: screenshotUrls(result, "pad"),
        },
      });
    }
  }

  await writeFile(
    path.join(options.out, "manifest.json"),
    JSON.stringify({
      generated_at: new Date().toISOString(),
      size: Number(options.size),
      kind: options.kind,
      source: "Apple App Store search + lookup API (original uncropped square artwork)",
      items,
    }, null, 2) + "\n",
    "utf-8",
  );

  if (options.meta) {
    const dataPath = options.data || path.join(options.out, options.kind + "-apps.json");
    await mkdir(path.dirname(dataPath), { recursive: true });
    await writeFile(
      dataPath,
      JSON.stringify({
        generated_at: new Date().toISOString(),
        source: "Apple App Store (https://apps.apple.com/cn)",
        kind: options.kind,
        count: records.length,
        apps: records,
      }, null, 2) + "\n",
      "utf-8",
    );
    console.error("wrote " + dataPath);
  }

  console.error("wrote " + path.join(options.out, "manifest.json") + " (" + items.length + " icons)");
  return 0;
}

main(process.argv.slice(2))
  .then((code) => process.exit(code))
  .catch((error) => {
    console.error("error: " + error.message);
    process.exit(1);
  });

