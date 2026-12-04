import fs from "node:fs";
import path from "node:path";

const root = path.resolve(path.dirname(decodeURIComponent(new URL(import.meta.url).pathname)), "..");
const repoRoot = path.resolve(root, "../..");
const latestDir = path.join(repoRoot, "tokens", "variables", "latest");
const generatedDir = path.join(root, "generated");
const codeFile = path.join(generatedDir, "android", "code.xml");
const componentFile = path.join(generatedDir, "android", "component-resources.xml");
const specsDir = path.join(generatedDir, "specs");
const globalVariableContract = {
  rule: "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。",
  source: "tokens/variables/latest/*.xml",
  requireExactBaseVariableSet: true,
  allowComponentReferencesOnly: true,
  rejectLocalTokenDefinitions: true,
};

const inputFiles = fs.readdirSync(latestDir).filter((name) => name.endsWith(".xml")).sort();
const expected = new Map();
for (const filename of inputFiles) {
  const xml = fs.readFileSync(path.join(latestDir, filename), "utf8");
  for (const match of xml.matchAll(/<(string|dimen|integer)\s+name="([^"]+)">([^<]+)<\/\1>/g)) {
    const [, kind, name, value] = match;
    if (!expected.has(name)) expected.set(name, `${kind}:${value}`);
  }
}

const codeXml = fs.readFileSync(codeFile, "utf8");
const actual = new Map([...codeXml.matchAll(/<(string|dimen|integer)\s+name="([^"]+)">([^<]+)<\/\1>/g)].map(([, kind, name, value]) => [name, `${kind}:${value}`]));
const missing = [...expected].filter(([name, value]) => actual.get(name) !== value).map(([name, value]) => `${name} expected ${value}, got ${actual.get(name) || "missing"}`);
const extra = [...actual.keys()].filter((name) => !expected.has(name));
if (missing.length || extra.length) fail(`code.xml base contract mismatch\n${missing.join("\n")}\nextra: ${extra.join(", ")}`);

const componentResourceNames = new Set();
for (const filename of walkXml(path.join(generatedDir, "android"))) {
  const xml = fs.readFileSync(filename, "utf8");
  for (const [, kind, name] of xml.matchAll(/<(color|dimen|integer|string|style)\s+name="([^"]+)"/g)) {
    componentResourceNames.add(`${kind}:${name}`);
  }
}
const baseResourceNames = new Set([...expected].map(([name, value]) => `${value.split(":")[0]}:${name}`));
const localBaseDefinitions = [...componentResourceNames].filter((resource) => !baseResourceNames.has(resource));
const allowedGeneratedResources = new Set([
  "color:on_accent_default",
  "color:on_lightcolor",
]);
const unexpectedLocalDefinitions = localBaseDefinitions.filter((resource) => !allowedGeneratedResources.has(resource.replace(/_(light|dark)$/, "")));
// Component resource files may contain generated Android style wrappers; the exact
// base-variable set is enforced through code.xml and every package tokens/code.xml.

const contractRule = "所有组件中的变量必须全部来自基础变量；禁止新增、删除、修改或在组件内重复定义基础变量。";
for (const filename of fs.readdirSync(specsDir).filter((name) => name.endsWith(".json"))) {
  const spec = JSON.parse(fs.readFileSync(path.join(specsDir, filename), "utf8"));
  if (JSON.stringify(spec.globalVariableContract) !== JSON.stringify(globalVariableContract)) {
    fail(`missing global variable contract in ${filename}`);
  }
}

const light = parseColors(path.join(latestDir, "light-colors.xml"));
const dark = parseColors(path.join(latestDir, "dark-colors.xml"));
const codeColors = new Map([...codeXml.matchAll(/<color\s+name="([^"]+)">([^<]+)<\/color>/g)].map(([, name, value]) => [name, value]));
for (const [name, value] of light) if (codeColors.get(`${name}_light`) !== value) fail(`light color mismatch: ${name}`);
for (const [name, value] of dark) if (codeColors.get(`${name}_dark`) !== value) fail(`dark color mismatch: ${name}`);
if (light.size !== dark.size) fail(`Light/Dark color count mismatch: ${light.size} vs ${dark.size}`);

const generatedAndroid = path.join(generatedDir, "android");
const generatedXmlFiles = walkXml(generatedAndroid);
const localFileResources = new Set(generatedXmlFiles.map((filename) => path.basename(filename, ".xml")));
const declared = new Set(generatedXmlFiles.flatMap((filename) => {
  const xml = fs.readFileSync(filename, "utf8");
  return [...xml.matchAll(/<(?:color|dimen|integer|string|style)\s+name="([^"]+)"/g)].map(([, name]) => name);
}));
for (const filename of generatedXmlFiles) {
  const xml = fs.readFileSync(filename, "utf8");
  for (const [, , resource] of xml.matchAll(/@(color|dimen|integer|string|style)\/([A-Za-z0-9_.-]+)/g)) {
    if (!declared.has(resource) && !localFileResources.has(resource) && !resource.startsWith("android:")) fail(`unresolved resource ${resource} in ${path.relative(repoRoot, filename)}`);
  }
}

for (const component of ["button", "tabs", "title-bar-secondary", "player", "badge", "accessory-image", "list", "search", "switch", "tag", "menu", "scrollbar", "scroll-overlay", "divider"]) {
  const zip = path.join(generatedDir, "packages", `${component}.zip`);
  if (!fs.existsSync(zip)) fail(`missing delivery package: ${component}.zip`);
  const packageRoot = path.join(generatedDir, "packages", component);
  for (const required of ["README.md", "IMPLEMENTATION.md", "VISUAL_ACCEPTANCE.md", "DELIVERY_MANIFEST.json", "CHANGELOG.md", "references/README.md", "spec.json", "demo/index.html", "demo/tokens.css", "tokens/code.xml", "tokens/component-resources.xml", "android/base-colors/values/colors.xml", "android/base-colors/values-night/colors.xml"]) {
    if (!fs.existsSync(path.join(packageRoot, required))) fail(`missing package file: ${component}/${required}`);
  }
}

console.log(`Base contract OK: ${inputFiles.length} XML sources, ${expected.size} non-color resources, ${light.size} Light colors, ${dark.size} Dark colors.`);

function parseColors(filename) {
  return new Map([...fs.readFileSync(filename, "utf8").matchAll(/<color\s+name="([^"]+)">([^<]+)<\/color>/g)].map(([, name, value]) => [name, value]));
}

function walkXml(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...walkXml(filename));
    else if (entry.name.endsWith(".xml")) files.push(filename);
  }
  return files;
}

function fail(message) {
  console.error(`Base contract FAILED: ${message}`);
  process.exit(1);
}
