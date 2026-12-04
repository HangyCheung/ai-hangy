import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { localizeDemoCssAssets, localizeDemoFonts, localizePackageDemo, refreshManifestFiles, rezipPackage } from "./demo-local-icons.mjs";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const repoRoot = path.resolve(root, "../..");
/* Demo 里的动效时长与真机预览读同一份档位，避免两边各写一套数字。 */
const { MOTION, LOADING_MOTION } = await import("../src/layout-rules.js");
/* 深浅切换的渐显样式与站点同源：直接读 src/theme-fade.css，避免 Demo 里再抄一份。 */
const themeFadeCss = fs.readFileSync(
  path.join(root, "src", "theme-fade.css"),
  "utf8",
);
/* 组件页 Demo 直接复用真机预览的 Sidebar 源样式，避免两份 CSS 再次漂移。 */
const shellComponentsCss = fs.readFileSync(
  path.join(root, "src", "shell-components.css"),
  "utf8",
);
const shellSidebarCss = shellComponentsCss
  .match(/\/\* @shell-section sidebar \*\/([\s\S]*?)\/\* @shell-end \*\//)?.[1]
  ?.trim();
if (!shellSidebarCss) {
  throw new Error("shell-components.css 缺少 sidebar 区段");
}
const sourceRoot = path.join(repoRoot, "tokens", "variables");
const stylesSourceRoot = path.join(repoRoot, "tokens", "styles", "latest");
const styleSources = {
  color: "color_styles.xml",
  effect: "effect_styles.xml",
};
const outDir = path.join(root, "generated");
// 内容区 #list 的 4 个基础元素：每个元素一个独立下载入口，各自带一份
// 与内容区同源的交互 Demo。Demo 资源由 scripts/build-list-demo.mjs 生成到
// generated/list-demo/，这里只负责把它复制进各子包的 demo/ 目录。
const listDemoDir = path.join(outDir, "list-demo");
const listDemoShellFile = path.join(listDemoDir, "demo-shell.json");
const listDemoScopeByPackage = {
  list: "all",
  "list-app-collection": "app-collection",
  "list-item-app": "list-item-app",
  "list-ite-text": "list-ite-text",
  "list-section-title-bar": "section-title-bar",
};
const androidOutDir = path.join(outDir, "android");
const androidBaseVariablesSource = path.join(
  sourceRoot,
  "android-base-variables.xml",
);
const androidComponentVariablesSource = path.join(
  sourceRoot,
  "android-component-variables.xml",
);
const accessoryDataDir = path.join(root, "data", "accessory");
const accessoryDataSources = [
  "S级任务_第2份.csv",
  "S级任务_zhangchuang第1份.csv",
  "B级任务.csv",
];

const sources = {
  baseLight: "lenovo-color-base-light-figma.tokens.json",
  baseDark: "lenovo-color-base-dark-figma.tokens.json",
  semanticLight: "lenovo-color-semantic-light-grouped-no-alias.tokens.json",
  semanticDark: "lenovo-color-semantic-dark-grouped-no-alias.tokens.json",
  publicControlLight: "public-control-color-light.tokens.json",
  publicControlDark: "public-control-color-dark.tokens.json",
  responsivePhone: "responsive_tokens.xml",
  responsivePad: "responsive_tokens.xml",
};

fs.mkdirSync(outDir, { recursive: true });
fs.mkdirSync(androidOutDir, { recursive: true });

const raw = Object.fromEntries(
  Object.entries(sources).map(([key, filename]) => [
    key,
    filename.endsWith(".xml")
      ? parseResponsiveXml(
          fs.readFileSync(path.join(sourceRoot, filename), "utf8"),
        )
      : JSON.parse(fs.readFileSync(path.join(sourceRoot, filename), "utf8")),
  ]),
);

fs.rmSync(androidOutDir, { recursive: true, force: true });
fs.mkdirSync(androidOutDir, { recursive: true });

const flat = {
  baseLight: flattenTokens(raw.baseLight),
  baseDark: flattenTokens(raw.baseDark),
  functionalLight: functionalColorTokens("light"),
  functionalDark: functionalColorTokens("dark"),
  semanticLight: flattenTokens(raw.semanticLight),
  semanticDark: flattenTokens(raw.semanticDark),
  publicControlLight: flattenPublicControlColorTokens(raw.publicControlLight),
  publicControlDark: flattenPublicControlColorTokens(raw.publicControlDark),
};

const css = [
  "/* Generated from tokens/variables. Run npm run build:tokens after token changes. */",
  // 亮色变量同时挂在 :root 与 [data-theme="light"] 上：站点里嵌着一块「独立主题」的
  // 区域（真机预览的虚拟设备）时，这块区域需要能在深色页面里自己取回亮色值。
  // 只改选择器、不复制任何变量，tokens.css 体积不变。
  ":root,",
  '[data-theme="light"] {',
  "  color-scheme: light;",
  "  --brand-accent: var(--color-functional-green-6);",
  "  --brand-accent-hover: var(--color-functional-green-7);",
  "  --font-system: HYQiHei, 'Microsoft YaHei', 'PingFang SC', system-ui, sans-serif;",
  ...cssVars(flat.baseLight, "color"),
  ...cssVars(flat.functionalLight, "color"),
  ...cssVars(flat.publicControlLight, "color"),
  ...effectStyleCssVars(),
  ...androidBaseCssVars(androidBaseVariablesSource),
  ...androidBaseCssVars(androidComponentVariablesSource),
  "}",
  "",
  '[data-theme="dark"] {',
  "  color-scheme: dark;",
  ...cssVars(flat.baseDark, "color"),
  ...cssVars(flat.functionalDark, "color"),
  ...cssVars(flat.publicControlDark, "color"),
  ...effectStyleCssVars(),
  ...androidBaseCssVars(androidBaseVariablesSource),
  ...androidBaseCssVars(androidComponentVariablesSource),
  "}",
].join("\n");

const data = {
  sourceFiles: {
    ...Object.fromEntries(
      Object.entries(sources).map(([key, filename]) => [
        key,
        `tokens/variables/${filename}`,
      ]),
    ),
    androidBaseVariables: "tokens/variables/android-base-variables.xml",
    androidComponentVariables:
      "tokens/variables/android-component-variables.xml",
    colorStyles: "tokens/styles/latest/color_styles.xml",
    effectStyles: "tokens/styles/latest/effect_styles.xml",
    androidBaseColorsLight:
      "prototype/lenovo-design-system/generated/android/base-colors/values/colors.xml",
    androidBaseColorsDark:
      "prototype/lenovo-design-system/generated/android/base-colors/values-night/colors.xml",
  },
  counts: {
    ...Object.fromEntries(
      Object.entries(flat).map(([key, value]) => [key, value.length]),
    ),
    androidBaseVariables: androidBaseResourceCount(androidBaseVariablesSource),
  },
  tokens: flat,
};

fs.writeFileSync(path.join(outDir, "tokens.css"), `${css}\n`);
writeAccessoryData();
writeMinigameData();
fs.writeFileSync(
  path.join(outDir, "token-data.js"),
  `window.LenovoTokenData = ${JSON.stringify(data, null, 2)};\n`,
);
copyAndroidBaseVariables(androidBaseVariablesSource, androidOutDir);
copyAndroidComponentVariables(androidComponentVariablesSource, androidOutDir);
writeAndroidBaseColorResources(androidOutDir, androidBaseVariablesSource);
writePublicControlAndroidColors(androidOutDir, flat);
writeAndroidResponsiveResources(androidOutDir, raw);
writeStyleResources();
writeAndroidComponents(androidOutDir);
await writeComponentDelivery(root, androidOutDir);

/* AGENTS.md §8：Demo 必须能 file:// 直接打开。组件包里的应用图标原本直连线上 CDN，
   这里统一落到包内 demo/assets/app-icons/，重算清单后重新打包。 */
{
  const packagesDir = path.join(outDir, "packages");
  const demoIconCache = path.join(outDir, "demo-icon-cache");
  for (const entry of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const packageDir = path.join(packagesDir, entry.name);
    if (!fs.existsSync(path.join(packageDir, "DELIVERY_MANIFEST.json"))) continue;
    const { assets } = await localizePackageDemo(packageDir, demoIconCache);
    const { fonts } = localizeDemoFonts(packageDir, path.join(root, "public", "fonts"));
    const { fixed } = localizeDemoCssAssets(packageDir, root);
    if (!assets && !fonts && !fixed) continue;
    refreshManifestFiles(packageDir);
    rezipPackage(packagesDir, entry.name);
  }
}

console.log(
  `Generated ${flatCount(flat)} tokens into ${path.relative(repoRoot, outDir)}`,
);

function flattenTokens(input, prefix = []) {
  const out = [];
  for (const [key, value] of Object.entries(input)) {
    if (
      value &&
      typeof value === "object" &&
      "$type" in value &&
      "$value" in value
    ) {
      out.push({
        path: [...prefix, key].join("/"),
        type: value.$type,
        value: normalizeValue(value),
        description: value.$description || "",
      });
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...flattenTokens(value, [...prefix, key]));
    }
  }
  return out;
}

function parseCsvRows(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];
    if (quoted) {
      if (char === '"' && next === '"') {
        cell += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        cell += char;
      }
    } else if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      row.push(cell);
      cell = "";
    } else if (char === "\n") {
      row.push(cell.replace(/\r$/, ""));
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  if (cell || row.length) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

function writeAccessoryData() {
  const records = [];
  const seen = new Set();
  for (const filename of accessoryDataSources) {
    const sourcePath = path.join(accessoryDataDir, filename);
    const rows = parseCsvRows(
      fs.readFileSync(sourcePath, "utf8").replace(/^\uFEFF/, ""),
    );
    const headers = rows.shift().map((header) => header.trim());
    for (const row of rows) {
      if (!row.some((value) => value.trim())) continue;
      const record = Object.fromEntries(
        headers.map((header, index) => [header, row[index]?.trim() || ""]),
      );
      const packageName = record["包名(PACKAGE_NAME)"] || record.PACKAGE_NAME;
      if (!packageName || seen.has(packageName)) continue;
      seen.add(packageName);
      records.push({
        packageName,
        appName: record["应用名称(APP_NAME)"] || record.APP_NAME,
        level: record["等级(APP_LEVEL)"] || record.APP_LEVEL,
        intro: record["简介(S_INTRO)"] || record.S_INTRO,
        iconUrl: record["图标URL(ICON_URL)"] || record.ICON_URL,
        description: record["描述(HUMAN_DESC)"] || record.HUMAN_DESC,
        category: record["分类(NAME)"] || record.NAME,
        parentCategoryId: record["父分类ID(PARENT_ID)"] || record.PARENT_ID,
        sourceFile: filename,
      });
    }
  }
  fs.mkdirSync(path.join(outDir, "data"), { recursive: true });
  fs.writeFileSync(
    path.join(outDir, "data", "accessory-apps.json"),
    `${JSON.stringify({ sourceFiles: accessoryDataSources.map((filename) => `data/accessory/${filename}`), count: records.length, records }, null, 2)}\n`,
  );
}

/* 小游戏占位数据：应用数据源页的「小游戏」分组用。名称与图标取自
   Figma 4343:27231（同一行的秒玩入口），不并入 accessory-apps.json，
   避免影响 List / Accessory Image 的现有应用与游戏池。 */
function writeMinigameData() {
  const source = JSON.parse(
    fs.readFileSync(path.join(root, "data", "minigames-placeholder.json"), "utf8"),
  );
  const records = source.records.map((record) => ({
    appName: record.name,
    name: record.name,
    description: record.description,
    category: record.group,
    parentCategoryId: "小游戏",
    iconUrl: `${source.iconDir}${record.slug}.png`,
    sourceNode: source.sourceNode,
  }));
  fs.writeFileSync(
    path.join(outDir, "data", "minigames.json"),
    `${JSON.stringify({ ...source, count: records.length, records }, null, 2)}\n`,
  );
}

function writeStyleResources() {
  const outputDir = path.join(outDir, "styles");
  fs.rmSync(outputDir, { recursive: true, force: true });
  fs.mkdirSync(outputDir, { recursive: true });
  for (const filename of Object.values(styleSources)) {
    fs.copyFileSync(
      path.join(stylesSourceRoot, filename),
      path.join(outputDir, filename),
    );
  }
  const componentXml = fs.readFileSync(androidComponentVariablesSource, "utf8");
  const styles = [
    ...componentXml.matchAll(/(<style\s+name="[^"]+">[\s\S]*?<\/style>)/g),
  ].map(([, style]) => `  ${style.trim()}`);
  const textStylesXml = [
    '<?xml version="1.0" encoding="utf-8"?>',
    "<resources>",
    "  <!-- Typography styles exported from android-component-variables.xml. -->",
    ...styles,
    "</resources>",
    "",
  ].join("\n");
  fs.writeFileSync(path.join(outputDir, "text_styles.xml"), textStylesXml);
  /* 交付产物默认只落在 generated/，不再往桌面写。
     需要桌面副本时显式设 LENOVO_DS_DESKTOP_EXPORT=1。 */
  const desktopDir = process.env.LENOVO_DS_DESKTOP_EXPORT === "1"
    ? path.join(process.env.HOME || "", "Desktop")
    : "";
  if (desktopDir && fs.existsSync(desktopDir))
    fs.writeFileSync(path.join(desktopDir, "text_styles.xml"), textStylesXml);
}

function effectStyleCssVars() {
  const xml = fs.readFileSync(
    path.join(stylesSourceRoot, styleSources.effect),
    "utf8",
  );
  return [
    ...xml.matchAll(
      /<effect-style\s+name="([^"]+)"([\s\S]*?)<\/effect-style>/g,
    ),
  ].map(([, name, block]) => {
    const shadows = [
      ...block.matchAll(
        /<shadow\s+type="drop"\s+color="([^"]+)"\s+offset-x="([^"]+)"\s+offset-y="([^"]+)"\s+blur="([^"]+)"\s+spread="([^"]+)"\s*\/>/g,
      ),
    ].map(
      ([, color, x, y, blur, spread]) =>
        `${x}px ${y}px ${blur}px ${spread}px ${argbToCss(color)}`,
    );
    return `  --effect-${name.replaceAll("_", "-")}: ${shadows.join(", ")};`;
  });
}

function argbToCss(value) {
  const hex = value.replace(/^#/, "");
  if (hex.length !== 8) return value;
  const alpha = Number.parseInt(hex.slice(0, 2), 16) / 255;
  const red = Number.parseInt(hex.slice(2, 4), 16);
  const green = Number.parseInt(hex.slice(4, 6), 16);
  const blue = Number.parseInt(hex.slice(6, 8), 16);
  return `rgba(${red}, ${green}, ${blue}, ${Number(alpha.toFixed(3))})`;
}

function parseResponsiveXml(xml) {
  return [
    ...xml.matchAll(/<dimen\s+name="([^"]+)">(\d+(?:\.\d+)?)(sp|dp)<\/dimen>/g),
  ].map(([, name, value, unit]) => ({ name, value: Number(value), unit }));
}

function normalizeValue(token) {
  if (token.$type === "color" && token.$value?.hex) return token.$value.hex;
  return token.$value;
}

function flattenPublicControlColorTokens(input, prefix = []) {
  const out = [];
  for (const [key, value] of Object.entries(input)) {
    if (
      value &&
      typeof value === "object" &&
      "$type" in value &&
      "$value" in value
    ) {
      if (value.$type === "color") {
        out.push({
          path: cleanPublicControlPath([...prefix, key]),
          androidName: publicControlAndroidName([...prefix, key]),
          type: value.$type,
          value: figmaColorToCss(value.$value),
          androidValue: figmaColorToAndroid(value.$value),
          description: value.$description || "",
        });
      }
    } else if (value && typeof value === "object" && !Array.isArray(value)) {
      out.push(...flattenPublicControlColorTokens(value, [...prefix, key]));
    }
  }
  return out;
}

function cleanPublicControlPath(tokenPath) {
  return tokenPath
    .map((segment) =>
      segment.replace(/[\u3400-\u9FFF\uF900-\uFAFF]+/g, "").trim(),
    )
    .filter(Boolean)
    .join("/");
}

function publicControlAndroidName(tokenPath) {
  return tokenPath
    .map((segment) =>
      segment.replace(/[\u3400-\u9FFF\uF900-\uFAFF]+/g, "").trim(),
    )
    .filter(Boolean)
    .join("_")
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toLowerCase();
}

function figmaColorToCss(value) {
  const hex = colorHex(value);
  const alpha = colorAlpha(value);
  if (alpha >= 0.999999) return `#${hex}`;
  return `#${hex}${alphaHex(alpha)}`;
}

function figmaColorToAndroid(value) {
  const hex = colorHex(value);
  const alpha = colorAlpha(value);
  if (alpha >= 0.999999) return `#${hex}`;
  return `#${alphaHex(alpha)}${hex}`;
}

function colorHex(value) {
  const hex = String(value?.hex || "")
    .replace(/^#/, "")
    .toUpperCase();
  if (!/^[0-9A-F]{6}$/.test(hex))
    throw new Error(`Bad color hex: ${JSON.stringify(value)}`);
  return hex;
}

function colorAlpha(value) {
  const alpha = value?.alpha == null ? 1 : Number(value.alpha);
  if (!Number.isFinite(alpha))
    throw new Error(`Bad color alpha: ${JSON.stringify(value)}`);
  return Math.max(0, Math.min(1, alpha));
}

function alphaHex(alpha) {
  return Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
}

function cssVars(tokens, namespace = "") {
  return tokens.map(
    (token) => `  --${varName(token.path, namespace)}: ${cssValue(token)};`,
  );
}

function varName(tokenPath, namespace) {
  const name = tokenPath
    .replace(/^typography\//, "font/")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .toLowerCase();
  return namespace ? `${namespace}-${name}` : name;
}

function androidBaseCssVars(sourceFile) {
  if (!fs.existsSync(sourceFile)) return [];
  const xml = fs.readFileSync(sourceFile, "utf8");
  const strings = [
    ...xml.matchAll(/<string\s+name="([^"]+)">([^<]+)<\/string>/g),
  ].map(
    ([, name, value]) =>
      `  --android-${name.replace(/_/g, "-")}: "${value.replace(/"/g, '\\"')}";`,
  );
  const dimens = [
    ...xml.matchAll(/<dimen\s+name="([^"]+)">([^<]+)<\/dimen>/g),
  ].map(([, name, value]) => {
    const cssValue = value.replace(/dp$/, "px").replace(/sp$/, "px");
    return `  --android-${name.replace(/_/g, "-")}: ${cssValue};`;
  });
  const integers = [
    ...xml.matchAll(/<integer\s+name="([^"]+)">([^<]+)<\/integer>/g),
  ].map(
    ([, name, value]) => `  --android-${name.replace(/_/g, "-")}: ${value};`,
  );
  const styles = [
    ...xml.matchAll(/<style\s+name="([^"]+)">([\s\S]*?)<\/style>/g),
  ].flatMap(([, rawName, body]) => {
    const name = rawName.replace(/\./g, "-").replace(/_/g, "-").toLowerCase();
    const items = Object.fromEntries(
      [...body.matchAll(/<item\s+name="([^"]+)">([^<]+)<\/item>/g)].map(
        ([, itemName, value]) => [itemName, value],
      ),
    );
    const rows = [];
    if (items["android:textSize"])
      rows.push(
        `  --android-style-${name}-font-size: ${items["android:textSize"].replace(/sp$/, "px")};`,
      );
    if (items["android:lineHeight"])
      rows.push(
        `  --android-style-${name}-line-height: ${items["android:lineHeight"].replace(/sp$/, "px")};`,
      );
    if (items["android:textFontWeight"])
      rows.push(
        `  --android-style-${name}-font-weight: ${items["android:textFontWeight"]};`,
      );
    if (items["android:fontFamily"])
      rows.push(
        `  --android-style-${name}-font-family: ${items["android:fontFamily"]}, var(--font-system);`,
      );
    return rows;
  });
  return [...strings, ...dimens, ...integers, ...styles];
}

function cssValue(token) {
  const value = token.value;
  if (typeof value === "number") {
    const isUnitless = token.path.includes("font-weight");
    return isUnitless ? String(value) : `${value}px`;
  }
  if (typeof value === "string") {
    if (value === "auto" && token.path.includes("line-height")) return "normal";
    if (token.path.includes("font-family"))
      return `${value}, var(--font-system)`;
    if (token.path.includes("font-weight")) return mapWeight(value);
    return value;
  }
  return JSON.stringify(value);
}

function mapWeight(value) {
  const weights = {
    "40S": 400,
    "50S": 400,
    "60S": 400,
    "70S": 600,
    "80S": 600,
  };
  return String(weights[value] || value);
}

function flatCount(groups) {
  return Object.values(groups).reduce(
    (total, group) => total + group.length,
    0,
  );
}

function androidBaseResourceCount(filename) {
  if (!fs.existsSync(filename)) return 0;
  const xml = fs.readFileSync(filename, "utf8");
  return (xml.match(/<[a-zA-Z][\w.-]*\b[^>]*\bname="/g) || []).length;
}

function copyAndroidBaseVariables(sourceFile, targetDir) {
  if (!fs.existsSync(sourceFile)) return;
  fs.copyFileSync(sourceFile, path.join(targetDir, "base-variables.xml"));
  fs.copyFileSync(sourceFile, path.join(targetDir, "code.xml"));
}

function copyAndroidComponentVariables(sourceFile, targetDir) {
  if (!fs.existsSync(sourceFile)) return;
  fs.copyFileSync(sourceFile, path.join(targetDir, "component-resources.xml"));
}

function writeAndroidBaseColorResources(targetDir, sourceFile) {
  const xml = fs.readFileSync(sourceFile, "utf8");
  const colors = new Map();
  for (const [, name, value] of xml.matchAll(
    /<color\s+name="([^"]+)">([^<]+)<\/color>/g,
  )) {
    const mode = name.endsWith("_dark")
      ? "dark"
      : name.endsWith("_light")
        ? "light"
        : "base";
    const root = mode === "base" ? name : name.slice(0, -`_${mode}`.length);
    const entry = colors.get(root) || {};
    entry[mode] = value;
    colors.set(root, entry);
  }
  const outputDir = path.join(targetDir, "base-colors");
  for (const [folder, mode, comment] of [
    [
      "values",
      "light",
      "Base color tokens resolved for the default Android theme.",
    ],
    [
      "values-night",
      "dark",
      "Base color tokens resolved for the Android night theme.",
    ],
  ]) {
    const folderDir = path.join(outputDir, folder);
    fs.mkdirSync(folderDir, { recursive: true });
    const lines = [
      '<?xml version="1.0" encoding="utf-8"?>',
      "<resources>",
      `    <!-- ${comment} Generated from android-base-variables.xml; names and values are not new design tokens. -->`,
      ...[...colors.entries()]
        .filter(([, value]) => value[mode])
        .map(
          ([name, value]) => `    <color name="${name}">${value[mode]}</color>`,
        ),
      "</resources>",
      "",
    ];
    fs.writeFileSync(path.join(folderDir, "colors.xml"), lines.join("\n"));
  }
}

function functionalColorTokens(mode) {
  const usageByIndex = [
    "文字",
    "点击",
    "基准色",
    "Variant",
    "禁用",
    "背景色",
    "背景色",
    "背景色",
  ];
  const scales = {
    light: {
      red: [
        "#A60000",
        "#E51717",
        "#FF3333",
        "#FF5959",
        "#FF333380",
        "#FF33334D",
        "#FF333326",
        "#FF33331A",
      ],
      orange: [
        "#994700",
        "#E56B00",
        "#FF850D",
        "#FF9933",
        "#FF850D80",
        "#FF850D4D",
        "#FF850D26",
        "#FF850D1A",
      ],
      green: [
        "#007A4B",
        "#009B61",
        "#02C376",
        "#2FD28D",
        "#78E3B4",
        "#B9F0D8",
        "#DDF8EC",
        "#F0FCF7",
      ],
      yellow: [
        "#8F6400",
        "#F2AA00",
        "#FFBF00",
        "#FFCC00",
        "#FFBF008C",
        "#FFBF0059",
        "#FFBF002E",
        "#FFBF001F",
      ],
      blue: [
        "#07388C",
        "#0C5BE5",
        "#0D72FF",
        "#1A94FF",
        "#0D72FF80",
        "#0D72FF4D",
        "#0D72FF26",
        "#0D72FF1A",
      ],
      teal: [
        "#006F73",
        "#00B8B8",
        "#00CCC5",
        "#2BD9D3",
        "#00CCC58C",
        "#00CCC559",
        "#00CCC52E",
        "#00CCC51F",
      ],
      purple: [
        "#6220A3",
        "#892DE5",
        "#9D47FF",
        "#A866FF",
        "#9D47FF80",
        "#9D47FF4D",
        "#9D47FF26",
        "#9D47FF1A",
      ],
      vividred: [
        "#9E1336",
        "#D91A4A",
        "#FA255A",
        "#FA5072",
        "#FA255A80",
        "#FA255A4D",
        "#FA255A26",
        "#FA255A1A",
      ],
      graphite: [
        "#525866",
        "#737C8F",
        "#8F9BB2",
        "#A4ACBF",
        "#8F9BB28C",
        "#8F9BB247",
        "#8F9BB233",
        "#8F9BB224",
      ],
    },
    dark: {
      red: [
        "#FF8C8C",
        "#FF5959",
        "#FF3333",
        "#E52222",
        "#FF333399",
        "#FF333359",
        "#FF33333D",
        "#FF333324",
      ],
      orange: [
        "#FFB566",
        "#FF9705",
        "#FF850D",
        "#F27500",
        "#FF850D99",
        "#F2750059",
        "#F275003D",
        "#F2750024",
      ],
      green: [
        "#8BEBC3",
        "#62E1AD",
        "#35D894",
        "#02C376",
        "#02965C",
        "#02633E",
        "#013D28",
        "#062017",
      ],
      yellow: [
        "#FFEC73",
        "#FFDD00",
        "#FFCC00",
        "#FABB00",
        "#FFCC00A6",
        "#FFCC0059",
        "#FFCC003D",
        "#FFCC0024",
      ],
      blue: [
        "#73C7FF",
        "#0099FF",
        "#0A85FF",
        "#0472E0",
        "#0A85FF99",
        "#0A85FF59",
        "#0A85FF3D",
        "#0A85FF24",
      ],
      teal: [
        "#70FAFA",
        "#2FEBDB",
        "#00D9D2",
        "#00BFBF",
        "#00D9D299",
        "#00D9D259",
        "#00D9D23D",
        "#00D9D224",
      ],
      purple: [
        "#CF99FF",
        "#BA6BFF",
        "#A852FF",
        "#903FE0",
        "#A852FF99",
        "#A852FF59",
        "#A852FF3D",
        "#A852FF24",
      ],
      vividred: [
        "#FF99AA",
        "#FF5983",
        "#FF3366",
        "#E52958",
        "#FF336699",
        "#FF336659",
        "#FF33663D",
        "#FF336624",
      ],
      graphite: [
        "#C8D7FA",
        "#ADBAD9",
        "#99A6BF",
        "#818DA6",
        "#99A6BF99",
        "#99A6BF59",
        "#99A6BF3D",
        "#99A6BF33",
      ],
    },
  };

  return Object.entries(scales[mode]).flatMap(([color, values]) =>
    values.map((value, index) => ({
      path: `functional/${color}-${8 - index}`,
      type: "color",
      value,
      description: `${mode} functional ${color}-${8 - index}; ${usageByIndex[index]}.`,
    })),
  );
}

function writePublicControlAndroidColors(targetDir, groups) {
  const pairs = [
    [
      "values",
      groups.publicControlLight,
      "Light public control color tokens.",
      "light-colors.xml",
    ],
    [
      "values-night",
      groups.publicControlDark,
      "Dark public control color tokens.",
      "dark-colors.xml",
    ],
  ];
  const downloadDir = path.join(targetDir, "public-control-colors");
  fs.mkdirSync(downloadDir, { recursive: true });
  for (const [folder, tokens, comment, downloadName] of pairs) {
    const target = path.join(targetDir, "public-control-colors", folder);
    fs.mkdirSync(target, { recursive: true });
    const xml = [
      '<?xml version="1.0" encoding="utf-8"?>',
      "<resources>",
      `    <!-- ${comment} Chinese descriptor text removed from token paths; original English token names preserved. -->`,
      ...tokens.map(
        (token) =>
          `    <color name="${token.androidName}">${token.androidValue}</color>`,
      ),
      "</resources>",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(target, "colors.xml"), xml);
    fs.writeFileSync(path.join(downloadDir, downloadName), xml);
  }
}

function writeAndroidResponsiveResources(targetDir, sourceTokens) {
  const responsiveDir = path.join(targetDir, "responsive");
  const modes = [
    ["values", sourceTokens.responsivePhone, "Phone responsive tokens."],
    [
      "values-sw600dp",
      sourceTokens.responsivePad,
      "Pad responsive tokens for Android sw600dp and above.",
    ],
  ];
  fs.mkdirSync(responsiveDir, { recursive: true });
  for (const [folder, tokens, comment] of modes) {
    const target = path.join(responsiveDir, folder);
    fs.mkdirSync(target, { recursive: true });
    const xml = [
      '<?xml version="1.0" encoding="utf-8"?>',
      "<resources>",
      `    <!-- ${comment} Use the same resource names; Android selects values by resource qualifier. -->`,
      ...responsiveDimens(tokens, folder === "values" ? "phone" : "pad").map(
        (token) =>
          `    <dimen name="${token.name}">${token.value}${token.unit}</dimen>`,
      ),
      "</resources>",
      "",
    ].join("\n");
    fs.writeFileSync(path.join(target, "dimens.xml"), xml);
  }
  fs.writeFileSync(
    path.join(responsiveDir, "README.md"),
    [
      "# Responsive Tokens",
      "",
      "Copy `values/dimens.xml` and `values-sw600dp/dimens.xml` into the Android project to let resource qualifiers choose Phone or Pad values automatically.",
      "",
      "- `font_size_list_secondary_phone` / `font_size_list_secondary_pad`: 12sp / 14sp",
      "- `font_size_list_primary_phone` / `font_size_list_primary_pad`: 16sp / 18sp",
      "- `height_list_item_phone` / `height_list_item_pad`: 26dp / 32dp",
      "- `spacing_list_item_padding_phone` / `spacing_list_item_padding_pad`: 8dp / 16dp",
      "- `spacing_app_item_padding_phone` / `spacing_app_item_padding_pad`: 8dp / 14dp",
      "- `spacing_app_grid_padding_phone` / `spacing_app_grid_padding_pad`: 4dp / 18dp",
      "- `spacing_app_group_padding_phone` / `spacing_app_group_padding_pad`: 14dp / 30dp",
      "- `spacing_screen_margin_phone` / `spacing_screen_margin_pad`: 16dp / 30dp",
      "- `spacing_list_item_gap_phone` / `spacing_list_item_gap_pad`: 8dp / 16dp",
      "",
    ].join("\n"),
  );
}

function responsiveDimens(input, mode) {
  const units = { font: "sp", "height-radius": "dp", spacing: "dp" };
  const names = {
    font: ["font_size_list_secondary", "font_size_list_primary"],
    "height-radius": ["height_list_item"],
    spacing: [
      "spacing_list_item_padding",
      "spacing_app_item_padding",
      "spacing_app_grid_padding",
      "spacing_app_group_padding",
      "spacing_screen_margin",
      "spacing_list_item_gap",
    ],
  };
  if (Array.isArray(input))
    return input.filter((token) => token.name.endsWith(`_${mode}`));
  return Object.entries(input).flatMap(([groupName, groupValue]) => {
    if (
      !groupValue ||
      typeof groupValue !== "object" ||
      groupName.startsWith("$")
    )
      return [];
    return Object.entries(groupValue)
      .filter(
        ([, token]) => token && typeof token === "object" && "$value" in token,
      )
      .map(([tokenName, token], index) => ({
        name: `${names[groupName]?.[index] || `responsive_${androidName(groupName)}_${androidName(tokenName)}`}_${mode}`,
        value: Number(token.$value),
        unit: units[groupName] || "dp",
      }));
  });
}

function androidName(value) {
  return String(value)
    .replace(/（auto）|\(auto\)/gi, " auto")
    .replace(/[\u3400-\u9FFF\uF900-\uFAFF]+/g, "")
    .trim()
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .toLowerCase();
}

function writeAndroidComponents(targetDir) {
  const componentDir = path.join(targetDir, "components");
  const drawableDir = path.join(targetDir, "drawable");
  const colorDir = path.join(targetDir, "color");
  fs.mkdirSync(componentDir, { recursive: true });
  fs.mkdirSync(drawableDir, { recursive: true });
  fs.mkdirSync(colorDir, { recursive: true });
  const colors = {
    "lenovo_button_primary_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/ui_basic_fill_button_white_2" />
    <item android:color="@color/on_accent_default" />
</selector>`,
    "lenovo_button_link_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/functional_blue_4" />
    <item android:state_pressed="true" android:color="@color/functional_blue_5" />
    <item android:color="@color/functional_blue_6" />
</selector>`,
    "lenovo_button_green_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/ui_basic_fill_button_white_2" />
    <item android:color="@color/on_accent_default" />
</selector>`,
    "lenovo_button_default_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/functional_green_4" />
    <item android:state_pressed="true" android:color="@color/functional_green_6" />
    <item android:color="@color/functional_green_6" />
</selector>`,
    "lenovo_button_blue_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/functional_blue_4" />
    <item android:state_pressed="true" android:color="@color/functional_blue_6" />
    <item android:color="@color/functional_blue_6" />
</selector>`,
    "lenovo_button_black_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/ui_basic_text_4" />
    <item android:state_pressed="true" android:color="@color/ui_basic_text_1" />
    <item android:color="@color/ui_basic_text_1" />
</selector>`,
    "lenovo_button_inverse_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/ui_basic_text_4" />
    <item android:state_pressed="true" android:color="@color/ui_basic_text_1" />
    <item android:color="@color/ui_basic_text_1" />
</selector>`,
    "lenovo_button_white_text.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/on_accent_default" />
    <item android:color="@color/on_accent_default" />
</selector>`,
  };
  const drawables = {
    "lenovo_button_primary_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/functional_green_6" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_primary_pressed_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/functional_green_7" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_primary_disabled_bg.xml": `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><shape><solid android:color="@color/ui_basic_bg_base_2" /><corners android:radius="@dimen/r_full" /></shape></item>
    <item><shape><solid android:color="@color/functional_green_4" /><corners android:radius="@dimen/r_full" /></shape></item>
</layer-list>`,
    "lenovo_button_primary_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_primary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_primary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_primary_bg" />
</selector>`,
    "lenovo_button_secondary_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_element_2" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_secondary_pressed_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_element_3" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_secondary_disabled_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_element_1" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_secondary_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_secondary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_secondary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_secondary_bg" />
</selector>`,
    "lenovo_button_ghost_green_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@android:color/transparent" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_ghost_green_pressed_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_element_3" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_ghost_green_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_ghost_green_pressed_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_ghost_green_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_ghost_green_bg" />
</selector>`,
    "lenovo_button_default_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_secondary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_secondary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_secondary_bg" />
</selector>`,
    "lenovo_button_green_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_primary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_primary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_primary_bg" />
</selector>`,
    "lenovo_button_blue_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_secondary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_secondary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_secondary_bg" />
</selector>`,
    "lenovo_button_black_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_secondary_disabled_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_secondary_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_secondary_bg" />
</selector>`,
    "lenovo_button_inverse_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_bg_base_3" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_inverse_pressed_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_bg_base_3" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_inverse_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_inverse_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_inverse_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_inverse_bg" />
</selector>`,
    "lenovo_button_white_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_button_white_1" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_white_pressed_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_button_white_2" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_white_selector.xml": `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:drawable="@drawable/lenovo_button_white_pressed_bg" />
    <item android:state_pressed="true" android:drawable="@drawable/lenovo_button_white_pressed_bg" />
    <item android:drawable="@drawable/lenovo_button_white_bg" />
</selector>`,
    "lenovo_button_icon_placeholder_s.xml": `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="12dp"
    android:height="12dp"
    android:viewportWidth="12"
    android:viewportHeight="12">
    <path
        android:fillColor="@android:color/transparent"
        android:strokeColor="@color/ui_basic_text_1"
        android:strokeWidth="1.5"
        android:pathData="M6,1.75 A4.25,4.25 0,1 0,6,10.25 A4.25,4.25 0,1 0,6,1.75" />
</vector>`,
    "lenovo_button_icon_placeholder_m.xml": `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:width="14dp"
    android:height="14dp"
    android:viewportWidth="14"
    android:viewportHeight="14">
    <path
        android:fillColor="@android:color/transparent"
        android:strokeColor="@color/ui_basic_text_1"
        android:strokeWidth="1.5"
    android:pathData="M7,1.75 A5.25,5.25 0,1 0,7,12.25 A5.25,5.25 0,1 0,7,1.75" />
</vector>`,
    "lenovo_button_progress_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_bg_base_1" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_progress_fill.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/functional_green_6" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_progress_fill_partial.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/functional_green_6" />
    <corners android:topLeftRadius="@dimen/r_full" android:topRightRadius="0dp" android:bottomRightRadius="0dp" android:bottomLeftRadius="@dimen/r_full" />
</shape>`,
    "lenovo_button_progress_white_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_button_white_1" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_button_progress_white_fill_partial.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_fill_button_white_1" />
    <corners android:topLeftRadius="@dimen/r_full" android:topRightRadius="0dp" android:bottomRightRadius="0dp" android:bottomLeftRadius="@dimen/r_full" />
</shape>`,
    "lenovo_button_floating_bg.xml": `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item>
        <shape android:shape="oval">
            <gradient android:angle="90" android:startColor="@color/ui_advanced_gradient_floating_overlay_s1" android:endColor="@color/ui_advanced_gradient_floating_overlay_s2" />
        </shape>
    </item>
    <item>
        <shape android:shape="oval">
            <stroke android:width="1dp" android:color="@color/ui_basic_line_4" />
        </shape>
    </item>
</layer-list>`,
    "lenovo_tabs_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_basic_bg_base_3" />
    <corners android:radius="@dimen/r_m1" />
</shape>`,
    "lenovo_list_item_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/ui_advanced_fill_list_item_card" />
    <corners android:radius="@dimen/r_s1" />
</shape>`,
    "lenovo_badge_count_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android">
    <solid android:color="@color/functional_red_6" />
    <corners android:radius="@dimen/r_full" />
</shape>`,
    "lenovo_badge_dot_bg.xml": `<shape xmlns:android="http://schemas.android.com/apk/res/android"
    android:shape="oval">
    <solid android:color="@color/functional_red_6" />
</shape>`,
  };
  const components = {
    "lenovo_button_primary_s.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoPrimaryButtonS"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m1"
    android:minWidth="@dimen/mw_button_m2"
    android:minHeight="@dimen/h_m1"
    android:paddingStart="@dimen/p_button_m1"
    android:paddingEnd="@dimen/p_button_m1"
    android:background="@drawable/lenovo_button_primary_selector"
    android:textSize="@dimen/size_button_12"
    android:textColor="@color/lenovo_button_primary_text" />`,
    "lenovo_button_primary_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoPrimaryButtonM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_primary_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_primary_text" />`,
    "lenovo_button_primary_l.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoPrimaryButtonL"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_l1"
    android:minWidth="@dimen/mw_button_l"
    android:minHeight="@dimen/h_l1"
    android:paddingStart="@dimen/p_button_l1"
    android:paddingEnd="@dimen/p_button_l1"
    android:background="@drawable/lenovo_button_primary_selector"
    android:textSize="@dimen/size_button_16"
    android:textColor="@color/lenovo_button_primary_text" />`,
    "lenovo_button_ghost_green_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonGhostGreenM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_ghost_green_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_default_text" />`,
    "lenovo_button_default_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonDefaultM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_default_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_default_text" />`,
    "lenovo_button_green_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonGreenM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_green_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_green_text" />`,
    "lenovo_button_blue_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonBlueM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_blue_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_blue_text" />`,
    "lenovo_button_black_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonBlackM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_black_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_black_text" />`,
    "lenovo_button_inverse_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonInverseM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_inverse_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_inverse_text" />`,
    "lenovo_button_white_m.xml": `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/lenovoButtonWhiteM"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m2"
    android:minWidth="@dimen/mw_button_m3"
    android:minHeight="@dimen/h_m2"
    android:paddingStart="@dimen/p_button_m2"
    android:paddingEnd="@dimen/p_button_m2"
    android:background="@drawable/lenovo_button_white_selector"
    android:textSize="@dimen/size_button_14"
    android:textColor="@color/lenovo_button_white_text" />`,
    "lenovo_tabs.xml": `<RadioGroup xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoTabs"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/h_m3"
    android:minHeight="@dimen/h_m3"
    android:padding="@dimen/size_8"
    android:orientation="horizontal"
    android:background="@drawable/lenovo_tabs_bg" />`,
    "lenovo_list_item.xml": `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoListItem"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:minHeight="@dimen/h_l3"
    android:padding="@dimen/p_list_item_3"
    android:background="@drawable/lenovo_list_item_bg"
    android:orientation="horizontal" />`,
    "lenovo_badge_dot.xml": `<View xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoBadgeDot"
    android:layout_width="@dimen/badge_dot_size"
    android:layout_height="@dimen/badge_dot_size"
    android:background="@drawable/lenovo_badge_dot_bg" />`,
    "lenovo_badge_count.xml": `<TextView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoBadge"
    android:layout_width="wrap_content"
    android:layout_height="@dimen/badge_height"
    android:minWidth="@dimen/badge_min_width"
    android:background="@drawable/lenovo_badge_count_bg"
    android:gravity="center"
    android:paddingStart="@dimen/p_list_item_1"
    android:paddingEnd="@dimen/p_list_item_1"
    android:text="1"
    android:textColor="@color/on_accent_default"
    android:textSize="@dimen/size_subtitle_12"
    android:fontFamily="@string/font_d_din_exp"
    android:textFontWeight="600" />`,
    "lenovo_badge_double.xml": `<TextView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoBadgeDouble"
    android:layout_width="@dimen/badge_width_double"
    android:layout_height="@dimen/badge_height"
    android:background="@drawable/lenovo_badge_count_bg"
    android:gravity="center"
    android:text="99"
    android:textColor="@color/on_accent_default"
    android:textSize="@dimen/size_subtitle_12"
    android:fontFamily="@string/font_d_din_exp"
    android:textFontWeight="600" />`,
    "lenovo_badge_wide.xml": `<TextView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoBadgeWide"
    android:layout_width="@dimen/badge_width_wide"
    android:layout_height="@dimen/badge_height"
    android:background="@drawable/lenovo_badge_count_bg"
    android:gravity="center"
    android:text="999"
    android:textColor="@color/on_accent_default"
    android:textSize="@dimen/size_subtitle_12"
    android:fontFamily="@string/font_d_din_exp"
    android:textFontWeight="600" />`,
    "lenovo_badge_more.xml": `<TextView xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/lenovoBadgeMore"
    android:layout_width="@dimen/badge_width_more"
    android:layout_height="@dimen/badge_height"
    android:background="@drawable/lenovo_badge_count_bg"
    android:gravity="center"
    android:text="•••"
    android:textColor="@color/on_accent_default"
    android:textSize="@dimen/size_subtitle_12"
    android:fontFamily="@string/font_d_din_exp"
    android:textFontWeight="600" />`,
  };

  const buttonStyles = [
    [
      "ghost_green",
      "GhostGreen",
      "@drawable/lenovo_button_ghost_green_selector",
      "@color/lenovo_button_default_text",
    ],
    [
      "default",
      "Default",
      "@drawable/lenovo_button_default_selector",
      "@color/lenovo_button_default_text",
    ],
    [
      "green",
      "Green",
      "@drawable/lenovo_button_green_selector",
      "@color/lenovo_button_green_text",
    ],
    [
      "blue",
      "Blue",
      "@drawable/lenovo_button_blue_selector",
      "@color/lenovo_button_blue_text",
    ],
    [
      "black",
      "Black",
      "@drawable/lenovo_button_black_selector",
      "@color/lenovo_button_black_text",
    ],
    [
      "inverse",
      "Inverse",
      "@drawable/lenovo_button_inverse_selector",
      "@color/lenovo_button_inverse_text",
    ],
    [
      "white",
      "White",
      "@drawable/lenovo_button_white_selector",
      "@color/lenovo_button_white_text",
    ],
  ];
  for (const [key, idSuffix, background, textColor] of buttonStyles) {
    components[`lenovo_button_${key}_text_s.xml`] = buttonTextXml({
      id: `lenovoButton${idSuffix}TextS`,
      height: "@dimen/h_m1",
      minWidth: "@dimen/mw_button_m2",
      padding: "@dimen/p_button_m1",
      textSize: "@dimen/size_button_12",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_text_m.xml`] = buttonTextXml({
      id: `lenovoButton${idSuffix}TextM`,
      height: "@dimen/h_m2",
      minWidth: "@dimen/mw_button_m3",
      padding: "@dimen/p_button_m2",
      textSize: "@dimen/size_button_14",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_text_l.xml`] = buttonTextXml({
      id: `lenovoButton${idSuffix}TextL`,
      height: "@dimen/h_l1",
      minWidth: "@dimen/mw_button_l",
      padding: "@dimen/p_button_l1",
      textSize: "@dimen/size_button_16",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_icon_text_s.xml`] = buttonIconTextXml({
      id: `lenovoButton${idSuffix}IconTextS`,
      height: "@dimen/h_m1",
      minWidth: "@dimen/mw_button_icon_text_s",
      padding: "@dimen/p_button_m1",
      textSize: "@dimen/size_button_12",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_icon_text_m.xml`] = buttonIconTextXml({
      id: `lenovoButton${idSuffix}IconTextM`,
      height: "@dimen/h_m2",
      minWidth: "@dimen/mw_button_icon_text_m",
      padding: "@dimen/p_button_m2",
      textSize: "@dimen/size_button_14",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_icon_s.xml`] = buttonIconXml({
      id: `lenovoButton${idSuffix}IconS`,
      size: "@dimen/h_m1",
      background,
      textColor,
    });
    components[`lenovo_button_${key}_icon_m.xml`] = buttonIconXml({
      id: `lenovoButton${idSuffix}IconM`,
      size: "@dimen/h_m2",
      background,
      textColor,
    });
  }
  Object.assign(components, {
    "lenovo_button_link_s.xml": buttonLinkXml({
      id: "lenovoButtonLinkS",
      width: "@dimen/width_button_link_s",
      textSize: "@dimen/size_button_14",
      chevron: false,
    }),
    "lenovo_button_link_s_chevron.xml": buttonLinkXml({
      id: "lenovoButtonLinkSChevron",
      width: "@dimen/width_button_link_s_chevron",
      textSize: "@dimen/size_button_14",
      chevron: true,
    }),
    "lenovo_button_link_m.xml": buttonLinkXml({
      id: "lenovoButtonLinkM",
      width: "@dimen/width_button_link_m",
      textSize: "@dimen/size_button_16",
      chevron: false,
    }),
    "lenovo_button_link_m_chevron.xml": buttonLinkXml({
      id: "lenovoButtonLinkMChevron",
      width: "@dimen/width_button_link_m_chevron",
      textSize: "@dimen/size_button_16",
      chevron: true,
    }),
    "lenovo_button_progress_default_0.xml": buttonProgressXml({
      id: "lenovoButtonProgressDefault0",
      text: "0%",
      foregroundWidth: "0dp",
      background: "@drawable/lenovo_button_progress_bg",
      foreground: "@drawable/lenovo_button_progress_fill",
      textColor: "@color/functional_green_6",
    }),
    "lenovo_button_progress_default_50.xml": buttonProgressXml({
      id: "lenovoButtonProgressDefault50",
      text: "50%",
      foregroundWidth: "@dimen/width_button_progress_half",
      textOffset: "@dimen/width_button_progress_text_offset_half",
      background: "@drawable/lenovo_button_progress_bg",
      foreground: "@drawable/lenovo_button_progress_fill_partial",
      textColor: "@color/functional_green_6",
      filledTextColor: "@color/on_accent_default",
    }),
    "lenovo_button_progress_default_100.xml": buttonProgressXml({
      id: "lenovoButtonProgressDefault100",
      text: "100%",
      foregroundWidth: "@dimen/width_button_progress",
      background: "@drawable/lenovo_button_progress_fill",
      foreground: "@drawable/lenovo_button_progress_fill",
      textColor: "@color/on_accent_default",
    }),
    "lenovo_button_progress_white_0.xml": buttonProgressXml({
      id: "lenovoButtonProgressWhite0",
      text: "0%",
      foregroundWidth: "0dp",
      background: "@drawable/lenovo_button_progress_white_bg",
      foreground: "@drawable/lenovo_button_progress_white_bg",
      textColor: "@color/on_accent_default",
    }),
    "lenovo_button_progress_white_50.xml": buttonProgressXml({
      id: "lenovoButtonProgressWhite50",
      text: "50%",
      foregroundWidth: "@dimen/width_button_progress_half",
      textOffset: "@dimen/width_button_progress_text_offset_half",
      background: "@drawable/lenovo_button_progress_white_bg",
      foreground: "@drawable/lenovo_button_progress_white_fill_partial",
      textColor: "@color/on_accent_default",
    }),
    "lenovo_button_progress_white_100.xml": buttonProgressXml({
      id: "lenovoButtonProgressWhite100",
      text: "100%",
      foregroundWidth: "@dimen/width_button_progress",
      background: "@drawable/lenovo_button_progress_white_bg",
      foreground: "@drawable/lenovo_button_progress_white_bg",
      textColor: "@color/on_accent_default",
    }),
    "lenovo_button_floating.xml": buttonFloatingXml({
      id: "lenovoButtonFloating",
      tint: "@color/ui_basic_text_1",
      enabled: true,
    }),
    "lenovo_button_floating_pressed.xml": buttonFloatingXml({
      id: "lenovoButtonFloatingPressed",
      tint: "@color/ui_basic_text_2",
      enabled: true,
    }),
    "lenovo_button_floating_disabled.xml": buttonFloatingXml({
      id: "lenovoButtonFloatingDisabled",
      tint: "@color/ui_basic_text_4",
      enabled: false,
    }),
  });

  // Button text weight is size-based: S/M use Regular, while only L uses Bold.
  for (const [filename, source] of Object.entries(components)) {
    if (
      !filename.startsWith("lenovo_button_") ||
      filename.includes("progress") ||
      filename.includes("floating")
    )
      continue;
    const style = filename.endsWith("_l.xml")
      ? "@style/Type.Button3.Bold"
      : filename.includes("link_")
        ? "@style/Type.Button2.Regular"
        : filename.endsWith("_m.xml")
          ? "@style/Type.Button2.Regular"
          : "@style/Type.Button1.Regular";
    components[filename] = source.replace(
      /style="@style\/Type\.Button\d+\.(?:Regular|Bold)"/,
      `style="${style}"`,
    );
  }

  for (const [filename, source] of Object.entries(drawables)) {
    fs.writeFileSync(path.join(drawableDir, filename), `${source}\n`);
  }

  for (const [filename, source] of Object.entries(colors)) {
    fs.writeFileSync(path.join(colorDir, filename), `${source}\n`);
  }

  for (const [filename, source] of Object.entries(components)) {
    fs.writeFileSync(path.join(componentDir, filename), `${source}\n`);
  }
}

function buttonTextXml({
  id,
  height,
  minWidth,
  padding,
  textSize,
  background,
  textColor,
}) {
  return `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/${id}"
    android:layout_width="wrap_content"
    android:layout_height="${height}"
    android:minWidth="${minWidth}"
    android:minHeight="${height}"
    android:paddingStart="${padding}"
    android:paddingEnd="${padding}"
    android:background="${background}"
    android:text="Button"
    android:textSize="${textSize}"
    android:textColor="${textColor}" />`;
}

function buttonIconTextXml({
  id,
  height,
  minWidth,
  padding,
  textSize,
  background,
  textColor,
}) {
  const iconPlaceholder =
    textSize === "@dimen/size_button_12"
      ? "@drawable/lenovo_button_icon_placeholder_s"
      : "@drawable/lenovo_button_icon_placeholder_m";
  return `<Button xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/${id}"
    android:layout_width="wrap_content"
    android:layout_height="${height}"
    android:minWidth="${minWidth}"
    android:minHeight="${height}"
    android:paddingStart="${padding}"
    android:paddingEnd="${padding}"
    android:background="${background}"
    android:drawableStart="${iconPlaceholder}"
    android:drawablePadding="@dimen/p_list_item_1"
    android:drawableTint="${textColor}"
    android:text="Button"
    android:textSize="${textSize}"
    android:textColor="${textColor}" />`;
}

function buttonIconXml({ id, size, background, textColor }) {
  const iconPlaceholder =
    size === "@dimen/h_m1"
      ? "@drawable/lenovo_button_icon_placeholder_s"
      : "@drawable/lenovo_button_icon_placeholder_m";
  return `<ImageButton xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${id}"
    android:layout_width="${size}"
    android:layout_height="${size}"
    android:minWidth="${size}"
    android:minHeight="${size}"
    android:padding="0dp"
    android:background="${background}"
    android:src="${iconPlaceholder}"
    android:tint="${textColor}"
    android:contentDescription="@string/button_icon" />`;
}

function buttonLinkXml({ id, width, textSize, chevron }) {
  return `<TextView xmlns:android="http://schemas.android.com/apk/res/android"
    style="@style/Type.Button2.Regular"
    android:id="@+id/${id}"
    android:layout_width="${width}"
    android:layout_height="24dp"
    android:gravity="center"
    android:text="${chevron ? "Button Link ›" : "Button Link"}"
    android:textSize="${textSize}"
    android:textColor="@color/lenovo_button_link_text" />`;
}

function buttonProgressXml({
  id,
  text,
  foregroundWidth,
  textOffset = "0dp",
  background,
  foreground,
  textColor,
  filledTextColor = textColor,
}) {
  return `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${id}"
    android:layout_width="@dimen/width_button_progress"
    android:layout_height="@dimen/height_button_progress"
    android:background="${background}">
    <View
        android:layout_width="${foregroundWidth}"
        android:layout_height="@dimen/height_button_progress"
        android:background="${foreground}" />
    <TextView
        style="@style/Type.Button3.Bold"
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:gravity="center"
        android:text="${text}"
        android:textSize="@dimen/size_button_16"
        android:textColor="${textColor}" />
    <FrameLayout
        android:layout_width="${foregroundWidth}"
        android:layout_height="match_parent"
        android:clipChildren="true">
        <TextView
            style="@style/Type.Button3.Bold"
            android:layout_width="@dimen/width_button_progress"
            android:layout_height="match_parent"
            android:gravity="center"
            android:text="${text}"
            android:textSize="@dimen/size_button_16"
            android:textColor="${filledTextColor}"
            android:translationX="${textOffset}" />
    </FrameLayout>
</FrameLayout>`;
}

function buttonFloatingXml({ id, tint, enabled }) {
  return `<ImageButton xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${id}"
    android:layout_width="@dimen/size_40"
    android:layout_height="@dimen/size_40"
    android:minWidth="@dimen/size_40"
    android:minHeight="@dimen/size_40"
    android:padding="0dp"
    android:enabled="${enabled}"
    android:background="@drawable/lenovo_button_floating_bg"
    android:src="@drawable/lenovo_button_icon_placeholder_m"
    android:tint="${tint}"
    android:contentDescription="@string/button_icon"
    android:elevation="6dp" />`;
}

async function writeComponentDelivery(siteRoot, androidDir) {
  const specsDir = path.join(siteRoot, "generated", "specs");
  const previewsDir = path.join(siteRoot, "generated", "previews");
  const packagesDir = path.join(siteRoot, "generated", "packages");
  // 先重建 List 交互 Demo（与内容区 #list 共用同一份 React 组件），
  // 再让下面的子包把它的产物复制进各自的 demo/ 目录。
  execFileSync("node", [path.join(siteRoot, "scripts", "build-list-demo.mjs")], {
    stdio: "inherit",
  });
  // 卡片组下载包同样直接预渲染内容区母版，避免维护第二份卡片 HTML/CSS。
  execFileSync(
    "node",
    [path.join(siteRoot, "scripts", "build-card-groups-demo.mjs")],
    { stdio: "inherit" },
  );
  fs.rmSync(specsDir, { recursive: true, force: true });
  fs.rmSync(previewsDir, { recursive: true, force: true });
  fs.rmSync(packagesDir, { recursive: true, force: true });
  fs.mkdirSync(specsDir, { recursive: true });
  fs.mkdirSync(packagesDir, { recursive: true });

  const badgeSpec = {
    id: "badge",
    name: "Badge",
    cnName: "徽章",
    platform: ["Android Phone", "Android Pad"],
    source: {
      figma:
        "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1109-159354",
      nodeId: "1109:159354",
    },
    description: "用于通知用户功能更新及其他需要关注的信息。",
    variants: [
      {
        name: "简单",
        width: 8,
        height: 8,
        resource: "@layout/lenovo_badge_dot",
      },
      {
        name: "单数",
        width: 18,
        height: 18,
        resource: "@layout/lenovo_badge_count",
      },
      {
        name: "双数",
        width: 22,
        height: 18,
        resource: "@layout/lenovo_badge_double",
      },
      {
        name: "3位数",
        width: 29,
        height: 18,
        resource: "@layout/lenovo_badge_wide",
      },
      {
        name: "4位数以上",
        width: 29,
        height: 18,
        resource: "@layout/lenovo_badge_wide",
      },
      {
        name: "更多",
        width: 21,
        height: 18,
        resource: "@layout/lenovo_badge_more",
      },
    ],
    rules: [
      "超过 9999 显示 1w+。",
      "Badge numeric text uses Figma font/D-DIN Exp, size/subtitle/12, weight/bold.",
      "业务代码优先引用 XML 资源，不直接写死颜色、字号和圆角。",
    ],
    tokens: {
      colors: ["@color/functional_red_6", "@color/on_accent_default"],
      dimensions: [
        "@dimen/badge_dot_size",
        "@dimen/badge_height",
        "@dimen/badge_min_width",
        "@dimen/badge_width_single",
        "@dimen/badge_width_double",
        "@dimen/badge_width_wide",
        "@dimen/badge_width_more",
        "@dimen/p_list_item_1",
        "@dimen/r_full",
      ],
      typography: [
        "@string/font_d_din_exp",
        "@dimen/size_subtitle_12",
        "@string/weight_bold",
      ],
    },
    figmaMapping: {
      typography: {
        "font/D-DIN Exp": "@string/font_d_din_exp",
        "size/subtitle/12": "@dimen/size_subtitle_12",
        "weight/bold": "@string/weight_bold",
      },
      colors: {
        "functional/red/6": "@color/functional_red_6",
        "on-accent-default": "@color/on_accent_default",
      },
      dimensions: {
        "简单 8x8": "@dimen/badge_dot_size",
        "高度 18": "@dimen/badge_height",
        "Min width 16": "@dimen/badge_min_width",
        "单数宽度 18": "@dimen/badge_width_single",
        "双数宽度 22": "@dimen/badge_width_double",
        "3位数/4位数宽度 29": "@dimen/badge_width_wide",
        "更多宽度 21": "@dimen/badge_width_more",
        "p-list-item-1": "@dimen/p_list_item_1",
        "r-full": "@dimen/r_full",
      },
    },
    android: {
      baseVariables: "tokens/code.xml",
      baseColorResources: [
        "android/base-colors/values/colors.xml",
        "android/base-colors/values-night/colors.xml",
      ],
      components: [
        "android/components/lenovo_badge_dot.xml",
        "android/components/lenovo_badge_count.xml",
        "android/components/lenovo_badge_double.xml",
        "android/components/lenovo_badge_wide.xml",
        "android/components/lenovo_badge_more.xml",
      ],
      drawables: [
        "android/drawable/lenovo_badge_dot_bg.xml",
        "android/drawable/lenovo_badge_count_bg.xml",
      ],
    },
    demo: {
      entry: "demo/index.html",
      themeStyles: "demo/tokens.css",
      modes: ["light-phone", "light-pad", "dark-phone", "dark-pad"],
    },
    implementationGuide: "IMPLEMENTATION.md",
  };

  const specFile = path.join(specsDir, "badge.spec.json");
  badgeSpec.globalVariableContract = {
    rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
    source: "tokens/variables/latest/*.xml",
    requireExactBaseVariableSet: true,
    allowComponentReferencesOnly: true,
    rejectLocalTokenDefinitions: true,
  };
  fs.writeFileSync(specFile, `${JSON.stringify(badgeSpec, null, 2)}\n`);

  const packageRoot = path.join(packagesDir, "badge");
  fs.mkdirSync(path.join(packageRoot, "android", "components"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "android", "drawable"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "android", "responsive"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "android", "base-colors"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "tokens"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "demo"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "references"), { recursive: true });

  fs.copyFileSync(
    path.join(androidDir, "code.xml"),
    path.join(packageRoot, "tokens", "code.xml"),
  );
  writeComponentResourceSubset(androidDir, packageRoot, badgeSpec);
  fs.copyFileSync(specFile, path.join(packageRoot, "spec.json"));
  fs.copyFileSync(
    path.join(outDir, "tokens.css"),
    path.join(packageRoot, "demo", "tokens.css"),
  );
  fs.writeFileSync(
    path.join(packageRoot, "demo", "index.html"),
    componentDemoHtml(badgeSpec),
  );
  fs.writeFileSync(
    path.join(packageRoot, "IMPLEMENTATION.md"),
    componentImplementationGuide(badgeSpec),
  );
  fs.writeFileSync(path.join(packageRoot, "README.md"), badgeReadme());

  for (const file of [
    "lenovo_badge_dot.xml",
    "lenovo_badge_count.xml",
    "lenovo_badge_double.xml",
    "lenovo_badge_wide.xml",
    "lenovo_badge_more.xml",
  ]) {
    fs.copyFileSync(
      path.join(androidDir, "components", file),
      path.join(packageRoot, "android", "components", file),
    );
  }
  for (const file of ["lenovo_badge_dot_bg.xml", "lenovo_badge_count_bg.xml"]) {
    fs.copyFileSync(
      path.join(androidDir, "drawable", file),
      path.join(packageRoot, "android", "drawable", file),
    );
  }
  writeResponsiveResourceSubset(androidDir, packageRoot, badgeSpec);
  writePackageGovernanceFiles(packageRoot, badgeSpec, badgeSpec);

  writeZipPackage(packagesDir, "badge");

  const buttonStyleKeys = [
    "ghost_green",
    "default",
    "green",
    "blue",
    "black",
    "inverse",
    "white",
  ];
  const buttonStyleComponents = buttonStyleKeys.flatMap((key) => [
    `lenovo_button_${key}_text_s.xml`,
    `lenovo_button_${key}_text_m.xml`,
    `lenovo_button_${key}_text_l.xml`,
    `lenovo_button_${key}_icon_text_s.xml`,
    `lenovo_button_${key}_icon_text_m.xml`,
    `lenovo_button_${key}_icon_s.xml`,
    `lenovo_button_${key}_icon_m.xml`,
  ]);
  const buttonExtraComponents = [
    "lenovo_button_link_s.xml",
    "lenovo_button_link_s_chevron.xml",
    "lenovo_button_link_m.xml",
    "lenovo_button_link_m_chevron.xml",
    "lenovo_button_progress_default_0.xml",
    "lenovo_button_progress_default_50.xml",
    "lenovo_button_progress_default_100.xml",
    "lenovo_button_progress_white_0.xml",
    "lenovo_button_progress_white_50.xml",
    "lenovo_button_progress_white_100.xml",
    "lenovo_button_floating.xml",
    "lenovo_button_floating_pressed.xml",
    "lenovo_button_floating_disabled.xml",
  ];

  const componentPackages = [
    {
      id: "button",
      name: "Button",
      cnName: "按钮",
      description: "承载主动作、次动作和文本动作。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=815-78986",
        states:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-120423",
        pressed:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-120226",
        disabled:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-120234",
        progress:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=775-116724",
        nodeId: "815:78986",
        statesNodeId: "1191:120423",
        pressedNodeId: "1191:120226",
        disabledNodeId: "1191:120234",
        progressNodeId: "775:116724",
        floatingNodeId: "821:124891",
        voiceIconNodeId: "7426:126035",
        linkNodeId: "822:125378",
      },
      variants: [
        {
          name: "Text S",
          width: 54,
          height: 26,
          resource: "@layout/lenovo_button_green_text_s",
        },
        {
          name: "Text M",
          width: 66,
          height: 32,
          resource: "@layout/lenovo_button_green_text_m",
        },
        {
          name: "Text L",
          width: 150,
          height: 48,
          resource: "@layout/lenovo_button_green_text_l",
        },
        {
          name: "Icon + Text S",
          width: 67,
          height: 26,
          resource: "@layout/lenovo_button_green_icon_text_s",
        },
        {
          name: "Icon + Text M",
          width: 87,
          height: 32,
          resource: "@layout/lenovo_button_green_icon_text_m",
        },
        {
          name: "Icon S",
          width: 26,
          height: 26,
          resource: "@layout/lenovo_button_green_icon_s",
        },
        {
          name: "Icon M",
          width: 32,
          height: 32,
          resource: "@layout/lenovo_button_green_icon_m",
        },
        {
          name: "ButtonLink S",
          width: 86,
          height: 24,
          resource: "@layout/lenovo_button_link_s",
        },
        {
          name: "ButtonLink S chevron",
          width: 98,
          height: 24,
          resource: "@layout/lenovo_button_link_s_chevron",
        },
        {
          name: "ButtonLink M",
          width: 97,
          height: 24,
          resource: "@layout/lenovo_button_link_m",
        },
        {
          name: "ButtonLink M chevron",
          width: 111,
          height: 24,
          resource: "@layout/lenovo_button_link_m_chevron",
        },
        {
          name: "ProgressButton",
          width: 320,
          height: 48,
          resource: "@layout/lenovo_button_progress_default_50",
        },
        {
          name: "ButtonFloating",
          width: 40,
          height: 40,
          resource: "@layout/lenovo_button_floating",
        },
        {
          name: "style/ghost-green",
          resource: "@layout/lenovo_button_ghost_green_m",
        },
        { name: "style/default", resource: "@layout/lenovo_button_default_m" },
        { name: "style/green", resource: "@layout/lenovo_button_green_m" },
        { name: "style/blue", resource: "@layout/lenovo_button_blue_m" },
        { name: "style/black", resource: "@layout/lenovo_button_black_m" },
        { name: "style/inverse", resource: "@layout/lenovo_button_inverse_m" },
        { name: "style/white", resource: "@layout/lenovo_button_white_m" },
        {
          name: "pressed",
          resource: "@drawable/lenovo_button_primary_pressed_bg",
        },
        {
          name: "disabled",
          resource: "@drawable/lenovo_button_primary_disabled_bg",
        },
      ],
      rules: [
        "Button 组件包含 7 种样式：ghost-green/default/green/blue/black/inverse/white。",
        "每种样式包含文本、图标+文本、纯图标三类形态。",
        "Button 基础字重严格按尺寸映射：S 使用 Type.Button1.Regular，M 使用 Type.Button2.Regular，只有 L 使用 Type.Button3.Bold；ButtonLink S/M 使用对应 Button1/Button2 Regular；ProgressButton 使用 Type.Button3.Bold。",
        "Pressed 使用 Figma States/Pressed 节点对应的基础变量：element_3、functional_green_7、functional_blue_7、button_white_2。",
        "Disabled 没有按压态，使用 Figma States/Disabled 节点对应的基础变量：element_1、functional_green_4、functional_blue_4、ui_basic_text_4、button_white_2；绿色实底禁用按钮的文字固定取 button_white_2。",
        "ButtonLink、ProgressButton、ButtonFloating 是 Button 模块的独立组件集。",
        "搜索语音入口复用 ButtonFloating 40 x 40dp 容器，ic_voice_outline.svg 显示为 26 x 26dp（Figma 7426:126035）；使用现有 size_26 / size_40、r_full 与浮动填充、描边、阴影 token。",
        "搜索页语音按钮只在空输入时显示；有文本时同一槽位切为搜索按钮，清空后恢复语音。最右侧独立关闭不随输入变化，统一退出搜索；本轮仅展示语音入口，不实现录音或识别。",
        "ProgressButton 必须使用底层绿色百分比文字 + 上层白色百分比文字的双层结构；上层为全宽文字放入进度宽度容器并开启 clipChildren，禁止将文字在进度填充内部重新居中。",
        "ProgressButton 文本使用 Type.Button3.Bold：16sp、Bold、22sp 行高；50% 使用 @dimen/width_button_progress_text_offset_half 保持两份文字像素重合。",
        "按钮圆角必须引用 @dimen/r_full。",
        "尺寸、圆角、字体必须引用 code.xml 中的资源。",
      ],
      tokens: {
        colors: [
          "@color/functional_green_6",
          "@color/functional_green_7",
          "@color/functional_green_4",
          "@color/functional_blue_6",
          "@color/functional_blue_5",
          "@color/functional_blue_7",
          "@color/functional_blue_4",
          "@color/on_accent_default",
          "@color/ui_basic_fill_button_white_2",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_4",
          "@color/ui_basic_fill_element_1",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_element_3",
          "@color/ui_basic_fill_button_white_1",
          "@color/ui_basic_fill_button_white_2",
          "@color/ui_basic_bg_base_1",
          "@color/ui_basic_bg_base_3",
        ],
        dimensions: [
          "@dimen/h_m1",
          "@dimen/h_m2",
          "@dimen/h_l1",
          "@dimen/mw_button_m2",
          "@dimen/mw_button_m3",
          "@dimen/mw_button_icon_text_s",
          "@dimen/mw_button_icon_text_m",
          "@dimen/mw_button_l",
          "@dimen/h_m1",
          "@dimen/h_m2",
          "@dimen/width_button_link_s",
          "@dimen/width_button_link_s_chevron",
          "@dimen/width_button_link_m",
          "@dimen/width_button_link_m_chevron",
          "@dimen/width_button_progress",
          "@dimen/width_button_progress_half",
          "@dimen/width_button_progress_text_offset_half",
          "@dimen/height_button_progress",
          "@dimen/size_26",
          "@dimen/size_40",
          "@dimen/p_button_m1",
          "@dimen/p_button_m2",
          "@dimen/p_button_l1",
          "@dimen/r_full",
        ],
        typography: [
          "@style/Type.Button1.Regular",
          "@style/Type.Button2.Regular",
          "@style/Type.Button3.Bold",
        ],
      },
      figmaMapping: {
        layout: {
          "Text S 54x26": "@dimen/mw_button_m2 + @dimen/h_m1",
          "Text M 66x32": "@dimen/mw_button_m3 + @dimen/h_m2",
          "Text L 150x48": "@dimen/mw_button_l + @dimen/h_l1",
          "Icon + Text S 67x26": "@dimen/mw_button_icon_text_s + @dimen/h_m1",
          "Icon + Text M 87x32": "@dimen/mw_button_icon_text_m + @dimen/h_m2",
          "Icon S 26x26": "@dimen/h_m1",
          "Icon M 32x32": "@dimen/h_m2",
          ButtonLink: "@dimen/width_button_link_* + 24dp",
          ProgressButton:
            "@dimen/width_button_progress + @dimen/height_button_progress",
          ButtonFloating: "@dimen/size_40",
          "ButtonFloating voice icon": "@dimen/size_26",
          "r-full": "@dimen/r_full",
        },
        colors: {
          "pressed/overlay": "@color/ui_basic_fill_element_3",
          "pressed/green": "@color/functional_green_7",
          "pressed/link": "@color/functional_blue_5",
          "disabled/overlay": "@color/ui_basic_fill_element_1",
          "disabled/green": "@color/functional_green_4",
          "disabled/blue": "@color/functional_blue_4",
          "disabled/black": "@color/ui_basic_text_4",
          "progress/default-bg": "@color/ui_basic_bg_base_1",
          "progress/default-fill": "@color/functional_green_6",
          "progress/white": "@color/ui_basic_fill_button_white_1",
          "floating/default": "@color/ui_basic_text_1",
          "floating/pressed": "@color/ui_basic_text_2",
          "floating/disabled": "@color/ui_basic_text_4",
          "floating/overlay-start":
            "@color/ui_advanced_gradient_floating_overlay_s1",
          "floating/overlay-end":
            "@color/ui_advanced_gradient_floating_overlay_s2",
          "floating/line": "@color/ui_basic_line_4",
        },
        typography: {
          "font/button/12": "@dimen/size_button_12",
          "font/button/14": "@dimen/size_button_14",
          "font/button/16": "@dimen/size_button_16",
          "weight/regular": "@string/weight_regular",
          "weight/bold": "@string/weight_bold",
          "Type.Button1.Regular": "@style/Type.Button1.Regular",
          "Type.Button2.Regular": "@style/Type.Button2.Regular",
          "Type.Button3.Bold": "@style/Type.Button3.Bold",
        },
      },
      components: [
        "lenovo_button_primary_s.xml",
        "lenovo_button_primary_m.xml",
        "lenovo_button_primary_l.xml",
        ...buttonStyleComponents,
        ...buttonExtraComponents,
      ],
      drawables: [
        "lenovo_button_primary_bg.xml",
        "lenovo_button_primary_pressed_bg.xml",
        "lenovo_button_primary_disabled_bg.xml",
        "lenovo_button_primary_selector.xml",
        "lenovo_button_secondary_bg.xml",
        "lenovo_button_secondary_pressed_bg.xml",
        "lenovo_button_secondary_disabled_bg.xml",
        "lenovo_button_secondary_selector.xml",
        "lenovo_button_ghost_green_bg.xml",
        "lenovo_button_ghost_green_pressed_bg.xml",
        "lenovo_button_ghost_green_selector.xml",
        "lenovo_button_default_selector.xml",
        "lenovo_button_green_selector.xml",
        "lenovo_button_blue_selector.xml",
        "lenovo_button_black_selector.xml",
        "lenovo_button_inverse_bg.xml",
        "lenovo_button_inverse_pressed_bg.xml",
        "lenovo_button_inverse_selector.xml",
        "lenovo_button_white_bg.xml",
        "lenovo_button_white_pressed_bg.xml",
        "lenovo_button_white_selector.xml",
        "lenovo_button_icon_placeholder_s.xml",
        "lenovo_button_icon_placeholder_m.xml",
        "lenovo_button_progress_bg.xml",
        "lenovo_button_progress_fill.xml",
        "lenovo_button_progress_fill_partial.xml",
        "lenovo_button_progress_white_bg.xml",
        "lenovo_button_progress_white_fill_partial.xml",
        "lenovo_button_floating_bg.xml",
      ],
      iconFiles: ["ic_voice_outline.svg"],
      colorFiles: [
        "lenovo_button_primary_text.xml",
        "lenovo_button_link_text.xml",
        "lenovo_button_green_text.xml",
        "lenovo_button_default_text.xml",
        "lenovo_button_blue_text.xml",
        "lenovo_button_black_text.xml",
        "lenovo_button_inverse_text.xml",
        "lenovo_button_white_text.xml",
      ],
    },
    {
      id: "tabs",
      name: "Tabs",
      cnName: "标签页",
      description: "用于同层内容切换，保持紧凑清晰。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145554",
        nodeId: "1293:145554",
        textTab4: "214:5707",
        textTab5: "876:162830",
        textTabImage: "876:163382",
        segmentedTab2: "882:175441",
        segmentedTab3: "948:192157",
        segmentedTab4: "948:192163",
        chipsTabM: "238:23132",
        chipsTabS: "931:184746",
      },
      variants: [
        {
          name: "Text Tab / 4",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_4",
        },
        {
          name: "Text Tab / 5",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_5",
        },
        {
          name: "Text Tab / 5+ Scroll",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_scroll",
        },
        {
          name: "Text Tab / Image",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_image",
        },
        {
          name: "Segmented Tab / 2",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_2",
        },
        {
          name: "Segmented Tab / 3",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_3",
        },
        {
          name: "Segmented Tab / 4",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_4",
        },
        {
          name: "Chips Tab M",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_chips_m",
        },
        {
          name: "Chips Tab S Responsive（组件内展开 / 收起）",
          width: 272,
          height: "42 / 76",
          resource: "@layout/lenovo_tabs_chips_s",
        },
      ],
      rules: [
        "Text Tab 使用 32dp 高度、r-full 圆角和 8dp 上下容器内距；选中项为 text/1 + weight/bold，未选中项为 text/2 + weight/regular。",
        "Text Tab 5 项以内（含 5 项）水平平均分布；超过 5 项使用 HorizontalScrollView 横向侧滑，不压缩或换行。",
        "Text Tab 不提供 pressed 效果；图片 Tab 点击后只放大图片内容，不能增加 pressed 背景。",
        "Text Tab Phone 使用 16sp/22sp，Pad 使用响应式 font_size_list_primary_pad（18sp/22sp）；Tabs 1/Chips S 使用响应式 list-secondary。",
        "图片 Tab 的装饰图必须使用交付包内的 Figma 资源，不得用占位符替代。",
        "Segmented Tab 使用 4dp 分组间距和 4dp 内层间距，选中项使用 ui-basic/fill/button-white-tabs/3，未选中项使用 ui-basic/text/3。",
        "Chips Tab M 和 Chips Tab S 必须提供 hover 状态；hover 使用基础填充变量，不增加 pressed 效果。",
        "Chips Tab M 和 Chips Tab S 的按钮间距固定为 8dp，使用基础变量 size_8；Phone / Pad 均不使用响应式 gap 变量，间距不随适配变化。",
        "Chips Tab S 响应变量：Phone 为 list-secondary 12sp、height-list-item 26dp、按钮容器 34×26dp、图标底 26dp、箭头 16dp；Pad 为 14sp、32dp、按钮容器 40×32dp、图标底 32dp、箭头 20dp。展开与收起必须在同一个组件按钮上点击切换，不得单独展示状态；外层展开/收起组件圆角固定为 0，内部 IconWhithBg 与箭头 icon 的自身形态保持不变；复用 Button 815:78986 的 IconWhithBg 结构，收起态使用 ic-chevron-down-outline，展开态使用 ic-chevron-up-outline，容器背景 ui-basic/bg/base-1。",
        "作为一级页面二级导航的 Text Tab：位于搜索 / 标题栏正下方；不超过 5 项（含 5 项）平均分布，超过 5 项时横向滚动，不压缩、不换行；字号使用 responsive/font_size/list_primary，Phone 16sp、Pad 18sp。",
        "所有选中交互都必须保持 Light / Dark 语义变量成对切换，Phone / Pad 通过响应式资源适配。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_1",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_element_3",
          "@color/ui_basic_fill_button_white_tabs_3",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/functional_green_6",
          "@color/on_accent_default",
        ],
        dimensions: [
          "@dimen/h_m1",
          "@dimen/h_m2",
          "@dimen/h_m3",
          "@dimen/mw_button_m2",
          "@dimen/p_button_m2",
          "@dimen/size_8",
          "@dimen/size_16",
          "@dimen/size_22",
          "@dimen/size_26",
          "@dimen/font_size_list_secondary_phone",
          "@dimen/font_size_list_secondary_pad",
          "@dimen/height_list_item_phone",
          "@dimen/height_list_item_pad",
          "@dimen/spacing_list_item_padding_phone",
          "@dimen/spacing_list_item_padding_pad",
          "@dimen/font_size_list_primary_phone",
          "@dimen/font_size_list_primary_pad",
          "@dimen/size_subtitle_14",
          "@dimen/r_tag",
          "@dimen/r_full",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@style/Type.Title1.Regular",
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
        ],
      },
      figmaMapping: {
        layout: {
          "Text Tab": "360 x 48",
          "Segmented Tab": "360 x 56",
          "Chips Tab M": "360 x 48",
          "Chips Tab S": "272 x 42 / 76",
          "radius/full": "@dimen/r_full",
        },
        colors: {
          selected: "@color/functional_green_6",
          unselected: "@color/ui_basic_text_2",
          segmentedSelected: "@color/ui_basic_fill_button_white_tabs_3",
          surface: "@color/ui_basic_bg_base_1",
        },
        typography: {
          primary: "@style/Type.Title1.Bold",
          regular: "@style/Type.Title1.Regular",
          phone: "@dimen/font_size_list_primary_phone / @dimen/lineheight_22",
          pad: "@dimen/font_size_list_primary_pad / @dimen/lineheight_22",
          tab1: "@dimen/size_subtitle_14 / auto",
          chip: "@dimen/size_subtitle_14",
        },
        icons: {
          "image tab":
            "icons/figma/tabs/text-tab-image-a.svg + text-tab-image-b.svg",
          "Chips Tab S expand":
            "icons/figma/ic_chevron-down_outline.svg + icons/figma/ic_chevron-up_outline.svg · Phone 16dp in 26dp / Pad 20dp in 32dp · fixed 8dp leading space · Button 815:78986",
        },
      },
      components: [
        "lenovo_tabs.xml",
        "lenovo_tabs_text_4.xml",
        "lenovo_tabs_text_5.xml",
        "lenovo_tabs_text_scroll.xml",
        "lenovo_tabs_text_image.xml",
        "lenovo_tabs_segmented_2.xml",
        "lenovo_tabs_segmented_3.xml",
        "lenovo_tabs_segmented_4.xml",
        "lenovo_tabs_chips_m.xml",
        "lenovo_tabs_chips_s.xml",
        "lenovo_tabs_chips_s_wrap.xml",
      ],
      drawables: [
        "lenovo_tabs_bg.xml",
        "lenovo_tabs_segmented_bg.xml",
        "lenovo_tabs_chip_bg.xml",
        "lenovo_tabs_chip_selected_bg.xml",
        "lenovo_tabs_pencil_3d.png",
        "lenovo_tabs_3d_sticker.png",
        "lenovo_tabs_color_sticker.png",
        "lenovo_tabs_ic_chevron_down.xml",
        "lenovo_tabs_ic_chevron_up.xml",
      ],
      iconFiles: [
        "tabs/text-tab-image-a.svg",
        "tabs/text-tab-image-b.svg",
        "tabs/pencil-3d.png",
        "tabs/3d-sticker.png",
        "tabs/color-sticker.png",
        "ic_chevron-down_outline.svg",
        "ic_chevron-up_outline.svg",
        "grid-tab/c46aa.svg",
      ],
    },
    /* Tab 的四个基础元素按 ELEMENT·01–04 各自成包交付（与 List 内容区拆包同一套逻辑）：
       tabs-text / tabs-segmented / tabs-chips 为本轮新增，Grid Tab 沿用既有 grid-tab 包。
       每个子包只声明自己用到的 variants / components / drawables / icons，
       共用 writeTabsResources 生成的同一份 Android 资源。 */
    {
      id: "tabs-text",
      name: "Tabs TextTab",
      cnName: "文本标签页",
      description:
        "Tab 基础元素 01：TextTab · 4 项 / 5 项 / 5+ 横向滚动，以及带图片槽位的图片 Tab。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145554",
        nodeId: "1293:145554",
        textTab4: "214:5707",
        textTab5: "876:162830",
        textTabImage: "876:163382",
      },
      variants: [
        {
          name: "Text Tab / 4",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_4",
        },
        {
          name: "Text Tab / 5",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_5",
        },
        {
          name: "Text Tab / 5+ Scroll",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_scroll",
        },
        {
          name: "Text Tab / Image",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_text_image",
        },
      ],
      rules: [
        "Text Tab 使用 32dp 高度、r-full 圆角和 8dp 上下容器内距；选中项为 text/1 + weight/bold，未选中项为 text/2 + weight/regular。",
        "Text Tab 5 项以内（含 5 项）水平平均分布；超过 5 项使用 HorizontalScrollView 横向侧滑，不压缩或换行。",
        "Text Tab 不提供 pressed 效果；图片 Tab 点击后只放大图片内容，不能增加 pressed 背景。",
        "Text Tab Phone 使用 16sp/22sp，Pad 使用响应式 font_size_list_primary_pad（18sp/22sp）。",
        "图片 Tab 的装饰图必须使用交付包内的 Figma 资源，不得用占位符替代。",
        "作为一级页面二级导航的 Text Tab：位于搜索 / 标题栏正下方；不超过 5 项（含 5 项）平均分布，超过 5 项时横向滚动，不压缩、不换行；字号使用 responsive/font_size/list_primary，Phone 16sp、Pad 18sp。",
        "所有选中交互都必须保持 Light / Dark 语义变量成对切换，Phone / Pad 通过响应式资源适配。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_1",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
        ],
        dimensions: [
          "@dimen/h_m2",
          "@dimen/p_button_m2",
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_4",
          "@dimen/font_size_list_primary_phone",
          "@dimen/font_size_list_primary_pad",
          "@dimen/r_full",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
          "@style/Type.Title1.Bold",
          "@style/Type.Title1.Regular",
        ],
      },
      figmaMapping: {
        layout: {
          "Text Tab": "360 x 48",
          "Text Tab / Image": "360 x 48 · 46 x 24 图片槽位",
          "radius/full": "@dimen/r_full",
        },
        colors: {
          selected: "@color/ui_basic_text_1",
          unselected: "@color/ui_basic_text_2",
          surface: "@color/ui_basic_bg_base_1",
        },
        typography: {
          primary: "@style/Type.Title1.Bold",
          regular: "@style/Type.Title1.Regular",
          phone: "@dimen/font_size_list_primary_phone / @dimen/lineheight_22",
          pad: "@dimen/font_size_list_primary_pad / @dimen/lineheight_22",
        },
        icons: {
          "image tab":
            "icons/figma/tabs/text-tab-image-a.svg + text-tab-image-b.svg",
        },
      },
      components: [
        "lenovo_tabs_text_4.xml",
        "lenovo_tabs_text_5.xml",
        "lenovo_tabs_text_scroll.xml",
        "lenovo_tabs_text_image.xml",
      ],
      drawables: ["lenovo_tabs_pencil_3d.png"],
      iconFiles: [
        "tabs/text-tab-image-a.svg",
        "tabs/text-tab-image-b.svg",
        "tabs/pencil-3d.png",
        "tabs/3d-sticker.png",
        "tabs/color-sticker.png",
      ],
    },
    {
      id: "tabs-segmented",
      name: "Tabs Segmented",
      cnName: "分段标签页",
      description:
        "Tab 基础元素 02：Segmented Tab · 2 / 3 / 4 项分段控件。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145554",
        nodeId: "1293:145554",
        segmentedTab2: "882:175441",
        segmentedTab3: "948:192157",
        segmentedTab4: "948:192163",
      },
      variants: [
        {
          name: "Segmented Tab / 2",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_2",
        },
        {
          name: "Segmented Tab / 3",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_3",
        },
        {
          name: "Segmented Tab / 4",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_tabs_segmented_4",
        },
      ],
      rules: [
        "Segmented Tab 使用 4dp 分组间距和 4dp 内层间距，选中项使用 ui-basic/fill/button-white-tabs/3，未选中项使用 ui-basic/text/3。",
        "Segmented Tab 容器高度 h/m3、外层左右内距 p/list-item/4，背景 ui-basic/fill/element-2、圆角 r-full。",
        "点击分段项只切换选中态，不产生额外 pressed 背景。",
        "Segmented Tab Phone / Pad 复用同一 layout，字号与内距通过响应式资源适配。",
        "所有选中交互都必须保持 Light / Dark 语义变量成对切换，Phone / Pad 通过响应式资源适配。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_button_white_tabs_3",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_3",
        ],
        dimensions: [
          "@dimen/h_m3",
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_4",
          "@dimen/r_full",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
        ],
      },
      figmaMapping: {
        layout: {
          "Segmented Tab": "360 x 56",
          "radius/full": "@dimen/r_full",
        },
        colors: {
          selected: "@color/ui_basic_fill_button_white_tabs_3",
          unselected: "@color/ui_basic_text_3",
          surface: "@color/ui_basic_fill_element_2",
        },
        typography: {
          primary: "@style/Type.Title1.Bold",
          regular: "@style/Type.Title1.Regular",
        },
      },
      components: [
        "lenovo_tabs_segmented_2.xml",
        "lenovo_tabs_segmented_3.xml",
        "lenovo_tabs_segmented_4.xml",
      ],
      drawables: ["lenovo_tabs_segmented_bg.xml"],
      /* Demo 的图片 Tab 样件引用 tabs/text-tab-image-a.svg，必须随包，否则 file:// 下缺图。 */
      iconFiles: ["tabs/text-tab-image-a.svg"],
    },
    {
      id: "tabs-chips",
      name: "Tabs Chips",
      cnName: "Chip 标签页",
      description:
        "Tab 基础元素 03：Chips Tab M 与 Chips Tab S（同一按钮内展开 / 收起）。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=238-23132",
        nodeId: "238:23132",
        chipsTabM: "238:23132",
        chipsTabS: "931:184746",
      },
      variants: [
        {
          name: "Chips Tab M",
          width: 360,
          height: 48,
          resource: "@layout/lenovo_tabs_chips_m",
        },
        {
          name: "Chips Tab S Responsive（组件内展开 / 收起）",
          width: 272,
          height: "42 / 76",
          resource: "@layout/lenovo_tabs_chips_s",
        },
      ],
      rules: [
        "Chips Tab M 和 Chips Tab S 必须提供 hover 状态；hover 使用基础填充变量，不增加 pressed 效果。",
        "Chips Tab M 和 Chips Tab S 的按钮间距固定为 8dp，使用基础变量 size_8；Phone / Pad 均不使用响应式 gap 变量，间距不随适配变化。",
        "Chips Tab S 响应变量：Phone 为 list-secondary 12sp、height-list-item 26dp、按钮容器 34×26dp、图标底 26dp、箭头 16dp；Pad 为 14sp、32dp、按钮容器 40×32dp、图标底 32dp、箭头 20dp。展开与收起必须在同一个组件按钮上点击切换，不得单独展示状态；外层展开/收起组件圆角固定为 0，内部 IconWhithBg 与箭头 icon 的自身形态保持不变；复用 Button 815:78986 的 IconWhithBg 结构，收起态使用 ic-chevron-down-outline，展开态使用 ic-chevron-up-outline，容器背景 ui-basic/bg/base-1。",
        "Chips Tab 选中项使用 functional/green/6 填充与 on-accent/default 文字，未选中项使用 ui-basic/fill/element-2 填充与 ui-basic/text/1 文字。",
        "所有选中交互都必须保持 Light / Dark 语义变量成对切换，Phone / Pad 通过响应式资源适配。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_1",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_text_1",
          "@color/functional_green_6",
          "@color/on_accent_default",
        ],
        dimensions: [
          "@dimen/g_list_item_3",
          "@dimen/h_m1",
          "@dimen/h_m2",
          "@dimen/p_button_m2",
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_4",
          "@dimen/size_8",
          "@dimen/size_16",
          "@dimen/size_22",
          "@dimen/size_26",
          "@dimen/size_subtitle_14",
          "@dimen/font_size_list_secondary_phone",
          "@dimen/font_size_list_secondary_pad",
          "@dimen/height_list_item_phone",
          "@dimen/height_list_item_pad",
          "@dimen/r_full",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
        ],
      },
      figmaMapping: {
        layout: {
          "Chips Tab M": "360 x 48",
          "Chips Tab S": "272 x 42 / 76",
          "radius/full": "@dimen/r_full",
        },
        colors: {
          selected: "@color/functional_green_6",
          onSelected: "@color/on_accent_default",
          unselectedFill: "@color/ui_basic_fill_element_2",
          surface: "@color/ui_basic_bg_base_1",
        },
        typography: {
          chip: "@dimen/size_subtitle_14",
        },
        icons: {
          "Chips Tab S expand":
            "icons/figma/ic_chevron-down_outline.svg + icons/figma/ic_chevron-up_outline.svg · Phone 16dp in 26dp / Pad 20dp in 32dp · fixed 8dp leading space · Button 815:78986",
        },
      },
      components: [
        "lenovo_tabs_chips_m.xml",
        "lenovo_tabs_chips_s.xml",
        "lenovo_tabs_chips_s_wrap.xml",
      ],
      drawables: [
        "lenovo_tabs_chip_bg.xml",
        "lenovo_tabs_chip_selected_bg.xml",
        "lenovo_tabs_ic_chevron_down.xml",
        "lenovo_tabs_ic_chevron_up.xml",
      ],
      iconFiles: [
        "tabs/text-tab-image-a.svg",
        "ic_chevron-down_outline.svg",
        "ic_chevron-up_outline.svg",
      ],
    },
    {
      id: "title-bar-secondary",
      name: "TitleBarSecondary",
      cnName: "二级标题栏",
      description:
        "二级标题栏组合组件，复用 SearchField、ButtonFloating 和 Icon 组件。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145832",
        nodeId: "1293:145832",
        search: "825:137809",
        default: "825:138273",
        title: "882:176948",
        detail: "882:178001",
        topic: "5441:274190",
        popup: "5714:78955",
        downloadStates: "825:138389",
        phone: "469:75415",
        pad: "876:165872",
        mode: "1588:7736",
      },
      variants: [
        {
          name: "搜索栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_search",
        },
        {
          name: "默认栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_default",
        },
        {
          name: "标题栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_title",
        },
        {
          name: "详情栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_detail",
        },
        {
          name: "专题栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_topic",
        },
        {
          name: "弹窗页面栏",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_popup",
        },
        {
          name: "Phone",
          width: 320,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_phone",
        },
        {
          name: "Pad",
          width: 800,
          height: 86,
          resource: "@layout/lenovo_title_bar_secondary_pad",
        },
        {
          name: "模式标题栏 · Phone",
          width: 360,
          height: 56,
          resource: "@layout/lenovo_title_bar_secondary_phone",
        },
        {
          name: "模式标题栏 · Pad 竖屏",
          width: 800,
          height: 86,
          resource: "@layout/lenovo_title_bar_secondary_pad",
        },
        {
          name: "模式标题栏 · Pad 横屏",
          width: 1280,
          height: 86,
          resource: "@layout/lenovo_title_bar_secondary_mode_pad_landscape",
        },
      ],
      rules: [
        "TitleBarSecondary 根据设备适配 Phone / Pad：Phone 为 360 x 56dp，左右使用 spacing/app-group-padding-phone（14dp）；Pad 为 800 x 86dp，左右使用 spacing/app-group-padding-pad（30dp）。",
        "通用组件样件的搜索栏和默认栏复用 SearchField 288 x 40dp；搜索页面实例宽度按 spec/search-page-spec.md 派生，右侧 ButtonFloating 使用 40 x 40dp；Phone 间距使用 spacing/list-item-gap-phone（8dp），Pad 间距使用 spacing/list-item-gap-pad（16dp）。",
        "搜索页面三态统一装配为输入框 + 语音/搜索按钮 + 关闭按钮，无左侧返回、无方案切换控件；不改变标题/详情等其他变体。输入态与结果页均去掉框内左侧搜索图标，框内清空按钮保留。",
        "搜索页控件高40dp、独立按钮间距使用responsive/list_item_gap（Phone 8dp / Pad 16dp）；Pad横屏来源入口344dp、搜索中288dp，左侧与400dp内容浮窗对齐；保留来源频道菜单，关闭退出搜索。结果页输入框自适应剩余宽度，结果内容整屏。",
        "标题栏和详情栏使用左右 ButtonFloating 与水平垂直居中的标题，标题使用 Type.Title1.Bold。",
        "专题栏只保留右侧外链与关闭两颗 ButtonFloating，无返回、无居中标题；尺寸、内距与浮层样式沿用标题栏。",
        "弹窗页面栏只保留居中的页面标题与右侧关闭 ButtonFloating（X），无返回、无搜索、无下载；尺寸、内距、标题字号与浮层样式沿用标题栏（来源 5714:78955）。",
        "下载 Icon 必须包含默认、下载中、下载完成、loading 四种状态（来源 825:138389）：默认与下载完成均使用 ic-download-outline；下载中中心 Icon 为 24 x 24dp，带 Badge 徽章，并叠加 40 x 40dp 绿色环形旋转 loading；loading 使用绿色 ic-check-bold，叠加从中心向外扩散的绿色光圈，并让对号以描边动画出现。动画来源 825:138445。",
        "浮层背景必须引用 ui-advanced/gradient/floating-overlay-s1/s2，描边引用 ui-basic/line-4，阴影引用效果样式 shadow-floating。",
        "所有图标必须调用 Icon 组件库资源：ic-search-outline、ic-close-outline、ic-download-outline、ic-chevron-left-outline、ic-more-horizontal-outline、ic_voice_outline（26dp）。",
        "Phone / Pad 必须同步切换外层尺寸、左右 padding 和控件 gap，Light / Dark 必须沿用同一语义变量成对切换。",
        "模式标题栏包含 Phone（360×56dp）、Pad 竖屏（800×86dp）与 Pad 横屏（1280×86dp）；Phone 与 Pad 竖屏的搜索入口收起为 40×40dp 图标，Pad 横屏搜索入口按搜索页面规格补宽至344×40dp，右侧保留下载按钮。",
        "一级页面顶部区域承载搜索入口、当前主频道的二级 Text Tab 与右上角下载任务入口；切换主频道时同步更新二级 Tab 与其选中态。顶部 ScrollOverlay、SearchField、Text Tab 固定吸附在屏幕顶部，不随页面内容滚动。顶部内容层按纵向内容带计数：搜索 / 标题栏（含下载任务入口）为第 1 层，二级 Text Tab 为第 2 层，额外筛选 / 工具带为第 3 层；下载入口不单独计层。",
        "一级页面顶部与内容区的左右安全边距使用 responsive/spacing/screen_margin：Phone 16dp、Pad 30dp。",
        "页面内容区独立滚动，顶部和底部均预留安全距离；任何状态下内容均不被顶部区域或底部导航遮挡，滚动到底部时最后一条内容须完整可见。",
        "Pad 横竖屏切换保持同一套频道配置、内容结构与交互逻辑；仅依据屏幕宽度调整主频道展示数量与内容适配，不改变频道配置口径。切换频道时同步更新二级 Tab；每个主频道保存独立内容滚动位置，首次进入从顶部开始，再次切回恢复该频道位置。横竖屏切换保留当前频道、有效的二级 Tab 与内容可见锚点；目标布局没有当前 Tab 时回退到该频道默认 Tab。所有切换须连续渲染，不出现白屏、非预期位置跳变或频道与二级 Tab 选中态不一致。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_1",
          "@color/ui_basic_line_4",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_advanced_gradient_floating_overlay_s1",
          "@color/ui_advanced_gradient_floating_overlay_s2",
        ],
        dimensions: [
          "@dimen/spacing_app_group_padding_phone",
          "@dimen/spacing_app_group_padding_pad",
          "@dimen/spacing_list_item_gap_phone",
          "@dimen/spacing_list_item_gap_pad",
          "@dimen/p_list_item_2",
          "@dimen/h_m3",
          "@dimen/size_22",
          "@dimen/size_26",
          "@dimen/size_40",
          "@dimen/r_full",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@style/Type.Title1.Regular",
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
        ],
      },
      effects: ["shadow-floating"],
      figmaMapping: {
        layout: {
          "TitleBarSecondary Phone": "360 x 56",
          "TitleBarSecondary Pad": "800 x 86",
          "弹窗页面栏": "360 x 56 · 居中标题 + 关闭",
          "模式标题栏 Phone": "360 x 56 · 收起搜索",
          "模式标题栏 Pad 竖屏": "800 x 86 · 收起搜索",
          "模式标题栏 Pad 横屏": "1280 x 86 · 来源搜索框344 x 40",
          SearchField: "通用样件288 x 40；搜索页按页面规格适配",
          searchPageOrder: "SearchField / voice-or-search / close",
          searchPagePadLandscape: "来源344 x 40；输入288 x 40；前后左侧起点对齐",
          searchPageVoiceIcon: "26 x 26 · size_26",
          ButtonFloating: "40 x 40",
          padding:
            "spacing/app-group-padding-phone / spacing-app-group-padding-pad + p/list-item/2",
          gap: "spacing-list-item-gap-phone / spacing-list-item-gap-pad",
        },
        colors: {
          background: "@color/ui_basic_bg_base_1",
          border: "@color/ui_basic_line_4",
          "floating-overlay":
            "@color/ui_advanced_gradient_floating_overlay_s1 + s2",
          placeholder: "@color/ui_basic_text_2",
          title: "@color/ui_basic_text_1",
        },
        typography: {
          title: "@style/Type.Title1.Bold",
          search: "@style/Type.Title1.Regular",
        },
        icons: {
          search: "ic_search_outline.svg",
          voice: "ic_voice_outline.svg",
          close: "ic_close_outline.svg",
          download: "ic_download_outline.svg",
          downloadAppIcon: "ic_download_appicon.png",
          check: "ic_check_bold.svg",
          loadingRing: "ic_titlebar_loading_ring.svg",
          downloadStates:
            "默认 / 下载中 / 下载完成 / loading · 825:138389 + 825:138445",
          back: "ic_chevron-left_outline.svg",
          more: "ic_more-horizontal_outline.svg",
          external: "ic_external-link_outline.svg",
        },
      },
      components: [
        "lenovo_title_bar_secondary_search.xml",
        "lenovo_title_bar_secondary_default.xml",
        "lenovo_title_bar_secondary_title.xml",
        "lenovo_title_bar_secondary_detail.xml",
        "lenovo_title_bar_secondary_topic.xml",
        "lenovo_title_bar_secondary_popup.xml",
        "lenovo_title_bar_secondary_phone.xml",
        "lenovo_title_bar_secondary_pad.xml",
        "lenovo_title_bar_secondary_mode_pad_landscape.xml",
      ],
      drawables: [
        "lenovo_search_field_resting_bg.xml",
        "lenovo_search_field_active_bg.xml",
        "lenovo_titlebar_floating_bg.xml",
        "lenovo_titlebar_ic_search.xml",
        "lenovo_titlebar_ic_close.xml",
        "lenovo_titlebar_ic_download.xml",
        "lenovo_titlebar_ic_chevron_left.xml",
        "lenovo_titlebar_ic_more.xml",
        "lenovo_titlebar_ic_external_link.xml",
      ],
      iconFiles: [
        "ic_voice_outline.svg",
        "ic_search_outline.svg",
        "ic_close_outline.svg",
        "ic_download_outline.svg",
        "ic_external-link_outline.svg",
        "ic_download_appicon.png",
        "ic_check_bold.svg",
        "ic_titlebar_loading_ring.svg",
        "ic_chevron-left_outline.svg",
        "ic_more-horizontal_outline.svg",
      ],
    },
    {
      id: "player",
      name: "Player",
      cnName: "播放器",
      description: "播放器按钮组件，展示 pressed=off/on 与 size=s/m 四种组合。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1408-169092",
        nodeId: "1408:169092",
        playerButton: "1293:144622",
        play: "1293:144612",
        offS: "1293:144632",
        onS: "1408:169499",
        offM: "1293:144629",
        onM: "1408:169501",
      },
      variants: [
        {
          name: "pressed=off / size=s",
          width: 48,
          height: 48,
          resource: "@layout/lenovo_player_button_off_s",
        },
        {
          name: "pressed=on / size=s",
          width: 48,
          height: 48,
          resource: "@layout/lenovo_player_button_on_s",
        },
        {
          name: "pressed=off / size=m",
          width: 64,
          height: 64,
          resource: "@layout/lenovo_player_button_off_m",
        },
        {
          name: "pressed=on / size=m",
          width: 64,
          height: 64,
          resource: "@layout/lenovo_player_button_on_m",
        },
      ],
      rules: [
        "Player 仅交付 PlayerButton 组件，按 pressed=off/on、size=s/m 展示四种变体，不包含页面 Header 或应用商店信息。",
        "size=s 固定 48 x 48dp，播放图标 24 x 24dp；size=m 固定 64 x 64dp，播放图标 32 x 32dp。",
        "未按压背景引用 ui-basic/text/3，按压背景引用 ui-basic/text/2，播放图标引用 on-accent-default，圆角引用 r-full。",
        "播放三角图标必须使用 Figma 导出的 oic_player_triangle_right_fill 资源，不得使用星星或 CSS 占位符。",
        "Light / Dark 只切换同一语义变量路径的配对值，Phone / Pad 使用同一组件结构。",
        "点击任意 PlayerButton 可切换右侧详情，Demo 同步展示四种变体和资源来源。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/on_accent_default",
        ],
        dimensions: [
          "@dimen/size_24",
          "@dimen/h_m2",
          "@dimen/h_l1",
          "@dimen/r_full",
        ],
        typography: [],
      },
      figmaMapping: {
        layout: {
          small: "48 x 48",
          medium: "64 x 64",
          "small icon": "24 x 24",
          "medium icon": "32 x 32",
          radius: "@dimen/r_full",
        },
        colors: {
          off: "@color/ui_basic_text_3",
          on: "@color/ui_basic_text_2",
          icon: "@color/on_accent_default",
        },
        icons: {
          play: "icons/figma/player/oic_player_triangle_right_fill_s.svg + oic_player_triangle_right_fill_m.svg",
        },
      },
      components: [
        "lenovo_player_button_off_s.xml",
        "lenovo_player_button_on_s.xml",
        "lenovo_player_button_off_m.xml",
        "lenovo_player_button_on_m.xml",
      ],
      drawables: [
        "lenovo_player_button_off_bg.xml",
        "lenovo_player_button_on_bg.xml",
        "lenovo_player_triangle_s.xml",
        "lenovo_player_triangle_m.xml",
      ],
      iconFiles: [
        "player/oic_player_triangle_right_fill_s.svg",
        "player/oic_player_triangle_right_fill_m.svg",
      ],
    },
    {
      id: "system",
      name: "System",
      cnName: "系统",
      description:
        "Status Bar / Home Indicator、Scrollbar、ScrollOverlay 和 Divider 系统级界面元素。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-109880",
        nodeId: "1191:109880",
        status: "1191:114565",
        scrollbar: "1191:114771",
        scrollOverlay: "214:5978",
        divider: "1191:114772",
      },
      variants: [
        {
          name: "Status Bar",
          width: 360,
          height: 30,
          resource: "@layout/lenovo_system_status_bar",
        },
        {
          name: "Home Indicator",
          width: 360,
          height: 16,
          resource: "@layout/lenovo_system_home_indicator",
        },
        {
          name: "Scrollbar",
          width: 12,
          height: 120,
          resource: "@drawable/lenovo_system_scrollbar",
        },
        {
          name: "ScrollOverlay-Top-to-Bottom",
          width: 360,
          height: 96,
          resource: "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
        {
          name: "ScrollOverlay-Top-to-Bottom-M",
          width: 360,
          height: 144,
          resource: "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
        {
          name: "ScrollOverlay-Top-to-Bottom-L",
          width: 360,
          height: 200,
          resource: "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
        {
          name: "ScrollOverlay-Bottom-to-Top",
          width: 360,
          height: 96,
          resource: "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
        {
          name: "DividerInRow",
          width: 129,
          height: 0.6,
          resource: "@drawable/lenovo_system_divider",
        },
        {
          name: "DividerBlockForString",
          width: 1,
          height: 16,
          resource: "@drawable/lenovo_system_divider_block",
        },
      ],
      rules: [
        "Status Bar / Home Indicator 使用系统级 Phone 宽度 360dp 预览。",
        "Scrollbar 作为单一独立组件，默认不展示，触发滚动后渐显。",
        "ScrollOverlay-Top-to-Bottom 固定高度为 96 / 144 / 200dp，组宽度左右铺满并随容器拉伸；渐变必须按 Figma 断点使用 s1 / s2 / s3，不得拉成无断点的单段渐变；Bottom-to-Top 方向反转。",
        "页面顶部 ScrollOverlay 宽度始终铺满屏幕并随内容适配高度：Phone 分别输出 96 / 144 / 200dp 三种独立高度，按顶部内容层数映射为 1 层 / 96dp、2 层 / 144dp、3 层 / 200dp；Pad 固定使用 144dp，最多覆盖两层顶部内容，横竖屏切换时高度不变。",
        "Divider 分为行内横线和文字块竖线。",
        "颜色、渐隐遮罩和线条全部引用基础变量。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/ui_basic_line_1",
          "@color/ui_basic_line_3",
          "@color/ui_advanced_gradient_scroll_overlay_s1",
          "@color/ui_advanced_gradient_scroll_overlay_s2",
          "@color/ui_advanced_gradient_scroll_overlay_s3",
        ],
        dimensions: [
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_6",
          "@dimen/h_s1",
          "@dimen/r_full",
        ],
        typography: ["@dimen/size_12"],
      },
      figmaMapping: {
        layout: {
          "Status Bar": "360 x 30",
          "Home Indicator": "360 x 16",
          Scrollbar: "12 x 120",
          "ScrollOverlay-Top-to-Bottom": "360 x 96 / 144 / 200",
          "ScrollOverlay-Bottom-to-Top": "360 x 96",
          DividerInRow: "129 x 0.6",
          DividerBlockForString: "1 x 16",
        },
        colors: {
          "ui-basic/text/2": "@color/ui_basic_text_2",
          "ui-basic/text/3": "@color/ui_basic_text_3",
          "ui-basic/line/1": "@color/ui_basic_line_1",
          "ui-basic/line/3": "@color/ui_basic_line_3",
          "ui-advanced/gradient/scroll-overlay-s1..s3":
            "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
      },
      components: [
        "lenovo_system_status_bar.xml",
        "lenovo_system_home_indicator.xml",
      ],
      drawables: [
        "lenovo_system_home_indicator_bg.xml",
        "lenovo_system_scrollbar.xml",
        "lenovo_system_divider.xml",
        "lenovo_system_divider_block.xml",
      ],
    },
    {
      id: "scrollbar",
      name: "Scrollbar",
      cnName: "滚动条",
      description: "独立 Scrollbar 组件，默认隐藏，触发滚动后渐显。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-114771",
        nodeId: "1191:114771",
        system: "1191:109880",
      },
      variants: [
        {
          name: "Default",
          width: 12,
          height: 120,
          resource: "@drawable/lenovo_system_scrollbar",
        },
        {
          name: "Scrolled",
          width: 12,
          height: 120,
          resource: "@drawable/lenovo_system_scrollbar",
        },
      ],
      rules: [
        "Scrollbar 是单一独立组件，轨道尺寸 12 x 120dp。",
        "默认状态不显示，触发滚动后渐显；滚动条颜色使用 ui-basic/line/3。",
        "组件不新增颜色、圆角或阴影变量，Light / Dark 使用同一语义路径配对值。",
      ],
      tokens: {
        colors: ["@color/ui_basic_line_3", "@color/ui_basic_fill_element_1"],
        dimensions: ["@dimen/r_full"],
        typography: [],
      },
      figmaMapping: {
        layout: { Scrollbar: "12 x 120" },
        colors: { track: "@color/ui_basic_line_3" },
      },
      components: [],
      drawables: ["lenovo_system_scrollbar.xml"],
    },
    {
      id: "scroll-overlay",
      name: "ScrollOverlay",
      cnName: "滚动渐隐",
      description:
        "有断点的 ScrollOverlay 渐变遮罩，支持 Top-to-Bottom 和 Bottom-to-Top。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=214-5978",
        nodeId: "214:5978",
        system: "1191:109880",
      },
      variants: [
        {
          name: "Top-to-Bottom / S",
          width: 360,
          height: 96,
          resource: "@drawable/lenovo_system_scroll_overlay_s",
        },
        {
          name: "Top-to-Bottom / M",
          width: 360,
          height: 144,
          resource: "@drawable/lenovo_system_scroll_overlay_m",
        },
        {
          name: "Top-to-Bottom / L",
          width: 360,
          height: 200,
          resource: "@drawable/lenovo_system_scroll_overlay_l",
        },
        {
          name: "Bottom-to-Top",
          width: 360,
          height: 96,
          resource: "@drawable/lenovo_system_scroll_overlay_bottom",
        },
      ],
      rules: [
        "Top-to-Bottom 固定高度为 96 / 144 / 200dp，容器左右铺满并支持拉伸。",
        "渐变必须保留 Figma 的 S1 / S2 / S3 断点，不得改成单段无断点渐变。",
        "Bottom-to-Top 反转渐变方向；默认显示并保留滚动触发交互。",
        "所有渐变色使用 ui-advanced/gradient/scroll-overlay-s1/s2/s3 的 Light / Dark 成对资源。",
      ],
      tokens: {
        colors: [
          "@color/ui_advanced_gradient_scroll_overlay_s1",
          "@color/ui_advanced_gradient_scroll_overlay_s2",
          "@color/ui_advanced_gradient_scroll_overlay_s3",
        ],
        dimensions: [],
        typography: [],
      },
      figmaMapping: {
        layout: {
          "Top-to-Bottom": "360 x 96 / 144 / 200",
          "Bottom-to-Top": "360 x 96",
        },
        colors: {
          S1: "@color/ui_advanced_gradient_scroll_overlay_s1",
          S2: "@color/ui_advanced_gradient_scroll_overlay_s2",
          S3: "@color/ui_advanced_gradient_scroll_overlay_s3",
        },
      },
      components: [],
      drawables: [
        "lenovo_system_scroll_overlay_s.xml",
        "lenovo_system_scroll_overlay_m.xml",
        "lenovo_system_scroll_overlay_l.xml",
        "lenovo_system_scroll_overlay_bottom.xml",
      ],
    },
    {
      id: "divider",
      name: "Divider",
      cnName: "分隔线",
      description:
        "DividerInRow 横向分隔线与 DividerBlockForString 竖向分隔线。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1191-114772",
        nodeId: "1191:114772",
        system: "1191:109880",
      },
      variants: [
        {
          name: "DividerInRow",
          width: 129,
          height: 0.6,
          resource: "@drawable/lenovo_system_divider",
        },
        {
          name: "DividerBlockForString",
          width: 1,
          height: 16,
          resource: "@drawable/lenovo_system_divider_block",
        },
      ],
      rules: [
        "DividerInRow 使用 0.6dp 横向描边，长度随内容区域铺开。",
        "DividerBlockForString 使用 1 x 16dp 竖向分隔。",
        "两种分隔线颜色统一引用 ui-basic/line/1，并保持 Light / Dark 语义配对。",
      ],
      tokens: {
        colors: ["@color/ui_basic_line_1"],
        dimensions: [],
        typography: [],
      },
      figmaMapping: {
        layout: { DividerInRow: "129 x 0.6", DividerBlockForString: "1 x 16" },
        colors: { line: "@color/ui_basic_line_1" },
      },
      components: [],
      drawables: [
        "lenovo_system_divider.xml",
        "lenovo_system_divider_block.xml",
      ],
    },
    {
      id: "bottom-navigation",
      name: "Bottom Navigation Bar",
      cnName: "底部导航栏",
      description:
        "Phone / Pad 底部导航栏，选中项使用绿色状态和 Icon 组件实例。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1196-120719",
        nodeId: "1196:120719",
        phone: "848:149816",
        pad: "848:153012",
        itemOff: "825:140902",
        itemOn: "825:140901",
      },
      variants: [
        {
          name: "Phone",
          width: 320,
          height: 86,
          resource: "@layout/lenovo_bottom_navigation_bar_phone",
        },
        {
          name: "Pad",
          width: 320,
          height: 86,
          resource: "@layout/lenovo_bottom_navigation_bar_pad",
        },
      ],
      rules: [
        "Phone 使用 4 个导航项，Pad 使用 5 个导航项。",
        "选中项使用 ui-basic/fill/element-2 背景和 functional/green/6 图标、文字。",
        "图标从 Icon 组件库实例调用，不在组件内重新绘制。",
        "Phone / Pad 的 Bottom Navigation 主体均固定为 320 × 56dp，保持水平居中，不随屏幕宽度拉伸。",
        "导航条底边到系统底部 insets 顶边固定 14dp，不得写成距屏幕底边的绝对距离；底部壳层高度 = insets.bottom + 14 + 56，手势导航（inset 16dp）为 86dp，三键导航随 inset 增大（如 inset 48dp 时为 118dp）。",
        "spec.json 的变体高度 86dp 是手势导航下的壳层参考高度，不是导航条本体高度；三键导航接入时按实际 insets.bottom 重算壳层。",
        "导航条随系统底部 inset 整体上移，内容区避让与 ScrollOverlay 高度都按实际壳层高度计算。",
        "外层 ScrollOverlay-Bottom-to-Top 使用 match_parent / 100% 宽度，左右铺满并随屏幕宽度适配填充；遮罩拉伸不得改变导航主体宽度。",
        "Bottom Navigation 固定吸附在一级页面底部；一级页面宿主需把系统底部 inset 作为容器底部内距，并为内容区预留导航栏与 insets 空间。",
        "底部使用 ScrollOverlay-Bottom-to-Top 渐隐和 Home Indicator。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_fill_element_2",
          "@color/functional_green_6",
          "@color/ui_basic_text_1",
          "@color/functional_red_6",
          "@color/on_accent_default",
          "@color/ui_basic_line_4",
          "@color/ui_advanced_gradient_scroll_overlay_s1",
          "@color/ui_advanced_gradient_scroll_overlay_s2",
          "@color/ui_advanced_gradient_scroll_overlay_s3",
          "@color/ui_advanced_gradient_floating_overlay_s1",
          "@color/ui_advanced_gradient_floating_overlay_s2",
        ],
        dimensions: [
          "@dimen/width_button_progress",
          "@dimen/h_l3",
          "@dimen/h_s1",
          "@dimen/size_14",
          "@dimen/r_full",
          "@dimen/p_list_item_1",
          "@dimen/size_subtitle_12",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_bold",
          "@string/weight_regular",
        ],
      },
      figmaMapping: {
        layout: {
          phone: "@layout/lenovo_bottom_navigation_bar_phone",
          pad: "@layout/lenovo_bottom_navigation_bar_pad",
          item: "56 x 48",
          "icon-leading": "26 x 26",
        },
        colors: {
          "ui-basic/fill/element-2": "@color/ui_basic_fill_element_2",
          "functional/green/6": "@color/functional_green_6",
          "ui-basic/text/1": "@color/ui_basic_text_1",
          "functional/red/6": "@color/functional_red_6",
          "ScrollOverlay-Bottom-to-Top":
            "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
        },
        icons: {
          首页: "ic_home_filled",
          名称: "ic_game_filled",
          秒玩: "ic_bolt_filled",
          学习: "ic_education_filled",
          我的: "ic_people_filled",
        },
      },
      components: [
        "lenovo_bottom_navigation_bar_phone.xml",
        "lenovo_bottom_navigation_bar_pad.xml",
      ],
      drawables: [
        "lenovo_bottom_navigation_bg.xml",
        "lenovo_bottom_navigation_overlay.xml",
        "lenovo_bottom_navigation_item_bg.xml",
        "lenovo_bottom_navigation_selected_bg.xml",
      ],
      colorFiles: [
        "lenovo_bottom_navigation_icon_tint.xml",
        "lenovo_bottom_navigation_text_color.xml",
      ],
      iconFiles: [
        "ic_home_filled.svg",
        "ic_game_filled.svg",
        "ic_education_filled.svg",
        "ic_bolt_filled.svg",
        "ic_people_filled.svg",
      ],
    },
    {
      id: "bottom-action-bar",
      name: "Bottom Action Bar",
      cnName: "底部操作栏",
      description:
        "底部固定操作栏，复用 Button 组件，支持单按钮、双按钮和重点按钮布局。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1196-122809",
        nodeId: "1196:122809",
        one: "248:42690",
        two: "1196:122892",
        primary: "1196:123103",
      },
      variants: [
        {
          name: "数量=1",
          width: 360,
          height: 88,
          resource: "@layout/lenovo_bottom_action_bar_one",
        },
        {
          name: "数量=2",
          width: 360,
          height: 88,
          resource: "@layout/lenovo_bottom_action_bar_two",
        },
        {
          name: "数量=重点按钮",
          width: 360,
          height: 88,
          resource: "@layout/lenovo_bottom_action_bar_primary",
        },
      ],
      rules: [
        "固定高度 88dp，底部包含 16dp Home Indicator。",
        "Phone / Pad 的 Button L 高度、宽度和数量布局保持不变，不随屏幕宽度拉伸；仅外层 ScrollOverlay-Bottom-to-Top 随屏幕宽度铺满。",
        "按钮复用 Button 组件的 L 尺寸、r-full 圆角、Type.Button3.Bold 字体。",
        "数量=1 使用绿色主按钮；数量=2 和数量=重点按钮使用黑字次要按钮 + 绿色主按钮。",
        "底部使用 ScrollOverlay-Bottom-to-Top 渐隐。",
      ],
      tokens: {
        colors: [
          "@color/functional_green_6",
          "@color/on_accent_default",
          "@color/ui_basic_fill_element_1",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_element_3",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_3",
          "@color/ui_advanced_gradient_scroll_overlay_s1",
          "@color/ui_advanced_gradient_scroll_overlay_s2",
          "@color/ui_advanced_gradient_scroll_overlay_s3",
        ],
        dimensions: [
          "@dimen/width_button_progress",
          "@dimen/h_l1",
          "@dimen/h_s1",
          "@dimen/p_button_l1",
          "@dimen/g_list_item_4",
          "@dimen/r_full",
        ],
        typography: ["@style/Type.Button3.Bold"],
      },
      figmaMapping: {
        layout: {
          "数量=1": "@layout/lenovo_bottom_action_bar_one",
          "数量=2": "@layout/lenovo_bottom_action_bar_two",
          "数量=重点按钮": "@layout/lenovo_bottom_action_bar_primary",
          Button: "Button / L / 48dp",
        },
        colors: {
          主按钮: "@color/functional_green_6 + @color/on_accent_default",
          次按钮: "@color/ui_basic_fill_element_2 + @color/ui_basic_text_1",
          "次按钮 Pressed":
            "@color/ui_basic_fill_element_3 + @color/ui_basic_text_1",
          "ScrollOverlay-Bottom-to-Top":
            "@color/ui_advanced_gradient_scroll_overlay_s1..s3",
          "Home Indicator": "@color/ui_basic_text_3",
        },
      },
      components: [
        "lenovo_bottom_action_bar_one.xml",
        "lenovo_bottom_action_bar_two.xml",
        "lenovo_bottom_action_bar_primary.xml",
      ],
      drawables: [
        "lenovo_bottom_action_bar_overlay.xml",
        "lenovo_button_default_selector.xml",
        "lenovo_button_secondary_bg.xml",
        "lenovo_button_secondary_pressed_bg.xml",
        "lenovo_button_secondary_disabled_bg.xml",
        "lenovo_button_green_selector.xml",
        "lenovo_button_primary_bg.xml",
        "lenovo_button_primary_pressed_bg.xml",
        "lenovo_button_primary_disabled_bg.xml",
        "lenovo_system_home_indicator_bg.xml",
      ],
      colorFiles: [
        "lenovo_button_black_text.xml",
        "lenovo_button_green_text.xml",
      ],
    },
    {
      id: "grid-tab",
      name: "Grid Tab",
      cnName: "网格标签",
      description:
        "Element 高度固定 h/m3、内容垂直居中；最后一项放得下时 Phone / Pad 都等分可用宽度，放不下时两端都切为自然宽度横滑。Phone / Pad 都有按压态；Pad 的按压只作触摸反馈。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=2866-59698",
        nodeId: "2866:59698",
        phone: "2866:59634",
        pad: "2866:59699",
        elementDefault: "2830:69707",
        elementPressed: "2845:72581",
      },
      variants: [
        {
          name: "Phone",
          width: 360,
          height: 40,
          resource: "@layout/lenovo_grid_tab_phone",
        },
        {
          name: "Pad",
          width: 800,
          height: 40,
          resource: "@layout/lenovo_grid_tab_pad",
        },
      ],
      rules: [
        "元素数量 n 由业务数据决定；android/components 中的 5 个 Element 只是样件，不是规格，不得按固定个数实现。",
        "单个 Element 在平铺态使用 layout_width=0dp + layout_weight=1 等分可用宽度；横滑态使用 wrap_content 跟随内容。文字始终单行、超出末尾省略（android:singleLine=\"true\" + android:ellipsize=\"end\"）。",
        "排布按运行时实测宽度判定，一律不得按机型、方向或资源目录写死可见个数（如「pad 竖屏 6 个」只是某块屏的结果）。可用宽度 W = 容器宽度 − 2 × screen_margin；第 i 项自然宽 w_i = p/list-item/3 × 2 + size/20 + g/list-item/1 + 该第 i 项文字实测宽。因同行各项文案不同、w_i 不同，判定用求和：Σ w_i + (n − 1) × gap ≤ W 时平铺，否则横滑（gap = list_item_padding）。参考机型表里的 4/5/6 字（108/122/136dp）只是假设宽度，不得写进代码或按字数查表。",
        "装得下时：Phone / Pad 都等分填充容器——均分的是可用宽度 W（= 容器宽度 − 2 × screen_margin），不是剩余空白，每项宽 = (W − (n − 1) × gap) / n，实现为 layout_width=0dp + layout_weight=1（容器左右 padding 为 screen_margin，项间 marginStart 为 list_item_padding，二者已先扣除），各等宽后项内 gravity=center。装不下时：两端都改为「自然宽度 + HorizontalScrollView」横滑，不压缩、不等分、不换行，并保留露出下一项的边（next-peek）提示可滑。",
        "交互边界：Phone / Pad 都有按压态（见下条）；横滑属于排布行为，Pad 在装不下（求和 > W）时同样可横滑。",
        "Phone / Pad 两端的容器左右内距都引用 responsive/screen-margin（Phone 16dp / Pad 30dp），Element 之间的间距都引用 responsive/list-item-padding（Phone 8dp / Pad 16dp）；不得写死数值。",
        "Grid Tab Element 高 40dp（h/m3）、圆角 12dp（r/m1）、左右内距 14dp（p/list-item/3），图标 20dp（size/20）与文字间距 4dp（g/list-item/1），文字使用 Type.Subtitle3。垂直方向分层：元素层不设上下内距——高度由 h/m3 固定，图标与文字用 gravity=center_vertical 垂直居中，上下内距 = (h/m3 − size/20) / 2 为派生值（约 10dp），不写 paddingTop / paddingBottom；上下间距只属于模块层，由模块 / 宿主容器负责，默认引用 spacing/app-group-padding（Phone 14dp / Pad 30dp），本组件不额外加垂直 padding。页面拼接时由宿主 / 拼接层把模块默认的上下间距统一置 0。若实现改用 wrap_content 高度，必须显式补 paddingTop / paddingBottom = (h/m3 − size/20) / 2。",
        "按压态（Phone / Pad）：文字颜色由 ui-basic/text/1 切换为 ui-basic/text/3，字重由 weight/regular 切换为 weight/bold，Icon 由默认资源切换为按压资源（debc9）；背景填充 ui-advanced/fill/list-item-card 与圆角 r/m1 保持不变。android/components 中的第 5 个 Element 是按压态静态样件，运行时按压需由 state_pressed / 触摸态驱动切换。",
      ],
      tokens: {
        colors: [
          "@color/ui_advanced_fill_list_item_card",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_3",
        ],
        dimensions: [
          "@dimen/spacing_screen_margin_phone",
          "@dimen/spacing_screen_margin_pad",
          "@dimen/spacing_list_item_padding_phone",
          "@dimen/spacing_list_item_padding_pad",
          "@dimen/g_list_item_1",
          "@dimen/p_list_item_3",
          "@dimen/h_m3",
          "@dimen/r_m1",
          "@dimen/size_20",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_regular",
          "@string/weight_bold",
          "@style/Type.Subtitle3.Regular",
          "@style/Type.Subtitle3.Bold",
        ],
      },
      figmaMapping: {
        layout: {
          Phone: "@layout/lenovo_grid_tab_phone",
          Pad: "@layout/lenovo_grid_tab_pad",
          Element: "放得下时 Phone / Pad 等分；放不下时自然宽横滑",
          "Element 尺寸": "40dp 高 · 12dp 圆角 · 14dp 左右内距",
        },
        colors: {
          "ui-advanced/fill/list-item-card":
            "@color/ui_advanced_fill_list_item_card",
          "ui-basic/text/1": "@color/ui_basic_text_1",
          "ui-basic/text/3": "@color/ui_basic_text_3",
        },
        dimensions: {
          "spacing/screen_margin": "@dimen/spacing_screen_margin_phone / _pad",
          "spacing/list_item_padding":
            "@dimen/spacing_list_item_padding_phone / _pad",
          "p/list-item/3": "@dimen/p_list_item_3",
          "h/m3": "@dimen/h_m3",
          "r/m1": "@dimen/r_m1",
        },
        typography: {
          "SubTitle 3/regular": "@style/Type.Subtitle3.Regular",
          "SubTitle 3/bold": "@style/Type.Subtitle3.Bold",
          "font/HYQiHei": "@string/font_hyqihei",
          "weight/regular": "@string/weight_regular",
          "weight/bold": "@string/weight_bold",
        },
        icons: {
          "icon-leading 默认": "icons/figma/grid-tab/c46aa.svg",
          "icon-leading 按压": "icons/figma/grid-tab/debc9.svg",
          "ic_ai-zone_filled": "icons/figma/grid-tab/ic_ai-zone_filled.svg",
          "ic_popular-games_filled": "icons/figma/grid-tab/ic_popular-games_filled.svg",
          "ic_essential-apps_filled": "icons/figma/grid-tab/ic_essential-apps_filled.svg",
          "ic_quick-apps_filled": "icons/figma/grid-tab/ic_quick-apps_filled.svg",
          "ic_popular-anime_filled": "icons/figma/grid-tab/ic_popular-anime_filled.svg",
          "ic_healing-recommend_filled": "icons/figma/grid-tab/ic_healing-recommend_filled.svg",
          "ic_wallpaper-zone_filled": "icons/figma/grid-tab/ic_wallpaper-zone_filled.svg",
          "ic_featured_filled": "icons/figma/grid-tab/ic_featured_filled.svg",
          "ic_new-games_filled": "icons/figma/grid-tab/ic_new-games_filled.svg",
          "ic_premium_filled": "icons/figma/grid-tab/ic_premium_filled.svg",
          "ic_daily-events_filled": "icons/figma/grid-tab/ic_daily-events_filled.svg",
          "ic_pre-register_filled": "icons/figma/grid-tab/ic_pre-register_filled.svg",
          "ic_play-card_filled": "icons/figma/grid-tab/ic_play-card_filled.svg",
          "ic_vip-club_filled": "icons/figma/grid-tab/ic_vip-club_filled.svg",
          "ic_kids-zone_filled": "icons/figma/grid-tab/ic_kids-zone_filled.svg",
          "ic_student-zone_filled": "icons/figma/grid-tab/ic_student-zone_filled.svg",
          "ic_university-zone_filled": "icons/figma/grid-tab/ic_university-zone_filled.svg",
          "ic_growth_filled": "icons/figma/grid-tab/ic_growth_filled.svg",
          "ic_popular-themes_filled": "icons/figma/grid-tab/ic_popular-themes_filled.svg",
          "ic_font_filled": "icons/figma/grid-tab/ic_font_filled.svg",
          "ic_free_filled": "icons/figma/grid-tab/ic_free_filled.svg",
          "ic_wallpaper-ranking_filled": "icons/figma/grid-tab/ic_wallpaper-ranking_filled.svg",
          "ic_icons_filled": "icons/figma/grid-tab/ic_icons_filled.svg",
          "ic_theme_filled": "icons/figma/grid-tab/ic_theme_filled.svg",
        },
      },
      components: [
        "lenovo_grid_tab_phone.xml",
        "lenovo_grid_tab_pad.xml",
      ],
      drawables: [
        "lenovo_grid_tab_element_bg.xml",
        "lenovo_grid_tab_icon_default.xml",
        "lenovo_grid_tab_icon_pressed.xml",
      ],
      iconFiles: [
        "grid-tab/c46aa.svg",
        "grid-tab/debc9.svg",
        "grid-tab/ic_ai-zone_filled.svg",
        "grid-tab/ic_popular-games_filled.svg",
        "grid-tab/ic_essential-apps_filled.svg",
        "grid-tab/ic_quick-apps_filled.svg",
        "grid-tab/ic_popular-anime_filled.svg",
        "grid-tab/ic_healing-recommend_filled.svg",
        "grid-tab/ic_wallpaper-zone_filled.svg",
        "grid-tab/ic_featured_filled.svg",
        "grid-tab/ic_new-games_filled.svg",
        "grid-tab/ic_premium_filled.svg",
        "grid-tab/ic_daily-events_filled.svg",
        "grid-tab/ic_pre-register_filled.svg",
        "grid-tab/ic_play-card_filled.svg",
        "grid-tab/ic_vip-club_filled.svg",
        "grid-tab/ic_kids-zone_filled.svg",
        "grid-tab/ic_student-zone_filled.svg",
        "grid-tab/ic_university-zone_filled.svg",
        "grid-tab/ic_growth_filled.svg",
        "grid-tab/ic_popular-themes_filled.svg",
        "grid-tab/ic_font_filled.svg",
        "grid-tab/ic_free_filled.svg",
        "grid-tab/ic_wallpaper-ranking_filled.svg",
        "grid-tab/ic_icons_filled.svg",
        "grid-tab/ic_theme_filled.svg",
      ],
    },
    {
      id: "checkbox",
      name: "Checkbox",
      cnName: "图片选择框",
      description:
        "叠加在图片上的圆形选择控件，支持未选中、选中、不可选和禁用状态。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1196-123140",
        nodeId: "1196:123140",
        component: "940:186851",
      },
      variants: [
        {
          name: "默认未选中",
          width: 26,
          height: 26,
          resource: "@layout/lenovo_checkbox",
        },
        {
          name: "默认选中",
          width: 26,
          height: 26,
          resource: "@layout/lenovo_checkbox",
        },
        {
          name: "默认不可选",
          width: 26,
          height: 26,
          resource: "@layout/lenovo_checkbox",
        },
        {
          name: "禁用状态",
          width: 26,
          height: 26,
          resource: "@layout/lenovo_checkbox",
        },
      ],
      rules: [
        "外层容器为 26dp x 26dp，内距 4dp。",
        "未选中使用 18dp 圆形，on-accent-default 白色底色叠加 on-lightcolor 黑色 20% overlay，并保留 2dp 白色描边；中间不放置任何 Icon。",
        "选中和不可选使用 functional/green/6 圆形背景。",
        "选中使用 Figma 的 oic_checkmark_thick_bold，不可选使用 Figma 的 oic_minus_bold；禁用状态整体 opacity 30%。",
        "控件用于图片叠加，不改变图片本身。",
      ],
      tokens: {
        colors: [
          "@color/on_accent_default",
          "@color/on_lightcolor",
          "@color/functional_green_6",
        ],
        dimensions: [
          "@dimen/size_26",
          "@dimen/r_tag",
          "@dimen/size_18",
          "@dimen/size_12",
          "@dimen/r_full",
        ],
        typography: [],
      },
      figmaMapping: {
        layout: {
          container: "26 x 26",
          padding: "@dimen/size_4",
          box: "18 x 18",
          icon: "12 x 12",
        },
        colors: {
          unchecked: "@color/on_accent_default + @color/on_lightcolor at 20%",
          checked: "@color/functional_green_6",
          disabled: "opacity 30%",
        },
        icons: {
          checked: "icons/figma/checkbox/oic_checkmark_thick_bold.svg",
          indeterminate: "icons/figma/checkbox/oic_minus_bold.svg",
        },
      },
      components: ["lenovo_checkbox.xml"],
      drawables: [
        "lenovo_checkbox_checked.xml",
        "lenovo_checkbox_unchecked.xml",
        "lenovo_checkbox_disabled.xml",
        "oic_checkmark_thick_bold.xml",
        "oic_minus_bold.xml",
      ],
      iconFiles: [
        "checkbox/oic_checkmark_thick_bold.svg",
        "checkbox/oic_minus_bold.svg",
      ],
    },
    {
      id: "empty-state",
      name: "Empty State",
      cnName: "空状态",
      description:
        "空状态包含无按钮、有按钮和缺省图三种 Empty 变体；Loading 支持 Vertical / Horizontal 布局。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1196-123287",
        nodeId: "1196:123287",
        empty: "1196:123299",
        loadingVertical: "1196:123289",
        loadingHorizontal: "1196:123295",
        loading: "1196:123510",
      },
      variants: [
        {
          name: "EmptyState / No Button",
          width: 300,
          height: 99,
          resource: "@layout/lenovo_empty_state",
        },
        {
          name: "EmptyState / Button",
          width: 300,
          height: 163,
          resource: "@layout/lenovo_empty_state_with_button",
        },
        {
          name: "EmptyState / Illustration",
          width: 300,
          height: 168,
          resource: "@layout/lenovo_empty_state_illustration",
        },
        {
          name: "Loading Vertical",
          width: 300,
          height: 82,
          resource: "@layout/lenovo_empty_state_loading_vertical",
        },
        {
          name: "Loading Horizontal",
          width: 300,
          height: 24,
          resource: "@layout/lenovo_empty_state_loading_horizontal",
        },
      ],
      rules: [
        "EmptyState 包含 No Button、Button 和 Illustration 三种一级 Empty 变体，不再为 Empty 展示 Vertical / Horizontal 二级切换。",
        "No Button 容器为 300 x 99dp，仅展示标题和说明；Button 容器为 300 x 163dp，按钮复用 Button / black / Text M 有背景样式。",
        "Illustration 容器为 300 x 168dp：80dp 缺省图、12dp 间距、20dp 标题、20dp 间距、32dp 按钮；按钮复用 Button / black / Text M。",
        "Loading 单独支持 Vertical 和 Horizontal 两种布局。图标使用原始填充圆环：24dp 内径 2dp，48dp 等比呈现 4dp；底部 90° 为 text-2 深色头，其余使用 line-2 track。24dp 与 48dp 共用 24 viewport，48dp 通过资源尺寸放大。",
        "Android Loading 静态图标为 @drawable/lenovo_empty_state_loading_ring_24 与 @drawable/lenovo_empty_state_loading_ring_48；动画入口由 AnimatedVectorDrawable 承载，不得只放静态 vector，也不得在业务代码里另写定时器。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/ui_basic_fill_element_1",
          "@color/ui_basic_fill_element_2",
        ],
        dimensions: [
          "@dimen/h_m2",
          "@dimen/h_l1",
          "@dimen/mw_button_m3",
          "@dimen/g_list_item_2",
          "@dimen/g_list_item_4",
          "@dimen/h_xl",
          "@dimen/lineheight_22",
          "@dimen/size_title_16",
          "@dimen/size_20",
          "@dimen/size_24",
          "@dimen/r_full",
          "@string/font_hyqihei",
        ],
        typography: [
          "@style/Type.Title3.Bold",
          "@style/Type.Subtitle3.Regular",
          "@style/Type.Button2.Regular",
        ],
      },
      motion: {
        loading: {
          property: "rotation",
          from: 0,
          to: LOADING_MOTION.rotation,
          duration: LOADING_MOTION.duration,
          easing: LOADING_MOTION.easing,
          repeat: "infinite",
          source: "src/layout-rules.js",
          sourcePath: "LOADING_MOTION",
          resource: "@anim/lenovo_empty_state_loading_rotate",
        },
      },
      figmaMapping: {
        layout: {
          "EmptyState / No Button": "300 x 99",
          "EmptyState / Button": "300 x 163",
          "EmptyState / Illustration": "300 x 168",
          "Loading Vertical": "300 x 82",
          "Loading Horizontal": "300 x 24",
          Loading: "24 x 24",
        },
        colors: {
          title: "@color/ui_basic_text_2",
          description: "@color/ui_basic_text_3",
          loading: "@color/ui_basic_text_2",
          loadingTrack: "@color/ui_basic_line_2",
          button: "@color/ui_basic_fill_element_1 + @color/ui_basic_text_1",
        },
        typography: {
          title: "@style/Type.Title3.Bold",
          description: "@style/Type.Subtitle3.Regular",
          loading: "@style/Type.Title1.Regular",
          button: "@style/Type.Button2.Regular",
        },
        motion: {
          loading: "rotation 0 -> 360deg · 900ms · linear · infinite",
        },
      },
      components: [
        "lenovo_empty_state.xml",
        "lenovo_empty_state_with_button.xml",
        "lenovo_empty_state_illustration.xml",
        "lenovo_empty_state_loading_vertical.xml",
        "lenovo_empty_state_loading_horizontal.xml",
        "lenovo_button_black_m.xml",
      ],
      drawables: [
        "lenovo_empty_state_loading.xml",
        "lenovo_empty_state_loading_48.xml",
        "lenovo_empty_state_loading_ring_24.xml",
        "lenovo_empty_state_loading_ring_48.xml",
        "lenovo_button_black_selector.xml",
        "lenovo_button_secondary_bg.xml",
        "lenovo_button_secondary_pressed_bg.xml",
        "lenovo_button_secondary_disabled_bg.xml",
      ],
      animators: ["lenovo_empty_state_loading_rotate.xml"],
      rasterDrawables: ["lenovo_empty_state_illustration.png"],
      colorFiles: ["lenovo_button_black_text.xml"],
      iconFiles: ["empty-state/empty-files.svg", "empty-state/loading-ring.svg"],
    },
    {
      id: "pull-to-refresh",
      name: "PullToRefresh",
      cnName: "下拉刷新",
      description:
        "下拉刷新状态反馈，支持下拉、释放、刷新中和刷新成功四种状态。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-144954",
        nodeId: "1293:144954",
        pullDown: "1293:144957",
        release: "1293:144960",
        loading: "1293:144963",
        success: "1293:144966",
      },
      variants: [
        {
          name: "pull down",
          width: 360,
          height: 72,
          resource: "@layout/lenovo_pull_to_refresh_pull_down",
        },
        {
          name: "release",
          width: 360,
          height: 72,
          resource: "@layout/lenovo_pull_to_refresh_release",
        },
        {
          name: "loading",
          width: 360,
          height: 72,
          resource: "@layout/lenovo_pull_to_refresh_loading",
        },
        {
          name: "success",
          width: 360,
          height: 72,
          resource: "@layout/lenovo_pull_to_refresh_success",
        },
      ],
      rules: [
        "容器固定为 360dp x 72dp，图标为 20dp x 20dp，图标与文字间距为 4dp。",
        "文字使用 font/hyqihei、weight/regular、size/subtitle/14。",
        "pull down 使用向下箭头和“下拉即可刷新”；release 使用向上箭头和“释放即可刷新”；loading 使用可旋转 Loading 图标和“正在刷新...”；success 使用 check outline 图标和“刷新成功”。",
        "图标和文字统一引用 ui-basic/text/1，并保持 Light / Dark 语义变量同步。",
        "Loading 状态在 HTML Demo 中持续旋转，点击状态按钮或预览区域可切换四种状态。",
      ],
      tokens: {
        colors: ["@color/ui_basic_text_1"],
        dimensions: [
          "@dimen/size_20",
          "@dimen/g_list_item_1",
          "@dimen/size_subtitle_14",
        ],
        typography: [
          "@string/font_hyqihei",
          "@string/weight_regular",
          "@dimen/size_subtitle_14",
        ],
      },
      figmaMapping: {
        layout: { container: "360 x 72", icon: "20 x 20", gap: "4dp" },
        colors: {
          icon: "@color/ui_basic_text_1",
          text: "@color/ui_basic_text_1",
        },
        typography: {
          font: "@string/font_hyqihei",
          size: "@dimen/size_subtitle_14",
          weight: "@string/weight_regular",
        },
        states: {
          "pull down": "下拉即可刷新",
          release: "释放即可刷新",
          loading: "正在刷新...",
          success: "刷新成功",
        },
      },
      components: [
        "lenovo_pull_to_refresh_pull_down.xml",
        "lenovo_pull_to_refresh_release.xml",
        "lenovo_pull_to_refresh_loading.xml",
        "lenovo_pull_to_refresh_success.xml",
      ],
      drawables: [
        "ic_down_outline.xml",
        "oic_arrow_up.xml",
        "ic_pull_to_refresh_loading.xml",
        "ic_pull_to_refresh_success.xml",
      ],
      iconFiles: [
        "ic_down_outline.svg",
        "oic_arrow_up.svg",
        "ic_pull_to_refresh_loading.svg",
        "ic_pull_to_refresh_success.svg",
      ],
    },
    {
      id: "accessory-image",
      name: "Accessory Image",
      cnName: "辅助图片",
      description:
        "Accessory/imageAppicon 应用图标，数据统一来自三份应用任务 CSV，并在页面与交付包中复用。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1254-126785",
        nodeId: "1254:126785",
        imageAppicon: "227:23815",
        iconWithBg: "775:116638",
        dataSources: accessoryDataSources.map(
          (filename) => `data/accessory/${filename}`,
        ),
      },
      variants: [
        {
          name: "应用 24",
          width: 26,
          height: 26,
          radius: "@dimen/r_s",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "应用 40",
          width: 40,
          height: 40,
          radius: "@dimen/r_m1",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "应用 50",
          width: 50,
          height: 50,
          radius: "@dimen/r_m2",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "应用 56",
          width: 56,
          height: 56,
          radius: "@dimen/r_m3",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "快应用 24",
          width: 26,
          height: 26,
          radius: "@dimen/r_full",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "快应用 40",
          width: 40,
          height: 40,
          radius: "@dimen/r_full",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "快应用 50",
          width: 50,
          height: 50,
          radius: "@dimen/r_full",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "快应用 56",
          width: 56,
          height: 56,
          radius: "@dimen/r_full",
          resource: "@layout/lenovo_accessory_image_appicon",
        },
        {
          name: "IconWhithBg / m / 圆",
          width: 26,
          height: 26,
          radius: "@dimen/r_full",
          resource: "@layout/lenovo_accessory_icon_with_bg_round",
        },
        {
          name: "IconWhithBg / m / 默认",
          width: 32,
          height: 32,
          radius: "@dimen/r_s1",
          resource: "@layout/lenovo_accessory_icon_with_bg_default",
        },
      ],
      rules: [
        "应用图标支持 24/40/50/56 四档；24 档应用形状为 r_s，其他应用档位分别使用 r_m1/r_m2/r_m3。",
        "快应用四档均使用 r-full 圆形裁切；边框使用 ui-basic/line/1，宽度 0.6dp。",
        "IconWhithBg 的 m/圆为 26dp、r-full；m/默认为 32dp、r-s1，使用 graphite/4 到 graphite/6 渐变和 0.6dp 描边。",
        "IconWhithBg 内部必须使用可替换的 icon-leading 槽位，不得固定使用星星或其他具体图标。",
        "应用数据源独立维护在基础变量/应用数据源；数据卡片只显示应用名称与一句话描述，不显示分类和等级。",
        "应用名称、包名、简介、描述和图标 URL 全部来自统一 accessory-apps.json，不在组件中硬编码。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_line_1",
          "@color/on_accent_default",
          "@color/ui_basic_fill_element_2",
          "@color/functional_graphite_4",
          "@color/functional_graphite_6",
        ],
        dimensions: [
          "@dimen/size_20",
          "@dimen/size_24",
          "@dimen/size_26",
          "@dimen/size_40",
          "@dimen/size_50",
          "@dimen/size_56",
          "@dimen/r_s",
          "@dimen/r_s1",
          "@dimen/r_m1",
          "@dimen/r_m2",
          "@dimen/r_m3",
          "@dimen/r_full",
          "@dimen/size_8",
          "@dimen/size_16",
          "@dimen/size_18",
        ],
        typography: ["@dimen/size_12", "@style/Type.Body1.Regular"],
      },
      figmaMapping: {
        layout: {
          "应用 24": "26 x 26 / r_s",
          "应用 40": "40 x 40 / r_m1",
          "应用 50": "50 x 50 / r_m2",
          "应用 56": "56 x 56 / r_m3",
          快应用: "same sizes / r-full",
          "IconWhithBg / m / 圆": "26 x 26 / r-full",
          "IconWhithBg / m / 默认": "32 x 32 / r-s1",
        },
        colors: {
          border: "@color/ui_basic_line_1",
          iconWithBgDefault: "@color/functional_graphite_4..6",
          iconWithBgRound: "@color/ui_basic_fill_element_2",
        },
        data: {
          source: "generated/data/accessory-apps.json",
          count: 165,
          fields: [
            "packageName",
            "appName",
            "intro",
            "description",
            "iconUrl",
            "sourceFile",
          ],
        },
      },
      components: [
        "lenovo_accessory_image_appicon.xml",
        "lenovo_accessory_icon_with_bg_round.xml",
        "lenovo_accessory_icon_with_bg_default.xml",
      ],
      drawables: [
        "lenovo_accessory_image_appicon_bg.xml",
        "lenovo_accessory_icon_with_bg_round.xml",
        "lenovo_accessory_icon_with_bg_default.xml",
      ],
      iconFiles: [],
      dataFiles: ["data/accessory-apps.json"],
    },
    {
      id: "list",
      name: "List",
      cnName: "应用列表",
      description:
        "ListItemApp 应用列表，标题和一句话描述统一来自 accessory-apps.json。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1254-126855",
        nodeId: "1254:126855",
        listItemApp: "1013:104927",
        listItemAppElement: "227:21743",
        appList: "1013:105862",
      },
      variants: [
        {
          name: "应用集页面 / 卡片",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_collection_card",
        },
        {
          name: "应用列表 / 3 个形态",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_app_item",
        },
        {
          name: "应用卡片列表",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_app_card",
        },
        {
          name: "多文本列表组",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_multi_text_group",
        },
        {
          name: "单文本列表组",
          width: 332,
          height: 56,
          resource: "@layout/lenovo_list_single_text_group",
        },
        {
          name: "Section Title / SupText",
          width: 332,
          height: 24,
          resource: "@layout/lenovo_list_section_title",
        },
      ],
      rules: [
        "List 必须按 Figma 子集拆分展示，不得把应用集页面/卡片、应用列表、应用卡片列表、多文本列表组和单文本列表组合并成一个切换状态。",
        "应用列表包含 3 个形态：单文本、标题 + 一句话描述的多文本、应用卡片；三者都使用统一应用数据源。",
        "ListItemAppPage Element 固定 80dp，完整展示首页常规、首页常规 + Tag、搜索结果、搜索结果 + Tag、搜索中五种形态；按压只缩放内容至 0.96、透明度 80%，DividerInRow 保持不动。",
        "ListItemAppPage Element 复用 Accessory Image 56dp、Button default / white / blue M 与 DividerInRow；应用深色无新增背景，文字固定使用深色模式层级。",
        "应用深色 Tag 不得覆写为白色：社交使用 functional/purple/1 + functional/purple/5，时效使用 functional/teal/1 + functional/teal/6。",
        "应用集页面/卡片和应用卡片列表使用 Accessory/imageAppicon 56dp；常规列表项高度 80dp，单文本列表项高度 56dp。",
        "AppCollectionElement 的 M/S 图标必须直接复用 Accessory Image / 应用图标：M=Accessory Image 应用 56dp（r_m3），S=Accessory Image 应用 50dp（r_m2），不得在 List 中另写圆角。",
        "SectionTitleBar 包含可选尾缀 SectionTitleBarRight / Disclosure，合法形态只有无尾缀、仅 Icon、Icon + 文字；禁止只有文字的尾缀形态。",
        "SectionTitleBar 大标题使用 Title 1 / Bold、16sp / 22sp、ui-basic/text/1；小标题和 Disclosure 使用 Title 1 / Regular、16sp / 22sp、ui-basic/text/2。",
        "Section Title 与 SupText 是独立子集元素，可被列表组复用；Section Title 使用标题文本，SupText 使用辅助说明文本。",
        "应用名称使用 16sp、Bold、22dp 行高；一句话描述使用 12sp、Regular；数据展示只读取 accessory-apps.json，不在组件中硬编码。",
        "应用名称、包名、简介、描述和图标 URL 全部来自统一 accessory-apps.json，页面不展示分类和等级作为组件字段。",
        "全局来源规则：所有内容元素必须来自已登记的组件、Figma 映射或基础变量；未映射元素、临时新增组件和擅自新增/修改基础变量必须在下载前置核查中失败并禁止导出。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/ui_basic_fill_element_2",
          "@color/functional_green_6",
          "@color/functional_purple_6",
          "@color/functional_red_6",
          "@color/ui_basic_line_1",
        ],
        dimensions: [
          "@dimen/h_xl",
          "@dimen/size_56",
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_3",
          "@dimen/g_list_item_2",
          "@dimen/g_list_item_3",
          "@dimen/r_m3",
          "@dimen/h_m1",
          "@dimen/mw_button_m2",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@style/Type.Title1.Regular",
          "@style/Type.Subtitle2.Regular",
          "@style/Type.Button1.Regular",
        ],
      },
      figmaMapping: {
        appCollectionElement: {
          node: "315:97149",
          structure: ["Icon", "应用名称", "Button"],
          categories: ["应用", "应用深色卡", "小游戏"],
          sizes: ["M", "S"],
          minWidths: { M: "82dp", S: "76dp" },
          textWidth: "100% of available container width",
          titleTypography: "12sp / Regular",
          iconSizes: { M: "56 x 56", S: "50 x 50" },
          iconSource: {
            component: "Accessory Image",
            node: "227:23815",
            variants: {
              M: "应用 56 · r_m3",
              S: "应用 50 · r_m2",
              gameM: "快应用 56 · r_full（999）",
              gameS: "快应用 50 · r_full（999）",
            },
          },
          surface: "transparent · no stroke · no radius",
          elementGap: "8dp",
          componentCount: 6,
          appButton: "Button / default / M、S",
          darkAppButton: "Button / white / M、S",
          gameButton: "Button / blue / M、S / 秒玩",
          buttonSources: [
            "button-default-m",
            "button-default-s",
            "button-white-m",
            "button-white-s",
            "button-blue-m",
            "button-blue-s",
          ],
          pressed: { scale: 0.96, opacity: 0.8 },
        },
        layout: {
          "ListItemAppPage Element": "332 x 80",
          "ListItemAppPage Variants": [
            "1013:104926",
            "1013:104925",
            "1013:104928",
            "1013:105014",
            "1013:104989",
          ],
          "Accessory/imageAppicon": "56 x 56",
          SectionTitleBar: "40dp",
          "Section Title": "332 x 24",
          SupText: "12sp / Regular",
          title: "Type.Title1.Bold",
          description: "Type.Subtitle2.Regular",
          button: "Button / M",
        },
        typography: {
          SectionTitleBar: {
            large: "Type.Title1.Bold · 16sp / 22sp · ui-basic/text/1",
            small: "Type.Subtitle1.Bold · 12sp / Auto · ui-basic/text/2",
            disclosure:
              "Type.Subtitle1.Regular · 12sp / Auto · ui-basic/text/2",
            disclosureGap: "0dp",
            leftPadding:
              "spacing_screen_margin_phone / spacing_screen_margin_pad",
            rightPadding:
              "spacing_app_group_padding_phone / spacing_app_group_padding_pad",
          },
        },
        variants: {
          "应用集页面 / 卡片": "1013:104927",
          SectionTitleBar: "232:41237",
          "SectionTitleBarRight / Disclosure": "232:41237",
          "应用列表 / 3 个形态": "1013:104926 · 1013:104925 · 1013:104928",
          应用卡片列表: "1013:105862",
          多文本列表组: "1013:104928",
          单文本列表组: "1013:104989",
          "Section Title / SupText": "227:21743",
        },
        data: {
          source: "generated/data/accessory-apps.json",
          count: 165,
          fields: [
            "appName",
            "intro",
            "description",
            "packageName",
            "level",
            "category",
            "iconUrl",
          ],
        },
      },
      surfaceRules: [
        "AppCollectionElement 是内容元素，不是卡片容器；自身不得添加描边、圆角或背景色，只保留元素布局、组件间距和按压交互。",
      ],
      sectionTitleBarRules: [
        "SectionTitleBar 必须完整展示 6 个独立变体：大标题无尾缀、大标题仅 Icon、大标题 Icon + 文字、小标题无尾缀、小标题仅 Icon、小标题 Icon + 文字。",
        "大标题使用 16sp Bold；小标题使用 12sp Bold；尾缀文本使用 12sp Regular。",
        "SectionTitleBar 左侧内距使用 screen_margin，右侧内距使用 app_group_padding，均按 Phone / Pad 响应。",
        "SectionTitleBarRight / Disclosure 中 Icon 与文字间距固定为 0dp；只有文字的尾缀不合法。",
        "SectionTitleBar Disclosure 热区为 20dp，内部 Icon 为 16dp。",
      ],
      collectionGroupRules: [
        "应用集页面 / 卡片组集合包含小游戏、默认、沉浸式 3 组，每组默认展示 14 个 AppCollectionElement M。",
        "组内 AppCollectionElement M 间距固定为 0；组与组之间使用响应式 responsive-list_item_padding，并支持横向滑动。",
        "组标题使用 SectionTitleBar，不额外添加轮廓描边。",
      ],
      sourceContract: {
        requireExistingComponents: true,
        rejectUnmappedElements: true,
        rejectBaseTokenChanges: true,
      },
      globalVariableContract: {
        rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
        source: "tokens/variables/latest/*.xml",
        requireExactBaseVariableSet: true,
        allowComponentReferencesOnly: true,
        rejectLocalTokenDefinitions: true,
      },
      components: [
        "lenovo_list_collection_card.xml",
        "lenovo_list_app_item.xml",
        "lenovo_list_app_card.xml",
        "lenovo_list_multi_text_group.xml",
        "lenovo_list_single_text_group.xml",
        "lenovo_list_section_title.xml",
        "lenovo_list_section_title_bar.xml",
      ],
      drawables: ["lenovo_list_app_item_bg.xml"],
      iconFiles: ["ic_chevron-right_outline.svg"],
      dataFiles: ["data/accessory-apps.json"],
    },
    {
      id: "search",
      name: "Search",
      cnName: "搜索",
      description:
        "SearchField 搜索组件，支持 Resting、active1、active2 和 value 四种状态。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=469-71046",
        nodeId: "469:71046",
        searchField: "469:71046",
        resting: "469:71045",
        active1: "825:137403",
        active2: "825:137417",
        value: "1104:158405",
      },
      variants: [
        {
          name: "Resting",
          width: 288,
          height: 40,
          resource: "@layout/lenovo_search_field_resting",
        },
        {
          name: "active1",
          width: 288,
          height: 40,
          resource: "@layout/lenovo_search_field_active1",
        },
        {
          name: "active2",
          width: 288,
          height: 40,
          resource: "@layout/lenovo_search_field_active2",
        },
        {
          name: "value",
          width: 288,
          height: 40,
          resource: "@layout/lenovo_search_field_value",
        },
      ],
      rules: [
        "SearchField 通用组件样件为 288 x 40dp；搜索页面实例宽度按 spec/search-page-spec.md 适配，使用 r-full 和 0.6dp line/4 边框。",
        "Resting 使用 floating overlay 渐变和 ui-basic/text-2 占位文字；渐变两端必须引用 ui-advanced/gradient/floating-overlay-s1/s2 的 Light/Dark 成对颜色。",
        "SearchField 阴影必须引用效果样式 shadow-floating，不得在组件或 Demo 中硬编码阴影值。",
        "active1 为渐变光标 + ui-basic/text-2 文字；active2 为 ui-basic/text-1 文字 + 渐变光标 + 关闭图标；value 为 ui-basic/text-1 文字 + 关闭图标。",
        "关闭图标 ic_close-circle_filled 的颜色必须使用 ui-basic/text-4，Light/Dark 按同一语义路径成对切换。",
        "图标调用 Icon 组件库的 ic_search_outline 和 ic_close-circle_filled，不在搜索组件中重新绘制。",
        "搜索页面输入态与结果态不显示框内左侧搜索图标，文字左内距size_16，框内右侧保留40dp清空区（图标18dp、text_4）；来源频道静止入口保留既有搜索图标。",
        "页面外部操作顺序为语音/搜索 + 关闭；空输入显示26dp语音图标，有文本显示搜索图标。清空恢复搜索前并显示键盘；结果页点框保留提交词继续编辑，重复提交不重复压栈，关闭退出整条搜索。",
        "Pad横屏来源入口宽344dp，进入搜索后输入框宽288dp，为右侧两颗40dp按钮及responsive/list_item_gap（Pad 16dp）留位；前后左侧起点与400dp浮窗一致。Phone/Pad竖屏及横屏结果页按剩余宽度自适应。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_3",
          "@color/ui_basic_line_4",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_4",
          "@color/ui_advanced_gradient_floating_overlay_s1",
          "@color/ui_advanced_gradient_floating_overlay_s2",
          "@color/functional_blue_6",
          "@color/functional_green_6",
        ],
        dimensions: [
          "@dimen/h_m3",
          "@dimen/r_full",
          "@dimen/g_list_item_1",
          "@dimen/size_16",
          "@dimen/size_18",
          "@dimen/size_22",
          "@dimen/size_40",
        ],
        typography: ["@style/Type.Title1.Regular"],
      },
      effects: ["shadow-floating"],
      figmaMapping: {
        layout: {
          SearchField: "288 x 40",
          "search icon": "22 x 22",
          "close icon": "18 x 18",
          cursor: "2 x 20",
        },
        colors: {
          resting:
            "@color/ui_advanced_gradient_floating_overlay_s1..s2 + @color/ui_basic_text_2",
          active1: "@color/ui_basic_bg_base_3 + @color/ui_basic_text_2",
          active2: "@color/ui_basic_bg_base_3 + @color/ui_basic_text_1",
          value: "@color/ui_basic_bg_base_3 + @color/ui_basic_text_1",
          close: "@color/ui_basic_text_4",
          cursor: "@color/functional_blue_6 -> @color/functional_green_6",
          line: "@color/ui_basic_line_4",
        },
        icons: { search: "ic_search_outline", close: "ic_close-circle_filled" },
      },
      components: [
        "lenovo_search_field_resting.xml",
        "lenovo_search_field_active1.xml",
        "lenovo_search_field_active2.xml",
        "lenovo_search_field_value.xml",
      ],
      drawables: [
        "lenovo_search_field_resting_bg.xml",
        "lenovo_search_field_active_bg.xml",
        "lenovo_search_cursor_bg.xml",
        "ic_search_outline.xml",
        "ic_close_circle_filled.xml",
      ],
      colorFiles: ["lenovo_search_field_text.xml"],
      iconFiles: ["ic_search_outline.svg", "ic_close-circle_filled.svg"],
    },
    {
      id: "switch",
      name: "Switch",
      cnName: "开关",
      description:
        "Switch 支持 on/off 默认态与禁用态，轨道固定为 44 x 24dp，圆点为 18 x 18dp。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145479",
        nodeId: "1293:145479",
        on: "1059:52948",
        off: "1059:53207",
        disabledOn: "1293:145475",
        disabledOff: "1293:145477",
      },
      variants: [
        {
          name: "on / default",
          width: 44,
          height: 24,
          resource: "@layout/lenovo_switch_on",
        },
        {
          name: "off / default",
          width: 44,
          height: 24,
          resource: "@layout/lenovo_switch_off",
        },
        {
          name: "on / disabled",
          width: 44,
          height: 24,
          resource: "@layout/lenovo_switch_on_disabled",
        },
        {
          name: "off / disabled",
          width: 44,
          height: 24,
          resource: "@layout/lenovo_switch_off_disabled",
        },
      ],
      rules: [
        "Switch 轨道固定为 44 x 24dp，圆点为 18 x 18dp，四周保持 3dp 内距；on 圆点必须使用 left = 44 - 18 - 3，确保左右间距一致。",
        "默认 on 使用 functional/green/6 轨道与白色圆点；默认 off 使用 ui-basic/fill/element-2 轨道与白色圆点。",
         "Switch 不使用阴影，轨道与圆点保持纯色平面表现。",
        "禁用态整体透明度为 30%，禁用 on 的圆点额外保持 50% alpha。",
        "点击预览切换 on/off；禁用态不可切换。",
      ],
      tokens: {
        colors: [
          "@color/functional_green_6",
          "@color/ui_basic_fill_element_2",
          "@color/on_accent_default",
        ],
        dimensions: ["@dimen/size_44", "@dimen/size_24", "@dimen/r_full"],
        typography: [],
      },
      figmaMapping: {
        layout: { Switch: "44 x 24" },
        colors: {
          on: "@color/functional_green_6",
          off: "@color/ui_basic_fill_element_2",
          knob: "@color/on_accent_default",
          disabled: "overall 30% alpha",
        },
      },
      components: [
        "lenovo_switch_on.xml",
        "lenovo_switch_off.xml",
        "lenovo_switch_on_disabled.xml",
        "lenovo_switch_off_disabled.xml",
      ],
      drawables: [
        "lenovo_switch_on_bg.xml",
        "lenovo_switch_off_bg.xml",
        "lenovo_switch_knob.xml",
      ],
       effects: [],
    },
    {
      id: "tag",
      name: "Tag",
      cnName: "标签",
      description:
        "Tag 用于表达权威、时效和社交类辅助信息，支持文字标签与图标标签。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-145731",
        nodeId: "1293:145731",
        text: [
          "240:28728",
          "240:28735",
          "240:28739",
          "240:28741",
          "240:28743",
          "240:28733",
          "6034:140420",
          "6189:127597",
        ],
        icon: ["248:43085", "1370:169076", "1370:169084"],
      },
      variants: [
        {
          name: "权威 / 编辑精选",
          width: 46,
          height: 18,
          resource: "@layout/lenovo_tag_editor_choice",
        },
        {
          name: "权威 / 游戏榜 TOP1",
          width: 67,
          height: 18,
          resource: "@layout/lenovo_tag_game_top1",
        },
        {
          name: "时效 / 本周飙升",
          width: 46,
          height: 18,
          resource: "@layout/lenovo_tag_trending",
        },
        {
          name: "时效 / 限时免费",
          width: 46,
          height: 18,
          resource: "@layout/lenovo_tag_limited_free",
        },
        {
          name: "社交 / 50%用户在用",
          width: 69,
          height: 18,
          resource: "@layout/lenovo_tag_in_use",
        },
        {
          name: "社交 / 50%用户在看",
          width: 69,
          height: 18,
          resource: "@layout/lenovo_tag_viewing",
        },
        {
          name: "其他 / 推广",
          width: 26,
          height: 18,
          resource: "@layout/lenovo_tag_promotion",
        },
        {
          name: "警示热门 / 热门",
          width: 26,
          height: 18,
          resource: "@layout/lenovo_tag_warning",
        },
        {
          name: "tag+icon / Default",
          width: 60,
          height: 18,
          resource: "@layout/lenovo_tag_icon",
        },
        {
          name: "tag+icon / Variant2",
          width: 60,
          height: 18,
          resource: "@layout/lenovo_tag_icon_red",
        },
        {
          name: "tag+icon / Variant3",
          width: 60,
          height: 18,
          resource: "@layout/lenovo_tag_icon_neutral",
        },
      ],
      rules: [
        "常规 Tag 高度固定为 18dp，圆角使用 r_tag，内距使用 r_tag（3dp）。",
        "推荐角标 26×16dp，左上 r_s1 / 右下 r_s，渐变使用 tag-recommend-start / tag-recommend-end，文字使用 Figma 矢量资源。",
        "文字使用 font_hyqihei、weight_regular、size_subtitle_10。",
        "权威使用 functional/blue/2 + functional/blue/7；时效使用 functional/teal/2 + functional/teal/7；社交使用 functional/purple/2 + functional/purple/7。",
        "其他（常规）标签使用 functional/graphite/2 + functional/graphite/7；宽度随文案自适应，2 字文案为 26dp。",
        "警示热门标签使用 functional/red/2 + functional/red/7；与红色图标版共用同一 red 色对，并与「其他」同样 26dp 宽。",
        "tag+icon 有 Default / Variant2 / Variant3 三种状态，分别使用 blue/2 + blue/7、red/2 + red/7、ui-basic/fill/element-2 + ui-basic/text-2，并调用 Icon 组件的 star-circle-fill 图标。",
      ],
      tokens: {
        colors: [
          "@color/functional_blue_2",
          "@color/functional_blue_7",
          "@color/functional_teal_2",
          "@color/functional_teal_7",
          "@color/functional_purple_2",
          "@color/functional_purple_7",
          "@color/functional_graphite_2",
          "@color/functional_graphite_7",
          "@color/functional_red_2",
          "@color/functional_red_7",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_text_2",
        ],
        dimensions: [
          "@dimen/r_tag",
          "@dimen/size_18",
          "@dimen/size_subtitle_10",
          "@dimen/size_12",
        ],
        typography: ["@string/font_hyqihei", "@string/weight_regular"],
      },
      figmaMapping: {
        layout: {
          text: "18dp height · 3dp padding · r-tag",
          icon: "12 x 12dp",
        },
        colors: {
          authority: "functional/blue/2 + functional/blue/7",
          timeliness: "functional/teal/2 + functional/teal/7",
          social: "functional/purple/2 + functional/purple/7",
          other: "functional/graphite/2 + functional/graphite/7",
          warning: "functional/red/2 + functional/red/7",
          iconDefault: "functional/blue/2 + functional/blue/7",
          iconVariant2: "functional/red/2 + functional/red/7",
          iconVariant3: "ui-basic/fill/element-2 + ui-basic/text-2",
        },
        typography: { text: "font_hyqihei · regular · subtitle/10" },
      },
      components: [
        "lenovo_tag_editor_choice.xml",
        "lenovo_tag_game_top1.xml",
        "lenovo_tag_trending.xml",
        "lenovo_tag_limited_free.xml",
        "lenovo_tag_in_use.xml",
        "lenovo_tag_viewing.xml",
        "lenovo_tag_promotion.xml",
        "lenovo_tag_warning.xml",
        "lenovo_tag_icon.xml",
        "lenovo_tag_icon_red.xml",
        "lenovo_tag_icon_neutral.xml",
      ],
      drawables: [
        "lenovo_tag_authority_bg.xml",
        "lenovo_tag_timeliness_bg.xml",
        "lenovo_tag_social_bg.xml",
        "lenovo_tag_other_bg.xml",
        "lenovo_tag_warning_bg.xml",
        "lenovo_tag_icon_bg.xml",
        "lenovo_tag_icon_red_bg.xml",
        "lenovo_tag_icon_neutral_bg.xml",
        "ic_tag_star_circle_filled.xml",
      ],
      iconFiles: ["ic_star-circle_filled.svg"],
    },
    {
      id: "menu",
      name: "Menu",
      cnName: "菜单",
      description:
        "Menu 提供带图标的垂直操作列表，支持默认项和 pressed 选中项。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-144522",
        nodeId: "1293:144522",
        menu: "510:54898",
        off: "1081:147461",
        on: "1081:147463",
      },
      variants: [
        {
          name: "pressed=off",
          width: 192,
          height: 40,
          resource: "@layout/lenovo_menu_item",
        },
        {
          name: "pressed=on",
          width: 192,
          height: 40,
          resource: "@layout/lenovo_menu_item_pressed",
        },
      ],
      rules: [
        "Menu 外层宽度 208dp、内距 p-list-item-2、圆角 r-l2，背景使用 ui-basic/bg/base-3，并使用 ui-basic/line-4 描边；菜单项宽度 192dp、高度 h-m3。",
        "Menu 外层阴影必须使用独立效果样式 shadow_card，不得在组件中重新写一套阴影值；Web Demo 引用 --effect-shadow-card，Android 使用对应的 8dp elevation 承载该浮层层级。",
        "菜单项图标槽位为 40dp，icon-leading 使用 22dp，图标颜色必须绑定 ui-basic/text-1，浅色和深色都要同步切换。",
        "pressed=on 使用 ui-basic/fill-element-3 和 r-m3；默认项不使用背景填充。",
        "图标调用 Icon 组件库，示例包含 star、external-link 和 help-circle。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_3",
          "@color/ui_basic_line_4",
          "@color/ui_basic_fill_element_3",
          "@color/ui_basic_text_1",
        ],
        dimensions: [
          "@dimen/p_list_item_2",
          "@dimen/p_button_m2",
          "@dimen/h_m3",
          "@dimen/size_22",
          "@dimen/r_l2",
          "@dimen/r_m3",
        ],
        typography: ["@style/Type.Title1.Regular"],
      },
      figmaMapping: {
        layout: { Menu: "208 x 296", MenuElement: "192 x 40", icon: "22 x 22" },
        colors: {
          menu: "ui-basic/bg/base-3",
          border: "ui-basic/line-4",
          pressed: "ui-basic/fill-element-3",
          icon: "ui-basic/text-1",
          text: "ui-basic/text-1",
          themeRule: "Light/Dark pair by semantic token",
        },
        typography: { text: "Type.Title1.Regular" },
      },
      components: [
        "lenovo_menu.xml",
        "lenovo_menu_item.xml",
        "lenovo_menu_item_pressed.xml",
      ],
      drawables: [
        "lenovo_menu_bg.xml",
        "lenovo_menu_item_bg.xml",
        "lenovo_menu_pressed_bg.xml",
        "ic_menu_star_outline.xml",
        "ic_menu_external_link_outline.xml",
        "ic_menu_help_circle_outline.xml",
      ],
      styleFiles: ["effect_styles.xml"],
    },
    {
      id: "toast",
      name: "Toast",
      cnName: "轻提示",
      description: "Toast 用于轻量操作反馈，包含纯文本和 icon+text 两种变体。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1293-147188",
        nodeId: "1293:147188",
        text: "1293:147190",
        iconText: "1436:171855",
        icon: "ic_check_filled",
      },
      variants: [
        {
          name: "纯文本",
          width: 256,
          height: 48,
          resource: "@layout/lenovo_toast_text",
        },
        {
          name: "icon+text",
          width: 288,
          height: 48,
          resource: "@layout/lenovo_toast_icon_text",
        },
      ],
      rules: [
        "Toast 高度固定 48dp，水平内距 16dp，圆角使用 r-full，描边为 0.6dp ui-basic/line/4。",
        "icon+text 使用 Figma 原始 ic_check_filled，图标 24 x 24dp，图标与文字间距 8dp；纯文本变体不保留图标占位。",
        "文字使用 Type.Subtitle3.Regular：HYQiHei、14sp、Regular，最大宽度 320dp，超出时单行省略。",
        "背景必须引用 ui-advanced/gradient/floating-overlay-s1/s2，文字引用 ui-basic/text/1，阴影引用效果样式 shadow-floating。",
        "Light / Dark 使用同一语义路径成对切换；不新增、不减少基础变量。",
        "HTML Demo 可切换两种变体并触发 300ms 显示交互。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_line_4",
          "@color/ui_advanced_gradient_floating_overlay_s1",
          "@color/ui_advanced_gradient_floating_overlay_s2",
          "@color/functional_green_6",
        ],
        dimensions: [
          "@dimen/h_l1",
          "@dimen/p_list_item_4",
          "@dimen/g_list_item_3",
          "@dimen/size_24",
          "@dimen/size_subtitle_14",
          "@dimen/r_full",
        ],
        typography: [
          "@style/Type.Subtitle3.Regular",
          "@string/font_hyqihei",
          "@string/weight_regular",
        ],
      },
      effects: ["shadow-floating"],
      figmaMapping: {
        layout: {
          纯文本: "256 x 48",
          "icon+text": "288 x 48",
          padding: "16dp",
          gap: "8dp",
          icon: "24 x 24",
          textMaxWidth: "320dp",
          radius: "r-full",
          border: "0.6dp",
        },
        colors: {
          text: "@color/ui_basic_text_1",
          border: "@color/ui_basic_line_4",
          background: "@color/ui_advanced_gradient_floating_overlay_s1 + s2",
        },
        typography: { text: "@style/Type.Subtitle3.Regular" },
        icons: { check: "icons/figma/ic_check_filled.svg" },
      },
      components: ["lenovo_toast_text.xml", "lenovo_toast_icon_text.xml"],
      drawables: ["lenovo_toast_bg.xml", "ic_check_filled.xml"],
      styleFiles: ["effect_styles.xml"],
      iconFiles: ["ic_check_filled.svg"],
    },
    {
      id: "card-groups",
      name: "Card Groups",
      cnName: "卡片组",
      description:
        "重点内容突出卡（沉浸式 / 常规）与小编推荐卡（单个 / 多应用）四种内容卡片组合。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=227-27232",
        nodeId: "227:27232",
        featuredGroup: "227:27232",
        immersive: "227:27141",
        regular: "227:27231",
        editorGroup: "230:27814",
        editorSingle: "227:26345",
        editorMulti: "227:27764",
        dividerInRow: "1081:113650",
      },
      variants: [
        {
          name: "重点内容突出卡 / 沉浸式",
          width: 328,
          height: 246,
          resource: "@layout/lenovo_card_group_featured",
        },
        {
          name: "重点内容突出卡 / 常规",
          width: 328,
          height: 228,
          resource: "@layout/lenovo_card_group_regular",
        },
        {
          name: "小编推荐 / 单个",
          width: 328,
          height: 184,
          resource: "@layout/lenovo_card_group_editor_single",
        },
        {
          name: "小编推荐 / 多应用",
          width: 328,
          height: 246,
          resource: "@layout/lenovo_card_group_editor_multi",
        },
        {
          name: "榜单卡组 / 单行组",
          width: 328,
          height: 155,
          resource: "@layout/lenovo_card_group_ranking_single",
        },
        {
          name: "榜单卡组 / 3行组",
          width: 328,
          height: 243,
          resource: "@layout/lenovo_card_group_ranking_three",
        },
        {
          name: "榜单卡组 / 排行卡",
          width: 328,
          height: 246,
          minWidth: 261,
          resource: "@layout/lenovo_card_group_ranking_card",
        },
        {
          name: "热搜榜单卡",
          width: 328,
          height: 322,
          minWidth: 261,
          resource: "@layout/lenovo_card_group_hot_search",
        },
      ],
      rules: [
        "四种卡片固定 328dp 宽，高度分别为 246 / 228 / 184 / 246dp，圆角统一引用 r_l1。",
        "应用图标必须复用 Accessory Image：50dp、r_m2、0.6dp ui-basic/line/1 描边，不得在卡片内另建图标样式。",
        "按钮必须复用 Button：M 尺寸 66 x 32dp；浅色卡使用 default，暗色卡使用 white。",
        "沉浸式卡与小编推荐卡固定为深色表面，卡内 token 直接作用域到暗色值，不跟随全局主题切换。",
        "沉浸式卡底部为 95dp 渐变遮罩；小编推荐单个卡为 79dp、文本区 65dp；多应用卡为 77dp、文本区 69dp、应用区 80dp。",
        "多应用卡的应用区左右内距 12dp，剩余空间四等分并在每个模块内居中展示图标。",
        "文本区与多应用区之间为 0.6dp 分隔线，左右内距 12dp，颜色引用 ui-basic/line/1。",
        "卡片媒体色取自主视觉图的占比主色（沉浸式与多应用卡各自按封面采样），再叠 50% 黑色遮罩；属于组件媒体值，独立于基础语义变量。改封面即需重新取色，不得沿用上一张封面的颜色。",
        "榜单卡组包含单行组、3行组、排行卡三个子形态，全部复用 ListItemApp：单行组与3行组使用 Page，排行卡使用 Card。",
        "单行组为横向滑动轮播，基础元素复用 AppCollection M（82dp 宽、56dp 图标、默认样式），可左右滑动查看后续项；左右内距由每个 AppCollection 元素自身引用 responsive/list_item_padding（Phone 8dp / Pad 16dp），上下为 spacing/p_list_item_2（8dp），轨道不再重复加内距。",
        "3行组由 3 个 ListItemApp Page 纵向拼接，行间距 0、圆角 0；左右内距只加在承载 5 个组的整条轨道上，左侧 responsive/app_grid_padding（Phone 4dp / Pad 18dp）、右侧 spacing/p_list_item_1（4dp），单个组自身不带左右内距，组与组之间间距为 0。每个 Page 自带 1dp DividerInRow（左右内距 16dp），因此每行占位 81dp。",
        "排行卡宽 328dp、最小宽 261dp、固定高 246dp；标题区为 SectionTitleBar 大（40dp，左右内距沿用组件自身的 screen_margin / app_group_padding），内容区固定 206dp、左右 16dp、上 8dp、下 12dp 内距，两区间距 0，内容区纵向三等分，最多放 3 个 ListItemApp Card。",
        "排行卡背景从 functional 九色中取一色：色值 5 在顶部，色值 1 从 50% 延伸到 100%，整体以 8% 不透明度叠加在两层卡面之上；卡面下层 ui-basic/bg/base-1、上层 ui-advanced/fill/list-item-card（即研发侧 ranking_card_bg）；0.6dp 内描边引用 ui-basic/line-4，圆角 r_l1。",
        "排行卡的段落标题是「榜单类型」：Type.Title1.Regular · 400 + ui-basic/text-2；卡内标题是「卡片名称」：Type.Title1.Bold · 600 + ui-basic/text-1。卡内应用名称 600 + text-1，一句话描述 400 + text-2，图标 50×50 / r_m2（14dp），安装按钮为 Button M 默认样式（66×32、400、fill/element-2 底 + functional/green/6 字）。",
        "榜单卡二级页（排行卡卡内标题进入）页面底色同样两层：下层 ui-basic/bg/base-1、上层 ranking_card_bg；标题栏容器固定 56dp，左侧关闭使用 ButtonFloating（40dp 圆形浮钮 + ic_close)。",
        "排行卡九色分别为 red / orange / yellow / green / teal / blue / purple / vividred / graphite，使用时随机取一色，并保证同一轨道内相邻卡片不同色；颜色族通过背景 drawable 切换。",
        "热搜榜单卡结构为「小标题 + 内容区」；小标题 40dp，内容区由 7 个 ListIteText S 纵向拼接，行间距 0，每行固定 40dp。",
        "热搜榜单卡宽 328dp、最小宽 261dp，高度跟随内容（40 + 7 × 40dp），纯色底 fill/list-item-card + 0.6dp ui-basic/line-1 描边 + r_l1 圆角。",
        "热搜行使用 ListIteText S：前置排名数字 1-7，前三名额外展示 ic_fire_filled，标题单文本 16sp/600/22dp。",
        "热搜榜单卡的行不添加背景、分隔线或圆角，仅由内容区承载。",
      ],
      // 卡片组的横向排布规则（可见卡片数 / 露边 / 间距 / 侧滑）。
      // 现状为草案：数字待设计确认后，把 status 改为 "confirmed" 并清空 open。
      responsiveLayout: {
        status: "draft-pending-confirmation",
        title: "响应式展示规则（草案 v0.1 · 待确认）",
        intro: [
          "适用范围：卡片行在页面中横向排列时的「可见卡片数 / 露边 / 间距 / 侧滑」；卡片高度、卡内内距、字号、圆角不随本条变化。",
          "完整草案（含参考机型核算表、与现有规格的差异对照）见仓库 05-docs/card-groups-responsive-rule.md。",
          "本节为待确认草案，确认前不作为验收依据。",
        ],
        breakpoints: [
          { band: "phone", width: "< 600dp", devices: "手机竖屏 / 手机横屏" },
          {
            band: "pad-A",
            width: "600dp ≤ W < 1080dp",
            devices: "pad 竖屏、小尺寸 pad 横屏、折叠屏展开",
          },
          { band: "pad-B", width: "W ≥ 1080dp", devices: "pad 横屏" },
        ],
        model: {
          formula:
            "cardW = (W_avail − n × gap − peek) / n，其中 W_avail = 窗口宽度 − 2 × screen_margin",
          lines: [
            "`screen_margin`：phone 16dp / pad 30dp。",
            "`gap` = `responsive/list_item_gap`：phone 8dp / pad 16dp。",
            "`peek`（露出下一张卡的边缘宽度）：x.1 档 = `screen_margin` / 2（phone 8dp / pad 15dp）；x.3 档 = 30% × 该卡片最小宽度；x.5 档 = 50% × 该卡片最小宽度（待确认）。",
            "降档顺序：3.x → 2.x → 1.x；降到 1.x 仍低于最小宽度时 cardW = max(minW, W_avail − gap)，并保持可滑动。",
          ],
        },
        cards: [
          {
            name: "重点内容突出卡（沉浸式 246dp / 常规 228dp）",
            phone: "1.1",
            padA: "2.1",
            padB: "3.1",
            minWidth: "328dp",
            gap: "8 / 16dp",
            scroll: "可侧滑",
          },
          {
            name: "小编推荐卡（单个 184dp / 多应用 246dp）",
            phone: "1.1",
            padA: "2.1",
            padB: "3.1",
            minWidth: "328dp",
            gap: "8 / 16dp",
            scroll: "可侧滑",
          },
          {
            name: "榜单卡组 · 3行组（243dp）",
            phone: "1.1",
            padA: "2.1",
            padB: "3.1",
            minWidth: "332dp",
            gap: "0",
            scroll: "可侧滑",
          },
          {
            name: "榜单卡组 · 排行卡（246dp）",
            phone: "1.3",
            padA: "2.3",
            padB: "3.3",
            minWidth: "261dp",
            gap: "8 / 16dp",
            scroll: "可侧滑",
          },
          {
            name: "热搜榜单卡（322dp）",
            phone: "1.5",
            padA: "2",
            padB: "2",
            minWidth: "210dp",
            gap: "8 / 16dp",
            scroll: "仅 phone 可侧滑；pad 固定 2 个，不滑动",
          },
          {
            name: "榜单卡组 · 单行组（155dp）",
            phone: "待补",
            padA: "待补",
            padB: "待补",
            minWidth: "待补",
            gap: "待补",
            scroll: "待补：原口述规则未覆盖单行组",
          },
        ],
        open: [
          "原文每条都把「pad横屏」写了两遍，需确认是否为「pad 竖屏 / pad 横屏」的对应关系。",
          "x.5 档露边按 50% × 最小宽度取值（210dp × 50% = 105dp）是否确认。",
          "360dp 参考机型上重点内容突出卡 / 小编推荐卡、3行组、排行卡会破最小宽度（312 < 328、320 < 332、241.7 < 261）；兜底方案 A/B/C/D 待选，建议 C（phone 档单独定义最小值）。",
          "「侧滑数量最少 6 个卡片」是侧滑启用阈值，还是内容侧的数量要求。",
          "榜单卡组 · 单行组在本次口述规则中缺失，待补。",
          "更宽屏（≥1600dp）继续跟随容器变宽，还是新增档位 / 设置最大宽度。",
          "与既有组件规格冲突待定：热搜榜单卡最小宽度 210dp 与组件规格 261dp；3行组最小宽度 332dp 与组件规格固定 328dp。",
        ],
      },
      tokens: {
        colors: [
          "@color/ui_advanced_fill_list_item_card",
          "@color/ui_basic_bg_base_3",
          "@color/ui_basic_line_1",
          "@color/ui_basic_line_4",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_button_white_1",
          "@color/functional_green_6",
          "@color/on_accent_default",
        ],
        dimensions: [
          "@dimen/r_l1",
          "@dimen/r_m2",
          "@dimen/r_full",
          "@dimen/size_50",
          "@dimen/h_xl",
          "@dimen/h_m2",
          "@dimen/p_list_item_1",
          "@dimen/p_list_item_3",
          "@dimen/g_list_item_4",
          "@dimen/p_list_item_2",
          "@dimen/p_list_item_4",
          "@dimen/size_8",
        ],
        typography: ["@style/Type.Title2.Bold", "@style/Type.Subtitle2.Regular"],
      },
      figmaMapping: {
        layout: {
          "重点内容突出卡 / 沉浸式": "328 x 246 / 遮罩 95",
          "重点内容突出卡 / 常规": "328 x 228 / 图片 148",
          "小编推荐 / 单个": "328 x 184 / 遮罩 79 / 文本 65",
          "小编推荐 / 多应用": "328 x 246 / 图片 172 / 文本 65 / 应用 74",
          "榜单卡组 / 单行组": "328 x 155 / AppCollection 自身内距 8/16 / M 82 x 139 / 横向滑动",
          "榜单卡组 / 3行组": "328 x 243 / Page 320 x 81 x3 / 行间距 0 / 轨道左 app_grid_padding（4/18）右 p_list_item_1（4）、组间 0 / 圆角 0",
          "榜单卡组 / 排行卡": "328 x 246 / 最小 261 / SectionTitleBar 40 + 内容区 206 / Card 296 x 50 x3 / 内容区内距 16 x 12",
          "热搜榜单卡": "328 x 322 / 最小 261 / 小标题 40 + 7 x ListIteText S 40 / 高度跟随内容",
          divider: "0.6 x fill / 左右内距 12",
          icon: "50 x 50 / r_m2",
          button: "66 x 32 / r_full",
        },
        colors: {
          /* 卡面两层：上层 ranking_card_bg，下层 base-1（榜单卡与二级页同口径）。 */
          surface: "ranking_card_bg: @color/ui_advanced_fill_list_item_card over @color/ui_basic_bg_base_1",
          media: "@color/ui_basic_bg_base_3",
          line: "@color/ui_basic_line_1",
          rankingLine: "@color/ui_basic_line_4",
          title: "@color/ui_basic_text_1",
          rankingTitle: "@color/ui_basic_text_2",
          description: "@color/ui_basic_text_2",
          defaultAction: "@color/ui_basic_fill_element_2 + @color/functional_green_6",
          whiteAction: "@color/ui_basic_fill_button_white_1 + @color/on_accent_default",
          mediaGreen: "@color/card_group_media_green",
          mediaScrim: "@color/card_group_media_scrim",
        },
        components: {
          appIcon: "@layout/lenovo_accessory_image_appicon",
          button: "@layout/lenovo_button_default_m / lenovo_button_white_m",
          divider: "@drawable/lenovo_card_group_divider",
          listItemPage: "@layout/lenovo_list_app_item",
          appCollection: "@layout/lenovo_list_collection_card",
          sectionTitleBar: "@layout/lenovo_list_section_title_bar",
          listItemCard: "@layout/lenovo_list_app_card",
          rankingItem: "@layout/lenovo_card_group_ranking_item",
          hotSearchRow: "@layout/lenovo_card_group_hot_search_item",
          hotSearchIcon: "icons/figma/ic_fire_filled.svg",
          rankingSurface:
            "@drawable/lenovo_card_group_ranking_{red|orange|yellow|green|teal|blue|purple|vividred|graphite}",
        },
        sampling: {
          script: "scripts/sample-card-gradients.py",
          method:
            "背景图主色采样：降采样后剔除低饱和/低明度像素，按 4bit 量化取最大桶均值，再叠加 50% 黑色遮罩",
          immersive: "rgb(247, 135, 40) + rgba(0,0,0,0.5)",
          multi: "rgb(28, 72, 66) + rgba(0,0,0,0.5)",
        },
      },
      components: [
        "lenovo_card_group_featured.xml",
        "lenovo_card_group_featured_play.xml",
        "lenovo_card_group_regular.xml",
        "lenovo_card_group_editor_single.xml",
        "lenovo_card_group_editor_multi.xml",
        "lenovo_card_group_editor_multi_play.xml",
        "lenovo_card_group_ranking_single.xml",
        "lenovo_card_group_ranking_three.xml",
        "lenovo_card_group_ranking_three_play.xml",
        "lenovo_card_group_ranking_card.xml",
        "lenovo_card_group_ranking_card_play.xml",
        "lenovo_card_group_ranking_item.xml",
        "lenovo_card_group_ranking_item_play.xml",
        "lenovo_card_group_hot_search.xml",
        "lenovo_card_group_hot_search_item.xml",
        "lenovo_list_app_item_play.xml",
        "lenovo_list_section_title_bar.xml",
        "lenovo_list_section_title.xml",
      ],
      drawables: [
        "lenovo_card_group_surface.xml",
        "lenovo_card_group_regular_surface.xml",
        "lenovo_card_group_media_bg.xml",
        "lenovo_card_group_divider.xml",
        "lenovo_card_group_immersive_scrim.xml",
        "lenovo_card_group_multi_scrim.xml",
        "lenovo_card_group_multi_row_bg.xml",
        "lenovo_card_group_ranking_red.xml",
        "lenovo_card_group_ranking_orange.xml",
        "lenovo_card_group_ranking_yellow.xml",
        "lenovo_card_group_ranking_green.xml",
        "lenovo_card_group_ranking_teal.xml",
        "lenovo_card_group_ranking_blue.xml",
        "lenovo_card_group_ranking_purple.xml",
        "lenovo_card_group_ranking_vividred.xml",
        "lenovo_card_group_ranking_graphite.xml",
        "lenovo_accessory_image_appicon_bg.xml",
        "lenovo_accessory_image_appicon_bg_round.xml",
        "lenovo_button_default_selector.xml",
        "lenovo_button_blue_selector.xml",
        "lenovo_button_white_selector.xml",
        "lenovo_button_secondary_bg.xml",
        "lenovo_button_secondary_pressed_bg.xml",
        "lenovo_button_secondary_disabled_bg.xml",
        "lenovo_button_white_bg.xml",
        "lenovo_button_white_pressed_bg.xml",
        "lenovo_list_app_item_bg.xml",
        "lenovo_list_app_item_press_mask.xml",
        "lenovo_list_app_item_pressed_overlay.xml",
        "ic_chevron_right_outline.xml",
      ],
      colorFiles: [
        "lenovo_card_group_media_colors.xml",
        "lenovo_card_group_ranking_colors.xml",
        "lenovo_button_default_text.xml",
        "lenovo_button_blue_text.xml",
        "lenovo_button_white_text.xml",
      ],
      iconFiles: ["ic_fire_filled.svg"],
    },
    {
      id: "list-app-collection",
      name: "List AppCollection",
      cnName: "应用集元素",
      description:
        "List 基础元素 01：AppCollection · M / S，覆盖应用 / 应用深色 / 小游戏三种模式，M 使用 56dp 图标、S 使用 50dp 图标。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=315-97149",
        nodeId: "315:97149",
        listItemAppElement: "227:21743",
        appList: "1013:105862",
      },
      variants: [
        {
          name: "应用集元素 / M",
          width: 82,
          height: 139,
          resource: "@layout/lenovo_list_collection_card",
        },
        {
          name: "应用集元素 / S",
          width: 76,
          height: 127,
          resource: "@layout/lenovo_list_collection_card",
        },
      ],
      rules: [
        "AppCollection 是内容元素，不是卡片容器；自身不得添加描边、圆角或背景色，只保留元素布局、组件间距和按压交互。",
        "M 使用 Accessory Image 应用 56dp（r_m3），S 使用 Accessory Image 应用 50dp（r_m2）；小游戏形态使用 r_full。",
        "应用 / 应用深色 / 小游戏三种模式的 Button 分别复用 Button default / white / blue M 与 S，按钮背景来自 base_1 的 fill element 变量。",
        "按压反馈复用缩小到 0.96 与透明度 80%，不新增状态背景色。",
        "应用名称与图标全部来自统一 accessory-apps.json，页面不展示分类和等级作为组件字段。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_fill_element_1",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_fill_element_3",
          "@color/functional_green_6",
        ],
        dimensions: [
          "@dimen/h_m1",
          "@dimen/p_button_m1",
          "@dimen/mw_button_m2",
          "@dimen/r_m3",
          "@dimen/r_full",
          "@dimen/g_list_item_3",
        ],
        typography: [
          "@style/Type.Button1.Regular",
          "@dimen/size_subtitle_12",
          "@string/font_hyqihei",
        ],
      },
      figmaMapping: {
        appCollectionElement: {
          node: "315:97149",
          structure: ["Icon", "应用名称", "Button"],
          categories: ["应用", "应用深色卡", "小游戏"],
          sizes: ["M", "S"],
          iconSizes: { M: "56 x 56", S: "50 x 50" },
          iconSource: {
            component: "Accessory Image",
            node: "227:23815",
            variants: {
              M: "应用 56 · r_m3",
              S: "应用 50 · r_m2",
              gameM: "快应用 56 · r_full（999）",
              gameS: "快应用 50 · r_full（999）",
            },
          },
          surface: "transparent · no stroke · no radius",
          elementGap: "8dp",
          componentCount: 6,
          appButton: "Button / default / M、S",
          darkAppButton: "Button / white / M、S",
          gameButton: "Button / blue / M、S / 秒玩",
          pressed: { scale: 0.96, opacity: 0.8 },
        },
        data: {
          source: "generated/data/accessory-apps.json",
          fields: ["appName", "intro", "description", "packageName", "iconUrl"],
        },
      },
      surfaceRules: [
        "AppCollectionElement 是内容元素，不是卡片容器；自身不得添加描边、圆角或背景色，只保留元素布局、组件间距和按压交互。",
      ],
      sourceContract: {
        requireExistingComponents: true,
        rejectUnmappedElements: true,
        rejectBaseTokenChanges: true,
      },
      globalVariableContract: {
        rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
        source: "tokens/variables/latest/*.xml",
        requireExactBaseVariableSet: true,
        allowComponentReferencesOnly: true,
        rejectLocalTokenDefinitions: true,
      },
      components: ["lenovo_list_collection_card.xml"],
      drawables: [
        "lenovo_list_app_item_bg.xml",
        "lenovo_list_app_item_press_mask.xml",
        "lenovo_list_app_item_pressed_overlay.xml",
        "lenovo_button_default_selector.xml",
        "lenovo_button_secondary_bg.xml",
        "lenovo_button_secondary_pressed_bg.xml",
        "lenovo_button_secondary_disabled_bg.xml",
      ],
      iconFiles: [],
      dataFiles: ["data/accessory-apps.json"],
    },
    {
      id: "list-item-app",
      name: "List ListItemApp",
      cnName: "应用列表项",
      description:
        "List 基础元素 02：ListItemApp · Page / Card，Page 固定 332 × 80dp 并覆盖首页常规、搜索结果等形态，Card 固定 296 × 50dp。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1013-104927",
        nodeId: "1013:104927",
        listItemApp: "1013:104927",
        listItemAppElement: "315:95067",
      },
      variants: [
        {
          name: "应用列表 / Page",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_app_item",
        },
        {
          name: "应用卡片 / Card",
          width: 296,
          height: 50,
          resource: "@layout/lenovo_list_app_card",
        },
      ],
      rules: [
        "ListItemAppPage Element 固定 80dp，完整展示首页常规、首页常规 + Tag、搜索结果、搜索结果 + Tag、搜索中五种形态。",
        "应用名称使用 Title 1 Bold · 16sp / 22sp · ui-basic/text/1，一句话描述使用 Subtitle2 Regular · 12sp · ui-basic/text/2。",
        "Page 使用 Accessory Image 56dp（r_m3），Card 使用 Accessory Image 50dp（r_m3）；Card 固定在页面卡片内，不做按压态。",
        "应用深色 Tag 不得覆写为白色：社交使用 functional/purple/1 + functional/purple/5，时效使用 functional/teal/1 + functional/teal/6。",
        "应用名称、一句话描述和图标全部来自统一 accessory-apps.json，组件内不得硬编码。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/ui_basic_line_1",
        ],
        dimensions: [
          "@dimen/h_xl",
          "@dimen/size_56",
          "@dimen/p_list_item_2",
          "@dimen/g_list_item_3",
          "@dimen/r_m3",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@dimen/size_16",
          "@dimen/lineheight_22",
          "@dimen/size_subtitle_12",
          "@string/font_hyqihei",
        ],
      },
      figmaMapping: {
        layout: {
          "ListItemAppPage Element": "332 x 80",
          "ListItemAppCard Element": "296 x 50",
          "Accessory/imageAppicon": "56 x 56",
          title: "Type.Title1.Bold",
          description: "Type.Subtitle2.Regular",
        },
        data: {
          source: "generated/data/accessory-apps.json",
          fields: ["appName", "intro", "description", "packageName", "iconUrl"],
        },
      },
      sourceContract: {
        requireExistingComponents: true,
        rejectUnmappedElements: true,
        rejectBaseTokenChanges: true,
      },
      globalVariableContract: {
        rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
        source: "tokens/variables/latest/*.xml",
        requireExactBaseVariableSet: true,
        allowComponentReferencesOnly: true,
        rejectLocalTokenDefinitions: true,
      },
      components: ["lenovo_list_app_item.xml", "lenovo_list_app_card.xml"],
      drawables: [
        "lenovo_list_app_item_bg.xml",
        "lenovo_list_app_item_press_mask.xml",
        "lenovo_list_app_item_pressed_overlay.xml",
      ],
      iconFiles: [],
      dataFiles: ["data/accessory-apps.json"],
    },
    {
      id: "list-ite-text",
      name: "List ListIteText",
      cnName: "列表文本组",
      description:
        "List 基础元素 03：ListIteText · M / S，双文本与单文本列表组，编号 / 尾缀文本 / 线条全部引用基础变量。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1013-104928",
        nodeId: "1013:104928",
        listItemApp: "1013:104928",
        listItemAppElement: "227:21743",
      },
      variants: [
        {
          name: "多文本列表组 / M",
          width: 332,
          height: 80,
          resource: "@layout/lenovo_list_multi_text_group",
        },
        {
          name: "单文本列表组 / S",
          width: 332,
          height: 56,
          resource: "@layout/lenovo_list_single_text_group",
        },
        {
          name: "Section Title / SupText",
          width: 332,
          height: 24,
          resource: "@layout/lenovo_list_section_title",
        },
      ],
      rules: [
        "ListIteText 只复用 Section Title、SupText、ListItemApp 与 Divider 基础变量，不新增组件。",
        "主标题使用 16sp Bold · ui-basic/text/1，副文本使用 Subtitle2 Regular · 12sp · ui-basic/text/2，尾缀文本使用 ui-basic/text/2，SupText 使用 ui-basic/text/3。",
        "按压态只使用灰底色块与 16dp 圆角，由基础变量拼接，不引入新的颜色或圆角。",
        "线条从文本列最左侧开始向右延伸并吸附在容器底部，不拉通到 icon 左侧。",
        "编号使用 font/D-DIN Exp 16 × 16 容器，字号 14，字重与容器尺寸均引用基础变量。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
          "@color/ui_basic_text_3",
          "@color/ui_basic_fill_element_2",
          "@color/ui_basic_line_1",
        ],
        dimensions: [
          "@dimen/h_xl",
          "@dimen/size_56",
          "@dimen/size_16",
          "@dimen/size_14",
          "@dimen/p_list_item_2",
          "@dimen/g_list_item_3",
          "@dimen/r_m3",
          "@dimen/r_m1",
          "@dimen/r_m2",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@dimen/size_subtitle_12",
          "@dimen/lineheight_22",
          "@string/font_hyqihei",
          "@string/font_d_din_exp",
        ],
      },
      figmaMapping: {
        layout: {
          "ListItemAppPage Element": "332 x 80",
          "应用列表 / 单文本": "332 x 56",
          "Section Title": "332 x 24",
          SupText: "12sp / Regular",
          title: "Type.Title1.Bold",
          description: "Type.Subtitle2.Regular",
        },
        variants: {
          多文本列表组: "1013:104928",
          单文本列表组: "1013:104989",
          "Section Title / SupText": "227:21743",
        },
        data: {
          source: "generated/data/accessory-apps.json",
          fields: ["appName", "intro", "description", "packageName", "iconUrl"],
        },
      },
      sourceContract: {
        requireExistingComponents: true,
        rejectUnmappedElements: true,
        rejectBaseTokenChanges: true,
      },
      globalVariableContract: {
        rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
        source: "tokens/variables/latest/*.xml",
        requireExactBaseVariableSet: true,
        allowComponentReferencesOnly: true,
        rejectLocalTokenDefinitions: true,
      },
      components: [
        "lenovo_list_multi_text_group.xml",
        "lenovo_list_single_text_group.xml",
        "lenovo_list_section_title.xml",
        "lenovo_list_app_item.xml",
      ],
      drawables: [
        "lenovo_list_app_item_bg.xml",
        "lenovo_list_app_item_press_mask.xml",
        "lenovo_list_app_item_pressed_overlay.xml",
      ],
      iconFiles: [],
      dataFiles: ["data/accessory-apps.json"],
    },
    {
      id: "list-section-title-bar",
      name: "List SectionTitleBar",
      cnName: "分区标题栏",
      description:
        "List 基础元素 04：SectionTitleBar M / S，合法尾缀形态只有无尾缀、仅 Icon、Icon + 文字。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=232-41237",
        nodeId: "232:41237",
        listItemAppElement: "227:21743",
      },
      variants: [
        {
          name: "M · 无尾缀",
          width: 332,
          height: 40,
          resource: "@layout/lenovo_list_section_title_bar",
        },
        {
          name: "M · 仅 Icon",
          width: 332,
          height: 40,
          resource: "@layout/lenovo_list_section_title_bar",
        },
        {
          name: "M · Icon + 文字",
          width: 332,
          height: 40,
          resource: "@layout/lenovo_list_section_title_bar",
        },
      ],
      rules: [
        "SectionTitleBar 包含可选尾缀 SectionTitleBarRight / Disclosure，合法形态只有无尾缀、仅 Icon、Icon + 文字；禁止只有文字的尾缀形态。",
        "大标题 M 使用 Title 1 / Bold、16sp / 22sp、ui-basic/text/1；小标题 S 使用 Subtitle1 Bold、12sp、ui-basic/text/2。",
        "尾缀文本使用 Subtitle1 / Regular、12sp、ui-basic/text/2；Icon 与文字间距固定 0dp。",
        "Disclosure 热区 20dp，内部 Icon 16dp，图标使用 icons/figma/ic_chevron-right_outline.svg。",
        "左侧内距使用 spacing_screen_margin，右侧内距使用 spacing_app_group_padding，均按 Phone / Pad 响应。",
      ],
      tokens: {
        colors: ["@color/ui_basic_text_1", "@color/ui_basic_text_2"],
        dimensions: [
          "@dimen/size_20",
          "@dimen/size_16",
          "@dimen/size_8",
        ],
        typography: [
          "@style/Type.Title1.Bold",
          "@style/Type.Subtitle1.Regular",
          "@string/font_hyqihei",
        ],
      },
      figmaMapping: {
        layout: {
          SectionTitleBar: "40dp",
        },
        typography: {
          SectionTitleBar: {
            large: "Type.Title1.Bold · 16sp / 22sp · ui-basic/text/1",
            small: "Type.Subtitle1.Bold · 12sp / Auto · ui-basic/text/2",
            disclosure: "Type.Subtitle1.Regular · 12sp / Auto · ui-basic/text/2",
            disclosureGap: "0dp",
            leftPadding:
              "spacing_screen_margin_phone / spacing_screen_margin_pad",
            rightPadding:
              "spacing_app_group_padding_phone / spacing_app_group_padding_pad",
          },
        },
      },
      sectionTitleBarRules: [
        "SectionTitleBar 必须完整展示 6 个独立变体：大标题无尾缀、大标题仅 Icon、大标题 Icon + 文字、小标题无尾缀、小标题仅 Icon、小标题 Icon + 文字。",
        "SectionTitleBar 左侧内距使用 screen_margin，右侧内距使用 app_group_padding，均按 Phone / Pad 响应。",
        "SectionTitleBarRight / Disclosure 中 Icon 与文字间距固定为 0dp；只有文字的尾缀不合法。",
      ],
      sourceContract: {
        requireExistingComponents: true,
        rejectUnmappedElements: true,
        rejectBaseTokenChanges: true,
      },
      globalVariableContract: {
        rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
        source: "tokens/variables/latest/*.xml",
        requireExactBaseVariableSet: true,
        allowComponentReferencesOnly: true,
        rejectLocalTokenDefinitions: true,
      },
      components: ["lenovo_list_section_title_bar.xml"],
      drawables: [],
      iconFiles: ["ic_chevron-right_outline.svg"],
      dataFiles: [],
    },
    {
      id: "sidebar",
      name: "Sidebar",
      cnName: "分类栏",
      description:
        "分类页左侧分类栏：顶部、中部、底部入口统一 56dp，顶部与底部固定，中部列表独立滚动；三处共用一个选中态。Phone 固定 88dp，Pad 宽度由宿主按屏宽 1/6 分配。",
      source: {
        figma:
          "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5168-250472",
        nodeId: "5168:250472",
        categoryPage: "269:59703",
        componentSet: "5168:241564",
        elementSet: "5168:249999",
        elementOff: "5168:249998",
        elementOn: "5168:250000",
      },
      variants: [
        {
          name: "Phone",
          width: 88,
          height: 656,
          resource: "@layout/lenovo_sidebar_phone",
        },
        {
          name: "Pad",
          width: 199,
          height: 656,
          resource: "@layout/lenovo_sidebar_pad",
        },
      ],
      rules: [
        "顶部、中部、底部入口统一 56dp（h_l3）、圆角 r-full，文字 14sp（size/14）、HYQiHei、Type.Body1.Regular 400。",
        "未选中行使用 ui-advanced/fill/list-item-card 白底 + ui-basic/text-2；连续未选中行拼成一段，段首右上角与段尾右下角为 r_m3。",
        "列表末尾保留白色延伸区并补齐可用高度；选中行背景 ui_basic/bg/base_1 + ui-basic/text-1（Figma 5168:250000）。",
        "顶部、中部、底部入口共用同一个选中索引，任意入口被点击时其余入口全部取消选中，同一时间只有一行高亮。",
        "顶部入口与底部入口固定，只有中部列表随可用高度滚动。",
        "Phone 宽度固定 88dp（size_40 + h_l1）；Pad 根节点宽度 match_parent，由宿主把屏宽分成 6 份后分配 1 份，组件内不写死宽度。",
        "浅色 / 深色只切换同一语义变量路径的配对值，不新增、不减少基础变量。",
      ],
      tokens: {
        colors: [
          "@color/ui_basic_bg_base_1",
          "@color/ui_advanced_fill_list_item_card",
          "@color/ui_basic_text_1",
          "@color/ui_basic_text_2",
        ],
        dimensions: [
          "@dimen/h_l3",
          "@dimen/size_40",
          "@dimen/h_l1",
          "@dimen/r_m3",
          "@dimen/r_full",
          "@dimen/p_button_m2",
        ],
        typography: [
          "@style/Type.Body1.Regular",
        ],
      },
      figmaMapping: {
        layout: {
          "Sidebar / Phone": "88 x 656",
          "Sidebar / Pad": "屏宽 1/6 x 可用高度",
          顶部入口: "56dp",
          中部入口: "56dp",
          底部入口: "56dp",
          radius: "段首右上 / 段尾右下 r_m3 · 入口 r_full",
        },
        colors: {
          surface: "ui-advanced/fill/list-item-card · 未选中行",
          text: "ui-basic/text-1 · 选中行",
          textMuted: "ui-basic/text-2 · 未选中行",
        },
        typography: {
          item: "Type.Body1.Regular · 400",
        },
      },
      components: ["lenovo_sidebar_phone.xml", "lenovo_sidebar_pad.xml"],
      drawables: [
        "lenovo_sidebar_item_bg_start.xml",
        "lenovo_sidebar_item_bg_middle.xml",
        "lenovo_sidebar_item_bg_end.xml",
        "lenovo_sidebar_item_bg_default_start.xml",
        "lenovo_sidebar_item_bg_default_middle.xml",
        "lenovo_sidebar_item_bg_default_end.xml",
        "lenovo_sidebar_item_bg_selected.xml",
      ],
      colorFiles: ["lenovo_sidebar_text_color.xml"],
      iconFiles: [],
      dataFiles: [],
    },
  ];

  writeSystemResources(androidDir);
  writeTabsResources(androidDir);
  writeBottomNavigationResources(androidDir);
  writeBottomActionBarResources(androidDir);
  writeCheckboxOnImageResources(androidDir);
  await writeEmptyStateResources(androidDir);
  writePullToRefreshResources(androidDir);
  writeAccessoryImageResources(androidDir);
  writeListResources(androidDir);
  writeSearchResources(androidDir);
  writeTitleBarSecondaryResources(androidDir);
  writePlayerResources(androidDir);
  writeGridTabResources(androidDir);
  writeSwitchResources(androidDir);
  writeCardGroupResources(androidDir);
  writeTagResources(androidDir);
  writeMenuResources(androidDir);
  writeToastResources(androidDir);
  writeSidebarResources(androidDir);
  for (const componentSpec of componentPackages) {
    writeComponentPackage({ componentSpec, specsDir, packagesDir, androidDir });
  }
  const globalVariableContract = {
    rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
    source: "tokens/variables/latest/*.xml",
    requireExactBaseVariableSet: true,
    allowComponentReferencesOnly: true,
    rejectLocalTokenDefinitions: true,
  };
  for (const filename of fs.readdirSync(specsDir).filter((name) => name.endsWith(".json"))) {
    const specFile = path.join(specsDir, filename);
    const spec = JSON.parse(fs.readFileSync(specFile, "utf8"));
    spec.globalVariableContract = globalVariableContract;
    fs.writeFileSync(specFile, `${JSON.stringify(spec, null, 2)}\n`);
    const packageSpecFile = path.join(packagesDir, spec.id, "spec.json");
    if (fs.existsSync(packageSpecFile)) fs.copyFileSync(specFile, packageSpecFile);
  }
}

function writeComponentPackage({
  componentSpec,
  specsDir,
  packagesDir,
  androidDir,
}) {
  const spec = {
    ...componentSpec,
    platform: ["Android Phone", "Android Pad"],
    globalVariableContract: {
      rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
      source: "tokens/variables/latest/*.xml",
      requireExactBaseVariableSet: true,
      allowComponentReferencesOnly: true,
      rejectLocalTokenDefinitions: true,
    },
    android: {
      baseVariables: "tokens/code.xml",
      baseColorResources: [
        "android/base-colors/values/colors.xml",
        "android/base-colors/values-night/colors.xml",
      ],
      components: componentSpec.components.map(
        (file) => `android/components/${file}`,
      ),
      drawables: componentSpec.drawables.map(
        (file) => `android/drawable/${file}`,
      ),
      animators: (componentSpec.animators || []).map(
        (file) => `android/anim/${file}`,
      ),
      rasterDrawables: (componentSpec.rasterDrawables || []).map(
        (file) => `android/drawable-xxhdpi/${file}`,
      ),
      colors: (componentSpec.colorFiles || []).map(
        (file) => `android/color/${file}`,
      ),
      styles: (componentSpec.styleFiles || []).map((file) => `styles/${file}`),
      data: (componentSpec.dataFiles || []).map((file) =>
        file.startsWith("data/") ? file : `data/${file}`,
      ),
      icons: (componentSpec.iconFiles || []).map(
        (file) => `icons/figma/${file}`,
      ),
    },
    demo: {
      entry: "demo/index.html",
      themeStyles: "demo/tokens.css",
      modes: ["light-phone", "light-pad", "dark-phone", "dark-pad"],
    },
    implementationGuide: "IMPLEMENTATION.md",
  };
  const specFile = path.join(specsDir, `${componentSpec.id}.spec.json`);
  fs.writeFileSync(specFile, `${JSON.stringify(spec, null, 2)}\n`);

  const packageRoot = path.join(packagesDir, componentSpec.id);
  fs.mkdirSync(path.join(packageRoot, "android", "components"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "android", "drawable"), {
    recursive: true,
  });
  if (componentSpec.animators?.length)
    fs.mkdirSync(path.join(packageRoot, "android", "anim"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "android", "color"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "android", "base-colors"), {
    recursive: true,
  });
  fs.mkdirSync(path.join(packageRoot, "android", "responsive"), {
    recursive: true,
  });
  if (componentSpec.iconFiles?.length)
    fs.mkdirSync(path.join(packageRoot, "icons", "figma"), { recursive: true });
  if (componentSpec.styleFiles?.length)
    fs.mkdirSync(path.join(packageRoot, "styles"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "tokens"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "demo"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "references"), { recursive: true });
  if (componentSpec.dataFiles?.length)
    fs.mkdirSync(path.join(packageRoot, "data"), { recursive: true });

  fs.copyFileSync(
    path.join(androidDir, "code.xml"),
    path.join(packageRoot, "tokens", "code.xml"),
  );
  writeComponentResourceSubset(androidDir, packageRoot, componentSpec);
  fs.copyFileSync(specFile, path.join(packageRoot, "spec.json"));
  fs.copyFileSync(
    path.join(outDir, "tokens.css"),
    path.join(packageRoot, "demo", "tokens.css"),
  );
  fs.writeFileSync(
    path.join(packageRoot, "demo", "index.html"),
    componentDemoHtml(componentSpec),
  );
  // List 的 4 个基础元素包与总览包使用与内容区 #list 完全同源的交互 Demo。
  const listDemoScope = listDemoScopeByPackage[componentSpec.id];
  if (listDemoScope) writeListDemoPackageDemo(packageRoot, listDemoScope);
  // 卡片组下载包使用与内容区母版同源的预渲染 Demo。
  if (componentSpec.id === "card-groups") {
    writeCardGroupsDemoPackageDemo(packageRoot);
  }
  fs.writeFileSync(
    path.join(packageRoot, "IMPLEMENTATION.md"),
    componentImplementationGuide(componentSpec),
  );
  fs.writeFileSync(
    path.join(packageRoot, "README.md"),
    componentPackageReadme(componentSpec),
  );

  for (const file of componentSpec.components) {
    fs.copyFileSync(
      path.join(androidDir, "components", file),
      path.join(packageRoot, "android", "components", file),
    );
  }
  for (const file of componentSpec.drawables) {
    fs.copyFileSync(
      path.join(androidDir, "drawable", file),
      path.join(packageRoot, "android", "drawable", file),
    );
  }
  for (const file of componentSpec.animators || []) {
    fs.copyFileSync(
      path.join(androidDir, "anim", file),
      path.join(packageRoot, "android", "anim", file),
    );
  }
  for (const file of componentSpec.rasterDrawables || []) {
    const target = path.join(packageRoot, "android", "drawable-xxhdpi", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(androidDir, "drawable-xxhdpi", file), target);
  }
  for (const file of componentSpec.colorFiles || []) {
    fs.copyFileSync(
      path.join(androidDir, "color", file),
      path.join(packageRoot, "android", "color", file),
    );
  }
  for (const file of componentSpec.dataFiles || []) {
    fs.copyFileSync(
      path.join(outDir, file),
      path.join(packageRoot, "data", path.basename(file)),
    );
  }
  for (const file of componentSpec.styleFiles || []) {
    fs.copyFileSync(
      path.join(outDir, "styles", file),
      path.join(packageRoot, "styles", file),
    );
  }
  for (const file of componentSpec.iconFiles || []) {
    const target = path.join(packageRoot, "icons", "figma", file);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(path.join(root, "icons", "figma", file), target);
  }
  writeResponsiveResourceSubset(androidDir, packageRoot, componentSpec);
  if (componentSpec.id === "empty-state") {
    writeEmptyStateXmlSpec(packageRoot);
    writeEmptyStateLoadingIconPreview(packageRoot);
  }
  writePackageGovernanceFiles(packageRoot, componentSpec, spec);
  writeZipPackage(packagesDir, componentSpec.id);
}

/* Loading icon 单独预览：仅展示用户提供的 24dp / 48dp 两份 vector 本体，
   不混入 EmptyState 的标题、说明或 Loading 文案行。 */
function writeEmptyStateLoadingIconPreview(packageRoot) {
  const html = `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>EmptyState Loading Icon</title>
  <link rel="stylesheet" href="./tokens.css" />
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; min-width: 320px; background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); font-family: var(--font-system); }
    .shell { min-height: 100vh; padding: 24px; }
    .toolbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; max-width: 960px; margin: 0 auto 20px; }
    .toolbar h1 { margin: 0; font-size: 24px; }
    .controls { display: flex; gap: 8px; }
    button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); padding: 8px 12px; cursor: pointer; }
    button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .stage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; max-width: 960px; margin: 0 auto; }
    .specimen { display: grid; min-height: 360px; place-items: center; align-content: center; gap: 28px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-l1); background: var(--color-ui-basic-bg-base-3); }
    .icon-wrap { display: grid; place-items: center; }
    .icon-wrap svg { display: block; animation: loading-spin ${LOADING_MOTION.duration}ms ${LOADING_MOTION.easing} infinite; }
    .icon-24 { width: var(--android-size-24); height: var(--android-size-24); }
    .icon-48 { width: var(--android-h-l1); height: var(--android-h-l1); }
    .track { fill: var(--color-ui-basic-line-2); }
    .head { fill: var(--color-ui-basic-text-2); }
    .meta { display: grid; gap: 4px; text-align: center; }
    .meta strong { font-size: 16px; }
    .meta code { color: var(--color-ui-basic-text-3); font: 12px ui-monospace, monospace; }
    @keyframes loading-spin { to { transform: rotate(360deg); } }
    @media (max-width: 640px) { .stage { grid-template-columns: 1fr; } }
    @media (prefers-reduced-motion: reduce) { .icon-wrap svg { animation: none; } }
  </style>
</head>
<body>
  <main class="shell">
    <header class="toolbar">
      <h1>EmptyState · Loading icon</h1>
      <div class="controls">
        <button data-theme="light" class="active" type="button">Light</button>
        <button data-theme="dark" type="button">Dark</button>
      </div>
    </header>
    <section class="stage">
      <article class="specimen">
        <div class="icon-wrap">
          <svg class="icon-24" viewBox="0 0 24 24" aria-label="Loading 24dp" role="img">
            <g>
              <path class="track" d="M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20V22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22V20C16.4183 20 20 16.4183 20 12Z" />
              <path class="head" d="M12 22C6.47715 22 2 17.5228 2 12L4 12C4 16.4183 7.58172 20 12 20L12 22Z" />
            </g>
          </svg>
        </div>
        <div class="meta"><strong>24dp</strong><code>lenovo_empty_state_loading_ring_24.xml</code></div>
      </article>
      <article class="specimen">
        <div class="icon-wrap">
          <svg class="icon-48" viewBox="0 0 24 24" aria-label="Loading 48dp" role="img">
            <g>
              <path class="track" d="M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20V22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22V20C16.4183 20 20 16.4183 20 12Z" />
              <path class="head" d="M12 22C6.47715 22 2 17.5228 2 12L4 12C4 16.4183 7.58172 20 12 20L12 22Z" />
            </g>
          </svg>
        </div>
        <div class="meta"><strong>48dp</strong><code>lenovo_empty_state_loading_ring_48.xml</code></div>
      </article>
    </section>
  </main>
  <script>
    document.querySelectorAll('[data-theme]').forEach((button) => {
      button.addEventListener('click', () => {
        document.documentElement.dataset.theme = button.dataset.theme;
        document.querySelectorAll('[data-theme]').forEach((item) => item.classList.toggle('active', item === button));
      });
    });
  </script>
</body>
</html>
`;
  fs.writeFileSync(
    path.join(packageRoot, "demo", "loading-icon.html"),
    html,
  );
}

function writeEmptyStateXmlSpec(packageRoot) {
  const loading = {
    size24: {
      staticVector: "@drawable/lenovo_empty_state_loading_ring_24",
      animatedVector: "@drawable/lenovo_empty_state_loading",
      size: "@dimen/size_24",
      sizeDp: 24,
      preview: "demo/loading-icon.html",
    },
    size48: {
      staticVector: "@drawable/lenovo_empty_state_loading_ring_48",
      animatedVector: "@drawable/lenovo_empty_state_loading_48",
      size: "@dimen/h_l1",
      sizeDp: 48,
      preview: "demo/loading-icon.html",
    },
  };
  const spec = {
    id: "empty-state-loading",
    parent: "empty-state",
    name: "EmptyState Loading",
    source: {
      figma:
        "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1196-123289",
      verticalNodeId: "1196:123289",
      horizontalNodeId: "1196:123295",
      iconNodeId: "1196:123510",
    },
    entry: {
      size24: {
        staticVector: "@drawable/lenovo_empty_state_loading_ring_24",
        animatedVector: "@drawable/lenovo_empty_state_loading",
      },
      size48: {
        staticVector: "@drawable/lenovo_empty_state_loading_ring_48",
        animatedVector: "@drawable/lenovo_empty_state_loading_48",
      },
      type: "AnimatedVectorDrawable",
      animator: "@anim/lenovo_empty_state_loading_rotate",
    },
    layouts: loading,
    tokens: {
      colors: {
        progress: "@color/ui_basic_text_2",
        track: "@color/ui_basic_fill_element_2",
      },
      dimensions: {
        icon24: "@dimen/size_24",
        icon48: "@dimen/h_l1",
      },
    },
    motion: {
      property: "rotation",
      from: 0,
      to: LOADING_MOTION.rotation,
      duration: `${LOADING_MOTION.duration}ms`,
      durationMs: LOADING_MOTION.duration,
      easing: LOADING_MOTION.easing,
      repeat: "infinite",
      source: "src/layout-rules.js · LOADING_MOTION",
    },
    rules: [
      "本规格只定义 Loading icon 本体，不包含 EmptyState 的标题、说明或 Loading 文案行。",
      "业务布局引用对应尺寸的动画入口：24dp 用 @drawable/lenovo_empty_state_loading，48dp 用 @drawable/lenovo_empty_state_loading_48；不要直接引用静态 vector，也不要自行用 ValueAnimator 驱动旋转。",
      "图标使用原始填充圆环：24dp 内径 2dp，48dp 等比呈现 4dp；底部 90° 为 text-2 深色头，其余为 line-2 track。",
      "24dp 与 48dp 共用 24 viewport；48dp 只放大资源尺寸，不另画第二套路径，保证圆环粗细随尺寸同比变化。",
      "两个 vector 的分组名统一为 page_state_loading_rotator，动画 target 必须指向这个 group。",
      "图标 track 取 ui_basic_line_2，进度弧取 ui_basic_text_2；深浅色由 values / values-night 同名 color 资源切换。",
      `旋转 360deg / ${LOADING_MOTION.duration}ms / ${LOADING_MOTION.easing} / infinite。Android 的 AnimatedVectorDrawable 会直接循环播放，停止时移除 ImageView 或调用 drawable.stop()。`,
      "减少动态效果场景下，可由宿主停掉 animator 并保留静态图标；包内不另造 reduced-motion 变体。",
    ],
    restoration: "docs/XML_RESTORATION.md",
  };
  const resourceTree = [
    "res/",
    "  anim/lenovo_empty_state_loading_rotate.xml",
    "  animator/  (not required; EmptyState uses objectAnimator under res/anim)",
    "  drawable/lenovo_empty_state_loading.xml",
    "  drawable/lenovo_empty_state_loading_48.xml",
    "  drawable/lenovo_empty_state_loading_ring_24.xml",
    "  drawable/lenovo_empty_state_loading_ring_48.xml",
    "  color/",
    "  values/colors.xml",
    "  values-night/colors.xml",
    "  values/component-resources.xml",
  ].join("\n");
  const xmlCode = `<ImageView
    android:id="@+id/emptyStateLoading24"
    android:layout_width="24dp"
    android:layout_height="24dp"
    android:src="@drawable/lenovo_empty_state_loading"
    android:contentDescription="Loading" />

<ImageView
    android:id="@+id/emptyStateLoading48"
    android:layout_width="48dp"
    android:layout_height="48dp"
    android:src="@drawable/lenovo_empty_state_loading_48"
    android:contentDescription="Loading" />`;
  const markdown = `# EmptyState Loading icon · Android XML Spec

本文件只描述 Loading icon 本体，不包含 EmptyState 的标题、说明或 Loading 文案行。

## 1. 资源入口

| 尺寸 | 静态 vector | 动画入口 | 规格 |
| --- | --- | --- | --- |
| 24dp | \`@drawable/lenovo_empty_state_loading_ring_24\` | \`@drawable/lenovo_empty_state_loading\` | viewport 24，填充圆环，底部 90° head |
| 48dp | \`@drawable/lenovo_empty_state_loading_ring_48\` | \`@drawable/lenovo_empty_state_loading_48\` | 与 24dp 同 viewport，资源尺寸 48dp |
| Animator | \`@anim/lenovo_empty_state_loading_rotate\` | 两个动画入口共用 | rotation 0 → ${LOADING_MOTION.rotation}，${LOADING_MOTION.duration}ms linear infinite |

\`\`\`text
${resourceTree}
\`\`\`

## 2. 最小接入代码

\`\`\`xml
${xmlCode}
\`\`\`

## 3. 原始 Vector 结构

两份文件共用原始 24 viewport 和填充路径：

| 尺寸 | viewport | track path | 填充 |
| --- | --- | --- | --- |
| 24dp | 24 × 24 | \`M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20V22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22V20C16.4183 20 20 16.4183 20 12Z\` | \`ui_basic_line_2\` |
| 48dp | 24 × 24 | 同上 | \`ui_basic_line_2\` |

- Group：\`android:name="page_state_loading_rotator"\`
- Track path：\`android:name="page_state_loading_track"\`，\`ui_basic_line_2\`
- Head path：\`android:name="page_state_loading_head"\`，\`ui_basic_text_2\`
- Head：原始底部 90° 填充路径 \`M12 22C6.47715 22 2 17.5228 2 12L4 12C4 16.4183 7.58172 20 12 20L12 22Z\`

## 4. XML 结构约束

- 业务侧按尺寸引用对应动画入口，不要直接引用 static vector。
- \`AnimatedVectorDrawable\` 内层 \`target android:name="page_state_loading_rotator"\` 必须与静态 vector 的 group 同名。
- Motion target 只转 group，不改变 path、stroke、viewport 和 ImageView 的测量尺寸。
- 停掉动画时调用 \`(AnimatedVectorDrawable) image.drawable.stop()\`，或直接移除 ImageView；不要保留第二个 Java / Kotlin 旋转器。
- 减少动态效果：宿主停掉 animator，保留静态图标即可，不新增组件或变体。

## 5. Token 对照

| 属性 | Token / 资源 | 值 |
| --- | --- | --- |
| 进度色 | \`@color/ui_basic_text_2\` | light \`#73000000\` / dark \`#80FFFFFF\` |
| Track 色 | \`@color/ui_basic_line_2\` | light \`#14000000\` / dark \`#24FFFFFF\` |
| 24dp 图标 | \`@dimen/size_24\` | 24dp |
| 48dp 图标 | \`@dimen/h_l1\` | 48dp |

## 6. 动效契约

- Source: \`${spec.motion.source}\`
- Property: \`${spec.motion.property}\`
- Range: \`${spec.motion.from} → ${spec.motion.to}\`
- Duration: \`${spec.motion.duration}\`
- Easing: \`${spec.motion.easing}\`
- Repeat: \`${spec.motion.repeat}\`

## 7. 验收

1. \`lenovo_empty_state_loading_ring_24.xml\` 与 \`lenovo_empty_state_loading_ring_48.xml\` 都使用 24 viewport。
2. 两个 vector 都是填充路径，track 都引用 \`@color/ui_basic_line_2\`，底部 90° head 都引用 \`@color/ui_basic_text_2\`。
3. 两个 \`AnimatedVectorDrawable\` 的 target 都为 \`page_state_loading_rotator\`。
4. \`lenovo_empty_state_loading_rotate.xml\` 使用 \`rotation\`、\`${LOADING_MOTION.duration}\`、\`linear_interpolator\`、\`infinite\`。
5. 接入示例只包含 24 / 48 两个 ImageView，不混入 EmptyState 文案或布局。
6. 所有颜色与尺寸引用来自 \`tokens/code.xml\`，没有 Loading 专属新增 token。
`;
  fs.writeFileSync(path.join(packageRoot, "XML_SPEC.md"), markdown);
  fs.writeFileSync(
    path.join(packageRoot, "empty-state-loading.spec.json"),
    `${JSON.stringify(spec, null, 2)}\n`,
  );
}

function writeTabsResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const assetDir = path.join(root, "icons", "figma", "tabs");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });

  const textItem = (label, index, scroll = false) => `<TextView
        android:layout_width="${scroll ? "wrap_content" : "0dp"}"
        android:layout_height="@dimen/h_m2"
        ${scroll ? "" : 'android:layout_weight="1"'}
        android:gravity="center"
        android:paddingStart="@dimen/p_button_m2"
        android:paddingEnd="@dimen/p_button_m2"
        android:text="${label}"
        android:textColor="${index === 0 ? "@color/ui_basic_text_1" : "@color/ui_basic_text_2"}"
        android:textSize="@dimen/font_size_list_primary_phone"
        android:lineHeight="@dimen/lineheight_22"
        android:fontFamily="@string/font_hyqihei"
        android:textFontWeight="${index === 0 ? "600" : "400"}" />`;
  const textItems = (count, scroll = false) =>
    ["探索", "精选", "排行", "分类", "标签数", "更多"]
      .slice(0, count)
      .map((label, index) => textItem(label, index, scroll))
      .join("\n    ");
  const textLayout = (
    count,
  ) => `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_m2"
    android:paddingStart="@dimen/p_list_item_4"
    android:paddingEnd="@dimen/p_list_item_4"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2"
    android:orientation="horizontal">
    ${textItems(count)}
</LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_text_4.xml"),
    textLayout(4),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_text_5.xml"),
    textLayout(5),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_text_scroll.xml"),
    `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_m2"
    android:paddingStart="@dimen/p_list_item_4"
    android:paddingEnd="@dimen/p_list_item_4"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2"
    android:scrollbars="none">
    <LinearLayout android:layout_width="wrap_content" android:layout_height="match_parent" android:orientation="horizontal">
        ${textItems(6, true)}
    </LinearLayout>
</HorizontalScrollView>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_text_image.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_m2"
    android:paddingStart="@dimen/p_list_item_4"
    android:paddingEnd="@dimen/p_list_item_4"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2"
    android:orientation="horizontal">
    ${textItem("探索", 0)}
    <FrameLayout android:layout_width="0dp" android:layout_height="@dimen/h_m2" android:layout_weight="1">
        <ImageView android:layout_width="46dp" android:layout_height="24dp" android:layout_gravity="center" android:src="@drawable/lenovo_tabs_pencil_3d" android:contentDescription="@null" />
    </FrameLayout>
    ${["精选", "排行", "分类", "标签数"].map((label, index) => textItem(label, index + 1)).join("\n    ")}
</LinearLayout>\n`,
  );

  const segmented = (
    count,
  ) => `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_m3"
    android:paddingStart="@dimen/p_list_item_4"
    android:paddingEnd="@dimen/p_list_item_4"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2"
    android:orientation="horizontal"
    android:background="@drawable/lenovo_tabs_segmented_bg">
    ${textItems(count)}
</LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_segmented_2.xml"),
    segmented(2),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_segmented_3.xml"),
    segmented(3),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_segmented_4.xml"),
    segmented(4),
  );

  const chips = (
    small = false,
    wrap = false,
  ) => `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="${small ? (wrap ? "76dp" : "42dp") : "@dimen/h_m2"}"
    android:paddingStart="@dimen/p_list_item_4"
    android:paddingEnd="@dimen/p_list_item_4"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2"
    android:fillViewport="true">
    <LinearLayout android:layout_width="wrap_content" android:layout_height="match_parent" android:orientation="horizontal" android:gravity="center_vertical">
        <TextView android:layout_width="wrap_content" android:layout_height="${small ? "@dimen/h_m1" : "@dimen/h_m2"}" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:gravity="center" android:text="全部" android:textColor="@color/on_accent_default" android:textSize="@dimen/size_subtitle_14" android:background="@drawable/lenovo_tabs_chip_selected_bg" />
        <TextView android:layout_width="wrap_content" android:layout_height="${small ? "@dimen/h_m1" : "@dimen/h_m2"}" android:layout_marginStart="@dimen/g_list_item_3" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:gravity="center" android:text="智能对话" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_subtitle_14" android:background="@drawable/lenovo_tabs_chip_bg" />
        <TextView android:layout_width="wrap_content" android:layout_height="${small ? "@dimen/h_m1" : "@dimen/h_m2"}" android:layout_marginStart="@dimen/g_list_item_3" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:gravity="center" android:text="文生图" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_subtitle_14" android:background="@drawable/lenovo_tabs_chip_bg" />
    </LinearLayout>
</HorizontalScrollView>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_chips_m.xml"),
    chips(false),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_chips_s.xml"),
    chips(true),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tabs_chips_s_wrap.xml"),
    chips(true, true),
  );

  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tabs_segmented_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_full" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tabs_chip_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="@color/ui_basic_fill_element_2" /><corners android:radius="@dimen/r_full" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tabs_chip_selected_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android"><solid android:color="@color/functional_green_6" /><corners android:radius="@dimen/r_full" /></shape>\n`,
  );

  const svgVector = (
    filename,
    outputName,
    width,
    height,
    color = "@color/ui_basic_text_1",
  ) => {
    const source = fs.readFileSync(path.join(assetDir, filename), "utf8");
    const viewBox =
      source.match(/viewBox="([^"]+)"/)?.[1] || `0 0 ${width} ${height}`;
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="${color}" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${width}dp" android:height="${height}dp" android:viewportWidth="${viewBox.split(" ")[2] || width}" android:viewportHeight="${viewBox.split(" ")[3] || height}">\n${paths}\n</vector>\n`,
    );
  };
  const rootIconDir = path.join(root, "icons", "figma");
  const rootSvgVector = (
    filename,
    outputName,
    width,
    height,
    color = "@color/ui_basic_text_1",
  ) => {
    const source = fs.readFileSync(path.join(rootIconDir, filename), "utf8");
    const viewBox =
      source.match(/viewBox="([^"]+)"/)?.[1] || `0 0 ${width} ${height}`;
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="${color}" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${width}dp" android:height="${height}dp" android:viewportWidth="${viewBox.split(" ")[2] || width}" android:viewportHeight="${viewBox.split(" ")[3] || height}">\n${paths}\n</vector>\n`,
    );
  };
  rootSvgVector(
    "ic_chevron-down_outline.svg",
    "lenovo_tabs_ic_chevron_down.xml",
    16,
    16,
  );
  rootSvgVector(
    "ic_chevron-up_outline.svg",
    "lenovo_tabs_ic_chevron_up.xml",
    16,
    16,
  );
  for (const [sourceName, targetName] of [
    ["pencil-3d.png", "lenovo_tabs_pencil_3d.png"],
    ["3d-sticker.png", "lenovo_tabs_3d_sticker.png"],
    ["color-sticker.png", "lenovo_tabs_color_sticker.png"],
  ]) {
    fs.copyFileSync(
      path.join(assetDir, sourceName),
      path.join(drawablesDir, targetName),
    );
  }
}

function writeSystemResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_system_status_bar.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/p_list_item_6"
    android:paddingStart="@dimen/p_list_item_2"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingEnd="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/r_tag">
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:text="11:35"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_12" />
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_gravity="end"
        android:text="⌁  ▮  ▰"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_12" />
</FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_system_home_indicator.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_s1"
    android:paddingBottom="@dimen/r_tag">
    <View
        android:layout_width="72dp"
        android:layout_height="@dimen/r_tag"
        android:layout_gravity="center|bottom"
        android:background="@drawable/lenovo_system_home_indicator_bg" />
</FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_home_indicator_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_full" />
    <solid android:color="@color/ui_basic_text_3" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_scrollbar.xml"),
    `<inset xmlns:android="http://schemas.android.com/apk/res/android" android:inset="4dp">
    <shape android:shape="rectangle">
        <corners android:radius="@dimen/r_full" />
        <solid android:color="@color/ui_basic_line_3" />
    </shape>
</inset>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_divider.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <size android:height="0.6dp" />
    <solid android:color="@color/ui_basic_line_1" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_divider_block.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <size android:width="1dp" android:height="16dp" />
    <solid android:color="@color/ui_basic_line_1" />
</shape>\n`,
  );
  const overlay = (angle) =>
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><gradient android:type="linear" android:angle="${angle}" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s3" android:centerColor="@color/ui_advanced_gradient_scroll_overlay_s2" android:centerX="0.5" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s1" /></shape>\n`;
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_scroll_overlay_s.xml"),
    overlay(270),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_scroll_overlay_m.xml"),
    overlay(270),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_scroll_overlay_l.xml"),
    overlay(270),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_system_scroll_overlay_bottom.xml"),
    overlay(90),
  );
}

function writeBottomNavigationResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const layout = (
    columns,
    id,
  ) => `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${id}"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:foreground="@drawable/lenovo_bottom_navigation_overlay">
    <!-- 导航条 320 × 56dp；底边到系统底部 insets 顶边固定 14dp。
         下面的 h_s1 高度块是手势导航 inset 的演示占位；接入时由宿主按真实
         insets.bottom 设置高度（三键导航通常 48dp），导航条随 inset 上移，
         不要改成距屏幕底边的固定距离。 -->
    <LinearLayout
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:orientation="vertical">
        <LinearLayout
            android:layout_width="@dimen/width_button_progress"
            android:layout_height="@dimen/h_l3"
            android:layout_gravity="center_horizontal"
            android:layout_marginBottom="@dimen/size_14"
            android:background="@drawable/lenovo_bottom_navigation_bg"
            android:padding="@dimen/p_list_item_1"
            android:orientation="horizontal">
            ${Array.from(
              { length: columns },
              (_, index) => `<LinearLayout
                android:layout_width="0dp"
                android:layout_height="@dimen/h_l1"
                android:layout_weight="1"
                android:gravity="center"
                android:background="@drawable/lenovo_bottom_navigation_item_bg"
                android:clickable="true"
                android:focusable="true"
                android:orientation="vertical">
                <ImageView android:layout_width="26dp" android:layout_height="26dp" android:contentDescription="" android:tint="@color/lenovo_bottom_navigation_icon_tint" />
                <TextView android:layout_width="56dp" android:layout_height="wrap_content" android:gravity="center" android:textSize="10sp" android:textColor="@color/lenovo_bottom_navigation_text_color" />
            </LinearLayout>`,
            ).join("\n            ")}
        </LinearLayout>
        <FrameLayout
            android:layout_width="match_parent"
            android:layout_height="@dimen/h_s1"
            android:paddingBottom="@dimen/p_list_item_1">
            <View
                android:layout_width="72dp"
                android:layout_height="@dimen/r_tag"
                android:layout_gravity="center|bottom"
                android:background="@drawable/lenovo_system_home_indicator_bg" />
        </FrameLayout>
    </LinearLayout>
</FrameLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_bottom_navigation_bar_phone.xml"),
    layout(4, "lenovoBottomNavigationBarPhone"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_bottom_navigation_bar_pad.xml"),
    layout(5, "lenovoBottomNavigationBarPad"),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_bottom_navigation_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_full" />
    <solid android:color="@color/ui_basic_bg_base_1" />
    <stroke android:width="1dp" android:color="@color/ui_basic_line_4" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_bottom_navigation_overlay.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
     <gradient android:angle="90" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s3" android:centerColor="@color/ui_advanced_gradient_scroll_overlay_s2" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s1" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_bottom_navigation_item_bg.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_selected="true" android:drawable="@drawable/lenovo_bottom_navigation_selected_bg" />
    <item android:drawable="@android:color/transparent" />
</selector>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_bottom_navigation_selected_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_full" />
    <solid android:color="@color/ui_basic_fill_element_2" />
</shape>\n`,
  );
  const colorDir = path.join(androidDir, "color");
  fs.mkdirSync(colorDir, { recursive: true });
  fs.writeFileSync(
    path.join(colorDir, "lenovo_bottom_navigation_icon_tint.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_selected="true" android:color="@color/functional_green_6" />
    <item android:color="@color/ui_basic_text_1" />
</selector>\n`,
  );
  fs.writeFileSync(
    path.join(colorDir, "lenovo_bottom_navigation_text_color.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_selected="true" android:color="@color/functional_green_6" />
    <item android:color="@color/ui_basic_text_1" />
</selector>\n`,
  );
}

function writeBottomActionBarResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const colorDir = path.join(androidDir, "color");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.mkdirSync(colorDir, { recursive: true });
  const button = (
    background,
    textColor,
    width = "0dp",
    weight = "1",
    minWidth = "@dimen/mw_button_m3",
  ) => `<Button
            style="@style/Type.Button3.Bold"
            android:layout_width="${width}"
            android:layout_height="@dimen/h_l1"
            android:layout_weight="${weight}"
            android:minWidth="${minWidth}"
            android:background="@drawable/${background}"
            android:text="Button"
            android:textColor="@color/${textColor}" />`;
  const layout = (
    buttons,
    id,
  ) => `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:id="@+id/${id}"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_l3"
    android:foreground="@drawable/lenovo_bottom_action_bar_overlay">
     <LinearLayout
         android:layout_width="match_parent"
        android:layout_height="@dimen/h_l1"
         android:layout_gravity="top"
         android:paddingStart="16dp"
         android:paddingEnd="16dp"
        android:gravity="center"
        android:orientation="horizontal">
        ${buttons}
    </LinearLayout>
    <View
        android:layout_width="72dp"
        android:layout_height="@dimen/r_tag"
        android:layout_gravity="center|bottom"
        android:background="@drawable/lenovo_system_home_indicator_bg" />
</FrameLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_bottom_action_bar_one.xml"),
    layout(
      button(
        "lenovo_button_green_selector",
        "lenovo_button_green_text",
        "320dp",
        "0",
      ),
      "lenovoBottomActionBarOne",
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_bottom_action_bar_two.xml"),
    layout(
      `${button("lenovo_button_default_selector", "lenovo_button_black_text", "154dp", "0")}\n        ${button("lenovo_button_green_selector", "lenovo_button_green_text", "154dp", "0")}`,
      "lenovoBottomActionBarTwo",
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_bottom_action_bar_primary.xml"),
    layout(
      `${button("lenovo_button_default_selector", "lenovo_button_black_text", "99dp", "0")}\n        ${button("lenovo_button_green_selector", "lenovo_button_green_text", "209dp", "0")}`,
      "lenovoBottomActionBarPrimary",
    ),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_bottom_action_bar_overlay.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_scroll_overlay_s1" android:centerColor="@color/ui_advanced_gradient_scroll_overlay_s2" android:endColor="@color/ui_advanced_gradient_scroll_overlay_s3" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(colorDir, "lenovo_bottom_action_default_text.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_enabled="false" android:color="@color/ui_basic_text_4" />
    <item android:state_pressed="true" android:color="@color/ui_basic_text_1" />
    <item android:color="@color/ui_basic_text_1" />
</selector>\n`,
  );
}

function writeCheckboxOnImageResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const assetDir = path.join(root, "icons", "figma", "checkbox");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_checkbox.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="@dimen/size_26"
    android:layout_height="@dimen/size_26"
    android:padding="@dimen/r_tag">
    <View
        android:id="@+id/checkboxBox"
        android:layout_width="@dimen/size_18"
        android:layout_height="@dimen/size_18"
        android:layout_gravity="center"
        android:background="@drawable/lenovo_checkbox_unchecked" />
</FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_checkbox_unchecked.xml"),
    `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><shape android:shape="oval"><solid android:color="@color/on_accent_default" /></shape></item>
    <item android:alpha="0.2"><shape android:shape="oval"><solid android:color="@color/on_lightcolor" /></shape></item>
    <item android:left="0dp" android:top="0dp" android:right="0dp" android:bottom="0dp"><shape android:shape="oval"><solid android:color="@android:color/transparent" /><stroke android:width="2dp" android:color="@color/on_accent_default" /></shape></item>
</layer-list>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_checkbox_checked.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
    <solid android:color="@color/functional_green_6" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_checkbox_disabled.xml"),
    `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:drawable="@drawable/lenovo_checkbox_checked" android:alpha="0.3" />
</layer-list>\n`,
  );
  const writeIconVector = (sourceName, outputName, width, height) => {
    const source = fs.readFileSync(path.join(assetDir, sourceName), "utf8");
    const viewBox =
      source.match(/viewBox="([^"]+)"/)?.[1] || `0 0 ${width} ${height}`;
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="@color/on_accent_default" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${width}dp" android:height="${height}dp" android:viewportWidth="${viewBox.split(" ")[2] || width}" android:viewportHeight="${viewBox.split(" ")[3] || height}">\n${paths}\n</vector>\n`,
    );
  };
  writeIconVector(
    "oic_checkmark_thick_bold.svg",
    "oic_checkmark_thick_bold.xml",
    12,
    12,
  );
  writeIconVector("oic_minus_bold.svg", "oic_minus_bold.xml", 10, 2);
}

async function writeEmptyStateResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const rasterDir = path.join(androidDir, "drawable-xxhdpi");
  const animDir = path.join(androidDir, "anim");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.mkdirSync(rasterDir, { recursive: true });
  fs.mkdirSync(animDir, { recursive: true });
  fs.writeFileSync(
    path.join(rasterDir, "lenovo_empty_state_illustration.png"),
    await sharp(path.join(root, "icons/figma/empty-state/empty-files.svg"))
      .resize(240, 240)
      .png()
      .toBuffer(),
  );
  const spinner = (size, id, drawable) => `<ImageView
        android:id="@+id/${id}"
        android:layout_width="${size}"
        android:layout_height="${size}"
        android:src="@drawable/${drawable}"
        android:contentDescription="Loading" />`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_empty_state.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="300dp"
    android:layout_height="99dp"
    android:gravity="center_horizontal"
    android:orientation="vertical">
    <TextView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center"
        android:text="暂无文件"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_20"
        android:textFontWeight="600" />
    <TextView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/r_tag"
        android:gravity="center"
        android:text="需要补充说明的文案展示"
        android:textColor="@color/ui_basic_text_3"
        android:textSize="@dimen/size_14" />
</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_empty_state_with_button.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="300dp"
    android:layout_height="163dp"
    android:gravity="center_horizontal"
    android:orientation="vertical">
    <TextView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:gravity="center"
        android:text="暂无文件"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_20"
        android:textFontWeight="600" />
    <TextView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/r_tag"
        android:gravity="center"
        android:text="需要补充说明的文案展示"
        android:textColor="@color/ui_basic_text_3"
        android:textSize="@dimen/size_14" />
    <include
        android:id="@+id/emptyStateAction"
        layout="@layout/lenovo_button_black_m"
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/p_list_item_2" />
</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_empty_state_illustration.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="300dp"
    android:layout_height="168dp"
    android:gravity="center"
    android:orientation="vertical">
    <ImageView
        android:layout_width="@dimen/h_xl"
        android:layout_height="@dimen/h_xl"
        android:src="@drawable/lenovo_empty_state_illustration"
        android:scaleType="fitCenter"
        android:contentDescription="@null" />
    <TextView
        android:layout_width="match_parent"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/g_list_item_4"
        android:gravity="center"
        android:text="当前没有下载任务"
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_20"
        android:textFontWeight="500"
        android:includeFontPadding="false" />
    <Button
        style="@style/Type.Button2.Regular"
        android:id="@+id/emptyStateIllustrationAction"
        android:layout_width="wrap_content"
        android:layout_height="@dimen/h_m2"
        android:layout_marginTop="@dimen/size_20"
        android:minWidth="@dimen/mw_button_m3"
        android:minHeight="@dimen/h_m2"
        android:paddingStart="@dimen/p_button_m2"
        android:paddingEnd="@dimen/p_button_m2"
        android:background="@drawable/lenovo_button_black_selector"
        android:text="更多应用"
        android:textColor="@color/lenovo_button_black_text"
        android:textSize="@dimen/size_button_14" />
</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_empty_state_loading_vertical.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="300dp"
    android:layout_height="82dp"
    android:gravity="center_horizontal"
    android:orientation="vertical">
    ${spinner("@dimen/h_l1", "emptyStateLoadingVertical", "lenovo_empty_state_loading_48")}
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginTop="@dimen/g_list_item_4"
        android:fontFamily="@string/font_hyqihei"
        android:lineHeight="@dimen/lineheight_22"
        android:text="Loading..."
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_title_16" />
</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_empty_state_loading_horizontal.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="300dp"
    android:layout_height="24dp"
    android:gravity="center"
    android:orientation="horizontal">
    ${spinner("@dimen/size_24", "emptyStateLoadingHorizontal", "lenovo_empty_state_loading")}
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/g_list_item_2"
        android:fontFamily="@string/font_hyqihei"
        android:lineHeight="@dimen/lineheight_22"
        android:text="Loading..."
        android:textColor="@color/ui_basic_text_2"
        android:textSize="@dimen/size_title_16" />
</LinearLayout>\n`,
  );
  /* Restore the original EmptyState Loading icon from before the two
     template files: a 2dp filled ring at 24dp and a filled bottom-left
     quarter. The 48dp asset keeps the 24 viewport so ImageView scaling
     yields the original 4dp ring thickness. */
  const loadingRing24 = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<!-- Loading ring, 24dp. Filled 2dp ring with a bottom-left 90 degree head. -->',
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
    '    android:width="24dp"',
    '    android:height="24dp"',
    '    android:viewportWidth="24"',
    '    android:viewportHeight="24">',
    '',
    '    <group',
    '        android:name="page_state_loading_rotator"',
    '        android:pivotX="12"',
    '        android:pivotY="12">',
    '',
    '        <path',
    '            android:name="page_state_loading_track"',
    '            android:fillColor="@color/ui_basic_line_2"',
    '            android:pathData="M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20V22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22V20C16.4183 20 20 16.4183 20 12Z" />',
    '',
    '        <path',
    '            android:name="page_state_loading_head"',
    '            android:fillColor="@color/ui_basic_text_2"',
    '            android:pathData="M12 22C6.47715 22 2 17.5228 2 12L4 12C4 16.4183 7.58172 20 12 20L12 22Z" />',
    '    </group>',
    '</vector>',
  ].join("\r\n") + "\r\n";
  const loadingRing48 = [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<!-- Loading ring, 48dp. Same 24 viewport scales the original 2dp ring to 4dp.',
    '     The named group is rotated by lenovo_empty_state_loading_48.xml. -->',
    '<vector xmlns:android="http://schemas.android.com/apk/res/android"',
    '    android:width="48dp"',
    '    android:height="48dp"',
    '    android:viewportWidth="24"',
    '    android:viewportHeight="24">',
    '',
    '    <group',
    '        android:name="page_state_loading_rotator"',
    '        android:pivotX="12"',
    '        android:pivotY="12">',
    '',
    '        <path',
    '            android:name="page_state_loading_track"',
    '            android:fillColor="@color/ui_basic_line_2"',
    '            android:pathData="M20 12C20 7.58172 16.4183 4 12 4C7.58172 4 4 7.58172 4 12C4 16.4183 7.58172 20 12 20V22C6.47715 22 2 17.5228 2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22V20C16.4183 20 20 16.4183 20 12Z" />',
    '',
    '        <path',
    '            android:name="page_state_loading_head"',
    '            android:fillColor="@color/ui_basic_text_2"',
    '            android:pathData="M12 22C6.47715 22 2 17.5228 2 12L4 12C4 16.4183 7.58172 20 12 20L12 22Z" />',
    '    </group>',
    '</vector>',
  ].join("\r\n") + "\r\n";
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_empty_state_loading_ring_24.xml"),
    loadingRing24,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_empty_state_loading_ring_48.xml"),
    loadingRing48,
  );
  const loadingAnimatedVector = (base) =>
    `<animated-vector xmlns:android="http://schemas.android.com/apk/res/android"
    android:drawable="@drawable/${base}">
    <target
        android:name="page_state_loading_rotator"
        android:animation="@anim/lenovo_empty_state_loading_rotate" />
</animated-vector>\n`;
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_empty_state_loading.xml"),
    loadingAnimatedVector("lenovo_empty_state_loading_ring_24"),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_empty_state_loading_48.xml"),
    loadingAnimatedVector("lenovo_empty_state_loading_ring_48"),
  );
  fs.writeFileSync(
    path.join(animDir, "lenovo_empty_state_loading_rotate.xml"),
    `<objectAnimator xmlns:android="http://schemas.android.com/apk/res/android"
    android:duration="${LOADING_MOTION.duration}"
    android:interpolator="@android:anim/linear_interpolator"
    android:propertyName="rotation"
    android:repeatCount="infinite"
    android:repeatMode="restart"
    android:valueFrom="0"
    android:valueTo="${LOADING_MOTION.rotation}"
    android:valueType="floatType" />\n`,
  );
}

function writePullToRefreshResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const iconSource = (filename) =>
    fs.readFileSync(path.join(root, "icons", "figma", filename), "utf8");
  const vector = (filename) => {
    const source = iconSource(filename);
    const width = source.match(/width="([\d.]+)"/)?.[1] || "20";
    const height = source.match(/height="([\d.]+)"/)?.[1] || "20";
    const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 20 20";
    const paths = [...source.matchAll(/<path\b([^>]*)>/g)]
      .map((match) => {
        const attrs = match[1];
        const d = attrs.match(/d="([^"]+)"/)?.[1] || "";
        const alpha = attrs.match(/fill-opacity="([^"]+)"/)?.[1];
        return `    <path android:fillColor="@color/ui_basic_text_1"${alpha ? ` android:fillAlpha="${alpha}"` : ""} android:pathData="${d}" />`;
      })
      .join("\n");
    return `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${width}dp" android:height="${height}dp" android:viewportWidth="${viewBox.split(" ")[2]}" android:viewportHeight="${viewBox.split(" ")[3]}">\n${paths}\n</vector>\n`;
  };
  const states = [
    ["pull_down", "ic_down_outline", "ic_down_outline.svg", "下拉即可刷新"],
    ["release", "oic_arrow_up", "oic_arrow_up.svg", "释放即可刷新"],
    [
      "loading",
      "ic_pull_to_refresh_loading",
      "ic_pull_to_refresh_loading.svg",
      "正在刷新...",
    ],
    [
      "success",
      "ic_pull_to_refresh_success",
      "ic_pull_to_refresh_success.svg",
      "刷新成功",
    ],
  ];
  const layout = (
    icon,
    text,
  ) => `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="72dp"
    android:gravity="center"
    android:orientation="horizontal">
    <ImageView
        android:layout_width="@dimen/size_20"
        android:layout_height="@dimen/size_20"
        android:src="@drawable/${icon}"
        android:contentDescription="@null" />
    <TextView
        android:layout_width="wrap_content"
        android:layout_height="wrap_content"
        android:layout_marginStart="@dimen/g_list_item_1"
        android:fontFamily="@string/font_hyqihei"
        android:text="${text}"
        android:textColor="@color/ui_basic_text_1"
        android:textSize="@dimen/size_subtitle_14"
        android:textFontWeight="400" />
</LinearLayout>\n`;
  for (const [state, icon, filename, text] of states) {
    fs.writeFileSync(
      path.join(componentsDir, `lenovo_pull_to_refresh_${state}.xml`),
      layout(icon, text),
    );
    fs.writeFileSync(path.join(drawablesDir, `${icon}.xml`), vector(filename));
  }
}

function writeAccessoryImageResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_accessory_image_appicon.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="wrap_content"
    android:layout_height="wrap_content"
    android:clipChildren="true">
    <ImageView
        android:id="@+id/accessoryImageAppicon"
        android:layout_width="@dimen/size_40"
        android:layout_height="@dimen/size_40"
        android:background="@drawable/lenovo_accessory_image_appicon_bg"
        android:scaleType="centerCrop"
        android:contentDescription="@null" />
</FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_accessory_image_appicon_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_m1" />
    <stroke android:width="0.6dp" android:color="@color/ui_basic_line_1" />
    <solid android:color="@android:color/transparent" />
</shape>\n`,
  );
  /* 小游戏图标为圆形（r_full）。素材图本身是方形，ImageView 用
     clipToOutline 按背景轮廓裁切；加载缺省底色用 fill/element_1，
     不再加描边，避免深色模式下出现黑边。 */
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_accessory_image_appicon_bg_round.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval">
    <corners android:radius="@dimen/r_full" />
    <solid android:color="@color/ui_basic_fill_element_1" />
</shape>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_accessory_icon_with_bg_round.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/iconWithBgRound" android:layout_width="@dimen/h_m1" android:layout_height="@dimen/h_m1" android:gravity="center" android:background="@drawable/lenovo_accessory_icon_with_bg_round"><FrameLayout android:id="@+id/iconLeading" android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16" /> </FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_accessory_icon_with_bg_default.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:id="@+id/iconWithBgDefault" android:layout_width="@dimen/h_m2" android:layout_height="@dimen/h_m2" android:gravity="center" android:background="@drawable/lenovo_accessory_icon_with_bg_default"><FrameLayout android:id="@+id/iconLeading" android:layout_width="@dimen/size_18" android:layout_height="@dimen/size_18" /> </FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_accessory_icon_with_bg_round.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><solid android:color="@color/ui_basic_fill_element_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_accessory_icon_with_bg_default.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_s1" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_1" /><gradient android:angle="270" android:startColor="@color/functional_graphite_4" android:endColor="@color/functional_graphite_6" /></shape>\n`,
  );
}

function writeListResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  /* ListItemApp · Page（Figma 1013:104926 / 2290:84374）：
     行高 80dp；左侧 Icon 区 80 × 80dp，56dp 图标四周各 12dp；
     Icon 区与内容区列间距 0；右侧内容区右内距 12dp；文本与按钮间距 0。 */
  const listAppItemPage = ({ play = false } = {}) => `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/h_xl"
    android:foreground="@drawable/lenovo_list_app_item_pressed_overlay"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="0dp"
    android:paddingEnd="@dimen/size_12"
    android:background="@drawable/lenovo_list_app_item_bg">
    <FrameLayout
        android:layout_width="@dimen/h_xl"
        android:layout_height="match_parent">
        <ImageView
            android:id="@+id/listAppIcon"
            android:layout_width="@dimen/size_56"
            android:layout_height="@dimen/size_56"
            android:layout_gravity="center"
            android:background="@drawable/${play ? "lenovo_accessory_image_appicon_bg_round" : "lenovo_accessory_image_appicon_bg"}"
            android:clipToOutline="true"
            android:scaleType="centerCrop"
            android:contentDescription="@null" />
    </FrameLayout>
    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="1"
        android:gravity="center_vertical"
        android:orientation="horizontal">
        <LinearLayout
            android:layout_width="0dp"
            android:layout_height="wrap_content"
            android:layout_weight="1"
            android:orientation="vertical">
            <TextView
                android:id="@+id/listAppName"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:textColor="@color/ui_basic_text_1"
                android:textSize="@dimen/size_16"
                android:lineHeight="@dimen/lineheight_22"
                android:fontFamily="@string/font_hyqihei"
                android:textFontWeight="600"
                android:maxLines="1" />
            <TextView
                android:id="@+id/listAppDescription"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:textColor="@color/ui_basic_text_2"
                android:textSize="@dimen/size_subtitle_12"
                android:fontFamily="@string/font_hyqihei"
                android:maxLines="1" />
        </LinearLayout>
        <Button
            android:id="@+id/listAppAction"
            android:layout_width="wrap_content"
            android:layout_height="@dimen/h_m2"
            android:layout_marginStart="0dp"
            android:minWidth="@dimen/mw_button_m3"
            android:minHeight="@dimen/h_m2"
            android:paddingStart="@dimen/p_button_m2"
            android:paddingEnd="@dimen/p_button_m2"
            android:background="@drawable/${play ? "lenovo_button_blue_selector" : "lenovo_button_default_selector"}"
            android:text="${play ? "秒玩" : "安装"}"
            android:textColor="@color/${play ? "lenovo_button_blue_text" : "lenovo_button_default_text"}"
            android:textSize="@dimen/size_button_14" />
    </LinearLayout>
</LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_app_item.xml"),
    listAppItemPage(),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_app_item_play.xml"),
    listAppItemPage({ play: true }),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_list_app_item_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
    <corners android:radius="@dimen/r_m3" />
    <solid android:color="@android:color/transparent" />
</shape>\n`,
  );
  /* ListItemAppPage Element pressed=on（Figma 981:140440）：整行根节点 80% 不透明度，
     DividerInRow 一起变淡。layout 的 alpha 不能绑按压态，因此用 foreground 叠一层
     20% 的页面底色，视觉等价于整行 80%，按钮按压不会命中根节点、不会压整行。 */
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_list_app_item_press_mask.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_basic_bg_base_1" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_list_app_item_pressed_overlay.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android">
    <item android:state_pressed="true" android:alpha="0.2" android:drawable="@drawable/lenovo_list_app_item_press_mask" />
    <item android:drawable="@android:color/transparent" />
</selector>\n`,
  );
  const sectionTitle = `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content" android:gravity="center_vertical" android:orientation="horizontal"><TextView android:id="@+id/sectionTitle" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_14" android:fontFamily="@string/font_hyqihei" android:textFontWeight="600" /><TextView android:id="@+id/sectionSupText" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_subtitle_12" android:fontFamily="@string/font_hyqihei" /></LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_section_title.xml"),
    sectionTitle,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_section_title_bar.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="40dp" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/spacing_screen_margin_phone" android:paddingEnd="@dimen/spacing_app_group_padding_phone"><TextView android:id="@+id/sectionTitleBarTitle" style="@style/Type.Title1.Bold" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:textColor="@color/ui_basic_text_1" /><LinearLayout android:id="@+id/sectionTitleBarRight" android:layout_width="wrap_content" android:layout_height="wrap_content" android:gravity="center_vertical" android:orientation="horizontal"><TextView android:id="@+id/sectionTitleBarSupText" style="@style/Type.Subtitle1.Regular" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="@color/ui_basic_text_2" /><FrameLayout android:id="@+id/sectionTitleBarDisclosure" android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginStart="@dimen/size_8"><ImageView android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16" android:layout_gravity="center" android:src="@drawable/ic_chevron_right_outline" android:contentDescription="@null" /></FrameLayout></LinearLayout></LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_collection_card.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="vertical" android:paddingStart="@dimen/spacing_list_item_padding_phone" android:paddingEnd="@dimen/spacing_list_item_padding_phone" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2" android:background="@android:color/transparent"><ImageView android:id="@+id/collectionElementIcon" android:layout_width="wrap_content" android:layout_height="wrap_content" android:contentDescription="@null" /><TextView android:id="@+id/collectionElementTitle" android:layout_width="wrap_content" android:layout_height="wrap_content" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_subtitle_12" android:fontFamily="@string/font_hyqihei" /><Button android:id="@+id/collectionElementButton" style="@style/Type.Button1.Regular" android:layout_width="wrap_content" android:layout_height="@dimen/h_m1" android:minWidth="@dimen/mw_button_m2" android:minHeight="@dimen/h_m1" android:paddingStart="@dimen/p_button_m1" android:paddingEnd="@dimen/p_button_m1" android:background="@drawable/lenovo_button_default_selector" android:textColor="@color/functional_green_6" /></LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_app_card.xml"),
    `<include xmlns:android="http://schemas.android.com/apk/res/android" layout="@layout/lenovo_list_app_item" android:layout_width="match_parent" android:layout_height="wrap_content" />\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_multi_text_group.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"><include layout="@layout/lenovo_list_section_title" /><include layout="@layout/lenovo_list_app_item" /></LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_list_single_text_group.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"><include layout="@layout/lenovo_list_section_title" /><TextView android:id="@+id/listSingleText" android:layout_width="match_parent" android:layout_height="56dp" android:gravity="center_vertical" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" android:fontFamily="@string/font_hyqihei" /></LinearLayout>\n`,
  );
}

function writeSearchResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const colorDir = path.join(androidDir, "color");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.mkdirSync(colorDir, { recursive: true });
  const icon = `<ImageView android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:padding="9dp" android:src="@drawable/ic_search_outline" android:contentDescription="@null" />`;
  const close = `<ImageView android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:padding="11dp" android:src="@drawable/ic_close_circle_filled" android:tint="@color/ui_basic_text_4" android:contentDescription="@null" />`;
  const text = (value, color, weighted = true) =>
    `<TextView android:layout_width="${weighted ? "0dp" : "wrap_content"}" android:layout_height="wrap_content"${weighted ? ' android:layout_weight="1"' : ""} android:fontFamily="@string/font_hyqihei" android:text="${value}" android:textColor="${color}" android:textSize="@dimen/size_16" android:gravity="center_vertical" android:singleLine="true" />`;
  const cursor = (marginStart = false, marginEnd = false) =>
    `<View android:layout_width="2dp" android:layout_height="20dp"${marginStart ? ' android:layout_marginStart="2dp"' : ""}${marginEnd ? ' android:layout_marginEnd="2dp"' : ""} android:background="@drawable/lenovo_search_cursor_bg" />`;
  const layoutRoot = (background, content) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="288dp" android:layout_height="@dimen/h_m3" android:gravity="center_vertical" android:orientation="horizontal" android:background="${background}">${content}</LinearLayout>\n`;
  const figmaPath = (filename) => {
    const svg = fs.readFileSync(
      path.join(root, "icons", "figma", filename),
      "utf8",
    );
    const match = svg.match(/<path[^>]+d="([^"]+)"/);
    if (!match) throw new Error(`Missing path data in ${filename}`);
    return match[1];
  };
  const vectorIcon = (pathData) =>
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="@color/ui_basic_text_1" android:pathData="${pathData}" /></vector>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_search_field_resting.xml"),
    layoutRoot(
      "@drawable/lenovo_search_field_resting_bg",
      `${icon}${text("腾讯元宝", "@color/ui_basic_text_2")}`,
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_search_field_active1.xml"),
    layoutRoot(
      "@drawable/lenovo_search_field_active_bg",
         `${icon}<LinearLayout android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="1" android:gravity="center_vertical" android:orientation="horizontal">${text("腾讯元宝", "@color/ui_basic_text_2")}${cursor(false, true)}</LinearLayout>`,
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_search_field_active2.xml"),
    layoutRoot(
      "@drawable/lenovo_search_field_active_bg",
      `${icon}<LinearLayout android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="1" android:gravity="center_vertical" android:orientation="horizontal">${text("腾讯元宝", "@color/ui_basic_text_1", false)}${cursor(true, false)}</LinearLayout>${close}`,
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_search_field_value.xml"),
    layoutRoot(
      "@drawable/lenovo_search_field_active_bg",
      `${icon}${text("腾讯元宝", "@color/ui_basic_text_1")}${close}`,
    ),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_search_field_resting_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_floating_overlay_s1" android:endColor="@color/ui_advanced_gradient_floating_overlay_s2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_search_field_active_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><solid android:color="@color/ui_basic_bg_base_3" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_search_cursor_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><gradient android:angle="270" android:startColor="@color/functional_blue_6" android:endColor="@color/functional_green_6" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "ic_search_outline.xml"),
    vectorIcon(figmaPath("ic_search_outline.svg")),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "ic_close_circle_filled.xml"),
    vectorIcon(figmaPath("ic_close-circle_filled.svg")),
  );
  fs.writeFileSync(
    path.join(colorDir, "lenovo_search_field_text.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android"><item android:color="@color/ui_basic_text_2" android:state_focused="false" /><item android:color="@color/ui_basic_text_1" android:state_focused="true" /></selector>\n`,
  );
}

function writeTitleBarSecondaryResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const iconVector = (filename, outputName) => {
    const source = fs.readFileSync(
      path.join(root, "icons", "figma", filename),
      "utf8",
    );
    const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 24 24";
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="@color/ui_basic_text_1" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="26dp" android:height="26dp" android:viewportWidth="${viewBox.split(" ")[2] || 24}" android:viewportHeight="${viewBox.split(" ")[3] || 24}">\n${paths}\n</vector>\n`,
    );
  };
  const floating = (icon, spacing = null) =>
    `<FrameLayout${spacing ? ` android:layout_marginStart="@dimen/spacing_list_item_gap_${spacing}"` : ""} android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:background="@drawable/lenovo_titlebar_floating_bg" android:elevation="6dp"><ImageView android:layout_width="@dimen/size_26" android:layout_height="@dimen/size_26" android:layout_gravity="center" android:src="@drawable/lenovo_titlebar_ic_${icon}" android:contentDescription="@null" /></FrameLayout>`;
  const searchField = `<LinearLayout android:layout_width="0dp" android:layout_height="@dimen/h_m3" android:layout_weight="1" android:gravity="center_vertical" android:orientation="horizontal" android:background="@drawable/lenovo_search_field_resting_bg"><ImageView android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:padding="9dp" android:src="@drawable/lenovo_titlebar_ic_search" android:contentDescription="@null" /><TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:fontFamily="@string/font_hyqihei" android:text="腾讯元宝" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_title_16" android:gravity="center_vertical" android:singleLine="true" /></LinearLayout>`;
  const layoutRoot = (content, width = "match_parent", height = "56dp") =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="${width}" android:layout_height="${height}" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/spacing_app_group_padding_phone" android:paddingEnd="@dimen/spacing_app_group_padding_phone" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2">${content}</LinearLayout>\n`;
  const centered = (actions, spacing = "phone", height = "56dp") =>
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="${height}" android:paddingStart="@dimen/spacing_app_group_padding_${spacing}" android:paddingEnd="@dimen/spacing_app_group_padding_${spacing}" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2"><FrameLayout android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:layout_gravity="start|center_vertical" android:background="@drawable/lenovo_titlebar_floating_bg"><ImageView android:layout_width="@dimen/size_26" android:layout_height="@dimen/size_26" android:layout_gravity="center" android:src="@drawable/lenovo_titlebar_ic_chevron_left" android:contentDescription="@null" /></FrameLayout><TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="center" android:fontFamily="@string/font_hyqihei" android:text="页面名称" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_title_16" android:textStyle="bold" /><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="end|center_vertical" android:gravity="center_vertical" android:orientation="horizontal" android:layout_marginStart="40dp">${actions}</LinearLayout></FrameLayout>\n`;

  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_search.xml"),
    layoutRoot(
      `${searchField}<Space android:layout_width="@dimen/g_list_item_3" android:layout_height="1dp" />${floating("close")}`,
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_default.xml"),
    layoutRoot(
      `${searchField}<Space android:layout_width="@dimen/g_list_item_3" android:layout_height="1dp" />${floating("download")}`,
    ),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_title.xml"),
    centered(`${floating("search")}${floating("download", "phone")}`),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_detail.xml"),
    centered(`${floating("download")}${floating("more", "phone")}`),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_topic.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="56dp" android:paddingStart="@dimen/spacing_app_group_padding_phone" android:paddingEnd="@dimen/spacing_app_group_padding_phone" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2"><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="end|center_vertical" android:gravity="center_vertical" android:orientation="horizontal">${floating("external_link")}${floating("close", "phone")}</LinearLayout></FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_popup.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="56dp" android:paddingStart="@dimen/spacing_app_group_padding_phone" android:paddingEnd="@dimen/spacing_app_group_padding_phone" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2"><TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="center" android:fontFamily="@string/font_hyqihei" android:text="页面名称" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_title_16" android:textStyle="bold" /><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:layout_gravity="end|center_vertical" android:gravity="center_vertical" android:orientation="horizontal">${floating("close")}</LinearLayout></FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_phone.xml"),
    `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="56dp"><include android:layout_width="match_parent" android:layout_height="56dp" layout="@layout/lenovo_title_bar_secondary_title" /></FrameLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_title_bar_secondary_pad.xml"),
    centered(
      `${floating("search")}${floating("download", "pad")}`,
      "pad",
      "86dp",
    ),
  );
  const landscapeSearchField = searchField.replace(
    'android:layout_width="0dp" android:layout_height="@dimen/h_m3" android:layout_weight="1"',
    'android:layout_width="288dp" android:layout_height="@dimen/h_m3"',
  );
  fs.writeFileSync(
    path.join(
      componentsDir,
      "lenovo_title_bar_secondary_mode_pad_landscape.xml",
    ),
    centered(
      `${landscapeSearchField}${floating("download", "pad")}`,
      "pad",
      "86dp",
    ),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_titlebar_floating_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_floating_overlay_s1" android:endColor="@color/ui_advanced_gradient_floating_overlay_s2" /></shape>\n`,
  );
  iconVector("ic_search_outline.svg", "lenovo_titlebar_ic_search.xml");
  iconVector("ic_close_outline.svg", "lenovo_titlebar_ic_close.xml");
  iconVector(
    "ic_external-link_outline.svg",
    "lenovo_titlebar_ic_external_link.xml",
  );
  iconVector("ic_download_outline.svg", "lenovo_titlebar_ic_download.xml");
  iconVector(
    "ic_chevron-left_outline.svg",
    "lenovo_titlebar_ic_chevron_left.xml",
  );
  iconVector("ic_more-horizontal_outline.svg", "lenovo_titlebar_ic_more.xml");
}

function writePlayerResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const iconVector = (filename, outputName, size) => {
    const source = fs.readFileSync(
      path.join(root, "icons", "figma", "player", filename),
      "utf8",
    );
    const viewBox =
      source.match(/viewBox="([^"]+)"/)?.[1] || `0 0 ${size} ${size}`;
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="@color/on_accent_default" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="${size}dp" android:height="${size}dp" android:viewportWidth="${viewBox.split(" ")[2] || size}" android:viewportHeight="${viewBox.split(" ")[3] || size}">\n${paths}\n</vector>\n`,
    );
  };
  const background = (name, color) =>
    fs.writeFileSync(
      path.join(drawablesDir, `${name}.xml`),
      `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><solid android:color="${color}" /></shape>\n`,
    );
  const buttonLayout = (name, size, icon, backgroundName) =>
    fs.writeFileSync(
      path.join(componentsDir, `${name}.xml`),
      `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="${size}dp" android:layout_height="${size}dp" android:background="@drawable/${backgroundName}"><ImageView android:layout_width="${icon}dp" android:layout_height="${icon}dp" android:layout_gravity="center" android:src="@drawable/lenovo_player_triangle_${size === 48 ? "s" : "m"}" android:contentDescription="@null" /></FrameLayout>\n`,
    );
  iconVector(
    "oic_player_triangle_right_fill_s.svg",
    "lenovo_player_triangle_s.xml",
    24,
  );
  iconVector(
    "oic_player_triangle_right_fill_m.svg",
    "lenovo_player_triangle_m.xml",
    32,
  );
  background("lenovo_player_button_off_bg", "@color/ui_basic_text_3");
  background("lenovo_player_button_on_bg", "@color/ui_basic_text_2");
  buttonLayout(
    "lenovo_player_button_off_s",
    48,
    24,
    "lenovo_player_button_off_bg",
  );
  buttonLayout(
    "lenovo_player_button_on_s",
    48,
    24,
    "lenovo_player_button_on_bg",
  );
  buttonLayout(
    "lenovo_player_button_off_m",
    64,
    32,
    "lenovo_player_button_off_bg",
  );
  buttonLayout(
    "lenovo_player_button_on_m",
    64,
    32,
    "lenovo_player_button_on_bg",
  );
}

function writeGridTabResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });

  // icon-leading：默认与按压态同形，仅颜色（text/1 → text/3）不同。
  const iconVector = (sourceFile, outputName, color) => {
    const source = fs.readFileSync(
      path.join(root, "icons", "figma", sourceFile),
      "utf8",
    );
    const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 20 20";
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="${color}" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, outputName),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="20dp" android:height="20dp" android:viewportWidth="${viewBox.split(" ")[2] || 20}" android:viewportHeight="${viewBox.split(" ")[3] || 20}">\n${paths}\n</vector>\n`,
    );
  };
  iconVector(
    "grid-tab/c46aa.svg",
    "lenovo_grid_tab_icon_default.xml",
    "@color/ui_basic_text_1",
  );
  iconVector(
    "grid-tab/debc9.svg",
    "lenovo_grid_tab_icon_pressed.xml",
    "@color/ui_basic_text_3",
  );

  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_grid_tab_element_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_m1" /><solid android:color="@color/ui_advanced_fill_list_item_card" /></shape>\n`,
  );

  // 单个 Grid Tab Element：默认态引用 text/1 + Type.Subtitle3.Regular，
  // 按压态引用 text/3 + Type.Subtitle3.Bold，背景与圆角不变。
  // 文字单行 + 末尾省略，避免超长功能名撑破整条 bar。
  const element = (index, { fill, marginDimen, state = "default" }) => {
    const width = fill
      ? 'android:layout_width="0dp" android:layout_weight="1"'
      : 'android:layout_width="wrap_content"';
    const margin = marginDimen
      ? ` android:layout_marginStart="@dimen/${marginDimen}"`
      : "";
    const style =
      state === "pressed"
        ? "@style/Type.Subtitle3.Bold"
        : "@style/Type.Subtitle3.Regular";
    const color =
      state === "pressed" ? "@color/ui_basic_text_3" : "@color/ui_basic_text_1";
    return `<LinearLayout android:id="@+id/gridTabItem${index}" ${width} android:layout_height="@dimen/h_m3"${margin} android:orientation="horizontal" android:gravity="center" android:background="@drawable/lenovo_grid_tab_element_bg" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3"><ImageView android:layout_width="@dimen/size_20" android:layout_height="@dimen/size_20" android:layout_marginEnd="@dimen/g_list_item_1" android:src="@drawable/lenovo_grid_tab_icon_${state}" android:contentDescription="@null" /><TextView style="${style}" android:layout_width="wrap_content" android:layout_height="wrap_content" android:includeFontPadding="false" android:singleLine="true" android:ellipsize="end" android:text="功能名称" android:textColor="${color}" /></LinearLayout>`;
  };
  const strip = (name, { width, padding, gap, fill, states, scroll = false }) => {
    const body = states
      .map((state, index) =>
        element(index + 1, {
          fill,
          state,
          marginDimen: index === 0 ? null : gap,
        }),
      )
      .join("");
    // 跟随内容的一端必须自带滚动容器，否则超出 360dp 会被裁切而不是侧滑。
    const content = `<LinearLayout android:layout_width="${scroll ? "wrap_content" : width}" android:layout_height="@dimen/h_m3" android:orientation="horizontal" android:gravity="center_vertical"${scroll ? "" : ` android:clipToPadding="false" android:paddingStart="@dimen/${padding}" android:paddingEnd="@dimen/${padding}"`}>${body}</LinearLayout>`;
    const markup = scroll
      ? `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="${width}" android:layout_height="@dimen/h_m3" android:clipToPadding="false" android:paddingStart="@dimen/${padding}" android:paddingEnd="@dimen/${padding}" android:scrollbars="none">${content}</HorizontalScrollView>`
      : `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="${width}" android:layout_height="@dimen/h_m3" android:orientation="horizontal" android:gravity="center_vertical" android:clipToPadding="false" android:paddingStart="@dimen/${padding}" android:paddingEnd="@dimen/${padding}">${body}</LinearLayout>`;
    fs.writeFileSync(
      path.join(componentsDir, `${name}.xml`),
      markup + "\n",
    );
  };

  // Phone：Element 宽度跟随内容，容器宽度跟随父级（match_parent，不写死 360dp），
  // 超出可用宽度时整条横向滑动；首项为默认态、末项演示按压态。
  strip("lenovo_grid_tab_phone", {
    width: "match_parent",
    padding: "spacing_screen_margin_phone",
    gap: "spacing_list_item_padding_phone",
    fill: false,
    scroll: true,
    states: ["default", "default", "default", "default", "pressed"],
  });
  // Pad：Element 等分填充容器，宽度随容器变化，不支持交互。
  strip("lenovo_grid_tab_pad", {
    width: "match_parent",
    padding: "spacing_screen_margin_pad",
    gap: "spacing_list_item_padding_pad",
    fill: true,
    states: ["default", "default", "default", "default", "default"],
  });
}


function writeCardGroupResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const colorsDir = path.join(androidDir, "color");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.mkdirSync(colorsDir, { recursive: true });
  const shape = (name, body) =>
    fs.writeFileSync(
      path.join(drawablesDir, `${name}.xml`),
      `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">${body}</shape>\n`,
    );
  const layout = (name, body, { surface = "lenovo_card_group_surface" } = {}) =>
    fs.writeFileSync(
      path.join(componentsDir, `${name}.xml`),
      `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="{{height}}dp" android:background="@drawable/${surface}" android:clipToOutline="true">${body}</FrameLayout>\n`.replace("{{height}}", name.includes("editor_single") ? "184" : name.includes("regular") ? "228" : "246"),
    );

  // Card media colors are sampled from the card background artwork
  // (see scripts/sample-card-gradients.py). They are artwork-derived media
  // values rather than semantic tokens, so they live in the component color
  // resource instead of the base token set.
  fs.writeFileSync(
    path.join(colorsDir, "lenovo_card_group_media_colors.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="card_group_media_green">#FF30773D</color>
    <color name="card_group_media_scrim">#80000000</color>
    <color name="card_group_media_transparent">#00000000</color>
</resources>
`,
  );

  shape(
    "lenovo_card_group_surface",
    `<corners android:radius="@dimen/r_l1" /><solid android:color="@color/ui_advanced_fill_list_item_card" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_1" />`,
  );
  shape(
    "lenovo_card_group_regular_surface",
    `<corners android:radius="@dimen/r_l1" /><solid android:color="@color/ui_advanced_fill_list_item_card" />`,
  );
  shape(
    "lenovo_card_group_media_bg",
    `<corners android:radius="0dp" /><solid android:color="@color/ui_basic_bg_base_3" />`,
  );
  shape(
    "lenovo_card_group_divider",
    `<size android:height="0.6dp" /><solid android:color="@color/ui_basic_line_1" />`,
  );
  shape(
    "lenovo_card_group_immersive_scrim",
    `<gradient android:angle="270" android:startColor="@color/card_group_media_transparent" android:endColor="@color/card_group_media_scrim" /><gradient android:angle="270" android:startColor="@color/card_group_media_transparent" android:centerColor="@color/card_group_media_scrim" android:endColor="@color/card_group_media_scrim" />`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_card_group_multi_row_bg.xml"),
    `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <item><shape android:shape="rectangle"><solid android:color="@color/card_group_media_green" /></shape></item>
    <item><shape android:shape="rectangle"><solid android:color="@color/card_group_media_scrim" /></shape></item>
</layer-list>
`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_card_group_multi_scrim.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><gradient android:angle="270" android:startColor="@color/card_group_media_transparent" android:endColor="@color/card_group_media_scrim" /></shape>
`,
  );

  /* play：秒玩链路。图标改圆形（r_full），按钮为蓝色文字「秒玩」；
     white：沉浸式封面上的白色按钮（文案同样是「秒玩」）。 */
  const appRow = (prefix, { play = false, white = false } = {}) =>
    `<LinearLayout android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3">` +
    `<ImageView android:id="@+id/${prefix}Icon" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:background="@drawable/${play ? "lenovo_accessory_image_appicon_bg_round" : "lenovo_accessory_image_appicon_bg"}" android:clipToOutline="true" android:contentDescription="@null" />` +
    `<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/g_list_item_4" android:orientation="vertical">` +
    `<TextView android:id="@+id/${prefix}Title" style="@style/Type.Title1.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="应用名称" android:textColor="@color/ui_basic_text_1" />` +
    `<TextView android:id="@+id/${prefix}Description" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="一句话描述一句话描述" android:textColor="@color/ui_basic_text_2" />` +
    `</LinearLayout>` +
    `<Button android:id="@+id/${prefix}Action" android:layout_width="wrap_content" android:layout_height="@dimen/h_m2" android:background="@drawable/${white ? "lenovo_button_white_selector" : play ? "lenovo_button_blue_selector" : "lenovo_button_default_selector"}" android:minWidth="@dimen/mw_button_m3" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:text="${play || white ? "秒玩" : "安装"}" android:textColor="@color/${white ? "lenovo_button_white_text" : play ? "lenovo_button_blue_text" : "lenovo_button_default_text"}" android:textSize="@dimen/size_button_14" />` +
    `</LinearLayout>`;

  layout(
    "lenovo_card_group_featured",
    `<ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="246dp" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      `<View android:layout_width="match_parent" android:layout_height="95dp" android:layout_gravity="bottom" android:background="@drawable/lenovo_card_group_immersive_scrim" />` +
      `<FrameLayout android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:layout_gravity="bottom">${appRow("cardGroup")}</FrameLayout>`,
  );
  layout(
    "lenovo_card_group_regular",
    `<LinearLayout android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical">` +
      `<ImageView android:id="@+id/cardGroupMedia" android:layout_width="match_parent" android:layout_height="148dp" android:background="@drawable/lenovo_card_group_media_bg" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      appRow("cardGroupRegular") +
      `</LinearLayout>`,
    { surface: "lenovo_card_group_regular_surface" },
  );
  // 秒玩 · 小游戏：白色「秒玩」按钮 + 圆形图标。
  layout(
    "lenovo_card_group_featured_play",
    `<ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="246dp" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      `<View android:layout_width="match_parent" android:layout_height="95dp" android:layout_gravity="bottom" android:background="@drawable/lenovo_card_group_immersive_scrim" />` +
      `<FrameLayout android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:layout_gravity="bottom">${appRow("cardGroup", { play: true, white: true })}</FrameLayout>`,
  );
  layout(
    "lenovo_card_group_editor_single",
    `<ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="184dp" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      `<View android:layout_width="match_parent" android:layout_height="79dp" android:layout_gravity="bottom" android:background="@drawable/lenovo_card_group_multi_scrim" />` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="65dp" android:layout_gravity="bottom" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3">` +
      `<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_1" android:paddingEnd="@dimen/p_list_item_1">` +
      `<TextView android:id="@+id/cardGroupEditorTitle" style="@style/Type.Title2.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="小编推荐主标题" android:textColor="@color/ui_basic_text_1" />` +
      `<TextView android:id="@+id/cardGroupEditorDescription" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="辅助文本辅助文本辅助文本" android:textColor="@color/ui_basic_text_2" />` +
      `</LinearLayout>` +
      `<Button android:id="@+id/cardGroupEditorAction" android:layout_width="@dimen/mw_button_m3" android:layout_height="@dimen/h_m2" android:background="@drawable/lenovo_button_white_selector" android:minWidth="@dimen/mw_button_m3" android:text="查看" android:textColor="@color/lenovo_button_white_text" android:textSize="@dimen/size_button_14" />` +
      `</LinearLayout>`,
  );
  layout(
    "lenovo_card_group_editor_multi",
    `<ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="246dp" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      `<View android:layout_width="match_parent" android:layout_height="77dp" android:layout_gravity="bottom" android:layout_marginBottom="80dp" android:background="@drawable/lenovo_card_group_multi_scrim" />` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="149dp" android:layout_gravity="bottom" android:orientation="vertical">` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="69dp" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3">` +
      `<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_1" android:paddingEnd="@dimen/p_list_item_1">` +
      `<TextView android:id="@+id/cardGroupEditorTitle" style="@style/Type.Title2.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="小编推荐主标题" android:textColor="@color/ui_basic_text_1" />` +
      `<TextView android:id="@+id/cardGroupEditorDescription" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="辅助文本辅助文本辅助文本" android:textColor="@color/ui_basic_text_2" />` +
      `</LinearLayout>` +
      `</LinearLayout>` +
      `<View android:layout_width="match_parent" android:layout_height="0.6dp" android:layout_marginStart="@dimen/p_list_item_3" android:layout_marginEnd="@dimen/p_list_item_3" android:background="@drawable/lenovo_card_group_divider" />` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="80dp" android:background="@drawable/lenovo_card_group_multi_row_bg" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3" android:weightSum="4">` +
      [0, 1, 2, 3]
        .map(
          (index) =>
            `<FrameLayout android:layout_width="0dp" android:layout_height="@dimen/size_50" android:layout_weight="1" android:gravity="center"><ImageView android:id="@+id/cardGroupAppIcon${index + 1}" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:background="@drawable/lenovo_accessory_image_appicon_bg" android:contentDescription="@null" /></FrameLayout>`,
        )
        .join("") +
      `</LinearLayout>` +
      `</LinearLayout>`,
  );
  // 秒玩 · 小游戏：右侧四个应用图标为圆形（r_full）。
  // 分区与应用侧同一套：69dp 文案 + 0.6dp 分隔线 + 80dp 四应用区 = 149dp。
  layout(
    "lenovo_card_group_editor_multi_play",
    `<ImageView android:id="@+id/cardGroupCover" android:layout_width="match_parent" android:layout_height="246dp" android:scaleType="centerCrop" android:contentDescription="@null" />` +
      `<View android:layout_width="match_parent" android:layout_height="77dp" android:layout_gravity="bottom" android:layout_marginBottom="80dp" android:background="@drawable/lenovo_card_group_multi_scrim" />` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="149dp" android:layout_gravity="bottom" android:orientation="vertical">` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="69dp" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3">` +
      `<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_1" android:paddingEnd="@dimen/p_list_item_1">` +
      `<TextView android:id="@+id/cardGroupEditorTitle" style="@style/Type.Title2.Bold" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="小编推荐主标题" android:textColor="@color/ui_basic_text_1" />` +
      `<TextView android:id="@+id/cardGroupEditorDescription" style="@style/Type.Subtitle2.Regular" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" android:text="辅助文本辅助文本辅助文本" android:textColor="@color/ui_basic_text_2" />` +
      `</LinearLayout>` +
      `</LinearLayout>` +
      `<View android:layout_width="match_parent" android:layout_height="0.6dp" android:layout_marginStart="@dimen/p_list_item_3" android:layout_marginEnd="@dimen/p_list_item_3" android:background="@drawable/lenovo_card_group_divider" />` +
      `<LinearLayout android:layout_width="match_parent" android:layout_height="80dp" android:background="@drawable/lenovo_card_group_multi_row_bg" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_3" android:paddingEnd="@dimen/p_list_item_3" android:weightSum="4">` +
      [0, 1, 2, 3].map(
        (index) =>
          `<FrameLayout android:layout_width="0dp" android:layout_height="@dimen/size_50" android:layout_weight="1" android:gravity="center"><ImageView android:id="@+id/cardGroupAppIcon${index + 1}" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:background="@drawable/lenovo_accessory_image_appicon_bg_round" android:clipToOutline="true" android:contentDescription="@null" /></FrameLayout>`,
      ).join("") +
      `</LinearLayout>` +
      `</LinearLayout>`,
  );

  // --- 榜单卡组：单行组 / 3行组 / 排行卡 -------------------------------
  // 排行卡背景：functional 九色的 5 在上、1 从 50% 到底，整体 8% 叠在
  // fill/list-item-card 上。Android 渐变没有整体透明度，所以在这里按 8%
  // 预乘到两端的 alpha 上（level-1 自身带 ~10% alpha，预乘后与原网页一致）。
  // 描边 0.6dp 取 ui-basic/line-4，与热搜榜单卡同口径。
  const rankingFamilies = [
    "red",
    "orange",
    "yellow",
    "green",
    "teal",
    "blue",
    "purple",
    "vividred",
    "graphite",
  ];
  const lightColors = fs.readFileSync(
    path.join(androidDir, "base-colors", "values", "colors.xml"),
    "utf8",
  );
  const baseColor = (name) => {
    const match = lightColors.match(
      new RegExp(`<color name="${name}">([^<]+)</color>`),
    );
    if (!match) throw new Error(`Missing base color: ${name}`);
    return match[1];
  };
  const scaleAlpha = (argb, factor) => {
    const hex = argb.replace("#", "").toUpperCase();
    const [alpha, rgb] =
      hex.length === 8 ? [hex.slice(0, 2), hex.slice(2)] : ["FF", hex];
    const scaled = Math.round(parseInt(alpha, 16) * factor)
      .toString(16)
      .padStart(2, "0")
      .toUpperCase();
    return `#${scaled}${rgb}`;
  };
  const rankingColorLines = [];
  for (const family of rankingFamilies) {
    const top = scaleAlpha(baseColor(`functional_${family}_5`), 0.08);
    const bottom = scaleAlpha(baseColor(`functional_${family}_1`), 0.08);
    const topName = `card_group_ranking_${family}_5`;
    const bottomName = `card_group_ranking_${family}_1`;
    rankingColorLines.push(`    <color name="${topName}">${top}</color>`);
    rankingColorLines.push(`    <color name="${bottomName}">${bottom}</color>`);
    fs.writeFileSync(
      path.join(drawablesDir, `lenovo_card_group_ranking_${family}.xml`),
      `<layer-list xmlns:android="http://schemas.android.com/apk/res/android">
    <!-- 两层卡面：上层 ui_advanced_fill_list_item_card，下层 ui_basic_bg_base_1。 -->
    <item><shape android:shape="rectangle"><corners android:radius="@dimen/r_l1" /><solid android:color="@color/ui_basic_bg_base_1" /></shape></item>
    <item><shape android:shape="rectangle"><corners android:radius="@dimen/r_l1" /><solid android:color="@color/ui_advanced_fill_list_item_card" /></shape></item>
    <item><shape android:shape="rectangle"><corners android:radius="@dimen/r_l1" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><gradient android:angle="270" android:startColor="@color/${topName}" android:centerColor="@color/${bottomName}" android:endColor="@color/${bottomName}" /></shape></item>
</layer-list>
`,
    );
  }
  fs.writeFileSync(
    path.join(colorsDir, "lenovo_card_group_ranking_colors.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
${rankingColorLines.join("\n")}
</resources>
`,
  );

  const rankingSingleItems = Array.from(
    { length: 4 },
    () =>
      `<include layout="@layout/lenovo_list_collection_card" android:layout_width="wrap_content" android:layout_height="wrap_content" />`,
  ).join("");
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_single.xml"),
    `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="wrap_content" android:clipToPadding="false" android:padding="0dp" android:scrollbars="none"><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="horizontal">${rankingSingleItems}</LinearLayout></HorizontalScrollView>
`,
  );
  const rankingThreeItems = Array.from(
    { length: 3 },
    () =>
      `<include layout="@layout/lenovo_list_app_item" android:layout_width="match_parent" android:layout_height="@dimen/h_xl" />`,
  ).join("");
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_three.xml"),
    `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content" android:clipToPadding="false" android:paddingStart="@dimen/spacing_app_grid_padding_phone" android:paddingEnd="@dimen/p_list_item_1" android:scrollbars="none"><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="horizontal">${Array.from({ length: 5 }, () => `<LinearLayout android:layout_width="332dp" android:layout_height="wrap_content" android:orientation="vertical">${rankingThreeItems}</LinearLayout>`).join("")}</LinearLayout></HorizontalScrollView>
`,
  );
  /* 秒玩 · 小游戏 3 行组：5 组 × 3 行，组间距 0；整条轨道左 4dp / 右 4dp。 */
  const rankingThreePlayItems = Array.from(
    { length: 3 },
    () =>
      `<include layout="@layout/lenovo_list_app_item_play" android:layout_width="match_parent" android:layout_height="@dimen/h_xl" />`,
  ).join("");
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_three_play.xml"),
    `<HorizontalScrollView xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="wrap_content" android:clipToPadding="false" android:paddingStart="@dimen/spacing_app_grid_padding_phone" android:paddingEnd="@dimen/p_list_item_1" android:scrollbars="none"><LinearLayout android:layout_width="wrap_content" android:layout_height="wrap_content" android:orientation="horizontal">${Array.from({ length: 5 }, () => `<LinearLayout android:layout_width="332dp" android:layout_height="wrap_content" android:orientation="vertical">${rankingThreePlayItems}</LinearLayout>`).join("")}</LinearLayout></HorizontalScrollView>
`,
  );
  // 排行卡固定 246dp 高：SectionTitleBar 大 40dp + 内容区三等分。
  // 排行卡行的图标为 Accessory Image 应用 50（r_m2），标题使用 RankingCard 字体。
  /* play：秒玩 · 小游戏形态——50dp 圆形图标 + 蓝色「秒玩」按钮。 */
  const rankingItem = ({ play = false } = {}) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="50dp" android:gravity="center_vertical" android:orientation="horizontal" android:padding="0dp"><ImageView android:id="@+id/rankingItemIcon" android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:layout_marginEnd="@dimen/g_list_item_4" android:background="@drawable/${play ? "lenovo_accessory_image_appicon_bg_round" : "lenovo_accessory_image_appicon_bg"}" android:clipToOutline="true" android:contentDescription="@null" /><LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical"><TextView android:id="@+id/rankingItemName" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" style="@style/Type.Title1.Bold" android:textColor="@color/ui_basic_text_1" /><TextView android:id="@+id/rankingItemDescription" android:layout_width="match_parent" android:layout_height="wrap_content" android:ellipsize="end" android:maxLines="1" style="@style/Type.Subtitle2.Regular" android:textColor="@color/ui_basic_text_2" /></LinearLayout><Button android:id="@+id/rankingItemAction" android:layout_width="wrap_content" android:layout_height="@dimen/h_m2" android:background="@drawable/${play ? "lenovo_button_blue_selector" : "lenovo_button_default_selector"}" android:minWidth="@dimen/mw_button_m3" android:paddingStart="@dimen/p_button_m2" android:paddingEnd="@dimen/p_button_m2" android:text="${play ? "秒玩" : "安装"}" android:textColor="@color/${play ? "lenovo_button_blue_text" : "lenovo_button_default_text"}" android:textSize="@dimen/size_button_14" /></LinearLayout>
`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_item.xml"),
    rankingItem(),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_item_play.xml"),
    rankingItem({ play: true }),
  );
  // 热搜榜单卡：小标题 40dp + 7 × ListIteText S（每行 40dp），高度跟随内容。
  const fireVector = () => {
    const source = fs.readFileSync(
      path.join(root, "icons", "figma", "ic_fire_filled.svg"),
      "utf8",
    );
    const viewBox =
      source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 24 24";
    const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
      .map(
        (match) =>
          `    <path android:fillColor="@color/ui_basic_text_1" android:pathData="${match[1]}" />`,
      )
      .join("\n");
    fs.writeFileSync(
      path.join(drawablesDir, "ic_fire_filled.xml"),
      `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="${viewBox.split(" ")[2] || 24}" android:viewportHeight="${viewBox.split(" ")[3] || 24}">\n${paths}\n</vector>\n`,
    );
  };
  fireVector();
  // SectionTitleBar 的右侧箭头：沿用 Figma 线性 chevron，颜色走文本二级 token。
  const chevronSource = fs.readFileSync(
    path.join(root, "icons", "figma", "ic_chevron-right_outline.svg"),
    "utf8",
  );
  const chevronViewBox =
    chevronSource.match(/viewBox="([^"]+)"/)?.[1] || "0 0 24 24";
  const chevronPaths = [...chevronSource.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
    .map(
      (match) =>
        `    <path android:fillColor="@color/ui_basic_text_2" android:pathData="${match[1]}" />`,
    )
    .join("\n");
  fs.writeFileSync(
    path.join(drawablesDir, "ic_chevron_right_outline.xml"),
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="16dp" android:height="16dp" android:viewportWidth="${chevronViewBox.split(" ")[2] || 24}" android:viewportHeight="${chevronViewBox.split(" ")[3] || 24}">\n${chevronPaths}\n</vector>\n`,
  );
  const rankColor = (index) =>
    index === 0
      ? "@color/functional_red_6"
      : index === 1
        ? "@color/functional_red_5"
        : index === 2
          ? "@color/functional_red_4"
          : "@color/functional_graphite_5";
  const hotRow = (index) =>
    `<LinearLayout android:layout_width="match_parent" android:layout_height="40dp" android:gravity="center_vertical" android:orientation="horizontal"><TextView android:id="@+id/hotSearchRank${index + 1}" android:layout_width="@dimen/size_16" android:layout_height="wrap_content" android:textColor="${rankColor(index)}" android:textSize="@dimen/size_14" /><TextView android:id="@+id/hotSearchTitle${index + 1}" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/g_list_item_3" android:ellipsize="end" android:maxLines="1" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" android:textStyle="bold" /><ImageView android:id="@+id/hotSearchFire${index + 1}" android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16" android:layout_marginStart="@dimen/g_list_item_1" android:src="@drawable/ic_fire_filled" android:contentDescription="@null" /></LinearLayout>`;
  const hotRows = Array.from({ length: 7 }, (_, index) => hotRow(index)).join("");
  const hotSearchCardBody =
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="wrap_content" android:minWidth="261dp" android:background="@drawable/lenovo_card_group_hot_search_bg" android:orientation="vertical"><include layout="@layout/lenovo_list_section_title" android:layout_width="match_parent" android:layout_height="40dp" /><LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_2" android:paddingEnd="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2">${hotRows}</LinearLayout></LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_hot_search_item.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="match_parent" android:layout_height="40dp" android:gravity="center_vertical" android:orientation="horizontal"><TextView android:id="@+id/hotSearchRank" android:layout_width="@dimen/size_16" android:layout_height="wrap_content" android:textColor="@color/functional_graphite_5" android:textSize="@dimen/size_14" /><TextView android:id="@+id/hotSearchTitle" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/g_list_item_3" android:ellipsize="end" android:maxLines="1" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_16" android:textStyle="bold" /><ImageView android:id="@+id/hotSearchFire" android:layout_width="@dimen/size_16" android:layout_height="@dimen/size_16" android:layout_marginStart="@dimen/g_list_item_1" android:src="@drawable/ic_fire_filled" android:contentDescription="@null" /></LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_hot_search.xml"),
    hotSearchCardBody,
  );
  shape(
    "lenovo_card_group_hot_search_bg",
    `<corners android:radius="@dimen/r_l1" /><solid android:color="@color/ui_advanced_fill_list_item_card" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" />`,
  );

  const rankingCardItems = Array.from(
    { length: 3 },
    () =>
      `<include layout="@layout/lenovo_card_group_ranking_item" android:layout_width="match_parent" android:layout_height="50dp" android:layout_gravity="center" />`,
  ).join("");
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_card.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="246dp" android:minWidth="261dp" android:background="@drawable/lenovo_card_group_ranking_red" android:orientation="vertical" android:padding="0dp"><include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="40dp" /><LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_4" android:paddingEnd="@dimen/p_list_item_4" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/g_list_item_4" android:weightSum="3">${rankingCardItems}</LinearLayout></LinearLayout>
`,
  );
  /* 秒玩 · 小游戏排行卡：沿用同一套三等分布局，行内改圆形图标与蓝色「秒玩」。 */
  const rankingCardPlayItems = Array.from(
    { length: 3 },
    () =>
      `<include layout="@layout/lenovo_card_group_ranking_item_play" android:layout_width="match_parent" android:layout_height="50dp" android:layout_gravity="center" />`,
  ).join("");
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_card_group_ranking_card_play.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="328dp" android:layout_height="246dp" android:minWidth="261dp" android:background="@drawable/lenovo_card_group_ranking_red" android:orientation="vertical" android:padding="0dp"><include layout="@layout/lenovo_list_section_title_bar" android:layout_width="match_parent" android:layout_height="40dp" /><LinearLayout android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:orientation="vertical" android:paddingStart="@dimen/p_list_item_4" android:paddingEnd="@dimen/p_list_item_4" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/g_list_item_4" android:weightSum="3">${rankingCardPlayItems}</LinearLayout></LinearLayout>
`,
  );
}

function writeSwitchResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const layout = (
    name,
    enabled,
  ) => `<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="44dp" android:layout_height="@dimen/size_24" android:enabled="${enabled}" android:alpha="${enabled ? "1" : "0.3"}">
    <View android:layout_width="match_parent" android:layout_height="match_parent" android:background="@drawable/${name.includes("on") ? "lenovo_switch_on" : "lenovo_switch_off"}_bg" />
    <View android:layout_width="@dimen/size_18" android:layout_height="@dimen/size_18" android:layout_gravity="${name.startsWith("lenovo_switch_on") ? "end" : "start"}" android:layout_margin="3dp" android:background="@drawable/lenovo_switch_knob" />
</FrameLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_switch_on.xml"),
    layout("lenovo_switch_on", true),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_switch_off.xml"),
    layout("lenovo_switch_off", true),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_switch_on_disabled.xml"),
    layout("lenovo_switch_on_disabled", false),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_switch_off_disabled.xml"),
    layout("lenovo_switch_off_disabled", false),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_switch_on_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><solid android:color="@color/functional_green_6" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_switch_off_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><solid android:color="@color/ui_basic_fill_element_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_switch_knob.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="oval"><solid android:color="@color/on_accent_default" /><size android:width="@dimen/size_18" android:height="@dimen/size_18" /></shape>\n`,
  );
}

function writeTagResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const text = (value, color) =>
    `<TextView android:layout_width="wrap_content" android:layout_height="wrap_content" android:fontFamily="@string/font_hyqihei" android:text="${value}" android:textColor="@color/${color}" android:textSize="@dimen/size_subtitle_10" android:includeFontPadding="false" android:gravity="center" android:lineSpacingExtra="0dp" />`;
  const layout = (value, bg, color) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="wrap_content" android:layout_height="@dimen/size_18" android:gravity="center" android:orientation="horizontal" android:padding="@dimen/r_tag" android:background="@drawable/${bg}">${text(value, color)}</LinearLayout>\n`;
  const iconLayout = (bg, color) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="wrap_content" android:layout_height="@dimen/size_18" android:gravity="center" android:orientation="horizontal" android:padding="@dimen/r_tag" android:background="@drawable/${bg}"><ImageView android:layout_width="@dimen/size_12" android:layout_height="@dimen/size_12" android:src="@drawable/ic_tag_star_circle_filled" android:tint="@color/${color}" android:contentDescription="@null" />${text("标签名称", color)}</LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_editor_choice.xml"),
    layout("编辑精选", "lenovo_tag_authority_bg", "functional_blue_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_game_top1.xml"),
    layout("游戏榜 TOP1", "lenovo_tag_authority_bg", "functional_blue_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_trending.xml"),
    layout("本周飙升", "lenovo_tag_timeliness_bg", "functional_teal_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_limited_free.xml"),
    layout("限时免费", "lenovo_tag_timeliness_bg", "functional_teal_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_in_use.xml"),
    layout("50%用户在用", "lenovo_tag_social_bg", "functional_purple_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_viewing.xml"),
    layout("50%用户在看", "lenovo_tag_social_bg", "functional_purple_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_promotion.xml"),
    layout("推广", "lenovo_tag_other_bg", "functional_graphite_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_warning.xml"),
    layout("热门", "lenovo_tag_warning_bg", "functional_red_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_icon.xml"),
    iconLayout("lenovo_tag_icon_bg", "functional_blue_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_icon_red.xml"),
    iconLayout("lenovo_tag_icon_red_bg", "functional_red_7"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_tag_icon_neutral.xml"),
    iconLayout("lenovo_tag_icon_neutral_bg", "ui_basic_text_2"),
  );
  const source = fs.readFileSync(
    path.join(root, "icons", "figma", "ic_star-circle_filled.svg"),
    "utf8",
  );
  const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 24 24";
  const paths = [...source.matchAll(/<path[^>]*d="([^"]+)"[^>]*>/g)]
    .map(
      (match) =>
        `    <path android:fillColor="@android:color/white" android:pathData="${match[1]}" />`,
    )
    .join("\n");
  fs.writeFileSync(
    path.join(drawablesDir, "ic_tag_star_circle_filled.xml"),
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="12dp" android:height="12dp" android:viewportWidth="${viewBox.split(" ")[2] || 24}" android:viewportHeight="${viewBox.split(" ")[3] || 24}">\n${paths}\n</vector>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_authority_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_blue_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_timeliness_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_teal_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_social_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_purple_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_other_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_graphite_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_warning_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_red_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_icon_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_blue_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_icon_red_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/functional_red_2" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_tag_icon_neutral_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_tag" /><solid android:color="@color/ui_basic_fill_element_2" /></shape>\n`,
  );
}

function writeMenuResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const item = (pressed, icon) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="192dp" android:layout_height="@dimen/h_m3" android:gravity="center_vertical" android:orientation="horizontal" android:paddingEnd="@dimen/p_button_m2" android:background="@drawable/${pressed ? "lenovo_menu_pressed_bg" : "lenovo_menu_item_bg"}"><FrameLayout android:layout_width="@dimen/h_m3" android:layout_height="@dimen/h_m3" android:gravity="center"><ImageView android:layout_width="@dimen/size_22" android:layout_height="@dimen/size_22" android:src="@drawable/${icon}" android:contentDescription="@null" /></FrameLayout><TextView style="@style/Type.Title1.Regular" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:text="功能名称" android:textColor="@color/ui_basic_text_1" android:singleLine="true" /></LinearLayout>\n`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_menu_item.xml"),
    item(false, "ic_menu_star_outline"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_menu_item_pressed.xml"),
    item(true, "ic_menu_star_outline"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_menu.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="208dp" android:layout_height="wrap_content" android:orientation="vertical" android:padding="@dimen/p_list_item_2" android:elevation="8dp" android:background="@drawable/lenovo_menu_bg"><include layout="@layout/lenovo_menu_item_pressed" /><include layout="@layout/lenovo_menu_item" /><include layout="@layout/lenovo_menu_item" /><include layout="@layout/lenovo_menu_item" /><include layout="@layout/lenovo_menu_item" /><include layout="@layout/lenovo_menu_item" /><include layout="@layout/lenovo_menu_item" /></LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_menu_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_l2" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><solid android:color="@color/ui_basic_bg_base_3" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_menu_item_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@android:color/transparent" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_menu_pressed_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_m3" /><solid android:color="@color/ui_basic_fill_element_3" /></shape>\n`,
  );
  const figmaPath = (filename) => {
    const svg = fs.readFileSync(
      path.join(root, "icons", "figma", filename),
      "utf8",
    );
    const match = svg.match(/<path[^>]+d="([^"]+)"/);
    if (!match) throw new Error(`Missing path data in ${filename}`);
    return match[1];
  };
  const icon = (pathData) =>
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="@color/ui_basic_text_1" android:pathData="${pathData}" /></vector>\n`;
  fs.writeFileSync(
    path.join(drawablesDir, "ic_menu_star_outline.xml"),
    icon(figmaPath("ic_star_outline.svg")),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "ic_menu_external_link_outline.xml"),
    icon(figmaPath("ic_external-link_outline.svg")),
  );
  fs.writeFileSync(
    path.join(drawablesDir, "ic_menu_help_circle_outline.xml"),
    icon(figmaPath("ic_help-circle_outline.svg")),
  );
}

function writeToastResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  const textView = `<TextView style="@style/Type.Subtitle3.Regular" android:layout_width="wrap_content" android:layout_height="wrap_content" android:maxWidth="320dp" android:ellipsize="end" android:singleLine="true" android:includeFontPadding="false" android:text="提示内容，文字过长时末尾省略" android:textColor="@color/ui_basic_text_1" />`;
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_toast_text.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="wrap_content" android:layout_height="@dimen/h_l1" android:minHeight="@dimen/h_l1" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_4" android:paddingEnd="@dimen/p_list_item_4" android:background="@drawable/lenovo_toast_bg" android:elevation="6dp">${textView}</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_toast_icon_text.xml"),
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android" android:layout_width="wrap_content" android:layout_height="@dimen/h_l1" android:minHeight="@dimen/h_l1" android:gravity="center_vertical" android:orientation="horizontal" android:paddingStart="@dimen/p_list_item_4" android:paddingEnd="@dimen/p_list_item_4" android:background="@drawable/lenovo_toast_bg" android:elevation="6dp"><ImageView android:layout_width="@dimen/size_24" android:layout_height="@dimen/size_24" android:layout_marginEnd="@dimen/g_list_item_3" android:src="@drawable/ic_check_filled" android:contentDescription="@null" />${textView}</LinearLayout>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_toast_bg.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><stroke android:width="0.6dp" android:color="@color/ui_basic_line_4" /><gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_floating_overlay_s1" android:endColor="@color/ui_advanced_gradient_floating_overlay_s2" /></shape>\n`,
  );
  const svg = fs.readFileSync(
    path.join(root, "icons", "figma", "ic_check_filled.svg"),
    "utf8",
  );
  const pathData = svg.match(/<path[^>]+d="([^"]+)"/)?.[1];
  if (!pathData) throw new Error("Missing path data in ic_check_filled.svg");
  fs.writeFileSync(
    path.join(drawablesDir, "ic_check_filled.xml"),
    `<vector xmlns:android="http://schemas.android.com/apk/res/android" android:width="24dp" android:height="24dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="@color/functional_green_6" android:pathData="${pathData}" /></vector>\n`,
  );
}

function writeSidebarResources(androidDir) {
  const componentsDir = path.join(androidDir, "components");
  const drawablesDir = path.join(androidDir, "drawable");
  const colorDir = path.join(androidDir, "color");
  fs.mkdirSync(componentsDir, { recursive: true });
  fs.mkdirSync(drawablesDir, { recursive: true });
  fs.mkdirSync(colorDir, { recursive: true });

  /* Phone 根宽 88dp 是组件自身的固定尺寸（Figma 316:108416），来源为
     size_40 + h_l1；Android layout 不能写尺寸加法，因此这里落成 88dp 并记录在
     spec 的 figmaMapping 中，不新增 dimen token。Pad 根宽交给宿主分栏，写 match_parent。 */
  /* 每个入口 56dp（h_l3），文字 14sp、Type.Body1.Regular；背景由
     lenovo_sidebar_item_bg 负责（默认白底、选中 base_1），文字色由 selector 负责。 */
  /* 连续未选中行拼成一个白底段：段首只圆右上、段尾只圆右下，段中直角；
     末尾再用一个白色 View 延伸并补齐可用高度。 */
  const item = (label, shape = "middle", extra = "") =>
    `<TextView style="@style/Type.Body1.Regular" android:layout_width="match_parent" android:layout_height="@dimen/h_l3" android:background="@drawable/lenovo_sidebar_item_bg_${shape}" android:gravity="center" android:includeFontPadding="false" android:singleLine="true" android:text="${label}" android:textColor="@color/lenovo_sidebar_text_color" android:clickable="true" android:focusable="true"${extra} />`;

  const root = (width) =>
    `<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="${width}"
    android:layout_height="match_parent"
    android:orientation="vertical">
    <!-- 整栏只有一个滚动区域：顶部入口、中部分类、底部入口一起滚动，
         没有任何固定行。末尾白色 View 补齐高度，防止背景随内容提前结束。 -->
    <ScrollView
        android:layout_width="match_parent"
        android:layout_height="match_parent"
        android:fillViewport="true"
        android:overScrollMode="never"
        android:scrollbars="none">
        <LinearLayout
            android:layout_width="match_parent"
            android:layout_height="match_parent"
            android:orientation="vertical">
            ${item("智能生成", "middle", ' android:selected="true"')}
            ${Array.from({ length: 9 }, (_value, index) =>
              item("分类名称", index === 0 ? "start" : "middle"),
            ).join("\n            ")}
            ${item("运动健康", "middle")}
            ${item("教育培训", "middle")}
            <View
                android:layout_width="match_parent"
                android:layout_height="0dp"
                android:layout_weight="1"
                android:background="@color/ui_advanced_fill_list_item_card" />
        </LinearLayout>
    </ScrollView>
</LinearLayout>\n`;

  fs.writeFileSync(
    path.join(componentsDir, "lenovo_sidebar_phone.xml"),
    root("88dp"),
  );
  fs.writeFileSync(
    path.join(componentsDir, "lenovo_sidebar_pad.xml"),
    root("match_parent"),
  );
  /* 入口背景：未选中 ui-advanced/fill/list-item-card（连续行拼成一段），选中
     ui_basic/bg/base_1（Figma 5168:250000 的点击态）。整栏容器透明，不铺白底。 */
  for (const shape of ["start", "middle", "end"]) {
    fs.writeFileSync(
      path.join(drawablesDir, `lenovo_sidebar_item_bg_${shape}.xml`),
      `<selector xmlns:android="http://schemas.android.com/apk/res/android"><item android:state_selected="true" android:drawable="@drawable/lenovo_sidebar_item_bg_selected" /><item android:drawable="@drawable/lenovo_sidebar_item_bg_default_${shape}" /></selector>\n`,
    );
  }
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_sidebar_item_bg_selected.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:radius="@dimen/r_full" /><solid android:color="@color/ui_basic_bg_base_1" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_sidebar_item_bg_default_middle.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><solid android:color="@color/ui_advanced_fill_list_item_card" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_sidebar_item_bg_default_start.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:topRightRadius="@dimen/r_m3" /><solid android:color="@color/ui_advanced_fill_list_item_card" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(drawablesDir, "lenovo_sidebar_item_bg_default_end.xml"),
    `<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle"><corners android:bottomRightRadius="@dimen/r_m3" /><solid android:color="@color/ui_advanced_fill_list_item_card" /></shape>\n`,
  );
  fs.writeFileSync(
    path.join(colorDir, "lenovo_sidebar_text_color.xml"),
    `<selector xmlns:android="http://schemas.android.com/apk/res/android"><item android:color="@color/ui_basic_text_1" android:state_selected="true" /><item android:color="@color/ui_basic_text_2" /></selector>\n`,
  );
}

function copyDirectory(sourceDir, targetDir) {
  fs.mkdirSync(targetDir, { recursive: true });
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const source = path.join(sourceDir, entry.name);
    const target = path.join(targetDir, entry.name);
    if (entry.isDirectory()) copyDirectory(source, target);
    else fs.copyFileSync(source, target);
  }
}

function componentResourceReferences(androidDir, componentSpec) {
  const references = new Set();
  const addTextReferences = (text) => {
    for (const [, kind, name] of text.matchAll(
      /@(color|dimen|integer|string|style)\/([A-Za-z0-9_.-]+)/g,
    ))
      references.add(`${kind}:${name}`);
  };
  for (const token of [
    ...(componentSpec.tokens?.colors || []),
    ...(componentSpec.tokens?.dimensions || []),
    ...(componentSpec.tokens?.typography || []),
  ])
    addTextReferences(token);
  for (const filename of [
    ...(componentSpec.components || []),
    ...(componentSpec.drawables || []),
    ...(componentSpec.colorFiles || []),
  ]) {
    const directory = componentSpec.colorFiles?.includes(filename)
      ? "color"
      : componentSpec.drawables?.includes(filename)
        ? "drawable"
        : "components";
    const fullPath = path.join(androidDir, directory, filename);
    if (fs.existsSync(fullPath))
      addTextReferences(fs.readFileSync(fullPath, "utf8"));
  }
  return references;
}

function writeComponentResourceSubset(androidDir, packageRoot, componentSpec) {
  const references = componentResourceReferences(androidDir, componentSpec);
  const source = fs.readFileSync(
    path.join(androidDir, "component-resources.xml"),
    "utf8",
  );
  const blocks = [
    ...source.matchAll(
      /<(string|dimen|integer|style)\s+name="([^"]+)"(?:[^>]*)>[\s\S]*?<\/\1>/g,
    ),
  ]
    .filter(([, kind, name]) => references.has(`${kind}:${name}`))
    .map(([block]) => `    ${block.trim()}`);
  const output = `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <!-- Only resources referenced by this component. Base tokens remain in tokens/code.xml. -->\n${blocks.join("\n")}\n</resources>\n`;
  fs.writeFileSync(
    path.join(packageRoot, "tokens", "component-resources.xml"),
    output,
  );
  writeColorResourceSubset(androidDir, packageRoot, references);
}

function writeColorResourceSubset(androidDir, packageRoot, references) {
  const colorNames = new Set(
    [...references]
      .filter((reference) => reference.startsWith("color:"))
      .map((reference) => reference.slice("color:".length)),
  );
  const outputDir = path.join(packageRoot, "android", "base-colors");
  for (const mode of ["values", "values-night"]) {
    const source = fs.readFileSync(
      path.join(androidDir, "base-colors", mode, "colors.xml"),
      "utf8",
    );
    const blocks = [
      ...source.matchAll(/<color\s+name="([^"]+)">([^<]+)<\/color>/g),
    ]
      .filter(([, name]) => colorNames.has(name))
      .map(([, name, value]) => `    <color name="${name}">${value}</color>`);
    fs.mkdirSync(path.join(outputDir, mode), { recursive: true });
    fs.writeFileSync(
      path.join(outputDir, mode, "colors.xml"),
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <!-- Only colors referenced by this component. -->\n${blocks.join("\n")}\n</resources>\n`,
    );
  }
}

function writeResponsiveResourceSubset(androidDir, packageRoot, componentSpec) {
  const references = componentResourceReferences(androidDir, componentSpec);
  const sourceDir = path.join(androidDir, "responsive");
  const targetDir = path.join(packageRoot, "android", "responsive");
  // 少数只出一个 layout 的组件靠资源限定符自动切 Phone / Pad。
  // 这类组件的 layout 引用 `_phone` 资源名，必须在 values-sw600dp 里用同名
  // 资源覆盖成 Pad 值，否则 Pad 上会一直命中 phone 值。
  const qualifierAliases = new Map();
  if (componentSpec.id === "card-groups") {
    qualifierAliases.set(
      "spacing_app_grid_padding_phone",
      "spacing_app_grid_padding_pad",
    );
    qualifierAliases.set(
      "spacing_screen_margin_phone",
      "spacing_screen_margin_pad",
    );
    qualifierAliases.set(
      "spacing_app_group_padding_phone",
      "spacing_app_group_padding_pad",
    );
  }
  if (
    componentSpec.id === "card-groups" ||
    componentSpec.id === "list-app-collection"
  ) {
    qualifierAliases.set(
      "spacing_list_item_padding_phone",
      "spacing_list_item_padding_pad",
    );
  }
  for (const relative of [
    "README.md",
    "values/dimens.xml",
    "values-sw600dp/dimens.xml",
  ]) {
    const sourcePath = path.join(sourceDir, relative);
    const targetPath = path.join(targetDir, relative);
    if (!fs.existsSync(sourcePath)) continue;
    if (!relative.endsWith("dimens.xml")) {
      fs.mkdirSync(path.dirname(targetPath), { recursive: true });
      fs.copyFileSync(sourcePath, targetPath);
      continue;
    }
    const source = fs.readFileSync(sourcePath, "utf8");
    const blocks = [
      ...source.matchAll(/<dimen\s+name="([^"]+)">([^<]+)<\/dimen>/g),
    ]
      .filter(([, name]) => references.has(`dimen:${name}`))
      .map(([, name, value]) => `    <dimen name="${name}">${value}</dimen>`);
    if (relative === "values-sw600dp/dimens.xml") {
      const padValues = new Map(
        [
          ...source.matchAll(/<dimen\s+name="([^"]+)">([^<]+)<\/dimen>/g),
        ].map(([, name, value]) => [name, value]),
      );
      for (const [phoneName, padName] of qualifierAliases) {
        if (!references.has(`dimen:${phoneName}`)) continue;
        const padValue = padValues.get(padName);
        if (!padValue) continue;
        blocks.push(`    <dimen name="${phoneName}">${padValue}</dimen>`);
      }
    }
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
    const aliasNote =
      relative === "values-sw600dp/dimens.xml" && qualifierAliases.size
        ? `\n    <!-- Pad overrides reuse the phone resource names so a single layout adapts by qualifier. -->`
        : "";
    fs.writeFileSync(
      targetPath,
      `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <!-- Only responsive dimensions referenced by this component. -->${aliasNote}\n${blocks.join("\n")}\n</resources>\n`,
    );
  }
}

// 把 scripts/build-list-demo.mjs 生成的同源 Demo 复制进子包 demo/ 目录。
// Demo 目录结构与 generated/list-demo/ 完全一致（HTML + app.js + app.css +
// tokens.css + icons/figma/），因此同一份相对路径在预览站点与解压后的资源包里
// 都能直接打开，无需改写资源路径。
function writeListDemoPackageDemo(packageRoot, scope) {
  if (!fs.existsSync(listDemoShellFile)) {
    throw new Error(
      `Missing ${path.relative(root, listDemoShellFile)}; run scripts/build-list-demo.mjs first.`,
    );
  }
  const shell = JSON.parse(fs.readFileSync(listDemoShellFile, "utf8"));
  const entry = shell.scopes?.[scope];
  if (!entry?.html) throw new Error(`Missing list demo scope: ${scope}`);
  const demoRoot = path.join(packageRoot, "demo");
  fs.writeFileSync(path.join(demoRoot, "index.html"), entry.html);
  for (const file of ["app.js", "app.css"]) {
    fs.copyFileSync(path.join(listDemoDir, file), path.join(demoRoot, file));
  }
  copyDirectory(path.join(listDemoDir, "icons"), path.join(demoRoot, "icons"));
}

// 把 scripts/build-card-groups-demo.mjs 生成的同源 Demo 复制进 card-groups 包。
// 结构与 generated/card-groups-demo/ 一致：HTML + app.css + icons/figma/ + assets/，
// 因此解压后在 demo/ 内直接打开，不需要再改动任何相对路径。
function writeCardGroupsDemoPackageDemo(packageRoot) {
  const sourceDir = path.join(outDir, "card-groups-demo");
  const htmlFile = path.join(sourceDir, "index.html");
  if (!fs.existsSync(htmlFile)) {
    throw new Error(
      `Missing ${path.relative(root, htmlFile)}; run scripts/build-card-groups-demo.mjs first.`,
    );
  }
  const demoRoot = path.join(packageRoot, "demo");
  fs.writeFileSync(path.join(demoRoot, "index.html"), fs.readFileSync(htmlFile));
  fs.copyFileSync(path.join(sourceDir, "app.css"), path.join(demoRoot, "app.css"));
  copyDirectory(path.join(sourceDir, "icons"), path.join(demoRoot, "icons"));
  copyDirectory(path.join(sourceDir, "assets"), path.join(demoRoot, "assets"));
}

function writeZipPackage(parentDir, folderName) {
  annotateDeliveryXml(parentDir, folderName);
  try {
    execFileSync("zip", ["-qr", `${folderName}.zip`, folderName], {
      cwd: parentDir,
    });
  } catch {
    const note = [
      "zip command was not available during generation.",
      `Use the ${folderName}/ folder directly, or run: zip -qr ${folderName}.zip ${folderName}`,
      "",
    ].join("\n");
    fs.writeFileSync(path.join(parentDir, `${folderName}.zip.txt`), note);
  }
}

/* 研发交付包统一在组件 XML 顶部写入可复制的关键词与规则。 */
function annotateDeliveryXml(parentDir, folderName) {
  const componentsDir = path.join(parentDir, folderName, "android", "components");
  if (!fs.existsSync(componentsDir)) return;
  const header = [
    "<!--",
    "  LENOVO V2 DELIVERY",
    "  Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包",
    `  Package: ${folderName}`,
    "  Rule: 单模块一包；规则、Demo、Android XML 与依赖资源各自独立；不混入其他模块内容。",
    "  Structure: demo / android / tokens / docs / spec.json / DELIVERY_MANIFEST.json",
    "  Restore: docs/XML_RESTORATION.md",
    "-->",
  ].join("\n");
  for (const file of fs.readdirSync(componentsDir)) {
    if (!file.endsWith(".xml")) continue;
    const target = path.join(componentsDir, file);
    let text = fs.readFileSync(target, "utf8");
    if (text.includes("LENOVO V2 DELIVERY")) continue;
    if (text.startsWith("<?xml")) {
      const close = text.indexOf("?>");
      text = `${text.slice(0, close + 2)}\n${header}\n${text.slice(close + 2).replace(/^\n+/, "")}`;
    } else {
      text = `${header}\n${text}`;
    }
    fs.writeFileSync(target, text);
  }
}

function badgeReadme() {
  return `# Badge 徽章

用于通知用户功能更新及其他需要关注的信息。

## 文件

- \`spec.json\`: 组件规格、变量依赖、变体和交付资源索引
- \`IMPLEMENTATION.md\`: 提供给研发或 AI 的完整还原执行契约与验收清单
- \`VISUAL_ACCEPTANCE.md\`: Figma 四种模式和像素级验收清单
- \`DELIVERY_MANIFEST.json\`: 版本、来源、资源和文件清单
- \`CHANGELOG.md\`: 本次生成与变更记录
- \`references/README.md\`: Figma 节点与参考截图清单
- \`demo/index.html\`: 可离线打开的 HTML 交互 Demo，支持 Light / Dark 与 Phone / Pad 四种模式
- \`demo/tokens.css\`: Demo 使用的主题变量，来自当前基础变量构建结果
- \`IMPLEMENTATION.md\`: 提供给研发或 AI 的完整还原执行契约与验收清单
- \`VISUAL_ACCEPTANCE.md\`: Figma 四种模式和像素级验收清单
- \`DELIVERY_MANIFEST.json\`: 版本、来源、资源和文件清单
- \`CHANGELOG.md\`: 本次生成与变更记录
- \`references/README.md\`: Figma 节点与参考截图清单
- \`tokens/code.xml\`: 当前统一 Android 基础变量
- \`android/components/*.xml\`: 可直接接入的 Android layout 示例
- \`android/drawable/*.xml\`: Badge 背景 drawable
- \`android/responsive/*/dimens.xml\`: Phone / Pad 响应式变量，支持 Android qualifier 自动取值

## 接入规则

- 超过 9999 显示 \`1w+\`
- Numeric text uses Figma \`font/D-DIN Exp\`, \`size/subtitle/12\`, \`weight/bold\`
- 颜色、字号、圆角、尺寸必须引用 \`code.xml\` 中的资源
`;
}

/* 卡片组的响应式展示规则：只在组件声明了 responsiveLayout 时渲染，其余组件输出不变。 */
function responsiveLayoutMarkdown(layout) {
  const bands = (layout.breakpoints || [])
    .map((band) => `| ${band.band} | ${band.width} | ${band.devices} |`)
    .join("\n");
  const cards = (layout.cards || [])
    .map(
      (card) =>
        `| ${card.name} | ${card.phone} | ${card.padA} | ${card.padB} | ${card.minWidth} | ${card.gap} | ${card.scroll} |`,
    )
    .join("\n");
  return [
    `> 状态：${layout.status === "confirmed" ? "已确认（验收依据）" : "草案，待设计确认后再作为验收依据"}`,
    "",
    ...(layout.intro || []).map((line) => `- ${line}`),
    "",
    "### 档位判定",
    "",
    "| 档位 | 窗口宽度 | 设备形态 |",
    "| --- | --- | --- |",
    bands,
    "",
    "### 计算模型",
    "",
    `\`${layout.model.formula}\``,
    "",
    ...(layout.model.lines || []).map((line) => `- ${line}`),
    "",
    "### 逐卡片规则",
    "",
    "| 卡片 | phone | pad-A | pad-B | 最小宽度 | 卡间距 | 侧滑 |",
    "| --- | --- | --- | --- | --- | --- | --- |",
    cards,
    ...(layout.open?.length
      ? [
          "",
          "### 待确认（确认后本节转为正式规则）",
          "",
          ...layout.open.map((line, index) => `${index + 1}. ${line}`),
        ]
      : []),
  ].join("\n");
}

function componentPackageReadme(componentSpec) {
  const hasAndroidFiles =
    componentSpec.components.length || componentSpec.drawables.length;
  const demoDescription =
    componentSpec.id === "card-groups"
      ? "可离线打开的 HTML Demo，直接预渲染内容区 src/main.jsx 的卡片母版（结构、间距、颜色同源），支持 Light / Dark"
      : "可离线打开的 HTML 交互 Demo，支持 Light / Dark 与 Phone / Pad 四种模式";
  return `# ${componentSpec.name} ${componentSpec.cnName}

${componentSpec.description}

## 文件

- \`spec.json\`: 组件规格、变量依赖、变体和交付资源索引
- \`demo/index.html\`: ${demoDescription}
- \`demo/tokens.css\`: Demo 使用的主题变量，来自当前基础变量构建结果
- \`tokens/code.xml\`: 当前统一 Android 基础变量
${hasAndroidFiles ? "- `android/components/*.xml`: 可直接接入的 Android layout 示例\n- `android/drawable/*.xml`: 组件背景 drawable\n" : ""}${componentSpec.colorFiles?.length ? "- `android/color/*.xml`: 文字颜色与状态 selector\n" : ""}- \`android/responsive/*/dimens.xml\`: Phone / Pad 响应式变量，支持 Android qualifier 自动取值

## 接入规则

${componentSpec.rules.map((rule) => `- ${rule}`).join("\n")}${componentSpec.responsiveLayout ? `\n\n## ${componentSpec.responsiveLayout.title}\n\n${responsiveLayoutMarkdown(componentSpec.responsiveLayout)}` : ""}
`;
}

function componentImplementationGuide(componentSpec) {
  const sourceRows =
    Object.entries(componentSpec.source || {})
      .map(
        ([key, value]) =>
          `- ${key}: ${typeof value === "object" ? JSON.stringify(value) : value}`,
      )
      .join("\n") || "- Figma source is recorded in spec.json.";
  const variants =
    (componentSpec.variants || [])
      .map(
        (variant) =>
          `- ${variant.name}: ${variant.width || "-"} x ${variant.height || "-"}dp -> ${variant.resource || "implementation-specific"}`,
      )
      .join("\n") || "- Use the variants and states declared in spec.json.";
  const tokens = componentSpec.tokens || {};
  return `# ${componentSpec.name} Implementation Contract

This document is the execution contract for an engineer or AI implementing ${componentSpec.name}. It must be read together with spec.json, tokens/code.xml, the Android resources, and the HTML demo. Do not infer missing values from screenshots when a source mapping exists.

## 1. Source of Truth

1. Figma source and node IDs in spec.json are the authoritative visual source.
2. The ten-source merged base variable file is \`tokens/code.xml\`; do not add, remove, rename, duplicate, or reinterpret tokens.
3. Android layouts and drawables in \`android/\` are the delivery reference.
4. \`demo/index.html\` is the interaction and theme preview reference, not a second token source.

### Figma Traceability

${sourceRows}

## 2. Required Modes

The implementation must render and verify all four combinations:

- Light Phone
- Light Pad
- Dark Phone
- Dark Pad

Light and Dark values must remain paired at the same semantic token path. This includes backgrounds, gradients, borders, text, disabled states, and every icon fill or tint. Phone and Pad values must come from the responsive XML resources and Android qualifiers, not duplicated component constants.

## 3. Visual Variants

${variants}

${componentSpec.responsiveLayout ? `## 3.1 Responsive Layout Contract · ${componentSpec.responsiveLayout.title}\n\n${responsiveLayoutMarkdown(componentSpec.responsiveLayout)}\n\n` : ""}## 4. Token Mapping

### Colors
${(tokens.colors || []).map((token) => `- ${token}`).join("\n") || "- See the color mapping in spec.json."}

### Dimensions
${(tokens.dimensions || []).map((token) => `- ${token}`).join("\n") || "- See the dimension mapping in spec.json."}

### Typography
${(tokens.typography || []).map((token) => `- ${token}`).join("\n") || "- See the typography mapping in spec.json."}

The implementation must use these exact references. Hard-coded color, spacing, radius, height, width, font, or state values are not accepted when a mapped token exists.

## 5. Interaction Contract

- Reproduce every state and variant listed in spec.json; do not collapse states into one generic preview.
- The HTML demo must expose the relevant state controls and keep the selected state visually obvious.
- State changes must update the preview and the mapped variable/resource details together.
- Disabled states must not remain interactive unless the Figma specification explicitly defines an interaction.
- Replaceable Icon slots must remain replaceable while preserving the mapped size, alignment, and theme-aware color.

## 6. Delivery Contract

The final implementation must include:

- Android layouts for every declared variant
- Drawable and Icon resources referenced by those layouts
- Light and Dark base color resources
- Phone and Pad responsive resources
- \`tokens/code.xml\` and \`component-resources.xml\`
- \`demo/index.html\` and \`demo/tokens.css\`
- This implementation contract and \`spec.json\`

## 7. 100% Reconstruction Gate

Do not mark the component complete until all items pass:

- Figma node, variant, state, and source mapping checked one by one
- Light/Dark screenshot comparison completed
- Phone/Pad screenshot comparison completed
- Bounds, alignment, typography, color, border, radius, and spacing checked against the mapped values
- Icon asset, size, tint, and replacement behavior checked
- HTML demo and Android XML show the same state and token mapping
- \`npm run check\` passes with no unresolved Android references
- The ZIP contains every file listed in spec.json and this document

This package provides the complete reconstruction instructions and traceability. Pixel-level 100% fidelity still requires the final screenshot comparison against the referenced Figma nodes; an AI must perform that comparison rather than assume the package is correct by file presence alone.
`;
}

function writePackageGovernanceFiles(packageRoot, componentSpec, spec) {
  const sourceLinks = Object.entries(componentSpec.source || {})
    .map(
      ([key, value]) =>
        `| ${key} | ${typeof value === "object" ? JSON.stringify(value) : value} |`,
    )
    .join("\n");
  fs.writeFileSync(
    path.join(packageRoot, "references", "README.md"),
    `# Figma Reference Checklist\n\nUse the Figma nodes listed in spec.json as the visual reference. Capture and compare each declared state in Light/Dark and Phone/Pad before marking the component complete.\n\n## Source nodes\n\n| Key | Source |\n| --- | --- |\n${sourceLinks || "| source | See spec.json |"}\n\n## Required captures\n\n- Light Phone\n- Light Pad\n- Dark Phone\n- Dark Pad\n- Every variant and interaction state listed in spec.json\n\nReference screenshots are intentionally not fabricated by the generator. Attach the verified Figma captures here when the design file is available to the implementation agent.\n`,
  );
  fs.writeFileSync(
    path.join(packageRoot, "VISUAL_ACCEPTANCE.md"),
    `# Visual Acceptance Report\n\nComponent: ${componentSpec.name}\n\nStatus: PENDING Figma screenshot comparison\n\n## Checks\n\n- [ ] Figma source node and variant list checked one by one\n- [ ] Light Phone comparison passed\n- [ ] Light Pad comparison passed\n- [ ] Dark Phone comparison passed\n- [ ] Dark Pad comparison passed\n- [ ] Bounds, spacing, radius, border, typography and color checked\n- [ ] Icon asset, size, alignment, tint and replacement behavior checked\n- [ ] HTML Demo and Android XML show the same state mapping\n- [ ] No unresolved token or Android resource reference\n\nDo not change Status to PASS until the referenced Figma captures have been compared.\n`,
  );
  fs.writeFileSync(
    path.join(packageRoot, "CHANGELOG.md"),
    `# Change Log\n\n- Generated ${new Date().toISOString()} from the current ten-source base variable contract.\n- Includes Light/Dark resources, Phone/Pad responsive resources, HTML Demo, AI implementation contract and visual acceptance checklist.\n`,
  );
  const relativeFiles = [
    ...listFiles(packageRoot).map((filename) =>
      path.relative(packageRoot, filename).split(path.sep).join("/"),
    ),
    "DELIVERY_MANIFEST.json",
  ].sort();
  fs.writeFileSync(
    path.join(packageRoot, "DELIVERY_MANIFEST.json"),
    `${JSON.stringify(
      {
        package: componentSpec.id,
        name: componentSpec.name,
        generatedAt: new Date().toISOString(),
        baseContract: {
          sourceCount: 10,
          codeXml: "tokens/code.xml",
          lightDarkPaired: true,
          responsive: ["Phone", "Pad"],
        },
        references: {
          figma: componentSpec.source || {},
          variants: componentSpec.variants || [],
        },
        files: relativeFiles,
      },
      null,
      2,
    )}\n`,
  );
}

function listFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(filename));
    else files.push(filename);
  }
  return files;
}

function componentDemoHtml(componentSpec) {
  const variants = componentSpec.variants
    .map(
      (variant) => `<span class="variant">${escapeHtml(variant.name)}</span>`,
    )
    .join("");
  const accessoryDemoRecords =
    componentSpec.id === "accessory-image"
      ? JSON.parse(
          fs.readFileSync(
            path.join(outDir, "data", "accessory-apps.json"),
            "utf8",
          ),
        ).records.slice(0, 4)
      : [];
  const listDemoRecords =
    componentSpec.id === "list"
      ? JSON.parse(
          fs.readFileSync(
            path.join(outDir, "data", "accessory-apps.json"),
            "utf8",
          ),
        ).records.slice(0, 14)
      : [];
  const markup = componentDemoMarkup(
    componentSpec.id,
    componentSpec.id === "accessory-image"
      ? accessoryDemoRecords
      : listDemoRecords,
  );
  const menuIconSvg = {
    ...Object.fromEntries(
      [
        ["star", "ic_star_outline.svg"],
        ["external", "ic_external-link_outline.svg"],
        ["help", "ic_help-circle_outline.svg"],
      ].map(([key, filename]) => [
        key,
        encodeURIComponent(
          fs.readFileSync(path.join(root, "icons", "figma", filename), "utf8"),
        ),
      ]),
    ),
  };
  const menuDemoCss =
    componentSpec.id === "menu"
      ? `
    .menu-demo { display: grid; justify-items: center; gap: 12px; }
    .menu-icon-slot { display: grid; width: 40px; height: 40px; flex: 0 0 40px; place-items: center; }
    .menu-icon { display: block; width: 22px; height: 22px; background: var(--color-ui-basic-text-1); -webkit-mask: var(--menu-icon-url) center / contain no-repeat; mask: var(--menu-icon-url) center / contain no-repeat; }
    .menu-icon.star { --menu-icon-url: url("data:image/svg+xml,${menuIconSvg.star}"); }
    .menu-icon.external { --menu-icon-url: url("data:image/svg+xml,${menuIconSvg.external}"); }
    .menu-icon.help { --menu-icon-url: url("data:image/svg+xml,${menuIconSvg.help}"); }
    .menu-selection { margin: 0; color: var(--color-ui-basic-text-2); font-size: 12px; line-height: 18px; }
  `
      : "";
  const buttonDemoCss =
    componentSpec.id === "button"
      ? `
    .button-demo { display: grid; gap: 16px; width: min(100%, 960px); }
    .button-demo-section { display: grid; gap: 12px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-l1); background: var(--color-ui-basic-bg-base-2); padding: 16px; }
    .button-demo-section h2 { margin: 0; font-size: var(--android-style-type-title1-bold-font-size); }
    .button-demo-table { display: grid; gap: 8px; overflow-x: auto; }
    .button-demo-row { display: grid; grid-template-columns: 96px 54px 66px 67px 87px 26px 32px 150px; align-items: center; gap: 12px; min-width: 720px; }
    .button-demo-row > span { color: var(--color-ui-basic-text-2); font-size: var(--android-style-type-subtitle1-bold-font-size); }
    .demo-button { display: inline-flex; min-width: 0; min-height: var(--android-h-m2); align-items: center; justify-content: center; gap: 8px; border: 0; border-radius: var(--android-r-full); padding: 0 12px; cursor: pointer; font-family: var(--font-system); font-size: var(--android-size-button-14); font-weight: var(--android-style-type-button2-regular-font-weight); transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)), color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .demo-button.s { min-width: var(--android-mw-button-m2); min-height: var(--android-h-m1); padding: 0 8px; font-size: var(--android-size-button-12); font-weight: var(--android-style-type-button1-regular-font-weight); }
    .demo-button.m { min-width: var(--android-mw-button-m3); min-height: var(--android-h-m2); font-weight: var(--android-style-type-button2-regular-font-weight); }
    .demo-button.l { min-width: var(--android-mw-button-l); min-height: var(--android-h-l1); font-size: var(--android-size-button-16); font-weight: var(--android-style-type-button3-bold-font-weight); }
    .demo-button.icon-text-s { min-width: var(--android-mw-button-icon-text-s); }
    .demo-button.icon-text-m { min-width: var(--android-mw-button-icon-text-m); }
    .demo-button.icon-only { aspect-ratio: 1; padding: 0; }
    .demo-button.icon-only.s { width: var(--android-h-m1); }
    .demo-button.icon-only.m { width: var(--android-h-m2); }
    .icon-leading { display: inline-block; flex: 0 0 auto; width: 12px; height: 12px; box-sizing: border-box; border: 1.5px solid currentColor; border-radius: 50%; }
    .demo-button.m .icon-leading, .demo-button.icon-text-m .icon-leading { width: 14px; height: 14px; }
    .demo-button.ghost-green { background: transparent; color: var(--color-functional-green-6); }
    .demo-button.default, .demo-button.blue, .demo-button.black { background: var(--color-ui-basic-fill-element-2); }
    .demo-button.default { color: var(--color-functional-green-6); }
    .demo-button.green { background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
    .demo-button.blue { color: var(--color-functional-blue-6); }
    .demo-button.black { color: var(--color-ui-basic-text-1); }
    .demo-button.inverse { background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); }
    .demo-button.white { background: var(--color-ui-basic-fill-button-white-1); color: var(--color-on-accent-default); }
    .demo-button.is-pressed, .demo-button.default:hover, .demo-button.blue:hover, .demo-button.black:hover, .demo-button.ghost-green:hover { background: var(--color-ui-basic-fill-element-3); }
    .demo-button.green.is-pressed, .demo-button.green:hover { background: var(--color-functional-green-7); }
    .demo-button.white.is-pressed { background: var(--color-ui-basic-fill-button-white-2); }
    .demo-button:disabled { cursor: not-allowed; opacity: .42; }
    ${fs.readFileSync(path.join(root, "src/styles.css"), "utf8").match(/\.demo-button\.green:disabled \{[^}]+\}/)[0]}
    .button-demo-state-grid, .button-demo-modules { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
    .button-demo-state { display: grid; gap: 10px; align-content: start; border: 1px dashed var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); padding: 16px; }
    .button-demo-state > div, .button-demo-module-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
    .button-demo-module { display: grid; gap: 10px; align-content: start; border: 1px dashed var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); padding: 12px; }
    .demo-link { border: 0; background: transparent; color: var(--color-functional-blue-6); padding: 0; cursor: pointer; font-size: var(--android-size-button-14); }
    .demo-progress { position: relative; display: grid; width: min(100%, var(--android-width-button-progress)); height: var(--android-height-button-progress); overflow: hidden; place-items: center; border-radius: var(--android-r-full); background: var(--color-ui-basic-bg-base-2); color: var(--color-functional-green-6); font-size: var(--android-size-button-16); font-weight: 600; cursor: pointer; }
    .demo-progress::before { position: absolute; inset: 0 auto 0 0; width: var(--progress, 0%); border-radius: var(--android-r-full) 0 0 var(--android-r-full); background: var(--color-functional-green-6); content: ""; }
    .demo-progress > span { position: relative; z-index: 1; }
    .demo-progress .progress-text-fill { position: absolute; inset: 0; width: 100%; overflow: hidden; color: var(--color-on-accent-default); clip-path: inset(0 calc(100% - var(--progress, 0%)) 0 0); }
    .demo-progress.is-complete { background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
    .demo-progress.is-complete::before, .demo-progress.is-complete .progress-text-fill { border-radius: inherit; }
    .demo-floating { display: inline-grid; width: var(--android-size-40); height: var(--android-size-40); place-items: center; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); box-shadow: var(--effect-shadow-floating); color: var(--color-ui-basic-text-1); cursor: pointer; transition: color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .demo-floating .button-voice-glyph { display: block; width: var(--android-size-26); height: var(--android-size-26); background: currentColor; mask: url("../icons/figma/ic_voice_outline.svg") center / contain no-repeat; -webkit-mask: url("../icons/figma/ic_voice_outline.svg") center / contain no-repeat; }
    .demo-floating.is-pressed { color: var(--color-ui-basic-text-2); }
    .demo-floating.is-disabled { color: var(--color-ui-basic-text-4); }
    @media (max-width: 720px) { .button-demo-state-grid, .button-demo-modules { grid-template-columns: 1fr; } }
  `
      : "";
  const listDemoCss =
    componentSpec.id === "list"
      ? `
    .list-demo { display: grid; gap: 16px; width: 100%; max-width: 100%; min-width: 0; }
    .list-demo .list-demo-grid { width: 100%; min-width: 0; }
    .list-demo-module { display: grid; gap: 12px; width: 100%; min-width: 0; }
    .list-demo-module-heading { display: grid; gap: 4px; border-bottom: 1px solid var(--color-ui-basic-line-1); padding-bottom: 10px; }
    .list-demo-module-heading strong { font-size: var(--android-style-type-title1-bold-font-size); }
    .list-demo-module-heading small { color: var(--color-ui-basic-text-3); font-size: var(--android-size-subtitle-12); }
    .list-demo-module-kicker { color: var(--color-functional-green-6); font-size: 10px; font-weight: 600; letter-spacing: .08em; }
    .list-demo .button.button-m, .list-demo .button.button-s, .button.button-m, .button.button-s { display: inline-flex; align-items: center; justify-content: center; border: 0; border-radius: var(--android-r-full); font-family: var(--font-hyqihei); line-height: normal; white-space: nowrap; }
    .list-demo .button.button-m, .button.button-m { width: var(--android-mw-button-m3); min-width: var(--android-mw-button-m3); height: var(--android-h-m2); min-height: var(--android-h-m2); padding: 0 var(--android-p-button-m2); font-size: var(--android-size-button-14); font-weight: var(--android-style-type-button2-regular-font-weight); }
    .list-demo .button.button-s, .button.button-s { width: var(--android-mw-button-m2); min-width: var(--android-mw-button-m2); height: var(--android-h-m1); min-height: var(--android-h-m1); padding: 0 var(--android-p-button-m1); font-size: var(--android-size-button-12); font-weight: var(--android-style-type-button1-regular-font-weight); }
    .list-demo .button.button-default, .button.button-default { background: var(--color-ui-basic-fill-element-2); color: var(--color-functional-green-6); }
    .list-demo .button.button-default:hover, .list-demo .button.button-default.is-pressed, .button.button-default:hover, .button.button-default.is-pressed { background: var(--color-ui-basic-fill-element-3); color: var(--color-functional-green-7); }
    .list-demo .button.button-white, .button.button-white { background: var(--color-ui-basic-fill-button-white-1); color: var(--color-on-accent-default); }
    .list-demo .button.button-white:hover, .list-demo .button.button-white.is-pressed, .button.button-white:hover, .button.button-white.is-pressed { background: var(--color-ui-basic-fill-button-white-2); }
    .list-demo .button.button-blue, .button.button-blue { background: var(--color-ui-basic-fill-element-2); color: var(--color-functional-blue-6); }
    .list-demo .button.button-blue:hover, .list-demo .button.button-blue.is-pressed, .button.button-blue:hover, .button.button-blue.is-pressed { background: var(--color-ui-basic-fill-element-3); color: var(--color-functional-blue-7); }
    .list-demo-grid { display: grid; grid-template-columns: 1fr; gap: 16px; }
    .list-demo-card { display: grid; align-content: start; gap: 12px; width: 100%; min-width: 0; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 16px; }
    .list-demo-card header { display: grid; gap: 4px; border-bottom: 1px solid var(--color-ui-basic-line-1); padding-bottom: 12px; }
    .list-demo-card header strong { font-size: var(--android-style-type-body1-bold-font-size); }
    .list-demo-card header small, .list-demo-label { color: var(--color-ui-basic-text-3); font-size: var(--android-size-subtitle-12); }
    .list-demo-section-title { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; }
    .list-demo-section-title span { color: var(--color-ui-basic-text-3); font-size: var(--android-size-subtitle-12); }
    .list-section-title-bar-block { display: grid; gap: 8px; }
    .list-section-title-bar-stack { display: grid; gap: 4px; }
    .list-section-title-bar { display: flex; width: 100%; height: 40px; align-items: center; justify-content: space-between; border: 0; border-radius: 0; background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); padding: 0 var(--android-spacing-app-group-padding-phone) 0 var(--android-spacing-screen-margin-phone); cursor: pointer; text-align: left; }
    .list-section-title-bar.is-large strong { color: var(--color-ui-basic-text-1); font-size: var(--android-style-type-title1-bold-font-size); font-weight: var(--android-style-type-title1-bold-font-weight); line-height: var(--android-style-type-title1-bold-line-height); }
    .list-section-title-bar.is-small strong { color: var(--color-ui-basic-text-2); font-size: var(--android-style-type-subtitle1-bold-font-size); font-weight: var(--android-style-type-subtitle1-bold-font-weight); line-height: 1; }
    .list-section-title-bar-right { display: inline-flex; align-items: center; gap: 0; color: var(--color-ui-basic-text-2); }
    .list-section-title-bar-right > span { font-size: var(--android-style-type-subtitle1-regular-font-size); font-weight: var(--android-style-type-subtitle1-regular-font-weight); line-height: 1; }
    .list-section-title-bar-disclosure { display: grid; width: var(--android-size-20); height: var(--android-size-20); flex: 0 0 var(--android-size-20); place-items: center; visibility: visible; opacity: 1; }
    .list-section-title-bar-disclosure img { display: block; width: var(--android-size-16); height: var(--android-size-16); flex: 0 0 var(--android-size-16); object-fit: contain; visibility: visible; opacity: 1; }
    .list-section-title-bar:hover, .list-section-title-bar.is-selected { background: var(--color-ui-basic-fill-element-1); }
    @media (min-width: 721px) { .list-section-title-bar { padding: 0 var(--android-spacing-app-group-padding-pad) 0 var(--android-spacing-screen-margin-pad); } }
    .list-demo .list-section-title-bar { padding: 0 var(--android-spacing-app-group-padding-phone) 0 var(--android-spacing-screen-margin-phone); }
    .list-demo-item { display: flex; width: 100%; min-width: 0; align-items: center; gap: 12px; border: 0; border-radius: var(--android-r-m3); background: transparent; padding: 12px; color: var(--color-ui-basic-text-1); text-align: left; cursor: pointer; }
    .list-demo-item:hover, .list-demo-item.active { background: var(--color-ui-basic-fill-element-1); }
    .list-demo-icon { display: block; width: 56px; height: 56px; flex: 0 0 56px; overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m3); }
    .list-demo-icon img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .list-demo-copy { display: grid; min-width: 0; gap: 4px; }
    .list-demo-copy strong, .list-demo-copy small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .list-demo-copy strong { font-size: var(--android-style-type-title1-bold-font-size); line-height: var(--android-lineheight-22); }
    .list-demo-copy small { color: var(--color-ui-basic-text-2); font-size: var(--android-size-subtitle-12); }
    .list-demo-page-category-control { display: inline-flex; width: max-content; max-width: 100%; overflow: auto; border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-1); padding: 4px; }
    .list-demo-page-category-control button { min-height: 32px; border: 0; border-radius: var(--android-r-full); background: transparent; padding: 0 12px; color: var(--color-ui-basic-text-2); cursor: pointer; }
    .list-demo-page-category-control button.active { background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
    .list-demo-page-element-card { display: grid; gap: 12px; border-top: 1px solid var(--color-ui-basic-line-1); padding-top: 12px; }
    .list-demo-page-element-card header { display: grid; gap: 4px; }
    .list-demo-page-element-card header strong { font-size: var(--android-style-type-body1-bold-font-size); }
    .list-demo-page-element-card header small { color: var(--color-ui-basic-text-3); font-size: 12px; }
    .list-demo-page-category-panel { display: grid; gap: 12px; }
    .list-demo-page-category-panel[hidden] { display: none; }
    .list-demo-page-variant { display: grid; gap: 4px; }
    .list-demo-page-variant > span { color: var(--color-ui-basic-text-3); font-size: 12px; }
    .list-demo-item-app-page-element { position: relative; display: flex; min-height: 80px; align-items: stretch; background: transparent; color: var(--color-ui-basic-text-1); }
    .list-demo-item-app-page-divider { position: absolute; right: 0; bottom: 0; left: 80px; height: var(--android-stroke-width, 0.6px); background: var(--color-ui-basic-line-1); pointer-events: none; }
    .list-demo-item-app-page-element { transition: opacity var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .list-demo-item-app-page-content { display: flex; min-width: 0; flex: 1; align-items: center; border: 0; background: transparent; padding: 0; color: inherit; cursor: pointer; text-align: left; transform-origin: center; transition: transform var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    /* Figma pressed=on（981:140440）：整行根节点 80% 不透明度，DividerInRow 一起变淡；
       内容层再等比缩到 96%，分隔线位于根节点、不参与缩放。安装按钮只触发自身按压。 */
    .list-demo-item-app-page-element:has(> .list-demo-item-app-page-content:active) { opacity: .8; }
    .list-demo-item-app-page-content:active { transform: scale(.96); opacity: 1; }
    .list-demo-item-app-page-icon { display: grid; width: 80px; height: 80px; flex: 0 0 80px; place-items: center; }
    .list-demo-item-app-page-icon .list-demo-accessory-source { width: 50px; height: 50px; margin: 0; }
    .list-demo-item-app-page-icon.size-56 .list-demo-accessory-source { width: 56px; height: 56px; }
   .list-demo-item-app-page-icon .list-demo-icon { width: 100%; height: 100%; flex: 0 0 100%; }
    .list-demo-item-app-page-copy { display: grid; min-width: 0; flex: 1; align-content: center; gap: 4px; padding-right: 8px; }
    .list-demo-item-app-page-copy strong, .list-demo-item-app-page-copy small { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .list-demo-item-app-page-copy strong { font-size: var(--android-style-type-title1-bold-font-size); line-height: var(--android-lineheight-22); }
    .list-demo-item-app-page-copy small { color: var(--color-ui-basic-text-2); font-size: var(--android-size-subtitle-12); line-height: 12px; }
    .list-demo-item-app-page-copy .list-demo-item-app-page-meta { color: var(--color-ui-basic-text-2); font-size: var(--android-size-subtitle-12); line-height: 16px; }
    .list-demo-app-page-tags { display: flex; flex-wrap: wrap; gap: 4px; }
    .list-demo-app-page-tags i { border-radius: 4px; background: var(--color-functional-purple-1); padding: 3px; color: var(--color-functional-purple-5); font-size: 10px; font-style: normal; line-height: 12px; }
    .list-demo-app-page-tags i:last-child { background: var(--color-functional-teal-1); color: var(--color-functional-teal-6); }
    .list-demo-item-app-page-action { align-self: center; margin-right: 12px; }
    .list-demo-item-app-page-element.is-dark-app { background: transparent; color: var(--color-on-accent-default); }
    .list-demo-item-app-page-element.is-dark-app .list-demo-item-app-page-copy strong { color: color-mix(in srgb, var(--color-on-accent-default) 90%, transparent); }
    .list-demo-item-app-page-element.is-dark-app .list-demo-item-app-page-copy small { color: color-mix(in srgb, var(--color-on-accent-default) 50%, transparent); }
    .list-demo-item-app-page-element.is-dark-app .list-demo-item-app-page-divider { background: color-mix(in srgb, var(--color-on-accent-default) 15%, transparent); }
    .list-demo-single { min-height: 56px; }
    .list-demo-collection-groups { display: grid; gap: 12px; }
    .list-demo-collection-groups section { display: grid; gap: 4px; }
    .list-demo-collection-groups h3 { margin: 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-subtitle-12); font-weight: var(--android-style-type-subtitle1-bold-font-weight); }
    .list-demo-collection-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; justify-items: start; gap: 8px; }
    .list-demo-collection-group-set { display: grid; gap: var(--android-spacing-list-item-padding-phone); }
    .list-demo-collection-group { display: grid; gap: var(--android-p-list-item-2); min-width: 0; }
    .list-demo-collection-group-title { display: grid; gap: var(--android-p-list-item-1); }
    .list-demo-collection-group-title > div:first-child { display: grid; gap: 4px; }
    .list-demo-collection-group-title small { color: var(--color-ui-basic-text-3); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 12px; }
    .list-demo-collection-group-title .list-section-title-bar { border: 0; }
    .list-demo-collection-group-items { display: flex; flex-wrap: nowrap; gap: 0; min-width: 0; overflow-x: auto; padding-bottom: 2px; }
    .list-demo-collection-item { display: grid; width: fit-content; max-width: 100%; min-width: 0; align-content: start; align-self: start; justify-items: center; justify-self: start; height: fit-content; row-gap: 0; border: 0; background: transparent; padding: var(--android-p-list-item-2, 8px) var(--android-spacing-list-item-padding-phone, 8px); color: var(--color-ui-basic-text-1); text-align: center; cursor: pointer; transition: transform var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)), opacity var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .list-demo-collection-item.size-m { width: 82px; min-width: 82px; }
    .list-demo-collection-item.size-s { width: 76px; min-width: 76px; }
    .list-demo-collection-item.is-dark-app, .list-demo-collection-item.is-dark-app:hover, .list-demo-collection-item.is-dark-app.active { background: transparent; color: var(--color-ui-basic-text-1); }
    .list-demo-collection-item:active { transform: scale(.96); opacity: .8; }
    .list-demo-accessory-source { display: block; width: 56px; height: 56px; margin-bottom: 8px; overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m3); }
    .list-demo-accessory-source .list-demo-accessory-image-icon { display: block; width: 100%; height: 100%; }
    .list-demo-accessory-source.is-quick, .list-demo-accessory-image-icon.is-quick, .list-demo-accessory-source.is-quick .list-demo-accessory-image-icon { border-radius: var(--android-r-full); }
    .list-demo-accessory-source .list-demo-icon { width: 100%; height: 100%; flex: none; border: 0; border-radius: 0; }
    .list-demo-accessory-source .list-demo-accessory-image-icon.size-50 { width: 50px; height: 50px; border-radius: var(--android-r-m2); }
    .list-demo-accessory-source .list-demo-accessory-image-icon.size-56 { border-radius: var(--android-r-m3); }
    .list-demo-collection-item.size-s .list-demo-accessory-source { width: 50px; height: 50px; border-radius: var(--android-r-m2); }
    .list-demo-collection-item.size-s.is-game .list-demo-accessory-source, .list-demo-collection-item.size-s.is-game .list-demo-accessory-image-icon { border-radius: var(--android-r-full); }
    .list-demo-collection-item strong { width: 100%; max-width: 100%; margin-bottom: 12px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: var(--android-style-type-subtitle2-regular-font-size); }
    .list-demo-card-item { display: flex; align-items: center; gap: 12px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-2); padding: 12px; color: var(--color-ui-basic-text-1); text-align: left; cursor: pointer; }
    .list-demo-card-item:hover, .list-demo-card-item.active { background: var(--color-ui-basic-fill-element-1); }
    .list-demo-card-stack, .list-demo-stack { display: grid; gap: 8px; }
    @media (min-width: 721px) { .list-demo-collection-group-set { gap: var(--android-spacing-list-item-padding-pad); }.list-demo-collection-item { padding-inline: var(--android-spacing-list-item-padding-pad, 16px); } }
    @media (max-width: 720px) { .list-demo-grid { grid-template-columns: 1fr; }.list-demo-collection-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `
      : "";
  const searchDemoCss =
    componentSpec.id === "search"
      ? `
    .search-demo { display: grid; gap: 16px; width: min(100%, 720px); }
    .search-demo-state { display: grid; gap: 8px; }
    .search-demo-state > strong { color: var(--color-ui-basic-text-2); font-size: 12px; }
    .search-demo-field { display: flex; width: 288px; height: var(--android-h-m3); align-items: center; overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: var(--color-ui-basic-bg-base-3); box-shadow: var(--effect-shadow-floating); color: var(--color-ui-basic-text-1); cursor: pointer; padding: 0; text-align: left; }
    .search-demo-field.resting { background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); color: var(--color-ui-basic-text-2); }
    .search-demo-field.resting .search-demo-value, .search-demo-field.active1 .search-demo-value { color: var(--color-ui-basic-text-2); }
    .search-demo-field.active2 .search-demo-value, .search-demo-field.value .search-demo-value { color: var(--color-ui-basic-text-1); }
    .search-demo-icon, .search-demo-clear { display: grid; width: 40px; height: 40px; flex: 0 0 40px; place-items: center; }
    .search-demo-glyph { display: block; color: var(--color-ui-basic-text-1); }
    .search-demo-glyph.search { width: 22px; height: 22px; }
    .search-demo-field.resting .search-demo-glyph.search { color: var(--color-ui-basic-text-1); }
    .search-demo-glyph.close { width: 18px; height: 18px; color: var(--color-ui-basic-text-4); }
    .search-demo-content { position: relative; display: flex; min-width: 0; flex: 1 1 auto; height: 100%; align-items: center; gap: 2px; font-size: var(--android-size-16); line-height: var(--android-lineheight-22); }
    .search-demo-clear { margin-left: auto; }
    .search-demo-cursor { width: 2px; height: 20px; flex: 0 0 2px; border-radius: var(--android-r-full); background: linear-gradient(to bottom, var(--color-functional-blue-6), var(--color-functional-green-6)); opacity: 0; animation: search-demo-cursor-fade 1.2s ease-in-out infinite; }
    .search-demo-field.active1 .search-demo-cursor { position: absolute; left: 0; z-index: 1; }
    .search-demo-field.active2 .search-demo-cursor { display: none; }
    .search-demo-field.resting .search-demo-cursor, .search-demo-field.value .search-demo-cursor { display: none; }
    @keyframes search-demo-cursor-fade { 0%, 100% { opacity: .2; } 50% { opacity: 1; } }
    .search-demo-value { min-width: 0; overflow: hidden; flex: 0 1 auto; white-space: nowrap; text-overflow: ellipsis; caret-color: transparent; }
  `
      : "";
  const accessoryDemoCss =
    componentSpec.id === "accessory-image"
      ? `
    .accessory-demo { display: grid; gap: 20px; justify-items: center; }
    .accessory-demo-variants { display: grid; gap: 16px; }
    .accessory-demo-variant { display: grid; gap: 8px; }
    .accessory-demo-variant > strong { color: var(--color-ui-basic-text-1); font-size: 14px; }
    .accessory-demo-row { display: flex; align-items: end; gap: 24px; }
    .accessory-demo-item { display: grid; justify-items: center; gap: 6px; color: var(--color-ui-basic-text-2); font-size: 12px; }
    .accessory-demo-appicon { display: block; width: var(--demo-icon-size); height: var(--demo-icon-size); overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-1); border-radius: var(--demo-icon-radius); background: var(--color-ui-basic-bg-base-3); }
    .accessory-demo-appicon img { display: block; width: 100%; height: 100%; object-fit: cover; }
    .accessory-demo-appicon.app.size-24 { --demo-icon-radius: var(--android-r-s); }
    .accessory-demo-appicon.app.size-40 { --demo-icon-radius: var(--android-r-m1); }
    .accessory-demo-appicon.app.size-50 { --demo-icon-radius: var(--android-r-m2); }
    .accessory-demo-appicon.app.size-56 { --demo-icon-radius: var(--android-r-m3); }
    .accessory-demo-appicon.quick { --demo-icon-radius: var(--android-r-full); }
    .accessory-demo-shape { display: grid; place-items: center; width: 26px; height: 26px; color: var(--color-ui-basic-text-1); }
    .accessory-demo-shape.round { border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); }
    .accessory-demo-shape.default { width: 32px; height: 32px; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-1); border-radius: var(--android-r-s1); background: linear-gradient(180deg, var(--color-functional-graphite-4), var(--color-functional-graphite-6)); color: var(--color-on-accent-default); }
    .accessory-demo-icon { display: block; width: 16px; height: 16px; box-sizing: border-box; border: 1.5px solid currentColor; border-radius: var(--android-r-full); }
    .accessory-demo-shape.default .accessory-demo-icon { width: 18px; height: 18px; }
  `
      : "";
  const systemDemoCss = [
    "system",
    "scrollbar",
    "scroll-overlay",
    "divider",
  ].includes(componentSpec.id)
    ? `
    .system-demo { display: grid; gap: 20px; width: min(100%, 960px); }
    .system-demo-section { display: grid; gap: 12px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-l1); background: var(--color-ui-basic-bg-base-2); padding: 16px; }
    .system-demo-section h2 { margin: 0; font-size: var(--android-style-type-title1-bold-font-size); }
    .system-demo-note { margin: 0; color: var(--color-ui-basic-text-2); font-size: 12px; }
    .system-demo-scrollbar-layout { display: grid; grid-template-columns: minmax(220px, 360px) minmax(0, 1fr); align-items: center; gap: 20px; }
    .system-demo-scrollbar, .system-demo-overlay { position: relative; display: block; overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); cursor: pointer; padding: 0; text-align: left; }
    .system-demo-scrollbar { width: min(100%, 360px); height: 240px; }
    .system-demo-scrollbar-surface { position: absolute; inset: 14px 42px 42px 14px; overflow-y: auto; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-2); border-radius: var(--android-r-s1); background: var(--color-ui-basic-bg-base-1); scrollbar-width: none; }
    .system-demo-scrollbar-surface::-webkit-scrollbar { display: none; }
    .system-demo-scrollbar-surface::after { position: absolute; inset: 16px 18px; min-height: 480px; background: repeating-linear-gradient(to bottom, var(--color-ui-basic-text-3) 0 5px, transparent 5px 17px); content: ""; opacity: .28; pointer-events: none; }
    .system-demo-scrollbar-surface .scroll-content-lines { display: block; height: 520px; }
    .system-demo-scrollbar-track { position: absolute; top: 14px; right: 14px; bottom: 42px; width: 12px; border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-1); cursor: pointer; }
    .system-demo-scrollbar-track i { position: absolute; top: 0; right: 4px; width: 4px; height: 56px; border-radius: var(--android-r-full); background: var(--color-ui-basic-line-3); cursor: grab; transition: top 80ms linear; }
    .system-demo-scrollbar-track i:active { cursor: grabbing; }
    .system-demo-scrollbar strong, .system-demo-scrollbar small { position: absolute; left: 14px; }
    .system-demo-scrollbar strong { bottom: 24px; font: 600 12px ui-monospace, monospace; }
    .system-demo-scrollbar small { bottom: 8px; color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .system-demo-overlay-grid { display: grid; gap: 12px; width: 100%; }
    .system-demo-overlay-item { display: grid; gap: 6px; width: 100%; }
    .system-demo-overlay-caption { display: flex; justify-content: space-between; color: var(--color-ui-basic-text-1); font: 600 12px ui-monospace, monospace; }
    .system-demo-overlay-caption small { color: var(--color-ui-basic-text-2); font-weight: 400; }
    .system-demo-overlay { width: 100%; min-width: 0; min-height: 96px; }
    .system-demo-overlay[data-system-demo-scroll="overlay s"] { height: 96px !important; }
    .system-demo-overlay[data-system-demo-scroll="overlay m"] { height: 144px !important; }
    .system-demo-overlay[data-system-demo-scroll="overlay l"] { height: 200px !important; }
    .system-demo-overlay[data-system-demo-scroll="overlay bottom"] { height: 96px !important; }
    .system-demo-overlay::before { position: absolute; inset: 0; z-index: 0; background: repeating-linear-gradient(90deg, color-mix(in srgb, var(--color-ui-basic-bg-base-3) 26%, transparent) 0 4px, transparent 4px 24px); content: ""; opacity: .72; }
    .system-demo-overlay-fill { position: absolute; inset: 0; z-index: 1; display: block; width: 100%; height: 100%; opacity: 1; transition: opacity 180ms ease; }
    .system-demo-overlay.is-scrolled .system-demo-overlay-fill { opacity: 1; }
    /* 三档断点分别对齐 Figma ScrollOverlay-Top-to-Bottom（214:5978）的三个变体：
       S 942:189991 → 31.795% / 67.788% / 100%
       M 214:5974  → 50% / 75.159% / 100%
       L 882:175897 → 50% / 74.893% / 100%
       三段连续下降，不设 S2 平台段，避免出现横向硬分割线。 */
    .system-demo-overlay-s { height: 96px; background: linear-gradient(to bottom, var(--color-ui-advanced-gradient-scroll-overlay-s3) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s3) 31.795%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 67.788%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 100%); }
    .system-demo-overlay-m { height: 144px; background: linear-gradient(to bottom, var(--color-ui-advanced-gradient-scroll-overlay-s3) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s3) 50%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 75.159%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 100%); }
    .system-demo-overlay-l { height: 200px; background: linear-gradient(to bottom, var(--color-ui-advanced-gradient-scroll-overlay-s3) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s3) 50%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 74.893%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 100%); }
    .system-demo-overlay-bottom { height: 96px; background: linear-gradient(to top, var(--color-ui-advanced-gradient-scroll-overlay-s3) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 31.795%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 67.788%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 100%); }
    .system-demo-divider { display: grid; gap: 16px; width: min(100%, 520px); }
    .system-demo-divider-row, .system-demo-divider-block { display: flex; align-items: center; gap: 12px; color: var(--color-ui-basic-text-1); }
    .system-demo-divider-row i { width: 129px; height: var(--android-stroke-width, 0.6px); background: var(--color-ui-basic-line-1); }
    .system-demo-divider-block { flex-direction: column; gap: 10px; }
    .system-demo-divider-block i { width: 1px; height: 16px; background: var(--color-ui-basic-line-1); }
    .system-demo-divider-row.is-inspected, .system-demo-divider-block.is-inspected { outline: 2px solid var(--color-functional-green-6); outline-offset: 4px; }
  `
    : "";
  const emptyStateDemoCss =
    componentSpec.id === "empty-state"
      ? `
    .empty-demo { display: grid; gap: 16px; width: min(100%, 640px); }
    .empty-demo-controls { display: flex; flex-wrap: wrap; gap: 8px; }
    .empty-demo-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .empty-demo-layout-control[hidden] { display: none; }
    .empty-demo-stage { display: grid; min-height: 280px; place-items: center; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 24px; }
    .empty-demo-empty, .empty-demo-loading { display: flex; width: 300px; max-width: 100%; align-items: center; }
    .empty-demo-empty[hidden], .empty-demo-loading[hidden], .empty-demo-layout-control[hidden], .tag-demo-item[hidden] { display: none !important; }
    .empty-demo-empty { flex-direction: column; gap: 20px; }
    .empty-demo-empty.has-button { gap: 16px; }
    .empty-demo-action.button.button-m.button-black { display: inline-flex; width: var(--android-mw-button-m3); min-width: var(--android-mw-button-m3); height: var(--android-h-m2); min-height: var(--android-h-m2); align-items: center; justify-content: center; border: 1px solid transparent; border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); color: var(--color-ui-basic-text-1); padding: 0 var(--android-p-button-m2); font-family: var(--font-hyqihei); font-size: var(--android-size-button-14); font-weight: var(--android-style-type-button2-regular-font-weight); line-height: normal; white-space: nowrap; transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .empty-demo-action.button.button-m.button-black:hover, .empty-demo-action.button.button-m.button-black.is-pressed { background: var(--color-ui-basic-fill-element-3); }
    ${fs.readFileSync(path.join(root, "src/empty-state-copy.css"), "utf8")}
    .empty-demo-loading { flex-direction: column; gap: var(--android-g-list-item-4); color: var(--color-ui-basic-text-2); font-size: var(--android-style-type-title1-regular-font-size); }
    .empty-demo-loading.is-horizontal { flex-direction: row; justify-content: center; gap: 6px; }
    .empty-demo-spinner { display: block; width: var(--android-h-l1); height: var(--android-h-l1); flex: 0 0 var(--android-h-l1); animation: empty-demo-spin ${LOADING_MOTION.duration}ms ${LOADING_MOTION.easing} infinite; }
    .empty-demo-spinner-track { fill: var(--color-ui-basic-line-2); }
    .empty-demo-spinner-progress { fill: var(--color-ui-basic-text-2); }
    .empty-demo-loading.is-horizontal .empty-demo-spinner { width: var(--android-size-24); height: var(--android-size-24); flex: 0 0 var(--android-size-24); }
    @keyframes empty-demo-spin { to { transform: rotate(360deg); } }
  `
      : "";
  const tagRecommendCss = fs.readFileSync(path.join(root, "src/tag-recommend.css"), "utf8");
  const tagDemoCss =
    componentSpec.id === "tag"
      ? `
    .tag-demo { display: grid; gap: 16px; width: min(100%, 720px); }
    .tag-demo-controls { display: flex; flex-wrap: wrap; gap: 8px; }
    .tag-demo-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .tag-demo-stage { display: grid; gap: 16px; min-height: 280px; place-items: center; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 24px; }
    ${tagRecommendCss}
    .tag-demo-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; width: min(100%, 640px); }
    .tag-demo-item { display: grid; gap: 8px; justify-items: center; min-width: 0; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 16px 8px; color: var(--color-ui-basic-text-1); cursor: pointer; }
    .tag-demo-item[hidden] { display: none !important; }
    .tag-demo-item.active { border-color: var(--color-functional-green-6); box-shadow: 0 0 0 1px var(--color-functional-green-6); }
    .tag-demo-item small { overflow-wrap: anywhere; color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; text-align: center; }
    .tag-demo-chip { display: inline-flex; box-sizing: border-box; height: var(--android-size-18); min-height: var(--android-size-18); align-items: center; justify-content: center; gap: 2px; border-radius: var(--android-r-tag); padding: var(--android-r-tag); font-family: var(--android-font-hyqihei); font-size: var(--android-size-subtitle-10); font-weight: var(--android-style-type-subtitle1-regular-font-weight); line-height: 1.2; white-space: nowrap; }
    .tag-demo-authority { background: var(--color-functional-blue-2); color: var(--color-functional-blue-7); }
    .tag-demo-timeliness { background: var(--color-functional-teal-2); color: var(--color-functional-teal-7); }
    .tag-demo-social { background: var(--color-functional-purple-2); color: var(--color-functional-purple-7); }
    .tag-demo-other { background: var(--color-functional-graphite-2); color: var(--color-functional-graphite-7); }
    .tag-demo-warning { background: var(--color-functional-red-2); color: var(--color-functional-red-7); }
    .tag-demo-icon-default { background: var(--color-functional-blue-2); color: var(--color-functional-blue-7); }
    .tag-demo-icon-red { background: var(--color-functional-red-2); color: var(--color-functional-red-7); }
    .tag-demo-icon-neutral { background: var(--color-ui-basic-fill-element-2); color: var(--color-ui-basic-text-2); }
    .tag-demo-icon-mark { display: inline-block; width: var(--android-size-12); height: var(--android-size-12); background: currentColor; -webkit-mask: url("../icons/figma/ic_star-circle_filled.svg") center / contain no-repeat; mask: url("../icons/figma/ic_star-circle_filled.svg") center / contain no-repeat; }
    .tag-demo-item[hidden] { display: none; }
    @media (max-width: 560px) { .tag-demo-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `
      : "";
  const tagDemoScript =
    componentSpec.id === "tag"
      ? `
    const tagDemoGroups = {
      all: ['authority', 'timeliness', 'social', 'other', 'warning', 'icon', 'recommend'],
      authority: ['authority'],
      timeliness: ['timeliness'],
      social: ['social'],
      other: ['other'],
      warning: ['warning'],
      recommend: ['recommend'],
      icon: ['icon']
    };
    const renderTagDemo = (group = 'all') => {
      document.querySelectorAll('[data-tag-demo-mode]').forEach((button) => button.classList.toggle('active', button.dataset.tagDemoMode === group));
      document.querySelectorAll('[data-tag-demo-variant]').forEach((item) => { item.hidden = !tagDemoGroups[group].includes(item.dataset.tagDemoGroup); item.classList.toggle('active', !item.hidden && !document.querySelector('[data-tag-demo-variant].active:not([hidden])')); });
    };
    document.querySelectorAll('[data-tag-demo-mode]').forEach((button) => button.addEventListener('click', () => renderTagDemo(button.dataset.tagDemoMode)));
    document.querySelectorAll('[data-tag-demo-variant]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-tag-demo-variant]').forEach((item) => item.classList.toggle('active', item === button)); }));
    renderTagDemo();
  `
      : "";
  const pullToRefreshDemoCss =
    componentSpec.id === "pull-to-refresh"
      ? `
    .pull-demo { display: grid; gap: 16px; width: min(100%, 640px); }
    .pull-demo-controls { display: flex; flex-wrap: wrap; gap: 8px; }
    .pull-demo-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .pull-demo-stage { display: grid; min-height: 280px; place-items: center; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 24px; }
    .pull-demo-state { display: flex; width: 100%; max-width: 100%; height: 72px; align-items: center; justify-content: center; gap: var(--android-g-list-item-1); border: 0; background: transparent; color: var(--color-ui-basic-text-1); cursor: pointer; font-family: var(--font-hyqihei); font-size: var(--android-size-subtitle-14); font-weight: var(--android-style-type-subtitle3-regular-font-weight); line-height: normal; }
    .pull-demo-icon { display: block; width: var(--android-size-20); height: var(--android-size-20); flex: 0 0 var(--android-size-20); background: var(--color-ui-basic-text-1); -webkit-mask: var(--pull-demo-icon-url) center / contain no-repeat; mask: var(--pull-demo-icon-url) center / contain no-repeat; }
    .pull-demo-state.is-loading .pull-demo-icon { animation: pull-demo-spin 900ms linear infinite; }
    @keyframes pull-demo-spin { to { transform: rotate(360deg); } }
  `
      : "";
  const tabsDemoCss =
    ["tabs", "tabs-text", "tabs-segmented", "tabs-chips"].includes(
      componentSpec.id,
    )
      ? `
    .tabs-demo { --dp-motion-fast: ${MOTION.fast.duration}ms; --dp-motion-base: ${MOTION.base.duration}ms; --dp-ease-standard: ${MOTION.base.easing}; display: grid; gap: 16px; width: 100%; min-width: 0; }
    .tabs-demo-controls { display: flex; flex-wrap: wrap; gap: 8px; }
    .tabs-demo-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .tabs-demo-stage { display: grid; min-width: 0; min-height: 260px; place-items: center; gap: 16px; overflow-x: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 24px; }
    .tabs-demo-card-list { display: grid; width: 100%; min-width: 0; gap: 16px; }
    .tabs-demo-card { display: grid; gap: 12px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-2); padding: 16px; }
    .tabs-demo-card-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; color: var(--color-ui-basic-text-1); }
    .tabs-demo-card-header small { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .tabs-demo-subcontrols { display: flex; flex-wrap: wrap; gap: 8px; }
    .tabs-demo-subcontrols button { border: 1px solid var(--color-ui-basic-line-2); border-radius: 6px; background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-2); padding: 6px 10px; cursor: pointer; font-size: 12px; }
    .tabs-demo-subcontrols button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .tabs-demo-heading { display: flex; width: min(100%, 520px); align-items: baseline; justify-content: space-between; gap: 8px; color: var(--color-ui-basic-text-1); font-size: 14px; }
    .tabs-demo-heading small { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .tabs-demo-specimen { display: flex; width: 100%; min-width: 0; min-height: 48px; align-items: center; }
    .tabs-demo-text { width: 100%; padding: 8px 12px; }
    .tabs-demo-item, .tabs-demo-image-item { display: flex; min-width: 54px; height: 32px; align-items: center; justify-content: center; border: 0; border-radius: 999px; background: transparent; color: var(--color-ui-basic-text-2); padding: 0 12px; cursor: pointer; font-weight: 400; font-size: var(--android-font-size-list-primary-phone); line-height: var(--android-lineheight-22); font-family: var(--font-hyqihei); white-space: nowrap; }
    .tabs-demo-item { flex: 1 1 0; transition: color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .tabs-demo-item.active, .tabs-demo-image-item.active { color: var(--color-ui-basic-text-1); font-weight: 600; }
    .tabs-demo-item:hover, .tabs-demo-image-item:hover { background: transparent; }
    .tabs-demo-image-item { flex: 1 1 0; min-width: 0; padding: 0 12px; }
    .tabs-demo-image-item img { display: block; width: auto; height: auto; max-width: 100%; max-height: 100%; object-fit: contain; object-position: center; transition: transform 180ms ease; }
    .tabs-demo-image-item.active img { transform: scale(1.2); }
    .tabs-demo-text.is-scrollable { justify-content: flex-start; overflow-x: auto; overscroll-behavior-x: contain; scrollbar-width: thin; }
    .tabs-demo-text.is-scrollable .tabs-demo-item { flex: 0 0 auto; }
    .tabs-demo-card .tabs-demo-segmented { width: 100%; max-width: none; padding: 8px 12px; }
    .tabs-demo-segmented-track { position: relative; display: flex; width: 100%; min-width: 0; gap: var(--android-g-list-item-1); border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); padding: var(--android-p-list-item-1); }
    .tabs-demo-segmented-indicator { position: absolute; top: var(--android-p-list-item-1); bottom: var(--android-p-list-item-1); left: var(--android-p-list-item-1); z-index: 0; width: calc((100% - var(--android-p-list-item-1) * 2 - var(--android-g-list-item-1) * (var(--tabs-segmented-count, 2) - 1)) / var(--tabs-segmented-count, 2)); border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-button-white-tabs-3); transform: translateX(calc(var(--tabs-segmented-index, 0) * (100% + var(--android-g-list-item-1)))); transition: transform var(--dp-motion-base) var(--dp-ease-standard); pointer-events: none; }
    .tabs-demo-segmented .tabs-demo-item { position: relative; z-index: 1; color: var(--color-ui-basic-text-3); font-size: 14px; transition: color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .tabs-demo-segmented .tabs-demo-item.active { background: transparent; color: var(--color-ui-basic-text-1); }
    @media (prefers-reduced-motion: reduce) { .tabs-demo-segmented-indicator { transition: none; } }
    .tabs-demo-chips { width: 100%; gap: var(--android-size-8); overflow: hidden; padding: 8px 12px; }
    .tabs-demo-chip { flex: 0 0 auto; background: var(--color-ui-basic-fill-element-2); font-size: 14px; transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)), color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .tabs-demo-chip:hover { background: var(--color-ui-basic-fill-element-3); }
    .tabs-demo-chip.active { background: var(--color-ui-basic-fill-element-3); font-weight: 600; }
    .tabs-demo-chips-s { position: relative; width: min(100%, 272px); min-height: 42px; align-items: flex-start; padding: 8px 0; }
    .tabs-demo-chips-s-list { display: flex; flex-wrap: nowrap; gap: var(--android-size-8); overflow: hidden; padding-right: calc(var(--android-size-26) + var(--android-size-8)); }
    /* 只有真实溢出时才给展开按钮让位；Pad 放得下时整排完整展示。 */
    .tabs-demo-chips-s:not(.has-more) .tabs-demo-chips-s-list { padding-right: 0; }
    .tabs-demo-chips-s.is-expanded { min-height: 76px; }
    .tabs-demo-chips-s.is-expanded .tabs-demo-chips-s-list { flex-wrap: wrap; }
    .tabs-demo-chip-s { flex: 0 0 auto; height: 26px; min-width: auto; background: var(--color-ui-basic-fill-element-2); font-size: 12px; transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)), color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .tabs-demo-chip-s:hover { background: var(--color-ui-basic-fill-element-3); }
    .tabs-demo-chip-s.active { background: var(--color-functional-green-6); color: var(--color-on-accent-default); font-weight: 600; }
    .tabs-demo-more { position: absolute; top: 8px; right: 0; display: flex; width: 34px; height: 26px; align-items: center; justify-content: flex-start; border: 0; border-radius: 0; background: var(--color-ui-basic-bg-base-1); padding: 0 0 0 8px; }
    .tabs-demo-more.is-expanded { width: 34px; }
    .tabs-demo-more:hover { background: var(--color-ui-basic-bg-base-1); }
    .tabs-demo-more[hidden] { display: none; }
    .tabs-demo-more-icon { display: grid; width: 26px; height: 26px; place-items: center; border-radius: 999px; background: var(--color-ui-basic-fill-element-2); }
    .tabs-demo-more-glyph { display: block; width: 16px; height: 16px; background: var(--color-ui-basic-text-2); -webkit-mask: var(--tab-icon-url) center / contain no-repeat; mask: var(--tab-icon-url) center / contain no-repeat; }
  `
      : "";
  const titleBarSecondaryDemoCss =
    componentSpec.id === "title-bar-secondary"
      ? `
    .titlebar-demo { display: grid; gap: 16px; width: min(100%, 720px); }
    .titlebar-demo-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .titlebar-demo-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .titlebar-demo-stage { display: grid; gap: 12px; min-height: 300px; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-2); padding: 24px; }
    .titlebar-demo-card-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 16px; }
    .titlebar-demo-mode-card { display: grid; gap: 8px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 12px; }
    .titlebar-demo-mode-list { display: grid; gap: 12px; overflow-x: auto; padding-bottom: 4px; }
    .titlebar-demo-mode-item { display: grid; gap: 6px; width: max-content; }
    .titlebar-demo-mode-label { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .titlebar-demo-mode-row { position: relative; display: flex; width: 360px; height: 56px; box-sizing: border-box; align-items: center; justify-content: space-between; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: var(--android-p-list-item-2) var(--android-spacing-app-group-padding-phone); }
    .titlebar-demo-mode-row.pad { width: 800px; height: 86px; padding-inline: var(--android-spacing-app-group-padding-pad); }
    .titlebar-demo-mode-row.pad-landscape { width: 1280px; }
    .titlebar-demo-mode-side, .titlebar-demo-mode-actions { display: flex; flex: 0 0 auto; align-items: center; gap: var(--android-spacing-list-item-gap-phone); }
    .titlebar-demo-mode-row.pad .titlebar-demo-mode-side, .titlebar-demo-mode-row.pad .titlebar-demo-mode-actions { gap: var(--android-spacing-list-item-gap-pad); }
    .titlebar-demo-mode-title { position: absolute; left: 50%; transform: translateX(-50%); color: var(--color-ui-basic-text-1); font: 600 var(--android-size-title-16)/var(--android-lineheight-22) var(--font-hyqihei); white-space: nowrap; }
    .titlebar-demo-mode-row.pad .titlebar-demo-mode-title { font-size: var(--android-size-title-18); }
    .titlebar-demo-mode-row .titlebar-demo-search { width: 288px; flex: 0 0 288px; }
    .titlebar-demo-mode-row .titlebar-demo-mode-search { pointer-events: none; }
    .titlebar-demo-card { display: grid; gap: 8px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 12px; cursor: pointer; }
    .titlebar-demo-card.is-selected { border-color: var(--color-functional-green-6); box-shadow: 0 0 0 1px var(--color-functional-green-6); }
    .titlebar-demo-heading { display: flex; width: min(100%, 520px); justify-content: space-between; color: var(--color-ui-basic-text-1); font-size: 14px; }
    .titlebar-demo-heading small { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .titlebar-demo-surface { width: 100%; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); box-shadow: var(--effect-shadow-floating); }
    /* V01 搜索栏与推荐页同口径：标题栏直接落在页面底色上，不铺演示卡底板和投影。 */
    .titlebar-demo-card[data-titlebar-demo-card="搜索栏"] .titlebar-demo-surface {
      background: transparent;
      box-shadow: none;
    }
    /* 搜索栏这张变体卡本身也不铺底色，让标题栏直接透到页面；边框仍保留卡片边界。 */
    .titlebar-demo-card[data-titlebar-demo-card="搜索栏"] {
      background: transparent;
    }
    .titlebar-demo-row { display: flex; width: 100%; max-width: 100%; height: 56px; align-items: center; gap: var(--android-g-list-item-3); padding: var(--android-p-list-item-2) var(--android-spacing-app-group-padding-phone); }
    /* 搜索三态顶栏（Figma · Title Search Field l1）：相邻组件间距取 responsive/list_item_gap，
       Phone 8 / Pad 16。其余顶栏变体仍按自身规格，不受这条影响。 */
    .titlebar-demo-row.titlebar-search-flow { gap: var(--android-spacing-list-item-gap-phone); }
    .titlebar-demo-row.titlebar-search-flow.pad { gap: var(--android-spacing-list-item-gap-pad); }
    .titlebar-demo-row.centered { position: relative; justify-content: space-between; }
    .titlebar-demo-row.actions-only { justify-content: flex-end; }
    .titlebar-demo-side, .titlebar-demo-actions { display: flex; flex: 0 0 auto; gap: var(--android-g-list-item-3); }
    .titlebar-demo-title { position: absolute; left: 50%; transform: translateX(-50%); color: var(--color-ui-basic-text-1); font: 600 16px/22px var(--font-hyqihei); white-space: nowrap; }
    .titlebar-demo-floating { display: grid; width: var(--android-size-40); height: var(--android-size-40); flex: 0 0 var(--android-size-40); place-items: center; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); box-shadow: var(--effect-shadow-floating); color: var(--color-ui-basic-text-1); padding: 0; cursor: pointer; }
    .titlebar-demo-floating.is-active { color: var(--color-ui-basic-text-2); }
    .titlebar-demo-download-state .titlebar-demo-floating { position: relative; pointer-events: none; }
    .titlebar-demo-download-appicon { display: block; width: var(--android-size-24); height: var(--android-size-24); border-radius: var(--android-r-s); object-fit: cover; }
    .titlebar-demo-download-center-icon { width: var(--android-size-24); height: var(--android-size-24); }
    .titlebar-demo-download-state.is-loading { color: var(--color-functional-green-6); }
    .titlebar-demo-download-state.is-loading .titlebar-demo-icon { color: var(--color-functional-green-6); }
    .titlebar-demo-download-badge { position: absolute; top: -1px; right: -1px; display: grid; width: 18px; height: 18px; place-items: center; border-radius: var(--android-r-full); background: var(--color-functional-red-6); color: var(--color-on-accent-default); font: var(--android-style-type-subtitle2-bold-font-weight) 12px/18px var(--android-font-d-din-exp); }
    .titlebar-demo-download-loading-ring, .titlebar-demo-download-pulse { position: absolute; inset: 0; width: 40px; height: 40px; }
    .titlebar-demo-download-loading-ring { animation: titlebar-demo-download-ring-spin 1s linear infinite; }
    .titlebar-demo-download-pulse { border: var(--android-stroke-width, 0.6px) solid var(--color-functional-green-1); border-radius: var(--android-r-full); background: radial-gradient(circle, transparent 42%, var(--color-functional-green-1) 100%); animation: titlebar-demo-download-pulse 1.4s ease-out infinite; }
    .titlebar-demo-download-check { position: relative; z-index: 1; animation: titlebar-demo-download-check-draw 700ms ease-out both; }
    @keyframes titlebar-demo-download-ring-spin { to { transform: rotate(360deg); } }
    @keyframes titlebar-demo-download-pulse { 0% { transform: scale(.42); opacity: .8; } 100% { transform: scale(1.12); opacity: 0; } }
    @keyframes titlebar-demo-download-check-draw { from { clip-path: inset(100% 0 0 0); } to { clip-path: inset(0 0 0 0); } }
    .titlebar-demo-download-states { display: grid; gap: 12px; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 12px; }
    .titlebar-demo-download-heading { display: flex; align-items: baseline; justify-content: space-between; color: var(--color-ui-basic-text-1); }
    .titlebar-demo-download-heading small { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .titlebar-demo-download-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .titlebar-demo-download-state { display: grid; justify-items: center; gap: 8px; color: var(--color-ui-basic-text-2); font-size: 12px; }
    .titlebar-demo-download-state .titlebar-demo-floating { pointer-events: none; }
    .titlebar-demo-floating.is-hover { color: var(--color-ui-basic-text-2); }
    /* 按压态与 ButtonFloating 同一条规格（floating/pressed = ui-basic/text-2）：
       只改图标颜色，背景渐变、描边、阴影保持默认。 */
    .titlebar-demo-floating.is-pressed,
    .titlebar-demo-floating:active { color: var(--color-ui-basic-text-2); }
    .titlebar-demo-floating.is-disabled { border-color: var(--color-ui-basic-line-3); background: var(--color-ui-basic-fill-element-1); color: var(--color-ui-basic-text-4); opacity: .6; }
    .titlebar-demo-icon { display: block; width: var(--android-size-26); height: var(--android-size-26); background: currentColor; -webkit-mask: var(--icon-url) center / contain no-repeat; mask: var(--icon-url) center / contain no-repeat; }
    .titlebar-demo-search { display: flex; min-width: 0; height: var(--android-h-m3); flex: 1; align-items: center; overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); box-shadow: var(--effect-shadow-floating); color: var(--color-ui-basic-text-2); padding: 0; cursor: pointer; text-align: left; }
    .titlebar-demo-search-slot { display: grid; width: var(--android-size-40); height: var(--android-size-40); flex: 0 0 var(--android-size-40); place-items: center; }
    .titlebar-demo-search-slot .titlebar-demo-icon { width: var(--android-size-22); height: var(--android-size-22); }
    /* 标题栏图标原稿都是写死黑色填充的单色 SVG，统一用 mask 取 currentColor；
       ic_search_outline / ic_download_outline 默认都跟随 ui-basic/text-1。 */
    .titlebar-demo-search-glyph { color: var(--color-ui-basic-text-1); }
    .titlebar-demo-search:active .titlebar-demo-search-glyph { color: var(--color-ui-basic-text-2); }
    .titlebar-demo-search-text { overflow: hidden; min-width: 0; flex: 1; font: 400 16px/22px var(--font-hyqihei); white-space: nowrap; text-overflow: ellipsis; }
    @media (max-width: 560px) { .titlebar-demo-download-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
  `
      : "";
  const playerDemoCss =
    componentSpec.id === "player"
      ? `
    .player-demo { display: grid; width: min(100%, 1245px); overflow: hidden; border-radius: 60px; background: var(--color-ui-basic-bg-base-1); }
    .player-demo-body { display: grid; min-height: 526px; align-content: start; gap: 32px; background: var(--color-ui-basic-bg-base-1); padding: 96px 87px 96px; }
    .player-demo-grid { display: grid; width: 328px; grid-template-columns: repeat(2, 1fr); grid-template-rows: repeat(2, 1fr); align-items: center; justify-items: center; gap: 40px; border: 1px dashed var(--color-functional-purple-6); border-radius: 16px; padding: 40px 68px; }
    .player-demo-button { display: grid; place-items: center; border: 0; border-radius: var(--android-r-full); background: var(--color-ui-basic-text-3); padding: 0; cursor: pointer; transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .player-demo-button.s { width: 48px; height: 48px; }
    .player-demo-button.m { width: 64px; height: 64px; }
    .player-demo-button.is-pressed { background: var(--color-ui-basic-text-2); }
    .player-demo-button.is-selected { outline: 2px solid var(--color-functional-green-6); outline-offset: 4px; }
    .player-demo-button img { display: block; }
    .player-demo-button.s img { width: 24px; height: 24px; }
    .player-demo-button.m img { width: 32px; height: 32px; }
    .player-demo-selection { display: flex; flex-wrap: wrap; align-items: baseline; gap: 8px; color: var(--color-ui-basic-text-2); font: 12px ui-monospace, monospace; }
    .player-demo-selection strong { color: var(--color-ui-basic-text-1); font-family: var(--font-hyqihei); font-size: 14px; }
    @media (max-width: 720px) { .player-demo { border-radius: 24px; }.player-demo-body { min-height: 380px; padding: 48px 24px; }.player-demo-grid { width: 280px; max-width: 100%; padding: 32px 48px; } }
  `
      : "";
  const gridTabDemoCss =
    componentSpec.id === "grid-tab" || componentSpec.id === "tabs"
      ? `
    .grid-tab-demo { display: grid; gap: 24px; width: 100%; min-width: 0; }
    .grid-tab-demo-bars { display: grid; gap: 24px; justify-items: start; min-width: 0; }
    /* flex: 0 0 auto —— 隔离层把原生尺寸的 bar 放进 body 的 flex 舞台居中，
       bar 不能是收缩项，否则 Pad 800dp 会被压到舞台宽度，内部等分比例就错了。
       保持 800dp 原尺寸后由隔离层整体等比缩小来适配卡片。 */
    .grid-tab-demo-bar { display: flex; flex: 0 0 auto; align-items: center; overflow-x: auto; overflow-y: hidden; }
    .grid-tab-demo-bar[data-grid-tab-demo-bar="phone"] { width: 360px; max-width: 100%; gap: var(--android-spacing-list-item-padding-phone); padding-inline: var(--android-spacing-screen-margin-phone); }
    .grid-tab-demo-bar[data-grid-tab-demo-bar="pad"] { width: 800px; gap: var(--android-spacing-list-item-padding-pad); padding-inline: var(--android-spacing-screen-margin-pad); }
    .grid-tab-demo-element { display: inline-flex; flex: 1 0 0; min-width: 0; align-items: center; justify-content: center; gap: var(--android-g-list-item-1); height: var(--android-h-m3); border: 0; border-radius: var(--android-r-m1); background: var(--color-ui-advanced-fill-list-item-card); color: var(--color-ui-basic-text-1); padding: 0 var(--android-p-list-item-3); font-family: var(--android-style-type-subtitle3-regular-font-family); font-size: var(--android-style-type-subtitle3-regular-font-size); font-weight: var(--android-style-type-subtitle3-regular-font-weight); line-height: 1; white-space: nowrap; }
    .grid-tab-demo-element > span:last-child { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
    .grid-tab-demo-bar[data-grid-tab-demo-bar="phone"] .grid-tab-demo-element { cursor: pointer; }
    .grid-tab-demo-bar[data-grid-tab-demo-bar="pad"] .grid-tab-demo-element { cursor: default; }
    .grid-tab-demo-bar[data-grid-tab-measuring="true"] .grid-tab-demo-element,
    .grid-tab-demo-bar[data-grid-tab-overflow="true"] .grid-tab-demo-element { flex: 0 0 auto; min-width: auto; }
    .grid-tab-demo-element img { display: block; width: var(--android-size-20); height: var(--android-size-20); flex: 0 0 var(--android-size-20); }
    .grid-tab-demo-element.is-pressed,
    .grid-tab-demo-element:active { color: var(--color-ui-basic-text-3); font-family: var(--android-style-type-subtitle3-bold-font-family); font-weight: var(--android-style-type-subtitle3-bold-font-weight); }
  `
      : "";

  const bottomNavigationDemoCss =
    componentSpec.id === "bottom-navigation"
      ? `
    .bottom-navigation-demo { --dp-motion-fast: ${MOTION.fast.duration}ms; --dp-motion-base: ${MOTION.base.duration}ms; --dp-ease-standard: ${MOTION.base.easing}; display: grid; gap: 16px; width: 100%; min-width: 0; }
    .bottom-navigation-demo-controls, .bottom-action-demo-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .bottom-navigation-demo-controls > span, .bottom-action-demo-controls > span { margin-right: auto; color: var(--color-ui-basic-text-2); font-size: 12px; }
    .bottom-navigation-demo-stage, .bottom-action-demo-stage { display: grid; min-height: 280px; place-items: end stretch; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding-block: 24px; }
    .bottom-navigation-demo-stage { padding-bottom: 0; }
    /* 导航条固定 320 × 56dp；底边到系统底部 insets 顶边固定 14dp，不能写死距屏幕底边。
       手势导航用 16dp Home Indicator 代表 inset，壳层 = 16 + 14 + 56 = 86dp；
       三键导航由宿主覆写 --bottom-navigation-inset-height，导航条随 inset 上移。 */
    .bottom-navigation-demo-device { position: relative; display: grid; justify-items: center; align-content: end; row-gap: var(--android-size-14); width: 100%; height: calc(var(--bottom-navigation-inset-height, var(--android-h-s1)) + var(--android-size-14) + var(--android-h-l3)); }
    .bottom-action-demo-device { position: relative; display: grid; justify-items: center; width: 100%; height: 88px; padding-top: 28px; }
    .bottom-navigation-demo-device::before, .bottom-action-demo-overlay { position: absolute; inset: 0; content: ""; background: linear-gradient(to top, var(--color-ui-advanced-gradient-scroll-overlay-s3) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 50%, var(--color-ui-advanced-gradient-scroll-overlay-s1) 100%); pointer-events: none; }
    .bottom-navigation-demo-bar { position: relative; z-index: 1; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); width: var(--android-width-button-progress); height: var(--android-h-l3); border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: linear-gradient(to bottom, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); box-shadow: var(--effect-shadow-floating); padding: 4px; }
    .bottom-navigation-demo-indicator { position: absolute; top: var(--android-p-list-item-1); bottom: var(--android-p-list-item-1); left: var(--android-p-list-item-1); z-index: 0; width: calc((100% - var(--android-p-list-item-1) * 2) / var(--bottom-navigation-count, 4)); border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); transform: translateX(calc(var(--bottom-navigation-index, 0) * 100%)); transition: transform var(--dp-motion-base) var(--dp-ease-standard); pointer-events: none; }
    .bottom-navigation-demo-item { position: relative; z-index: 1; display: flex; min-width: 0; height: 48px; flex-direction: column; align-items: center; justify-content: center; gap: 2px; border: 0; border-radius: var(--android-r-full); background: transparent; color: var(--color-ui-basic-text-1); padding: 0; cursor: pointer; transition: color var(--dp-motion-fast) var(--dp-ease-standard); }
    .bottom-navigation-demo-item.is-selected { background: transparent; color: var(--color-functional-green-6); }
    .bottom-navigation-demo-icon-wrap { position: relative; display: block; width: 26px; height: 26px; flex: 0 0 26px; }
    .bottom-navigation-demo-icon { display: block; width: 26px; height: 26px; background: currentColor; -webkit-mask: var(--icon-url) center / contain no-repeat; mask: var(--icon-url) center / contain no-repeat; }
    .bottom-navigation-demo-item > span:last-child { width: 56px; overflow: hidden; color: currentColor; font-size: 10px; line-height: 12px; text-align: center; text-overflow: ellipsis; white-space: nowrap; }
    .bottom-navigation-demo-badge { position: absolute; top: -4px; right: -8px; display: grid; min-width: 18px; height: 18px; place-items: center; border-radius: var(--android-r-full); background: var(--color-functional-red-6); color: var(--color-on-accent-default); font-size: 12px; line-height: 1; }
    .bottom-navigation-demo-home, .bottom-action-demo-home { position: relative; z-index: 1; display: grid; width: 100%; height: var(--bottom-navigation-inset-height, var(--android-h-s1)); place-items: end center; padding-bottom: 4px; }
    .bottom-navigation-demo-home span, .bottom-action-demo-home span { width: 72px; height: 4px; border-radius: var(--android-r-full); background: var(--color-ui-basic-text-3); }
    @media (max-width: 560px) { .bottom-navigation-demo-stage, .bottom-action-demo-stage { padding-inline: 0; }.bottom-action-demo-device { transform: scale(.88); transform-origin: bottom center; } }
  `
      : "";
  const bottomActionBarDemoCss =
    componentSpec.id === "bottom-action-bar"
      ? `
    .bottom-action-bar-demo { display: grid; gap: 16px; width: min(100%, 720px); }
    .bottom-action-demo-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .bottom-action-demo-controls > span { margin-right: auto; color: var(--color-ui-basic-text-2); font-size: 12px; }
    .bottom-action-demo-stage { display: grid; min-height: 280px; place-items: end stretch; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding-block: 24px; }
    .bottom-action-demo-device { position: relative; display: grid; justify-items: center; width: 100%; height: 88px; padding-top: 4px; }
    .bottom-action-demo-overlay { position: absolute; inset: 0; background: linear-gradient(to bottom, var(--color-ui-advanced-gradient-scroll-overlay-s1) 0%, var(--color-ui-advanced-gradient-scroll-overlay-s2) 50%, var(--color-ui-advanced-gradient-scroll-overlay-s3) 100%); pointer-events: none; }
    .bottom-action-demo-buttons { position: relative; z-index: 1; display: flex; width: min(100%, 560px); align-items: center; justify-content: center; gap: 12px; padding: 0 16px; }
    .bottom-action-demo-buttons.is-single .bottom-action-demo-button { flex: 1 1 0; width: auto; }
    .bottom-action-demo-buttons.is-double .bottom-action-demo-button { flex: 1 1 0; width: auto; }
    .bottom-action-demo-buttons.is-primary .bottom-action-demo-button:first-child { flex: 0.7 1 0; width: auto; }
    .bottom-action-demo-buttons.is-primary .bottom-action-demo-button:last-child { flex: 1.3 1 0; width: auto; }
    .bottom-action-demo-button { display: inline-flex; height: 48px; min-height: 48px; align-items: center; justify-content: center; border: 0; border-radius: var(--android-r-full); padding: 0 var(--android-p-button-l1); font-family: var(--font-hyqihei); font-size: var(--android-size-button-16); font-weight: var(--android-style-type-button3-bold-font-weight); line-height: var(--android-lineheight-22); cursor: pointer; }
    .bottom-action-demo-button.button-black { background: var(--color-ui-basic-fill-element-2); color: var(--color-ui-basic-text-1); }
    .bottom-action-demo-button.button-green { background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
    .bottom-action-demo-button.button-black:hover, .bottom-action-demo-button.button-black.is-pressed { background: var(--color-ui-basic-fill-element-3); color: var(--color-ui-basic-text-1); }
    .bottom-action-demo-button.button-green:hover, .bottom-action-demo-button.button-green.is-pressed { background: var(--color-functional-green-7); color: var(--color-on-accent-default); }
    .bottom-action-demo-home { position: relative; z-index: 1; display: grid; width: 100%; height: 16px; place-items: end center; padding-bottom: 4px; }
    .bottom-action-demo-home span { width: 72px; height: 4px; border-radius: var(--android-r-full); background: var(--color-ui-basic-text-3); }
    @media (max-width: 560px) { .bottom-action-demo-stage { padding-inline: 0; } }
  `
      : "";
  const switchDemoCss =
    componentSpec.id === "switch"
      ? `
    .switch-demo-preview { display: grid; gap: 16px; width: min(100%, 520px); }
    .switch-demo-controls { display: flex; flex-wrap: wrap; gap: 8px; }
    .switch-demo-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; }
    .switch-demo-option { display: grid; gap: 8px; justify-items: center; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 16px; color: var(--color-ui-basic-text-1); cursor: pointer; }
    .switch-demo-option.active { border-color: var(--color-functional-green-6); }
    .switch-demo-track { position: relative; display: block; width: 44px; height: 24px; border-radius: var(--android-r-full); background: var(--color-ui-basic-fill-element-2); box-shadow: none; }
    .switch-demo-track.is-on { background: var(--color-functional-green-6); }
    .switch-demo-track.is-disabled { opacity: .3; }
    .switch-demo-track i { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: var(--android-r-full); background: var(--color-on-accent-default); box-shadow: none; transition: left 160ms ease; }
    .switch-demo-track.is-on i { left: 23px; }
    .switch-demo-track.is-disabled i { opacity: .5; }
    .switch-demo-option strong { font-size: 14px; text-transform: uppercase; }
    .switch-demo-option small { color: var(--color-ui-basic-text-3); }
    @media (max-width: 560px) { .switch-demo-options { grid-template-columns: 1fr; } }
  `
      : "";
  const badgeDemoCss =
    componentSpec.id === "badge"
      ? `
    .badge-demo { display: grid; gap: 16px; width: min(100%, 560px); }
    .badge-demo-stage { display: grid; min-height: 220px; place-items: center; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 32px; }
    .badge-demo-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 28px 36px; width: min(100%, 360px); }
    .badge-demo-item { display: grid; gap: 8px; justify-items: center; border: 0; background: transparent; color: var(--color-ui-basic-text-1); cursor: pointer; }
    .badge-demo-item small { color: var(--color-ui-basic-text-2); font: 11px ui-monospace, monospace; }
    .badge-demo-anchor { position: relative; display: grid; width: 56px; aspect-ratio: 1; place-items: center; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-m1); background: var(--color-ui-basic-fill-element-2); }
    .badge-demo-count, .badge-demo-dot { position: absolute; top: -8px; right: -10px; display: grid; place-items: center; border-radius: var(--android-r-full); background: var(--color-functional-red-6); color: var(--color-on-accent-default); font: var(--android-style-type-subtitle2-bold-font-weight) 12px/18px var(--android-font-d-din-exp); }
    .badge-demo-count { min-width: 18px; height: 18px; padding: 0 4px; }
    .badge-demo-dot { width: 8px; height: 8px; }
    .badge-demo-item.is-selected .badge-demo-anchor { outline: 2px solid var(--color-functional-green-6); outline-offset: 3px; }
    @media (max-width: 560px) { .badge-demo-grid { gap: 22px 16px; } }
  `
      : "";
  const checkboxDemoCss =
    componentSpec.id === "checkbox"
      ? `
    .checkbox-demo { display: grid; gap: 16px; width: min(100%, 560px); }
    .checkbox-demo-stage { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 28px 48px; justify-items: center; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 32px; }
    .checkbox-demo-control { display: grid; width: 26px; height: 26px; place-items: center; border: 0; border-radius: var(--android-r-full); background: transparent; padding: 4px; cursor: pointer; }
    .checkbox-demo-box { position: relative; display: grid; width: 18px; height: 18px; place-items: center; border: 2px solid var(--color-on-accent-default); border-radius: var(--android-r-full); background: var(--color-on-accent-default); }
    .checkbox-demo-box::before { position: absolute; inset: 0; border-radius: inherit; background: var(--color-on-lightcolor); content: ""; opacity: .2; }
    .checkbox-demo-control.is-active .checkbox-demo-box { border: 0; background: var(--color-functional-green-6); }
    .checkbox-demo-control.is-active .checkbox-demo-box::before { display: none; }
    .checkbox-demo-control.is-disabled { opacity: .3; }
    .checkbox-demo-control.is-disabled .checkbox-demo-box > * { opacity: .5; }
    .checkbox-demo-icon { position: relative; z-index: 1; display: block; background: var(--color-on-accent-default); -webkit-mask: var(--checkbox-icon-url) center / contain no-repeat; mask: var(--checkbox-icon-url) center / contain no-repeat; }
    .checkbox-demo-icon.check { width: 12px; height: 12px; --checkbox-icon-url: url("../icons/figma/checkbox/oic_checkmark_thick_bold.svg"); }
    .checkbox-demo-icon.minus { width: 10px; height: 2px; --checkbox-icon-url: url("../icons/figma/checkbox/oic_minus_bold.svg"); }
    .checkbox-demo-label { color: var(--color-ui-basic-text-2); font-size: 12px; text-align: center; }
    @media (max-width: 560px) { .checkbox-demo-stage { gap: 20px; padding: 24px 16px; } }
  `
      : "";
  const toastDemoCss =
    componentSpec.id === "toast"
      ? `
    .toast-demo { position: relative; display: grid; width: min(100%, 720px); gap: 16px; }
    .toast-demo-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
    .toast-demo-controls .toast-demo-trigger { margin-left: auto; border: 0; border-radius: var(--android-r-full); background: var(--color-functional-green-6); color: var(--color-on-accent-default); }
    .toast-demo-stage { position: relative; display: grid; min-height: 220px; place-items: center; overflow: hidden; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); padding: 24px; }
    .toast-demo-component { display: inline-flex; width: max-content; max-width: 100%; height: var(--android-h-l1); min-height: var(--android-h-l1); align-items: center; gap: var(--android-g-list-item-3); overflow: hidden; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-full); background: linear-gradient(180deg, var(--color-ui-advanced-gradient-floating-overlay-s1), var(--color-ui-advanced-gradient-floating-overlay-s2)); box-shadow: var(--effect-shadow-floating); padding: 0 var(--android-p-list-item-4); color: var(--color-ui-basic-text-1); font-family: var(--android-style-type-subtitle3-regular-font-family); font-size: var(--android-style-type-subtitle3-regular-font-size); font-weight: var(--android-style-type-subtitle3-regular-font-weight); line-height: 1; }
    .toast-demo-component img { display: block; width: var(--android-size-24); height: var(--android-size-24); flex: 0 0 var(--android-size-24); }
    .toast-demo-component span { display: block; max-width: 320px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .toast-demo-live { position: absolute; inset-inline: 24px; bottom: 20px; display: grid; place-items: center; pointer-events: none; opacity: 0; transform: translateY(8px); transition: opacity 120ms ease, transform 120ms ease; }
    .toast-demo-live.is-visible { opacity: 1; transform: translateY(0); }
    @media (max-width: 560px) { .toast-demo-controls .toast-demo-trigger { margin-left: 0; }.toast-demo-component span { max-width: 220px; } }
  `
      : "";
  const sidebarDemoCss =
    componentSpec.id === "sidebar"
      ? `
    .sidebar-demo-stage { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: center; gap: var(--android-size-40); }
    .sidebar-demo-column { display: grid; gap: var(--android-size-8); justify-items: center; }
    .sidebar-demo-caption { color: var(--color-ui-basic-text-2); font-family: var(--font-system); font-size: var(--android-style-type-subtitle1-regular-font-size); line-height: 1.5; text-align: center; }
    .sidebar-specimen { --dp-motion-fast: ${MOTION.fast.duration}ms; --dp-motion-base: ${MOTION.base.duration}ms; --dp-ease-standard: ${MOTION.base.easing}; display: flex; min-width: 0; min-height: 0; flex-direction: column; align-items: stretch; overflow: hidden; }
    .sidebar-specimen[data-sidebar-kind="phone"] { width: calc(var(--android-size-40) + var(--android-h-l1)); height: 656px; }
    /* Pad 样件按 Figma 画板上的 199dp 展示；真机里由宿主按屏宽 1/6 分配，组件根宽 match_parent。 */
    .sidebar-specimen[data-sidebar-kind="pad"] { width: 199px; height: 656px; }
    ${shellSidebarCss}
  `
      : "";
  const menuDemoScript =
    componentSpec.id === "menu"
      ? `
    const menuItems = document.querySelectorAll('[data-menu-item]');
    const menuSelection = document.querySelector('[data-menu-selection]');
    menuItems.forEach((item) => item.addEventListener('click', () => {
      menuItems.forEach((entry) => { const selected = entry === item; entry.classList.toggle('pressed', selected); entry.setAttribute('aria-pressed', String(selected)); });
      menuSelection.textContent = '当前选中：' + item.dataset.menuItem + ' · ui-basic/fill-element-3';
    }));
  `
      : "";
  const buttonDemoScript =
    componentSpec.id === "button"
      ? `
    document.querySelectorAll('.demo-button[data-demo-toggle]').forEach((button) => button.addEventListener('click', () => button.classList.toggle('is-pressed')));
    document.querySelectorAll('.demo-progress').forEach((progress) => progress.addEventListener('click', () => { const values = ['0%', '50%', '100%']; const next = values[(values.indexOf(progress.dataset.progress) + 1) % values.length]; progress.dataset.progress = next; progress.style.setProperty('--progress', next); progress.querySelector('[data-progress-label]').textContent = next; progress.querySelector('.progress-text-fill').textContent = next; progress.classList.toggle('is-complete', next === '100%'); }));
    document.querySelectorAll('.demo-floating[data-demo-toggle]').forEach((button) => button.addEventListener('click', () => button.classList.toggle('is-pressed')));
  `
      : "";
  const searchDemoScript =
    componentSpec.id === "search"
      ? `
    document.querySelectorAll('[data-search-demo-state]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-search-demo-state]').forEach((item) => item.classList.toggle('active', item === button)); document.querySelectorAll('[data-search-demo-field]').forEach((field) => field.hidden = field.dataset.searchDemoField !== button.dataset.searchDemoState); }));
  `
      : "";
  const systemDemoScript = [
    "system",
    "scrollbar",
    "scroll-overlay",
    "divider",
  ].includes(componentSpec.id)
    ? `
     document.querySelectorAll('[data-system-demo-scroll="scrollbar"]').forEach((button) => {
       const surface = button.querySelector('.system-demo-scrollbar-surface');
       const track = button.querySelector('.system-demo-scrollbar-track');
       const thumb = track?.querySelector('i');
       if (!surface || !track || !thumb) return;
       const sync = () => {
         const maxScroll = Math.max(1, surface.scrollHeight - surface.clientHeight);
         const maxTop = Math.max(0, track.clientHeight - thumb.offsetHeight);
          thumb.style.top = \`\${(surface.scrollTop / maxScroll) * maxTop}px\`;
         button.classList.toggle('is-scrolled', surface.scrollTop > 0);
         button.setAttribute('aria-pressed', surface.scrollTop > 0 ? 'true' : 'false');
       };
       surface.addEventListener('scroll', sync, { passive: true });
       track.addEventListener('pointerdown', (event) => {
         if (event.target === thumb) return;
         const rect = track.getBoundingClientRect();
         const ratio = Math.max(0, Math.min(1, (event.clientY - rect.top) / rect.height));
         surface.scrollTop = ratio * (surface.scrollHeight - surface.clientHeight);
       });
       thumb.addEventListener('pointerdown', (event) => {
         event.preventDefault();
         thumb.setPointerCapture(event.pointerId);
         const startY = event.clientY;
         const startTop = thumb.offsetTop;
         const move = (moveEvent) => {
           const maxTop = Math.max(1, track.clientHeight - thumb.offsetHeight);
           const nextTop = Math.max(0, Math.min(maxTop, startTop + moveEvent.clientY - startY));
           surface.scrollTop = (nextTop / maxTop) * (surface.scrollHeight - surface.clientHeight);
         };
         const end = () => {
           thumb.removeEventListener('pointermove', move);
           thumb.removeEventListener('pointerup', end);
           thumb.removeEventListener('pointercancel', end);
         };
         thumb.addEventListener('pointermove', move);
         thumb.addEventListener('pointerup', end);
         thumb.addEventListener('pointercancel', end);
       });
       sync();
     });
    document.querySelectorAll('[data-system-divider-demo]').forEach((button) => button.addEventListener('click', () => {
      document.querySelectorAll('[data-system-divider-demo]').forEach((entry) => entry.classList.toggle('is-inspected', entry === button));
    }));
  `
    : "";
  const emptyStateDemoScript =
    componentSpec.id === "empty-state"
      ? `
    let emptyDemoMode = 'empty-no-button';
    let emptyDemoLayout = 'vertical';
    const renderEmptyDemo = () => {
      document.querySelectorAll('[data-empty-demo-mode]').forEach((button) => button.classList.toggle('active', button.dataset.emptyDemoMode === emptyDemoMode));
      document.querySelectorAll('[data-empty-demo-layout-control]').forEach((control) => { control.hidden = emptyDemoMode !== 'loading'; });
      document.querySelectorAll('[data-empty-demo-layout]').forEach((button) => button.classList.toggle('active', button.dataset.emptyDemoLayout === emptyDemoLayout));
      document.querySelectorAll('[data-empty-demo-panel]').forEach((panel) => { panel.hidden = panel.dataset.emptyDemoPanel !== emptyDemoMode; panel.classList.toggle('is-horizontal', emptyDemoLayout === 'horizontal'); });
    };
    document.querySelectorAll('[data-empty-demo-mode]').forEach((button) => button.addEventListener('click', () => { emptyDemoMode = button.dataset.emptyDemoMode; renderEmptyDemo(); }));
    document.querySelectorAll('[data-empty-demo-layout]').forEach((button) => button.addEventListener('click', () => { emptyDemoLayout = button.dataset.emptyDemoLayout; renderEmptyDemo(); }));
    document.querySelectorAll('[data-empty-demo-action]').forEach((button) => { const label = button.dataset.emptyDemoLabel || '去发现'; button.addEventListener('click', () => { button.classList.toggle('is-pressed'); button.textContent = button.classList.contains('is-pressed') ? '已点击' : label; }); });
    renderEmptyDemo();
  `
      : "";
  const pullToRefreshDemoScript =
    componentSpec.id === "pull-to-refresh"
      ? `
    const pullDemoStates = ['pull-down', 'release', 'loading', 'success'];
    let pullDemoState = 'pull-down';
    const pullDemoData = {
      'pull-down': { text: '下拉即可刷新', icon: 'ic_down_outline.svg' },
      release: { text: '释放即可刷新', icon: 'oic_arrow_up.svg' },
      loading: { text: '正在刷新...', icon: 'ic_pull_to_refresh_loading.svg' },
      success: { text: '刷新成功', icon: 'ic_pull_to_refresh_success.svg' }
    };
    const renderPullDemo = () => {
      const state = pullDemoData[pullDemoState];
      document.querySelectorAll('[data-pull-demo-state]').forEach((button) => button.classList.toggle('active', button.dataset.pullDemoState === pullDemoState));
      const preview = document.querySelector('[data-pull-demo-preview]');
      preview.className = 'pull-demo-state is-' + pullDemoState;
      preview.innerHTML = '<span class="pull-demo-icon" style="--pull-demo-icon-url:url(\\'../icons/figma/' + state.icon + '\\')" aria-hidden="true"></span><span>' + state.text + '</span>';
    };
    document.querySelectorAll('[data-pull-demo-state]').forEach((button) => button.addEventListener('click', () => { pullDemoState = button.dataset.pullDemoState; renderPullDemo(); }));
    document.querySelector('[data-pull-demo-preview]').addEventListener('click', () => { pullDemoState = pullDemoStates[(pullDemoStates.indexOf(pullDemoState) + 1) % pullDemoStates.length]; renderPullDemo(); });
    renderPullDemo();
  `
      : "";
  const tabsDemoScript =
    ["tabs", "tabs-text", "tabs-segmented", "tabs-chips"].includes(
      componentSpec.id,
    )
      ? `
    let tabsDemoVariant = document.body.dataset.component === 'tabs-segmented' ? 'segmented-2' : document.body.dataset.component === 'tabs-chips' ? 'chips' : 'text-4';
    let tabsDemoChipExpanded = false;
    let tabsDemoChipObservers = [];
    let tabsDemoChipMeasures = [];
    const tabsDemoData = {
      'text-4': { kind: 'text', count: 4 },
      'text-5': { kind: 'text', count: 5 },
      'text-6': { kind: 'text', count: 6 },
      'text-image': { kind: 'image', count: 5 },
      'segmented-2': { kind: 'segmented', count: 2 },
      'segmented-3': { kind: 'segmented', count: 3 },
      'segmented-4': { kind: 'segmented', count: 4 },
      chips: { kind: 'chips', count: 5 },
      'chips-s': { kind: 'chips-s', count: 5 }
    };
    const tabLabels = ['探索', '精选', '排行', '分类', '标签数', '更多'];
    const chipLabels = ['全部', '智能对话', '文生图', '数字人', '文生视频'];
    const renderTabsDemo = () => {
      document.querySelectorAll('[data-tabs-demo-variant]').forEach((button) => button.classList.toggle('active', button.dataset.tabsDemoVariant === tabsDemoVariant));
      const stage = document.querySelector('[data-tabs-demo-stage]');
      if (!stage) return;
      tabsDemoChipObservers.forEach((observer) => observer.disconnect());
      tabsDemoChipObservers = [];
      tabsDemoChipMeasures = [];
      if (!stage.dataset.tabsDemoBound) {
        stage.dataset.tabsDemoBound = 'true';
        stage.addEventListener('click', (event) => {
          const variantButton = event.target.closest('[data-tabs-demo-variant]');
          if (variantButton) {
            tabsDemoVariant = variantButton.dataset.tabsDemoVariant;
            renderTabsDemo();
            return;
          }
          const expandButton = event.target.closest('[data-tabs-demo-expand]');
          if (expandButton) {
            tabsDemoChipExpanded = !tabsDemoChipExpanded;
            renderTabsDemo();
            return;
          }
          const tabButton = event.target.closest('[data-tabs-demo-item]');
          if (tabButton) {
            const group = tabButton.closest('.tabs-demo-specimen');
            group?.querySelectorAll('[data-tabs-demo-item]').forEach((entry) => {
              entry.classList.toggle('active', entry === tabButton);
              entry.setAttribute('aria-selected', entry === tabButton ? 'true' : 'false');
            });
            /* 收起态选了靠后的 chip：同样把它送回可视区最前面。 */
            tabsDemoChipMeasures.forEach((measure) => measure());
            /* Segmented Tab 的选中块是指示条：点击后只改序号变量，位移交给 CSS 过渡。 */
            const track = tabButton.closest('.tabs-demo-segmented-track');
            if (track) track.style.setProperty('--tabs-segmented-index', String(Array.prototype.indexOf.call(track.querySelectorAll('[data-tabs-demo-item]'), tabButton)));
          }
        });
      }
       const item = (label, index, extra = '') => '<button class="tabs-demo-item ' + extra + (index === 0 ? ' active' : '') + '" data-tabs-demo-item type="button" aria-selected="' + (index === 0) + '">' + label + '</button>';
      const specimen = (key) => {
        const data = tabsDemoData[key];
        if (data.kind === 'text' || data.kind === 'image') {
          const labels = tabLabels.slice(0, data.count);
          const scrollClass = data.count > 5 ? ' is-scrollable' : '';
          const imageItems = data.kind === 'image' ? item(labels[0], 0) + '<button class="tabs-demo-image-item" data-tabs-demo-item type="button"><img src="../icons/figma/tabs/text-tab-image-a.svg" alt="图片 Tab" /></button>' + labels.slice(1, 4).map((label, index) => item(label, index + 2)).join('') : labels.map((label, index) => item(label, index)).join('');
          return '<div class="tabs-demo-specimen tabs-demo-text' + scrollClass + '">' + imageItems + '</div>';
        }
        if (data.kind === 'segmented') return '<div class="tabs-demo-specimen tabs-demo-segmented"><div class="tabs-demo-segmented-track" style="--tabs-segmented-count:' + data.count + ';--tabs-segmented-index:0"><span class="tabs-demo-segmented-indicator" aria-hidden="true"></span>' + tabLabels.slice(0, data.count).map((label, index) => item(label, index)).join('') + '</div></div>';
        if (data.kind === 'chips') return '<div class="tabs-demo-specimen tabs-demo-chips">' + chipLabels.map((label, index) => item(label, index, 'tabs-demo-chip')).join('') + '</div>';
        const expanded = tabsDemoChipExpanded;
        return '<div class="tabs-demo-specimen tabs-demo-chips-s ' + (expanded ? 'is-expanded' : '') + '"><div class="tabs-demo-chips-s-list">' + chipLabels.map((label, index) => item(label, index, 'tabs-demo-chip-s')).join('') + '</div><button class="tabs-demo-more' + (expanded ? ' is-expanded' : '') + '" data-tabs-demo-expand data-component-source="815:78986" type="button" aria-label="' + (expanded ? '收起更多' : '展开更多') + '" aria-expanded="' + expanded + '"><span class="tabs-demo-more-icon"><span class="tabs-demo-more-glyph" style="--tab-icon-url:url(\\'../icons/figma/' + (expanded ? 'ic_chevron-up_outline.svg' : 'ic_chevron-down_outline.svg') + '\\')" aria-hidden="true"></span></span></button></div>';
      };
      const subcontrols = (keys) => keys.map((key) => '<button data-tabs-demo-variant="' + key + '" type="button">' + (key === 'text-6' ? 'Text Tab / 5+ Scroll' : key === 'text-4' ? 'Text Tab / 4' : key === 'text-5' ? 'Text Tab / 5' : key === 'segmented-2' ? 'Segmented Tab / 2' : key === 'segmented-3' ? 'Segmented Tab / 3' : 'Segmented Tab / 4') + '</button>').join('');
      const card = (title, key, controls = '') => { const activeKey = (title === 'TextTab Responsive' && ['text-4', 'text-5', 'text-6'].includes(tabsDemoVariant)) || (title === 'Segmented Tab' && ['segmented-2', 'segmented-3', 'segmented-4'].includes(tabsDemoVariant)) || (title === 'Chips Tab M' && tabsDemoVariant === 'chips') || (title === 'Chips Tab S Responsive' && tabsDemoVariant === 'chips-s') ? tabsDemoVariant : key; return '<article class="tabs-demo-card"><header class="tabs-demo-card-header"><strong>' + title + '</strong><small>' + activeKey + '</small></header>' + (controls ? '<div class="tabs-demo-subcontrols">' + controls + '</div>' : '') + specimen(activeKey) + '</article>'; };
      const cards = document.body.dataset.component === 'tabs-text'
        ? card('TextTab Responsive', 'text-4', subcontrols(['text-4', 'text-5', 'text-6'])) + card('图片 Tab', 'text-image')
        : document.body.dataset.component === 'tabs-segmented'
        ? card('Segmented Tab', 'segmented-2', subcontrols(['segmented-2', 'segmented-3', 'segmented-4']))
        : document.body.dataset.component === 'tabs-chips'
        ? card('Chips Tab M', 'chips') + card('Chips Tab S Responsive', 'chips-s')
        : card('TextTab Responsive', 'text-4', subcontrols(['text-4', 'text-5', 'text-6'])) + card('图片 Tab', 'text-image') + card('Segmented Tab', 'segmented-2', subcontrols(['segmented-2', 'segmented-3', 'segmented-4'])) + card('Chips Tab M', 'chips') + card('Chips Tab S Responsive', 'chips-s');
      stage.innerHTML = '<div class="tabs-demo-card-list">' + cards + '</div>';
      /* Chips Tab S：默认只排一排，只有这一排真的放不下才出现展开按钮。
         是否放得下按 chip 自然宽度之和判断（展开后换行，scrollWidth 不可用）。 */
      stage.querySelectorAll('.tabs-demo-chips-s').forEach((root) => {
        const list = root.querySelector('.tabs-demo-chips-s-list');
        const more = root.querySelector('[data-tabs-demo-expand]');
        if (!list || !more) return;
        let alignedKey = '';
        /* 宽度变化要重新判断：Pad 撑开后放得下就应把展开按钮收掉。 */
        const measure = () => {
          const chips = Array.from(list.querySelectorAll('.tabs-demo-chip-s'));
          const style = window.getComputedStyle(list);
          const gap = Number.parseFloat(style.columnGap) || 0;
          const natural = chips.reduce((sum, chip) => sum + chip.getBoundingClientRect().width, 0) + gap * Math.max(0, chips.length - 1);
          const available = list.clientWidth - (Number.parseFloat(style.paddingLeft) || 0);
          const overflowing = natural > available + 0.5;
          root.classList.toggle('has-more', overflowing);
          more.hidden = !overflowing;
          if (!overflowing) {
            list.scrollLeft = 0;
            return;
          }
          /* 收起态把选中的 chip 定位到可视区最前面；靠后的 chip 需要补一段尾部
             内距才有足够滚动余量，只在选中项 / 展开态 / 宽度变化时对齐一次。 */
          const active = list.querySelector('.tabs-demo-chip-s.active');
          const key = chips.indexOf(active) + ':' + tabsDemoChipExpanded + ':' + Math.round(list.clientWidth);
          if (key === alignedKey) return;
          alignedKey = key;
          list.style.paddingRight = '';
          if (tabsDemoChipExpanded || !active) {
            list.scrollLeft = 0;
            return;
          }
          const listRect = list.getBoundingClientRect();
          const chipRect = active.getBoundingClientRect();
          const paddingStart = Number.parseFloat(style.paddingLeft) || 0;
          const target = Math.max(0, chipRect.left - listRect.left + list.scrollLeft - paddingStart);
          if (target > 0) {
            const paddingEnd = Number.parseFloat(style.paddingRight) || 0;
            const needed = target + list.clientWidth - list.scrollWidth;
            if (needed > 0) list.style.paddingRight = (paddingEnd + needed + 1) + 'px';
          }
          list.scrollLeft = Math.max(0, target);
        };
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(list);
        tabsDemoChipObservers.push(observer);
        tabsDemoChipMeasures.push(measure);
      });
       document.querySelectorAll('[data-tabs-demo-variant]').forEach((button) => button.classList.toggle('active', button.dataset.tabsDemoVariant === tabsDemoVariant));
     };
     renderTabsDemo();
  `
      : "";
  const titleBarSecondaryDemoScript =
    componentSpec.id === "title-bar-secondary"
      ? `
    let titleBarDemoVariant = '搜索栏';
    let titleBarDemoAction = '';
    const titleBarDemoNodes = { '搜索栏': '825:137809', '默认栏': '825:138273', '标题栏': '882:176948', '详情栏': '882:178001', '专题栏': '5441:274190', '弹窗页面栏': '5714:78955' };
    const titleBarIcon = (file, className = '') => '<i class="titlebar-demo-icon ' + className + '" data-icon-source="icons/figma/' + file + '" style="--icon-url:url(../icons/figma/' + file + ')" aria-hidden="true"></i>';
    const titleBarGlyph = (file) => titleBarIcon(file, file === 'ic_search_outline.svg' ? 'titlebar-demo-search-glyph' : '');
    const titleBarButton = (file, action, variant) => '<button class="titlebar-demo-floating" data-titlebar-demo-action="' + action + '" data-titlebar-demo-card-action="' + variant + '" type="button" aria-label="' + action + '">' + titleBarGlyph(file) + '</button>';
    const titleBarDownloadStates = () => '<section class="titlebar-demo-download-states"><div class="titlebar-demo-download-heading"><strong>下载 Icon 状态</strong><small>825:138389 / 825:138445</small></div><div class="titlebar-demo-download-grid">' + [['默认', 'download'], ['下载中', 'downloading'], ['下载完成', 'download-complete'], ['loading', 'loading']].map(([label, kind]) => { const icon = kind === 'loading' ? titleBarIcon('ic_check_bold.svg', 'titlebar-demo-download-check') : kind === 'downloading' ? '<img class="titlebar-demo-download-appicon" src="../icons/figma/ic_download_appicon.png" alt="" />' : titleBarIcon('ic_download_outline.svg'); const overlay = kind === 'downloading' ? '<img class="titlebar-demo-download-loading-ring" src="../icons/figma/ic_titlebar_loading_ring.svg" alt="" /><b class="titlebar-demo-download-badge">8</b>' : kind === 'loading' ? '<i class="titlebar-demo-download-pulse" aria-hidden="true"></i>' : ''; return '<div class="titlebar-demo-download-state' + (kind === 'loading' ? ' is-loading' : '') + '"><button class="titlebar-demo-floating" type="button" aria-label="' + label + '">' + icon + overlay + '</button><span>' + label + '</span></div>'; }).join('') + '</div></section>';
    const searchField = (variant) => '<button class="titlebar-demo-search" data-titlebar-demo-action="search" data-titlebar-demo-card-action="' + variant + '" type="button"><span class="titlebar-demo-search-slot">' + titleBarGlyph('ic_search_outline.svg') + '</span><span class="titlebar-demo-search-text"><span class="search-placeholder" data-search-placeholder>腾讯元宝</span></span></button>';
    const titleBarCard = (variant) => {
      let markup = '';
      if (variant === '搜索栏') markup = '<div class="titlebar-demo-row">' + searchField(variant) + titleBarButton('ic_close_outline.svg', 'close', variant) + '</div>';
      if (variant === '默认栏') markup = '<div class="titlebar-demo-row">' + searchField(variant) + titleBarButton('ic_download_outline.svg', 'download', variant) + '</div>';
      if (variant === '标题栏') markup = '<div class="titlebar-demo-row centered"><div class="titlebar-demo-side">' + titleBarButton('ic_chevron-left_outline.svg', 'back', variant) + '</div><strong class="titlebar-demo-title">页面名称</strong><div class="titlebar-demo-actions">' + titleBarButton('ic_search_outline.svg', 'search', variant) + titleBarButton('ic_download_outline.svg', 'download', variant) + '</div></div>';
      if (variant === '详情栏') markup = '<div class="titlebar-demo-row centered"><div class="titlebar-demo-side">' + titleBarButton('ic_chevron-left_outline.svg', 'back', variant) + '</div><strong class="titlebar-demo-title">页面名称</strong><div class="titlebar-demo-actions">' + titleBarButton('ic_download_outline.svg', 'download', variant) + titleBarButton('ic_more-horizontal_outline.svg', 'more', variant) + '</div></div>';
      if (variant === '专题栏') markup = '<div class="titlebar-demo-row actions-only"><div class="titlebar-demo-actions">' + titleBarButton('ic_external-link_outline.svg', 'external', variant) + titleBarButton('ic_close_outline.svg', 'close', variant) + '</div></div>';
      if (variant === '弹窗页面栏') markup = '<div class="titlebar-demo-row centered actions-only"><strong class="titlebar-demo-title">页面名称</strong><div class="titlebar-demo-actions">' + titleBarButton('ic_close_outline.svg', 'close', variant) + '</div></div>';
      return '<article class="titlebar-demo-card' + (variant === titleBarDemoVariant ? ' is-selected' : '') + '" data-titlebar-demo-card="' + variant + '"><div class="titlebar-demo-heading"><strong>' + variant + '</strong><small>' + titleBarDemoNodes[variant] + '</small></div><div class="titlebar-demo-surface">' + markup + '</div></article>';
    };
    const modeButton = (file, label) => '<span class="titlebar-demo-floating" aria-label="' + label + '">' + titleBarGlyph(file) + '</span>';
    const modeTitleBar = (mode, label, node) => {
      const pad = mode !== 'phone';
      const actions = mode === 'pad-landscape'
        ? '<div class="titlebar-demo-mode-actions"><div class="titlebar-demo-search titlebar-demo-mode-search"><span class="titlebar-demo-search-slot">' + titleBarGlyph('ic_search_outline.svg') + '</span><span class="titlebar-demo-search-text"><span class="search-placeholder" data-search-placeholder>腾讯元宝</span></span></div>' + modeButton('ic_download_outline.svg', '下载') + '</div>'
        : '<div class="titlebar-demo-mode-actions">' + modeButton('ic_search_outline.svg', '搜索') + modeButton('ic_download_outline.svg', '下载') + '</div>';
      return '<div class="titlebar-demo-mode-item"><small class="titlebar-demo-mode-label">' + label + ' · ' + node + '</small><div class="titlebar-demo-mode-row ' + mode + ' ' + (pad ? 'pad ' : '') + (mode === 'pad-landscape' ? 'pad-landscape' : '') + '"><div class="titlebar-demo-mode-side">' + modeButton('ic_chevron-left_outline.svg', '返回') + '</div><strong class="titlebar-demo-mode-title">页面名称</strong>' + actions + '</div></div>';
    };
    const titleBarModeCard = () => '<article class="titlebar-demo-mode-card" data-titlebar-demo-mode-card><div class="titlebar-demo-heading"><strong>模式标题栏</strong><small>1588:7736</small></div><div class="titlebar-demo-mode-list">' + modeTitleBar('phone', 'Phone', '360 × 56dp · 搜索收起') + modeTitleBar('pad-portrait', 'Pad 竖屏', '800 × 86dp · 搜索收起') + modeTitleBar('pad-landscape', 'Pad 横屏', '1280 × 86dp · 搜索默认展开') + '</div></article>';
    const renderTitleBarDemo = () => {
      document.querySelector('[data-titlebar-demo-stage]').className = 'titlebar-demo-stage';
      document.querySelector('[data-titlebar-demo-stage]').innerHTML = '<div class="titlebar-demo-card-grid">' + ['搜索栏', '默认栏', '标题栏', '详情栏', '专题栏', '弹窗页面栏'].map(titleBarCard).join('') + titleBarModeCard() + '</div>' + titleBarDownloadStates() + '<div class="titlebar-demo-action-state">当前交互：<strong>' + (titleBarDemoAction || '未选择') + '</strong></div>';
      document.querySelectorAll('[data-titlebar-demo-card]').forEach((card) => card.addEventListener('click', () => { titleBarDemoVariant = card.dataset.titlebarDemoCard; titleBarDemoAction = ''; renderTitleBarDemo(); }));
      document.querySelectorAll('[data-titlebar-demo-action]').forEach((button) => button.addEventListener('click', (event) => { event.stopPropagation(); titleBarDemoVariant = button.dataset.titlebarDemoCardAction || titleBarDemoVariant; titleBarDemoAction = button.dataset.titlebarDemoAction; renderTitleBarDemo(); }));
    };
    renderTitleBarDemo();
  `
      : "";
  const playerDemoScript =
    componentSpec.id === "player"
      ? `
    let playerDemoVariant = 'off-m';
    const playerDemoNodes = { 'off-s': '1293:144632', 'on-s': '1408:169499', 'off-m': '1293:144629', 'on-m': '1408:169501' };
    const renderPlayerDemo = () => {
      document.querySelectorAll('[data-player-demo-variant]').forEach((button) => button.classList.toggle('is-selected', button.dataset.playerDemoVariant === playerDemoVariant));
      const selected = document.querySelector('[data-player-demo-variant="' + playerDemoVariant + '"]');
      const label = selected ? selected.getAttribute('aria-label') : playerDemoVariant;
      document.querySelector('[data-player-demo-selection]').innerHTML = '<strong>' + label + '</strong><span>' + playerDemoNodes[playerDemoVariant] + '</span>';
    };
    document.querySelectorAll('[data-player-demo-variant]').forEach((button) => button.addEventListener('click', () => { playerDemoVariant = button.dataset.playerDemoVariant; renderPlayerDemo(); }));
    renderPlayerDemo();
  `
      : "";
  const gridTabDemoScript =
    componentSpec.id === "grid-tab" || componentSpec.id === "tabs"
      ? `
    /* 全放得下时两端等分；最后一项放不下时切回自然宽横滑。 */
    const gridTabDemoMeasure = () => {
      document.querySelectorAll('.grid-tab-demo-bar').forEach((bar) => {
        bar.dataset.gridTabMeasuring = 'true';
        const styles = getComputedStyle(bar);
        const gap = Number.parseFloat(styles.columnGap) || 0;
        const available = bar.clientWidth - (Number.parseFloat(styles.paddingInlineStart) || 0) - (Number.parseFloat(styles.paddingInlineEnd) || 0);
        const elements = [...bar.querySelectorAll('[data-grid-tab-demo-element]')];
        const naturalWidth = elements.reduce((sum, element) => sum + element.offsetWidth, 0) + Math.max(0, elements.length - 1) * gap;
        delete bar.dataset.gridTabMeasuring;
        bar.dataset.gridTabOverflow = naturalWidth > available + 0.5 ? 'true' : 'false';
      });
    };
    gridTabDemoMeasure();
    window.addEventListener('resize', gridTabDemoMeasure);
    document.fonts?.ready.then(gridTabDemoMeasure);
    /* 按压反馈落在单个 Element 上：点谁谁切按压态，不带动整条 bar。
       按压时文字颜色切到 text/3、字重切到 bold，Icon 由默认资源换成按压资源。 */
    const gridTabDemoIcon = (pressed) => '../icons/figma/grid-tab/' + (pressed ? 'debc9.svg' : 'c46aa.svg');
    document.querySelectorAll('.grid-tab-demo-bar[data-grid-tab-demo-bar="phone"] [data-grid-tab-demo-element]').forEach((element) => {
      element.addEventListener('click', () => {
        const pressed = element.classList.toggle('is-pressed');
        const icon = element.querySelector('img');
        if (icon) icon.src = gridTabDemoIcon(pressed);
      });
    });
  `
      : "";

  const bottomNavigationDemoScript =
    componentSpec.id === "bottom-navigation"
      ? `
    let bottomNavigationDemoSelected = 'home';
    let bottomNavigationDemoVariant = 'phone';
    const bottomNavigationDemoItems = {
      phone: [['home', '首页', 'ic_home_filled.svg', false], ['game', '名称', 'ic_game_filled.svg', true], ['bolt', '秒玩', 'ic_bolt_filled.svg', false], ['people', '我的', 'ic_people_filled.svg', true]],
      pad: [['home', '首页', 'ic_home_filled.svg', false], ['game', '名称', 'ic_game_filled.svg', true], ['bolt', '秒玩', 'ic_bolt_filled.svg', false], ['education', '学习', 'ic_education_filled.svg', false], ['people', '我的', 'ic_people_filled.svg', true]]
    };
    const renderBottomNavigationDemo = () => {
      const stage = document.querySelector('[data-bottom-navigation-demo-stage]');
      if (!stage) return;
      const items = bottomNavigationDemoItems[bottomNavigationDemoVariant];
      stage.innerHTML = '<div class="bottom-navigation-demo-controls"><span>导航项数量</span><button data-bottom-navigation-demo-variant="phone" type="button">Phone · 4项</button><button data-bottom-navigation-demo-variant="pad" type="button">Pad · 5项</button></div><div class="bottom-navigation-demo-device"><div class="bottom-navigation-demo-bar">' + items.map(([key, label, icon, badge]) => '<button class="bottom-navigation-demo-item' + (key === bottomNavigationDemoSelected ? ' is-selected' : '') + '" data-bottom-navigation-demo-item="' + key + '" type="button" aria-selected="' + (key === bottomNavigationDemoSelected) + '"><span class="bottom-navigation-demo-icon-wrap"><span class="bottom-navigation-demo-icon" style="--icon-url:url(\\'../icons/figma/' + icon + '\\')" aria-hidden="true"></span>' + (badge ? '<b class="bottom-navigation-demo-badge">1</b>' : '') + '</span><span>' + label + '</span></button>').join('') + '</div><div class="bottom-navigation-demo-home"><span></span></div></div>';
      const bar = stage.querySelector('.bottom-navigation-demo-bar');
      bar.style.setProperty('--bottom-navigation-count', items.length);
      bar.style.setProperty('--bottom-navigation-index', Math.max(0, items.findIndex(([key]) => key === bottomNavigationDemoSelected)));
      bar.insertAdjacentHTML('afterbegin', '<span class="bottom-navigation-demo-indicator" aria-hidden="true"></span>');
      document.querySelectorAll('[data-bottom-navigation-demo-variant]').forEach((button) => button.classList.toggle('active', button.dataset.bottomNavigationDemoVariant === bottomNavigationDemoVariant));
      document.querySelectorAll('[data-bottom-navigation-demo-variant]').forEach((button) => button.addEventListener('click', () => { bottomNavigationDemoVariant = button.dataset.bottomNavigationDemoVariant; bottomNavigationDemoSelected = 'home'; renderBottomNavigationDemo(); }));
      document.querySelectorAll('[data-bottom-navigation-demo-item]').forEach((button, index) => button.addEventListener('click', () => {
        bottomNavigationDemoSelected = button.dataset.bottomNavigationDemoItem;
        button.closest('.bottom-navigation-demo-bar')?.style.setProperty('--bottom-navigation-index', index);
        document.querySelectorAll('[data-bottom-navigation-demo-item]').forEach((item) => {
          const selected = item.dataset.bottomNavigationDemoItem === bottomNavigationDemoSelected;
          item.classList.toggle('is-selected', selected);
          item.setAttribute('aria-selected', selected ? 'true' : 'false');
        });
      }));
    };
    renderBottomNavigationDemo();
  `
      : "";
  const bottomActionBarDemoScript =
    componentSpec.id === "bottom-action-bar"
      ? `
    let bottomActionBarDemoVariant = 'one';
    const bottomActionBarDemoData = {
      one: [['Button', 'button-green']],
      two: [['Button', 'button-black'], ['Button', 'button-green']],
      primary: [['次要按钮', 'button-black'], ['重点按钮', 'button-green']],
      special: [['稍后处理', 'button-black'], ['特殊操作', 'button-green']]
    };
    const renderBottomActionBarDemo = () => {
      const stage = document.querySelector('[data-bottom-action-demo-stage]');
      if (!stage) return;
      const buttons = bottomActionBarDemoData[bottomActionBarDemoVariant];
      stage.innerHTML = '<div class="bottom-action-demo-device"><div class="bottom-action-demo-overlay"></div><div class="bottom-action-demo-buttons ' + (buttons.length === 1 ? 'is-single' : 'is-double') + (bottomActionBarDemoVariant === 'primary' ? ' is-primary' : '') + '">' + buttons.map(([label, className]) => '<button class="bottom-action-demo-button ' + className + '" data-bottom-action-demo-button type="button">' + label + '</button>').join('') + '</div><div class="bottom-action-demo-home"><span></span></div></div>';
      document.querySelectorAll('[data-bottom-action-demo-variant]').forEach((button) => button.classList.toggle('active', button.dataset.bottomActionDemoVariant === bottomActionBarDemoVariant));
      document.querySelectorAll('[data-bottom-action-demo-button]').forEach((button) => button.addEventListener('click', () => { button.classList.toggle('is-pressed'); }));
    };
    document.querySelectorAll('[data-bottom-action-demo-variant]').forEach((button) => button.addEventListener('click', () => { bottomActionBarDemoVariant = button.dataset.bottomActionDemoVariant; renderBottomActionBarDemo(); }));
    renderBottomActionBarDemo();
  `
      : "";
  const switchDemoScript =
    componentSpec.id === "switch"
      ? `
    let switchDemoValue = 'on';
    let switchDemoDisabled = false;
    const renderSwitchDemo = () => {
      document.querySelectorAll('[data-switch-demo-disabled]').forEach((button) => button.classList.toggle('active', (button.dataset.switchDemoDisabled === 'true') === switchDemoDisabled));
      document.querySelectorAll('[data-switch-demo-value]').forEach((button) => { const selected = button.dataset.switchDemoValue === switchDemoValue; button.classList.toggle('active', selected); button.setAttribute('aria-checked', String(selected)); });
      document.querySelectorAll('[data-switch-demo-track]').forEach((track) => { track.classList.toggle('is-on', track.dataset.switchDemoTrack === 'on'); track.classList.toggle('is-disabled', switchDemoDisabled); });
    };
    document.querySelectorAll('[data-switch-demo-value]').forEach((button) => button.addEventListener('click', () => { if (!switchDemoDisabled) { switchDemoValue = button.dataset.switchDemoValue; renderSwitchDemo(); } }));
    document.querySelectorAll('[data-switch-demo-disabled]').forEach((button) => button.addEventListener('click', () => { switchDemoDisabled = button.dataset.switchDemoDisabled === 'true'; renderSwitchDemo(); }));
    renderSwitchDemo();
  `
      : "";
  const badgeDemoScript =
    componentSpec.id === "badge"
      ? `
    const badgeDemoValues = ['dot', '9', '18', '999', '9999', '99+'];
    let badgeDemoSelected = 'dot';
    const renderBadgeDemo = () => {
      document.querySelectorAll('[data-badge-demo-value]').forEach((item) => item.classList.toggle('is-selected', item.dataset.badgeDemoValue === badgeDemoSelected));
    };
    document.querySelectorAll('[data-badge-demo-value]').forEach((item) => item.addEventListener('click', () => { badgeDemoSelected = item.dataset.badgeDemoValue; renderBadgeDemo(); }));
    renderBadgeDemo();
  `
      : "";
  const checkboxDemoScript =
    componentSpec.id === "checkbox"
      ? `
    document.querySelectorAll('[data-checkbox-demo-state]').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-checkbox-demo-state]').forEach((item) => item.classList.toggle('is-inspected', item === button)); }));
  `
      : "";
  const toastDemoScript =
    componentSpec.id === "toast"
      ? `
    let toastDemoVariant = 'text';
    const toastDemoMarkup = () => '<div class="toast-demo-component" data-toast-demo-component="' + toastDemoVariant + '">' + (toastDemoVariant === 'icon-text' ? '<img src="../icons/figma/ic_check_filled.svg" data-icon-source="icons/figma/ic_check_filled.svg" alt="" />' : '') + '<span>提示内容，文字过长时末尾省略</span></div>';
    const renderToastDemo = () => {
      const preview = document.querySelector('[data-toast-demo-preview]');
      if (preview) preview.innerHTML = toastDemoMarkup();
      document.querySelectorAll('[data-toast-demo-variant]').forEach((button) => button.classList.toggle('active', button.dataset.toastDemoVariant === toastDemoVariant));
    };
    document.querySelectorAll('[data-toast-demo-variant]').forEach((button) => button.addEventListener('click', () => { toastDemoVariant = button.dataset.toastDemoVariant; renderToastDemo(); }));
    document.querySelector('[data-toast-demo-trigger]')?.addEventListener('click', () => { const live = document.querySelector('[data-toast-demo-live]'); if (!live) return; live.innerHTML = toastDemoMarkup(); live.classList.remove('is-visible'); void live.offsetWidth; live.classList.add('is-visible'); window.clearTimeout(window.toastDemoTimer); window.toastDemoTimer = window.setTimeout(() => live.classList.remove('is-visible'), 300); });
    renderToastDemo();
  `
      : "";
  const sidebarDemoScript =
    componentSpec.id === "sidebar"
      ? `
    document.querySelectorAll('.sidebar-specimen').forEach((root) => {
      const items = Array.from(root.querySelectorAll('[data-sidebar-item]'));
      const list = root.querySelector('.sidebar-demo-list');
      const tail = root.querySelector('.sidebar-demo-tail');
      /* 顶部、中部、底部共用一套选中态：只保留被点的那一行，并重算
         连续未选中段的首尾；列表末尾由白色 tail 承接最后一段。 */
      const normalize = () => {
        const activeIndex = items.findIndex((entry) => entry.classList.contains('active'));
        items.forEach((entry, index) => {
          const isActive = index === activeIndex;
          const segmentStart = !isActive && (index === 0 || index - 1 === activeIndex);
          const segmentEnd = !isActive && index < items.length - 1 && index + 1 === activeIndex;
          entry.classList.toggle('is-segment-start', segmentStart);
          entry.classList.toggle('is-segment-end', segmentEnd);
        });
        tail?.classList.toggle('is-segment-start', activeIndex === items.length - 1);
      };
      items.forEach((item) => item.addEventListener('click', () => {
        items.forEach((entry) => {
          entry.classList.toggle('active', entry === item);
          entry.setAttribute('aria-selected', String(entry === item));
        });
        if (list) list.style.setProperty('--sidebar-active-index', items.indexOf(item));
        normalize();
      }));
      normalize();
    });
  `
      : "";
  const listDemoScript =
    componentSpec.id === "list"
      ? `
    document.querySelectorAll('[data-app-collection-element]').forEach((element) => element.addEventListener('click', (event) => { if (event.target.closest('[data-component-source="button"]')) return; document.querySelectorAll('[data-app-collection-element]').forEach((item) => item.classList.toggle('active', item === element)); }));
    document.querySelectorAll('[data-list-demo-item]:not([data-app-collection-element])').forEach((button) => button.addEventListener('click', () => { document.querySelectorAll('[data-list-demo-item]:not([data-app-collection-element])').forEach((item) => item.classList.toggle('active', item === button)); }));
    document.querySelectorAll('[data-list-demo-page-category]').forEach((button) => button.addEventListener('click', () => { const category = button.dataset.listDemoPageCategory; document.querySelectorAll('[data-list-demo-page-category]').forEach((item) => item.classList.toggle('active', item === button)); document.querySelectorAll('[data-list-demo-page-category-panel]').forEach((panel) => { panel.hidden = panel.dataset.listDemoPageCategoryPanel !== category; }); }));
  `
      : "";
  return `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(componentSpec.name)} Demo</title>
  <link rel="stylesheet" href="./tokens.css" />
  <style>
    ${themeFadeCss}
    * { box-sizing: border-box; }
    body { margin: 0; min-width: 320px; background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); font-family: var(--font-system); }
    .shell { min-height: 100vh; padding: 24px; }
    .toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; max-width: 960px; margin: 0 auto 20px; }
    .toolbar h1 { margin: 0; font-size: 24px; }
    .controls { display: flex; gap: 8px; }
    button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-1); color: var(--color-ui-basic-text-1); padding: 8px 12px; cursor: pointer; }
    button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .device-frame { width: min(100%, 960px); min-height: 420px; margin: 0 auto; border: 1px solid var(--color-ui-basic-line-1); border-radius: var(--android-r-l1); background: var(--color-ui-basic-bg-base-1); padding: 24px; }
    .preview { display: grid; min-height: 300px; place-items: center; border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); padding: 24px; }
    .menu { display: grid; width: 208px; border: var(--android-stroke-width, 0.6px) solid var(--color-ui-basic-line-4); border-radius: var(--android-r-l2); background: var(--color-ui-basic-bg-base-3); padding: 8px; box-shadow: var(--effect-shadow-card); }
    .menu-item { display: flex; width: 192px; height: 40px; align-items: center; border: 0; border-radius: 0; background: transparent; color: var(--color-ui-basic-text-1); padding: 0 12px 0 0; text-align: left; transition: background-color var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)), border-radius var(--dp-motion-press, 250ms) var(--dp-ease-press, cubic-bezier(.2, 0, 0, 1)); }
    .menu-item.pressed { border-radius: var(--android-r-m3); background: var(--color-ui-basic-fill-element-3); }
    .menu-item > span:last-child { overflow: hidden; min-width: 0; font-family: var(--font-hyqihei); font-size: var(--android-size-title-16); font-weight: var(--android-style-type-title1-regular-font-weight); line-height: var(--android-lineheight-22); white-space: nowrap; }
    ${menuDemoCss}
    ${buttonDemoCss}
    ${listDemoCss}
    ${searchDemoCss}
    ${accessoryDemoCss}
    ${systemDemoCss}
    ${emptyStateDemoCss}
    ${tagDemoCss}
    ${pullToRefreshDemoCss}
    ${tabsDemoCss}
    ${titleBarSecondaryDemoCss}
    ${playerDemoCss}
     ${bottomNavigationDemoCss}
     ${bottomActionBarDemoCss}
     ${switchDemoCss}
     ${badgeDemoCss}
    ${checkboxDemoCss}
    ${toastDemoCss}
    ${sidebarDemoCss}
    ${gridTabDemoCss}
    .switch { position: relative; width: 44px; height: 24px; border-radius: 999px; background: var(--color-ui-basic-fill-element-2); }
    .switch.on { background: var(--color-functional-green-6); }
    .switch::after { position: absolute; top: 3px; left: 3px; width: 18px; height: 18px; border-radius: 999px; background: var(--color-on-accent-default); content: ""; }
    .switch.on::after { left: 23px; }
    .variant-list { display: flex; flex-wrap: wrap; gap: 8px; max-width: 960px; margin: 16px auto 0; }
    .variant { border-radius: 999px; background: var(--color-ui-basic-fill-element-1); padding: 6px 10px; font: 12px ui-monospace, monospace; }
    .meta { max-width: 960px; margin: 16px auto 0; color: var(--color-ui-basic-text-2); font-size: 12px; }
    /* 搜索引导词：默认态三词上下轮播（与真机预览同一组词、同一节奏）。 */
    .search-placeholder { display: block; }
    .search-placeholder.is-entering { animation: search-placeholder-in ${MOTION.base.duration}ms ${MOTION.base.easing} both; }
    @keyframes search-placeholder-in { from { opacity: 0; transform: translateY(100%); } to { opacity: 1; transform: translateY(0); } }
    @media (prefers-reduced-motion: reduce) { .search-placeholder.is-entering { animation: none; } }
  </style>
</head>
<body data-component="${escapeHtml(componentSpec.id)}">
  <main class="shell">
    <div class="toolbar"><h1>${escapeHtml(componentSpec.name)} Demo</h1><div class="controls"><button data-theme="light" class="active">Light</button><button data-theme="dark">Dark</button></div></div>
    <section class="device-frame"><div class="preview">${markup}</div></section>
    <div class="variant-list">${variants}</div>
    <p class="meta">This demo is generated from the current component spec and base token build.</p>
  </main>
  <script>
    /* 深浅切换与站点同源：挂 .theme-fade 让颜色按 MOTION.base 插值，再换 data-theme。 */
    const applyDemoTheme = (next) => {
      const root = document.documentElement;
      if (!root || root.dataset.theme === next) return;
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) { root.dataset.theme = next; return; }
      root.classList.add('theme-fade');
      void root.offsetWidth;
      root.dataset.theme = next;
      window.clearTimeout(window.themeFadeTimer);
      window.themeFadeTimer = window.setTimeout(() => root.classList.remove('theme-fade'), ${MOTION.base.duration + 60});
    };
    document.querySelectorAll('.controls [data-theme]').forEach((button) => button.addEventListener('click', () => { applyDemoTheme(button.dataset.theme); document.querySelectorAll('.controls [data-theme]').forEach((item) => item.classList.toggle('active', item === button)); }));
    /* 搜索引导词：与真机预览共用同一组词与 3s 节奏。 */
    (() => {
      const words = ['腾讯元宝', '天气', '小说'];
      let index = 0;
      window.setInterval(() => {
        const nodes = document.querySelectorAll('[data-search-placeholder]');
        if (!nodes.length) return;
        index = (index + 1) % words.length;
        nodes.forEach((node) => { node.textContent = words[index]; node.classList.remove('is-entering'); void node.offsetWidth; node.classList.add('is-entering'); });
      }, 3000);
    })();
    ${menuDemoScript}
    ${buttonDemoScript}
    ${searchDemoScript}
    ${systemDemoScript}
    ${emptyStateDemoScript}
    ${tagDemoScript}
    ${pullToRefreshDemoScript}
    ${tabsDemoScript}
    ${titleBarSecondaryDemoScript}
   ${playerDemoScript}
    ${gridTabDemoScript}
    ${bottomNavigationDemoScript}
     ${bottomActionBarDemoScript}
     ${switchDemoScript}
     ${badgeDemoScript}
    ${checkboxDemoScript}
    ${toastDemoScript}
    ${sidebarDemoScript}
    ${listDemoScript}
  </script>
</body>
</html>
`;
}

function componentIconSvg(filename, className) {
  const source = fs.readFileSync(
    path.join(root, "icons", "figma", filename),
    "utf8",
  );
  const viewBox = source.match(/viewBox="([^"]+)"/)?.[1] || "0 0 24 24";
  const content = source
    .replace(/<svg[^>]*>/, "")
    .replace(/<\/svg>\s*$/, "")
    .replace(/fill="black"/g, 'fill="currentColor"');
  return `<svg class="${className}" viewBox="${viewBox}" role="img" aria-hidden="true" data-icon-source="icons/figma/${filename}">${content}</svg>`;
}

function componentDemoMarkup(id, accessoryDemoRecords = []) {
  if (id === "button") {
    const styles = [
      ["无背景绿", "ghost-green"],
      ["默认", "default"],
      ["绿色", "green"],
      ["蓝色", "blue"],
      ["黑色", "black"],
      ["反白黑字", "inverse"],
      ["白色", "white"],
    ];
    const control = (style, size, kind = "text") => {
      const icon = kind.includes("icon")
        ? `<i class="icon-leading" data-icon-slot="icon-leading" aria-hidden="true"></i>`
        : "";
      const label = kind === "icon-only" ? "" : "Button";
      return `<button class="demo-button ${size} ${style} ${kind}" data-demo-toggle type="button" aria-label="${style} ${kind}">${icon}${label}</button>`;
    };
    const rows = styles
      .map(
        ([label, style]) =>
          `<div class="button-demo-row"><span>${label}</span>${control(style, "s")} ${control(style, "m")} ${control(style, "s", "icon-text-s")} ${control(style, "m", "icon-text-m")} ${control(style, "s", "icon-only")} ${control(style, "m", "icon-only")} ${control(style, "l")}</div>`,
      )
      .join("");
    const stateButtons = (disabled) =>
      styles
        .map(([, style]) =>
          control(style, "m").replace(
            "data-demo-toggle",
            disabled ? "disabled" : "data-demo-toggle",
          ),
        )
        .join("");
    return `<div class="button-demo"><section class="button-demo-section"><h2>Button · 7 styles</h2><div class="button-demo-table"><div class="button-demo-row"><span>样式</span><span>Text S</span><span>Text M</span><span>Icon+Text S</span><span>Icon+Text M</span><span>Icon S</span><span>Icon M</span><span>Text L</span></div>${rows}</div></section><section class="button-demo-section"><h2>States</h2><div class="button-demo-state-grid"><div class="button-demo-state"><strong>Pressed</strong><div>${stateButtons(false)}</div><button class="demo-link" type="button">Button Link ›</button></div><div class="button-demo-state"><strong>Disabled</strong><div>${stateButtons(true)}</div><button class="demo-link" disabled type="button">Button Link ›</button></div></div></section><section class="button-demo-section"><h2>Button modules</h2><div class="button-demo-modules"><div class="button-demo-module"><strong>ProgressButton</strong><div class="button-demo-module-row"><div class="demo-progress" data-progress="0%" style="--progress:0%"><span data-progress-label>0%</span><span class="progress-text-fill">0%</span></div><div class="demo-progress" data-progress="50%" style="--progress:50%"><span data-progress-label>50%</span><span class="progress-text-fill">50%</span></div><div class="demo-progress is-complete" data-progress="100%" style="--progress:100%"><span data-progress-label>100%</span><span class="progress-text-fill">100%</span></div></div></div><div class="button-demo-module"><strong>ButtonLink</strong><div class="button-demo-module-row"><button class="demo-link" type="button">Button Link</button><button class="demo-link" type="button">Button Link ›</button></div></div><div class="button-demo-module"><strong>ButtonFloating</strong><div class="button-demo-module-row"><button class="demo-floating" data-demo-toggle type="button" aria-label="floating default"><i class="icon-leading" data-icon-slot="icon-leading" aria-hidden="true"></i></button><button class="demo-floating is-pressed" data-demo-toggle type="button" aria-label="floating pressed"><i class="icon-leading" data-icon-slot="icon-leading" aria-hidden="true"></i></button><button class="demo-floating is-disabled" type="button" disabled aria-label="floating disabled"><i class="icon-leading" data-icon-slot="icon-leading" aria-hidden="true"></i></button><button class="demo-floating" data-button-icon="voice" type="button" aria-label="语音输入"><i class="button-voice-glyph" aria-hidden="true"></i></button></div></div></div></section></div>`;
  }
  if (id === "menu")
    return `<div class="menu-demo"><div class="menu"><button class="menu-item pressed" data-menu-item="star" aria-pressed="true" type="button"><span class="menu-icon-slot"><i class="menu-icon star" aria-hidden="true"></i></span><span>功能名称</span></button><button class="menu-item" data-menu-item="external-link" aria-pressed="false" type="button"><span class="menu-icon-slot"><i class="menu-icon external" aria-hidden="true"></i></span><span>功能名称</span></button><button class="menu-item" data-menu-item="help-circle" aria-pressed="false" type="button"><span class="menu-icon-slot"><i class="menu-icon help" aria-hidden="true"></i></span><span>功能名称</span></button></div><p class="menu-selection" data-menu-selection>当前选中：star · ui-basic/fill-element-3</p></div>`;
  if (id === "toast")
    return `<div class="toast-demo"><div class="toast-demo-controls"><button class="active" data-toast-demo-variant="text" type="button">纯文本</button><button data-toast-demo-variant="icon-text" type="button">icon+text</button><button class="toast-demo-trigger" data-toast-demo-trigger type="button">触发 Toast</button></div><div class="toast-demo-stage"><div data-toast-demo-preview></div><div class="toast-demo-live" data-toast-demo-live></div></div></div>`;
  if (id === "tag") {
    const variants = [
      ["编辑精选", "tag-demo-authority", "240:28728"],
      ["游戏榜 TOP1", "tag-demo-authority", "240:28733"],
      ["本周飙升", "tag-demo-timeliness", "240:28735"],
      ["限时免费", "tag-demo-timeliness", "240:28739"],
      ["50%用户在用", "tag-demo-social", "240:28741"],
      ["50%用户在看", "tag-demo-social", "240:28743"],
      ["推广", "tag-demo-other", "6034:140420"],
      ["热门", "tag-demo-warning", "设计增补 · 警示热门"],
      ["标签名称", "tag-demo-icon-default", "248:43085", true],
      ["标签名称", "tag-demo-icon-red", "1370:169076", true],
      ["标签名称", "tag-demo-icon-neutral", "1370:169084", true],
      ["推荐", "tag-demo-recommend", "6189:127597"],
    ];
     const groups = [
       ["all", "全部"],
       ["authority", "权威"],
       ["timeliness", "时效"],
       ["social", "社交"],
       ["other", "其他"],
       ["warning", "警示热门"],
       ["recommend", "推荐"],
       ["icon", "tag + icon"],
     ];
     return `<div class="tag-demo"><div class="tag-demo-controls">${groups.map(([id, label], index) => `<button data-tag-demo-mode="${id}" class="${index === 0 ? "active" : ""}" type="button">${label}</button>`).join("")}</div><div class="tag-demo-stage"><div class="tag-demo-grid">${variants.map(([label, className, node, icon], index) => { const group = className.includes("recommend") ? "recommend" : className.includes("authority") ? "authority" : className.includes("timeliness") ? "timeliness" : className.includes("social") ? "social" : className.includes("warning") ? "warning" : className.includes("icon") ? "icon" : "other"; return `<button class="tag-demo-item ${index === 0 ? "active" : ""}" data-tag-demo-group="${group}" data-tag-demo-variant type="button">${className.includes("recommend") ? `<span class="ds-tag-recommend" role="img" aria-label="推荐"><img alt="" src="data:image/svg+xml;base64,${fs.readFileSync(path.join(root, "public/tag/recommend-label.svg")).toString("base64")}" /></span>` : `<span class="tag-demo-chip ${className}">${icon ? `<span class="tag-demo-icon-mark" aria-hidden="true"></span>` : ""}<span>${label}</span></span>`}<small>${node}</small></button>`; }).join("")}</div></div></div>`;
  }
  if (id === "search") {
    const searchIcon = componentIconSvg(
      "ic_search_outline.svg",
      "search-demo-glyph search",
    );
    const closeIcon = componentIconSvg(
      "ic_close-circle_filled.svg",
      "search-demo-glyph close",
    );
    const states = [
      ["Resting", "resting", "腾讯元宝", ""],
      ["active1", "active1", "腾讯元宝", "cursor"],
      ["active2", "active2", "腾讯元宝", "cursor-close"],
      ["value", "value", "腾讯元宝", "close"],
    ];
     return `<div class="search-demo"><div class="search-demo-controls">${states.map(([label], index) => `<button data-search-demo-state="${label}" class="${index === 0 ? "active" : ""}" type="button">${label}</button>`).join("")}</div>${states.map(([label, className, text, adornment], index) => `<div class="search-demo-state" data-search-demo-field="${label}" ${index ? "hidden" : ""}><strong>${label}</strong><button class="search-demo-field ${className}" type="button"><span class="search-demo-icon">${searchIcon}</span><span class="search-demo-content"><span class="search-demo-value">${className === "resting" ? '<span class="search-placeholder" data-search-placeholder>' + text + '</span>' : text}</span>${adornment === "cursor" || adornment === "cursor-close" ? '<i class="search-demo-cursor" aria-hidden="true"></i>' : ""}</span>${adornment === "close" || adornment === "cursor-close" ? `<span class="search-demo-clear">${closeIcon}</span>` : ""}</button></div>`).join("")}</div>`;
  }
  if (id === "accessory-image") {
    const icon = `<i class="accessory-demo-icon icon-leading" data-icon-slot="icon-leading" aria-label="icon-leading"></i>`;
    const sample = accessoryDemoRecords[0] || { iconUrl: "" };
    const sizes = ["24", "40", "50", "56"];
    const iconRow = (type) =>
      `<div class="accessory-demo-variant"><strong>${type}</strong><div class="accessory-demo-row">${sizes.map((size) => `<div class="accessory-demo-item"><span>${size}</span><span class="accessory-demo-appicon ${type === "快应用" ? "quick" : "app"} size-${size}" style="--demo-icon-size:${size === "24" ? 26 : size}px"><img src="${escapeHtml(sample.iconUrl)}" alt="" loading="lazy" /></span></div>`).join("")}</div></div>`;
    return `<div class="accessory-demo"><div class="accessory-demo-variants">${iconRow("应用")}${iconRow("快应用")}</div><div class="accessory-demo-row"><div class="accessory-demo-item"><span>IconWhithBg / 圆</span><span class="accessory-demo-shape round">${icon}</span></div><div class="accessory-demo-item"><span>IconWhithBg / 默认</span><span class="accessory-demo-shape default">${icon}</span></div></div><small>IconWhithBg 使用可替换的 icon-leading 槽位，不固定具体图标</small></div>`;
  }
  if (id === "list") {
    const records = accessoryDemoRecords.length
      ? accessoryDemoRecords
      : [{ appName: "应用名称", description: "一句话描述" }];
    const description = (record) =>
      record.description ||
      String(record.intro || "")
        .split(/\n/)
        .find((line) => line.trim()) ||
      "暂无描述";
    const icon = (record) =>
      `<span class="list-demo-icon"><img src="${escapeHtml(record.iconUrl || "")}" alt="" loading="lazy" /></span>`;
    const accessoryImage = (record, type = "应用", size = "56") => {
      const isQuick = type === "快应用";
      const variant = `${isQuick ? "quick-appicon-" : "appicon-"}${size}`;
      return `<span class="list-demo-accessory-source ${isQuick ? "is-quick" : ""}"><span class="list-demo-accessory-image-icon ${isQuick ? "is-quick" : ""} size-${size}" data-component-source="accessory-image" data-component-variant="${variant}" data-accessory-type="${type}">${icon(record)}</span></span>`;
    };
    const collectionItem = (record, index, type, size) => {
      const isGame = type === "小游戏";
      const isDarkApp = type === "应用深色";
      const accessorySize = size === "m" ? "56" : "50";
      const buttonVariant =
        (isGame ? "blue" : isDarkApp ? "white" : "default") + "-" + size;
      const buttonClass = isGame
        ? "button-blue"
        : isDarkApp
          ? "button-white"
          : "button-default";
      const iconType = isGame ? "快应用" : "应用";
      const componentVariant = `${isGame ? "game" : isDarkApp ? "dark" : "default"}-${size}`;
      /* 默认态文案是「安装」；「打开」只属于安装完成后的流转态，不能作为元素默认值。 */
      return `<div class="list-demo-collection-item ${isGame ? "is-game" : isDarkApp ? "is-dark-app" : "is-app"} size-${size}" data-component-source="app-collection-element" data-component-variant="${componentVariant}" data-app-collection-element data-list-demo-item="${index}" role="button" tabindex="0">${accessoryImage(record, iconType, accessorySize)}<strong>${escapeHtml(record.appName)}</strong><button class="button button-${size} ${buttonClass}" data-component-source="button" data-component-variant="${buttonVariant}" type="button">${isGame ? "秒玩" : "安装"}</button></div>`;
    };
    const item = (record, index, mode = "multi") =>
      mode === "single"
        ? `<button class="list-demo-item list-demo-single" data-list-demo-item="${index}" type="button">${icon(record)}<strong>${escapeHtml(record.appName)}</strong></button>`
        : mode === "card"
          ? `<button class="list-demo-card-item" data-list-demo-item="${index}" type="button">${icon(record)}<span class="list-demo-copy"><strong>${escapeHtml(record.appName)}</strong><small>${escapeHtml(description(record))}</small></span></button>`
          : `<button class="list-demo-item" data-list-demo-item="${index}" type="button">${icon(record)}<span class="list-demo-copy"><strong>${escapeHtml(record.appName)}</strong><small>${escapeHtml(description(record))}</small></span></button>`;
    const pageCategories = {
      app: {
        label: "应用",
        button: "button-default",
        action: "安装",
        iconType: "应用",
        dark: false,
      },
      dark: {
        label: "应用深色",
        button: "button-white",
        action: "安装",
        iconType: "应用",
        dark: true,
      },
      game: {
        label: "小游戏",
        button: "button-blue",
        action: "秒玩",
        iconType: "快应用",
        dark: false,
      },
    };
    const pageItem = (record, mode, categoryId) => {
      const category = pageCategories[categoryId];
      const hasTag = mode === "home-tag" || mode === "search-tag";
      const searching = mode === "searching";
      const isSearchResult =
        mode === "search" || mode === "search-tag" || searching;
      const pageIconSize = mode === "home" || mode === "home-tag" ? "56" : "50";
      const pageIcon = `<span class="list-demo-item-app-page-icon size-${pageIconSize}">${accessoryImage(record, category.iconType, pageIconSize)}</span>`;
      const tags = hasTag
        ? '<span class="list-demo-app-page-tags"><i>社交</i><i>时效</i></span>'
        : "";
      const meta = isSearchResult ? "2亿次安装 · 234MB" : "";
      const copy = searching || mode === "search-tag" ? "" : description(record);
      const text = `${meta ? `<small class="list-demo-item-app-page-meta">${meta}</small>` : ""}${copy ? `<small>${escapeHtml(copy)}</small>` : ""}${tags}`;
      return `<div class="list-demo-item-app-page-element${category.dark ? " is-dark-app" : ""}" data-component-hover-boundary data-component-variant="${mode}-${categoryId}"><div class="list-demo-item-app-page-divider"></div><button class="list-demo-item-app-page-content" type="button">${pageIcon}<span class="list-demo-item-app-page-copy"><strong>${escapeHtml(record.appName)}</strong>${text}</span></button><button class="button button-m ${category.button} list-demo-item-app-page-action" data-component-source="button" data-component-variant="${categoryId === "dark" ? "white-m" : categoryId === "game" ? "blue-m" : "default-m"}" type="button">${category.action}</button></div>`;
    };
    const pageElementCard = `<section class="list-demo-page-element-card"><header><strong>ListItemAppPage Element</strong><small>首页常规 / 首页常规 + Tag / 搜索结果 / 搜索结果 + Tag / 搜索中 · 80dp</small></header><div class="list-demo-page-category-control" role="group">${Object.entries(
      pageCategories,
    )
      .map(
        ([key, value]) =>
          `<button data-list-demo-page-category="${key}" class="${key === "app" ? "active" : ""}" type="button">${value.label}</button>`,
      )
      .join("")}</div>${Object.keys(pageCategories)
      .map(
        (categoryId) =>
          `<div class="list-demo-page-category-panel" data-list-demo-page-category-panel="${categoryId}"${categoryId === "app" ? "" : " hidden"}>${["home", "home-tag", "search", "search-tag", "searching"].map((mode) => `<div class="list-demo-page-variant"><span>${{ home: "首页常规", "home-tag": "首页常规 + Tag", search: "搜索结果", "search-tag": "搜索结果 + Tag", searching: "搜索中" }[mode]}</span>${pageItem(records[0], mode, categoryId)}</div>`).join("")}</div>`,
      )
      .join("")}</section>`;
    const sectionTitleBarMarkup = (mode, disclosure = "icon-text") => {
      const isLarge = mode === "large" || mode.startsWith("large-");
      const right =
        disclosure === "none"
          ? ""
          : `<span class="list-section-title-bar-right">${disclosure === "icon-text" ? "<span>更多</span>" : ""}<span class="list-section-title-bar-disclosure" aria-hidden="true"><img src="./icons/figma/ic_chevron-right_outline.svg" alt="" /></span></span>`;
      return `<button class="list-section-title-bar ${isLarge ? "is-large" : "is-small"}" data-list-section-title-bar="${mode}" type="button"><strong>${isLarge ? "应用推荐" : "更多应用"}</strong>${right}</button>`;
    };
    const sectionTitleBar = `<div class="list-section-title-bar-block"><strong>SectionTitleBar</strong><small>大标题 / 小标题 × 无尾缀 / 仅 Icon / Icon + 文字 · 40dp · screen_margin</small><div class="list-section-title-bar-stack">${sectionTitleBarMarkup("large-none", "none")}${sectionTitleBarMarkup("large-icon", "icon")}${sectionTitleBarMarkup("large-icon-text", "icon-text")}${sectionTitleBarMarkup("small-none", "none")}${sectionTitleBarMarkup("small-icon", "icon")}${sectionTitleBarMarkup("small-icon-text", "icon-text")}</div></div>`;
    const collectionGroup = (label, type, offset) =>
      `<section class="list-demo-collection-group" data-list-demo-group-node="1013:111686"><div class="list-demo-collection-group-title"><div><strong>${label}</strong><small>Node 1013:111686</small></div><div class="list-section-title-bar is-large"><strong>${label}</strong></div></div><div class="list-demo-collection-group-items">${records
        .slice(0, 14)
        .map((record, index) =>
          collectionItem(record, index + offset, type, "m"),
        )
        .join("")}</div></section>`;
    const collectionGroupSet = `<div class="list-demo-collection-group-set"><strong>应用集页面 / 卡片组集合</strong><small>小游戏 / 默认 / 沉浸式 · SectionTitleBar + 14 个 AppCollectionElement M · 组内间距 0</small>${collectionGroup("小游戏", "小游戏", 20)}${collectionGroup("默认", "应用", 30)}${collectionGroup("沉浸式", "应用深色", 40)}</div>`;
    const title = (label, sup) =>
      `<div class="list-demo-section-title"><strong>${label}</strong><span>${sup}</span></div>`;
    return `<div class="list-demo"><section class="list-demo-module"><header class="list-demo-module-heading"><span class="list-demo-module-kicker">ELEMENTS</span><strong>元素</strong><small>可独立复用的基础元素，每个元素单独查看。</small></header><div class="list-demo-grid"><article class="list-demo-card"><header><strong>SectionTitleBar</strong><small>大标题 / 小标题 × 无尾缀 / 仅 Icon / Icon + 文字</small></header>${sectionTitleBar}</article><article class="list-demo-card"><header><strong>ListItemAppPage Element</strong><small>首页常规 / 搜索结果 / Tag / 搜索中 · 80dp</small></header>${pageElementCard}</article></div></section><section class="list-demo-module"><header class="list-demo-module-heading"><span class="list-demo-module-kicker">VARIANTS &amp; STATES</span><strong>变体与状态</strong><small>同一元素的视觉变体和交互状态，按模块独立查看。</small></header><div class="list-demo-grid"><article class="list-demo-card"><header><strong>应用集页面 / 卡片</strong><small>AppCollectionElement · 应用 / 应用深色卡 / 小游戏 · M / S</small></header><div class="list-demo-collection-groups"><section><h3>应用</h3><div class="list-demo-collection-grid">${records
      .slice(0, 2)
      .map((record, index) =>
        collectionItem(record, index, "应用", index === 0 ? "m" : "s"),
      )
      .join(
        "",
      )}</div></section><section><h3>应用深色卡</h3><div class="list-demo-collection-grid">${records
      .slice(2, 4)
      .map((record, index) =>
        collectionItem(record, index + 2, "应用深色", index === 0 ? "m" : "s"),
      )
      .join(
        "",
      )}</div></section><section><h3>小游戏</h3><div class="list-demo-collection-grid">${records
      .slice(4, 6)
      .map((record, index) =>
        collectionItem(record, index + 4, "小游戏", index === 0 ? "m" : "s"),
      )
      .join(
        "",
      )}</div></section></div></article><article class="list-demo-card"><header><strong>应用列表的 3 个形态</strong><small>单文本 / 多文本 / 应用卡片</small></header>${title("应用列表", "全部应用")}<span class="list-demo-label">单文本</span>${item(records[0], 0, "single")}<span class="list-demo-label">多文本</span>${item(records[0], 0, "multi")}<span class="list-demo-label">应用卡片</span>${item(records[0], 0, "card")}</article><article class="list-demo-card"><header><strong>应用卡片列表</strong><small>卡片式应用入口</small></header><div class="list-demo-card-stack">${records
      .slice(0, 2)
      .map((record, index) => item(record, index, "card"))
      .join(
        "",
      )}</div></article><article class="list-demo-card"><header><strong>多文本列表组</strong><small>标题 + 一句话描述</small></header>${title("最近使用", "SupText")}<div class="list-demo-stack">${records.map((record, index) => item(record, index, "multi")).join("")}</div></article><article class="list-demo-card"><header><strong>单文本列表组</strong><small>仅展示应用名称</small></header>${title("更多应用", "SupText")}<div class="list-demo-stack">${records.map((record, index) => item(record, index, "single")).join("")}</div></article><article class="list-demo-card"><header><strong>Section Title / SupText</strong><small>独立子集元素</small></header>${title("Section Title", "SupText")}</article></div></section></div></div>`;
  }
  if (id === "bottom-navigation")
    return `<div class="bottom-navigation-demo"><div class="bottom-navigation-demo-stage" data-bottom-navigation-demo-stage></div></div>`;
  if (id === "bottom-action-bar")
     return `<div class="bottom-action-bar-demo"><div class="bottom-action-demo-controls"><span>点击按钮查看交互状态，切换布局变体</span><button data-bottom-action-demo-variant="one" class="active" type="button">数量=1</button><button data-bottom-action-demo-variant="two" type="button">数量=2</button><button data-bottom-action-demo-variant="primary" type="button">重点按钮</button><button data-bottom-action-demo-variant="special" type="button">特殊按钮</button></div><div class="bottom-action-demo-stage" data-bottom-action-demo-stage></div></div>`;
  if (id === "badge") {
    const values = [
      ["dot", "简单", ""],
      ["9", "单数", "9"],
      ["18", "双数", "18"],
      ["999", "3位数", "999"],
      ["9999", "4位数以上", "9999"],
      ["99+", "更多", "99+"],
    ];
    return `<div class="badge-demo"><div class="badge-demo-stage"><div class="badge-demo-grid">${values.map(([value, label, text]) => `<button class="badge-demo-item${value === "dot" ? " is-selected" : ""}" data-badge-demo-value="${value}" type="button"><span class="badge-demo-anchor"><span class="${value === "dot" ? "badge-demo-dot" : "badge-demo-count"}">${text}</span></span><small>${label}</small></button>`).join("")}</div></div></div>`;
  }
  if (id === "system") {
    return `<div class="system-demo"><section class="system-demo-section"><h2>Scrollbar</h2><p class="system-demo-note">独立 ScrollBar 组件。点击内容区域模拟触发滚动，滚动条会渐显。</p><div class="system-demo-scrollbar-layout"><button class="system-demo-scrollbar" data-system-demo-scroll="scrollbar" aria-pressed="false" type="button"><span class="system-demo-scrollbar-surface"></span><span class="system-demo-scrollbar-track"><i></i></span><strong>Scrollbar</strong><small>12 × 120</small></button><p class="system-demo-note">Default / Scrolled<br />颜色：ui-basic/line-3</p></div></section><section class="system-demo-section"><h2>ScrollOverlay</h2><p class="system-demo-note">每组左右铺满并随容器拉伸；渐变默认显示，颜色在 Figma 断点之间平滑过渡。</p><div class="system-demo-overlay-grid"><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / S</strong><small>96dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay s" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-s"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / M</strong><small>144dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay m" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-m"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / L</strong><small>200dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay l" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-l"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Bottom-to-Top</strong><small>96dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay bottom" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-bottom"></span></button></div></div></section></div>`;
  }
  if (id === "scrollbar")
    return `<div class="system-demo"><section class="system-demo-section"><h2>Scrollbar</h2><p class="system-demo-note">独立组件。点击内容区域模拟滚动，滚动条从隐藏状态渐显。</p><div class="system-demo-scrollbar-layout"><button class="system-demo-scrollbar" data-system-demo-scroll="scrollbar" aria-pressed="false" type="button"><span class="system-demo-scrollbar-surface"><span class="scroll-content-lines"></span></span><span class="system-demo-scrollbar-track"><i></i></span><strong>Scrollbar</strong><small>12 × 120</small></button><p class="system-demo-note">Default / Scrolled<br />颜色：ui-basic/line-3</p></div></section></div>`;
  if (id === "scroll-overlay")
    return `<div class="system-demo"><section class="system-demo-section"><h2>ScrollOverlay</h2><p class="system-demo-note">三段断点渐变，默认显示；点击任一遮罩模拟滚动触发。</p><div class="system-demo-overlay-grid"><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / S</strong><small>96dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay s" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-s"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / M</strong><small>144dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay m" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-m"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Top-to-Bottom / L</strong><small>200dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay l" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-l"></span></button></div><div class="system-demo-overlay-item"><div class="system-demo-overlay-caption"><strong>Bottom-to-Top</strong><small>96dp</small></div><button class="system-demo-overlay" data-system-demo-scroll="overlay bottom" aria-pressed="true" type="button"><span class="system-demo-overlay-fill system-demo-overlay-bottom"></span></button></div></div></section></div>`;
  if (id === "divider")
    return `<div class="system-demo"><section class="system-demo-section"><h2>Divider</h2><p class="system-demo-note">点击任一分隔线查看交互选中状态。</p><div class="system-demo-divider"><button class="system-demo-divider-row" data-system-divider-demo="row" type="button"><span>DividerInRow</span><i></i><span>内容区域</span></button><button class="system-demo-divider-block" data-system-divider-demo="block" type="button"><span>DividerBlockForString</span><i></i><span>附加信息</span></button></div></section></div>`;
  if (id === "empty-state")
     return `<div class="empty-demo"><div class="empty-demo-controls"><button data-empty-demo-mode="empty-no-button" class="active" type="button">Empty / 无按钮</button><button data-empty-demo-mode="empty-button" type="button">Empty / 有按钮</button><button data-empty-demo-mode="empty-illustration" type="button">Empty / 缺省图</button><button data-empty-demo-mode="loading" type="button">Loading</button><span class="empty-demo-layout-control" data-empty-demo-layout-control hidden><button data-empty-demo-layout="vertical" class="active" type="button">Vertical</button><button data-empty-demo-layout="horizontal" type="button">Horizontal</button></span></div><div class="empty-demo-stage"><div class="empty-demo-empty" data-empty-demo-panel="empty-no-button"><div class="empty-demo-copy"><strong>暂无文件</strong><span>需要补充说明的文案展示</span></div></div><div class="empty-demo-empty has-button" data-empty-demo-panel="empty-button" hidden><div class="empty-demo-copy"><strong>暂无文件</strong><span>需要补充说明的文案展示</span></div><button class="button button-m button-black empty-demo-action" data-empty-demo-action type="button">去发现</button></div><div class="empty-demo-empty has-button is-illustration" data-empty-demo-panel="empty-illustration" hidden><img class="empty-demo-art" src="../icons/figma/empty-state/empty-files.svg" alt="" /><div class="empty-demo-copy"><strong>当前没有下载任务</strong></div><button class="button button-m button-black empty-demo-action" data-empty-demo-action data-empty-demo-label="更多应用" type="button">更多应用</button></div><div class="empty-demo-loading" data-empty-demo-panel="loading" hidden>${fs.readFileSync(path.join(root, "icons/figma/empty-state/loading-ring.svg"), "utf8").replace("<svg ", '<svg class="empty-demo-spinner" data-empty-demo-spinner aria-hidden="true" ')}<span>Loading...</span></div></div></div>`;
  if (id === "pull-to-refresh")
    return `<div class="pull-demo"><div class="pull-demo-controls"><button data-pull-demo-state="pull-down" class="active" type="button">Pull down</button><button data-pull-demo-state="release" type="button">Release</button><button data-pull-demo-state="loading" type="button">Loading</button><button data-pull-demo-state="success" type="button">Success</button></div><div class="pull-demo-stage"><button class="pull-demo-state is-pull-down" data-pull-demo-preview type="button" aria-label="Pull down"></button></div></div>`;
  if (
    id === "tabs" ||
    id === "grid-tab" ||
    id === "tabs-text" ||
    id === "tabs-segmented" ||
    id === "tabs-chips"
  ) {
    /* Grid Tab 已并入 Tab：交互预览与基础元素都从 Tab 页的 Demo 取这一份本体。
       每个 Element 只放一张 Icon（默认 fill-opacity 0.9），按压态用 CSS 降透明度表达。 */
    const gridElement =
      '<button class="grid-tab-demo-element" data-grid-tab-demo-element type="button"><img src="../icons/figma/grid-tab/c46aa.svg" data-icon-source="icons/figma/grid-tab/c46aa.svg" alt="" /><span>功能名称</span></button>';
    const gridBar = (variant, count) =>
      '<div class="grid-tab-demo-bar" data-grid-tab-demo-bar="' + variant + '">' + Array.from({ length: count }, () => gridElement).join("") + "</div>";
    const gridTab = '<div class="grid-tab-demo"><div class="grid-tab-demo-bars">' + gridBar("phone", 5) + gridBar("pad", 5) + "</div></div>";
    if (id === "grid-tab") return gridTab;
    return `<div class="tabs-demo"><div class="tabs-demo-stage" data-tabs-demo-stage></div>${id === "tabs" ? gridTab : ""}</div>`;
  }
  if (id === "title-bar-secondary")
    return `<div class="titlebar-demo"><div class="titlebar-demo-stage" data-titlebar-demo-stage></div></div>`;
  if (id === "player") {
    const icon = (size) =>
      `../icons/figma/player/oic_player_triangle_right_fill_${size}.svg`;
    const button = (key, label, size, pressed, node) =>
      `<button class="player-demo-button ${size} ${pressed === "on" ? "is-pressed" : ""}" data-player-demo-variant="${key}" type="button" aria-label="${label}" aria-pressed="${pressed === "on"}"><img src="${icon(size)}" data-icon-source="icons/figma/player/oic_player_triangle_right_fill_${size}.svg" alt="" /></button>`;
    return `<div class="player-demo"><section class="player-demo-body"><div class="player-demo-grid">${button("off-s", "pressed=off · size=s", "s", "off", "1293:144632")}${button("on-s", "pressed=on · size=s", "s", "on", "1408:169499")}${button("off-m", "pressed=off · size=m", "m", "off", "1293:144629")}${button("on-m", "pressed=on · size=m", "m", "on", "1408:169501")}</div><div class="player-demo-selection" data-player-demo-selection><strong>pressed=off · size=m</strong><span>1293:144629</span></div></section></div>`;
  }
  if (id === "switch")
    return `<div class="switch-demo-preview"><div class="switch-demo-controls"><button data-switch-demo-disabled="false" class="active" type="button">默认</button><button data-switch-demo-disabled="true" type="button">禁用</button></div><div class="switch-demo-options"><button class="switch-demo-option active" data-switch-demo-value="on" type="button" role="switch" aria-checked="true"><span class="switch-demo-track is-on" data-switch-demo-track="on"><i></i></span><strong>ON</strong><small>default</small></button><button class="switch-demo-option" data-switch-demo-value="off" type="button" role="switch" aria-checked="false"><span class="switch-demo-track" data-switch-demo-track="off"><i></i></span><strong>OFF</strong><small>default</small></button></div></div>`;
  if (id === "checkbox") {
    const states = [
      ["default-unchecked", "默认 · 未选中", ""],
      ["disabled-unchecked", "禁用 · 未选中", ""],
      ["default-checked", "默认 · 选中", "check"],
      ["disabled-checked", "禁用 · 选中", "check"],
      ["default-indeterminate", "默认 · 不可选", "minus"],
      ["disabled-indeterminate", "禁用 · 不可选", "minus"],
    ];
    return `<div class="checkbox-demo"><div class="checkbox-demo-stage">${states.map(([state, label, icon]) => `<button class="checkbox-demo-control ${icon ? "is-active" : ""} ${state.includes("disabled") ? "is-disabled" : ""}" data-checkbox-demo-state="${state}" type="button" aria-label="${label}"><span class="checkbox-demo-box">${icon ? `<span class="checkbox-demo-icon ${icon}" aria-hidden="true"></span>` : ""}</span></button>`).join("")}</div><div class="checkbox-demo-label">未选中态为灰色圆形填充，中心不放置 Icon；选中 / 不可选才显示 Figma Icon</div></div>`;
  }
  if (id === "sidebar") {
    const specimen = (kind, caption) => {
      const labels = ["分类名称", "分类名称", "分类名称", "分类名称", "分类名称", "分类名称", "分类名称", "分类名称", "分类名称"];
      const bottoms = ["运动健康", "教育培训"];
      /* 默认选中顶部第 1 行；第一段白底从下一行开始，段首右上角圆。 */
      const row = (label, index) =>
        `<button class="sidebar-demo-item${index === 0 ? " sidebar-demo-primary active" : ""}${index > labels.length ? " sidebar-demo-secondary" : ""}${index === 1 ? " is-segment-start" : ""}" data-sidebar-item type="button" role="tab" aria-selected="${index === 0}"><span class="sidebar-demo-label">${label}</span></button>`;
      /* 整栏是一个滚动区域；末尾 tail 继续铺白到可用高度。 */
      return `<div class="sidebar-demo-column"><div class="sidebar-specimen sidebar-demo" data-sidebar-kind="${kind}" data-slot="sidebar"><div class="sidebar-demo-list" role="tablist" style="--sidebar-active-index: 0">${row("智能生成", 0)}${labels.map((label, index) => row(label, index + 1)).join("")}${bottoms.map((label, index) => row(label, labels.length + 1 + index)).join("")}<span class="sidebar-demo-tail" aria-hidden="true"></span><span class="sidebar-demo-selection" aria-hidden="true"></span></div></div><span class="sidebar-demo-caption">${caption}</span></div>`;
    };
    return `<div class="sidebar-demo-stage">${specimen("phone", "Phone · 88 × 656dp · 固定宽度")}${specimen("pad", "Pad · 屏宽 1/6 · 宿主分配宽度")}</div>`;
  }
  return `<div><strong>${escapeHtml(id)}</strong><p>Interactive component demo</p></div>`;
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ],
  );
}
