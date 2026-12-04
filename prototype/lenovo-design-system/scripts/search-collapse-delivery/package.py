from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys
import xml.etree.ElementTree as ET

src = Path(__file__).resolve().parent
app = src.parents[1]
repo = app.parents[1]
out = Path(sys.argv[1])
geometry = json.loads(sys.argv[2])
code = 'v2_pad_search_collapse'
name = 'V2-Pad 横屏搜索收起'
version = '1.0.0'
ns = 'xmlns:android="http://schemas.android.com/apk/res/android"'
package = 'com.lenovo.delivery.searchcollapse'
entry = 'lenovo_' + code
content = entry + '_content'
spec_source = repo / 'spec/pad-search-collapse-spec.md'
tokens = app / 'generated/tokens.css'

def put(file, text):
    path = out / file
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(text)

def dump(file, data):
    put(file, json.dumps(data, indent=2, ensure_ascii=False) + '\n')

def doc(file, title, text):
    put(file, f'# {title}\n\ngroup_type_code: {code}\ngroup_type_name: {name}\n\n{text}\n')

motion = geometry['exit']
x1, y1, x2, y2 = re.findall(r'[0-9.]+', motion['easing'])
put('android/res/interpolator/pad_search_collapse.xml', f'<pathInterpolator {ns} android:controlX1="{x1}" android:controlY1="{y1}" android:controlX2="{x2}" android:controlY2="{y2}"/>')
put('android/res/animator/pad_search_collapse.xml', f'<objectAnimator {ns} android:propertyName="alpha" android:duration="@integer/pad_search_exit_ms" android:valueFrom="1" android:valueTo="0" android:valueType="floatType" android:interpolator="@interpolator/pad_search_collapse"/>')
base = {n.get('name'): n for n in ET.parse(app / 'generated/android/code.xml').getroot()}
dims = ('r_l1',)
panel_top = sum(int(base[n].text.removesuffix('dp')) for n in ('size_8', 'size_56'))
put('android/res/values/pad_search_collapse.xml', '<resources>' + ''.join(ET.tostring(base[d], encoding='unicode') for d in dims) +
    f'<dimen name="pad_search_top">{panel_top}dp</dimen><dimen name="pad_search_width">{geometry["width"]}dp</dimen><dimen name="pad_search_inset">{geometry["inset"]}dp</dimen><integer name="pad_search_exit_ms">{motion["duration"]}</integer></resources>')
for folder in ('values', 'values-night'):
    colors = ET.parse(app / f'generated/android/base-colors/{folder}/colors.xml').getroot()
    fill = next(n.text for n in colors if n.get('name') == 'ui_basic_bg_base_3')
    put(f'android/res/{folder}/pad_search_collapse_colors.xml', f'<resources><color name="pad_search_panel_fill">{fill}</color></resources>')
put('android/res/drawable/pad_search_panel.xml', f'<shape {ns}><solid android:color="@color/pad_search_panel_fill"/><corners android:radius="@dimen/r_l1"/></shape>')
bounds = 'android:layout_width="match_parent" android:layout_height="match_parent"'
comment = f'''<!-- group_type_code: {code} | group_type_name: {name}
关键词: Pad 横屏 搜索框 我的 搜索按钮 收起 关闭 动效 交付
标题栏由宿主提供 | 浮窗宽400dp | 横屏 | 无卡片露边
浮窗设计来源: Figma 4945:160489 | 收起来源: MOTION.exit
维护: scripts/search-collapse-delivery/build.mjs
入口: {entry}.xml | 内容: {content}.xml | 还原: docs/XML_RESTORATION.md -->'''
put('android/res/layout/lenovo_list_section_title_bar.xml', f'<FrameLayout {ns} android:layout_width="match_parent" android:layout_height="wrap_content"/>')
root_xml = f'{comment}<FrameLayout {ns} {bounds} android:clipChildren="false"><include layout="@layout/lenovo_list_section_title_bar"/><include layout="@layout/{content}"/></FrameLayout>'
panel = f'<FrameLayout {ns} android:id="@+id/pad_search_panel" android:layout_width="@dimen/pad_search_width" android:layout_height="match_parent" android:layout_gravity="end|top" android:layout_marginTop="@dimen/pad_search_top" android:layout_marginEnd="@dimen/pad_search_inset" android:layout_marginBottom="@dimen/pad_search_inset" android:background="@drawable/pad_search_panel"/>'
for layout in ('layout', 'layout-sw600dp-land'):
    put(f'android/res/{layout}/{entry}.xml', root_xml)
    put(f'android/res/{layout}/{content}.xml', panel)
put('android/AndroidManifest.xml', f'<manifest {ns}><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>')
put('android/build.gradle', '''plugins { id "com.android.library" version "8.7.3" }
android {
  namespace "com.lenovo.delivery.searchcollapse"
  compileSdk 35
  defaultConfig { minSdk 23 }
  compileOptions { sourceCompatibility JavaVersion.VERSION_1_8; targetCompatibility JavaVersion.VERSION_1_8 }
  sourceSets { main { manifest.srcFile "AndroidManifest.xml"; res.srcDirs = ["res"]; java.srcDirs = ["java"] } }
}
''')
put('android/settings.gradle', '''pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }
dependencyResolutionManagement { repositories { google(); mavenCentral() } }
rootProject.name = "pad-search-collapse"
''')
put('android/java/com/lenovo/delivery/searchcollapse/SearchCollapse.java', (src / 'SearchCollapse.java').read_text())
put('tokens/tokens.css', tokens.read_text())
dump('tokens/token-map.json', {'motion': 'MOTION.exit', 'titleBar': 'size_56', 'panelTopGap': 'size_8', 'panelCorner': 'r_l1', 'panelFill': 'ui-basic/bg/base-3', 'panelShadow': 'effect/shadow_card', 'panelWidthAndInset': 'SEARCH_FLOAT'})
put('docs/PAD_SEARCH_COLLAPSE_SPEC.md', spec_source.read_text())
doc('README.md', 'Pad 横屏搜索收起交付', '打开 demo/index.html，对比频道页搜索框和「我的」搜索按钮的关闭过程。可切换独立场景和平铺、浅色和深色。完整规格见 docs/PAD_SEARCH_COLLAPSE_SPEC.md。')
doc('ADAPTATION_RULES.md', '适配规则', '适用于 Pad 横屏。来源不同，浮窗尺寸、曲线和结束回调相同。Android 内容槽置于宿主状态栏下方，顶部锚点取现有 56dp 顶栏加 8dp，投影由宿主提供，详情见 XML 还原。')
doc('docs/IMPLEMENTATION.md', '接入说明', '点关闭时先收起系统键盘。将浮窗内容与投影的共同父容器传给每个宿主实例的 SearchCollapse.close(panel, reduceMotion, restoreSource)。回调执行清空搜索词、退栈、恢复来源页。重开时挂载或显示浮窗内容。')
doc('docs/REFERENCES.md', '来源', '浮窗版式源为 Figma 4945:160489。动画取 layout-rules.js 中的 MOTION.exit，CSS 渐隐来自 device-preview.css，入口和顶栏使用 ShellPadTitleBar 与 ShellTitleBar。')
doc('docs/VISUAL_ACCEPTANCE.md', '验证记录', 'Android 编译记录见 NATIVE_VALIDATION.json。浏览器记录见 OFFLINE_VALIDATION.json。Android 真机视觉及 file 协议直接打开未实测。')
doc('docs/XML_RESTORATION.md', 'XML 还原', f'{entry}.xml include lenovo_list_section_title_bar 和 {content}。将宿主现有顶栏放在标题插槽，浮窗区域按现有 56dp 顶栏加 8dp 间距排布。animator/pad_search_collapse.xml 对内容与投影共同父容器的 alpha 生效。')
doc('docs/GLOBAL_CARD_RULE.md', '横向卡片规则', '本模块交付浮窗关闭动效。横向素材轨道及卡片露边按搜索页面规格和仓库 05-docs/global-horizontal-card-rule.md 接入。')
doc('CHANGELOG.md', '变更记录', '2026-11-25 · v1.0.0。独立交付两个来源入口的 Pad 横屏搜索收起动效。')
html = (out / 'demo/index.html').read_text()
assert not re.search(r'<script[^>]+src=|<link[^>]+href=|url\([\x22\x27]?(?:https?:|/)', html)
files = [spec_source, tokens, *(src.glob('*.*')), *(app / f'src/{f}' for f in ('layout-rules.js', 'device-preview.jsx', 'device-preview.css', 'shell-components.jsx', 'shell-components.css'))]
dump('spec.json', {'version': version, 'group_type_code': code, 'group_type_name': name,
   'androidLayout': f'android/res/layout-sw600dp-land/{entry}.xml',
   'layoutDependencies': ['lenovo_list_section_title_bar', content, 'animator/pad_search_collapse', 'interpolator/pad_search_collapse'],
   'dependencies': {'minSdk': 23, 'compileSdk': 35, 'java': 8},
   'variants': {'orientation': 'pad-landscape', 'frameDp': [1280, 800], 'panelWidthDp': geometry['width'], 'panelInsetDp': geometry['inset'], 'sources': ['channel-search-field', 'mine-search-button'], 'themes': ['light', 'dark']},
   'rules': {'alpha': [1, 0], 'durationMs': motion['duration'], 'easing': motion['easing'], 'restoreSourceAfterFade': True, 'reducedMotion': 'immediate'},
   'sourceFingerprints': {str(f.relative_to(repo)): hashlib.sha256(f.read_bytes()).hexdigest() for f in files if f.is_file()}})
subprocess.run(['python3', app / 'scripts/search-page-delivery/verify-native.py', out, package], check=True)
