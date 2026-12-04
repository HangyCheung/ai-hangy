import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const historyDir = path.join(root, "internal", "history");
const stateFile = path.join(root, "internal", "site-state.json");
const port = Number(process.env.LENOVO_DS_PORT || 4173);
const page = process.argv.find((arg) => arg.startsWith("--page="))?.slice("--page=".length) || "badge";
const url = `http://localhost:${port}/#${page}`;

run("node", ["scripts/build-tokens.mjs"], root);
await ensureServer();

const state = {
  url,
  port,
  page,
  openedAt: new Date().toISOString(),
  historyWindowDays: 2
};
fs.mkdirSync(path.dirname(stateFile), { recursive: true });
fs.writeFileSync(stateFile, `${JSON.stringify(state, null, 2)}\n`);

printRecentHistory();
openUrl(url);
console.log(`\nLatest site opened: ${url}`);

function run(command, args, cwd) {
  const result = spawnSync(command, args, { cwd, stdio: "inherit" });
  if (result.status !== 0) process.exit(result.status || 1);
}

async function ensureServer() {
  if (await isReady()) return;
  const child = spawn("python3", ["-m", "http.server", String(port)], {
    cwd: root,
    detached: true,
    stdio: "ignore"
  });
  child.unref();
  for (let index = 0; index < 30; index += 1) {
    if (await isReady()) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Server did not start on port ${port}`);
}

function isReady() {
  return new Promise((resolve) => {
    const request = http.get(`http://localhost:${port}/index.html`, (response) => {
      response.resume();
      resolve(response.statusCode >= 200 && response.statusCode < 500);
    });
    request.on("error", () => resolve(false));
    request.setTimeout(500, () => {
      request.destroy();
      resolve(false);
    });
  });
}

function printRecentHistory() {
  const today = formatShanghaiDate(new Date());
  const todayTime = Date.parse(`${today}T00:00:00+08:00`);
  const cutoff = todayTime - 1 * 24 * 60 * 60 * 1000;
  const files = fs.existsSync(historyDir)
    ? fs.readdirSync(historyDir).filter((file) => file.endsWith(".md")).sort()
    : [];
  const recent = files.filter((file) => {
    const date = file.slice(0, 10);
    const time = Date.parse(`${date}T00:00:00+08:00`);
    return Number.isFinite(time) && time >= cutoff;
  });
  console.log("\nRecent 2-day history:");
  if (!recent.length) {
    console.log("- No saved history yet.");
    return;
  }
  for (const file of recent) {
    console.log(`\n--- ${file} ---`);
    console.log(fs.readFileSync(path.join(historyDir, file), "utf8").trim());
  }
}

function formatShanghaiDate(dateValue) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Shanghai",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(dateValue);
}

function openUrl(targetUrl) {
  if (process.env.LENOVO_DS_NO_OPEN === "1") return;
  const command = process.platform === "darwin" ? "open" : process.platform === "win32" ? "cmd" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", targetUrl] : [targetUrl];
  spawnSync(command, args, { stdio: "ignore" });
}
