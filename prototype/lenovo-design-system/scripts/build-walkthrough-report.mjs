#!/usr/bin/env node
/**
 * 走查报告渲染：REPORT.md -> index.html
 *
 * 用法：
 *   node scripts/build-walkthrough-report.mjs --dir _work/walkthrough-<round>-<date>
 *   node scripts/build-walkthrough-report.mjs --dir <dir> --base /app/<appId>/
 *
 * --base 用于飞书妙搭子路径部署，图片走相对路径，不加则本地直接打开。
 * --strict 交付门槛：缺图、问题卡缺字段、Phone / Pad 竖 / Pad 横三档不全
 *          （且未声明 unsupported + 证据）时返回非 0。
 */
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
function arg(name, fallback) {
  const i = argv.indexOf('--' + name);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
}

const dir = path.resolve(arg('dir', '.'));
const mdPath = path.join(dir, 'REPORT.md');
const outPath = path.resolve(arg('out', path.join(dir, 'index.html')));
const base = arg('base', '');

if (!fs.existsSync(mdPath)) {
  console.error('找不到 REPORT.md：' + mdPath);
  process.exit(1);
}

const md = fs.readFileSync(mdPath, 'utf8');
const lines = md.replace(/\r\n/g, '\n').split('\n');

const stats = {
  pass: 0,
  diff: 0,
  warn: 0,
  issues: [],
  images: [],
  meta: {}
};

/* 报告头只保留 APK / 问题数 / 生成时间三项；demo commit 与设备从 QA.md 的 L0 读取，
   供顶部信息条使用。两列 L0 表缺失时不影响渲染。 */
const qaPath = path.join(dir, 'QA.md');
if (fs.existsSync(qaPath)) {
  const qaText = fs.readFileSync(qaPath, 'utf8').replace(/\r\n/g, '\n');
  const qaRows = qaText.split('\n')
    .filter(function (line) { return line.trim().startsWith('|'); });
  const qaValue = function (needle) {
    for (let i = 0; i < qaRows.length; i += 1) {
      const cells = splitRow(qaRows[i]);
      if (cells.length >= 2 && cells[0].indexOf(needle) >= 0) return cells[1];
    }
    return '';
  };
  const demo = qaValue('设计 demo commit');
  const device = qaValue('设备型号');
  if (demo) stats.meta['设计 demo commit'] = demo;
  if (device) stats.meta['设备型号'] = device;
  /* 顶部信息条的通过 / 差异 / 待确认按 L1 的 12 行结论统计；L2 不计入。 */
  const l1Rows = qaText.split('\n').filter(function (line) {
    return /^\|\s*(0[1-9]|1[0-2])\s*\|/.test(line.trim());
  });
  if (l1Rows.length) {
    let pass = 0;
    let diff = 0;
    let warn = 0;
    l1Rows.forEach(function (line) {
      const cells = splitRow(line);
      const verdict = (cells[cells.length - 1] || '').trim();
      if (verdict.indexOf('通过') === 0) pass += 1;
      else if (verdict.indexOf('差异') === 0) diff += 1;
      else if (verdict.indexOf('待确认') === 0 || verdict.indexOf('部分待确认') === 0) warn += 1;
    });
    stats.pass = pass;
    stats.diff = diff;
    stats.warn = warn;
  }
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  return t;
}

function isTableSep(cells) {
  return cells.length > 0 && cells.every(function (c) { return /^:?-{3,}:?$/.test(c); });
}

function cellClass(text) {
  const t = text.trim();
  if (t === '通过' || t.startsWith('通过')) return 'pass';
  if (t.startsWith('差异') || t.startsWith('未解决')) return 'bad';
  if (t.startsWith('待确认') || t.startsWith('部分待确认')) return 'warn';
  if (t === 'N/A' || t === '—') return 'muted';
  return '';
}

function splitRow(line) {
  let s = line.trim();
  if (s.startsWith('|')) s = s.slice(1);
  if (s.endsWith('|')) s = s.slice(0, -1);
  return s.split('|').map(function (c) { return c.trim(); });
}

function parseTable(start) {
  const rows = [];
  let i = start;
  while (i < lines.length && lines[i].trim().startsWith('|')) {
    const cells = splitRow(lines[i]);
    if (!isTableSep(cells)) rows.push(cells);
    i += 1;
  }
  if (!rows.length) return { html: '', next: i };
  const head = rows[0];
  const body = rows.slice(1);
  if (head.length === 2 && head[0].trim() === '项' && head[1].trim() === '值') {
    body.forEach(function (r) {
      if (r.length >= 2 && r[0].trim()) stats.meta[r[0].trim()] = r[1].trim();
    });
  }
  let html = '<div class="table-wrap"><table><thead><tr>';
  head.forEach(function (c) { html += '<th>' + inline(c) + '</th>'; });
  html += '</tr></thead><tbody>';
  body.forEach(function (row) {
    html += '<tr>';
    row.forEach(function (c) {
      const cls = cellClass(c);
      if (cls === 'pass') stats.pass += 1;
      else if (cls === 'bad') stats.diff += 1;
      else if (cls === 'warn') stats.warn += 1;
      html += '<td' + (cls ? ' class="' + cls + '"' : '') + '>' + inline(c) + '</td>';
    });
    html += '</tr>';
  });
  html += '</tbody></table></div>';
  return { html: html, next: i };
}

function parseImages(start) {
  let html = '<div class="shots">';
  let i = start;
  const re = /^!\[([^\]]*)\]\(([^)]+)\)/;
  while (i < lines.length && re.test(lines[i].trim())) {
    const m = lines[i].trim().match(re);
    stats.images.push(m[2]);
    html += '<figure><a href="' + m[2] + '" target="_blank"><img src="' + m[2] +
      '" alt="' + inline(m[1]) + '" loading="lazy"></a><figcaption>' + inline(m[1]) + '</figcaption></figure>';
    i += 1;
  }
  html += '</div>';
  return { html: html, next: i };
}

function parseList(start) {
  const ordered = /^\d+\. /.test(lines[start]);
  const tag = ordered ? 'ol' : 'ul';
  const items = [];
  let i = start;
  while (i < lines.length) {
    const line = lines[i];
    if (ordered && /^\d+\. /.test(line)) {
      items.push(line.replace(/^\d+\. /, ''));
    } else if (!ordered && /^[-*] /.test(line)) {
      items.push(line.replace(/^[-*] /, ''));
    } else if (line.startsWith('  ') && items.length) {
      items[items.length - 1] += ' ' + line.trim();
    } else {
      break;
    }
    i += 1;
  }
  return { html: '<' + tag + '>' + items.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</' + tag + '>', next: i };
}

const TIERS = [
  ['phone', 'Phone 360'],
  ['pad-portrait', 'Pad 竖 800'],
  ['pad-land', 'Pad 横 1280']
];

/* 验证通过 / 已关闭的条目不再进研发版；QA.md 仍保留完整过程记录。 */
const PASS_STATUSES = ['验证通过', '已通过', '通过', '已解决', '已关闭'];

function tierCard(key, label, value) {
  const parts = {};
  if (value) value.replace(/([a-zA-Z-]+)=([^\s]+)/g, function (_, k, v) { parts[k] = v; return ''; });
  if (parts.design) stats.images.push(parts.design);
  if (parts.real) stats.images.push(parts.real);
  let html = '<div class="tier"><div class="tier-name">' + label + '</div><div class="tier-shots">';
  if (parts.design) {
    html += '<figure><figcaption>设计</figcaption><a href="' + parts.design + '" target="_blank">' +
      '<img src="' + parts.design + '" alt="' + label + ' 设计" loading="lazy"></a></figure>';
  } else {
    html += '<div class="tier-missing">缺设计图</div>';
  }
  if (parts.real) {
    html += '<figure><figcaption>实机</figcaption><a href="' + parts.real + '" target="_blank">' +
      '<img src="' + parts.real + '" alt="' + label + ' 实机" loading="lazy"></a></figure>';
  } else {
    html += '<div class="tier-missing">缺实机图</div>';
  }
  html += '</div>';
  if (parts.delta) html += '<div class="delta">Δ ' + inline(parts.delta) + '</div>';
  return html + '</div>';
}

function parseIssue(start) {
  const kv = {};
  const diffs = [];
  const fixes = [];
  let i = start + 1;
  while (i < lines.length && !lines[i].trim().startsWith('```')) {
    const line = lines[i].trim();
    const m = line.match(/^([a-zA-Z-]+):\s*(.*)$/);
    if (m && m[2]) {
      if (m[1] === 'diff') diffs.push(m[2]);
      else if (m[1] === 'fix') fixes.push(m[2]);
      else kv[m[1]] = m[2];
    }
    i += 1;
  }
  i += 1;

  const priority = (kv.priority || ((kv.tag || '').match(/P[123]/) || [''])[0] || 'P3').toUpperCase();
  const status = kv.status || '未修复';
  if (PASS_STATUSES.indexOf(status) >= 0) return { html: '', next: i };
  const tierData = {};
  TIERS.forEach(function (t) {
    if (!kv[t[0]]) return;
    const parts = {};
    kv[t[0]].replace(/([a-zA-Z-]+)=([^\s]+)/g, function (_, k, v) { parts[k] = v; return ''; });
    tierData[t[0]] = parts;
  });
  const diffRows = diffs.map(function (row) {
    const cols = row.split('|').map(function (c) { return c.trim(); });
    return { prop: cols[0] || '', design: cols[1] || '', real: cols[2] || '' };
  });
  /* 三档（Phone / Pad 竖 / Pad 横）是交付门槛：每档都要有 design + real 两张图。
     确实不支持的档位用 unsupported: <tier> 声明，并在 unsupported-evidence 写证据，
     但这仍会在报告里列为未覆盖，不算通过。 */
  const tierGaps = TIERS.map(function (t) { return t[0]; }).filter(function (k) {
    var tier = tierData[k];
    return !tier || !tier.design || !tier.real;
  });
  const unsupported = String(kv.unsupported || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
  const unsupportedEvidence = kv['unsupported-evidence'] || '';
  const missingTiers = tierGaps.filter(function (k) { return unsupported.indexOf(k) < 0; });
  const unsupportedBad = unsupported.filter(function () { return !unsupportedEvidence; });
  /* 模块用于报告分组。优先读 module:，旧报告没有时退回 where 的第一段，
     这样历史 REPORT.md 也能分组，但 --strict 会提示补 module。 */
  const whereParts = String(kv.where || '').split('·').map(function (part) { return part.trim(); }).filter(Boolean);
  const derivedModule = whereParts.length > 1 ? whereParts.slice(0, -1).join(' · ') : (whereParts[0] || '未归模块');
  const moduleName = kv.module || derivedModule;
  const channelName = kv.channel || (whereParts[0] || '');
  const moduleCode = kv['module-code'] || '';
  stats.issues.push({
    id: kv.id || '—',
    title: kv.title || '',
    module: moduleName,
    channel: channelName,
    moduleCode: moduleCode,
    priority: priority,
    status: status,
    where: kv.where || kv.module || '',
    symptom: kv.symptom || '',
    diff: diffRows,
    fix: fixes,
    verify: kv.verify || '',
    impact: kv.impact || '',
    scope: kv.scope || '',
    risk: kv.risk || '',
    tiers: tierData,
    hasFix: fixes.length > 0,
    hasVerify: !!kv.verify,
    tierCount: Object.keys(tierData).length,
    tierGaps: missingTiers,
    unsupported: unsupported,
    unsupportedEvidence: unsupportedEvidence,
    tierComplete: missingTiers.length === 0 && unsupportedBad.length === 0
  });
  const issue = stats.issues[stats.issues.length - 1];

  const anchor = kv.id ? ' id="' + esc(kv.id) + '"' : '';
  let html = '<article class="issue"' + anchor + ' data-priority="' + priority + '" data-status="' + esc(status) + '">';
  html += '<div class="issue-head"><span class="no">' + inline(kv.id || '—') + '</span><h3>' +
    inline(kv.title || '') + '</h3>' + (kv.tag ? '<span class="tag">' + inline(kv.tag) + '</span>' : '') +
    '<span class="status">' + inline(status) + '</span></div>';

  if (kv.where || kv.symptom) {
    html += '<p class="sym">' +
      (kv.where ? '<b>位置</b>' + inline(kv.where) : '') +
      (kv.symptom ? (kv.where ? ' · ' : '') + '<b>现象</b>' + inline(kv.symptom) : '') +
      '</p>';
  }

  if (diffRows.length) {
    html += '<table class="diff"><thead><tr><th>属性</th><th>设计（变量 · 值）</th><th>实机现状</th></tr></thead><tbody>';
    diffRows.forEach(function (r) {
      html += '<tr><td>' + inline(r.prop) + '</td><td class="good">' + inline(r.design) +
        '</td><td class="bad">' + inline(r.real) + '</td></tr>';
    });
    html += '</tbody></table>';
  } else if (kv.design || kv.now) {
    html += '<div class="compare">';
    html += '<div><i>设计 demo</i><strong>' + inline(kv.design || '—') + '</strong></div>';
    html += '<div class="now"><i>现在 APK</i><strong>' + inline(kv.now || '—') + '</strong></div>';
    html += '</div>';
  }

  const tiers = TIERS.map(function (t) { return tierCard(t[0], t[1], kv[t[0]]); }).join('');
  if (tiers) html += '<div class="tiers">' + tiers + '</div>';

  /* 标注图可选：用户确认没有标注不影响交付，设计 / 实机三档对照已经是主证据。 */

  if (fixes.length === 1) {
    html += '<div class="fix"><b>怎么改</b><p>' + inline(fixes[0]) + '</p></div>';
  } else if (fixes.length > 1) {
    html += '<div class="fix"><b>怎么改</b><ol>' +
      fixes.map(function (x) { return '<li>' + inline(x) + '</li>'; }).join('') + '</ol></div>';
  }
  if (kv.verify) html += '<div class="verify"><b>验收</b><p>' + inline(kv.verify) + '</p></div>';

  const meta = [];
  if (kv.impact) meta.push('影响面 ' + kv.impact);
  if (kv.scope) meta.push('回归 ' + kv.scope);
  if (kv.risk) meta.push('风险 ' + kv.risk);
  if (meta.length) html += '<div class="meta">' + meta.map(inline).join(' · ') + '</div>';

  issue.html = html + '</article>';
  /* 问题先占位，解析完再按模块分组，统一插到「问题清单」第一次出现的位置。 */
  return { html: '<!--ISSUE-->', next: i };
}

const body = [];
const toc = [];
let title = '走查报告';
let sectionOpen = false;
let sectionIndex = 0;
let i = 0;

while (i < lines.length) {
  const line = lines[i];
  const trimmed = line.trim();

  if (!trimmed) { i += 1; continue; }

  if (trimmed.startsWith('# ')) {
    title = trimmed.slice(2).trim();
    i += 1;
    continue;
  }

  if (trimmed.startsWith('## ')) {
    if (sectionOpen) body.push('</section>');
    sectionIndex += 1;
    const text = trimmed.slice(3).trim();
    toc.push({ id: 'sec-' + sectionIndex, text: text });
    /* 问题清单不套外层卡片：模块标题 + 平铺问题本身已经是两级，
       再套 .card 就会出现「卡 > 卡 > 三档小卡」的多层嵌套。 */
    const plain = /问题/.test(text);
    body.push('<section class="' + (plain ? 'section-plain' : 'card') + '" id="sec-' + sectionIndex + '"><h2>' + inline(text) + '</h2>');
    sectionOpen = true;
    i += 1;
    continue;
  }

  if (trimmed.startsWith('### ')) {
    body.push('<h3>' + inline(trimmed.slice(4).trim()) + '</h3>');
    i += 1;
    continue;
  }

  if (trimmed.startsWith('|')) {
    const r = parseTable(i);
    body.push(r.html);
    i = r.next;
    continue;
  }

  if (trimmed.startsWith('![')) {
    const r = parseImages(i);
    body.push(r.html);
    i = r.next;
    continue;
  }

  if (/^```issue\b/.test(trimmed)) {
    const r = parseIssue(i);
    body.push(r.html);
    i = r.next;
    continue;
  }

  if (trimmed.startsWith('```')) {
    const lang = trimmed.slice(3).trim();
    const buf = [];
    i += 1;
    while (i < lines.length && !lines[i].trim().startsWith('```')) {
      buf.push(lines[i]);
      i += 1;
    }
    i += 1;
    body.push('<pre><code' + (lang ? ' class="lang-' + lang + '"' : '') + '>' + esc(buf.join('\n')) + '</code></pre>');
    continue;
  }

  if (trimmed.startsWith('> ')) {
    const buf = [];
    while (i < lines.length && lines[i].trim().startsWith('> ')) {
      buf.push(lines[i].trim().slice(2));
      i += 1;
    }
    body.push('<blockquote>' + buf.map(function (x) { return '<p>' + inline(x) + '</p>'; }).join('') + '</blockquote>');
    continue;
  }

  if (/^[-*] /.test(trimmed) || /^\d+\. /.test(trimmed)) {
    const r = parseList(i);
    body.push(r.html);
    i = r.next;
    continue;
  }

  const para = [trimmed];
  i += 1;
  while (i < lines.length) {
    const t = lines[i].trim();
    if (!t) break;
    if (/^(#{1,3} |\||!\[|- |\* |\d+\. |> |```)/.test(t)) break;
    para.push(t);
    i += 1;
  }
  body.push('<p>' + inline(para.join(' ')) + '</p>');
}

if (sectionOpen) body.push('</section>');

/* 问题按模块分组：一个模块一个标题，下面直接平铺问题，不再一个问题套一层卡。
   分组的顺序按模块在 REPORT.md 里第一次出现的顺序；没有 module 的旧报告
   已在上方回退到 where 的第一段。 */
if (stats.issues.length) {
  const order = [];
  const groups = {};
  stats.issues.forEach(function (issue) {
    if (!groups[issue.module]) {
      groups[issue.module] = [];
      order.push(issue.module);
    }
    groups[issue.module].push(issue);
  });
  const groupedHtml = order.map(function (name, index) {
    const list = groups[name];
    const channels = list.map(function (issue) { return issue.channel; }).filter(Boolean).filter(function (value, i, arr) { return arr.indexOf(value) === i; });
    const codes = list.map(function (issue) { return issue.moduleCode; }).filter(Boolean).filter(function (value, i, arr) { return arr.indexOf(value) === i; });
    const channelText = channels.join(' / ');
    /* 模块名已经带频道前缀时不再重复，例如「小编推荐 · 单应用详情」。 */
    const showChannel = channelText && name.indexOf(channelText) !== 0;
    const meta = (showChannel ? channelText + ' · ' : '') + list.length + ' 个问题';
    return '<section class="module" id="module-' + (index + 1) + '">' +
      '<header class="module-head"><div class="module-title"><h2>' + inline(name) + '</h2>' +
      (codes.length ? '<code class="module-code">' + inline(codes.join(' / ')) + '</code>' : '') +
      '</div>' +
      '<span class="module-meta">' + inline(meta) + '</span></header>' +
      '<div class="issue-list">' + list.map(function (issue) { return issue.html; }).join('') + '</div>' +
      '</section>';
  }).join('');
  const first = body.findIndex(function (item) { return item === '<!--ISSUE-->'; });
  if (first >= 0) body.splice(first, 1, groupedHtml);
  for (let j = body.length - 1; j >= 0; j -= 1) {
    if (body[j] === '<!--ISSUE-->') body.splice(j, 1);
  }
}

function metaValue(needle) {
  const keys = Object.keys(stats.meta);
  for (let k = 0; k < keys.length; k += 1) {
    if (keys[k].indexOf(needle) >= 0) return stats.meta[keys[k]];
  }
  return '';
}

const chips = [];
const apkVer = metaValue('versionName');
const demoCommitRaw = metaValue('demo commit').replace(/`/g, '');
const demoCommit = demoCommitRaw ? demoCommitRaw.split(/[\s（(]/)[0].slice(0, 8) : '';
const device = metaValue('设备型号').replace(/`/g, '');
if (apkVer) chips.push('APK ' + apkVer);
if (demoCommit) chips.push('demo ' + demoCommit);
if (device) chips.push(device);
chips.push('问题 ' + stats.issues.length);
if (stats.diff) chips.push('L1 差异 ' + stats.diff);
if (stats.pass) chips.push('L1 通过 ' + stats.pass);
if (stats.warn) chips.push('L1 待确认 ' + stats.warn);
chips.push('生成 ' + new Date().toLocaleString('zh-CN', { hour12: false }));
const chipsHtml = '<div class="chips">' + chips.map(function (x) { return '<span>' + inline(String(x)) + '</span>'; }).join('') + '</div>';

let filtersHtml = '';
if (stats.issues.length) {
  const pCount = {};
  const sCount = {};
  stats.issues.forEach(function (x) {
    pCount[x.priority] = (pCount[x.priority] || 0) + 1;
    sCount[x.status] = (sCount[x.status] || 0) + 1;
  });
  filtersHtml = '<div class="filters" id="filters"><span>筛选</span>' +
    '<button class="on" data-f="all">全部 ' + stats.issues.length + '</button>';
  Object.keys(pCount).sort().forEach(function (k) {
    filtersHtml += '<button data-f="p:' + esc(k) + '">' + esc(k) + ' ' + pCount[k] + '</button>';
  });
  Object.keys(sCount).forEach(function (k) {
    filtersHtml += '<button data-f="s:' + esc(k) + '">' + esc(k) + ' ' + sCount[k] + '</button>';
  });
  filtersHtml += '</div>';
}

const missing = [];
stats.images.forEach(function (src) {
  if (/^https?:/.test(src)) return;
  if (!fs.existsSync(path.join(dir, src))) missing.push(src);
});
const incomplete = stats.issues.filter(function (x) {
  return !x.title || x.module === '未归模块' || !x.diff.length || !x.hasFix || !x.hasVerify;
});
const tierIncomplete = stats.issues.filter(function (x) { return !x.tierComplete; });
const warnings = [];
if (missing.length) {
  warnings.push('缺图 ' + missing.length + ' 张：' + missing.slice(0, 6).join('、') + (missing.length > 6 ? ' …' : ''));
}
if (incomplete.length) {
  warnings.push('问题卡缺字段：' + incomplete.map(function (x) { return x.id; }).join('、') + '（需 title / module / diff / fix / verify）');
}
if (tierIncomplete.length) {
  warnings.push('问题卡三档对照不全：' + tierIncomplete.map(function (x) {
    var gap = x.tierGaps.length ? '（缺 ' + x.tierGaps.join(' / ') + ' 的设计或实机图）' : '';
    var ev = x.unsupported.length && !x.unsupportedEvidence ? '（不支持档缺证据）' : '';
    return x.id + gap + ev;
  }).join('、'));
}
if (!stats.issues.length) warnings.push('没有 issue 差异卡，报告可能不完整');
const warnHtml = warnings.length
  ? '<div class="warnbox"><b>交付前检查</b><ul>' + warnings.map(function (w) { return '<li>' + inline(w) + '</li>'; }).join('') + '</ul></div>'
  : '';
const strict = argv.indexOf('--strict') >= 0;
if (strict && warnings.length) process.exitCode = 1;

const issuePayload = {
  title: title,
  apk: apkVer || '',
  generatedAt: new Date().toISOString(),
  issues: stats.issues
};
const issuesJson = JSON.stringify(issuePayload, null, 2);
fs.writeFileSync(path.join(dir, 'issues.json'), issuesJson + '\n');
const jsonTag = '<script type="application/json" id="issues-json">' +
  issuesJson.replace(/</g, '\\u003c') + '</script>';

const tocHtml = toc.length
  ? '<nav class="toc">' + toc.map(function (x) { return '<a href="#' + x.id + '">' + inline(x.text) + '</a>'; }).join('') + '</nav>'
  : '';

const CSS = [
  '*{box-sizing:border-box}',
  'body{margin:0;background:#f4f6f9;color:#171b21;font:14px/1.7 -apple-system,BlinkMacSystemFont,"PingFang SC","Microsoft YaHei",sans-serif}',
  'a{color:#1570ef;text-decoration:none}a:hover{text-decoration:underline}',
  '.wrap{max-width:1180px;margin:0 auto;padding:26px 24px 80px}',
  '.hero{background:linear-gradient(135deg,#fff 0%,#f8fbff 100%);border:1px solid #e2e6ec;border-radius:20px;padding:28px 30px;margin-bottom:14px}',
  '.kicker{font-size:11px;letter-spacing:.14em;color:#6b7480;text-transform:uppercase}',
  'h1{margin:4px 0 8px;font-size:28px;line-height:1.3;letter-spacing:-.02em}',
  '.lede{margin:0;color:#3f4652;font-size:14px}',
  '.toc{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 16px}',
  '.toc a{background:#fff;border:1px solid #e2e6ec;border-radius:999px;padding:5px 12px;color:#374151;font-size:12px}',
  '.toc a:hover{border-color:#b9c6d8;text-decoration:none}',
  '.card{background:#fff;border:1px solid #e2e6ec;border-radius:18px;padding:24px 26px;margin-bottom:16px}',
  'h2{margin:0 0 14px;font-size:20px;letter-spacing:-.01em;padding-bottom:10px;border-bottom:1px solid #e2e6ec}',
  'h3{margin:26px 0 10px;font-size:16px;letter-spacing:-.01em}',
  'p{margin:8px 0;color:#374151}',
  'ul,ol{margin:8px 0 12px;padding-left:22px;color:#374151}',
  'li{margin:4px 0}',
  'code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.88em;background:#f1f3f6;border:1px solid #e6e9ee;border-radius:4px;padding:0 4px;overflow-wrap:anywhere}',
  'pre{background:#0f172a;color:#e5e7eb;border-radius:12px;padding:14px 16px;overflow:auto;font-size:12.5px;line-height:1.6}',
  'pre code{background:none;border:0;color:inherit;padding:0}',
  'blockquote{margin:10px 0;padding:10px 14px;border-left:3px solid #b9c6d8;background:#f8fafc;color:#3f4652}',
  'blockquote p{margin:2px 0}',
  '.table-wrap{overflow-x:auto;margin:10px 0 14px;border:1px solid #e2e6ec;border-radius:12px}',
  'table{width:100%;border-collapse:collapse;font-size:12.5px;min-width:640px}',
  'th,td{border-bottom:1px solid #e2e6ec;padding:8px 10px;text-align:left;vertical-align:top;line-height:1.55}',
  'th{background:#f8fafc;color:#374151;font-weight:600;white-space:nowrap}',
  'tr:last-child td{border-bottom:0}',
  'td.pass{background:#ecfdf3;color:#067647;font-weight:600}',
  'td.bad{background:#fef3f2;color:#b42318;font-weight:600}',
  'td.warn{background:#fffaeb;color:#b54708;font-weight:600}',
  'td.muted{color:#6b7480}',
  '.shots{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:12px 0 6px}',
  '.shots figure{margin:0;border:1px solid #e2e6ec;border-radius:12px;overflow:hidden;background:#fbfcfd}',
  '.shots img{display:block;width:100%;height:auto;background:#fff}',
  '.shots figcaption{padding:7px 10px;border-top:1px solid #e2e6ec;background:#fff;color:#6b7480;font-size:11.5px}',
  '.section-plain{background:none;border:0;padding:0;margin:0}',
  '.section-plain>h2{display:none}',
  '.module{border:1px solid #e2e6ec;border-radius:16px;background:#fff;padding:18px 20px 10px;margin:16px 0;box-shadow:0 1px 2px rgba(16,24,40,.04)}',
  '.module:first-of-type{margin-top:8px}',
  '.module-head{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0;padding:0 0 12px;border-bottom:1px solid #e2e6ec}',
  '.module-title{display:flex;align-items:center;gap:8px;flex-wrap:wrap;min-width:0}',
  '.module-head h2{margin:0;padding:0;border:0;font-size:18px;letter-spacing:-.01em}',
  '.module-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:11px;color:#475467;background:#f2f5f9;border:1px solid #e2e6ec;border-radius:6px;padding:1px 6px;white-space:nowrap}',
  '.module-meta{font-size:12px;color:#6b7480;white-space:nowrap}',
  '.issue{border-top:1px solid #edf0f4;border-radius:0;padding:16px 0 18px;margin:0;background:none}',
  '.issue:first-child{border-top:0;padding-top:14px}',
  '.issue-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px}',
  '.issue-head h3{margin:0;font-size:16px;line-height:1.45;flex:1 1 320px}',
  '.no{display:inline-grid;place-items:center;min-width:30px;height:24px;padding:0 6px;border-radius:999px;background:#d92d20;color:#fff;font-size:12px;font-weight:700}',
  '.tag{font-size:11px;color:#4b5563;border:1px solid #e2e6ec;border-radius:999px;padding:1px 8px;background:#fafbfc}',
  '.tiers{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin:12px 0 4px}',
  '.tier{display:block;border:0;border-radius:0;padding:0;background:none}',
  '.tier-name{padding:0 0 5px;font-size:11.5px;font-weight:600;color:#374151}',
  '.tier-shots{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
  '.tier-shots figure{margin:0}',
  '.tier-shots img{display:block;width:100%;height:auto;border-radius:6px;border:1px solid #e6e9ee;background:#fff}',
  '.tier-shots figcaption{font-size:10.5px;color:#6b7480;margin-top:3px}',
  '.tier .delta{margin-top:6px}',
  '.tier-missing{display:flex;align-items:center;justify-content:center;min-height:64px;border:1px dashed #e0b4b4;border-radius:6px;background:#fffafa;color:#9a3b3b;font-size:11px}',
  '.delta{display:inline-block;align-self:center;font-size:12px;font-weight:600;color:#b42318;background:#fef3f2;border-radius:6px;padding:2px 7px;white-space:nowrap}',
  '.compare{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0 10px}',
  '.compare>div{border:1px solid #e2e6ec;border-radius:10px;padding:10px 12px;background:#f8fafc}',
  '.compare .now{border-color:#fda29b;background:#fef3f2}',
  '.compare i{display:block;font-style:normal;font-size:11px;color:#6b7480;margin-bottom:4px}',
  '.compare strong{font-weight:600;font-size:12.5px;line-height:1.6}',
  '.fix,.verify{border-top:1px dashed #e2e6ec;padding-top:8px;margin-top:8px;font-size:13px}',
  '.fix b{color:#b42318}.verify b{color:#067647}',
  '.fix p,.verify p{margin:2px 0 0}',
  '.meta{margin-top:8px;font-size:11.5px;color:#6b7480}',
  '.sym{margin:6px 0 10px;font-size:13px;color:#374151}',
  '.sym b{margin-right:4px;color:#6b7480;font-weight:600}',
  'table.diff{width:100%;border-collapse:collapse;font-size:12.5px;margin:8px 0 10px;border:1px solid #e2e6ec}',
  'table.diff th{background:#f8fafc;font-weight:600;color:#374151;text-align:left;padding:7px 10px;border-bottom:1px solid #e2e6ec}',
  'table.diff td{padding:7px 10px;border-bottom:1px solid #eef1f5;vertical-align:top}',
  'table.diff tr:last-child td{border-bottom:0}',
  'table.diff td.good{color:#067647;background:#f6fef9}',
  'table.diff td.bad{color:#b42318;background:#fef3f2}',
  '.fix ol{margin:4px 0 0;padding-left:20px}',
  '.chips{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;font-size:12px}',
  '.chips span{background:#f8fafc;border:1px solid #e2e6ec;border-radius:999px;padding:3px 10px;color:#374151}',
  '.warnbox{margin:12px 0;background:#fffaeb;border:1px solid #fec84b;border-radius:12px;padding:12px 14px;font-size:12.5px;color:#7a4a06}',
  '.warnbox b{display:block;margin-bottom:4px}',
  '.warnbox ul{margin:0;padding-left:18px}',
  '.filters{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:0 0 14px;font-size:12px;color:#6b7480}',
  '.filters button{font:inherit;border:1px solid #e2e6ec;background:#fff;color:#374151;border-radius:999px;padding:4px 10px;cursor:pointer}',
  '.filters button.on{background:#111827;border-color:#111827;color:#fff}',
  '.status{font-size:11px;border-radius:999px;padding:1px 8px;background:#fef3f2;color:#b42318;border:1px solid #fda29b}',
  '.issue[data-status="已修复"] .status{background:#ecfdf3;color:#067647;border-color:#a6f4c5}',
  '.issue[data-status="待确认"] .status{background:#fffaeb;color:#b54708;border-color:#fec84b}',
  'dialog#lightbox{border:0;padding:0;background:transparent;max-width:96vw;max-height:96vh;position:relative}',
  'dialog#lightbox img{max-width:94vw;max-height:88vh;display:block;border-radius:8px;background:#fff}',
  '.lb-close{position:absolute;top:-14px;right:-8px;border:0;border-radius:999px;background:#111827;color:#fff;width:32px;height:32px;cursor:pointer}',
  'footer{color:#6b7480;font-size:12px;text-align:center;margin-top:22px}',
  '@media print{.toc,.filters,.lb-close,dialog#lightbox{display:none!important}.card,.hero,.module{border:0;padding:0;margin:0 0 12px;box-shadow:none}.issue{break-inside:avoid}.module-head{break-after:avoid}body{background:#fff}}',
  '@media(max-width:900px){.tiers{grid-template-columns:1fr}.compare{grid-template-columns:1fr}}',
  '@media(max-width:760px){.wrap{padding:14px}.hero,.card{padding:18px}.module{padding:14px 14px 6px}.shots{grid-template-columns:1fr}h1{font-size:23px}}'
].join('\n');

const LIGHTBOX = '<dialog id="lightbox"><button class="lb-close" type="button">关闭</button><img id="lightbox-img" alt=""></dialog>' +
  '<script>(function(){var d=document.getElementById("lightbox"),im=document.getElementById("lightbox-img");' +
  'document.addEventListener("click",function(e){var t=e.target;if(t.tagName==="IMG"&&t.closest(".shots,.tier-shots")){im.src=t.src;d.showModal();}});' +
  'd.addEventListener("click",function(e){if(e.target===d||e.target.className==="lb-close")d.close();});' +
  'var f=document.getElementById("filters");if(f){f.addEventListener("click",function(e){var b=e.target.closest("button");if(!b)return;' +
  'f.querySelectorAll("button").forEach(function(x){x.classList.toggle("on",x===b);});var v=b.getAttribute("data-f");' +
  'document.querySelectorAll(".issue").forEach(function(c){var ok=v==="all"||(v.indexOf("p:")===0&&c.dataset.priority===v.slice(2))||(v.indexOf("s:")===0&&c.dataset.status===v.slice(2));c.style.display=ok?"":"none";});});}' +
  '})();</script>';

const html = '<!DOCTYPE html>\n<html lang="zh-CN">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width, initial-scale=1">\n' +
  (base ? '<base href="' + base + '">\n' : '') +
  '<title>' + esc(title) + '</title>\n<style>\n' + CSS + '\n</style>\n</head>\n<body><div class="wrap">\n' +
  '<header class="hero"><span class="kicker">WALKTHROUGH REPORT</span><h1>' + inline(title) + '</h1>' +
  '<p class="lede">按模块分组，问题平铺；每条含主标题、差异、改法和三档证据。</p>' + chipsHtml + '</header>\n' + jsonTag +
  warnHtml + tocHtml + filtersHtml + '\n' + body.join('\n') + LIGHTBOX +
  '\n<footer>Generated from REPORT.md</footer>\n</div></body></html>\n';

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, html, 'utf8');
console.log('已生成：' + outPath);
console.log('章节 ' + toc.length + ' 个 · 表格 ' + (html.match(/<table>/g) || []).length + ' 个 · 图片 ' + (html.match(/<img /g) || []).length + ' 张');
if (base) console.log('base href = ' + base);
