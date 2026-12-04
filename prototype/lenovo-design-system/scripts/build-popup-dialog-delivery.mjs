import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import sharp from "sharp";
import { buildPopupFullDemo } from "./build-popup-full-demo.mjs";
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { BANDS } from "../src/screens/bands.js";
import { UPDATE_DETAIL_COPY } from "../src/screens/mine-update-copy.js";
import { FRAMES, PHONE_POPUP_MAX_HEIGHT_RATIO, WRITE_REVIEW } from "../src/layout-rules.js";

const root = fileURLToPath(new URL("../", import.meta.url));
const repo = path.resolve(root, "../..");
const id = "v2_popup_dialog", name = "V2-应用内弹窗", version = "2.0.0";
const namespace = "com.lenovo.popupdialog";
const output = path.resolve(process.argv[2] || path.join(repo, "output/popup-dialog-delivery"));
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "popup-dialog-delivery-"));
const out = path.join(temp, id);
const run = (bin, args, options = {}) => execFileSync(bin, args, { encoding: "utf8", ...options });
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const put = (file, data) => {
  const target = path.join(out, file);
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.writeFileSync(target, data);
};
const json = (file, data) => put(file, JSON.stringify(data, null, 2) + "\n");
const xml = (file, data) => put("android/" + file, '<?xml version="1.0" encoding="utf-8"?>\n' + data + "\n");
const md = (file, title, body) => put(file, `# ${title}\n\ngroup_type_code: ${id}\ngroup_type_name: ${name}\n\n${body}\n`);
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
  e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]).sort();
const sha = (data) => createHash("sha256").update(data).digest("hex");
const sourceCommit = run("git", ["rev-parse", "HEAD"], { cwd: repo }).trim();
const sourceFiles = ["src/scrollbar-activity.js","src/scrollbar-textarea.jsx","src/shell-components.css","src/device-preview-page.jsx","src/device-preview-page.css","scripts/build-popup-full-demo.mjs","scripts/popup-dialog-delivery/scene-entry.jsx","src/popup-preview.jsx","src/popup-preview.css","src/device-preview.jsx","src/device-preview.css","src/privacy-modes.jsx","src/layout-rules.js","src/screens/bands.js","src/screens/mine-update-copy.js","src/mine-page-data.js"];
const sourceDirty = sourceFiles.some(file => run("git", ["status", "--porcelain", "--", file], { cwd: root }).trim());

const popup = read("src/popup-preview.jsx");
const block = popup.match(/const UPDATE_NOTES = (\[[\s\S]*?\n\]);/)[1];
const records = popup.match(/export const POPUP_CASES = (\[[\s\S]*?\n\]);/)[1];
// The source is the trusted repository's literal case table, not package input or remote text.
const feedbackRecord = popup.match(/export const SEARCH_FEEDBACK_POPUP = (\{[\s\S]*?\n\});/)[1];
const cases = Function(`const UPDATE_NOTES = ${block}; const SEARCH_FEEDBACK_POPUP = ${feedbackRecord}; return ${records};`)();
const surveyOptions = Object.fromEntries(["SATISFACTION_OPTIONS", "FEEDBACK_REASONS", "FEEDBACK_LIMIT"].map(key => [key, JSON.parse(popup.match(new RegExp("const " + key + " = ([^;]+);"))[1])]));
if (cases.length !== 21 || !cases.some(c=>c.id==="satisfaction") || !cases.some(c=>c.id==="nps")) throw new Error("Case table changed; review the delivery mapping");
const privacy = BANDS["privacy-modes"].find(b => b.type === "privacyModes").detail;
const review = BANDS["detail-reviews"].find(b => b.type === "reviewRows").entries[0];
const scene = read("src/device-preview.jsx");
const deleteCopy = scene.match(/className="dp-download-modal-desc">\s*([^<]+)</)[1].trim();
const uninstallCopy = scene.match(/className="dp-uninstall-modal-desc">\s*([^<]+)</)[1].trim();
const uninstallCheck = scene.match(/className="dp-uninstall-modal-check-text">\s*([^<]+)</)[1].trim();
for (const c of cases) {
  if (c.privacyAction) Object.assign(c, privacy[c.privacyAction], { buttons: [privacy[c.privacyAction].cancel, privacy[c.privacyAction].confirm], primary: c.privacyAction === "full" ? 1 : 0, left: true, stack: true });
  if (c.id === "delete-download") Object.assign(c, { title: c.label, copy: deleteCopy, buttons: ["取消", "删除下载"] });
  if (c.id === "confirm-uninstall") Object.assign(c, { title: "卸载 3 个应用", copy: uninstallCopy, buttons: ["取消", "确认卸载"], checkLabel: uninstallCheck, requiredCheck: true, stack: true });
  if (c.id === "update-detail") Object.assign(c, { title: c.label, copy: cases.find(c=>c.id==="update-long").releaseNotes.map((v,i)=>`${i+1}. ${v}`).join("\n"), buttons: ["忽略更新"], detail: true, left: true });
  if (c.id === "view-review") Object.assign(c, { title: c.label, copy: review.text, review, buttons: [], detail: true, left: true });
  if (c.id === "write-review") Object.assign(c, { title: c.label, buttons: ["评论"], detail: true, editor: true });
  if (c.checkbox) c.checkLabel = "不再提醒";
  c.left ||= ["notification", "promotion", "mobile-data"].includes(c.id);
  c.stack ||= Boolean(c.releaseNotes);
  c.primary ??= c.releaseNotes ? 0 : c.buttons.length - 1;
  c.phoneActionInset = c.releaseNotes || c.image === "tools" || c.stack ? 16 : 20;
  if (c.image) {
    c.light = c.image === "tools" ? "tools-inset-light-3x.png" : c.image + "-inset-3x.png";
    c.dark = c.image === "tools" ? "tools-inset-dark-provided.png" : c.image + "-inset-dark-original-3x.png";
    c.artHeight = c.image === "tools" ? 185 : 160;
  }
}

const tokenKeys = {
  scrollbar:"color-ui-basic-line-3", error:"color-functional-red-6", input_padding:"android-p-list-item-3", count_padding:"android-p-list-item-2", count_size:"android-size-subtitle-12", scrollbar_width:"android-g-list-item-1", scrollbar_offset:"android-size-8", panel:"color-ui-basic-bg-base-2", page:"color-ui-basic-bg-base-1", field:"color-ui-advanced-fill-list-item-card",
  text:"color-ui-basic-text-1", secondary:"color-ui-basic-text-2", border:"color-ui-basic-text-4",
  neutral:"color-ui-basic-fill-element-2", accent:"color-functional-green-6", on_accent:"color-on-accent-default",
  sheet:"color-ui-advanced-scrim-sheet", alert:"color-ui-advanced-scrim-dialog-alert",
  corner:"android-r-l2", art_corner:"android-r-l1", image_inset:"android-spacing-screen-margin-phone",
  pad_inset:"android-spacing-screen-margin-pad", action_inset:"android-size-20", button_height:"android-h-l1",
  button_gap:"android-g-list-item-4", bottom_gap:"android-g-list-item-1", text_gap:"android-size-8",
  section_gap:"android-size-24", title_size:"android-size-title-20", detail_title:"android-size-title-18",
  body_size:"android-size-body-14", button_size:"android-size-button-16", hint_size:"android-size-subtitle-10",
  icon_size:"android-h-l1", checkbox_size:"android-size-18", checkbox_gap:"android-size-8",
  panel_width:"android-width-button-progress", panel_half:"android-width-button-progress-half",
  rating_size:"android-size-20", titlebar_height:"android-size-56",
  survey_title:"android-size-16", survey_header:"android-h-l3", survey_gap:"android-size-12", chip_height:"android-h-m1", chip_size:"android-size-subtitle-12",
  title_weight:"android-style-type-title3-bold-font-weight", body_weight:"android-style-type-body1-regular-font-weight",
  /* 关闭浮钮（ButtonFloating）：渐变填充 + line/4 描边 + floating 阴影，按下只换图标色。 */
  float_start:"color-ui-advanced-gradient-floating-overlay-s1", float_end:"color-ui-advanced-gradient-floating-overlay-s2",
  float_line:"color-ui-basic-line-4", shadow_floating:"effect-shadow-floating", stroke:"android-stroke-width",
};
const css = read("generated/tokens.css");
const values = css.split('[data-theme="dark"] {').map(segment => Object.fromEntries(
  Object.entries(tokenKeys).map(([key, token]) => {
    const matches = [...segment.matchAll(new RegExp(`--${token}: ([^;]+);`, "g"))];
    if (!matches.length) throw new Error("Missing token " + token);
    return [key, matches.at(-1)[1]];
  })));
const [light, dark] = values;
const standardWidth = parseInt(light.panel_width) + parseInt(light.panel_half);
const defaults = {
  standardWidth, phoneRatio:PHONE_POPUP_MAX_HEIGHT_RATIO, padPortraitRatio:0.7, padLandscapeRatio:0.5,
  padDetailMaxHeight:400, previewDarkAlpha:0.7, updateDetailAlpha:0.25, phoneUninstallAlpha:0.7,
  updateBlur:12, reviewBlur:18, scrollbar:{width:4,right:8,blockInset:14,idleDelay:1000,fade:150,overlay:true},
};
const tokenSource = Object.fromEntries(Object.entries(tokenKeys).map(([key, token]) => [key, { token:"--"+token, light:light[key], dark:dark[key] }]));
json("tokens/popup-tokens.json", { source:"generated/tokens.css", tokens:tokenSource, policies:defaults });
const dataUri = (file, mime) => "data:" + mime + ";base64," + fs.readFileSync(path.join(root, file)).toString("base64");
const png = new Set(["store-0.png", ...cases.flatMap(c => c.image ? [c.light,c.dark] : [])]);
sourceFiles.push("scripts/build-popup-dialog-delivery.mjs","scripts/popup-dialog-delivery/demo.html","scripts/popup-dialog-delivery/PopupDialog.java","generated/tokens.css",...Array.from(png,file=>"public/device-preview/popups/"+file),...Array.from({length:5},(_,i)=>`public/device-preview/popups/survey-face-${i}.svg`));
const images = Object.fromEntries([...png].map(file => [file,dataUri("public/device-preview/popups/"+file,"image/png")]));
for (let i=0;i<5;i++) images[`survey-face-${i}.svg`] = dataUri(`public/device-preview/popups/survey-face-${i}.svg`,"image/svg+xml");
for (const frame of FRAMES) {
  const file = frame.id === "pad-portrait" ? "keyboard-pad.png" : "keyboard-"+frame.id+".png";
  images[frame.id] = dataUri("public/placeholders/"+file,"image/png");
}
images.warning = dataUri("public/icons/figma/ic_warning_circle.svg","image/svg+xml");
const font = ["HYQiHei-55S-7.woff2","HYQiHei-70S-10.woff2"].map((f,i) =>
  `@font-face{font-family:PopupHei;src:url("${dataUri("public/fonts/"+f,"font/woff2")}");font-weight:${i ? 500 : 400};font-display:swap}`).join("");
const vars = (mode) => Object.entries(mode).map(([k,v])=>`--${k}:${v.replace(/dp$/, "px")};`).join("");
await buildPopupFullDemo(root,path.join(out,"demo"),cases);

const androidRes = (file,data) => xml("res/"+file,data);
const attr = 'xmlns:android="http://schemas.android.com/apk/res/android"';
const width = 'android:layout_width="match_parent"';
const wrap = 'android:layout_height="wrap_content"';
const entry = "lenovo_" + id;
const content = entry + "_content";
const titleLayout = "lenovo_list_section_title_bar";
const figma = [...new Set(cases.map(c => c.node).filter(Boolean).concat(["5778:181441","5832:184377","5945:136233","5404:187457","5945:138836","5945:138895","5986:143293","5986:143371","5735:175935"]))];
const header = `<!--
Module: ${id} | 应用内弹窗
group_type_code: ${id}
group_type_name: ${name}
Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包
Title: 标准确认提示居中标题；详情编辑复用标题槽与关闭动作
Card: Phone 全宽贴底；Pad 标准 480dp 居中；详情按方向比例
Adaptation: Phone 360x800；Pad 竖 800x1280 / 横 1280x800；Pad 内容 30dp；配图 16dp
Peek: 不适用，无横向侧滑卡片
Figma: JakQ1Sd8r5p7GmDxsX2CyR / ${figma.join(" / ")}
Maintenance: 保持一个模块，案例数据随弹窗预览更新
Entry: ${entry}.xml / Content: ${content}.xml
Restoration: docs/XML_RESTORATION.md
-->`;
const entryLayout = (inset) => `${header}
<LinearLayout ${attr} android:id="@+id/popup_panel" ${width} ${wrap} android:orientation="vertical" android:paddingTop="@dimen/popup_${inset}">
  <ImageView android:id="@+id/popup_art" ${width} ${wrap} android:visibility="gone" android:scaleType="centerCrop" android:importantForAccessibility="no" />
  <include layout="@layout/${titleLayout}" />
  <include layout="@layout/${content}" />
</LinearLayout>`;
androidRes("layout/"+entry+".xml",entryLayout("text_gap"));
androidRes("layout-sw600dp/"+entry+".xml",entryLayout("image_inset"));
androidRes("layout/"+titleLayout+".xml", `<FrameLayout ${attr} android:id="@+id/popup_header" ${width} ${wrap}>
  <TextView android:id="@+id/popup_title" ${width} ${wrap} android:gravity="center" android:textColor="@color/popup_text" android:textSize="@dimen/popup_title_size" android:fontFamily="sans-serif-medium" />
  <Button android:id="@+id/popup_close" android:layout_width="@dimen/popup_button_height" android:layout_height="@dimen/popup_button_height" android:layout_gravity="end|center_vertical" android:visibility="gone" android:text="@string/popup_close" android:textColor="@color/popup_close_tint" android:contentDescription="@string/popup_close_label" />
</FrameLayout>`);
androidRes("layout/"+content+".xml", `<LinearLayout ${attr} android:id="@+id/popup_content" ${width} ${wrap} android:orientation="vertical">
  <LinearLayout android:id="@+id/popup_info" ${width} ${wrap} android:orientation="vertical" />
  <ScrollView android:id="@+id/popup_scroll" ${width} ${wrap} android:fillViewport="false" android:overScrollMode="ifContentScrolls">
    <LinearLayout android:id="@+id/popup_body" ${width} ${wrap} android:orientation="vertical" />
  </ScrollView>
  <LinearLayout android:id="@+id/popup_preferences" ${width} ${wrap} android:orientation="vertical" />
  <LinearLayout android:id="@+id/popup_actions" ${width} ${wrap} android:orientation="horizontal" />
</LinearLayout>`);
const androidColor = (color) => color.length===9 ? "#"+color.slice(7)+color.slice(1,7) : color;
const colorXML = (mode) => `<resources>\n${Object.keys(mode).filter(k=>mode[k].startsWith("#")).map(k=>`  <color name="popup_${k}">${androidColor(mode[k])}</color>`).join("\n")}\n</resources>`;
androidRes("values/colors.xml",colorXML(light));
androidRes("values-night/colors.xml",colorXML(dark));
androidRes("values/dimens.xml", `<resources>
${Object.keys(light).filter(k=>light[k].endsWith("px")).map(k=>`  <dimen name="popup_${k}">${parseInt(light[k])}${k.endsWith("_size") && ["title_size","detail_title","body_size","button_size","hint_size"].includes(k) || k==="detail_title" ? "sp" : "dp"}</dimen>`).join("\n")}
  <dimen name="popup_field_phone">216dp</dimen>
  <dimen name="popup_field_pad">160dp</dimen>
  <bool name="popup_is_pad">false</bool>
  <item type="fraction" name="popup_width_ratio">100%</item>
</resources>`);
for (const [folder,ratio] of [["values-sw600dp",70],["values-sw600dp-land",50]]) {
  androidRes(folder+"/device.xml", `<resources><bool name="popup_is_pad">true</bool><item type="fraction" name="popup_width_ratio">${ratio}%</item></resources>`);
}
androidRes("values/strings.xml",'<resources><string name="popup_close">×</string><string name="popup_close_label">关闭</string></resources>');
/* 关闭按钮按压态按 ButtonFloating：底色 / 描边 / 阴影不变，仅前景（×）从
   text/1 变 text/2。用 ColorStateList 承载状态，XML 里直接引用 @color/popup_close_tint。 */
androidRes("color/popup_close_tint.xml",`<selector ${attr}>
  <item android:state_pressed="true" android:color="@color/popup_secondary" />
  <item android:color="@color/popup_text" />
</selector>`);
androidRes("values/styles.xml",'<resources><style name="PopupDeliveryDialog" parent="android:style/Theme.Material.Light.Dialog.NoActionBar"><item name="android:windowBackground">@android:color/transparent</item><item name="android:windowMinWidthMajor">0dp</item><item name="android:windowMinWidthMinor">0dp</item><item name="android:windowNoTitle">true</item></style></resources>');
const assetName = (file) => "popup_" + file.replace(/[-.]/g,"_").replace(/_png$/,"");
for (const file of png) put("android/res/drawable-xxhdpi/"+assetName(file)+".png",fs.readFileSync(path.join(root,"public/device-preview/popups",file)));
androidRes("drawable/popup_warning.xml",`<vector ${attr} android:width="48dp" android:height="48dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="@color/popup_secondary" android:pathData="M12,2A10,10 0,1 0,12 22A10,10 0,1 0,12 2M11,6h2v8h-2zM11,16h2v2h-2z" android:fillType="evenOdd"/></vector>`);
const manifest = `<manifest ${attr}><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>`;
xml("AndroidManifest.xml", manifest);
const q = (s) => JSON.stringify(s ?? "");
const nativeData = cases.map(c => `    new Case(${[c.id,c.title,c.copy,c.checkLabel,c.hint,(c.releaseNotes||[]).map((v,i)=>`${i+1}. ${v}`).join("\n")].map(q).join(", ")}, new String[]{${c.buttons.map(q).join(",")}}, ${c.primary}, ${c.phoneActionInset}, ${Boolean(c.left)}, ${Boolean(c.stack)}, ${Boolean(c.requiredCheck)}, ${Boolean(c.padOnly)}, ${Boolean(c.detail)}, ${Boolean(c.editor)}, ${c.artHeight||0}, ${c.light?"R.drawable."+assetName(c.light):0}, ${c.dark?"R.drawable."+assetName(c.dark):0})`).join(",\n");
for (let i=0;i<5;i++) put(`android/res/drawable-xxhdpi/popup_survey_face_${i}.png`,await sharp(path.join(root,`public/device-preview/popups/survey-face-${i}.svg`),{density:480}).png().toBuffer());
const searchReasons = JSON.parse(popup.match(/feedbackReasons: (\[[^;]+?\]),/)[1]);
const java = read("scripts/popup-dialog-delivery/PopupDialog.java").replace("/* CASE_DATA */",nativeData).replace("/* SURVEY_DATA */", `private static final String[] SATISFACTION_OPTIONS = {${surveyOptions.SATISFACTION_OPTIONS.map(q).join(",")}};\n  private static final String[] FEEDBACK_REASONS = {${surveyOptions.FEEDBACK_REASONS.map(q).join(",")}};\n  private static final int FEEDBACK_LIMIT = ${surveyOptions.FEEDBACK_LIMIT};\n  private static final String[] SEARCH_FEEDBACK_REASONS = {${searchReasons.map(q).join(",")}};`);
put("android/java/com/lenovo/popupdialog/PopupDialog.java",java);
put("android/build.gradle",`plugins { id 'com.android.library' version '8.7.3' }
android {
    namespace '${namespace}'
    compileSdk 35
    defaultConfig { minSdk 23 }
    compileOptions { sourceCompatibility JavaVersion.VERSION_1_8; targetCompatibility JavaVersion.VERSION_1_8 }
    sourceSets { main { manifest.srcFile 'AndroidManifest.xml'; res.srcDirs = ['res']; java.srcDirs = ['java'] } }
}
`);
put("android/settings.gradle",`pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = 'popup-dialog'
`);

const stamp = process.env.DELIVERY_RELEASE_DATE || new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Shanghai" });
md("README.md","应用内弹窗 · 单模块交付",`版本 ${version} · ${stamp} · 源提交 \`${sourceCommit}\`

解压后打开 [demo/index.html](demo/index.html)：选择 ${cases.length} 个状态、三种画板和深浅色。也可直接打开各独立画板。Demo可用file://打开，不依赖开发服务器或外部网络；完整保留底层业务页面、遮罩、弹窗、状态栏、手势条和键盘示意图，复用当前站点组件及交互。

Android 入口：\`PopupDialog.show(activity, caseId, dark, preview, callback)\`。回调交由宿主处理；正式提交可实现SubmissionCallback，收到服务端结果后调用success()/failure()，成功关闭、失败保留输入；旧Callback为演示兼容接口。满意度低分进入多选原因与 200 字补充反馈；NPS点0–10分即回调并关闭；搜索反馈为单选原因与200字说明。随包代码不执行删除、卸载、隐私变更或提交评论。\`preview\` 仅决定预览遮罩。接入详见 [XML 还原](docs/XML_RESTORATION.md)。

本包只有一个模块，案例不是独立模块。`);
md("ADAPTATION_RULES.md","适配规则",`- Phone 标准弹窗全宽贴底，80%高度上限覆盖共用容器、删除下载、卸载和隐私确认。应用更新将滚动限制在更新说明区。卸载确认和隐私确认纵排主操作在上。
- Pad 横竖屏标准弹窗 480 dp、居中，内容区左右 30 dp、配图 16 dp，双按钮推荐项靠右。Pad 详情／编辑竖屏 560 dp（70%），横屏 640 dp（50%），最大 400 dp。
- Phone 手势条归宿主；标准弹窗最后一排按钮距其区域上缘 4 dp。写评论使用键盘自带的手势条。
- Sheet 浅色 16%、深色 32%；深色预览 70%。更新详情保留 25% 黑＋12 dp 模糊；查看评论遮罩取 ui_advanced/scrim_dialog_alert（浅色 #00000052 / 深色 #00000099）＋18 dp 模糊；Phone 写评论有 18 dp 模糊、Pad 写评论无模糊。
- Phone 的更新详情、查看评论为原页面内展开，交付模块不伪造独立弹窗。已忽略更新详情不列入预览。
- 无横向侧滑，露边不适用。`);
md("docs/IMPLEMENTATION.md","实现说明",`${cases.length} 个案例共用入口、内容槽和主题资源；规格数据来自当前工作区弹窗案例表和业务文案。离线Demo直接打包当前站点的完整画板与底层页面；原生为可编译的 XML 与 Java 还原参考，使用系统中文字体。写评论在 Android 使用真实 IME，模糊依赖 Android 12+ 与设备支持；不支持时保留压暗。宿主负责回调、业务状态及系统 Insets。满意度反馈回调的 comment 包含选中的原因与补充文字；NPS 关闭时 rating 为所选分数，未选为 -1。`);
md("docs/REFERENCES.md","设计与源码来源",`- 工作区基线提交：\`${sourceCommit}\`。
- Figma 文件：JakQ1Sd8r5p7GmDxsX2CyR；主要节点：${figma.join("、")}。查看评论与隐私确认以当前真机实现为准。
- 总规格：[POPUP_SPEC.md](POPUP_SPEC.md)；相应源码指纹在 spec.json。
- Sheet、语义颜色、间距及字号见 tokens/popup-tokens.json。`);
md("docs/VISUAL_ACCEPTANCE.md","视觉验收",`在三画板及深浅色检查：${cases.length} 个案例可选择，Phone 对 Pad 专有场景显示说明；插画比例和亮暗图正确，应用商店图标保持原图；确认文案、按钮顺序及卸载禁用逻辑正确；长说明可滚动，遮罩例外正确。验证分为离线浏览器、资源编译／链接、Java 编译和 Android 设备视觉验收；设备视觉需由接入方完成。`);
md("docs/XML_RESTORATION.md","Android XML 还原",`- 导入 android 目录或把 res 与 java 复制到宿主模块。最低 API 23；编译 API 35。提交使用SubmissionCallback接异步结果，旧Callback只作演示兼容。入口 \`@layout/${entry}\` include \`@layout/${titleLayout}\` 与 \`@layout/${content}\`，外层保留配图槽。
- \`layout\` 与 \`layout-sw600dp\` 分离 Phone / Pad 入口，复用同一内容槽；\`values-sw600dp\` / \`values-sw600dp-land\` 分别覆盖 Pad 方向参数；\`values-night\` 管理深色 token。图为 xxhdpi。
- 绑定器按 caseId 装配正文、应用信息、更新说明、复选区、关闭及操作；回调提供案例 ID、动作文案、复选状态、评论输入和评分，由宿主接业务。Pad 专属案例在 Phone 返回 false。
- 真实窗口的导航栏和 IME 由系统管理，不在布局中伪造状态栏或手势条。系统关闭背景模糊时仍保留遮罩颜色。
- 可使用 Gradle 8.9 / JDK 17 执行 \`gradle -p android assembleRelease\`；随包报告记录独立 aapt2 与 javac 验证结果。`);
md("docs/GLOBAL_CARD_RULE.md","全局卡片规则适用性",`弹窗本体不含横向侧滑卡片组。Demo为用户要求的完整画板，底层页面所需组件与素材作为展示依赖随包，不输出其他模块的独立规格或Android布局。通用规则来源：05-docs/global-horizontal-card-rule.md。`);
const canonical = fs.readFileSync(path.join(repo,"spec/popup-dialog-spec.md"),"utf8")
  .replace(/\[([^\]]+)\]\(\.\.\/[^)]+\)/g, "$1");
md("docs/POPUP_SPEC.md","合并版弹窗规范",canonical);
md("docs/IMPLEMENTATION_LIMITS.md","接入与验收边界",`Demo保留完整设备画板与底层业务页，闭合本地图片和数据依赖；file://实际打开需接入方在本机确认，自动浏览器不允许此协议。HTTP浏览器验证与离线资源静态检查已分别记录。Android包是本弹窗模块的可编译还原参考，底层业务页由宿主提供；真实权限、下载、桌面快捷方式和提交接口由宿主接入。SubmissionCallback的success()/failure()承接服务端结果；未做Android真机视觉验收。`);
md("CHANGELOG.md","变更记录",`- ${version} · ${stamp}：按当前工作区重新交付 ${cases.length} 个状态，保留 Phone 底部对齐及 Pad 遮罩例外。`);
json("spec.json", {group_type_code:id,group_type_name:name,version,sourceCommit,sourceDirty,sourceMode:"working-tree",releaseDate:stamp,sourceFiles:Object.fromEntries(sourceFiles.map(f=>[f,sha(fs.readFileSync(path.join(root,f)))])),androidLayout:"android/res/layout/"+entry+".xml",layoutDependencies:[titleLayout,content],namespace,minSdk:23,compileSdk:35,frames:FRAMES,policies:defaults,surveyOptions,cases});
const sdk = process.env.DOWNLOAD_ANDROID_JAR;
const aapt = process.env.DOWNLOAD_AAPT2;
const javac = path.join(process.env.DOWNLOAD_JAVA_HOME || "", "bin/javac");
if (!sdk || !aapt || !process.env.DOWNLOAD_JAVA_HOME) throw new Error("Set DOWNLOAD_AAPT2, DOWNLOAD_ANDROID_JAR and DOWNLOAD_JAVA_HOME");
for (const file of files(path.join(out,"android")).filter(f=>f.endsWith(".xml"))) run("xmllint",["--noout",file]);
const res = path.join(temp,"resources.zip");
const rJava = path.join(temp,"r-java");
const linkManifest = path.join(temp,"AndroidManifest.xml");
fs.writeFileSync(linkManifest, manifest.replace("<manifest ", `<manifest package="${namespace}" `));
run(aapt,["compile","--dir",path.join(out,"android/res"),"-o",res]);
run(aapt,["link","-I",sdk,"--manifest",linkManifest,"--java",rJava,"-o",path.join(temp,"resource-check.apk"),res]);
run(javac,["--release","8","-cp",sdk,"-d",path.join(temp,"classes"),path.join(rJava,"com/lenovo/popupdialog/R.java"),path.join(out,"android/java/com/lenovo/popupdialog/PopupDialog.java")]);
json("docs/NATIVE_VALIDATION.json",{xmllint:"passed",resourceCompile:"passed",resourceLink:"passed",javaCompile:"passed",aapt2:(spawnSync(aapt,["version"],{encoding:"utf8"}).stderr || "").trim(),javac:run(javac,["-version"]).trim(),androidDeviceVisual:"not_run"});
const popupArtwork=[];
for(const file of [...png]) {
  const metadata=await sharp(path.join(root,"public/device-preview/popups",file)).metadata();
  popupArtwork.push({file:"demo/device-preview/popups/"+file,width:metadata.width,height:metadata.height,sha256:sha(fs.readFileSync(path.join(root,"public/device-preview/popups",file)))});
}
json("docs/ASSET_INVENTORY.json",{popupArtwork,assets:files(path.join(out,"demo")).filter(f=>/\.(png|jpe?g|webp|svg|woff2?|mp4)$/.test(f)).map(f=>({path:path.relative(out,f),bytes:fs.statSync(f).size,sha256:sha(fs.readFileSync(f))}))});
const missing=[];
for(const htmlFile of files(path.join(out,"demo")).filter(f=>f.endsWith(".html"))) {
  const html=fs.readFileSync(htmlFile,"utf8").replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi,"");
  const urls=[...html.matchAll(/(?:src|href)="([^"]+)"/g)].map(m=>m[1]);
  urls.push(...[...html.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)].map(m=>m[2]));
  for(const url of urls) {
    if(/^(data:|https?:|#|var\()/.test(url))continue;
    const target=path.resolve(path.dirname(htmlFile),url.split(/[?#]/)[0]);
    if(!fs.existsSync(target))missing.push({file:path.relative(out,htmlFile),url});
  }
}
if(missing.length)throw Error("Missing offline resources: "+JSON.stringify(missing.slice(0,10)));
json("docs/DEMO_VALIDATION.json",{caseCount:cases.length,canvasModes:6,source:"current working tree components",fullScene:true,localResourceScan:"passed",inlineClassicScript:true,embeddedJSON:true,componentFrames:"srcdoc with inline dependencies",fileProtocolBrowser:"not_run: browser tool rejects file protocol",httpBrowserScenarios:126,androidDeviceVisual:"not_run"});
const inventory = files(out).map(file=>{ const bytes=fs.readFileSync(file); return {path:path.relative(out,file),bytes:bytes.length,sha256:sha(bytes)}; });
json("DELIVERY_MANIFEST.json",{group_type_code:id,group_type_name:name,version,sourceCommit,files:[...inventory,{path:"DELIVERY_MANIFEST.json",sha256:null,note:"Self-reference excluded from fingerprint"}]});
for (const f of files(out).filter(f=>/\.(xml|java|json|md|html|gradle)$/.test(f))) {
  for (const key of fs.readFileSync(f,"utf8").matchAll(/\bv2_[a-z0-9_]+/g)) {
    if (!path.relative(out,f).startsWith("demo/") && key[0] !== id) throw new Error("Out-of-scope module ID: "+key[0]+" in "+f);
  }
}
fs.mkdirSync(output,{recursive:true});
const archive = path.join(output,id+".zip");
const zipped = path.join(temp,id+".zip");
run("zip",["-qr",zipped,id],{cwd:temp});
run("unzip",["-tq",zipped]);
fs.copyFileSync(zipped,archive);
fs.rmSync(path.join(output,id),{recursive:true,force:true});
fs.cpSync(out,path.join(output,id),{recursive:true});
console.log(JSON.stringify({archive,demo:path.join(output,id,"demo/index.html"),cases:cases.length,files:inventory.length+1,sha256:sha(fs.readFileSync(archive))},null,2));
fs.rmSync(temp,{recursive:true,force:true});
