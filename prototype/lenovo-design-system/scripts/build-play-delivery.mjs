#!/usr/bin/env node
// 秒玩 · 小游戏｜四个卡片模块的独立交付包。
//
// 每个包只包含一个模块：可离线打开的 Demo、基础变量、Android 资源闭包、
// 规格 JSON、接入说明与验收清单。资源闭包从根 layout 递归解析 @layout /
// @drawable / @color，避免出现「包内 include 找不到」的断链。

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const androidDir = path.join(projectRoot, "generated", "android");
const demoRoot = path.join(projectRoot, "generated", "play-modules-demo");
const outRoot = path.join(projectRoot, "generated", "play-packages");

const MODULES = [
  {
    id: "play-card-immersive",
    demoDir: "card-group-immersive",
    name: "秒玩 · 小游戏｜重点内容突出卡（沉浸式）",
    shortName: "重点内容突出卡 · 沉浸式",
    layout: "lenovo_card_group_featured_play",
    width: 328,
    height: 246,
    description:
      "秒玩 · 小游戏首页重点卡：246dp 封面 + 95dp 底部渐变遮罩 + 80dp 应用行；圆形应用图标，白色「秒玩」按钮。",
    structure: [
      "卡片 328 × 246dp，圆角 r_l1，表面 ui-basic/fill/list-item-card + 0.6dp ui-basic/line-1 描边。",
      "封面铺满 246dp；底部 95dp 渐变遮罩，从透明过渡到卡片媒体主色叠加 50% 黑。",
      "应用行高 80dp，贴底；应用图标 50dp 圆形（r_full），右侧为应用名、一句话描述与白色「秒玩」按钮。",
      "应用名 Type.Title1.Bold（16sp / 22dp），一句话描述 Type.Subtitle2.Regular（12sp）。",
      "按钮复用 Button white M：66 × 32dp、r_full，文案「秒玩」。",
    ],
    rules: [
      "仅用于秒玩频道 · 小游戏的沉浸式重点卡；应用频道与常规卡继续使用非 play 资源。",
      "小游戏图标必须是圆形，加载缺省底色 ui-basic/fill/element-1，不得加描边。",
      "底部按钮为白色底 + on-accent 文字，文案固定「秒玩」。",
      "封面图未加载时显示媒体占位，不使用透明或纯黑底。",
    ],
    demoChecks: { class: "card-group-immersive", expected: 1 },
  },
  {
    id: "play-card-editor-multi",
    demoDir: "card-group-editor-multi",
    name: "秒玩 · 小游戏｜小编推荐（多应用）",
    shortName: "小编推荐 · 多应用",
    layout: "lenovo_card_group_editor_multi_play",
    width: 328,
    height: 246,
    description:
      "秒玩 · 小游戏小编推荐多应用卡：246dp 封面、65dp 文本区、0.6dp 分隔线与 74dp 四应用区，应用图标为圆形。",
    structure: [
      "卡片 328 × 246dp，圆角 r_l1；封面铺满，底部叠 77dp 渐变并上移 74dp。",
      "文本区 65dp：标题 Type.Title2.Bold（18sp），描述 Type.Subtitle2.Regular（12sp），左右内距 12dp。",
      "0.6dp 分隔线，左右内距 12dp，颜色 ui-basic/line-1。",
      "四应用区 74dp，四等分居中；每个图标 50dp 圆形（r_full），左右内距 12dp。",
      "本模块没有操作按钮，整卡可点击进入推荐内容。",
    ],
    rules: [
      "仅用于秒玩频道 · 小游戏的小编推荐多应用卡。",
      "四个应用图标固定 50dp、圆形、r_full；缺省底色 ui-basic/fill/element-1。",
      "分隔线与卡片描边均引用 ui-basic/line-1，不新增颜色。",
      "应用数量固定 4 个，剩余空间四等分，不改变图标尺寸。",
    ],
    demoChecks: { class: "card-group-editor-multi", expected: 1 },
  },
  {
    id: "play-card-ranking-three",
    demoDir: "card-group-ranking-three",
    name: "秒玩 · 小游戏｜榜单卡组（3 行组）",
    shortName: "榜单卡组 · 3行组",
    layout: "lenovo_card_group_ranking_three_play",
    width: 328,
    height: 243,
    description:
      "秒玩 · 小游戏榜单 3 行组：每组 3 行 ListItemApp Page，共 5 组；组间距 0，整条轨道左 responsive/app_grid_padding、右 spacing/p_list_item_1。",
    structure: [
      "单组 336dp 宽、3 行 × 80dp = 240dp，行间距 0、圆角 0。",
      "每行左侧 Icon 区 80dp：56dp 圆形图标 + 四周 12dp；Icon 区与内容区间距 0。",
      "内容区右侧 12dp；文本与「秒玩」按钮间距 0，按钮为蓝色 M（66 × 32dp）。",
      "每行底部 DividerInRow 从 x=80dp 画到行右边缘，颜色 ui-basic/line-1。",
      "横向轨道承载 5 个组，组与组之间间距 0；左内距 responsive/app_grid_padding（Phone 4dp / Pad 18dp），右内距 spacing/p_list_item_1（4dp）。",
    ],
    rules: [
      "3 行组只用于秒玩 · 小游戏榜单；不得替换成单行组或排行卡。",
      "5 个组外层不再叠加 4/0/4/0 内距；内距只存在于整条横向轨道。",
      "小游戏图标为 56dp 圆形（r_full）；缺省底色 ui-basic/fill/element-1。",
      "按钮为蓝色 M，文案「秒玩」；文本与按钮的列间距为 0。",
    ],
    demoChecks: { class: "ranking-three", expected: 5, listItemApp: 15 },
  },
  {
    id: "play-card-ranking-card",
    demoDir: "card-group-ranking-card",
    name: "秒玩 · 小游戏｜榜单卡组（排行卡）",
    shortName: "榜单卡组 · 排行卡",
    layout: "lenovo_card_group_ranking_card_play",
    width: 328,
    height: 246,
    minWidth: 261,
    description:
      "秒玩 · 小游戏排行卡：40dp 标题区 + 206dp 内容区，纵向三等分放 3 个 ListItemApp Card；圆形 50dp 图标与蓝色「秒玩」按钮。",
    structure: [
      "卡片 328 × 246dp，最小宽 261dp；圆角 r_l1，描边 0.6dp ui-basic/line-1。",
      "标题区 40dp，复用 SectionTitleBar 大；左右内距沿用 screen_margin / app_group_padding。",
      "内容区固定 206dp：左右 16dp、上 8dp、下 12dp；标题区与内容区间距 0。",
      "内容区纵向三等分，每行 50dp，放 ListItemApp Card；图标 50dp 圆形（r_full），按钮蓝色 M，文案「秒玩」。",
      "背景固定取 ui-advanced/fill/list-item-card，不叠 functional 色；深浅模式由同一 token 切换。",
    ],
    rules: [
      "仅用于秒玩 · 小游戏排行卡；同一轨道相邻卡片不得使用同一色族。",
      "图标 50dp、1:1、r_full；缺省底色 ui-basic/fill/element-1。",
      "按钮蓝色 M，文案「秒玩」；按钮不得压过行内文本。",
      "最多 3 行，行高 50dp；不得增加第四行。",
    ],
    demoChecks: { class: "ranking-card", expected: 1, listItemApp: 3 },
  },
];

const read = (file) => fs.readFileSync(file, "utf8");

function copyTree(from, to) {
  fs.mkdirSync(to, { recursive: true });
  for (const entry of fs.readdirSync(from, { withFileTypes: true })) {
    const source = path.join(from, entry.name);
    const target = path.join(to, entry.name);
    if (entry.isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
}

function listFiles(directory) {
  const files = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...listFiles(filename));
    else files.push(filename);
  }
  return files;
}

function resourceNames(file, kind) {
  const source = read(file);
  const names = new Set();
  const pattern = new RegExp(`<${kind}\\s+name="([^"]+)"`, "g");
  for (const match of source.matchAll(pattern)) names.add(match[1]);
  return names;
}

function allDimenNames() {
  const names = new Set();
  for (const file of [
    path.join(androidDir, "code.xml"),
    path.join(androidDir, "component-resources.xml"),
    path.join(androidDir, "responsive", "values", "dimens.xml"),
    path.join(androidDir, "responsive", "values-sw600dp", "dimens.xml"),
  ]) {
    for (const name of resourceNames(file, "dimen")) names.add(name);
  }
  return names;
}

// color 目录里既有 <color> 资源，也有以文件名作为资源名的 selector。
// 解析 @color 引用时两种都要能找到定义文件，否则 drawable 会断链。
const colorNameToFile = new Map();
for (const file of fs.readdirSync(path.join(androidDir, "color"))) {
  if (!file.endsWith(".xml")) continue;
  const name = path.basename(file, ".xml");
  colorNameToFile.set(name, file);
  for (const colorName of resourceNames(path.join(androidDir, "color", file), "color")) {
    colorNameToFile.set(colorName, file);
  }
}

function collectClosure(rootLayout) {
  const components = new Set();
  const drawables = new Set();
  const colorFiles = new Set();
  const unresolved = [];
  const seen = new Set();
  const layoutQueue = [rootLayout];
  const drawableQueue = [];

  const componentFile = (name) => path.join(androidDir, "components", `${name}.xml`);
  const drawableFile = (name) => path.join(androidDir, "drawable", `${name}.xml`);
  const colorFile = (name) => path.join(androidDir, "color", `${name}.xml`);

  while (layoutQueue.length || drawableQueue.length) {
    if (layoutQueue.length) {
      const name = layoutQueue.shift();
      if (components.has(name)) continue;
      const file = componentFile(name);
      if (!fs.existsSync(file)) {
        unresolved.push(`@layout/${name}`);
        continue;
      }
      components.add(name);
      for (const ref of read(file).matchAll(/@(layout|drawable|color|dimen|style|string)\/([A-Za-z0-9_.]+)/g)) {
        const [, kind, value] = ref;
        if (kind === "layout") layoutQueue.push(value);
        if (kind === "drawable") drawableQueue.push(value);
        if (kind === "color" && colorNameToFile.has(value)) {
          colorFiles.add(path.basename(colorNameToFile.get(value), ".xml"));
        }
      }
      continue;
    }
    const name = drawableQueue.shift();
    if (drawables.has(name)) continue;
    const file = drawableFile(name);
    if (!fs.existsSync(file)) {
      unresolved.push(`@drawable/${name}`);
      continue;
    }
    drawables.add(name);
    for (const ref of read(file).matchAll(/@(drawable|color)\/([A-Za-z0-9_.]+)/g)) {
      const [, kind, value] = ref;
      if (kind === "drawable") drawableQueue.push(value);
      if (kind === "color" && colorNameToFile.has(value)) {
        colorFiles.add(path.basename(colorNameToFile.get(value), ".xml"));
      }
    }
  }
  return {
    components: [...components].sort(),
    drawables: [...drawables].sort(),
    colorFiles: [...colorFiles].sort(),
    unresolved: [...new Set(unresolved)],
  };
}

const baseColorNames = new Set();
for (const mode of ["values", "values-night"]) {
  const file = path.join(androidDir, "base-colors", mode, "colors.xml");
  for (const name of resourceNames(file, "color")) baseColorNames.add(name);
}
const colorResourceNames = new Set(baseColorNames);
for (const file of fs.readdirSync(path.join(androidDir, "color"))) {
  if (!file.endsWith(".xml")) continue;
  for (const name of resourceNames(path.join(androidDir, "color", file), "color")) {
    colorResourceNames.add(name);
  }
}
for (const name of resourceNames(path.join(androidDir, "component-resources.xml"), "color")) {
  colorResourceNames.add(name);
}

const dimenNames = allDimenNames();
const styleNames = resourceNames(path.join(androidDir, "component-resources.xml"), "style");
const stringNames = resourceNames(path.join(androidDir, "component-resources.xml"), "string");

function checkAndroidResources(packageRoot) {
  const problems = [];
  const componentNames = new Set(
    fs.readdirSync(path.join(packageRoot, "android", "components")).map((file) => path.basename(file, ".xml")),
  );
  const drawableNames = new Set(
    fs.readdirSync(path.join(packageRoot, "android", "drawable")).map((file) => path.basename(file, ".xml")),
  );
  const localColors = new Set();
  for (const mode of ["values", "values-night"]) {
    for (const name of resourceNames(path.join(packageRoot, "android", "base-colors", mode, "colors.xml"), "color")) {
      localColors.add(name);
    }
  }
  for (const file of fs.readdirSync(path.join(packageRoot, "android", "color"))) {
    if (!file.endsWith(".xml")) continue;
    // selector 的资源名来自文件名，而不是内部的 <color name>。
    localColors.add(path.basename(file, ".xml"));
    for (const name of resourceNames(path.join(packageRoot, "android", "color", file), "color")) localColors.add(name);
  }
  const localDimens = new Set();
  for (const file of listFiles(path.join(packageRoot, "android", "responsive"))) {
    if (!file.endsWith("dimens.xml")) continue;
    for (const name of resourceNames(file, "dimen")) localDimens.add(name);
  }
  for (const name of resourceNames(path.join(packageRoot, "tokens", "code.xml"), "dimen")) localDimens.add(name);
  for (const name of resourceNames(path.join(packageRoot, "tokens", "component-resources.xml"), "dimen")) localDimens.add(name);
  const localStyles = new Set([
    ...resourceNames(path.join(packageRoot, "tokens", "code.xml"), "style"),
    ...resourceNames(path.join(packageRoot, "tokens", "component-resources.xml"), "style"),
  ]);
  const localStrings = new Set([
    ...resourceNames(path.join(packageRoot, "tokens", "code.xml"), "string"),
    ...resourceNames(path.join(packageRoot, "tokens", "component-resources.xml"), "string"),
  ]);

  for (const file of listFiles(path.join(packageRoot, "android", "components"))) {
    if (!file.endsWith(".xml")) continue;
    checkRefs(read(file), path.relative(packageRoot, file));
  }
  for (const file of listFiles(path.join(packageRoot, "android", "drawable"))) {
    if (!file.endsWith(".xml")) continue;
    checkRefs(read(file), path.relative(packageRoot, file));
  }
  for (const file of listFiles(path.join(packageRoot, "android", "color"))) {
    if (!file.endsWith(".xml")) continue;
    checkRefs(read(file), path.relative(packageRoot, file));
  }

  function checkRefs(source, file) {
    for (const ref of source.matchAll(/@(layout|drawable|color|dimen|style|string)\/([A-Za-z0-9_.]+)/g)) {
      const [, kind, name] = ref;
      const ok =
        (kind === "layout" && componentNames.has(name)) ||
        (kind === "drawable" && drawableNames.has(name)) ||
        (kind === "color" && localColors.has(name)) ||
        (kind === "dimen" && localDimens.has(name)) ||
        (kind === "style" && localStyles.has(name)) ||
        (kind === "string" && localStrings.has(name));
      if (!ok) problems.push(`${file}: unresolved @${kind}/${name}`);
    }
  }
  return problems;
}

function writeSpec(module, closure) {
  return {
    id: module.id,
    name: module.name,
    cnName: module.shortName,
    description: module.description,
    scope: {
      channel: "秒玩",
      contentType: "小游戏",
      module: module.shortName,
      platform: "Android 3.0",
    },
    source: {
      figma:
        "https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR/Android-3.0-%E8%A7%86%E8%A7%89%E5%8D%87%E7%BA%A7?node-id=2290-83511",
      nodeId: "2290:83511",
      note: "秒玩 · 小游戏模块，复用卡片组母版并通过 play 资源落地小游戏形态。",
    },
    variants: [
      {
        name: module.shortName,
        width: module.width,
        height: module.height,
        ...(module.minWidth ? { minWidth: module.minWidth } : {}),
        resource: `@layout/${module.layout}`,
      },
    ],
    rules: [...module.structure, ...module.rules],
    android: {
      baseVariables: "tokens/code.xml",
      baseColorResources: [
        "android/base-colors/values/colors.xml",
        "android/base-colors/values-night/colors.xml",
      ],
      components: closure.components.map((file) => `android/components/${file}.xml`),
      drawables: closure.drawables.map((file) => `android/drawable/${file}.xml`),
      colors: closure.colorFiles.map((file) => `android/color/${file}.xml`),
      responsive: [
        "android/responsive/values/dimens.xml",
        "android/responsive/values-sw600dp/dimens.xml",
      ],
      styles: [],
    },
    tokens: {
      colors: [
        "ui-basic/fill/list-item-card",
        "ui-basic/line-1",
        "ui-basic/text-1",
        "ui-basic/text-2",
        "ui-basic/fill/element-1",
        "functional/green-6",
        "functional/blue-6",
        "on-accent/default",
      ],
      dimensions: [
        "responsive/app_grid_padding",
        "spacing/p_list_item_1",
        "spacing/p_list_item_3",
        "spacing/g_list_item_4",
        "h_xl",
        "r_l1",
        "r_full",
        "size_50",
        "size_56",
      ],
      typography: [
        "Type.Title1.Bold",
        "Type.Title2.Bold",
        "Type.Subtitle2.Regular",
      ],
    },
    demo: {
      entry: "demo/index.html",
      themeStyles: "demo/tokens.css",
      modes: ["light-phone", "light-pad", "dark-phone", "dark-pad"],
    },
    implementationGuide: "IMPLEMENTATION.md",
  };
}

function writeReadme(module, closure) {
  return `# ${module.name}

${module.description}

## 文件

- \`demo/index.html\`: 可离线打开的交互预览，右上角可切 Light / Dark。
- \`demo/app.css\` / \`demo/tokens.css\`: 与组件页母版同源的样式与主题变量。
- \`spec.json\`: 模块规格、变量与资源索引。
- \`tokens/code.xml\`: 当前统一 Android 基础变量。
- \`tokens/component-resources.xml\`: 本模块引用的 dimen / style / string。
- \`android/components/\`: 可直接接入的 layout（${closure.components.length} 个）。
- \`android/drawable/\`: 背景、渐变、选择器与图标（${closure.drawables.length} 个）。
- \`android/color/\`: 按钮文字与卡片媒体色（${closure.colorFiles.length} 个）。
- \`android/base-colors/\`: Light / Dark 基础颜色。
- \`android/responsive/\`: Phone / Pad 响应式变量，Android 资源限定符自动取值。
- \`IMPLEMENTATION.md\`: 还原步骤与验收清单。

## 结构

${module.structure.map((line) => `- ${line}`).join("\n")}

## 接入规则

${module.rules.map((line) => `- ${line}`).join("\n")}

## 资源入口

- 主 layout：\`@layout/${module.layout}\`
- Demo：解压后直接打开 \`demo/index.html\`，不需要本地服务器。
- 本包已包含所有 \`@layout\` / \`@drawable\` / \`@color\` 依赖；若与主工程同名资源冲突，以主工程既有基础变量为准。
`;
}

function writeImplementation(module, closure) {
  return `# ${module.name} · 研发接入说明

## 1. 资源入口

- Layout：\`@layout/${module.layout}\`
- 基础变量：\`tokens/code.xml\`
- 组件级资源：\`tokens/component-resources.xml\`
- Phone / Pad：\`android/responsive/values\`、\`android/responsive/values-sw600dp\`

## 2. 结构拆解

${module.structure.map((line, index) => `${index + 1}. ${line}`).join("\n")}

## 3. 必须遵守

${module.rules.map((line) => `- ${line}`).join("\n")}

## 4. 变量来源

| 用途 | Token |
| --- | --- |
| 卡面 | ui-basic/fill/list-item-card |
| 描边 / 分隔线 | ui-basic/line-1 |
| 主文本 | ui-basic/text-1 |
| 次文本 | ui-basic/text-2 |
| 图标缺省底 | ui-basic/fill/element-1 |
| 描边宽度 | 0.6dp |
| 圆角 | r_l1 / r_full |
| 行高 | h_xl（ListItemApp Page） |
| 图标 | size_50 / size_56 |
| 3 行组轨道左 | responsive/app_grid_padding |
| 3 行组轨道右 | spacing/p_list_item_1 |
| 字体 | Type.Title1.Bold / Type.Title2.Bold / Type.Subtitle2.Regular |

不要改写基础变量数值；本包只引用既有 token。

## 5. Demo 验收

- 直接打开 \`demo/index.html\`。
- Light / Dark 切换后结构、间距、圆角不变化，仅颜色 token 生效。
- 图片加载前显示 \`ui-basic/fill/element-1\` 占位，不出现透明或黑底。
- 小游戏图标为圆形 \`r_full\`；按钮文案为「秒玩」。
- 本模块包含 ${closure.components.length} 个 layout、${closure.drawables.length} 个 drawable、${closure.colorFiles.length} 个 color 资源。

## 6. 已知边界

- Demo 中的应用图标与封面来自内容数据，离线打开时远端图片需要网络；本地样式与布局不依赖网络。
- Android XML 是结构示例，实际接入时应用名、描述、图标与按钮状态由业务数据绑定。
`;
}

function validateDemo(module, packageRoot) {
  const problems = [];
  const htmlFile = path.join(packageRoot, "demo", "index.html");
  const html = read(htmlFile);
  const css = read(path.join(packageRoot, "demo", "app.css"));
  const countClass = (name) => {
    let count = 0;
    for (const match of html.matchAll(/class="([^"]*)"/g)) {
      if (match[1].split(/\s+/).includes(name)) count += 1;
    }
    return count;
  };

  if (countClass(module.demoChecks.class) !== module.demoChecks.expected) {
    problems.push(
      `demo class ${module.demoChecks.class}: expected ${module.demoChecks.expected}, got ${countClass(module.demoChecks.class)}`,
    );
  }
  if (
    module.demoChecks.listItemApp !== undefined &&
    countClass("list-item-app-specimen") !== module.demoChecks.listItemApp
  ) {
    problems.push(
      `demo ListItemApp: expected ${module.demoChecks.listItemApp}, got ${countClass("list-item-app-specimen")}`,
    );
  }
  for (const marker of ['src="/assets/', 'src="/icons/', 'href="/assets/', 'href="/icons/', "url(../"]) {
    if (html.includes(marker) || css.includes(marker)) problems.push(`absolute or escaping path: ${marker}`);
  }
  for (const match of html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)) {
    const target = path.join(packageRoot, "demo", match[1]);
    if (!fs.existsSync(target)) problems.push(`missing demo asset: ${match[1]}`);
  }
  return problems;
}

fs.rmSync(outRoot, { recursive: true, force: true });
fs.mkdirSync(outRoot, { recursive: true });

const summary = [];
for (const module of MODULES) {
  const closure = collectClosure(module.layout);
  if (closure.unresolved.length) {
    throw new Error(`${module.id}: unresolved resources ${closure.unresolved.join(", ")}`);
  }
  const packageRoot = path.join(outRoot, module.id);
  fs.mkdirSync(path.join(packageRoot, "android", "components"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "android", "drawable"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "android", "color"), { recursive: true });
  fs.mkdirSync(path.join(packageRoot, "tokens"), { recursive: true });

  copyTree(path.join(demoRoot, module.demoDir), path.join(packageRoot, "demo"));
  for (const name of closure.components) {
    fs.copyFileSync(
      path.join(androidDir, "components", `${name}.xml`),
      path.join(packageRoot, "android", "components", `${name}.xml`),
    );
  }
  for (const name of closure.drawables) {
    fs.copyFileSync(
      path.join(androidDir, "drawable", `${name}.xml`),
      path.join(packageRoot, "android", "drawable", `${name}.xml`),
    );
  }
  for (const name of closure.colorFiles) {
    fs.copyFileSync(
      path.join(androidDir, "color", `${name}.xml`),
      path.join(packageRoot, "android", "color", `${name}.xml`),
    );
  }
  copyTree(path.join(androidDir, "base-colors"), path.join(packageRoot, "android", "base-colors"));
  copyTree(path.join(androidDir, "responsive"), path.join(packageRoot, "android", "responsive"));
  fs.copyFileSync(path.join(androidDir, "code.xml"), path.join(packageRoot, "tokens", "code.xml"));
  fs.copyFileSync(
    path.join(androidDir, "component-resources.xml"),
    path.join(packageRoot, "tokens", "component-resources.xml"),
  );

  const spec = writeSpec(module, closure);
  fs.writeFileSync(path.join(packageRoot, "spec.json"), `${JSON.stringify(spec, null, 2)}\n`);
  fs.writeFileSync(path.join(packageRoot, "README.md"), writeReadme(module, closure));
  fs.writeFileSync(path.join(packageRoot, "IMPLEMENTATION.md"), writeImplementation(module, closure));

  const demoProblems = validateDemo(module, packageRoot);
  const androidProblems = checkAndroidResources(packageRoot);
  if (demoProblems.length || androidProblems.length) {
    throw new Error(
      `${module.id}: validation failed\n${[...demoProblems, ...androidProblems].join("\n")}`,
    );
  }

  const files = listFiles(packageRoot)
    .map((file) => path.relative(packageRoot, file).split(path.sep).join("/"))
    .sort();
  fs.writeFileSync(
    path.join(packageRoot, "DELIVERY_MANIFEST.json"),
    `${JSON.stringify(
      {
        package: module.id,
        name: module.name,
        generatedAt: new Date().toISOString(),
        scope: spec.scope,
        entry: "demo/index.html",
        layout: `@layout/${module.layout}`,
        baseContract: { codeXml: "tokens/code.xml", lightDarkPaired: true, responsive: ["Phone", "Pad"] },
        counts: {
          components: closure.components.length,
          drawables: closure.drawables.length,
          colorFiles: closure.colorFiles.length,
        },
        files: [...files, "DELIVERY_MANIFEST.json"].sort(),
      },
      null,
      2,
    )}\n`,
  );

  execFileSync("zip", ["-qr", `${module.id}.zip`, module.id], { cwd: outRoot });
  const zipFile = path.join(outRoot, `${module.id}.zip`);
  execFileSync("unzip", ["-t", `${module.id}.zip`], { cwd: outRoot, stdio: "ignore" });

  summary.push({
    id: module.id,
    layout: module.layout,
    components: closure.components.length,
    drawables: closure.drawables.length,
    colorFiles: closure.colorFiles.length,
    zipBytes: fs.statSync(zipFile).size,
  });
}

process.stdout.write(`${JSON.stringify({ outRoot, packages: summary }, null, 2)}\n`);
