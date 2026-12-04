#!/usr/bin/env node
/* 搜索页交付包：页面主包 + 两个组件增补包。输出到桌面固定目录。
 *
 * 用法：node scripts/build-search-delivery.mjs
 * 产物：~/Desktop/Lenovo-搜索页交付-20261029/
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import crypto from "node:crypto";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import {
  contentResultXml,
  contentSearchXml,
  deliveryHeader,
  floatBgXml,
  floatShellXml,
  iconTextRowXml,
  mediaItemBgXml,
  mediaItemXml,
  mediaListXml,
  moreLikeBgXml,
  moreLikeXml,
  moreLikeAnchorXml,
  padHeaderXml,
  padPortraitHeaderXml,
  phoneHeaderXml,
  padResultHeaderXml,
  pageXml,
  promoBgXml,
  promoRowXml,
  resultRowXml,
  resultXml,
  v03RowXml,
  v05RowXml,
} from "./search-delivery-templates.mjs";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const packages = path.join(projectRoot, "generated", "packages");
const androidRoot = path.join(projectRoot, "generated", "android");
const shots = "/tmp/search-shots";
const outRoot = path.join(os.homedir(), "Desktop", "Lenovo-搜索页交付-20261029");
const pageRoot = path.join(outRoot, "01-search-page");
const depsRoot = path.join(outRoot, "deps");

const write = (file, text) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, text);
};
const copy = (from, to) => {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
};
const copyTree = (from, to) => {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
};
/* 同名资源以先到的为准；重复内容直接跳过，内容不同则打印出来人工确认。 */
const mergeResources = (from, to, conflicts) => {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) {
      mergeResources(source, target, conflicts);
      continue;
    }
    if (!fs.existsSync(target)) {
      fs.copyFileSync(source, target);
      continue;
    }
    const a = fs.readFileSync(source);
    const b = fs.readFileSync(target);
    if (!a.equals(b)) conflicts.push(path.relative(outRoot, target));
  }
};
const rel = (file) => path.relative(projectRoot, file).split(path.sep).join("/");
const sha = (file) => crypto.createHash("sha256").update(fs.readFileSync(file)).digest("hex");
const walk = (dir) => {
  const files = [];
  const visit = (current) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) visit(full);
      else files.push(full);
    }
  };
  visit(dir);
  return files.sort();
};
const manifest = (root, meta) => ({
  ...meta,
  generatedAt: "2026-10-29",
  files: walk(root).map((file) => ({
    path: path.relative(root, file).split(path.sep).join("/"),
    bytes: fs.statSync(file).size,
    sha256: sha(file),
  })),
});

fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(pageRoot, { recursive: true });
fs.mkdirSync(depsRoot, { recursive: true });
fs.mkdirSync(path.join(outRoot, "zips"), { recursive: true });

/* ---- 1. 组件增补包：保留原包结构，追加搜索页用到的变体 ---- */
const depSpecs = {
  "02-list-item-app": "list-item-app",
  "03-list-ite-text": "list-ite-text",
};
for (const [folder, id] of Object.entries(depSpecs)) {
  copyTree(path.join(packages, id), path.join(depsRoot, folder));
}
const baseListItemReadme = fs.readFileSync(path.join(packages, "list-item-app", "README.md"), "utf8");
const baseListTextReadme = fs.readFileSync(path.join(packages, "list-ite-text", "README.md"), "utf8");

const listItemRoot = path.join(depsRoot, "02-list-item-app");
for (const [from, to] of [
  [path.join(packages, "accessory-image", "android", "drawable", "lenovo_accessory_image_appicon_bg.xml"), path.join(listItemRoot, "android", "drawable", "lenovo_accessory_image_appicon_bg.xml")],
  [path.join(packages, "button", "android", "drawable", "lenovo_button_default_selector.xml"), path.join(listItemRoot, "android", "drawable", "lenovo_button_default_selector.xml")],
  [path.join(packages, "button", "android", "drawable", "lenovo_button_secondary_bg.xml"), path.join(listItemRoot, "android", "drawable", "lenovo_button_secondary_bg.xml")],
  [path.join(packages, "button", "android", "drawable", "lenovo_button_secondary_pressed_bg.xml"), path.join(listItemRoot, "android", "drawable", "lenovo_button_secondary_pressed_bg.xml")],
  [path.join(packages, "button", "android", "drawable", "lenovo_button_secondary_disabled_bg.xml"), path.join(listItemRoot, "android", "drawable", "lenovo_button_secondary_disabled_bg.xml")],
  [path.join(packages, "button", "android", "color", "lenovo_button_default_text.xml"), path.join(listItemRoot, "android", "color", "lenovo_button_default_text.xml")],
]) copy(from, to);
for (const [file, green4, green6] of [
  [path.join(listItemRoot, "android", "base-colors", "values", "colors.xml"), "#8002C376", "#02C376"],
  [path.join(listItemRoot, "android", "base-colors", "values-night", "colors.xml"), "#9939D694", "#39D694"],
]) {
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes("functional_green_6")) {
    fs.writeFileSync(file, text.replace("</resources>", `    <color name="functional_green_4">${green4}</color>\n    <color name="functional_green_6">${green6}</color>\n</resources>`));
  }
}
write(path.join(listItemRoot, "android", "components", "lenovo_list_app_item_v05.xml"), v05RowXml);
write(path.join(listItemRoot, "android", "components", "lenovo_list_app_item_v03.xml"), v03RowXml);
for (const file of [
  path.join(listItemRoot, "android", "responsive", "values", "dimens.xml"),
  path.join(listItemRoot, "android", "responsive", "values-sw600dp", "dimens.xml"),
]) {
  const text = fs.readFileSync(file, "utf8");
  if (!text.includes("v2_list_divider_inset_end")) {
    const value = file.includes("sw600dp") ? "16dp" : "8dp";
    fs.writeFileSync(file, text.replace(
      "</resources>",
      `    <dimen name="v2_list_divider_inset_end">${value}</dimen>\n</resources>`,
    ));
  }
}

const listItemSpecFile = path.join(listItemRoot, "spec.json");
const listItemSpec = JSON.parse(fs.readFileSync(listItemSpecFile, "utf8"));
listItemSpec.variants.push(
  {
    name: "应用列表 / Page V05 · 搜索中",
    width: "fill",
    height: 80,
    resource: "@layout/lenovo_list_app_item_v05",
    note: "50 图标；名称 + 安装次数 / 大小两个字段；无 DividerInRow。",
  },
  {
    name: "应用列表 / Page V03 · 搜索结果",
    width: "fill",
    height: 80,
    resource: "@layout/lenovo_list_app_item_v03",
    note: "50 图标；名称 + 安装次数 / 大小 + 一句话描述；带 DividerInRow。",
  },
);
listItemSpec.rules.push(
  "搜索页 V03 / V05 使用 50dp 图标，图标在 80dp Icon 区内居中；文本起点仍为 x=80dp，与 V01-V05 对齐。",
  "V05 只有应用名称与安装信息两个字段，不画 DividerInRow；V03 增加一句话描述，保留 DividerInRow。",
  "DividerInRow 左端从 x=80dp 起，右端收进 list_item_gap：Phone 8dp / Pad 16dp。",
);
fs.writeFileSync(listItemSpecFile, JSON.stringify(listItemSpec, null, 2) + "\n");
write(path.join(listItemRoot, "README.md"), `${baseListItemReadme}

---

# 搜索页增补 · ListItemApp Page V03 / V05

在原组件包基础上追加两个搜索页变体：

说明：基础 Page 仍是 56 图标；搜索页新增的 V03 / V05 使用 50 图标，二者并存，不覆盖原变体。

- Page V05：50dp 图标、应用名称 + 安装次数 / 大小两个字段、无 DividerInRow，用于搜索中联想列表。
- Page V03：50dp 图标、应用名称 + 安装次数 / 大小 + 一句话描述、带 DividerInRow，用于搜索结果列表。

## 变体文件

- \`android/components/lenovo_list_app_item_v05.xml\`
- \`android/components/lenovo_list_app_item_v03.xml\`

## 关键规则

- 行高固定 80dp，图标 50dp，在 80dp Icon 区内居中；文本列仍从 x=80dp 起。
- 右侧安装按钮 M，文本与按钮间距 8dp，行右内距 12dp。
- V03 的 DividerInRow 0.6dp，左起 80dp，右端收进 8 / 16dp。
- 应用名称 \`ui-basic/text/1\`，安装信息与描述 \`ui-basic/text/2\`。
- 搜索页命中关键词时只把命中的字符染 \`functional/green/6\`，字号字重不变。

Demo 与截图以主包 \`01-search-page/demo\` 为准；本包 Demo 仍是原组件页样件。
`);
write(path.join(listItemRoot, "DELIVERY_MANIFEST.json"), JSON.stringify(manifest(listItemRoot, {
  id: "list-item-app",
  name: "List ListItemApp 应用列表项 · 搜索页增补",
  group_type_code: "v2_list_item_app_search",
  group_type_name: "V2-应用列表项·搜索页增补",
}), null, 2) + "\n");
write(path.join(listItemRoot, "CHANGELOG.md"), `# CHANGELOG

## 2026-10-29

- 追加 Page V05（搜索中）与 Page V03（搜索结果）两个变体。
- 补充 50dp 图标、双字段 / 三字段、DividerInRow 规则。
`);

const listTextRoot = path.join(depsRoot, "03-list-ite-text");
copy(
  path.join(packages, "search", "android", "drawable", "ic_search_outline.xml"),
  path.join(listTextRoot, "android", "drawable", "ic_search_outline.xml"),
);
write(path.join(listTextRoot, "android", "components", "lenovo_list_ite_text_icon.xml"), iconTextRowXml);
const listTextSpecFile = path.join(listTextRoot, "spec.json");
const listTextSpec = JSON.parse(fs.readFileSync(listTextSpecFile, "utf8"));
listTextSpec.variants.push({
  name: "ListIteText S · icon 变体",
  width: "fill",
  height: 40,
  resource: "@layout/lenovo_list_ite_text_icon",
  note: "16dp 搜索图标 + 四周 12dp 形成 40 x 40 行首区域；图标与文本间距 0。",
});
listTextSpec.rules.push(
  "icon 变体固定 40dp 高；行首 40 x 40，16dp 图标颜色 ui-basic/text/1。",
  "图标区与文本区间距 0；整块左右仍在外部套 app_grid_padding（Phone 4 / Pad 18）。",
  "分割线 0.6dp 紧贴 40dp 容器底部，从文本列左缘开始向右延伸；末行不画。",
);
fs.writeFileSync(listTextSpecFile, JSON.stringify(listTextSpec, null, 2) + "\n");
write(path.join(listTextRoot, "README.md"), `${baseListTextReadme}

---

# 搜索页增补 · ListIteText S icon

在原有 S 行基础上追加 icon 变体，用于搜索中联想词。

- \`android/components/lenovo_list_ite_text_icon.xml\`
- 行高 40dp；行首 40 x 40 = 16dp 图标 + 四周 12dp。
- 图标颜色 \`ui-basic/text/1\`；图标区与文本区间距 0。
- 分割线 0.6dp 紧贴 40dp 容器底部，从文本列左缘开始；末行不画。
- 整块左右由外部 \`app_grid_padding\` 控制，组件本身不再加左右内距。
`);
write(path.join(listTextRoot, "DELIVERY_MANIFEST.json"), JSON.stringify(manifest(listTextRoot, {
  id: "list-ite-text",
  name: "List ListIteText · 搜索页 icon 增补",
  group_type_code: "v2_list_ite_text_search",
  group_type_name: "V2-文本列表项·搜索页增补",
}), null, 2) + "\n");
write(path.join(listTextRoot, "CHANGELOG.md"), `# CHANGELOG

## 2026-10-29

- 追加 ListIteText S 的 icon 行首变体。
`);

/* ---- 2. 页面主包：只带页面自有资源；依赖组件由 layoutDependencies 指向 ---- */
const conflictList = [];
copy(path.join(androidRoot, "code.xml"), path.join(pageRoot, "tokens", "code.xml"));
copy(path.join(androidRoot, "component-resources.xml"), path.join(pageRoot, "tokens", "component-resources.xml"));

write(path.join(pageRoot, "android", "drawable", "lenovo_v2_search_promo_bg.xml"), promoBgXml);
write(path.join(pageRoot, "android", "drawable", "lenovo_v2_search_more_like_bg.xml"), moreLikeBgXml);
write(path.join(pageRoot, "android", "drawable", "lenovo_v2_search_more_like_anchor_bg.xml"), moreLikeAnchorXml);
write(path.join(pageRoot, "android", "drawable", "lenovo_v2_search_float_bg.xml"), floatBgXml);
write(path.join(pageRoot, "android", "drawable", "lenovo_v2_search_media_item_bg.xml"), mediaItemBgXml);

const components = path.join(pageRoot, "android", "components");
write(path.join(components, "lenovo_v2_search_page.xml"), pageXml({ headerInclude: "lenovo_v2_search_page_header_phone" }));
write(path.join(components, "lenovo_v2_search_page_result.xml"), resultXml({ headerInclude: "lenovo_v2_search_page_result_header_phone" }));
write(path.join(components, "lenovo_v2_search_page_content_search.xml"), contentSearchXml());
write(path.join(components, "lenovo_v2_search_page_content_result.xml"), contentResultXml);
write(path.join(components, "lenovo_v2_search_page_result_row.xml"), resultRowXml);
write(path.join(components, "lenovo_v2_search_page_result_promo.xml"), promoRowXml);
write(path.join(components, "lenovo_v2_search_page_result_media.xml"), mediaListXml);
write(path.join(components, "lenovo_v2_search_page_media_item.xml"), mediaItemXml);
write(path.join(components, "lenovo_v2_search_page_more_like.xml"), moreLikeXml);
write(path.join(components, "lenovo_v2_search_page_float.xml"), floatShellXml);
write(path.join(components, "lenovo_v2_search_page_float_content.xml"), contentSearchXml({
  suggestOnly: true,
  inlinePadding: "v2_search_float_padding_inline",
  topPadding: "v2_search_float_padding_top",
  bottomPadding: "v2_search_float_padding_bottom",
  suggestVisible: true,
}));
write(path.join(components, "lenovo_v2_search_page_pad_header.xml"), padHeaderXml);
write(path.join(components, "lenovo_v2_search_page_pad_portrait_header.xml"), padPortraitHeaderXml());
write(path.join(components, "lenovo_v2_search_page_pad_portrait_result_header.xml"), padPortraitHeaderXml({ showClear: false }));
write(path.join(components, "lenovo_v2_search_page_header_phone.xml"), phoneHeaderXml());
write(path.join(components, "lenovo_v2_search_page_result_header_phone.xml"), phoneHeaderXml({ showClear: false }));
write(path.join(components, "lenovo_v2_search_page_result_header_pad.xml"), padResultHeaderXml);

/* 限定符布局：同一套结构，只换顶栏和是否带浮窗。 */
write(
  path.join(pageRoot, "android", "layout-sw600dp", "lenovo_v2_search_page.xml"),
  pageXml({ headerInclude: "lenovo_v2_search_page_pad_portrait_header" }),
);
write(
  path.join(pageRoot, "android", "layout-sw600dp", "lenovo_v2_search_page_result.xml"),
  resultXml({ headerInclude: "lenovo_v2_search_page_pad_portrait_result_header" }),
);
write(
  path.join(pageRoot, "android", "layout-sw600dp-land", "lenovo_v2_search_page.xml"),
  pageXml({ headerInclude: "lenovo_v2_search_page_pad_header", floatHost: true, floatOnly: true }),
);
write(
  path.join(pageRoot, "android", "layout-sw600dp-land", "lenovo_v2_search_page_result.xml"),
  resultXml({ headerInclude: "lenovo_v2_search_page_result_header_pad" }),
);

write(path.join(pageRoot, "android", "responsive", "values", "v2_search_dimens.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Phone 360 x 800：结果 1 列，左右 4，键盘 294。 -->
    <dimen name="v2_search_padding_inline">4dp</dimen>
    <dimen name="v2_search_padding_top">86dp</dimen>
    <dimen name="v2_search_padding_bottom">342dp</dimen>
    <dimen name="v2_search_result_padding_bottom">64dp</dimen>
    <dimen name="v2_search_keyboard_height">294dp</dimen>
    <dimen name="v2_search_top_overlay_height">144dp</dimen>
    <dimen name="v2_search_bottom_overlay_height">80dp</dimen>
    <dimen name="v2_search_section_gap">16dp</dimen>
    <dimen name="v2_search_float_padding_inline">4dp</dimen>
    <dimen name="v2_search_float_padding_top">0dp</dimen>
    <dimen name="v2_search_float_padding_bottom">297dp</dimen>
    <dimen name="v2_search_float_width">0dp</dimen>
    <dimen name="v2_search_float_inset_end">0dp</dimen>
    <dimen name="v2_search_float_top">0dp</dimen>
    <dimen name="v2_search_more_like_outer_inline">10dp</dimen>
    <dimen name="v2_search_pad_search_width">344dp</dimen>
    <!-- 结果页顶栏搜索框 344；结果页上开的浮窗输入框 288，左缘与结果页框对齐。 -->
    <dimen name="v2_search_result_pad_search_width">344dp</dimen>
    <integer name="v2_search_result_columns">1</integer>
</resources>
`);
write(path.join(pageRoot, "android", "responsive", "values-sw600dp", "v2_search_dimens.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Pad 竖屏 800 x 1280：结果 2 列，左右 18，键盘 435。 -->
    <dimen name="v2_search_padding_inline">18dp</dimen>
    <dimen name="v2_search_padding_top">86dp</dimen>
    <dimen name="v2_search_padding_bottom">483dp</dimen>
    <dimen name="v2_search_result_padding_bottom">64dp</dimen>
    <dimen name="v2_search_keyboard_height">435dp</dimen>
    <dimen name="v2_search_top_overlay_height">144dp</dimen>
    <dimen name="v2_search_bottom_overlay_height">80dp</dimen>
    <dimen name="v2_search_section_gap">16dp</dimen>
    <dimen name="v2_search_float_padding_inline">4dp</dimen>
    <dimen name="v2_search_float_padding_top">0dp</dimen>
    <dimen name="v2_search_float_padding_bottom">297dp</dimen>
    <dimen name="v2_search_float_width">0dp</dimen>
    <dimen name="v2_search_float_inset_end">0dp</dimen>
    <dimen name="v2_search_float_top">0dp</dimen>
    <dimen name="v2_search_more_like_outer_inline">12dp</dimen>
    <dimen name="v2_search_pad_search_width">344dp</dimen>
    <!-- 结果页顶栏搜索框 344；结果页上开的浮窗输入框 288，左缘与结果页框对齐。 -->
    <dimen name="v2_search_result_pad_search_width">344dp</dimen>
    <integer name="v2_search_result_columns">2</integer>
</resources>
`);
write(path.join(pageRoot, "android", "responsive", "values-sw600dp-land", "v2_search_dimens.xml"), `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Pad 横屏 1280 x 800：结果 3 列，左右 18，键盘 249；搜索前 / 中为宽 400 的浮窗
         （顶 94、右 30、底 30 两端锚定，高度随屏幕可用高度推出，1280 x 800 上为 676）。 -->
    <dimen name="v2_search_padding_inline">18dp</dimen>
    <dimen name="v2_search_padding_top">86dp</dimen>
    <dimen name="v2_search_padding_bottom">297dp</dimen>
    <dimen name="v2_search_result_padding_bottom">64dp</dimen>
    <dimen name="v2_search_keyboard_height">249dp</dimen>
    <dimen name="v2_search_top_overlay_height">144dp</dimen>
    <dimen name="v2_search_bottom_overlay_height">80dp</dimen>
    <dimen name="v2_search_section_gap">16dp</dimen>
    <dimen name="v2_search_float_padding_inline">4dp</dimen>
    <dimen name="v2_search_float_padding_top">0dp</dimen>
    <dimen name="v2_search_float_padding_bottom">297dp</dimen>
    <dimen name="v2_search_float_width">400dp</dimen>
    <dimen name="v2_search_float_inset_end">30dp</dimen>
    <dimen name="v2_search_float_top">94dp</dimen>
    <dimen name="v2_search_more_like_outer_inline">12dp</dimen>
    <dimen name="v2_search_pad_search_width">344dp</dimen>
    <!-- 结果页顶栏搜索框 344；结果页上开的浮窗输入框 288，左缘与结果页框对齐。 -->
    <dimen name="v2_search_result_pad_search_width">344dp</dimen>
    <integer name="v2_search_result_columns">3</integer>
</resources>
`);

const screenshotDir = path.join(pageRoot, "screenshots");
fs.mkdirSync(screenshotDir, { recursive: true });
for (const file of fs.readdirSync(shots)) {
  if (file.endsWith(".png")) copy(path.join(shots, file), path.join(screenshotDir, file));
}

console.log("页面与组件 XML 写入完成");

/* ---- 3. 页面主包的 spec、文档、Demo ---- */
const demoBase = "https://fcw63oyllq.feishu.link/app/app_17f2dkv1ge0/#device-preview";
const demoLink = (frame, screen) => `${demoBase}?frame=${frame}&screen=${screen}&theme=light`;
const screenshotList = fs.readdirSync(screenshotDir).filter((f) => f.endsWith(".png")).sort();

const modules = [
  {
    id: "search-page-shell",
    name: "搜索页壳层与状态机",
    file: "android/components/lenovo_v2_search_page.xml",
    scope: "搜索前 / 搜索中；状态栏 + 搜索栏 + 内容 + 键盘 + 浮窗 + 上下遮罩",
  },
  {
    id: "search-content",
    name: "搜索内容区",
    file: "android/components/lenovo_v2_search_page_content_search.xml",
    scope: "热搜精选、应用榜 / 游戏榜、V05 联想应用行、ListIteText icon 联想词",
  },
  {
    id: "search-result-shell",
    name: "搜索结果页壳层",
    file: "android/components/lenovo_v2_search_page_result.xml",
    scope: "二级页；只读搜索框 + 关闭；整屏列表 + HomeIndicator",
  },
  {
    id: "search-result-list",
    name: "搜索结果列表",
    file: "android/components/lenovo_v2_search_page_content_result.xml",
    scope: "30 条；Phone 1 / Pad 竖屏 2 / Pad 横屏 3 列；行列间距 0",
  },
  {
    id: "search-result-row",
    name: "搜索结果普通行",
    file: "android/components/lenovo_v2_search_page_result_row.xml",
    scope: "ListItemApp Page V03；50 图标 + 名称 + 安装信息 + 描述 + 分割线",
  },
  {
    id: "search-result-promo",
    name: "推广首条",
    file: "android/components/lenovo_v2_search_page_result_promo.xml",
    scope: "80dp、r/m3、functional-2 左到 graphite-1 右、Button V03 绿底",
  },
  {
    id: "search-result-media",
    name: "搜索结果素材轨道",
    file: "android/components/lenovo_v2_search_page_result_media.xml",
    scope: "Phone 第二条；4 种素材组合；9:16 用 3.1，16:9 与视频组合用 1.1",
  },
  {
    id: "search-more-like",
    name: "下载这个应用的人还喜欢",
    file: "android/components/lenovo_v2_search_page_more_like.xml",
    scope: "白卡 r/l1；40 小标题 + AppCollection S 单行；整排插入；4 / 8 / 12 整卡",
  },
  {
    id: "search-float",
    name: "Pad 横屏搜索浮窗",
    file: "android/components/lenovo_v2_search_page_float.xml",
    scope: "宽 400、距右 30、顶 94、距底 30，高度随可用高度推出（1280 x 800 上为 676）；内部回落 Phone 版式；键盘 249 覆盖下沿",
  },
  {
    id: "search-pad-header",
    name: "Pad 横屏顶栏",
    file: "android/components/lenovo_v2_search_page_pad_header.xml",
    scope: "频道 Tab + 搜索 344 + 16 + 下载；浮窗输入框 288；结果页 344 + 16 + 关闭 40",
  },
  {
    id: "list-item-app-v05",
    name: "ListItemApp Page V05",
    file: "deps/02-list-item-app/android/components/lenovo_list_app_item_v05.xml",
    scope: "搜索中；50 图标、两字段、无分割线",
  },
  {
    id: "list-item-app-v03",
    name: "ListItemApp Page V03",
    file: "deps/02-list-item-app/android/components/lenovo_list_app_item_v03.xml",
    scope: "搜索结果；50 图标、三字段、有分割线",
  },
  {
    id: "list-ite-text-icon",
    name: "ListIteText S · icon",
    file: "deps/03-list-ite-text/android/components/lenovo_list_ite_text_icon.xml",
    scope: "搜索中联想词；40 高、16 图标 + 12 内距、text/1、分割线贴底",
  },
];

const spec = {
  id: "search-page",
  pathBase: "交付根目录 Lenovo-搜索页交付-20261029；包内路径相对该目录",
  name: "搜索页",
  cnName: "搜索页三态",
  groupTypeCode: "v2_search_page",
  groupTypeName: "V2-搜索页",
  scope: "搜索前 / 搜索中 / 搜索结果；Phone 360 x 800、Pad 竖屏 800 x 1280、Pad 横屏 1280 x 800",
  frames: [
    {
      id: "phone",
      label: "Phone",
      size: "360x800",
      resultColumns: 1,
      resultRowWidth: 352,
      contentInline: 4,
      suggestApps: 3,
      suggestColumns: 1,
      suggestTerms: 6,
      keyboardHeight: 294,
      moreLikeCards: 4,
      moreLikePeek: 8,
      titleBar: "56dp；输入框自适应；关闭圆钮 40；左右 14",
    },
    {
      id: "pad-portrait",
      label: "Pad 竖屏",
      size: "800x1280",
      resultColumns: 2,
      resultRowWidth: 382,
      contentInline: 18,
      suggestApps: 6,
      suggestColumns: 2,
      suggestTerms: 6,
      keyboardHeight: 435,
      moreLikeCards: 8,
      moreLikePeek: 15,
      titleBar: "56dp；输入框自适应；关闭圆钮 40；左右 30",
    },
    {
      id: "pad-landscape",
      label: "Pad 横屏",
      size: "1280x800",
      resultColumns: 3,
      resultRowWidth: 414,
      contentInline: 18,
      suggestApps: 3,
      suggestColumns: 1,
      suggestTerms: 6,
      keyboardHeight: 249,
      moreLikeCards: 12,
      moreLikePeek: 15,
      titleBar: "86dp；结果页左侧 Title4 Bold 24「搜索结果」大标题，右侧只读搜索框 344 + 16 + 关闭 40，右贴 30",
      float: "搜索前 / 搜索中宽 400 浮窗，距右 30、顶 94、距底 30，高度随可用高度推出；结果页整屏",
    },
  ],
  states: [
    {
      id: "before",
      name: "搜索前",
      screen: "search",
      content: "热搜精选 28 个应用、2 行横滑、S 档卡；应用榜 / 游戏榜各 7 条",
      exit: "输入非空字符进入搜索中；关闭退出搜索",
    },
    {
      id: "suggest",
      name: "搜索中",
      screen: "search",
      content: "V05 应用行 + 6 条 ListIteText icon 联想词 + 键盘",
      exit: "回车或点词进入搜索结果；清空退回搜索前",
    },
    {
      id: "result",
      name: "搜索结果",
      screen: "search-result",
      content: "30 条 V03 列表；首条推广卡；第二条精准命中 + Phone 素材；整排插入更多人喜欢",
      exit: "返回回搜索中并保留提交词；关闭退出整条搜索",
    },
  ],
  rules: [
    "点顶部搜索进入搜索前，输入框立即聚焦，键盘从底部滑入；输入任意非空字符立刻切搜索中。",
    "搜索中应用行用 Page V05：50 图标、应用名称 + 安装信息两个字段、无 DividerInRow。",
    "搜索中联想词用 ListIteText S 的 icon 变体：40 高、16dp 图标 + 四周 12、图标 text/1、间距 0、分割线贴 40 底部。",
    "Pad 竖屏搜索中应用行与联想词都排 2 列；Phone 与 Pad 横屏浮窗 1 列。",
    "搜索结果用 Page V03：50 图标、名称 + 安装信息 + 一句话描述、有分割线。",
    "结果列数：Phone 1、Pad 竖屏 2、Pad 横屏 3；左右内距 4 / 18 / 18；行列间距 0。",
    "结果首条固定推广卡：80dp、r/m3、左 functional-2 白名单（orange/green/blue/teal/purple，严禁 red、yellow、vividred，排除 graphite）散列取色到右 graphite-1，Button V03 绿底，第二行以「推广｜」开头。",
    "结果第二条固定精准关键词命中项，整条名称用 functional/green/6；Phone 下方展示素材，Pad 不展示。",
    "素材四种组合：5 张 9:16 用 3.1；5 张 16:9、16:9 视频 + 5 张 9:16、16:9 视频 + 5 张 16:9 用 1.1。",
    "带素材或带更多人喜欢组的行不画 DividerInRow。",
    "同一排任意一个点安装，在这一整排下面插入「下载这个应用的人还喜欢」；全局只保留 1 张，后点安装的应用接管锚点，旧位置移除。",
    "更多人喜欢组：白卡 r/l1、40 小标题 + AppCollection S 单行；屏边距 14 / 30、上下 8；内容左右 / 底部 8；整卡 4 / 8 / 12，末卡 icon 露 8 / 15。",
    "更多人喜欢组顶部三角 12 x 8dp：底边贴白卡上沿、尖端朝上，水平中心对齐被点应用 50dp 图标中心。",
    "结果页搜索框文字 text/1；顶部 ScrollOverlay 固定 M 档 144dp，底部遮罩未到底时出现。",
    "搜索页与结果页关闭 / 退出统一 250ms 渐隐，不做侧滑；Pad 横屏浮窗自身 400ms 渐显、250ms 收起。",
    "搜索页与结果页走 scrollUnderChrome：滚动容器整机高度，顶部 padding 86，底部 = 键盘或 HomeIndicator + 48。",
    "TitleBarSecondary、状态栏、HomeIndicator 容器不铺底色；内部搜索框与浮动按钮保留自身白色渐变。",
    "Pad 横屏结果页顶栏左侧为页面大标题「搜索结果」（Type.Title4.Bold 24 / text-1），右侧只读搜索框 344dp + 16 + 关闭 40，组右贴 30；点搜索框在该结果页之上再开一层搜索浮窗（含搜索前 / 搜索中），浮窗内输入框为 288dp，左缘与结果页框对齐；提交后收起浮窗、用新词重排原结果页，不压第二张结果页；关闭直接退出整条搜索。",
    "键盘素材只作设计交付参考；真机接系统输入法，底部内距用 WindowInsets.ime。",
  ],
  acceptance: {
    measuredAt: "2026-10-29",
    suggestRow: {
      phone: "352 x 40；图标区 40 x 40；卡片 352 x 80",
      padPortrait: "374 x 40；2 列；卡片 374 x 80；6 条应用行 + 6 条词",
      padLandscape: "392 x 40；浮窗内容宽 400；卡片 392 x 80；3 条应用行 + 6 条词",
    },
    resultRow: {
      phone: "352 x 80；1 列；30 行",
      padPortrait: "382 x 80；2 列；15 行",
      padLandscape: "414 x 80；3 列；10 行",
    },
    moreLike: {
      phone: "组 352 x 191；白卡 332 x 175；4 整卡；露 8；三角 12 x 8，中心对齐点击应用图标",
      padPortrait: "组 764 x 191；白卡 740 x 175；8 整卡；露 15；三角 12 x 8，中心对齐点击应用图标",
      padLandscape: "组 1244 x 191；白卡 1220 x 175；12 整卡；露 15；三角 12 x 8，中心对齐点击应用图标",
      count: "全局最多 1 组；后续安装接管锚点并移除旧组",
    },
    overlays: "上下遮罩 144 / 80；结果页与 Pad 搜索页顶部固定 144",
    keyboard: "Phone 294 / Pad 竖屏 435 / Pad 横屏 249，绝对贴底",
  },
  modules,
  dependencies: [
    "deps/02-list-item-app/android/components/lenovo_list_app_item_v03.xml",
    "deps/02-list-item-app/android/components/lenovo_list_app_item_v05.xml",
    "deps/03-list-ite-text/android/components/lenovo_list_ite_text_icon.xml",
    "@layout/lenovo_v2_search_page_header_phone",
    "@layout/lenovo_v2_search_page_pad_portrait_header",
    "@layout/lenovo_system_status_bar",
    "@layout/lenovo_system_home_indicator",
    "@drawable/lenovo_system_scroll_overlay_m",
    "@drawable/lenovo_system_scroll_overlay_bottom",
    "@drawable/lenovo_v2_search_more_like_anchor_bg",
    "@layout/lenovo_list_section_title_bar",
    "@layout/lenovo_card_group_hot_search",
    "@layout/lenovo_list_collection_card",
    "@drawable/lenovo_button_green_selector",
    "@color/lenovo_button_green_text",
    "@layout/lenovo_player_button_off_m",
  ],
  androidLayout: "android/components/lenovo_v2_search_page.xml",
  androidResultLayout: "android/components/lenovo_v2_search_page_result.xml",
  screenshots: screenshotList.map((f) => `screenshots/${f}`),
  demo: demoLink("phone", "search"),
  demoLinks: [
    demoLink("phone", "search"),
    demoLink("pad-portrait", "search"),
    demoLink("pad-landscape", "search"),
    demoLink("phone", "search-result"),
    demoLink("pad-portrait", "search-result"),
    demoLink("pad-landscape", "search-result"),
  ],
  knownGaps: [
    "搜索结果当前只按命中优先级重排，不减少条数；严格过滤与 0 条结果版式需产品确认后另做。",
    "键盘是「详情 · 写评论」静态截图；真机必须接系统输入法，按 WindowInsets.ime 计算底部内距。",
    "视频是 16:9 封面 + Player 按钮样件，不是真实播放器；播放 / 暂停 / 失败态由 Player 组件接管。",
    "推广卡左侧颜色按 app id 散列从 5 个 functional-2 白名单（orange/green/blue/teal/purple）中取，red、yellow、vividred 禁用；交付 XML 以 blue-2 作默认占位。",
    "Pad 竖屏搜索页顶部遮罩已按 M 档 144 交付；演示站历史截图若为 96，以本包为准。",
  ],
};
fs.writeFileSync(path.join(pageRoot, "spec.json"), JSON.stringify(spec, null, 2) + "\n");

write(path.join(pageRoot, "README.md"), `# 搜索页交付包 · 三态与三画板

\`v2_search_page\`（V2-搜索页）。主包包含搜索前 / 搜索中 / 搜索结果三态的页面骨架、特殊行、素材轨道、更多人喜欢组和 Pad 横屏浮窗；组件变体在 \`deps/\` 两个增补包里。

## 先看什么

1. \`06-MODULE-SUMMARY.md\`：一页看完有哪些模块、各自负责什么。
2. \`05-AI-RESTORE-PROMPT.md\`：直接发给研发智能体的还原提示词。
3. \`spec.json\`：三画板矩阵、列数、内距、键盘高度、验收实测值。
4. \`screenshots/\`：3 帧 × 5 个状态，共 15 张。

## 目录

- \`android/components/\`：页面骨架、内容区、结果行、推广行、素材、更多人喜欢、浮窗、Pad 顶栏。
- \`android/responsive/\`：Phone、Pad 竖屏、Pad 横屏的尺寸别名与列数。
- \`tokens/\`：\`code.xml\` 与 \`component-resources.xml\`，基础变量参考；\`android/\` 只带页面自有资源，基础变量由宿主组件库提供。
- \`docs/\`：实现、状态机、数据契约、设备矩阵、验收、XML 还原。
- \`demo/index.html\`：离线截图画廊 + 线上真机预览入口。

## 合并顺序

本文中的 \`deps/\` 指交付根目录下的 \`deps/\`，不是 \`01-search-page\` 内部。

1. 先把交付根目录 \`deps/02-list-item-app\` 的 V03 / V05 两个 XML 合并进组件库。
2. 再把交付根目录 \`deps/03-list-ite-text\` 的 icon 变体合并进组件库。
3. 最后合并主包的 \`android/\` 资源与页面布局。
4. 颜色、字号、间距不要改成本地字面量；本包只引用既有 token。

## 关键边界

- 结果页是压栈二级页；关闭直接退出整条搜索，返回键回搜索中并保留提交词。
- 设备不拆包；列数、内距、键盘高度由 \`values\` / \`values-sw600dp\` / \`values-sw600dp-land\` 切换。
- 键盘图只作设计参考，真机接系统输入法。
- 视频是封面 + Player 按钮样件，播放态由 Player 组件负责。
`);

write(path.join(pageRoot, "ADAPTATION_RULES.md"), `# 适配规则

| 项 | Phone 360 x 800 | Pad 竖屏 800 x 1280 | Pad 横屏 1280 x 800 |
| --- | --- | --- | --- |
| 搜索页形态 | 整屏 | 整屏 | 搜索前 / 中宽 400 浮窗（高度随可用高度推出）；结果整屏 |
| 结果列数 | 1 | 2 | 3 |
| 结果左右内距 | 4 | 18 | 18 |
| 行高 | 80 | 80 | 80 |
| 搜索中应用行 | 3 条 1 列 | 6 条 2 列 | 3 条 1 列 |
| 搜索中联想词 | 6 条 1 列 | 6 条 2 列 | 6 条 1 列 |
| 键盘 | 294 | 435 | 249 |
| 更多人喜欢整卡 | 4，露 8 | 8，露 15 | 12，露 15 |
| 顶栏 | 自适应 + 关闭 40 | 自适应 + 关闭 40 | 结果 344 + 16 + 关闭 |

- 结果页与 Pad 搜索页顶部遮罩固定 M 档 144dp。
- 底部内距 = 键盘或 HomeIndicator + 48dp；滚动容器整机高度。
- Pad 横屏浮窗内部回落 Phone 口径：左右 4、应用行 1 列、热搜 4 整卡。
- 屏幕旋转时保留提交词与滚动位置；切换画板或退出搜索链路才清空。
`);

write(path.join(pageRoot, "CHANGELOG.md"), `# CHANGELOG

## 2026-10-29 · 首版

- 新建搜索页三态交付包：页面骨架、内容区、结果列表、推广首条、素材轨道、更多人喜欢、Pad 横屏浮窗。
- 增加 ListItemApp Page V03 / V05 与 ListIteText S icon 两个组件增补包。
- 三画板实测：结果列数 1 / 2 / 3；键盘 294 / 435 / 249；更多人喜欢 4 / 8 / 12 整卡。
- 统一结果页与 Pad 搜索页顶部遮罩为 M 档 144dp。
`);

console.log("spec 与页面文档写入完成");

/* ---- 4. docs ---- */
const docs = path.join(pageRoot, "docs");
write(path.join(docs, "IMPLEMENTATION.md"), `# 实现说明

## 页面结构

搜索页只做两件事：一条状态机、两种页面骨架。

- 搜索前 / 搜索中：\`lenovo_v2_search_page.xml\`。顶部是状态栏 30 + 搜索栏 56；内容区整屏滚动；键盘绝对贴底；上下各一层 ScrollOverlay。
- 搜索结果：\`lenovo_v2_search_page_result.xml\`。顶部同一套状态栏 + 只读搜索栏；内容是整屏 RecyclerView；底部 HomeIndicator。

两份骨架都在 \`layout/\`、\`layout-sw600dp/\`、\`layout-sw600dp-land/\` 各一份；差异只在顶栏 include 和是否带浮窗。

## 状态机

1. 点顶部搜索：打开搜索页，输入框 \`requestFocus\`，随后 \`WindowInsetsController.show(ime())\`；内容先显示搜索前。
2. 输入非空字符：切搜索中，保留键盘；应用行 V05 与联想词 icon 行同时出现。
3. 清空：回搜索前，键盘不收。
4. 回车 / 点联想词：提交非空词，压栈进入结果页；输入法组合中（\`isComposing\`）不提交。
5. 结果页返回：保留提交词，回搜索中；关闭：清空并退出整条搜索。
6. 点结果行：进应用详情；安装按钮只走自身下载流，不触发行点击。

## 列表

- 结果列表用 \`GridLayoutManager\`，spanCount 取 \`@integer/v2_search_result_columns\`（1 / 2 / 3）。
- 普通行、推广行、素材行各占 1 个 span；更多人喜欢组用 \`SpanSizeLookup\` 占满整排。
- 行 viewType：推广、精准命中 + 素材、普通、更多人喜欢组。
- V03 的分割线 id 是 listAppDividerV03；推广行、带素材行、插入卡片组的整排把它设为 gone。
- 同一排任意一行触发下载时，记录该排 index；在该排后插入一组，已插入的排不重复插。
- 该排所有行去掉 DividerInRow，让卡片组直接接在排下。

## 内距与遮罩

- 滚动容器整机高度，\`clipToPadding=false\`；顶部 padding 86，底部 padding 为键盘或 HomeIndicator + 48。
- 顶部遮罩固定 144dp，底部遮罩 80dp；只在已滚动且未到底时显示。
- 搜索页顶栏容器透明，白底只留给 SearchField 和 ButtonFloating 本身。

## 动效

- 关闭 / 退出：250ms opacity 1→0，不做侧滑。
- Pad 横屏浮窗：打开 400ms 渐显，收起 250ms 渐隐；来源 / 结果框 344，浮窗输入框 288，左缘一致。
- 键盘：250ms 从底部滑入；\`prefers-reduced-motion\` 或系统减少动效时直接显隐。

## 验证

- XML：\`xmllint --noout\` 全部通过。
- ZIP：\`unzip -t\` 全部通过。
- 布局：按 \`screenshots/\` 15 张与 \`spec.json\` 的 acceptance 数值逐项核对。
`);

write(path.join(docs, "STATE_MACHINE.md"), `# 状态机

| 当前 | 事件 | 下一状态 | 输入 / 键盘 | 页面 |
| --- | --- | --- | --- | --- |
| 来源频道 | 点顶部搜索 | 搜索前 | 聚焦 + 弹键盘 | search |
| 搜索前 | 输入非空 | 搜索中 | 保留键盘 | search |
| 搜索前 | 清空 | 搜索前 | 保留键盘 | search |
| 搜索中 | 清空 | 搜索前 | 保留键盘 | search |
| 搜索中 | 回车 / 点词 | 搜索结果 | 收键盘 | search-result |
| 搜索中 | 返回 / 点浮窗外 | 退出搜索 | 收键盘 | 来源频道 |
| 搜索结果 | 返回键 / 点搜索框 | 搜索中 | 保留提交词，重新聚焦 | search |
| 搜索结果 | 关闭 | 退出搜索 | 清空输入 | 来源频道 |
| 搜索结果 | 点行 | 应用详情 | 不变 | detail |
| 搜索结果 | 点安装 | 留在结果页 | 不变 | 该排下插入更多人喜欢 |

- 空提交不跳转；输入法组合中不提交。
- 切换 Phone / Pad 画板或退出搜索链路才清空提交词。
- 结果页是二级页，不显示底部导航；Pad 横屏结果页也不套浮窗。
`);

write(path.join(docs, "DATA_CONTRACT.md"), `# 数据契约

## 搜索池

- 搜索前、联想、结果都取现有应用 / 游戏池，按 id 去重；不在页面里手写应用名。
- 当前结果 30 条，只重排不过滤；严格过滤和 0 条结果版式需要产品确认。

## 排序

命中优先级：名称 > 一句话描述 > 分类 > 详细介绍 > 未命中；同一优先级保持池子原顺序。

## 高亮

- 应用名称、一句话描述、联想词里的命中字符用 \`functional/green/6\`。
- 只换颜色，字号、字重、行高不变；背景透明。
- 第二条精准命中：先名称精确匹配，再名称前缀匹配；整条名称用绿 6。
- 没有精准命中时保持原命中序；当前实现第二条不高亮，若要强制高亮，需先定义「第二条必须包含关键词」。

## 推广首条

- 左侧从 functional-2 白名单取色：orange / green / blue / teal / purple。
  严禁 red、yellow、vividred（与推广卡语义冲突）；再排除 graphite（与右侧同色会让渐变失效）。
- 按 app id 做 FNV 散列，同一应用每次结果稳定同色；不要每次重绘随机。
- 右侧固定 \`functional/graphite/1\`；按钮固定 Button V03 绿底。
- 第二行固定「推广｜」+ 安装次数 · 大小；万级取整，MB 取整。

## 数字格式

- 安装次数：亿 / 万；万级推广行取整。
- 大小：MB / GB；MB 推广行取整。
- 缺失值不输出「—次安装」，整段留空。

## 更多人喜欢

- 触发：同一排任意一个安装；全局只保留一张，永远跟随最后一次点安装的应用，旧位置的卡片先移除。
- 内容：从应用池按当前应用排除自身后取 14 个；可见整卡 4 / 8 / 12，末卡露 8 / 15。
- 三角：12 x 8dp，底边贴白卡上沿、尖端朝上；水平中心对齐被点应用 50dp 图标中心
  （列序号 × 列宽 + 行内 12dp + 25dp - 6dp）。
- 该排所有行去掉 DividerInRow；其它排保留。
`);

write(path.join(docs, "DEVICE_MATRIX.md"), `# 设备矩阵

| 项 | Phone | Pad 竖屏 | Pad 横屏 |
| --- | --- | --- | --- |
| 画板 | 360 x 800 | 800 x 1280 | 1280 x 800 |
| 搜索页形态 | 整屏 | 整屏 | 搜索前 / 中宽 400 浮窗（高度随可用高度推出）；结果整屏 |
| 状态栏 / 顶栏 | 30 / 56 | 30 / 56 | 30 / 86 |
| 顶栏左右 | 14 | 30 | 30 |
| 搜索框 | 自适应 40 高 | 自适应 40 高 | 来源 / 结果 344，浮窗 288，左缘一致 |
| 结果列数 | 1 | 2 | 3 |
| 结果左右 | 4 | 18 | 18 |
| 结果行宽 | 352 | 382 | 414 |
| 搜索中应用行 | 3 条 1 列 | 6 条 2 列 | 3 条 1 列 |
| 搜索中联想词 | 6 条 1 列 | 6 条 2 列 | 6 条 1 列 |
| 联想词行高 / 图标区 | 40 / 40 | 40 / 40 | 40 / 40 |
| 键盘 | 294 | 435 | 249 |
| 更多人喜欢整卡 | 4 | 8 | 12 |
| 更多人喜欢露边 | 8 | 15 | 15 |
| 顶部遮罩 | 144 | 144 | 144 |
| 底部内距 | 键盘 + 48 | 键盘 + 48 | 键盘 + 48 |

- 列数由 \`@integer/v2_search_result_columns\` 给，不在 adapter 里写死。
- 浮窗内部左右 4、应用行 1 列、热搜 4 整卡，回落 Phone 口径。
`);

write(path.join(docs, "VISUAL_ACCEPTANCE.md"), `# 视觉验收

## 截图

| 帧 | 搜索前 | 搜索中 | 结果 | 结果 + 下载 | 结果滚动 |
| --- | --- | --- | --- | --- | --- |
| Phone | phone-01-before | phone-02-suggest | phone-03-result | phone-04-result-installed | phone-05-result-scrolled |
| Pad 竖屏 | pad-portrait-01-before | pad-portrait-02-suggest | pad-portrait-03-result | pad-portrait-04-result-installed | pad-portrait-05-result-scrolled |
| Pad 横屏 | pad-landscape-01-before | pad-landscape-02-suggest | pad-landscape-03-result | pad-landscape-04-result-installed | pad-landscape-05-result-scrolled |

## 必查

- 搜索栏没有黑色焦点方框；输入框聚焦时只有圆角搜索框本身。
- 搜索前占位文字 text/2；输入有值后与结果页文字用 text/1。
- 搜索中应用行 V05 没有底部分割线；联想词有 0.6dp 线且末行无线。
- 联想词图标 16dp，四周 12dp，颜色 text/1，行高 40。
- Pad 竖屏搜索中应用行与联想词都是 2 列，不是一排 1 个。
- 结果列数 Phone 1 / Pad 竖屏 2 / Pad 横屏 3。
- 结果页首条推广卡有底色渐变、绿底按钮、第二行「推广｜」。
- 第二条名称整条绿 6；Phone 有素材，Pad 没有。
- 带素材和更多人喜欢组的行没有分割线。
- 点任意一排的安装，在这一整排下面插入卡片组，列内不留空白。
- Pad 横屏结果页搜索框不拉伸，右侧 344 + 16 + 关闭 40，关闭直接退出。
- 顶部滚动后出现 144dp 渐隐；滚动到顶消失。
- 关闭 / 退出是 250ms 渐隐，不是侧滑。
`);

write(path.join(docs, "XML_RESTORATION.md"), `# XML 还原说明

## 文件

| 文件 | 作用 |
| --- | --- |
| \`lenovo_v2_search_page.xml\` | 搜索前 / 搜索中骨架；状态栏 + 顶栏 + 内容 + 键盘 + 遮罩 + 浮窗 |
| \`lenovo_v2_search_page_result.xml\` | 结果页骨架；状态栏 + 只读搜索栏 + 列表 + HomeIndicator |
| \`lenovo_v2_search_page_content_search.xml\` | 搜索前 / 中内容：热搜、榜单、V05 行、icon 联想词 |
| \`lenovo_v2_search_page_content_result.xml\` | 结果 RecyclerView；spanCount 取 integer |
| \`lenovo_v2_search_page_result_row.xml\` | 普通结果行，include V03 |
| \`lenovo_v2_search_page_result_promo.xml\` | 推广首条，渐变底 + 50 图标 + 三行文本 + Button V03 绿底 |
| \`lenovo_v2_search_page_result_media.xml\` | 素材轨道，横向 RecyclerView |
| \`lenovo_v2_search_page_media_item.xml\` | 素材卡，9:16 / 16:9 参数化 |
| \`lenovo_v2_search_page_more_like.xml\` | 更多人喜欢白卡 |
| \`lenovo_v2_search_page_float.xml\` | Pad 横屏浮窗容器 |
| \`lenovo_v2_search_page_float_content.xml\` | 浮窗内搜索中内容，沿用 Phone 4dp 口径 |
| \`lenovo_v2_search_page_header_phone.xml\` | Phone 顶栏 56：自适应搜索 + 框内清除 + 关闭 |
| \`lenovo_v2_search_page_pad_portrait_header.xml\` | Pad 竖屏顶栏 56：左右 30，自适应搜索 + 关闭 |
| \`lenovo_v2_search_page_result_header_phone.xml\` | Phone 结果顶栏：搜索 + 关闭，无框内清除 |
| \`lenovo_v2_search_page_pad_portrait_result_header.xml\` | Pad 竖屏结果顶栏：搜索 + 关闭，无框内清除 |
| \`lenovo_v2_search_page_pad_header.xml\` | Pad 横屏频道顶栏 + 展开搜索 + 下载 |
| \`lenovo_v2_search_page_result_header_pad.xml\` | Pad 横屏结果顶栏：Title4 Bold 24「搜索结果」+ 只读搜索框 344 + 16 + 关闭 |

## 合并顺序

1. 合并 \`deps/02-list-item-app\` 的 V03 / V05。
2. 合并 \`deps/03-list-ite-text\` 的 icon 变体。
3. 合并主包 \`android/\` 的 responsive、drawable、components；基础变量来自宿主组件库。
4. 在代码里按状态 inflate \`content_search\` 或 \`content_result\`。
5. 结果列表设置 \`GridLayoutManager(context, @integer/v2_search_result_columns)\`。
6. 给更多人喜欢组设置 \`SpanSizeLookup\` 占满整排。

## 不要做

- 图片素材把 searchMediaPlayer 设为 gone；只有视频卡显示播放按钮。
- 不要把 searchPhoneQuery / searchPadPortraitQuery 留成 TextView；真机换成 EditText，background=@null、padding=0，不要加系统 focus ring。
- 不要把 V03 / V05 的 50 图标改回 56，也不要把文本起点从 80 改到 74。
- 不要给 V05 或带素材 / 卡片组的行补 DividerInRow。
- 不要把 Pad 横屏搜索框设成 match_parent；结果页右侧固定 460dp 组。
- 不要用键盘截图做真机输入控件；它只是设计样件。
- 不要在页面里新造颜色或尺寸；全部引用本包 token。
`);

write(path.join(docs, "REFERENCES.md"), `# 参考

## Figma

- 搜索框：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=469-71046
- ListItemApp 搜索中：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5921-81165
- 搜索结果推广卡：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=1013-105292
- 更多人喜欢：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=345-134394
- Pad 横屏顶栏：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=4183-155271

## 站内规则

- \`05-docs/search-page-rule.md\`：搜索页逐屏模块与浮窗适配。
- \`AGENTS.md\` §11：搜索页三态全局规则。
- \`05-docs/scroll-tail-clearance-rule.md\`：收尾留白公式。
- \`05-docs/global-horizontal-card-rule.md\`：横向卡片露边与取整。
`);

/* ---- 5. 离线 Demo ---- */
const groups = [
  ["Phone 360 x 800", "phone"],
  ["Pad 竖屏 800 x 1280", "pad-portrait"],
  ["Pad 横屏 1280 x 800", "pad-landscape"],
];
const stateNames = {
  "01-before": "搜索前",
  "02-suggest": "搜索中",
  "03-result": "搜索结果",
  "04-result-installed": "结果 + 下载插入",
  "05-result-scrolled": "结果滚动",
};
const cards = groups.map(([label, prefix]) => `
  <section>
    <h2>${label}</h2>
    <div class="grid">
${Object.entries(stateNames).map(([suffix, name]) => `      <figure><a href="../screenshots/${prefix}-${suffix}.png"><img src="../screenshots/${prefix}-${suffix}.png" alt="${label} ${name}"></a><figcaption>${name}</figcaption></figure>`).join("\n")}
    </div>
  </section>`).join("\n");
write(path.join(pageRoot, "demo", "index.html"), `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>搜索页交付 · 截图与预览</title>
<style>
  body{margin:0;padding:32px;background:#f4f5f7;color:#111;font:14px/1.6 -apple-system,BlinkMacSystemFont,"PingFang SC",sans-serif}
  h1{font-size:22px;margin:0 0 8px} h2{font-size:16px;margin:32px 0 12px}
  p{color:#555;margin:0 0 20px} a{color:#0b6bcb}
  .grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:16px}
  figure{margin:0;background:#fff;border-radius:12px;padding:10px;box-shadow:0 2px 10px rgba(0,0,0,.06)}
  img{display:block;width:100%;height:auto;border-radius:8px;background:#e9eaee}
  figcaption{font-size:12px;color:#555;padding-top:6px}
</style>
</head>
<body>
  <h1>搜索页 · 三态三画板</h1>
  <p>这是离线截图画廊。交互请打开真机预览：
    <a href="${demoLink("phone", "search")}">Phone 搜索</a> ·
    <a href="${demoLink("pad-portrait", "search")}">Pad 竖屏搜索</a> ·
    <a href="${demoLink("pad-landscape", "search")}">Pad 横屏搜索</a> ·
    <a href="${demoLink("phone", "search-result")}">Phone 结果</a>
  </p>
${cards}
</body>
</html>
`);

/* ---- 6. 根目录说明、还原提示词、模块索引 ---- */
write(path.join(outRoot, "00-README.md"), `# Lenovo 搜索页交付 · 2026-10-29

一个页面主包加两个组件增补包。设备差异在包内用资源限定符和 \`spec.json\` 矩阵表达，不按 Phone / Pad / 横竖屏拆 ZIP。

| 目录 | 内容 | 是否必需 |
| --- | --- | --- |
| \`01-search-page\` | 页面骨架、三态、结果特殊行、素材、更多人喜欢、浮窗、截图、spec、docs | 必需 |
| \`deps/02-list-item-app\` | Page V03 / V05：50 图标、双字段 / 三字段、有无分割线 | 必需 |
| \`deps/03-list-ite-text\` | ListIteText S 的 icon 变体 | 必需 |
| 单包 ZIP（交付目录 \`zips/\`） | 每个包一个 zip；总包已包含三包内容，按需索取 | 可选 |

## 给研发的最短路径

1. 读 \`06-MODULE-SUMMARY.md\`，先建立模块清单。
2. 把 \`05-AI-RESTORE-PROMPT.md\` 整段发给研发智能体。
3. 按提示词里的顺序合并：两个组件增补包 → 主包资源与布局 → 状态机与 adapter。
4. 用 \`01-search-page/screenshots\` 和 \`spec.json.acceptance\` 逐项验收。

## 校验

- 全部 XML 通过 \`xmllint --noout\`。
- 总包与单包 ZIP 通过 \`unzip -t\`。
- 主包只新增 \`v2_search_page_*\`；壳层依赖保留原组件名，便于合并回组件库。

## 已知边界

- 原型结果只重排不过滤，没有 0 条结果版式。
- 键盘是静态截图；真机接系统输入法。
- 视频是封面 + Player 按钮样件。
- 详细边界见 \`01-search-page/spec.json\` 的 \`knownGaps\`。
`);

write(path.join(outRoot, "06-MODULE-SUMMARY.md"), `# 搜索页资源包 · 模块索引

| 模块 | 文件 | 职责 |
| --- | --- | --- |
| 搜索页壳层 | \`01-search-page/android/components/lenovo_v2_search_page.xml\` | 状态栏 + 搜索栏 + 内容 + 键盘 + 上下遮罩 + 浮窗 |
| 搜索内容区 | \`.../lenovo_v2_search_page_content_search.xml\` | 热搜、榜单、V05 应用行、icon 联想词 |
| 搜索结果壳层 | \`.../lenovo_v2_search_page_result.xml\` | 二级页；只读搜索栏 + 关闭 + 列表 + HomeIndicator |
| 结果列表 | \`.../lenovo_v2_search_page_content_result.xml\` | 30 条；1 / 2 / 3 列；行列间距 0 |
| 普通结果行 | \`.../lenovo_v2_search_page_result_row.xml\` | V03；50 图标 + 三字段 + 分割线 |
| 推广首条 | \`.../lenovo_v2_search_page_result_promo.xml\` | 80dp 渐变卡；绿底按钮；推广｜ |
| 素材轨道 | \`.../lenovo_v2_search_page_result_media.xml\` | Phone 第二条；9:16 用 3.1，16:9 用 1.1 |
| 更多人喜欢 | \`.../lenovo_v2_search_page_more_like.xml\` | 白卡；40 标题 + AppCollection S；整排插入 |
| Pad 浮窗 | \`.../lenovo_v2_search_page_float.xml\` | 宽 400；右 30；顶 94；距底 30，高度随可用高度推出；内部回落 Phone |
| Pad 顶栏 | \`.../lenovo_v2_search_page_pad_header.xml\` | Tab + 搜索 344 + 下载 |
| Pad 结果顶栏 | \`.../lenovo_v2_search_page_result_header_pad.xml\` | 左侧「搜索结果」大标题；只读搜索框 344 + 16 + 关闭 40；点它另开搜索浮窗 |
| Page V05 | \`deps/02-list-item-app/android/components/lenovo_list_app_item_v05.xml\` | 搜索中；50 图标；两字段；无分割线 |
| Page V03 | \`deps/02-list-item-app/android/components/lenovo_list_app_item_v03.xml\` | 搜索结果；50 图标；三字段；有分割线 |
| ListIteText icon | \`deps/03-list-ite-text/android/components/lenovo_list_ite_text_icon.xml\` | 40 高；16 图标 + 12 内距；text/1 |

一句话：主包负责页面装配和特殊内容，两个增补包负责列表行本身；设备差异只在 \`responsive/\` 与 \`spec.json\`。
`);

write(path.join(outRoot, "05-AI-RESTORE-PROMPT.md"), `你是安卓研发智能体。请按这份交付包还原联想 Android 3.0 搜索页，不要自行改设计。

【资源位置】
当前目录下有：01-search-page（页面主包）、deps/02-list-item-app（Page V03 / V05 增补）、deps/03-list-ite-text（ListIteText icon 增补）。先读 01-search-page/spec.json、01-search-page/docs/XML_RESTORATION.md、01-search-page/docs/DEVICE_MATRIX.md。

【目标】
实现一条搜索状态机：搜索前 → 搜索中 → 搜索结果。页面共用一条搜索栏；点顶部搜索进入搜索前并弹键盘；输入非空字符立刻切搜索中；回车或点联想词进入结果二级页；结果页返回回搜索中并保留提交词，关闭直接退出整条搜索。

【三画板】
Phone 360x800、Pad 竖屏 800x1280、Pad 横屏 1280x800。结果列数 Phone 1 / Pad 竖屏 2 / Pad 横屏 3，左右内距 4 / 18 / 18，行高 80，行列间距 0。Pad 横屏搜索前 / 中是宽 400 的浮窗，距右 30、顶 94、距底 30，高度随屏幕可用高度推出（1280x800 画板上为 676）；结果页整屏。

【必须用的组件】
ListItemApp Page V05（搜索中：50 图标、应用名称 + 安装次数 / 大小两个字段、无 DividerInRow）。
ListItemApp Page V03（结果：50 图标、名称 + 安装信息 + 一句话描述、有 DividerInRow）。
ListIteText S 的 icon 变体（联想词：40 高、16dp 搜索图标 + 四周 12dp、图标 text/1、图标与文本间距 0、分割线贴 40 底部）。
SearchField、ButtonFloating、SectionTitleBar、AppCollection S、Button V03、ScrollOverlay、Player、HomeIndicator 全部复用现有组件，不新造；顶栏按 01-search-page 的 header_phone / pad_portrait_header / pad_header / result_header_pad 四个布局拼。

【搜索中】
Phone 3 条应用行 + 6 条联想词，1 列；Pad 竖屏 6 条应用行 + 6 条联想词，2 列；Pad 横屏浮窗 3 条 + 6 条，1 列。应用行与联想词间距 0；首段不带模块上内距。应用名称、描述、联想词命中字符用 functional/green/6，只换颜色。

【搜索结果】
30 条。首条固定推广卡：80dp、r/m3、左侧从 functional-2 白名单（orange/green/blue/teal/purple，严禁 red、yellow、vividred）散列取色到右侧 graphite-1，按钮固定绿色 V03，第二行固定「推广｜安装次数 · 大小」。第二条固定精准关键词命中项，整条名称绿 6；Phone 第二条下方展示素材：5 张 9:16 用 3.1，5 张 16:9、16:9 视频 + 5 张 9:16、16:9 视频 + 5 张 16:9 用 1.1；Pad 不展示素材。带素材或卡片组的行不画分割线。
同一排任意一个点安装，在这一整排下面插入「下载这个应用的人还喜欢」；一排只插一组。白卡 r/l1、40 高小标题 + AppCollection S 单行；屏边距 14 / 30、上下 8；内容列表左右 / 底部 8；整卡 4 / 8 / 12，末卡 icon 露 8 / 15。

【壳层与滚动】
整屏页顶部 ScrollOverlay 统一 M 档 144dp，底部 80dp，滚动后出现、到顶到底收起；Pad 横屏浮窗内不显示这层遮罩。搜索页和结果页都走 scrollUnderChrome：滚动容器整机高度，整屏页顶部 padding 86，浮窗内顶部 0，底部 = 键盘或 HomeIndicator + 48。TitleBarSecondary、状态栏、HomeIndicator 容器不铺底色；只保留 SearchField / ButtonFloating 自身的白色渐变。结果页搜索框文字用 text/1。

【关闭与动效】
搜索页与结果页关闭 / 退出统一 250ms 渐隐，不做侧滑。Pad 横屏浮窗打开 400ms 渐显、收起 250ms 渐隐；搜索框 344 ↔ 288 为静态宽度切换，不做宽度补间。结果页关闭直接退出整条搜索，不退回搜索中。

【键盘】
设计稿里的键盘是「详情 · 写评论」截图，只作视觉参考。真机接系统输入法：输入框聚焦后 show(ime)，底部内距用 WindowInsets.ime 动态计算，不要加载键盘图片。

【数据】
搜索池取现有应用 / 游戏池，按 id 去重。排序优先级：名称 > 一句话描述 > 分类 > 详细介绍 > 未命中；同优先级保持原顺序。当前原型只重排不过滤；如果产品要求严格过滤，先补 0 条结果版式再改。空提交不跳转；输入法组合中不提交。推广左侧颜色按 app id 散列，同一应用稳定同色。

【验收】
按 01-search-page/screenshots 的 15 张逐帧核对，并按 spec.json.acceptance 的数值检查：搜索中行 352/374/392 x 40，结果行 352/382/414 x 80，更多人喜欢组 352/764/1244 x 191，白卡 332/740/1220 x 175，顶部遮罩 144。所有 XML 通过 xmllint，ZIP 通过 unzip -t。

【禁止】
不要把 V03 / V05 的 50 图标改回 56；不要把文本起点从 80 改到 74；不要给 V05 或带素材 / 卡片组的行补分割线；不要把 Pad 横屏搜索框拉满；不要在结果页用下载图标代替关闭；不要在页面里硬编码颜色或尺寸；不要新增组件或变体。
`);

console.log("根目录说明、提示词、模块索引写入完成");

/* ---- 7. 重新生成 manifest（包含刚写入的文档与 changelog） ---- */
write(path.join(listItemRoot, "DELIVERY_MANIFEST.json"), JSON.stringify(manifest(listItemRoot, {
  id: "list-item-app",
  name: "List ListItemApp 应用列表项 · 搜索页增补",
  group_type_code: "v2_list_item_app_search",
  group_type_name: "V2-应用列表项·搜索页增补",
}), null, 2) + "\n");
write(path.join(listTextRoot, "DELIVERY_MANIFEST.json"), JSON.stringify(manifest(listTextRoot, {
  id: "list-ite-text",
  name: "List ListIteText · 搜索页 icon 增补",
  group_type_code: "v2_list_ite_text_search",
  group_type_name: "V2-文本列表项·搜索页增补",
}), null, 2) + "\n");
write(path.join(pageRoot, "DELIVERY_MANIFEST.json"), JSON.stringify(manifest(pageRoot, {
  id: "search-page",
  name: "搜索页三态",
  group_type_code: "v2_search_page",
  group_type_name: "V2-搜索页",
  entry: "android/components/lenovo_v2_search_page.xml",
  resultEntry: "android/components/lenovo_v2_search_page_result.xml",
}), null, 2) + "\n");

/* ---- 8. 压缩包 ---- */
const zips = path.join(outRoot, "zips");
const zipOne = (cwd, target, name) => {
  const file = path.join(zips, name + ".zip");
  fs.rmSync(file, { force: true });
  execFileSync("zip", ["-qr", file, target], { cwd });
  return file;
};
const zipFiles = [
  zipOne(outRoot, "01-search-page", "01-search-page"),
  zipOne(outRoot, "deps/02-list-item-app", "02-list-item-app"),
  zipOne(outRoot, "deps/03-list-ite-text", "03-list-ite-text"),
];
const fullZip = path.join(os.homedir(), "Desktop", "Lenovo-搜索页交付-20261029.zip");
fs.rmSync(fullZip, { force: true });
execFileSync("zip", ["-qr", fullZip, path.basename(outRoot), "-x", "*/zips/*"], { cwd: path.dirname(outRoot) });

/* ---- 9. 校验 ---- */
const allXml = walk(outRoot).filter((f) => f.endsWith(".xml"));
if (allXml.length) execFileSync("xmllint", ["--noout", ...allXml], { stdio: "inherit" });
for (const file of [...zipFiles, fullZip]) execFileSync("unzip", ["-t", file], { stdio: "ignore" });

console.log(JSON.stringify({
  outRoot,
  fullZip,
  pageFiles: walk(pageRoot).length,
  depFiles: walk(depsRoot).length,
  screenshots: screenshotList.length,
  zips: zipFiles.map((f) => path.basename(f)),
  conflicts: [...new Set(conflictList)].slice(0, 20),
}, null, 2));
