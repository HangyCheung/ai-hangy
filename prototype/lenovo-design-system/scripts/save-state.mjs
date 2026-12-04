import fs from "node:fs";
import path from "node:path";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const repoRoot = path.resolve(root, "../..");
const internalDir = path.join(root, "internal");
const historyDir = path.join(internalDir, "history");
const stateFile = path.join(internalDir, "site-state.json");
/* 桌面导出默认关闭：产物留在 generated/ 与 internal/ 即可。
   需要桌面副本时显式设 LENOVO_DS_DESKTOP_EXPORT=1。 */
const desktopExport = process.env.LENOVO_DS_DESKTOP_EXPORT === "1";
const desktopDir = path.join(process.env.HOME || process.env.USERPROFILE || root, "Desktop", "lenovo-design-system");
const port = Number(process.env.LENOVO_DS_PORT || 4173);
const page = argValue("--page") || "badge";
const note = argValue("--note") || "保存当前组件库代码、链接和交付状态。";
const url = `http://localhost:${port}/#${page}`;
const now = new Date();
const date = formatShanghaiDate(now);
const timestamp = formatShanghaiTimestamp(now);
const historyFile = path.join(historyDir, `${date}.md`);
/* 组件页才有独立交付包；真机预览 / 概览这类页面路由没有 <page>.zip，
   保存时不能写入不存在的指针。 */
const packageRel = `generated/packages/${page}.zip`;
const specRel = `generated/specs/${page}.spec.json`;

run("node", ["scripts/build-tokens.mjs"], root);
/* 构建之后再判定：组件包是上一步生成的，先判会误判成页面路由。 */
const hasPackage = fs.existsSync(path.join(root, packageRel));
const hasSpec = fs.existsSync(path.join(root, specRel));
refreshAssetVersions(timestamp);
fs.mkdirSync(historyDir, { recursive: true });

const state = {
  url,
  port,
  page,
  savedAt: timestamp,
  routeKind: hasPackage ? "component" : "page",
  generated: {
    codeXml: "generated/android/code.xml",
    componentPackage: hasPackage ? packageRel : null,
    componentSpec: hasSpec ? specRel : null,
    packagesDir: "generated/packages",
    desktopExportDir: "Desktop/lenovo-design-system"
  },
  gitStatus: gitStatus()
};
fs.writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);

const entry = [
  `## ${timestamp}`,
  "",
  `- Link: ${url}`,
  `- Note: ${note}`,
  hasPackage
    ? `- Current behavior: ${page} page uses a single main preview area. Rules, variables, and delivery actions live in the right inspector panel.`
    : `- Current behavior: ${page} 是页面级路由，不占用组件页的预览 / 基础元素 / 变体模块编号。`,
  hasPackage
    ? `- Delivery: ${page}.zip contains spec.json, Android component XML, drawable XML, responsive dimens, and code.xml when available. No separate preview HTML pages are generated.`
    : `- Delivery: 页面级路由没有独立 zip；本次保存已重建全部组件交付包，产物在 generated/packages/ 与桌面交付目录。`,
  ""
].join("\n");

const existing = fs.existsSync(historyFile) ? fs.readFileSync(historyFile, "utf8") : `# ${date} History\n\n`;
fs.writeFileSync(historyFile, `${existing.trimEnd()}\n\n${entry}`);

syncDesktopDeliverables();

console.log(`Saved state: ${path.relative(repoRoot, stateFile)}`);
console.log(`Updated history: ${path.relative(repoRoot, historyFile)}`);
console.log(desktopExport ? `Desktop export: ${desktopDir}` : "Desktop export: skipped (set LENOVO_DS_DESKTOP_EXPORT=1 to enable)");
console.log(`Latest URL: ${url}`);

function argValue(name) {
  const item = process.argv.find((arg) => arg.startsWith(`${name}=`));
  return item ? item.slice(name.length + 1) : "";
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status || 1);
}

function refreshAssetVersions(savedTimestamp) {
  const indexFile = path.join(root, "index.html");
  const html = fs.readFileSync(indexFile, "utf8");
  const version = savedTimestamp.replace(/\D/g, "");
  const updated = html.replace(/(\?v=)[^"]+/g, `$1${version}`);
  if (updated !== html) fs.writeFileSync(indexFile, updated);
}

function gitStatus() {
  try {
    return execFileSync("git", ["status", "--short", "--", "prototype/lenovo-design-system", "tokens/variables"], {
      cwd: repoRoot,
      encoding: "utf8"
    }).trim();
  } catch {
    return "";
  }
}

function syncDesktopDeliverables() {
  if (!desktopExport) return;
  fs.mkdirSync(desktopDir, { recursive: true });
  fs.copyFileSync(stateFile, path.join(desktopDir, "site-state.json"));
  fs.copyFileSync(historyFile, path.join(desktopDir, path.basename(historyFile)));

  const codeXml = path.join(root, "generated", "android", "code.xml");
  if (fs.existsSync(codeXml)) fs.copyFileSync(codeXml, path.join(desktopDir, "code.xml"));

  const sourceIcons = path.join(root, "icons", "figma");
  const desktopIcons = path.join(desktopDir, "icons", "figma");
  if (fs.existsSync(sourceIcons)) fs.cpSync(sourceIcons, desktopIcons, { recursive: true });

  const packagesDir = path.join(root, "generated", "packages");
  if (fs.existsSync(packagesDir)) {
    for (const filename of fs.readdirSync(packagesDir).filter((name) => name.endsWith(".zip"))) {
      fs.copyFileSync(path.join(packagesDir, filename), path.join(desktopDir, filename));
    }
  }

  const specFile = path.join(root, "generated", "specs", `${page}.spec.json`);
  if (fs.existsSync(specFile)) fs.copyFileSync(specFile, path.join(desktopDir, path.basename(specFile)));
}

function formatShanghaiDate(dateValue) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(dateValue);
}

function formatShanghaiTimestamp(dateValue) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hour12: false
    }).formatToParts(dateValue).map((part) => [part.type, part.value])
  );
  return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}+08:00`;
}
