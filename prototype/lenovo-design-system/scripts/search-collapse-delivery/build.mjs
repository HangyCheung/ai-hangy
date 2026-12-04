import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import { fileURLToPath } from "node:url";
import { execFileSync } from "node:child_process";
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { MOTION, SEARCH_FLOAT } from "../../src/layout-rules.js";

const source = fileURLToPath(new URL(".", import.meta.url));
const root = resolve(source, "../..");
const destination = resolve(process.argv[2]);
const work = mkdtempSync(join(tmpdir(), "pad-search-collapse-"));
try {
  await build({
    root, configFile: false, publicDir: false, logLevel: "error",
    plugins: [{
      name: "inline-search-icons", enforce: "pre",
      transform(_, id) {
        if (id === join(root, "src/layout-rules.js")) {
          return "export const MOTION = " + JSON.stringify({ exit: MOTION.exit })
            + "; export const SEARCH_FLOAT = " + JSON.stringify(SEARCH_FLOAT) + ";";
        }
        if (id !== join(root, "src/asset-url.js")) return;
        const assets = Object.fromEntries(["search_outline", "close_outline", "close-circle_filled", "voice_outline", "download_outline", "settings_outline"].map(name => {
          const url = "/icons/figma/ic_" + name + ".svg";
          return [url, "data:image/svg+xml;base64," + readFileSync(join(root, url)).toString("base64")];
        }));
        return "const images = " + JSON.stringify(assets) + "; export const assetUrl = path => images[path];";
      },
    }, react()],
    define: { "process.env.NODE_ENV": JSON.stringify("production") },
    build: { outDir: work, cssCodeSplit: false, lib: { entry: join(source, "demo.jsx"), name: "SearchCollapse", formats: ["iife"], fileName: () => "demo.js", cssFileName: "style" } },
  });
  const read = file => readFileSync(file, "utf8");
  const css = read(join(root, "src/device-preview.css"));
  const fade = css.match(/\.dp-screen-stack\[data-closing="true"\] \.dp-search-panel > \.dp-frame > \.dp-content,[\s\S]*?@keyframes dp-search-fade-out \{[\s\S]*?\n\}/)[0];
  const style = read(join(root, "generated/tokens.css")) + read(join(work, "style.css")) + fade;
  const js = read(join(work, "demo.js")).replaceAll("</script", "<\\/script");
  mkdirSync(join(destination, "demo"), { recursive: true });
  writeFileSync(join(destination, "demo/index.html"), '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pad 横屏搜索收起</title><style>' + style + '</style><body><div id="demo"></div><script>' + js + '</script></body></html>');
  execFileSync("python3", [join(source, "package.py"), destination, JSON.stringify({ exit: MOTION.exit, width: SEARCH_FLOAT.width, inset: SEARCH_FLOAT.inset })], { stdio: "inherit" });
} finally {
  rmSync(work, { recursive: true, force: true });
}
