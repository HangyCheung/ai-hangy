#!/usr/bin/env node
/**
 * 字体字重门禁：扫描 Android / Web 源码，确认只剩 400 / 600 两档。
 *
 * 用法：
 *   node check-typography-weight.mjs --root ../Appstore5
 *   node check-typography-weight.mjs --root ../Appstore5 --baseline typography-legacy.json
 *   node check-typography-weight.mjs --root ../Appstore5 --write-baseline typography-legacy.json
 *   node check-typography-weight.mjs --root ../Appstore5 --expect-type-styles 36
 *
 * 硬失败：任何 500 / 700 / 800 字重、.Medium 样式、weight_medium、FONT_WEIGHT_MEDIUM。
 * 遗留基线：textStyle="bold" / "normal"、sans / sans-serif 游离字体族。
 *            提供 --baseline 后只允许数量下降，不允许新增。
 */
import fs from "node:fs";
import path from "node:path";

const args = process.argv.slice(2);
const getArg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? args[i + 1] : fallback;
};

const root = path.resolve(getArg("--root", process.cwd()));
const baselinePath = getArg("--baseline", "");
const writeBaselinePath = getArg("--write-baseline", "");
const expectTypeStyles = getArg("--expect-type-styles", "");

const extensions = new Set([
  ".xml", ".kt", ".java", ".css", ".scss", ".less",
  ".js", ".jsx", ".ts", ".tsx", ".html", ".htm", ".vue", ".svelte",
]);
const skipDirs = new Set([
  ".git", "node_modules", "build", "dist", "out", "output", "generated",
  ".gradle", ".idea", ".next", "coverage", "target", "_work",
]);

const hardRules = [
  { id: "textFontWeight500", re: /android:textFontWeight\s*=\s*["']500["']/g },
  { id: "styleTextFontWeight500", re: /<item\s+name\s*=\s*["']android:textFontWeight["']\s*>\s*500\s*</g },
  { id: "mediumStyleDef", re: /<style\s+name\s*=\s*["']Type\.[^"']*\.Medium["']/g },
  { id: "mediumStyleRef", re: /@style\/Type\.[A-Za-z0-9_.]*\.Medium\b/g },
  { id: "mediumStyleCodeRef", re: /\bType_[A-Za-z0-9_]*_Medium\b/g },
  { id: "weightMediumResource", re: /\bweight_medium\b/g },
  { id: "fontWeightMediumConstant", re: /\bFONT_WEIGHT_MEDIUM\b/g },
  { id: "cssFontWeight500", re: /font-weight\s*:\s*500\b/g },
  { id: "jsFontWeight500", re: /fontWeight\s*[:=]\s*["']?500\b/g },
  { id: "xmlFontWeight500", re: /fontWeight\s*=\s*["']500["']/g },
  { id: "weight700or800", re: /android:textFontWeight\s*=\s*["'](?:700|800)["']/g },
  { id: "styleTextFontWeight700or800", re: /<item\s+name\s*=\s*["']android:textFontWeight["']\s*>\s*(?:700|800)\s*</g },
];

const legacyRules = [
  { id: "textStyleBold", re: /android:textStyle\s*=\s*["']bold["']/g },
  { id: "textStyleNormal", re: /android:textStyle\s*=\s*["']normal["']/g },
  { id: "sansOutlier", re: /android:fontFamily\s*=\s*["']sans(?:-serif)?["']/g },
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".") continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (!skipDirs.has(entry.name)) walk(full, out);
    } else if (extensions.has(path.extname(entry.name).toLowerCase())) {
      out.push(full);
    }
  }
  return out;
}

function lineOf(text, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (text.charCodeAt(i) === 10) line += 1;
  return line;
}

function collect(files, rules) {
  const hits = [];
  for (const file of files) {
    let text;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    for (const rule of rules) {
      rule.re.lastIndex = 0;
      let match;
      while ((match = rule.re.exec(text)) !== null) {
        hits.push({
          rule: rule.id,
          file: path.relative(root, file),
          line: lineOf(text, match.index),
          text: match[0].trim(),
        });
        if (match[0].length === 0) rule.re.lastIndex += 1;
      }
    }
  }
  return hits;
}

if (!fs.existsSync(root)) {
  console.error("Root not found: " + root);
  process.exit(2);
}

const files = walk(root).sort();
const hardHits = collect(files, hardRules);
const legacyHits = collect(files, legacyRules);
const typeStyleNames = new Set();
for (const file of files) {
  if (path.extname(file).toLowerCase() !== ".xml") continue;
  const text = fs.readFileSync(file, "utf8");
  for (const match of text.matchAll(/<style\s+name\s*=\s*["'](Type\.[^"']+)["']/g)) {
    typeStyleNames.add(match[1]);
  }
}
const typeStyleCount = typeStyleNames.size;

const styleNameOf = (hit) => {
  const match = hit.text.match(/Type\.[A-Za-z0-9_.]+/) || hit.text.match(/weight_medium|FONT_WEIGHT_MEDIUM/);
  return match ? match[0] : hit.text;
};

const hardByRule = new Map();
for (const hit of hardHits) {
  const names = hardByRule.get(hit.rule) || new Map();
  const name = styleNameOf(hit);
  names.set(name, (names.get(name) || 0) + 1);
  hardByRule.set(hit.rule, names);
}

const summarize = (hits) => {
  const byRule = new Map();
  const byFile = {};
  for (const hit of hits) {
    byRule.set(hit.rule, (byRule.get(hit.rule) || 0) + 1);
    byFile[hit.rule] = byFile[hit.rule] || {};
    byFile[hit.rule][hit.file] = (byFile[hit.rule][hit.file] || 0) + 1;
  }
  return { total: hits.length, byRule, byFile };
};

const legacySummary = summarize(legacyHits);

if (writeBaselinePath) {
  const payload = {
    generatedAt: new Date().toISOString(),
    root,
    legacy: {
      total: legacySummary.total,
      byRule: Object.fromEntries(legacySummary.byRule),
      files: legacySummary.byFile,
    },
    typeStyles: typeStyleCount,
  };
  fs.writeFileSync(path.resolve(writeBaselinePath), JSON.stringify(payload, null, 2) + "\n");
  console.log("Baseline written: " + path.resolve(writeBaselinePath));
  console.log("legacy total: " + legacySummary.total + ", type styles: " + typeStyleCount);
  process.exit(0);
}

let failed = hardHits.length > 0;

console.log("Typography weight audit");
console.log("root: " + root);
console.log("files scanned: " + files.length);
console.log("Type styles: " + typeStyleCount + (expectTypeStyles ? " (expected " + expectTypeStyles + ")" : ""));

if (expectTypeStyles && Number(expectTypeStyles) !== typeStyleCount) {
  console.log("FAIL: Type style count is " + typeStyleCount + ", expected " + expectTypeStyles);
  failed = true;
}

if (hardHits.length) {
  console.log("\nHARD FAIL (" + hardHits.length + " occurrences):");
  for (const [rule, names] of hardByRule) {
    const total = [...names.values()].reduce((sum, n) => sum + n, 0);
    console.log("  " + rule + ": " + total + " occurrences / " + names.size + " names");
    for (const [name, count] of [...names].sort((a, b) => b[1] - a[1])) {
      console.log("    " + name + " ×" + count);
    }
  }
  const shown = hardHits.slice(0, 40);
  console.log("\n  first " + shown.length + " locations:");
  for (const hit of shown) {
    console.log("  [" + hit.rule + "] " + hit.file + ":" + hit.line + "  " + hit.text);
  }
  if (hardHits.length > shown.length) console.log("  ... " + (hardHits.length - shown.length) + " more");
} else {
  console.log("\nHARD PASS: no 500 / 700 / 800 weight, no .Medium style, no weight_medium.");
}

console.log("\nLegacy:");
for (const rule of legacyRules) {
  const count = legacySummary.byRule.get(rule.id) || 0;
  console.log("  " + rule.id + ": " + count);
}

if (baselinePath) {
  const baseline = JSON.parse(fs.readFileSync(path.resolve(baselinePath), "utf8"));
  const baseRules = baseline.legacy?.byRule || {};
  console.log("\nLegacy baseline comparison:");
  for (const rule of legacyRules) {
    const current = legacySummary.byRule.get(rule.id) || 0;
    const base = baseRules[rule.id] || 0;
    const delta = current - base;
    const label = delta > 0 ? "FAIL +" + delta : delta < 0 ? "OK " + delta : "OK";
    if (delta > 0) failed = true;
    console.log("  " + rule.id + ": " + current + " / baseline " + base + "  " + label);
  }
  const baseType = baseline.typeStyles;
  if (typeof baseType === "number" && typeStyleCount > baseType) {
    console.log("  typeStyles: " + typeStyleCount + " / baseline " + baseType + "  FAIL +" + (typeStyleCount - baseType));
    failed = true;
  }
}

console.log("\nRESULT: " + (failed ? "FAIL" : "PASS"));
process.exit(failed ? 1 : 0);

