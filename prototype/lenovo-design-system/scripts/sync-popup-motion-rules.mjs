#!/usr/bin/env node
/* 把仓库里的全局交互合并规范同步成站点可渲染的 HTML 片段。
 * 源文件：05-docs/merged-popup-motion-spec.md（唯一权威）
 * 输出：src/generated/popup-motion-rules.html
 * 由 npm run predev / prebuild / prepublish:preview 自动执行。
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "../../..");
const src = path.join(repoRoot, "05-docs/merged-popup-motion-spec.md");
const outDir = path.resolve(__dirname, "../src/generated");
const out = path.join(outDir, "popup-motion-rules.html");

if (!fs.existsSync(src)) {
  console.error("找不到全局交互规范：" + src);
  process.exit(1);
}

const lines = fs.readFileSync(src, "utf8").replace(/\r\n/g, "\n").split("\n");

function esc(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, "<code>$1</code>");
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return t;
}

function isSep(cells) {
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

const toc = [];
const body = [];
let i = 0;
let h2 = 0;

while (i < lines.length) {
  const line = lines[i];
  const t = line.trim();
  if (!t) { i += 1; continue; }

  if (t.startsWith("# ")) {
    body.push("<h1>" + inline(t.slice(2).trim()) + "</h1>");
    i += 1;
    continue;
  }
  if (t.startsWith("## ")) {
    h2 += 1;
    const text = t.slice(3).trim();
    const id = "pm-" + h2;
    toc.push({ id, text });
    body.push('<h2 id="' + id + '">' + inline(text) + "</h2>");
    i += 1;
    continue;
  }
  if (t.startsWith("### ")) {
    body.push("<h3>" + inline(t.slice(4).trim()) + "</h3>");
    i += 1;
    continue;
  }
  if (t.startsWith("#### ")) {
    body.push("<h4>" + inline(t.slice(5).trim()) + "</h4>");
    i += 1;
    continue;
  }
  if (t.startsWith("|")) {
    const rows = [];
    while (i < lines.length && lines[i].trim().startsWith("|")) {
      let s = lines[i].trim();
      if (s.startsWith("|")) s = s.slice(1);
      if (s.endsWith("|")) s = s.slice(0, -1);
      const cells = s.split("|").map((c) => c.trim());
      if (!isSep(cells)) rows.push(cells);
      i += 1;
    }
    if (rows.length) {
      const head = rows[0];
      body.push('<div class="wt-table"><table><thead><tr>' +
        head.map((c) => "<th>" + inline(c) + "</th>").join("") +
        "</tr></thead><tbody>" +
        rows.slice(1).map((r) => "<tr>" + r.map((c) => "<td>" + inline(c) + "</td>").join("") + "</tr>").join("") +
        "</tbody></table></div>");
    }
    continue;
  }
  if (t.startsWith("```")) {
    const buf = [];
    i += 1;
    while (i < lines.length && !lines[i].trim().startsWith("```")) {
      buf.push(lines[i]);
      i += 1;
    }
    i += 1;
    body.push("<pre><code>" + esc(buf.join("\n")) + "</code></pre>");
    continue;
  }
  if (t.startsWith("> ")) {
    const buf = [];
    while (i < lines.length && lines[i].trim().startsWith("> ")) {
      buf.push(lines[i].trim().slice(2));
      i += 1;
    }
    body.push("<blockquote>" + buf.map((x) => "<p>" + inline(x) + "</p>").join("") + "</blockquote>");
    continue;
  }
  if (/^[-*] /.test(t) || /^\d+\. /.test(t)) {
    const ordered = /^\d+\. /.test(t);
    const items = [];
    while (i < lines.length) {
      const l = lines[i];
      if (ordered && /^\d+\. /.test(l.trim())) items.push(l.trim().replace(/^\d+\. /, ""));
      else if (!ordered && /^[-*] /.test(l.trim())) items.push(l.trim().replace(/^[-*] /, ""));
      else if (l.startsWith("  ") && items.length) items[items.length - 1] += " " + l.trim();
      else break;
      i += 1;
    }
    const tag = ordered ? "ol" : "ul";
    body.push("<" + tag + ">" + items.map((x) => "<li>" + inline(x) + "</li>").join("") + "</" + tag + ">");
    continue;
  }

  const para = [t];
  i += 1;
  while (i < lines.length) {
    const n = lines[i].trim();
    if (!n) break;
    if (/^(#{1,4} |\||!\[|- |\* |\d+\. |> |```)/.test(n)) break;
    para.push(n);
    i += 1;
  }
  body.push("<p>" + inline(para.join(" ")) + "</p>");
}

const tocHtml = toc.length
  ? '<nav class="wt-toc">' + toc.map((x) => '<a href="#' + x.id + '">' + inline(x.text) + "</a>").join("") + "</nav>"
  : "";

const html = '<article class="wt-doc">' + tocHtml + body.join("\n") + "</article>\n";
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(out, html, "utf8");
console.log("全局交互规范已同步：" + out + "（" + toc.length + " 个章节）");
