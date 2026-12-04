#!/usr/bin/env node
/**
 * 从 Figma「Demo Preview」画布的节点树（figma_get_metadata 的 XML）导出每个画板的真实结构。
 *
 * 为什么要有这个脚本：
 *   真机预览的屏结构以前靠人眼看截图、手抄近似结构，一屏一屏写，慢且不准。
 *   这里把「Figma 节点树 → 每个画板的有序内容块 + 用到的组件实例」变成一次机器提取，
 *   之后屏结构由提取结果驱动，Figma 改了重跑一次即可同步。
 *
 * 用法：
 *   node scripts/figma/extract-demo-structure.mjs <节点树.xml> [输出.json]
 *   node scripts/figma/extract-demo-structure.mjs <节点树.xml> --tree <画板名> [最大深度]
 *
 * 输出（默认模式）：
 *   {
 *     canvas, summary,
 *     frames: [{ name, id, width, height, kind, blocks, instances }]
 *   }
 *   blocks   画板第一层内容块，按 y 自上而下，含尺寸与「块内第一个组件实例名」；
 *   instances 该画板内全部实例按名字计数 —— 这一屏真实用到哪些设计系统组件。
 */

import { readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/* 节点树用缩进表达层级，行形如：
 *   <frame id="1:2" name="欢迎页" x="0" y="0" width="360" height="782">
 * 属性值里的引号由 Figma 转义为 &quot;，按 " 切分是安全的。 */
export const parseTree = (source) => {
  const nodes = [];
  for (const raw of source.split("\n")) {
    const line = raw.replace(/\s+$/, "");
    if (!line) continue;
    const head = line.match(/^(\s*)<([a-zA-Z][\w-]*)\s(.*?)(\/?)>$/);
    if (!head) continue;
    const [, indent, tag, attrText, selfClose] = head;
    const attrs = {};
    for (const m of attrText.matchAll(/([\w-]+)="([^"]*)"/g)) attrs[m[1]] = m[2];
    nodes.push({
      indent: indent.length,
      tag,
      selfClose: selfClose === "/",
      id: attrs.id || "",
      name: attrs.name || "",
      x: Number(attrs.x ?? 0),
      y: Number(attrs.y ?? 0),
      width: Number(attrs.width ?? 0),
      height: Number(attrs.height ?? 0),
      depth: 0,
      children: [],
    });
  }
  const roots = [];
  const stack = [];
  for (const node of nodes) {
    while (stack.length && stack[stack.length - 1].indent >= node.indent) stack.pop();
    node.depth = stack.length;
    if (stack.length) stack[stack.length - 1].children.push(node);
    else roots.push(node);
    stack.push(node);
  }
  return roots;
};

export const walk = (node, visit) => {
  visit(node);
  for (const child of node.children) walk(child, visit);
};

const kindOf = (frame) => (frame.width <= 480 ? "phone" : "pad");

export const label = (node) => String(node.name || "?").trim();

/* 画板内所有实例节点按名字计数：这是「这一屏真实用了哪些设计系统组件」的唯一依据。 */
const collectInstances = (frame) => {
  const counts = {};
  walk(frame, (node) => {
    if (node.tag !== "instance") return;
    const name = label(node);
    counts[name] = (counts[name] || 0) + 1;
  });
  return counts;
};

/* 内容块拼的是哪个组件：块自身是实例就用块名，否则取块内第一个实例的名字。 */
const componentOf = (block) => {
  if (block.tag === "instance") return label(block);
  let found = null;
  walk(block, (node) => {
    if (found || node.tag !== "instance") return;
    found = label(node);
  });
  return found;
};

const countInstances = (block) => {
  let n = 0;
  walk(block, (node) => {
    if (node.tag === "instance") n += 1;
  });
  return n;
};

const buildFrames = (canvas) => canvas.children
  .filter((node) => node.tag === "frame")
  .map((frame) => {
    return {
      name: label(frame),
      id: frame.id,
      width: frame.width,
      height: frame.height,
      kind: kindOf(frame),
      blocks: frame.children
        .slice()
        .sort((a, b) => a.y - b.y)
        .map((block) => ({
          name: label(block),
          id: block.id,
          type: block.tag,
          x: block.x,
          y: block.y,
          width: block.width,
          height: block.height,
          component: componentOf(block),
          instanceCount: countInstances(block),
        })),
      instances: collectInstances(frame),
    };
  });

/* ---- 段落层：把画板拆成「自上而下的一串段落」 ----
 * 设计稿里一个画板的最外层常常是「整屏滚动容器」，真正的段落是它的直接子节点；
 * 有些画板又会把内容拆成两个并排的容器（设置页的大列表 + 多文本列表组），
 * 所以规则是「先滤掉机身与浮层，再把剩下的容器的直接子节点当段落」。 */

/* 机身、浮层、装饰：这些不是内容段落，不该进屏数据。 */
const CHROME = [
  /^顶部(\/|$)/, /^顶部下载/, /^P-BottomNavigationBar$/, /^BottomActionBarNormal$/,
  /^Status Bar$/, /^Home Indicator$/, /^ScrollOverlay/, /^Rectangle \d+$/, /^space$/,
  /^footer$/, /^Sheet$/, /^keyboard$/, /^pad_keyboard$/, /^汽车之家/, /^\./,
];

const isChrome = (node) => CHROME.some((pattern) => pattern.test(label(node)));

/* 装饰节点：1×1 之类的小图片、纯分隔线，没有内容。 */
const isDecoration = (node) => (
  (node.width <= 24 && node.height <= 24 && node.tag !== "instance") ||
  Math.max(node.width, node.height) <= 8
);

export const instanceTally = (node) => {
  const counts = {};
  walk(node, (item) => {
    if (item.tag !== "instance") return;
    const name = label(item);
    counts[name] = (counts[name] || 0) + 1;
  });
  return counts;
};

const topInstances = (counts, limit = 4) => Object.entries(counts)
  .sort((a, b) => b[1] - a[1])
  .slice(0, limit)
  .map(([name, n]) => `${name}×${n}`);

/* 一个段落自己是不是「内容容器」：本身有实例，或下面还有带实例的子节点。 */
const hasContent = (node) => {
  let found = false;
  walk(node, (item) => {
    if (item.tag === "instance") found = true;
  });
  return found;
};

/* 画板的段落列表：返回 [{ index, node, tally, children }]。 */
/* 段落里的文案：Figma 里 <text> 节点的 name 就是文字内容本身，
   顺序即视觉顺序（自上而下、自左向右），标题与正文都从这里取，不手抄。 */
const textsOf = (node) => {
  const out = [];
  walk(node, (item) => {
    if (item.tag !== "text") return;
    const value = label(item);
    if (value && value !== "?") out.push(value);
  });
  return out;
};

export const sectionsOf = (frame) => {
  const containers = frame.children.filter((node) => {
    if (isChrome(node) || isDecoration(node)) return false;
    if (node.tag === "instance") return true; // 直接挂在画板上的组件实例本身就是一段
    return hasContent(node) || node.height > 100;
  });
  const sections = [];
  for (const container of containers) {
    const isContainer = container.tag !== "instance" &&
      container.children.some((child) => !isChrome(child) && !isDecoration(child) && hasContent(child));
    const rows = isContainer
      ? container.children.filter((child) => !isChrome(child) && !isDecoration(child))
      : [container];
    for (const row of rows) {
      sections.push({
        node: row,
        tally: instanceTally(row),
        texts: textsOf(row),
        children: row.children.map((child) => `${child.tag}:${label(child)}`),
        parent: label(container),
      });
    }
  }
  return sections.sort((a, b) => a.node.y - b.node.y);
};

const describeSection = (section, index) => {
  const { node, tally, texts, children, parent } = section;
  const size = `${Math.round(node.width)}x${Math.round(node.height)}`;
  const head = `#${String(index + 1).padStart(2, "0")} y=${Math.round(node.y)} ${size} <${node.tag}> "${label(node)}"`;
  const from = parent && parent !== label(node) ? ` [在 ${parent} 内]` : "";
  const tallyText = topInstances(tally);
  const detail = tallyText.length ? tallyText.join(", ") : `子节点: ${children.slice(0, 5).join(", ")}`;
  const words = texts.length ? ` | 文案: ${texts.slice(0, 6).map((t) => `"${t}"`).join(" ")}` : "";
  return `${head}${from} | ${detail}${words}`;
};

export const kindOfFrame = kindOf;
export const buildCanvasFrames = (canvas) => canvas.children.filter((node) => node.tag === "frame");

const dumpSections = (canvas, wantedKind) => {
  const lines = [];
  for (const frame of canvas.children.filter((node) => node.tag === "frame")) {
    const kind = kindOf(frame);
    if (wantedKind && wantedKind !== "all" && kind !== wantedKind) continue;
    lines.push(`## ${label(frame)} [${kind} ${frame.width}x${frame.height}]`);
    sectionsOf(frame).forEach((section, index) => {
      lines.push(` - ${describeSection(section, index)}`);
    });
  }
  return lines.join("\n");
};

const dumpTree = (frame, maxDepth) => {
  const lines = [];
  const dump = (node, depth) => {
    const pad = "  ".repeat(depth);
    const size = `${Math.round(node.width)}x${Math.round(node.height)}`;
    lines.push(`${pad}<${node.tag}> "${label(node)}" y=${Math.round(node.y)} ${size}`);
    if (depth >= maxDepth) {
      if (node.children.length) lines.push(`${pad}  … 还有 ${node.children.length} 个子节点`);
      return;
    }
    for (const child of node.children) dump(child, depth + 1);
  };
  lines.push(`# ${label(frame)} [${kindOf(frame)} ${frame.width}x${frame.height}]`);
  for (const child of frame.children) dump(child, 0);
  return lines.join("\n");
};

const main = () => {
  const argv = process.argv.slice(2);
  const input = argv[0];
  if (!input) {
    process.stderr.write("用法: node scripts/figma/extract-demo-structure.mjs <节点树.xml> [输出.json]\n");
    process.exit(2);
  }
  const roots = parseTree(readFileSync(input, "utf8"));
  const canvas = roots[0];
  if (!canvas) {
    process.stderr.write("没解析出根节点，检查输入是否为 figma_get_metadata 的 XML\n");
    process.exit(2);
  }
  const frames = buildFrames(canvas);
  /* 段落模式：把画板拆成一串段落打出来，这是屏数据 bands 的原料。 */
  const sectionsAt = argv.indexOf("--sections");
  if (sectionsAt !== -1) {
    process.stdout.write(`${dumpSections(canvas, argv[sectionsAt + 1] ?? "all")}\n`);
    return;
  }
  /* 树状查看：把某个画板逐层打出来，用来判断「哪一层才是真正的段落」，不是整屏滚动容器。 */
  const treeAt = argv.indexOf("--tree");
  if (treeAt !== -1) {
    const wanted = String(argv[treeAt + 1] ?? "").trim();
    const maxDepth = Number(argv[treeAt + 2] ?? 4);
    const frame = frames.find((item) => item.name === wanted);
    if (!frame) {
      process.stderr.write(`没找到画板「${wanted}」，可选：\n${frames.map((f) => f.name).join("\n")}\n`);
      process.exit(2);
    }
    process.stdout.write(`${dumpTree(canvasLookup(canvas, frame.id), maxDepth)}\n`);
    return;
  }
  const result = {
    canvas: { id: canvas.id, name: label(canvas) },
    summary: {
      frames: frames.length,
      phone: frames.filter((f) => f.kind === "phone").length,
      pad: frames.filter((f) => f.kind === "pad").length,
    },
    frames,
  };
  const output = argv[1];
  const text = JSON.stringify(result, null, 2);
  if (output && output !== "--tree") {
    writeFileSync(output, text);
    process.stdout.write(`${frames.length} 个画板 → ${output}\n`);
  } else {
    process.stdout.write(`${text}\n`);
  }
};

const canvasLookup = (canvas, id) => canvas.children.find((node) => node.id === id);

/* 只有被直接运行时才走 CLI；被 import 时上面的解析函数可以安全复用。 */
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) main();
