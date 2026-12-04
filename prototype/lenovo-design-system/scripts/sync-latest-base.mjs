import fs from "node:fs";
import path from "node:path";

const scriptDir = path.dirname(decodeURIComponent(new URL(import.meta.url).pathname));
const repoRoot = path.resolve(scriptDir, "../../..");
const sourceDir = path.join(repoRoot, "tokens", "variables");
const baseFile = path.join(sourceDir, "android-base-variables.xml");
const componentFile = path.join(sourceDir, "android-component-variables.xml");
const desktopDir = "/Users/hangy/Desktop";
const inputDir = path.join(sourceDir, "latest");

const inputFiles = [
  ["font", path.join(inputDir, "font.xml")],
  ["height_radius", path.join(inputDir, "height_radius.xml")],
  ["responsive_tokens", path.join(inputDir, "responsive_tokens.xml")],
  ["responsive", path.join(inputDir, "responsive.xml")],
  ["sizing", path.join(inputDir, "sizing.xml")],
  ["spacing", path.join(inputDir, "spacing.xml")],
  ["token_primitives", path.join(inputDir, "token_primitives.xml")],
  ["width", path.join(inputDir, "width.xml")]
];
const colorInputFiles = [
  ["light", path.join(inputDir, "light-colors.xml")],
  ["dark", path.join(inputDir, "dark-colors.xml")]
];

const current = fs.readFileSync(baseFile, "utf8");
const colorSection = buildColorSection(colorInputFiles);
const existingComponentXml = current.includes("<!-- Component implementation resources -->")
  ? current.match(/\s*<!-- Component implementation resources -->[\s\S]*?(?=\s*<!-- Typography styles)/)?.[0]?.trim()
  : fs.existsSync(componentFile) ? fs.readFileSync(componentFile, "utf8").replace(/^<resources>|<\/resources>\s*$/g, "").trim() : "";
const existingStyles = current.match(/\s*<!-- Typography styles[\s\S]*?<\/resources>/)?.[0]?.replace(/^\s*<!-- Typography styles[^\n]*\n/, "").replace(/<\/resources>\s*$/, "").trim()
  || (fs.existsSync(componentFile) ? [...fs.readFileSync(componentFile, "utf8").matchAll(/\s*<style\s+name="[^"]+">[\s\S]*?<\/style>/g)].map((match) => match[0].trim()).join("\n") : "");

const resources = new Map();
for (const [name, filename] of inputFiles) {
  const xml = fs.readFileSync(filename, "utf8");
  fs.writeFileSync(path.join(desktopDir, `${name}.xml`), xml);
  for (const match of xml.matchAll(/<(string|dimen|integer)\s+name="([^"]+)">(.*?)<\/\1>/g)) {
    const [, kind, resourceName, value] = match;
    if (!resources.has(resourceName)) resources.set(resourceName, { kind, value, source: name });
  }
}

function buildColorSection(files) {
  const lines = [
    "    <!-- Colors use the exact light-colors.xml / dark-colors.xml values. -->",
    "    <!-- Android resource names add _light / _dark so both modes remain traceable. -->"
  ];
  for (const [mode, filename] of files) {
    const xml = fs.readFileSync(filename, "utf8");
    lines.push(`    <!-- ${mode} color variables -->`);
    for (const [, name, value] of xml.matchAll(/<color\s+name="([^"]+)">([^<]+)<\/color>/g)) {
      lines.push(`    <color name="${name}_${mode}">${value}</color>`);
    }
  }
  return lines.join("\n");
}

const componentResources = [
  ["string", "button_icon", "Button icon"],
  ["dimen", "mw_button_icon_text_s", "67dp"],
  ["dimen", "mw_button_icon_text_m", "87dp"],
  ["dimen", "mw_button_l", "150dp"],
  ["dimen", "width_button_link_s", "86dp"],
  ["dimen", "width_button_link_s_chevron", "98dp"],
  ["dimen", "width_button_link_m", "97dp"],
  ["dimen", "width_button_link_m_chevron", "111dp"],
  ["dimen", "width_button_progress", "320dp"],
  ["dimen", "height_button_progress", "48dp"],
  ["dimen", "badge_dot_size", "8dp"],
  ["dimen", "badge_height", "18dp"],
  ["dimen", "badge_min_width", "16dp"],
  ["dimen", "badge_width_single", "18dp"],
  ["dimen", "badge_width_double", "22dp"],
  ["dimen", "badge_width_wide", "29dp"],
  ["dimen", "badge_width_more", "21dp"]
];
for (const [kind, name, value] of componentResources) resources.set(name, { kind, value, source: "component" });

const styles = [...existingStyles.matchAll(/\s*<style\s+name="[^"]+">[\s\S]*?<\/style>/g)].map((match) => match[0].trim());
const section = (title, entries) => [
  `    <!-- ${title} -->`,
  ...entries.map(({ kind, name, value }) => `    <${kind} name="${name}">${value}</${kind}>`)
].join("\n");

const bySource = (source) => [...resources.entries()]
  .filter(([, resource]) => resource.source === source)
  .map(([name, resource]) => ({ ...resource, name }));

const output = [
  '<?xml version="1.0" encoding="utf-8"?>',
  "<resources>",
  colorSection,
  section("Latest font variables: font.xml", bySource("font")),
  section("Latest height and radius variables: height_radius.xml", bySource("height_radius")),
  section("Latest sizing variables: sizing.xml", bySource("sizing")),
  section("Latest spacing variables: spacing.xml", bySource("spacing")),
  section("Latest token primitives: token_primitives.xml", bySource("token_primitives")),
  section("Latest width variables: width.xml", bySource("width")),
  section("Latest responsive variables: responsive_tokens.xml", bySource("responsive_tokens")),
  "</resources>",
  ""
].join("\n");

fs.writeFileSync(baseFile, output);
fs.writeFileSync(componentFile, [
  '<?xml version="1.0" encoding="utf-8"?>',
  "<resources>",
  existingComponentXml.replace(/^\s*<!-- Component implementation resources -->\s*/, "").trim(),
  "    <!-- Typography styles are Android delivery styles built from the latest font resources. -->",
  ...styles,
  "</resources>",
  ""
].join("\n"));
console.log(`Synced ${resources.size} non-color resources and ${styles.length} Android styles; exported XML files to ${desktopDir}.`);
