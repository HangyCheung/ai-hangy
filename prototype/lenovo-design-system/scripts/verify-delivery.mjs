#!/usr/bin/env node
/*
 * 交付契约校验器
 *
 * 解决的不是「描述够不够详细」，而是「描述没有强制力」：
 * 研发侧 Agent 读到的是散文，改动的是共享工程，验收发生在走查之后。
 * 这里把规则落成可执行断言，用同一个工具在提交前拦住幻觉改动。
 *
 * 两种用法：
 *   1. 从交付包生成契约（设计侧，一次性）：
 *      node scripts/verify-delivery.mjs --from-package generated/packages/<id> \
 *        --write-contract generated/packages/<id>/guardrail.json
 *   2. 校验研发工程是否越界（研发侧，提交前每次必跑）：
 *      node scripts/verify-delivery.mjs --contract guardrail.json --project <工程目录>
 *
 * 校验四件事：
 *   A 引用闭合   只允许引用契约里登记的 color / dimen / style / string / drawable / layout
 *   B 定义闭合   res/values* 里不得出现契约外的新 token
 *   C 无字面量   layout / drawable 里不得出现 #RRGGBB 与 12dp 这类直接写死的值
 *   D 包内自洽   DELIVERY_MANIFEST.json 列出的文件必须存在，spec.json 变体必须可解析
 *
 * 退出码 0 = 通过；1 = 有违规；2 = 用法错误。
 */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";

const sha256 = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");

const RES_TYPES = [
  "color", "dimen", "style", "string", "drawable", "layout",
  "mipmap", "integer", "bool", "fraction", "font", "anim", "animator",
  "array", "attr", "plurals", "raw", "menu", "xml",
];
const DEF_TAG = { color: "color", dimen: "dimen", style: "style", string: "string", bool: "bool", integer: "integer", fraction: "fraction", array: "array", plurals: "plurals" };

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/* 逐行扫描，保证报错能指到行号；XML 都是生成器产出的规整单行/多行文本。 */
function linesOf(file) {
  return fs.readFileSync(file, "utf8").split(/\r?\n/);
}

function collectDefs(files) {
  const defs = Object.fromEntries(Object.keys(DEF_TAG).map((k) => [k, new Set()]));
  const fileDefs = {}; // name -> file（用于报错定位）
  for (const file of files) {
    const text = fs.readFileSync(file, "utf8");
    for (const [type, tag] of Object.entries(DEF_TAG)) {
      const re = new RegExp(`<${tag}\\b[^>]*\\bname="([^"]+)"`, "g");
      let m;
      while ((m = re.exec(text))) {
        defs[type].add(m[1]);
        fileDefs[`${type}/${m[1]}`] ??= file;
      }
    }
  }
  return { defs, fileDefs };
}

function collectFiles(dir, kind) {
  const found = new Set();
  for (const file of walk(dir)) {
    if (path.extname(file) !== ".xml") continue;
    const rel = path.relative(dir, file).split(path.sep);
    if (kind === "drawable" && rel[0].startsWith("drawable")) found.add(path.basename(file, ".xml"));
    /* color/ 下是 selector 形式的颜色资源，没有 <color name=…> 定义，只能按文件名收。 */
    if (kind === "color" && rel[0] === "color") found.add(path.basename(file, ".xml"));
    /* 本项目的组件布局放在 android/components/ 而非 android/layout/，两者都要收进来。 */
    if (kind === "layout" && (rel[0].startsWith("layout") || rel[0].startsWith("components"))) {
      found.add(path.basename(file, ".xml"));
    }
  }
  return found;
}

function buildContract(pkgDir, baseDir) {
  /* 定义层 = 包内所有非 layout / drawable 的 XML：tokens/code.xml 是平铺的资源文件，
   * android 下又有 values / base-colors / color / responsive 多种分层，统一按内容识别。 */
  const xmlFiles = walk(pkgDir).filter((f) => {
    if (!f.endsWith(".xml")) return false;
    const rel = path.relative(pkgDir, f).split(path.sep).join("/");
    return !/(^|\/)(layout|drawable)[^\/]*\//.test(rel);
  });
  /* 单包只装「该组件用到的 token」，页面级实现还需要完整基础变量。
   * 传 --base generated/android 时把基础层并进同一份契约。 */
  if (baseDir) {
    for (const f of walk(baseDir)) {
      if (!f.endsWith(".xml")) continue;
      const rel = path.relative(baseDir, f).split(path.sep).join("/");
      if (/(^|\/)(layout|drawable)[^\/]*\//.test(rel)) continue;
      xmlFiles.push(f);
    }
  }
  const { defs, fileDefs } = collectDefs(xmlFiles);
  const androidDir = path.join(pkgDir, "android");
  const specPath = path.join(pkgDir, "spec.json");
  const spec = fs.existsSync(specPath) ? JSON.parse(fs.readFileSync(specPath, "utf8")) : {};
  const contract = {
    package: spec.id || path.basename(pkgDir),
    name: spec.name || "",
    generatedFrom: path.relative(process.cwd(), pkgDir),
    tokens: Object.fromEntries(Object.entries(defs).map(([k, v]) => [k, [...v].sort()])),
    resources: {
      drawable: [...new Set([...collectFiles(androidDir, "drawable"), ...(baseDir ? collectFiles(baseDir, "drawable") : [])])].sort(),
      color: [...new Set([...collectFiles(androidDir, "color"), ...(baseDir ? collectFiles(baseDir, "color") : [])])].sort(),
      layout: [...new Set([...collectFiles(androidDir, "layout"), ...(baseDir ? collectFiles(baseDir, "layout") : [])])].sort(),
    },
    variants: (spec.variants || []).map((v) => ({ name: v.name, resource: v.resource })),
    rules: spec.rules || [],
  };
  return contract;
}

function isProjectResDir(dir) {
  return path.basename(dir).startsWith("res");
}

function findResRoot(projectDir) {
  const direct = path.join(projectDir, "res");
  if (fs.existsSync(direct)) return direct;
  const srcMain = path.join(projectDir, "app", "src", "main", "res");
  if (fs.existsSync(srcMain)) return srcMain;
  /* 交付包的资源根是 android/（内部再分 values / drawable / components 等）。 */
  const pkgAndroid = path.join(projectDir, "android");
  if (fs.existsSync(pkgAndroid)) return pkgAndroid;
  return null;
}

function listChangedFiles(projectDir, ref) {
  const run = (cmd, args) => {
    try {
      return execFileSync(cmd, args, { cwd: projectDir, encoding: "utf8" }).split("\n").filter(Boolean);
    } catch {
      return [];
    }
  };
  const tracked = run("git", ["diff", "--name-only", ref]);
  const untracked = run("git", ["ls-files", "--others", "--exclude-standard"]);
  return new Set([...tracked, ...untracked]);
}

function verifyProject(contract, projectDir, options = {}) {
  const errors = [];
  const warnings = [];
  const resRoot = findResRoot(projectDir);
  if (!resRoot) {
    return { errors: [{ file: projectDir, line: 0, message: "找不到 res/ 目录（支持 <project>/res 或 <project>/app/src/main/res）" }], warnings };
  }
  const allowed = new Set();
  for (const [type, names] of Object.entries(contract.tokens)) for (const n of names) allowed.add(`${type}/${n}`);
  for (const [type, names] of Object.entries(contract.resources || {})) for (const n of names) allowed.add(`${type}/${n}`);

  const defRe = new RegExp(`<(${Object.values(DEF_TAG).join("|")})\\b([^>]*)\\bname="([^"]+)"`, "g");
  const refRe = new RegExp(`@(${RES_TYPES.join("|")})/([A-Za-z0-9_.]+)`, "g");
  const hexRe = /#[0-9a-fA-F]{3,8}\b/;
  const dimLiteralRe = /(?:android:[a-zA-Z_]+|")\s*=\s*"\s*(-?\d+(?:\.\d+)?)(dp|dip|sp|px|pt)\s*"/;

  let files = walk(resRoot).filter((f) => f.endsWith(".xml"));
  if (options.changed) {
    files = files.filter((f) => options.changed.has(path.relative(projectDir, f).split(path.sep).join("/")));
  }
  for (const file of files) {
    const rel = path.relative(projectDir, file);
    const dirName = path.basename(path.dirname(file));
    const isValues = dirName.startsWith("values");
    const relInRes = path.relative(resRoot, file).split(path.sep).join("/");
    const inDrawable = /(^|\/)(drawable|mipmap)[^\/]*\//.test(relInRes);
    /* 布局类文件里不允许出现尺寸字面量；drawable 是矢量/形状资产，本身自带固有尺寸。 */
    const inLayout = /(^|\/)(layout|components)[^\/]*\//.test(relInRes);
    const lines = linesOf(file);
    lines.forEach((line, idx) => {
      const lineNo = idx + 1;
      // A 引用闭合
      for (const m of line.matchAll(refRe)) {
        const key = `${m[1]}/${m[2]}`;
        if (m[1] === "id" || m[1] === "attr") continue;
        if (!allowed.has(key)) {
          errors.push({
            file: rel, line: lineNo, col: (m.index || 0) + 1, code: "UNKNOWN_TOKEN",
            message: `引用了契约外的 @${key}`,
            fix: suggest(key, allowed),
          });
        }
      }
      // B 定义闭合
      if (isValues) {
        for (const m of line.matchAll(defRe)) {
          const type = Object.entries(DEF_TAG).find(([, tag]) => tag === m[1])?.[0];
          if (!type) continue;
          const name = m[3];
          if (!allowed.has(`${type}/${name}`)) {
            const entry = {
              file: rel, line: lineNo, col: (m.index || 0) + 1, code: "NEW_TOKEN",
              message: `新增了设计库没有的 ${type}：${name}`,
              fix: "删除该定义，改用 guardrail.json 中同语义的既有 token；确实缺 token 时回到设计侧登记，不得就地自造。",
            };
            /* 颜色与尺寸是硬违规；style 常被业务主题复用，降为提示，避免噪声淹没真问题。 */
            if (type === "color" || type === "dimen") errors.push(entry);
            else if (type === "style") warnings.push({ ...entry, code: "NEW_STYLE" });
          }
        }
      }
      // C 无字面量
      if (inLayout || inDrawable) {
        if (hexRe.test(line)) {
          errors.push({
            file: rel, line: lineNo, code: "HARDCODED_COLOR",
            message: `写死了颜色 ${line.match(hexRe)[0]}`,
            fix: "换成语义色 @color/ui_basic_* / @color/functional_*。",
          });
        }
      }
      if (inLayout) {
        const dim = line.match(dimLiteralRe);
        if (dim) {
          errors.push({
            file: rel, line: lineNo, code: "HARDCODED_DIMEN",
            message: `写死了尺寸 ${dim[1]}${dim[2]}`,
            fix: "换成 @dimen/<契约内 token>；档位差异用 values-w600dp 覆盖同名 token。",
          });
        }
      }
    });
  }
  return { errors, warnings, resRoot: path.relative(projectDir, resRoot) };
}

/* 冻结公共层：设计侧给共享组件文件算一份指纹，研发侧任何改动都会在这里暴露。
 * 这是「不要改公共组件」从叮嘱变成硬约束的那一步。 */
function verifyFrozen(frozenPath, projectDir) {
  const errors = [];
  const frozen = JSON.parse(fs.readFileSync(frozenPath, "utf8"));
  const files = frozen.files || frozen;
  if (!Object.keys(files).length) {
    return [{ file: frozenPath, line: 0, code: "FROZEN_EMPTY", message: "公共层基线是空的，冻结没有生效" }];
  }
  /* 基线记录的是相对「冻结根」的路径；冻结根一并写进 baseline，校验时按工程根回接。 */
  const frozenRoot = frozen.root && fs.existsSync(path.join(projectDir, frozen.root)) ? frozen.root : "";
  for (const [rel, expected] of Object.entries(files)) {
    const display = frozenRoot ? `${frozenRoot}/${rel}` : rel;
    const full = path.join(projectDir, frozenRoot, rel);
    if (!fs.existsSync(full)) {
      errors.push({ file: display, line: 0, code: "FROZEN_MISSING", message: "公共层文件被删除或移动" });
      continue;
    }
    const actual = sha256(full);
    if (actual !== expected) {
      errors.push({
        file: display, line: 0, code: "FROZEN_CHANGED",
        message: "公共组件 / 公共 token 被修改（基线指纹不一致）",
        fix: "回退该文件；本模块的能力缺口走设计侧变更单，不在分支里直接改公共层。",
      });
    }
  }
  return errors;
}

function writeFrozen(dir, outPath, patterns, root) {
  const files = {};
  const rootName = path.basename(dir);
  const all = walk(dir).filter((f) => /\.(xml|js|jsx|css|kt|java)$/.test(f));
  for (const file of all) {
    const rel = path.relative(dir, file).split(path.sep).join("/");
    if (patterns.length && !patterns.some((p) => rel.startsWith(p) || `${rootName}/${rel}`.startsWith(p))) continue;
    files[rel] = sha256(file);
  }
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, `${JSON.stringify({ root: root ?? "", generatedFrom: path.basename(dir), files }, null, 2)}\n`);
  return Object.keys(files).length;
}

/* 给研发侧 Agent 读的短契约：只放边界、命令和失败处理。
 * 长规则留在 docs/，这里保证「读三段就知道什么不能碰」。 */
function agentContractMarkdown(contract) {
  const counts = Object.fromEntries(Object.entries(contract.tokens).map(([k, v]) => [k, v.length]));
  return [
    `# 实现契约 · ${contract.name || contract.package}`,
    "",
    `package: \`${contract.package}\``,
    "",
    "## 边界",
    "",
    "本任务只实现这一个模块。可以新增的只有本模块自己的 layout / drawable / style 引用；",
    "公共组件、公共 token、公共样式一律只读。",
    "",
    "- 颜色、尺寸、圆角、字重、字体只能引用 `guardrail.json` 里登记的资源，不得新增同名或近义 token。",
    "- `guardrail.json` 配套的 `baseline.json` 是公共层指纹，任何一个字节变化都视为越界。",
    "- layout / drawable 里不得出现 `#RRGGBB`、`12dp`、`12sp` 这类字面量。",
    "- 变体数量、组件结构、文案槽位与 `spec.json` 一致，不得增删。",
    "",
    `可用资源：颜色 ${counts.color || 0} / 尺寸 ${counts.dimen || 0} / 样式 ${counts.style || 0} / 字体 ${counts.string || 0}。完整清单见 \`guardrail.json\`。`,
    "",
    "## 提交前必须通过",
    "",
    "```bash",
    "node verify/verify.mjs --contract verify/guardrail.json --project . --frozen verify/baseline.json --changed-since HEAD",
    "```",
    "",
    "`--changed-since HEAD` 只检查本次改动，存量文件不重复计入。CI 里把 `HEAD` 换成 `origin/main`。",
    "退出码非 0 就是没做完。输出里的 `file:line` 是必须修的位置，`修复：` 给出替代方案。",
    "",
    "## 失败时怎么做",
    "",
    "1. `UNKNOWN_TOKEN` / `NEW_TOKEN`：换成输出里推荐的既有 token。确实没有同语义 token，停下来报设计侧登记，不要就地自造。",
    "2. `FROZEN_CHANGED`：`git checkout` 回退该公共文件。需要改公共组件时，写成变更单交回设计侧。",
    "3. `HARDCODED_COLOR` / `HARDCODED_DIMEN`：换成对应的 `@color/*`、`@dimen/*`。",
    "4. 不要修改 `verify/` 下的任何文件，也不要给校验器加白名单来让检查通过。",
    "",
  ].join("\n");
}

function suggest(key, allowed) {
  const [type, name] = key.split("/");
  const pool = [...allowed]
    .filter((x) => x.startsWith(`${type}/`))
    .map((x) => x.slice(type.length + 1));
  const scored = pool
    .map((cand) => [cand, similarity(name.toLowerCase(), cand.toLowerCase())])
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .filter(([, s]) => s > 0.35);
  if (!pool.length) return `契约里没有 ${type} 类型可用，请回到设计侧确认。`;
  if (!scored.length) return `契约内 ${type} 共 ${pool.length} 个（如 ${pool.slice(0, 3).map((c) => `@${type}/${c}`).join("、")}）；该名称是新增语义，必须回到设计侧登记。`;
  return `最接近的既有 token：${scored.map(([c]) => `@${type}/${c}`).join("、")}`;
}

function similarity(a, b) {
  if (a === b) return 1;
  const grams = (s) => new Set([...s].map((c, i) => s.slice(i, i + 2)).filter((g) => g.length === 2));
  const ga = grams(a); const gb = grams(b);
  if (!ga.size || !gb.size) return 0;
  let hit = 0;
  for (const g of ga) if (gb.has(g)) hit += 1;
  return (2 * hit) / (ga.size + gb.size);
}

function verifyPackage(pkgDir) {
  const errors = [];
  const manifestPath = path.join(pkgDir, "DELIVERY_MANIFEST.json");
  if (!fs.existsSync(manifestPath)) {
    errors.push({ file: "DELIVERY_MANIFEST.json", line: 0, code: "MISSING_MANIFEST", message: "缺少 DELIVERY_MANIFEST.json" });
  } else {
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
    for (const entry of manifest.files || []) {
      const p = path.join(pkgDir, entry);
      if (!fs.existsSync(p)) errors.push({ file: entry, line: 0, code: "MISSING_FILE", message: `清单登记的文件不存在：${entry}` });
    }
  }
  const specPath = path.join(pkgDir, "spec.json");
  if (fs.existsSync(specPath)) {
    const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
    for (const variant of spec.variants || []) {
      const ref = String(variant.resource || "");
      if (ref.startsWith("@layout/")) {
        const name = ref.slice("@layout/".length);
        const hits = walk(pkgDir).filter((f) => path.basename(f) === `${name}.xml`);
        if (!hits.length) errors.push({ file: "spec.json", line: 0, code: "MISSING_VARIANT_RES", message: `变体 ${variant.name} 指向的 ${ref} 在包内不存在` });
      }
    }
  }
  return { errors };
}

function printResult(result, json) {
  if (json) {
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    return;
  }
  if (result.contract) {
    process.stdout.write(`契约已写入 ${result.contract}\n`);
    process.stdout.write(`  包：${result.package}  颜色 ${result.counts.color} / 尺寸 ${result.counts.dimen} / 样式 ${result.counts.style}\n`);
  }
  if (!result.errors?.length) {
    process.stdout.write(`通过：0 处违规${result.warnings?.length ? `，${result.warnings.length} 条提示` : ""}\n`);
    return;
  }
  const byCode = result.errors.reduce((acc, e) => { (acc[e.code] ||= []).push(e); return acc; }, {});
  for (const [code, list] of Object.entries(byCode)) {
    process.stdout.write(`\n[${code}] ${list.length} 处\n`);
    for (const e of list.slice(0, 40)) {
      const loc = e.line ? `${e.file}:${e.line}${e.col ? `:${e.col}` : ""}` : e.file;
      process.stdout.write(`  ${loc}  ${e.message}\n`);
      if (e.fix) process.stdout.write(`    修复：${e.fix}\n`);
    }
    if (list.length > 40) process.stdout.write(`  …另有 ${list.length - 40} 处\n`);
  }
  process.stdout.write(`\n共 ${result.errors.length} 处违规。提交前必须清零。\n`);
}

const args = process.argv.slice(2);
const arg = (name) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : undefined;
};
const json = args.includes("--json");

if (args.includes("--help") || !args.length) {
  process.stdout.write(
    [
      "用法：",
      "  设计侧生成契约：node scripts/verify-delivery.mjs --from-package <包目录> --write-contract <输出路径>",
      "                   可加 --base generated/android 并入完整基础变量层",
      "                   可加 --write-agent-contract <AGENT_CONTRACT.md 路径> 生成给研发 Agent 的短契约",
      "  研发侧校验工程：node scripts/verify-delivery.mjs --contract <guardrail.json> --project <工程目录>",
      "  冻结公共层：    node scripts/verify-delivery.mjs --write-frozen <公共层目录> --out <baseline.json> [--only res/values]",
      "  校验交付包自洽：node scripts/verify-delivery.mjs --check-package <包目录>",
      "",
    ].join("\n"),
  );
  process.exit(args.length ? 0 : 2);
}

const pkgDir = arg("from-package") || arg("check-package");
if (pkgDir && !fs.existsSync(pkgDir)) {
  process.stderr.write(`目录不存在：${pkgDir}\n`);
  process.exit(2);
}

if (arg("write-frozen")) {
  const dir = arg("write-frozen");
  const out = arg("out") || path.join(dir, "baseline.json");
  const onlyStart = args.indexOf("--only");
  const only = onlyStart >= 0
    ? args.slice(onlyStart + 1).filter((a) => !a.startsWith("--"))
    : [];
  const count = writeFrozen(dir, out, only, arg("root"));
  process.stdout.write(`已冻结 ${count} 个文件 -> ${out}\n`);
  process.exit(0);
}

if (arg("from-package")) {
  const base = arg("base");
  if (base && !fs.existsSync(base)) {
    process.stderr.write(`基础层目录不存在：${base}\n`);
    process.exit(2);
  }
  const contract = buildContract(pkgDir, base);
  const mdOut = arg("write-agent-contract");
  if (mdOut) {
    fs.mkdirSync(path.dirname(mdOut), { recursive: true });
    fs.writeFileSync(mdOut, agentContractMarkdown(contract));
    process.stdout.write(`契约说明已写入 ${mdOut}\n`);
  }
  const out = arg("write-contract");
  if (out) {
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, `${JSON.stringify(contract, null, 2)}\n`);
    printResult({
      contract: out, package: contract.package,
      counts: { color: contract.tokens.color.length, dimen: contract.tokens.dimen.length, style: contract.tokens.style.length },
    }, json);
  } else {
    process.stdout.write(`${JSON.stringify(contract, null, 2)}\n`);
  }
  process.exit(0);
}

if (arg("check-package")) {
  const result = verifyPackage(pkgDir);
  printResult(result, json);
  process.exit(result.errors.length ? 1 : 0);
}

const contractPath = arg("contract");
const projectDir = arg("project");
if (!contractPath || !projectDir) {
  process.stderr.write("缺少 --contract 或 --project\n");
  process.exit(2);
}
if (!fs.existsSync(contractPath)) {
  process.stderr.write(`契约不存在：${contractPath}\n`);
  process.exit(2);
}
const contract = JSON.parse(fs.readFileSync(contractPath, "utf8"));
const sinceRef = arg("changed-since");
const result = verifyProject(contract, projectDir, {
  changed: sinceRef ? listChangedFiles(projectDir, sinceRef) : undefined,
});
const frozenPath = arg("frozen");
if (frozenPath) result.errors.push(...verifyFrozen(frozenPath, projectDir));
result.package = contract.package;
printResult(result, json);
process.exit(result.errors.length ? 1 : 0);
