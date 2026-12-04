#!/usr/bin/env python3
"""Build one offline Android delivery for the requested page states."""
import argparse
import importlib.util
import json
import re
import shutil
import tempfile
from pathlib import Path
from xml.etree import ElementTree as ET

HERE = Path(__file__).resolve().parent
module = importlib.util.spec_from_file_location("startup_delivery", HERE / "build-startup-detail-delivery.py")
base = importlib.util.module_from_spec(module)
module.loader.exec_module(base)

CODE, NAME, PACKAGE = "v2_page_states", "V2-页面状态", "com.lenovo.delivery.pagestates"
VERSION = "1.2.0"
ENTRY = "lenovo_" + CODE
DEPS = ["lenovo_list_section_title_bar", ENTRY + "_content"]
PARTS = {
    "welcome_return": ("returning", "好久不见"),
    "detail_notice": ("notice", "新功能提醒"),
    "livelink": ("livelink", "LiveLink"),
}
KEYWORDS = "打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包"
NS, MATCH, WRAP = base.NS, base.MATCH, base.WRAP
QUALIFIERS = ["layout", "layout-sw600dp", "layout-sw600dp-land"]
DESCRIPTION_LAYOUT = "delivery_app_description"
DESCRIPTION_NODES = ["6745:184309", "6745:186410", "6745:186849"]
DESCRIPTION_RULE = "默认单行省略，短文无箭头；展开显示全文，末行余量达到 34dp 时箭头同排，否则另起一行。"
SIZE = (
    "好久不见：152dp 头图；4／6／12 列，2 组各 12 个，每组前 4 个勾选；"
    "底栏按钮 99×48dp、209×48dp，间距 12dp。"
    "新功能提醒：卡宽 258dp，高约 137dp；圆孔跟随更多按钮。"
    "LiveLink：高 70dp，圆角 16dp，上下 8dp，插画 90×70dp，正文最多两行。"
    "应用描述：Body 1 Regular，箭头按钮 26×26dp、图标 16dp、间距 8dp。"
)
ADAPT = (
    "Phone 360×800dp、Pad 竖屏 800×1280dp、Pad 横屏 1280×800dp。"
    "好久不见卡组边距 14／30／30dp；LiveLink 屏边距 16／30／30dp，卡宽 328／740／1220dp。"
    "好久不见业务底栏 72dp，滚动收尾 48dp；宿主另有 16dp 系统手势区时，整机口径为 88＋48dp。"
    "新功能提醒暗层为浅色 20%、深色 70%；画板或布局变更时重测按钮边界。"
)


def put(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding="utf-8")


def dump(path, value):
    put(path, json.dumps(value, ensure_ascii=False, indent=2) + "\n")


def merge_native(source, android, slug, prefix):
    src = source / "android"
    names = {}
    files = sorted((src / "res").glob("*/*"))
    for f in files:
        kind = f.parent.name.split("-")[0]
        if kind == "values":
            for node in ET.parse(f).getroot():
                names[node.tag, node.attrib["name"]] = prefix + "_" + node.attrib["name"]
        else:
            clean = f.stem.replace("lenovo_v2_" + slug, prefix + "_panel")
            names[kind, f.stem] = "delivery_" + prefix + "_" + clean if clean == f.stem else "delivery_" + clean
            if kind == "layout" and f.suffix == ".xml":
                for ident in re.findall(r"@\+id/(\w+)", f.read_text()):
                    names["id", ident] = prefix + "_" + ident

    def replace_ref(match):
        sig, kind, sep, ident = match.groups()
        return sig + kind + sep + names.get((kind, ident), ident)

    for f in files:
        folder = android / "res" / f.parent.name
        kind = f.parent.name.split("-")[0]
        target = folder / (prefix + "_" + f.name if kind == "values" else names[kind, f.stem] + f.suffix)
        if f.suffix != ".xml":
            target.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, target)
            continue
        value = re.sub(r"<!--.*?-->\s*", "", f.read_text(), flags=re.S)
        value = re.sub(r"(@\+?)(\w+)(/)(\w+)", replace_ref, value)
        if kind == "values":
            value = re.sub(r"""(<(\w+) name=["'])(\w+)(["'])""", lambda m:
                m[1] + names[m[2], m[3]] + m[4], value)
        # Delivery geometry is integer dp. Artwork opacity and gradient stops are not dimensions.
        value = value.replace("55.5dp", "56dp")
        put(target, value)
    for f in (src / "java").rglob("*.java"):
        value = re.sub(r"^package [\w.]+;", "package " + PACKAGE + ";", f.read_text(), count=1)
        value = re.sub(r"(R\.)(\w+)(\.)(\w+)", replace_ref, value)
        value = value.replace("y+dp(109.5f)", "y+dp(110)").replace("y+dp(175.5f)", "y+dp(176)")
        put(android / "java" / Path(PACKAGE.replace(".", "/")) / f.name, value)
    return {name: renamed for (kind, name), renamed in names.items() if kind == "layout"}


def add_app_description(android, resource):
    name = PACKAGE + ".AppDescription"
    resource("layout", DESCRIPTION_LAYOUT, f'''<{name} {NS} {WRAP}
    android:paddingTop="@dimen/delivery_description_gap" android:paddingBottom="@dimen/delivery_description_gap">
    <TextView android:id="@+id/delivery_description_text" {WRAP}
        android:includeFontPadding="false" android:textSize="@dimen/delivery_description_font"
        android:textColor="@color/delivery_description_text" android:breakStrategy="simple"/>
    <ImageButton android:id="@+id/delivery_description_toggle" android:layout_width="@dimen/delivery_description_button"
        android:layout_height="@dimen/delivery_description_button" android:padding="0dp"
        android:scaleType="center" android:src="@drawable/delivery_description_arrow"
        android:background="@drawable/delivery_description_button_bg"
        android:contentDescription="@string/delivery_description_expand"/>
</{name}>''')
    arrow = base.APP / "public/icons/figma/ic_chevron-down_outline.svg"
    resource("drawable", "delivery_description_arrow", f'''<vector {NS}
    android:width="@dimen/delivery_description_icon" android:height="@dimen/delivery_description_icon"
    android:viewportWidth="24" android:viewportHeight="24">
    <path android:fillColor="@color/delivery_description_arrow" android:pathData="{base.svg_path(arrow)}"/>
</vector>''')
    resource("drawable", "delivery_description_button_bg", f'''<selector {NS}>
    <item android:state_pressed="true">
        <shape android:shape="oval"><solid android:color="@color/delivery_description_pressed"/></shape>
    </item>
    <item android:drawable="@android:color/transparent"/>
</selector>''')
    geometry = {"button":"h-m1", "icon":"size-16", "gap":"g-list-item-3", "font":"style-type-body1-regular-font-size"}
    dims = []
    for key, token in geometry.items():
        unit = "sp" if key == "font" else "dp"
        value = base.DECLS[0]["--android-" + token].replace("px", unit)
        dims.append(f'<dimen name="delivery_description_{key}">{value}</dimen>')
    resource("values", "delivery_description", "<resources>\n" + "\n".join(dims) + '''
    <string name="delivery_description_prefix">应用详情：</string>
    <string name="delivery_description_expand">展开应用详情</string>
    <string name="delivery_description_collapse">收起应用详情</string>
</resources>''')
    colors = {"text":"text-1", "arrow":"text-2", "pressed":"fill-element-3"}
    for qual, theme in zip(("values", "values-night"), base.DECLS):
        entries = [f'<color name="delivery_description_{key}">{base.android_color(theme[base.BASIC+token])}</color>'
                   for key, token in colors.items()]
        resource(qual, "delivery_description_colors", "<resources>\n" + "\n".join(entries) + "\n</resources>")
    put(android / "java" / Path(PACKAGE.replace(".", "/")) / "AppDescription.java",
        (base.TEMPLATES / "AppDescription.java").read_text())


def build(out, scratch, args):
    android = out / "android"
    layouts, sources = {}, {}
    for slug, (prefix, _) in PARTS.items():
        source = scratch / slug
        base.export_module(source, slug, base.TEMPLATES / "livelink-art-3x.png")
        layouts[slug] = merge_native(source, android, slug, prefix)
        sources[slug] = json.loads((source / "spec.json").read_text())

    def resource(qual, name, body):
        put(android / "res" / qual / (name + ".xml"), base.xml(body))

    add_app_description(android, resource)
    returning = layouts["welcome_return"]["lenovo_v2_welcome_return"]
    notice = layouts["detail_notice"]["lenovo_v2_detail_notice"]
    live = layouts["livelink"]["lenovo_v2_livelink"]
    note = f"""<!--
  LENOVO V2 MODULE DELIVERY
  Keywords: {KEYWORDS}
  Module: {CODE} | 好久不见、新功能提醒、LiveLink
  group_type_code: {CODE}
  group_type_name: {NAME}
  Title: 好久不见沿用头图与应用组标题；详情状态沿用宿主页签和更多按钮。
  Card: 好久不见应用网格；新功能提醒遮罩、虚线及提示卡；LiveLink 独立 Banner；应用描述三态。
  Size: {SIZE}
  Adaptation: {ADAPT}
  Peek: none；交付模块无横向侧滑。
  Gradient: 好久不见底部通透渐隐；新功能提醒为透明圆孔及纯黑遮罩；LiveLink 无渐变。
  Background-gradient: 好久不见头图为 blue/6 至 blue/1，底部接页面底色。
  Detail: 由宿主提供，交付不创建路由。
  Entry: @layout/{ENTRY}
  Content: @layout/{DEPS[1]}
  Restore: docs/XML_RESTORATION.md
-->"""
    for qual in QUALIFIERS:
        resource(qual, ENTRY, note + f'''
<LinearLayout {NS} {MATCH} android:orientation="vertical">
    <include layout="@layout/{DEPS[0]}"/>
    <include layout="@layout/{DEPS[1]}"/>
</LinearLayout>''')
    resource("layout", DEPS[0],
        f'<FrameLayout {NS} android:layout_width="match_parent" android:layout_height="0dp"/>')
    resource("layout", DEPS[1], f'''<FrameLayout {NS} {MATCH}>
    <include android:id="@+id/delivery_default_page" layout="@layout/{returning}"/>
</FrameLayout>''')

    android_template = scratch / "welcome_return" / "android"
    for name in ("AndroidManifest.xml", "build.gradle", "settings.gradle"):
        put(android / name, (android_template / name).read_text().replace(
            "com.lenovo.delivery.welcomereturn", PACKAGE))

    demo = out / "demo"
    demo.mkdir(parents=True)
    base.run("node", base.TEMPLATES / "build-combined-demo.mjs", demo, scratch)
    tokens = out / "tokens"
    tokens.mkdir()
    shutil.copy2(scratch / "preview-tokens.css", tokens / "tokens.css")
    palette = json.loads((scratch / "preview-tokens.json").read_text())
    dump(tokens / "tokens.json", {"source":"generated/tokens.css", **palette,
         "scopedOverrides":{"noticeScrim":{"light":0.2,"dark":0.7},"liveLinkCampaign":{"background":"#15205E","text":"#FFFFFF","arrowAlpha":0.2}}})

    def md(name, title, body):
        put(out / name, f"# {title}\n\ngroup_type_code: {CODE}\ngroup_type_name: {NAME}\n\n{body}\n")

    md("README.md", "页面状态研发交付",
       "一个交付包：好久不见、新功能提醒、LiveLink 和应用描述三态。解压后双击 [demo/index.html](demo/index.html)。"
       "\n\nDemo 默认展示「好久不见」。选择「应用详情」后可预览常规、沉浸式、不在架详情及详情／评论／推荐三个页签，再切换默认状态、新功能提醒、LiveLink、「应用描述末行空间不足」或「应用描述末行空间足够」。支持三屏平铺、独立画板和深浅色。"
       f"\n\nAndroid 入口：\`@layout/{ENTRY}\`；接入见 [实现说明](docs/IMPLEMENTATION.md)。")
    md("ADAPTATION_RULES.md", "适配规则", SIZE+"\n\n"+ADAPT+"\n\n"+DESCRIPTION_RULE+
       "\n\n无侧滑轨道，不计算露边；内容跟随各自纵向滚动。普通字号下通知卡约高 137dp，字号放大时随正文增高。")
    md("docs/IMPLEMENTATION.md", "实现说明",
       f"""## 好久不见
原生可单独 inflate \`@layout/{returning}\` 后调用 \`Startup.bind(page, onHome, onInstallAll)\`。
若使用总入口，对 \`root.findViewById(R.id.delivery_default_page)\` 绑定。应用的勾选为设计稿固定样件；底部回调由宿主接入。
业务底栏通透，进入首页默认底色为 fill/element-2 叠 base-1，悬停及按压改为 fill/element-3 叠 base-1。

## 新功能提醒
从真实详情页调用 \`DetailNotice.show(frame, moreButton, onClosed)\`，在同一 FrameLayout 内定位锚点。离开详情或切回默认时调用 \`dismiss()\`；不写已读记录。
覆盖层拦截底层触摸；宿主应在提醒期间暂停其他业务输入。切换设备或主题后用当前页面与按钮重新绑定；不要复用旧 View。
\`@layout/{notice}\` 仅用于测量锚点的独立样例，接入真实详情页时直接传现有的「更多」按钮。

## LiveLink
将 \`@layout/{live}\` 插在详情 Tab 下、截图轮播上，放入宿主滚动容器。选中 LiveLink 且在详情 Tab 时展示；评论、推荐或其他状态整段移除。
Banner 及箭头无点击行为，活动色为独立样式，深浅色一致。

## 应用描述
在宿主「详情」页签中用 @layout/{DESCRIPTION_LAYOUT} 替换现有正文块，保留下方元信息。布局填满宿主正文宽度，左右边距沿用宿主。
调用 AppDescription.setDescription(text) 绑定原始描述（布局添加「应用详情：」前缀）。若页签切换会重建 View，宿主可用 isExpanded() 和 setExpanded(boolean) 恢复本次详情会话的状态；换应用时重新绑定并折叠。
{DESCRIPTION_RULE} 两个固定展示入口仅用于 Demo，原生布局始终按真实末行判断。

## Demo
Demo 复用真机预览的详情渲染器，包含应用头部、信息栏、详情素材、评论、推荐和原有「更多」菜单，供对照提醒和 Banner 的实际位置。使用固定的离线应用样例；宿主跳转、安装等业务只展示预览回调。素材与字体在 \`demo/assets/\`，遮罩矢量等另随 HTML 内嵌以支持离线浏览。完整详情页由业务宿主提供。
Android 示例沿用系统字体回退，业务宿主可使用现有字体规范。
""")
    refs = []
    for slug, (_, label) in PARTS.items():
        refs.append(f"- {label}："+ "、".join(f"[{node}]({base.FIGMA}?node-id={node.replace(':','-')})"
             for node in sources[slug]["figmaNodeIds"]))
    refs.append(f"- [LiveLink 插画层]({base.FIGMA}?node-id=6682-248582)：Figma 原生 3×，270×210。"
                "\n- 好久不见插画与应用图标沿用仓库 3× 资源；矢量连接线与箭头不依赖像素密度。")
    refs.append("- 应用描述："+ "、".join(f"[{label}]({base.FIGMA}?node-id={node.replace(':','-')})"
         for label, node in zip(("单行折叠", "展开同排", "展开另起一行"), DESCRIPTION_NODES)))
    md("docs/REFERENCES.md", "设计与资源来源", "\n".join(refs))
    md("docs/XML_RESTORATION.md", "XML 还原",
       f"总入口 \`@layout/{ENTRY}\` 仅 include \`@layout/{DEPS[0]}\` 和 \`@layout/{DEPS[1]}\`。"
       f"\n\n- \`@layout/{returning}\`：头图、应用网格、操作底栏；Java 绑定数据和回调。"
       f"\n- \`@layout/{notice}\`：锚点样例；覆盖层由 Java 基于真实边界生成。"
       f"\n- \`@layout/{live}\`：原生 XML Banner，标题槽高度为 0，由宿主提供页签。"
       f"\n- @layout/{DESCRIPTION_LAYOUT}：共用正文布局；Java 按测量结果摆放箭头。"
       "\n\nPhone / Pad 竖 / Pad 横分别用 layout、layout-sw600dp、layout-sw600dp-land；深色用 values-night，位图为 drawable-xxhdpi。")
    global_rule = (base.APP.parents[1] / "05-docs/global-horizontal-card-rule.md").read_text()
    md("docs/GLOBAL_CARD_RULE.md", "全局侧滑卡片规则",
       "本包没有横向侧滑轨道。以下随包附全局规范；其他模块的代码标识已隐去。\n\n"+
       re.sub(r"\bv2_[a-z0-9_]+","（卡型标识由宿主管理）",global_rule))
    md("docs/VISUAL_ACCEPTANCE.md", "视觉验收",
       "逐一验收 Phone、Pad 竖屏、Pad 横屏及深浅色。详情 Demo 三种形态都应有应用头部、信息栏、素材、评论和推荐；新功能提醒可在任意详情页签查看，LiveLink 位于详情页签与素材之间。"
       "\n\n- 好久不见：头图和素材、应用组列数、固定勾选、滚动收尾与通透底栏。"
       "\n- 新功能提醒：默认隐藏，可反复展示；圆孔、虚线及卡片与锚点对齐；浅色 20%、深色 70%；关闭后恢复交互。"
       "\n- LiveLink：详情页签内随内容滚动；评论、推荐无 Banner；卡高、边距、图文和箭头正确。"
       "\n- 应用描述：切换时定位到正文，验证箭头同排、另起一行、反复展开收起、切回默认恢复真实描述。"
       "\n\nAndroid 真机视觉与宿主业务回调由接入方验收，编译结果不代替真机验收。")
    md("CHANGELOG.md", "变更记录", f"- {VERSION}：补充应用描述三态、两个离线切换入口和 Android 正文布局。\n- 1.1.0：补全三种详情和三个页签的离线内容。")

    parts = {
        "app_description":{"label":"应用描述","androidLayout":DESCRIPTION_LAYOUT,
          "layoutDependencies":[],"figmaNodeIds":DESCRIPTION_NODES,"rule":DESCRIPTION_RULE,
          "collapsedLines":1,"buttonSize":[26,26],"iconSize":[16,16],"gap":8,"inlineMinSpace":34,
          "previewLabels":["应用描述末行空间不足","应用描述末行空间足够"]},
        "welcome_return":{"androidLayout":returning,"heroHeight":152,"columns":[4,6,12],"cards":2,
          "appsPerCard":12,"checkedPerCard":4,"iconSize":50,"artSize":[84,142],
          "artRight":[35,56,55],"cardMargin":[14,30,30],"cardGap":[8,16,16],
          "footerButtons":[[99,48],[209,48]],"footerGap":12,"footerHeight":72,"scrollClearance":48},
        "detail_notice":{"androidLayout":notice,"cardWidth":258,"nominalCardHeight":137,
          "cardRadius":20,"buttonSize":[66,32],"lineSize":[2,18],"scrimOpacity":[0.2,0.7],
          "anchor":"实际更多按钮","availableOnTabs":["详情","评论","推荐"],"defaultVisible":False},
        "livelink":{"androidLayout":live,"size":[[328,70],[740,70],[1220,70]],
          "radius":16,"paddingBlock":8,"screenMargin":[16,30,30],"artSize":[90,70],
          "arrowSize":24,"maxLines":2,"visibleTab":"详情","clickable":False},
    }
    fingerprints = {}
    for slug, info in sources.items():
        parts[slug]["label"] = PARTS[slug][1]
        parts[slug]["figmaNodeIds"] = info["figmaNodeIds"]
        parts[slug]["layoutDependencies"] = [
            layouts[slug]["lenovo_list_section_title_bar"],
            layouts[slug]["lenovo_v2_"+slug+"_content"]]
        parts[slug]["rule"] = info["rule"]
        fingerprints.update(info["sourceFingerprints"])
    dump(out / "spec.json", {"group_type_code":CODE,"group_type_name":NAME,"version":VERSION,
        "androidLayout":ENTRY,"layoutDependencies":DEPS,"features":parts,
        "variants":[{"id":id,"width":w,"height":h,"layoutQualifier":q} for (id,w,h),q in zip(
            [("phone",360,800),("pad-portrait",800,1280),("pad-landscape",1280,800)],QUALIFIERS)],
        "rule":SIZE+" "+ADAPT,"demoDetailContext":{"types":["常规","沉浸式","不在架"],"tabs":["详情","评论","推荐"],"offline":True},"dependencies":sources["welcome_return"]["dependencies"],
        "sourceCommit":sources["welcome_return"]["sourceCommit"],"sourceMode":"workspace","sourceFingerprints":fingerprints})
    return base.validate_and_zip(out, CODE, NAME, PACKAGE, args, scratch, version=VERSION)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--output",type=Path,default=base.APP / "generated/packages")
    parser.add_argument("--aapt2",default="aapt2")
    parser.add_argument("--android-jar",required=True,type=Path)
    parser.add_argument("--javac",default="javac")
    args = parser.parse_args()
    args.output = args.output.resolve()
    args.output.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory(prefix=".page-states-",dir=args.output) as temp:
        temp = Path(temp)
        scratch = temp / "scratch"
        scratch.mkdir()
        out = temp / CODE
        try:
            archive = build(out, scratch, args)
        except base.subprocess.CalledProcessError as error:
            raise SystemExit(error.output) from error
        final_dir = args.output / CODE
        if final_dir.exists():
            shutil.rmtree(final_dir)
        out.replace(final_dir)
        archive.replace(args.output / archive.name)


if __name__ == "__main__":
    main()
