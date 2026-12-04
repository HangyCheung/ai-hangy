#!/usr/bin/env node
// 分类页内容区 · 标准交付结构。
//
// 在 Demo 之外补齐 Android 入口 / 内容布局、依赖组件资源、基础变量与文档。
// 模块标识固定为 v2_category_content / V2-分类页内容区；
// 页面组合只引用已登记组件（Sidebar、Chips Tab S、ListItemAppPage Element、
// AccessoryImage、Button、SectionTitleBar），不新增组件类型或变体。

import fs from "node:fs";
import path from "node:path";

const ensure = (dir) => fs.mkdirSync(dir, { recursive: true });
const copy = (from, to) => {
  ensure(path.dirname(to));
  fs.copyFileSync(from, to);
};
const write = (to, text) => {
  ensure(path.dirname(to));
  fs.writeFileSync(to, text);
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

const layer = (frame) => {
  if (frame.kind === "phone") return "Phone";
  return frame.orientation === "landscape" ? "Pad 横屏" : "Pad 竖屏";
};

export function writeCategoryDelivery({ projectRoot, packageRoot, boards, categoryBand, apps }) {
  const packages = path.join(projectRoot, "generated", "packages");
  const tokenRoot = path.resolve(projectRoot, "..", "..", "tokens", "variables", "latest");
  const codeXml = path.join(packages, "sidebar", "tokens", "code.xml");

  const android = path.join(packageRoot, "android");
  const components = path.join(android, "components");
  const componentsPad = path.join(android, "components-sw600dp");
  const drawable = path.join(android, "drawable");
  const color = path.join(android, "color");
  const values = path.join(android, "values");
  const valuesPad = path.join(android, "values-sw600dp");
  const valuesLand = path.join(android, "values-sw600dp-land");
  const tokens = path.join(packageRoot, "tokens");
  const docs = path.join(packageRoot, "docs");

  /* —— 依赖资源：只带本模块实际引用的 drawable / color / 组件 XML —— */
  const sidebarDrawables = [
    "lenovo_sidebar_item_bg_start.xml",
    "lenovo_sidebar_item_bg_middle.xml",
    "lenovo_sidebar_item_bg_end.xml",
    "lenovo_sidebar_item_bg_selected.xml",
    "lenovo_sidebar_item_bg_default_start.xml",
    "lenovo_sidebar_item_bg_default_middle.xml",
    "lenovo_sidebar_item_bg_default_end.xml",
  ];
  for (const file of sidebarDrawables) {
    copy(path.join(packages, "sidebar", "android", "drawable", file), path.join(drawable, file));
  }
  copy(
    path.join(packages, "sidebar", "android", "color", "lenovo_sidebar_text_color.xml"),
    path.join(color, "lenovo_sidebar_text_color.xml"),
  );

  for (const file of [
    "lenovo_tabs_chip_bg.xml",
    "lenovo_tabs_chip_selected_bg.xml",
    "lenovo_tabs_ic_chevron_down.xml",
    "lenovo_tabs_ic_chevron_up.xml",
  ]) {
    copy(path.join(packages, "tabs-chips", "android", "drawable", file), path.join(drawable, file));
  }

  for (const file of [
    "lenovo_list_app_item_bg.xml",
    "lenovo_list_app_item_press_mask.xml",
    "lenovo_list_app_item_pressed_overlay.xml",
  ]) {
    copy(path.join(packages, "list-item-app", "android", "drawable", file), path.join(drawable, file));
  }

  for (const file of [
    "lenovo_button_secondary_bg.xml",
    "lenovo_button_secondary_pressed_bg.xml",
    "lenovo_button_secondary_disabled_bg.xml",
    "lenovo_button_default_selector.xml",
  ]) {
    copy(path.join(packages, "button", "android", "drawable", file), path.join(drawable, file));
  }
  copy(
    path.join(packages, "button", "android", "color", "lenovo_button_default_text.xml"),
    path.join(color, "lenovo_button_default_text.xml"),
  );

  copy(
    path.join(packages, "accessory-image", "android", "drawable", "lenovo_accessory_image_appicon_bg.xml"),
    path.join(drawable, "lenovo_accessory_image_appicon_bg.xml"),
  );
  copy(
    path.join(packages, "card-groups", "android", "drawable", "ic_chevron_right_outline.xml"),
    path.join(drawable, "ic_chevron_right_outline.xml"),
  );

  for (const file of [
    "lenovo_sidebar_phone.xml",
    "lenovo_sidebar_pad.xml",
    "lenovo_tabs_chips_s.xml",
    "lenovo_tabs_chips_s_wrap.xml",
    "lenovo_list_app_item.xml",
    "lenovo_list_section_title_bar.xml",
  ]) {
    const from = file.startsWith("lenovo_sidebar")
      ? path.join(packages, "sidebar", "android", "components", file)
      : file.startsWith("lenovo_tabs")
        ? path.join(packages, "tabs-chips", "android", "components", file)
        : file.startsWith("lenovo_list_app")
          ? path.join(packages, "list-item-app", "android", "components", file)
          : path.join(packages, "list-section-title-bar", "android", "components", file);
    copy(from, path.join(components, file));
  }

  /* —— 基础变量 —— */
  copy(codeXml, path.join(tokens, "code.xml"));
  copy(path.join(tokenRoot, "light-colors.xml"), path.join(android, "base-colors", "values", "colors.xml"));
  copy(path.join(tokenRoot, "dark-colors.xml"), path.join(android, "base-colors", "values-night", "colors.xml"));

  write(
    path.join(tokens, "component-resources.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- 本模块引用的文字样式。基础颜色与尺寸继续来自 tokens/code.xml。 -->
    <style name="Type.Body1.Regular"><item name="android:textSize">14sp</item><item name="android:lineSpacingMultiplier">1.5</item><item name="android:fontFamily">HYQiHei</item><item name="android:textFontWeight">400</item></style>
    <style name="Type.Title1.Bold"><item name="android:textSize">16sp</item><item name="android:lineHeight">22sp</item><item name="android:fontFamily">HYQiHei</item><item name="android:textFontWeight">600</item></style>
    <style name="Type.Subtitle1.Regular"><item name="android:textSize">10sp</item><item name="android:lineSpacingMultiplier">1.2</item><item name="android:fontFamily">HYQiHei</item><item name="android:textFontWeight">400</item></style>
</resources>
`,
  );

  /* —— 响应式约束 ——
     88 / 72 / 40 是本次定稿的页面布局约束，基础变量里没有可直接引用的同义资源；
     这里只声明布局尺寸，颜色、字号、圆角、行高仍引用基础变量。 */
  write(
    path.join(values, "dimens.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Phone：Sidebar 固定 88dp；应用行固定 72dp，图标 40dp，图标区四向 12dp。 -->
    <dimen name="category_sidebar_width">88dp</dimen>
    <dimen name="category_sidebar_weight">0</dimen>
    <dimen name="category_main_weight">1</dimen>
    <dimen name="category_list_item_height">72dp</dimen>
    <dimen name="category_list_item_icon">40dp</dimen>
    <dimen name="category_list_item_icon_box">64dp</dimen>
    <dimen name="category_list_inline_padding">@dimen/spacing_app_grid_padding_phone</dimen>
    <dimen name="category_chips_inline_padding">@dimen/spacing_app_group_padding_phone</dimen>
    <dimen name="category_chip_height">@dimen/height_list_item_phone</dimen>
    <dimen name="category_chip_text_size">@dimen/font_size_list_secondary_phone</dimen>
    <dimen name="category_chip_expand_width">34dp</dimen>
    <integer name="category_list_columns">1</integer>
</resources>
`,
  );
  write(
    path.join(valuesPad, "dimens.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Pad：Sidebar 占屏宽 1/6（1 份对 5 份）；应用行沿用 80dp 与 56dp 图标。 -->
    <dimen name="category_sidebar_width">0dp</dimen>
    <dimen name="category_sidebar_weight">1</dimen>
    <dimen name="category_main_weight">5</dimen>
    <dimen name="category_list_item_height">@dimen/h_xl</dimen>
    <dimen name="category_list_item_icon">@dimen/size_56</dimen>
    <dimen name="category_list_item_icon_box">@dimen/h_xl</dimen>
    <dimen name="category_list_inline_padding">@dimen/spacing_app_grid_padding_pad</dimen>
    <dimen name="category_chips_inline_padding">@dimen/spacing_app_group_padding_pad</dimen>
    <dimen name="category_chip_height">@dimen/height_list_item_pad</dimen>
    <dimen name="category_chip_text_size">@dimen/font_size_list_secondary_pad</dimen>
    <dimen name="category_chip_expand_width">40dp</dimen>
    <integer name="category_list_columns">2</integer>
</resources>
`,
  );
  write(
    path.join(valuesLand, "dimens.xml"),
    `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <!-- Pad 横屏：应用列表 3 列，其余沿用 values-sw600dp。 -->
    <integer name="category_list_columns">3</integer>
</resources>
`,
  );

  /* —— 模块 XML —— */
  const header = `<!--
  LENOVO V2 DELIVERY
  Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包
  Package: category-content
  group_type_code: v2_category_content
  group_type_name: V2-分类页内容区
  Module: 分类页内容区（左侧 Sidebar + 右侧 Chips Tab S Responsive 与应用列表）
  Rule: 单模块一包；只包含本模块的规则、Demo、Android XML 与依赖资源。
  Structure: demo / android / tokens / docs / spec.json / DELIVERY_MANIFEST.json
  Restore: docs/XML_RESTORATION.md
-->
`;

  write(
    path.join(components, "lenovo_v2_category_content.xml"),
    `${header}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1"
    android:orientation="vertical">
    <!-- 入口固定为「标题栏 + 内容」两层。标题栏复用 SectionTitleBar。 -->
    <include
        layout="@layout/lenovo_list_section_title_bar"
        android:layout_width="match_parent"
        android:layout_height="wrap_content" />
    <include
        layout="@layout/lenovo_v2_category_content_content"
        android:layout_width="match_parent"
        android:layout_height="0dp"
        android:layout_weight="1" />
</LinearLayout>
`,
  );

  const main = (pad) => `    <LinearLayout
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="@dimen/category_main_weight"
        android:orientation="vertical">
        <include
            layout="@layout/lenovo_v2_category_content_chips_bar"
            android:layout_width="match_parent"
            android:layout_height="wrap_content" />
        <androidx.recyclerview.widget.RecyclerView
            android:id="@+id/categoryAppList"
            android:layout_width="match_parent"
            android:layout_height="0dp"
            android:layout_weight="1"
            android:clipToPadding="false"
            android:overScrollMode="never"
            android:paddingStart="@dimen/category_list_inline_padding"
            android:paddingEnd="@dimen/category_list_inline_padding"
            android:paddingTop="0dp"
            android:paddingBottom="0dp"
            android:scrollbars="none"
            android:tag="category_list_columns" />
    </LinearLayout>`;

  write(
    path.join(components, "lenovo_v2_category_content_content.xml"),
    `${header}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1"
    android:orientation="horizontal">
    <!-- Phone：Sidebar 固定 88dp，右侧内容占剩余宽度。 -->
    <include
        layout="@layout/lenovo_sidebar_phone"
        android:layout_width="@dimen/category_sidebar_width"
        android:layout_height="match_parent" />
${main(false)}
</LinearLayout>
`,
  );
  write(
    path.join(componentsPad, "lenovo_v2_category_content_content.xml"),
    `${header}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="match_parent"
    android:background="@color/ui_basic_bg_base_1"
    android:orientation="horizontal"
    android:paddingTop="@dimen/size_8">
    <!-- Pad：整行分 6 份，Sidebar 1 份、右侧 5 份，随屏宽自适应；
         顶部 8dp 由共同父层承担，左右两栏一起下移。 -->
    <include
        layout="@layout/lenovo_sidebar_pad"
        android:layout_width="0dp"
        android:layout_height="match_parent"
        android:layout_weight="@dimen/category_sidebar_weight" />
${main(true)}
</LinearLayout>
`,
  );

  /* Chips 条：内容区自己负责左右 14 / 30、上下 8 的页面内距，
     按钮本体、选中态与箭头资源来自 Chips Tab S 组件。 */
  write(
    path.join(components, "lenovo_v2_category_content_chips_bar.xml"),
    `${header}<FrameLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="wrap_content"
    android:paddingStart="@dimen/category_chips_inline_padding"
    android:paddingEnd="@dimen/category_chips_inline_padding"
    android:paddingTop="@dimen/p_list_item_2"
    android:paddingBottom="@dimen/p_list_item_2">
    <HorizontalScrollView
        android:id="@+id/categoryChipsScroll"
        android:layout_width="match_parent"
        android:layout_height="@dimen/category_chip_height"
        android:fillViewport="false"
        android:overScrollMode="never"
        android:paddingEnd="@dimen/category_chip_expand_width"
        android:scrollbars="none">
        <LinearLayout
            android:id="@+id/categoryChipsRow"
            android:layout_width="wrap_content"
            android:layout_height="match_parent"
            android:gravity="center_vertical"
            android:orientation="horizontal">
            <!-- 选中项：functional/green/6 填充 + on-accent/default 文字。 -->
            <TextView
                android:id="@+id/categoryChipAll"
                android:layout_width="wrap_content"
                android:layout_height="@dimen/category_chip_height"
                android:background="@drawable/lenovo_tabs_chip_selected_bg"
                android:gravity="center"
                android:includeFontPadding="false"
                android:paddingStart="@dimen/p_button_m2"
                android:paddingEnd="@dimen/p_button_m2"
                android:singleLine="true"
                android:text="全部"
                android:textColor="@color/on_accent_default"
                android:textSize="@dimen/category_chip_text_size" />
            <TextView
                android:id="@+id/categoryChipMore"
                android:layout_width="wrap_content"
                android:layout_height="@dimen/category_chip_height"
                android:layout_marginStart="@dimen/g_list_item_3"
                android:background="@drawable/lenovo_tabs_chip_bg"
                android:gravity="center"
                android:includeFontPadding="false"
                android:paddingStart="@dimen/p_button_m2"
                android:paddingEnd="@dimen/p_button_m2"
                android:singleLine="true"
                android:text="智能对话"
                android:textColor="@color/ui_basic_text_1"
                android:textSize="@dimen/category_chip_text_size" />
        </LinearLayout>
    </HorizontalScrollView>
    <!-- 只有一排显示不完时才显示；Pad 一排能放下时由宿主设为 GONE。 -->
    <ImageButton
        android:id="@+id/categoryChipsExpand"
        android:layout_width="@dimen/category_chip_expand_width"
        android:layout_height="@dimen/category_chip_height"
        android:layout_gravity="end|center_vertical"
        android:background="@color/ui_basic_bg_base_1"
        android:contentDescription="展开更多"
        android:paddingStart="@dimen/size_8"
        android:paddingEnd="0dp"
        android:scaleType="fitCenter"
        android:src="@drawable/lenovo_tabs_ic_chevron_down" />
</FrameLayout>
`,
  );

  /* 应用行：Phone 72 / 图标 40 / 四向 12；Pad 直接复用 ListItemAppPage Element。 */
  write(
    path.join(components, "lenovo_v2_category_content_app_item.xml"),
    `${header}<LinearLayout xmlns:android="http://schemas.android.com/apk/res/android"
    android:layout_width="match_parent"
    android:layout_height="@dimen/category_list_item_height"
    android:background="@drawable/lenovo_list_app_item_bg"
    android:foreground="@drawable/lenovo_list_app_item_pressed_overlay"
    android:gravity="center_vertical"
    android:orientation="horizontal"
    android:paddingStart="0dp"
    android:paddingEnd="@dimen/size_12">
    <FrameLayout
        android:layout_width="@dimen/category_list_item_icon_box"
        android:layout_height="match_parent">
        <ImageView
            android:id="@+id/categoryAppIcon"
            android:layout_width="@dimen/category_list_item_icon"
            android:layout_height="@dimen/category_list_item_icon"
            android:layout_gravity="center"
            android:background="@drawable/lenovo_accessory_image_appicon_bg"
            android:clipToOutline="true"
            android:contentDescription="@null"
            android:scaleType="centerCrop" />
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
            android:orientation="vertical"
            android:paddingEnd="@dimen/g_list_item_3">
            <TextView
                android:id="@+id/categoryAppName"
                style="@style/Type.Title1.Bold"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_1" />
            <TextView
                android:id="@+id/categoryAppDescription"
                android:layout_width="match_parent"
                android:layout_height="wrap_content"
                android:ellipsize="end"
                android:maxLines="1"
                android:textColor="@color/ui_basic_text_2"
                android:textSize="@dimen/size_subtitle_12" />
        </LinearLayout>
        <Button
            android:id="@+id/categoryAppAction"
            android:layout_width="wrap_content"
            android:layout_height="@dimen/h_m2"
            android:background="@drawable/lenovo_button_default_selector"
            android:minWidth="@dimen/mw_button_m3"
            android:minHeight="@dimen/h_m2"
            android:paddingStart="@dimen/p_button_m2"
            android:paddingEnd="@dimen/p_button_m2"
            android:text="安装"
            android:textColor="@color/lenovo_button_default_text"
            android:textSize="@dimen/size_button_14" />
    </LinearLayout>
</LinearLayout>
`,
  );
  write(
    path.join(componentsPad, "lenovo_v2_category_content_app_item.xml"),
    `${header}<!-- Pad：沿用 ListItemAppPage Element 的 80dp 行高、56dp 图标与分割线。 -->
<include xmlns:android="http://schemas.android.com/apk/res/android"
    layout="@layout/lenovo_list_app_item"
    android:layout_width="match_parent"
    android:layout_height="@dimen/category_list_item_height" />
`,
  );

  /* —— 文档 —— */
  const frameLines = boards
    .map((frame) => `| ${layer(frame)} | ${frame.width} × ${frame.contentHeight}dp | ${frame.id}.html |`)
    .join("\n");
  const composeLines = [
    "- Sidebar ×2：定义分类栏 Phone 固定 88dp / Pad 屏宽的 1/6、行高 56dp、选中底色 base_1 与未选中白底的样式与使用规范。",
    "- Chips Tab S Responsive ×2：定义 Chip 条在 Phone / Pad 下的 12sp / 14sp 字号、26dp / 32dp 高、展开收起与选中定位规范。",
    "- ListItemAppPage Element ×3：定义应用行在 Phone 单列 72dp / 图标 40dp、Pad 竖屏 2 列 / 横屏 3 列（80dp / 56dp 图标）的样式与使用规范。",
  ];

  write(
    path.join(packageRoot, "README.md"),
    `# 分类页 · 内容区

**组件说明**：定义分类页内容区（Sidebar、Chips Tab S Responsive、应用列表）的结构、样式与交互规范，用于应用分类浏览、筛选与切换。

**模块构成**：

${composeLines.join("\n")}

## 交互

- Sidebar 是**一个整体滚动区**：顶部「智能生成」、中部分类、底部入口一起滚动，没有固定行；三处共用同一个选中索引。
- 点击 Sidebar 切换分类：选中底色从旧行滑到新行（约 250ms），右侧 Chips 保持当前筛选但重新定位到可视区，应用列表换数据并回到顶部。
- Chips 默认一排；一排显示不完才出现展开按钮。Pad 横竖屏能全部显示时，不出现展开按钮。
- 展开后点选某个 Chip：**点下的同时收起**，并立即把选中项定位到可视区；前面的 Chip 仍保留，整排继续可以横向滑动。
- 未展开时点选 Chip：列表换一批数据并回到顶部；展开态下滚动手势由 Chips 自己处理，不会误触列表。
- 应用行按压：整行 80% 不透明度、内容缩到 96%，分隔线一起变淡。
- 安装按钮：默认「安装」→ 下载进度 → 点击暂停显示「继续」→ 继续下载 → 完成后显示「打开」；按钮按压只反馈自身，不压整行。
- 浅色 / 深色只切换同一语义变量的配对值，不改变结构。

## 交付内容

- \`demo/\`：可离线打开的交互 Demo，含 Phone、Pad 竖屏、Pad 横屏三块画板与 Light / Dark。
- \`android/\`：模块入口、内容布局、应用行、Chips 条，以及 Sidebar / Chips / 应用行 / 按钮 / 标题栏依赖资源。
- \`tokens/\`：基础变量与组件文字样式。
- \`docs/\`：实现契约、Figma 来源、视觉验收与 XML 还原说明。
- \`spec.json\`、\`ADAPTATION_RULES.md\`、\`DELIVERY_MANIFEST.json\`、\`CHANGELOG.md\`。

## 画板

| 画板 | 内容区尺寸 | 单页 |
| --- | --- | --- |
${frameLines}

总览：\`demo/index.html\`。解压后直接双击打开；Pad 横屏可直接打开 \`demo/pad-landscape.html\`。

## Android 接入

1. \`android/components\` 与 \`android/components-sw600dp\` 复制到 \`res/layout\` 与 \`res/layout-sw600dp\`。
2. \`android/drawable\`、\`android/color\`、\`android/base-colors\` 分别并入对应资源目录。
3. \`android/values\`、\`values-sw600dp\`、\`values-sw600dp-land\` 合并到同名资源目录。
4. 列表用 \`GridLayoutManager\`，列数读 \`@integer/category_list_columns\`。
5. 详细交互与状态机见 \`docs/IMPLEMENTATION.md\`。

底部导航属于页面壳层，本模块不重做；顶部 / 底部的通透框架由全站壳层统一提供。
`,
  );

  write(
    path.join(packageRoot, "ADAPTATION_RULES.md"),
    `# V2-分类页内容区 · v2_category_content 适配规则

| 项目 | Phone | Pad 竖屏 | Pad 横屏 |
| --- | --- | --- | --- |
| 内容区结构 | 左右分栏 | 左右分栏 | 左右分栏 |
| Sidebar 宽度 | 固定 88dp | 屏宽 1/6 | 屏宽 1/6 |
| Sidebar 行高 | 56dp | 56dp | 56dp |
| 应用列表列数 | 1 | 2 | 3 |
| 应用行高 | 固定 72dp | 80dp | 80dp |
| 应用图标 | 40dp，四周 12dp | 56dp | 56dp |
| Chips 左右内距 | 14dp | 30dp | 30dp |
| Chips 上下内距 | 8dp | 8dp | 8dp |
| Chip 字号 / 高 | 12sp / 26dp | 14sp / 32dp | 14sp / 32dp |
| 列表左右内距 | 4dp | 18dp | 18dp |

## 规则

- Sidebar 是**一个整体滚动区**，首行、中部分类、底部入口一起滚动；不设固定行。
- Sidebar 选中底色为 \`ui_basic_bg_base_1\`，未选中为 \`ui_advanced_fill_list_item_card\`；连续未选中行组成白区段，段首右上与段尾右下各有 \`r_m3\` 圆角，列表末尾白色延伸区补齐可用高度。文字分别用 \`ui_basic_text_1\` / \`ui_basic_text_2\`。
- Sidebar 与 Chips 是两个独立选中态：切换分类会刷新列表并重新定位 Chips，但保留当前 Chip。
- Chips 默认一排，显示不完才出现展开按钮；Pad 能全部展示时不出现按钮。
- 展开后点选 Chip，立即收起并定位到选中项；收起后整排仍可横滑。
- 应用列表左右内距与 Chips 内距不同，两者不共用同一个 padding。
- 颜色、字号、圆角、行高全部引用基础变量；88 / 72 / 40 是页面布局约束，写在 \`android/values*/dimens.xml\`，不新增视觉 token。
- 顶部与底部框架（含 Bottom Navigation 的通透感）由全站壳层负责，本模块只交付内容区。
`,
  );

  write(
    path.join(docs, "IMPLEMENTATION.md"),
    `# V2-分类页内容区 · 实现契约

模块标识：\`v2_category_content\` / \`V2-分类页内容区\`。

## 1. 来源与同源关系

- Figma：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=269-59337
- 应用行：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5119-54887
- Sidebar：https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5168-250472
- Demo、Android XML、\`spec.json\` 使用同一份分类带与应用池；Demo 是交互参考，\`tokens/code.xml\` 是变量来源。

## 2. 布局还原

1. 入口 \`lenovo_v2_category_content.xml\` 固定两层：\`lenovo_list_section_title_bar\` + 内容。
2. 内容 \`lenovo_v2_category_content_content.xml\` 为左右结构：Sidebar + 右侧主区。
3. 右侧主区上下结构：Chips 条 + \`RecyclerView\` 应用列表。
4. Phone 用 \`android/components\`，Pad 用 \`android/components-sw600dp\`；同名文件由资源限定符自动选择。
5. Pad 横屏列数由 \`values-sw600dp-land\` 的 \`category_list_columns\` 覆盖为 3。
6. 列表内距来自 \`spacing_app_grid_padding_phone\` / \`spacing_app_grid_padding_pad\`；Chips 内距来自 \`spacing_app_group_padding_phone\` / \`spacing_app_group_padding_pad\`。

## 3. 数据与状态

\`\`\`kotlin
data class CategoryState(
    val sidebarIndex: Int = 0,
    val chipIndex: Int = 0,
    val chipsExpanded: Boolean = false,
)
\`\`\`

- \`sidebarIndex\` 覆盖「智能生成 + 中部分类 + 底部入口」的整列序号。
- Sidebar 与 Chips 互不覆盖；切换 Sidebar 时保留 \`chipIndex\`，列表按两者组合重新取数。
- 列表数据变化后 \`scrollToPosition(0)\`。

## 4. 交互契约

### 4.1 Sidebar

- 整栏只有一个 \`ScrollView\`：首行、中部分类、底部入口一起滚动；不得拆分固定区。
- 点击任意行：更新 \`sidebarIndex\`，其余行取消选中；选中底色使用一层背景从旧行平滑移到新行，时长约 250ms，不使用整行闪烁。
- 未选中区段按 start / middle / end 分配背景，段首只圆右上、段尾只圆右下；选中行使用 \`lenovo_sidebar_item_bg_selected\`。列表末尾保留白色延伸区，避免分类数量少时背景提前结束。
- 切换后刷新应用列表并回到顶部，同时让 Chips 当前选中项重新进入可视区。

### 4.2 Chips 展开 / 收起

- 首次布局测量每个 Chip 的自然宽度之和；超过可用宽度才显示展开按钮。Pad 横竖屏能全部展示时隐藏按钮。
- 展开：按可用宽度换行，条高随行数增加，列表向下让位。
- 收起：恢复单排，整排可横向滑动，前面未选中的 Chip 必须保留。
- **展开态点选 Chip：同一次点击里先收起，再更新选中项并定位；不得等用户滚动列表才收起。**
- 定位只保证选中项完整可见，不强制顶到最前；定位后仍保留前后 Chip 并可继续横滑。
- 横向拖拽超过 3dp 才视为滑动，滑动结束后的 click 不触发选中。

参考状态机：

\`\`\`kotlin
fun onChipClick(index: Int) {
    state = state.copy(chipIndex = index, chipsExpanded = false)
    reloadApps()
    appList.scrollToPosition(0)
    chipsRow.post { chipsRow.revealSelected(index) }
}
\`\`\`

### 4.3 应用行与安装按钮

- 整行点击进入详情；按压时整行 80% 不透明度、内容层 96%，分隔线一起变淡。
- 安装按钮点击不冒泡到整行；状态依次为「安装 → 进度 → 暂停 / 继续 → 完成 / 打开」。
- 列表列数用 \`GridLayoutManager(context, resources.getInteger(R.integer.category_list_columns))\`。

### 4.4 深浅色

- 只切换同一语义变量的配对值；Sidebar、Chips、应用行、按钮都不得写死颜色。

## 5. 验收

- Phone、Pad 竖屏、Pad 横屏各打开一次 Demo，按 README 的交互清单逐条操作。
- 检查 Sidebar 整栏滚动、Chips 展开点选即收、选中项可见且仍可横滑、列表切换回顶。
- 检查 Phone 应用行 72dp / 图标 40dp / 四向 12dp；Pad 维持 80dp / 56dp。
- 检查 XML 能通过 \`xmllint\`，颜色与尺寸引用能解析。
`,
  );

  write(
    path.join(docs, "REFERENCES.md"),
    `# Figma 参考

| 内容 | 链接 |
| --- | --- |
| 分类页整体 | https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=269-59337 |
| Phone 应用行 72dp / 图标 40dp | https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5119-54887 |
| Sidebar 组件与点击态 | https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=5168-250472 |

## 验收截图

- Light Phone
- Light Pad 竖屏
- Light Pad 横屏
- Dark Phone
- Dark Pad 竖屏
- Dark Pad 横屏
- Chips 展开态 / 收起后定位选中项
- Sidebar 选中态切换中间帧
`,
  );

  write(
    path.join(docs, "VISUAL_ACCEPTANCE.md"),
    `# 视觉验收 · V2-分类页内容区

状态：待与 Figma 截图逐项比对。

## 结构

- [ ] 入口为标题栏 + 内容两层。
- [ ] 内容区左 Sidebar、右 Chips + 列表。
- [ ] Sidebar 是一个整体滚动区，首行与最后两行都随滚动移动。
- [ ] 底部导航保持全站通透框架。

## 尺寸

- [ ] Phone Sidebar 88dp；Pad Sidebar 占屏宽 1/6。
- [ ] Phone 应用行 72dp，图标 40dp，图标区四向 12dp。
- [ ] Pad 应用行 80dp、图标 56dp。
- [ ] Phone 1 列、Pad 竖屏 2 列、Pad 横屏 3 列。
- [ ] Chips 左右 14 / 30，上下 8；字号 12 / 14sp，高度 26 / 32dp。
- [ ] 列表左右 4 / 18，上下 0。

## 状态与交互

- [ ] Sidebar 选中底色为 base_1，未选中为白底；切换有平滑位移。
- [ ] Chips 展开后点选立即收起并定位，前面 Chip 仍在。
- [ ] 收起后仍可横向滑动。
- [ ] 应用行按压与安装状态正确。
- [ ] Light / Dark 成对。

## 资源

- [ ] 所有颜色、字号、圆角、间距引用基础变量。
- [ ] XML 通过 \`xmllint\`，无未解析引用。
- [ ] 包内只出现 \`v2_category_content\` 一个模块标识。
`,
  );

  write(
    path.join(docs, "XML_RESTORATION.md"),
    `# Android XML 还原说明

## 模块

- \`group_type_code\`：\`v2_category_content\`
- \`group_type_name\`：\`V2-分类页内容区\`

## 入口与内容

- 入口：\`android/components/lenovo_v2_category_content.xml\`
- 内容（Phone）：\`android/components/lenovo_v2_category_content_content.xml\`
- 内容（Pad）：\`android/components-sw600dp/lenovo_v2_category_content_content.xml\`
- Chips 条：\`android/components/lenovo_v2_category_content_chips_bar.xml\`
- 应用行（Phone）：\`android/components/lenovo_v2_category_content_app_item.xml\`
- 应用行（Pad）：\`android/components-sw600dp/lenovo_v2_category_content_app_item.xml\`

## 还原顺序

1. \`android/components\` → \`res/layout\`；\`android/components-sw600dp\` → \`res/layout-sw600dp\`。
2. \`android/drawable\` → \`res/drawable\`；\`android/color\` → \`res/color\`。
3. \`android/base-colors/values\` → \`res/values\`；\`android/base-colors/values-night\` → \`res/values-night\`。
4. \`android/values/dimens.xml\` → \`res/values\`；\`values-sw600dp\`、\`values-sw600dp-land\` 同理。
5. \`tokens/code.xml\` 与 \`tokens/component-resources.xml\` 合并到主题资源。
6. 列表适配器 inflate \`lenovo_v2_category_content_app_item\`；资源限定符会自动切到 Pad 版。

## 依赖列表

- \`lenovo_sidebar_phone.xml\` / \`lenovo_sidebar_pad.xml\`
- \`lenovo_tabs_chips_s.xml\` / \`lenovo_tabs_chips_s_wrap.xml\`（Chips 状态与换行参考）
- \`lenovo_list_app_item.xml\`
- \`lenovo_list_section_title_bar.xml\`
- \`lenovo_tabs_chip_bg.xml\` / \`lenovo_tabs_chip_selected_bg.xml\` / \`lenovo_tabs_ic_chevron_down.xml\` / \`lenovo_tabs_ic_chevron_up.xml\`
- \`lenovo_list_app_item_bg.xml\` / \`lenovo_list_app_item_pressed_overlay.xml\` / \`lenovo_list_app_item_press_mask.xml\`
- \`lenovo_accessory_image_appicon_bg.xml\`
- \`lenovo_button_default_selector.xml\` 与 button secondary 三态 drawable
- \`lenovo_sidebar_text_color.xml\` / \`lenovo_button_default_text.xml\`

## 约束

- 颜色、字号、圆角、行高只引用 \`tokens/code.xml\` 中的基础变量。
- \`category_sidebar_width\`、\`category_list_item_height\`、\`category_list_item_icon\` 是本页布局约束，不是新增视觉 token；数值直接对应定稿规格。
- Chips 的展开按钮只在单排溢出时显示；Pad 能全部显示时设为 \`GONE\`。
`,
  );

  write(
    path.join(packageRoot, "CHANGELOG.md"),
    `# Change Log

- Generated ${new Date().toISOString()}.
- Added Android module entry/content layouts, dependency resources, responsive dimens and integer column counts.
- Added interaction contract for Sidebar scrolling, Chips expand/collapse and select-then-collapse positioning.
- Added spec metadata, adaptation rules, implementation contract, visual acceptance and XML restoration docs.
`,
  );

  /* —— spec.json：补模块标识、Android 布局、变体、规则与交互 —— */
  const specPath = path.join(packageRoot, "spec.json");
  const spec = JSON.parse(fs.readFileSync(specPath, "utf8"));
  Object.assign(spec, {
    group_type_code: "v2_category_content",
    group_type_name: "V2-分类页内容区",
    androidLayout: "android/components/lenovo_v2_category_content.xml",
    layoutDependencies: [
      "android/components/lenovo_list_section_title_bar.xml",
      "android/components/lenovo_sidebar_phone.xml",
      "android/components/lenovo_sidebar_pad.xml",
      "android/components/lenovo_tabs_chips_s.xml",
      "android/components/lenovo_tabs_chips_s_wrap.xml",
      "android/components/lenovo_list_app_item.xml",
      "android/components/lenovo_v2_category_content_content.xml",
      "android/components-sw600dp/lenovo_v2_category_content_content.xml",
      "android/components/lenovo_v2_category_content_chips_bar.xml",
      "android/components/lenovo_v2_category_content_app_item.xml",
      "android/components-sw600dp/lenovo_v2_category_content_app_item.xml",
    ],
    variants: [
      {
        name: "Phone",
        width: 360,
        height: boards.find((frame) => frame.id === "phone")?.contentHeight,
        resource: "@layout/lenovo_v2_category_content",
      },
      {
        name: "Pad 竖屏",
        width: 800,
        height: boards.find((frame) => frame.id === "pad-portrait")?.contentHeight,
        resource: "@layout/lenovo_v2_category_content",
      },
      {
        name: "Pad 横屏",
        width: 1280,
        height: boards.find((frame) => frame.id === "pad-landscape")?.contentHeight,
        resource: "@layout/lenovo_v2_category_content",
      },
    ],
    responsiveRules: {
      sidebar: { phone: "88dp", pad: "screen/6" },
      listColumns: { phone: 1, padPortrait: 2, padLandscape: 3 },
      appItem: {
        phone: { height: 72, icon: 40, iconPadding: 12 },
        pad: { height: 80, icon: 56 },
      },
      chips: {
        inlinePadding: { phone: 14, pad: 30 },
        blockPadding: 8,
        textSize: { phone: 12, pad: 14 },
        height: { phone: 26, pad: 32 },
        expandedOnlyWhenOverflow: true,
      },
      listInlinePadding: { phone: 4, pad: 18 },
    },
    interactions: [
      {
        id: "sidebar-switch",
        trigger: "点击 Sidebar 任意一行",
        result: "选中底色平滑移到新行，分类与列表数据同步切换，列表回到顶部；Sidebar 首行与最后两行在同一滚动区。",
      },
      {
        id: "chips-select-collapse",
        trigger: "展开 Chips 后点选任意 Chip",
        result: "同一次点击里立即收起，并定位到选中项；前面的 Chip 保留，整排仍可横向滑动。",
      },
      {
        id: "chips-overflow",
        trigger: "Chips 单排宽度不足 / 足够",
        result: "不足才显示展开按钮；Pad 能全部显示时不显示按钮。",
      },
      {
        id: "list-switch",
        trigger: "Sidebar 或 Chip 变化",
        result: "应用列表换一批数据并回到顶部。",
      },
      {
        id: "app-press",
        trigger: "按住应用行",
        result: "整行 80% 不透明度、内容缩到 96%，分隔线一起变淡。",
      },
      {
        id: "install-state",
        trigger: "点击安装按钮",
        result: "安装 → 进度 → 暂停 / 继续 → 完成 / 打开；按钮点击不冒泡到整行。",
      },
    ],
    docs: {
      implementation: "docs/IMPLEMENTATION.md",
      references: "docs/REFERENCES.md",
      visualAcceptance: "docs/VISUAL_ACCEPTANCE.md",
      xmlRestoration: "docs/XML_RESTORATION.md",
      adaptationRules: "ADAPTATION_RULES.md",
    },
    data: {
      categories: [categoryBand.primary || "智能生成", ...(categoryBand.entries || []).map((entry) => entry.title), ...(categoryBand.bottomEntries || []).map((entry) => entry.title)],
      filters: (categoryBand.filters || []).map((entry) => entry.title),
      appCount: apps.length,
    },
  });
  fs.writeFileSync(specPath, JSON.stringify(spec, null, 2) + "\n");

  /* —— 文件清单 —— */
  const relativeFiles = [
    ...listFiles(packageRoot).map((filename) => path.relative(packageRoot, filename).split(path.sep).join("/")),
    "DELIVERY_MANIFEST.json",
  ].sort();
  write(
    path.join(packageRoot, "DELIVERY_MANIFEST.json"),
    JSON.stringify(
      {
        package: "category-content",
        name: "V2-分类页内容区",
        group_type_code: "v2_category_content",
        group_type_name: "V2-分类页内容区",
        generatedAt: new Date().toISOString(),
        androidLayout: "android/components/lenovo_v2_category_content.xml",
        baseContract: {
          codeXml: "tokens/code.xml",
          lightDarkPaired: true,
          responsive: ["Phone", "Pad 竖屏", "Pad 横屏"],
        },
        interactions: "docs/IMPLEMENTATION.md",
        files: relativeFiles,
      },
      null,
      2,
    ) + "\n",
  );
}
