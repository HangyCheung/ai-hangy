#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packagesDir = path.join(projectRoot, "generated", "packages");
const desktopDir = path.join(os.homedir(), "Desktop", "我的与空间管理交付包");
const devPreviewDir = path.join(projectRoot, "generated", "device-preview");
fs.mkdirSync(desktopDir, { recursive: true });

const manifest = JSON.parse(fs.readFileSync(path.join(devPreviewDir, "index.json"), "utf8"));
const shellMetrics = manifest.shellMetrics || {};

// 收集全部 SVG 文件的 Base64 Data URI
const svgMap = {};
function collectSvg(dir, prefix = "") {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      collectSvg(full, prefix + entry.name + "/");
    } else if (entry.name.endsWith(".svg")) {
      const b64 = "data:image/svg+xml;base64," + fs.readFileSync(full).toString("base64");
      svgMap[prefix + entry.name] = b64;
      svgMap["/" + prefix + entry.name] = b64;
    }
  }
}
collectSvg(path.join(projectRoot, "public"));
collectSvg(path.join(projectRoot, "icons"), "icons/");

const checkmarkB64 = svgMap["/icons/figma/checkbox/oic_checkmark_thick_bold.svg"] || svgMap["icons/figma/checkbox/oic_checkmark_thick_bold.svg"];

const copyTree = (from, to) => {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const s = path.join(from, entry.name);
    const t = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(s, t);
    else fs.copyFileSync(s, t);
  }
};

const listFiles = (directory) => {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(filename));
    else files.push(filename);
  }
  return files;
};

// 提取内容区（针对 mine 是纯内容，针对 uninstall 是内容区 + 底部操作条）
function extractContent(html, frameId, screenId) {
  if (screenId === "mine") {
    const s = html.indexOf(`<div class="dp-scroll" data-frame="${frameId}">`);
    let e = html.indexOf(`<div class="dp-scroll-overlay"`, s);
    if (e === -1) e = html.indexOf(`<div class="bottom-navigation-demo-device"`, s);
    return `<div class="dp-content" data-embed="false" style="height:100%;">${html.slice(s, e)}</div>`;
  }

  // uninstall：包含 dp-content 与 底部 bottom-action-demo-device
  const s = html.indexOf(`<div class="dp-content"`);
  const b = html.indexOf(`<div class="bottom-action-demo-device"`);
  const bEnd = html.indexOf("</div>\n</div>\n</body>", b);
  const bottomAction = html.slice(b, bEnd);
  return `${html.slice(s, b)}${bottomAction}`;
}

// 转换资源引用
function transformAssets(source) {
  let result = source
    .split('"/device-preview/mine/').join('"./assets/device-preview/mine/')
    .split("'/device-preview/mine/").join("'./assets/device-preview/mine/")
    .split('(/device-preview/mine/').join('(./assets/device-preview/mine/')
    .split('"/device-preview/').join('"./assets/device-preview/')
    .split("'/device-preview/").join("'./assets/device-preview/")
    .split('(/device-preview/').join('(./assets/device-preview/')
    .split('"/generated/device-preview/media/apps/').join('"./assets/apps/')
    .split("'/generated/device-preview/media/apps/").join("'./assets/apps/")
    .split('(/generated/device-preview/media/apps/').join('(./assets/apps/')
    .split('"/icons/figma/minigames/').join('"./icons/figma/minigames/')
    .split("'/icons/figma/minigames/").join("'./icons/figma/minigames/")
    .split('(/icons/figma/minigames/').join('(./icons/figma/minigames/');

  for (const [key, uri] of Object.entries(svgMap)) {
    if (!key.endsWith(".svg")) continue;
    result = result.split(`url(&quot;${key}&quot;)`).join(`url(&quot;${uri}&quot;)`);
    result = result.split(`url("${key}")`).join(`url("${uri}")`);
    result = result.split(`url('${key}')`).join(`url('${uri}')`);
  }

  if (checkmarkB64) {
    result = result.split("/icons/figma/checkbox/oic_checkmark_thick_bold.svg").join(checkmarkB64);
    result = result.split("../icons/figma/checkbox/oic_checkmark_thick_bold.svg").join(checkmarkB64);
  }

  return result;
}

// 样式
let baseCss = fs.readFileSync(path.join(devPreviewDir, "device-preview.css"), "utf8");
baseCss = transformAssets(baseCss);
baseCss += `
.dp-checkbox-check {
  display: block !important;
  width: 10px !important;
  height: 7px !important;
  background: #ffffff !important;
  -webkit-mask: url("${checkmarkB64}") center / contain no-repeat !important;
  mask: url("${checkmarkB64}") center / contain no-repeat !important;
}
.dp-uninstall-modal-check-tick {
  display: block !important;
  width: 10px !important;
  height: 7px !important;
  background: #ffffff !important;
  -webkit-mask: url("${checkmarkB64}") center / contain no-repeat !important;
  mask: url("${checkmarkB64}") center / contain no-repeat !important;
}
`;

function buildPackage({
  packageId,
  group_type_code,
  group_type_name,
  cnName,
  description,
  screenId,
  includeBottomAction = false,
  interactiveJs = "",
}) {
  console.log(`=== Building ${packageId} (${cnName}) ===`);
  const packageRoot = path.join(packagesDir, packageId);
  const zipFile = path.join(packagesDir, packageId + ".zip");
  const demoDir = path.join(packageRoot, "demo");

  // 计算画板高度：
  // mine: 扣掉顶栏、状态栏和底栏
  // uninstall: 扣掉顶栏和状态栏，保留底部 button 操作栏
  const boards = [
    { id: "phone", label: "Phone", kind: "phone", width: 360, height: 800 },
    { id: "pad-portrait", label: "Pad 竖屏", kind: "pad", width: 800, height: 1280 },
    { id: "pad-landscape", label: "Pad 横屏", kind: "pad", width: 1280, height: 800 },
  ].map((b) => {
    const metrics = shellMetrics[b.kind] || {};
    const top = (metrics.statusBar?.height || 0) + (metrics.titleBar?.height || 0);
    const bottom = includeBottomAction ? 0 : (metrics.bottomNav?.height || metrics.bottomAction?.height || 88);
    const contentHeight = b.height - top - bottom;
    return { ...b, contentHeight };
  });

  const scrollMarkup = {};
  for (const b of boards) {
    const file = path.join(devPreviewDir, `${screenId}--${b.id}.html`);
    const rawHtml = fs.readFileSync(file, "utf8");
    scrollMarkup[b.id] = transformAssets(extractContent(rawHtml, b.id, screenId));
  }

  const deviceNav = (current) => {
    const entries = [
      { id: "all", label: "总览", href: "./index.html" },
      ...boards.map((f) => ({
        id: f.id,
        label: f.label,
        href: "./" + f.id + ".html",
      })),
    ];
    return entries
      .map(
        (e) =>
          `<a href="${e.href}"${e.id === current ? ' class="active"' : ""}>${e.label}${
            e.id === current ? "（当前）" : ""
          }</a>`
      )
      .join("");
  };

  const modalHtml = (frame) => includeBottomAction ? `
    <div class="dp-uninstall-modal-backdrop is-${frame.kind === "pad" ? "pad" : "phone"}" style="display:none;" id="modalBackdrop-${frame.id}">
      <div class="dp-uninstall-modal-card" role="dialog" aria-modal="true">
        <div class="dp-uninstall-modal-header">
          <img src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPGcgaWQ9ImljX3dhcm5pbmdfY2lyY2xlIj4KPHBhdGggaWQ9IlVuaW9uIiBkPSJNMTIgMkMyLjM5OTUzIDIgMiAyLjM5OTUzIDIgMTJDMiAyMS42MDA1IDIzLjk5OTUgMjIgMTIgMjJDMjEuNjAwNSAyMiAyMiAyMS42MDA1IDIyIDEyQzIyIDIuMzk5NTMgMjEuNjAwNSAyIDEyIDJaTTExIDYuNUMxMS44Mjg0IDYuNSAxMi41IDcuMTcxNTcgMTIuNSA4VjEyLjVDMTIuNSAxMy4zMjg0IDExLjgyODQgMTQgMTEgMTRDMTAuMTcxNiAxNCA5LjUgMTMuMzI4NCA5LjUgMTIuNVY4QzkuNSA3LjE3MTU3IDEwLjE3MTYgNi41IDExIDYuNVpNMTIgMTYuNUMxMS4xNzE2IDE2LjUgMTAuNSAxNy4xNzE2IDEwLjUgMThDMTAuNSAxOC44Mjg0IDExLjE3MTYgMTkuNSAxMiAxOS41QzEyLjgyODQgMTkuNSAxMy41IDE4LjgyODQgMTMuNSAxOEMxMy41IDE3LjE3MTYgMTIuODI4NCAxNi41IDEyIDE2LjVaIiBmaWxsPSIjRjY0QzRDIi8+CjwvZz4KPC9zdmc+Cg==" alt="" class="dp-uninstall-modal-icon" />
          <h4 class="dp-uninstall-modal-title">确认卸载选中的应用？</h4>
          <p class="dp-uninstall-modal-desc">卸载后聊天记录、文件等数据将无法恢复。</p>
        </div>
        <div class="dp-uninstall-modal-actions">
          <div class="dp-uninstall-modal-check-row" role="checkbox" aria-checked="false">
            <span class="dp-uninstall-modal-check-box">
              <span class="dp-uninstall-modal-check-tick" aria-hidden="true" style="display:none;"></span>
            </span>
            <span class="dp-uninstall-modal-check-text">卸载后聊天记录、文件等数据将无法恢复</span>
          </div>
          <div class="dp-uninstall-modal-buttons">
            ${(frame.kind === "pad" ? [`<button type="button" class="ds-button-specimen appearance-default size-l dp-uninstall-modal-btn-cancel">取消</button>`, `<button type="button" class="ds-button-specimen appearance-green size-l state-disabled dp-uninstall-modal-btn-confirm" disabled>确认卸载</button>`] : [`<button type="button" class="ds-button-specimen appearance-green size-l state-disabled dp-uninstall-modal-btn-confirm" disabled>确认卸载</button>`, `<button type="button" class="ds-button-specimen appearance-default size-l dp-uninstall-modal-btn-cancel">取消</button>`]).join("")}
          </div>
        </div>
      </div>
    </div>` : "";

  const boardHtml = (frame) => `      <article class="cc-board">
        <header class="cc-board-head">
          <strong>${frame.label}</strong>
          <span>${frame.width} × ${frame.contentHeight}dp · ${includeBottomAction ? "内容区 + 底部操作栏" : "内容区"}</span>
        </header>
        <div class="cc-board-body dp-frame" data-${screenId}-board="${frame.id}" style="--dp-frame-width:${frame.width}px;--dp-frame-height:${frame.contentHeight}px;height:${frame.contentHeight}px;position:relative;">
          <div class="dp-frame dp-frame-${frame.kind} dp-frame-${frame.id}" data-screen="${screenId}" data-frame="${frame.id}" style="--dp-frame-width:${frame.width}px;--dp-frame-height:${frame.contentHeight}px;height:100%;position:relative;">
            ${scrollMarkup[frame.id]}
            ${modalHtml(frame)}
          </div>
        </div>
      </article>`;

  const renderPage = ({ title, navCurrent, markup }) => `<!doctype html>
<html lang="zh-CN" data-theme="light">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${title}</title>
  <link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E%3Crect width='16' height='16' rx='4' fill='%23000'/%3E%3C/svg%3E" />
  <link rel="stylesheet" href="./tokens.css" />
  <link rel="stylesheet" href="./app.css" />
  <style>
    html, body { margin: 0; padding: 0; }
    body { min-width: 320px; background: var(--color-ui-basic-bg-base-2); color: var(--color-ui-basic-text-1); font-family: var(--font-system); }
    .cc-shell { min-height: 100vh; padding: var(--android-size-24); }
    .cc-toolbar { display: flex; flex-wrap: wrap; align-items: flex-end; justify-content: space-between; gap: var(--android-size-12); max-width: 1440px; margin: 0 auto var(--android-size-20); }
    .cc-toolbar h1 { margin: 0; font-size: var(--android-size-24); }
    .cc-toolbar p { margin: var(--android-size-8) 0 0; color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    .cc-controls { display: flex; gap: var(--android-size-8); }
    .cc-controls button { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-size-16); font: inherit; cursor: pointer; }
    .cc-controls button.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .cc-devices { display: flex; flex-wrap: wrap; gap: var(--android-size-8); max-width: 1440px; margin: 0 auto var(--android-size-20); }
    .cc-devices a { border: 1px solid var(--color-ui-basic-line-2); border-radius: var(--android-r-m1); background: var(--color-ui-basic-bg-base-3); color: var(--color-ui-basic-text-1); padding: var(--android-size-8) var(--android-size-16); font-size: var(--android-size-12); text-decoration: none; }
    .cc-devices a.active { border-color: var(--color-functional-green-6); color: var(--color-functional-green-6); }
    .cc-canvas { display: flex; flex-direction: column; gap: var(--android-size-24); max-width: 1440px; margin: 0 auto; overflow-x: auto; }
    .cc-board { display: grid; gap: var(--android-size-8); justify-items: start; }
    .cc-board-head { display: flex; align-items: baseline; gap: var(--android-size-12); }
    .cc-board-head strong { font-size: var(--android-size-16); }
    .cc-board-head span { color: var(--color-ui-basic-text-2); font-size: var(--android-size-12); }
    .cc-board-body.dp-frame { box-shadow: inset 0 0 0 1px var(--color-ui-basic-line-2); border-radius: var(--android-r-l1); overflow: hidden; background: var(--color-ui-basic-bg-base-1); }
    @media (max-width: 480px) {
      .cc-shell { padding: var(--android-size-8); }
    }
  </style>
</head>
<body>
  <main class="cc-shell">
    <div class="cc-toolbar">
      <div>
        <h1>${title}</h1>
        <p>${description}</p>
      </div>
      <div class="cc-controls">
        <button type="button" data-theme="light" class="active">Light</button>
        <button type="button" data-theme="dark">Dark</button>
      </div>
    </div>
    <nav class="cc-devices">${deviceNav(navCurrent)}</nav>
    <section class="cc-canvas">
      ${markup}
    </section>
  </main>
  <script src="./app.js"></script>
  <script>
    function applyTheme(next) {
      var root = document.documentElement;
      if (!root || root.dataset.theme === next) return;
      root.dataset.theme = next;
    }
    document.querySelectorAll(".cc-controls [data-theme]").forEach(function (button) {
      button.addEventListener("click", function () {
        applyTheme(button.dataset.theme);
        document.querySelectorAll(".cc-controls [data-theme]").forEach(function (item) {
          item.classList.toggle("active", item === button);
        });
      });
    });
  </script>
</body>
</html>
`;

  fs.mkdirSync(demoDir, { recursive: true });
  fs.mkdirSync(path.join(demoDir, "assets", "apps"), { recursive: true });
  fs.mkdirSync(path.join(demoDir, "assets", "device-preview", "mine"), { recursive: true });
  fs.mkdirSync(path.join(demoDir, "icons", "figma", "minigames"), { recursive: true });

  fs.writeFileSync(
    path.join(demoDir, "index.html"),
    renderPage({
      title: cnName,
      navCurrent: "all",
      markup: boards.map(boardHtml).join("\n"),
    })
  );

  for (const b of boards) {
    fs.writeFileSync(
      path.join(demoDir, `${b.id}.html`),
      renderPage({
        title: `${cnName} · ${b.label}`,
        navCurrent: b.id,
        markup: boardHtml(b),
      })
    );
  }

  fs.writeFileSync(path.join(demoDir, "app.css"), baseCss);
  fs.copyFileSync(path.join(projectRoot, "generated", "tokens.css"), path.join(demoDir, "tokens.css"));
  fs.writeFileSync(path.join(demoDir, "app.js"), interactiveJs);

  copyTree(
    path.join(projectRoot, "public", "device-preview", "mine"),
    path.join(demoDir, "assets", "device-preview", "mine")
  );
  copyTree(
    path.join(projectRoot, "public", "icons", "figma", "minigames"),
    path.join(demoDir, "icons", "figma", "minigames")
  );
  const appsMedia = path.join(projectRoot, "generated", "device-preview", "media", "apps");
  for (const file of fs.readdirSync(appsMedia)) {
    if (file.endsWith(".png")) {
      fs.copyFileSync(path.join(appsMedia, file), path.join(demoDir, "assets", "apps", file));
    }
  }

  const specPath = path.join(packageRoot, "spec.json");
  const spec = fs.existsSync(specPath) ? JSON.parse(fs.readFileSync(specPath, "utf8")) : {};
  Object.assign(spec, {
    id: packageId,
    group_type_code,
    group_type_name,
    name: cnName,
    cnName,
    description,
    demo: {
      entry: "demo/index.html",
      pages: {
        overview: "demo/index.html",
        phone: "demo/phone.html",
        "pad-portrait": "demo/pad-portrait.html",
        "pad-landscape": "demo/pad-landscape.html",
      },
    },
    boards: boards.map((f) => ({
      frame: f.id,
      label: f.label,
      width: f.width,
      contentHeight: f.contentHeight,
    })),
  });
  fs.writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");

  const manifestFiles = [
    ...listFiles(packageRoot).map((f) => path.relative(packageRoot, f).split(path.sep).join("/")),
    "DELIVERY_MANIFEST.json",
  ].sort();
  fs.writeFileSync(
    path.join(packageRoot, "DELIVERY_MANIFEST.json"),
    JSON.stringify(
      {
        package: packageId,
        group_type_code,
        group_type_name,
        name: cnName,
        generatedAt: new Date().toISOString(),
        androidLayout: spec.androidLayout || `android/components/lenovo_${group_type_code}.xml`,
        baseContract: {
          codeXml: "tokens/code.xml",
          lightDarkPaired: true,
          responsive: ["Phone", "Pad 竖屏", "Pad 横屏"],
        },
        files: manifestFiles,
      },
      null,
      2
    ) + "\n"
  );

  fs.rmSync(zipFile, { force: true });
  execFileSync("zip", ["-qr", zipFile, packageId], { cwd: packagesDir });
  const desktopPkgDir = path.join(desktopDir, packageId);
  fs.rmSync(desktopPkgDir, { recursive: true, force: true });
  copyTree(packageRoot, desktopPkgDir);
  const desktopZip = path.join(desktopDir, packageId + ".zip");
  fs.rmSync(desktopZip, { force: true });
  fs.copyFileSync(zipFile, desktopZip);

  console.log(`✅ ${packageId} build complete: ${zipFile} (${fs.statSync(zipFile).size} bytes)`);
}

// 空间管理交互逻辑（行勾选、统计、一键卸载唤起二次确认弹窗、弹窗复选框与确认按钮交互）
const uninstallJs = `
document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".dp-frame[data-screen='uninstall']").forEach(function (frame) {
    var bottomBtn = frame.querySelector(".bottom-action-demo-button");
    var modalBackdrop = frame.querySelector(".dp-uninstall-modal-backdrop");
    var modalCheckRow = frame.querySelector(".dp-uninstall-modal-check-row");
    var modalConfirmBtn = frame.querySelector(".dp-uninstall-modal-btn-confirm");
    var modalCancelBtn = frame.querySelector(".dp-uninstall-modal-btn-cancel");

    function updateStats() {
      var rows = frame.querySelectorAll(".dp-uninstall-row");
      var selectedCount = 0;
      var totalMb = 0;
      rows.forEach(function (r, idx) {
        if (r.getAttribute("aria-checked") === "true") {
          selectedCount++;
          var metaText = r.querySelector(".dp-uninstall-meta") ? r.querySelector(".dp-uninstall-meta").textContent : "";
          var mb = parseInt(metaText, 10) || 80;
          totalMb += mb;
        }
      });

      if (bottomBtn) {
        if (selectedCount > 0) {
          bottomBtn.textContent = "一键卸载（" + selectedCount + "个，" + (totalMb >= 1024 ? (totalMb / 1024).toFixed(1) + "GB" : totalMb + "MB") + "）";
          bottomBtn.removeAttribute("disabled");
          bottomBtn.style.opacity = "1";
          bottomBtn.style.cursor = "pointer";
        } else {
          bottomBtn.textContent = "一键卸载";
          bottomBtn.setAttribute("disabled", "true");
          bottomBtn.style.opacity = "0.5";
          bottomBtn.style.cursor = "default";
        }
      }
    }

    // 1. 列表行点击
    frame.querySelectorAll(".dp-uninstall-row").forEach(function (row) {
      row.addEventListener("click", function (e) {
        var isChecked = row.getAttribute("aria-checked") === "true";
        var next = !isChecked;
        row.setAttribute("aria-checked", next ? "true" : "false");
        var btn = row.querySelector(".dp-checkbox");
        var box = row.querySelector(".dp-checkbox-box");
        if (btn) btn.classList.toggle("is-checked", next);
        if (box) {
          var existingCheck = box.querySelector(".dp-checkbox-check");
          if (next && !existingCheck) {
            var check = document.createElement("span");
            check.className = "dp-checkbox-check";
            check.setAttribute("aria-hidden", "true");
            box.appendChild(check);
          } else if (!next && existingCheck) {
            existingCheck.remove();
          }
        }
        updateStats();
      });
    });

    // 2. Chips 联动
    frame.querySelectorAll(".dp-chips-m-track .dp-chip-m").forEach(function (chip, idx) {
      chip.addEventListener("click", function () {
        chip.parentElement.querySelectorAll(".dp-chip-m").forEach(function (c) {
          c.classList.remove("is-active");
          c.setAttribute("aria-selected", "false");
        });
        chip.classList.add("is-active");
        chip.setAttribute("aria-selected", "true");

        var rows = frame.querySelectorAll(".dp-uninstall-row");
        rows.forEach(function (row, rIdx) {
          var select = false;
          if (idx === 1 && (rIdx >= 3 && rIdx <= 5)) select = true;
          if (idx === 2 && (rIdx === 0 || rIdx === 1)) select = true;
          row.setAttribute("aria-checked", select ? "true" : "false");
          var btn = row.querySelector(".dp-checkbox");
          var box = row.querySelector(".dp-checkbox-box");
          if (btn) btn.classList.toggle("is-checked", select);
          if (box) {
            var existingCheck = box.querySelector(".dp-checkbox-check");
            if (select && !existingCheck) {
              var check = document.createElement("span");
              check.className = "dp-checkbox-check";
              check.setAttribute("aria-hidden", "true");
              box.appendChild(check);
            } else if (!select && existingCheck) {
              existingCheck.remove();
            }
          }
        });
        updateStats();
      });
    });

    // 3. 点击一键卸载唤起弹窗
    if (bottomBtn && modalBackdrop) {
      bottomBtn.addEventListener("click", function () {
        if (bottomBtn.getAttribute("disabled")) return;
        modalBackdrop.style.display = "flex";
        // 重置弹窗内复选框
        if (modalCheckRow) {
          modalCheckRow.setAttribute("aria-checked", "false");
          modalCheckRow.classList.remove("is-checked");
          var tick = modalCheckRow.querySelector(".dp-uninstall-modal-check-tick");
          if (tick) tick.style.display = "none";
        }
        if (modalConfirmBtn) {
          modalConfirmBtn.classList.add("state-disabled");
          modalConfirmBtn.setAttribute("disabled", "true");
        }
      });

      // 弹窗复选框点击
      if (modalCheckRow) {
        modalCheckRow.addEventListener("click", function () {
          var isChecked = modalCheckRow.getAttribute("aria-checked") === "true";
          var next = !isChecked;
          modalCheckRow.setAttribute("aria-checked", next ? "true" : "false");
          modalCheckRow.classList.toggle("is-checked", next);
          var tick = modalCheckRow.querySelector(".dp-uninstall-modal-check-tick");
          if (tick) tick.style.display = next ? "block" : "none";
          if (modalConfirmBtn) {
            if (next) {
              modalConfirmBtn.classList.remove("state-disabled");
              modalConfirmBtn.removeAttribute("disabled");
            } else {
              modalConfirmBtn.classList.add("state-disabled");
              modalConfirmBtn.setAttribute("disabled", "true");
            }
          }
        });
      }

      // 确认卸载
      if (modalConfirmBtn) {
        modalConfirmBtn.addEventListener("click", function () {
          frame.querySelectorAll(".dp-uninstall-row").forEach(function (row) {
            row.setAttribute("aria-checked", "false");
            var btn = row.querySelector(".dp-checkbox");
            var box = row.querySelector(".dp-checkbox-box");
            if (btn) btn.classList.remove("is-checked");
            if (box) {
              var existingCheck = box.querySelector(".dp-checkbox-check");
              if (existingCheck) existingCheck.remove();
            }
          });
          updateStats();
          modalBackdrop.style.display = "none";
        });
      }

      // 取消与遮罩点击
      if (modalCancelBtn) {
        modalCancelBtn.addEventListener("click", function () {
          modalBackdrop.style.display = "none";
        });
      }
      modalBackdrop.addEventListener("click", function (e) {
        if (e.target === modalBackdrop) {
          modalBackdrop.style.display = "none";
        }
      });
    }

    updateStats();
  });
});
`;

function run() {
  buildPackage({
    packageId: "v2_mine_management",
    group_type_code: "v2_mine_management",
    group_type_name: "V2-我的主页-核心管理卡片组",
    cnName: "我的主页 · 内容区",
    description: "我的主页内容区：待更新/下载管理卡、空间管理入口卡、小游戏货架、壁纸货架、其他服务及继续探索推荐列表。",
    screenId: "mine",
    includeBottomAction: false,
    interactiveJs: "",
  });

  buildPackage({
    packageId: "v2_storage_uninstall",
    group_type_code: "v2_storage_uninstall",
    group_type_name: "V2-空间管理与卸载确认弹窗",
    cnName: "空间管理 · 内容区与底部操作栏",
    description: "空间管理内容区：存储空间用量卡 + 筛选Chips + 多选应用列表 + 底部一键卸载按钮与二次确认弹窗。",
    screenId: "uninstall",
    includeBottomAction: true,
    interactiveJs: uninstallJs,
  });

  fs.writeFileSync(
    path.join(desktopDir, "README.md"),
    `# 我的主页核心管理与空间管理交付包

包含以下两个标准 Android V2 模块交付包（包含真机同源 Demo、标准 Android XML、基础 Tokens 及文档）：

1. **v2_mine_management.zip** · V2-我的主页-核心管理卡片组（纯内容区）
2. **v2_storage_uninstall.zip** · V2-空间管理与卸载确认弹窗（内容区 + 底部一键卸载操作栏 + 二次确认弹窗）

## Demo 说明
解压后直接双击打开对应包内的 demo/index.html，即可查看：
- Phone / Pad 竖屏 / Pad 横屏多设备画板平铺展示
- 独立的 Phone、Pad 竖屏、Pad 横屏单设备画板
- Light / Dark 主题实时切换
- 空间管理底部常驻「一键卸载」操作栏，实时联动选中数量与大小统计，支持唤起二次确认弹窗
`
  );
  console.log("All packages built and synced to desktop successfully!");
}

run();

