from pathlib import Path
import sys,json,re,shutil,xml.etree.ElementTree as ET
from PIL import Image
root=Path(__file__).resolve().parents[2];out=Path(sys.argv[1]);res=out/'android/res'
def put(p,s):
 f=out/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)
def dump(p,v):put(p,json.dumps(v,ensure_ascii=False,indent=2)+'\n')
ns='xmlns:android="http://schemas.android.com/apk/res/android"'
base=ET.parse(root/'generated/android/code.xml').getroot();nodes={n.attrib.get('name'):n for n in base}
dims=['size_8','size_12','size_14','size_16','size_18','size_20','size_24','size_26','size_40','size_50','size_56','h_m2','h_m3','h_l1','r_m2','r_l1','r_full','stroke_width','size_title_16','size_title_24','size_body_14','size_subtitle_12','size_button_14','mw_button_m3','spacing_screen_margin_phone','spacing_screen_margin_pad','spacing_app_group_padding_phone','spacing_app_group_padding_pad','spacing_app_grid_padding_phone','spacing_app_grid_padding_pad','g_list_item_3','spacing_list_item_gap_pad']
for d in dims:assert d in nodes,d
put('android/res/values/base-dimens.xml','<resources>'+''.join(ET.tostring(nodes[k],encoding='unicode') for k in dims)+'</resources>')
colors=['ui_basic_bg_base_1','ui_basic_bg_base_3','ui_basic_text_1','ui_basic_text_2','ui_basic_text_4','ui_basic_line_1','ui_basic_line_4','ui_basic_fill_element_2','functional_green_6','functional_blue_6','on_accent_default','functional_orange_2','functional_graphite_1','ui_advanced_gradient_floating_overlay_s1','ui_advanced_gradient_floating_overlay_s2']
for folder in ['values','values-night']:
 col={n.attrib.get('name'):n for n in ET.parse(root/f'generated/android/base-colors/{folder}/colors.xml').getroot()}
 for key in colors:assert key in col,key
 put(f'android/res/{folder}/base-colors.xml','<resources>'+''.join(ET.tostring(col[k],encoding='unicode') for k in colors)+'</resources>')
put('android/res/values/strings.xml','''<resources><string name="search_result_title">搜索结果</string><string name="search_hint">搜索应用、游戏</string><string name="search_voice">语音输入</string><string name="search_submit">搜索</string><string name="search_close">关闭</string><string name="search_clear">清除搜索</string><string name="search_feedback">去反馈</string><string name="search_missing">未找到</string><string name="search_maintenance">“%1$s”由于开发者原因，已暂停维护</string><string name="search_sensitive">变号软件很危险，让他们先回火星呆一下！</string><string name="search_empty">与“%1$s”相关的结果</string><string name="search_try_other">试试其他关键词</string><string name="search_recommend">下载这个应用的人还喜欢</string></resources>''')
for folder,pad,land in [('values',False,False),('values-sw600dp',True,False),('values-sw600dp-land',True,True)]:
 action_gap='spacing_list_item_gap_pad' if land else 'g_list_item_3'
 put(f'android/res/{folder}/device.xml',f'<resources><bool name="search_is_pad">{str(pad).lower()}</bool><bool name="search_is_landscape">{str(land).lower()}</bool><integer name="search_columns">{3 if land else 2 if pad else 1}</integer><dimen name="search_float_width">400dp</dimen><dimen name="search_side">@dimen/spacing_app_group_padding_{"pad" if pad else "phone"}</dimen><dimen name="search_action_gap">@dimen/{action_gap}</dimen></resources>')
put('android/res/drawable/search_field.xml',f'''<shape {ns}><gradient android:angle="270" android:startColor="@color/ui_advanced_gradient_floating_overlay_s1" android:endColor="@color/ui_advanced_gradient_floating_overlay_s2"/><corners android:radius="@dimen/r_full"/><stroke android:width="@dimen/stroke_width" android:color="@color/ui_basic_line_4"/></shape>''')
for name,fill,radius in [('search_panel','ui_basic_bg_base_3','r_l1'),('search_button','ui_basic_fill_element_2','r_full'),('search_green','functional_green_6','r_full')]:put(f'android/res/drawable/{name}.xml',f'<shape {ns}><solid android:color="@color/{fill}"/><corners android:radius="@dimen/{radius}"/></shape>')
for short,file in [('voice','ic_voice_outline.svg'),('submit','ic_search_outline.svg'),('close','ic_close_outline.svg'),('clear','ic_close-circle_filled.svg'),('download','ic_download_outline.svg')]:
 svg=ET.parse(root/'icons/figma'/file).getroot();box=svg.attrib['viewBox'].split();paths=[]
 for el in svg.iter():
  if el.tag.endswith('path'):
   paths.append(f'<path android:fillColor="@color/ui_basic_text_1" android:pathData="{el.attrib["d"]}" android:fillType="{("evenOdd" if el.attrib.get("fill-rule")=="evenodd" else "nonZero")}"/>')
 put(f'android/res/drawable/search_{short}.xml',f'<vector {ns} android:width="@dimen/size_26" android:height="@dimen/size_26" android:viewportWidth="{box[2]}" android:viewportHeight="{box[3]}">'+''.join(paths)+'</vector>')
comment='''<!--
Module: v2_search_page | 搜索页面
Keywords: 打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包 搜索前 搜索中 搜索结果
 group_type_code: v2_search_page
 group_type_name: V2-搜索页面
Title: landscape result shows 搜索结果 on the left, SearchField + close on the right.
Card: ListItemApp Page V03/V05; EmptyState; required search content only.
Size: Phone360x800 / Pad800x1280 / Pad1280x800; header56; icon26; action40.
Adaptation: landscape entry/result344 / input288 / float400; same left origin, action gap16; result columns1/2/3.
Peek: only screenshot and recommendation tracks; use docs/GLOBAL_CARD_RULE.md.
Figma: JakQ1Sd8r5p7GmDxsX2CyR 7426:126035 / 6732:172329 / 6777:180395.
Maintenance: scripts/build-search-current-delivery.mjs and scripts/search-page-delivery/.
Entry: lenovo_v2_search_page.xml
Content: lenovo_v2_search_page_content.xml
Restore: docs/XML_RESTORATION.md
-->'''
for folder in ['layout','layout-sw600dp','layout-sw600dp-land']:
 put(f'android/res/{folder}/lenovo_v2_search_page.xml',comment+f'<FrameLayout {ns} android:id="@+id/search_root" android:layout_width="match_parent" android:layout_height="match_parent" android:background="@color/ui_basic_bg_base_1"><include layout="@layout/lenovo_v2_search_page_content"/><include layout="@layout/lenovo_list_section_title_bar"/></FrameLayout>')
 put(f'android/res/{folder}/lenovo_search_page_header.xml',f'''<LinearLayout {ns} android:id="@+id/search_header" android:layout_width="match_parent" android:layout_height="@dimen/size_56" android:gravity="center_vertical" android:paddingLeft="@dimen/search_side" android:paddingRight="@dimen/search_side"><LinearLayout android:id="@+id/search_menus" android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="1" android:gravity="center_vertical"/><TextView android:id="@+id/search_result_title" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:visibility="gone" android:text="@string/search_result_title" android:textSize="@dimen/size_title_24" android:textColor="@color/ui_basic_text_1" android:textStyle="bold"/><FrameLayout android:id="@+id/search_field" android:layout_width="0dp" android:layout_height="@dimen/size_40" android:layout_weight="1" android:background="@drawable/search_field"><EditText android:id="@+id/search_input" android:layout_width="match_parent" android:layout_height="match_parent" android:paddingLeft="@dimen/size_16" android:paddingRight="@dimen/size_40" android:background="@android:color/transparent" android:singleLine="true" android:inputType="text" android:imeOptions="actionSearch" android:textSize="@dimen/size_title_16" android:textColor="@color/ui_basic_text_1" android:textColorHint="@color/ui_basic_text_2" android:hint="@string/search_hint"/><ImageButton android:id="@+id/search_clear" android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:layout_gravity="end" android:padding="0dp" android:background="@android:color/transparent" android:src="@drawable/search_clear" android:contentDescription="@string/search_clear"/></FrameLayout><ImageButton android:id="@+id/search_action" android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:layout_marginLeft="@dimen/search_action_gap" android:padding="0dp" android:background="@drawable/search_field" android:src="@drawable/search_voice" android:contentDescription="@string/search_voice"/><ImageButton android:id="@+id/search_exit" android:layout_width="@dimen/size_40" android:layout_height="@dimen/size_40" android:layout_marginLeft="@dimen/search_action_gap" android:padding="0dp" android:background="@drawable/search_field" android:src="@drawable/search_close" android:contentDescription="@string/search_close"/></LinearLayout>''')
 put(f'android/res/{folder}/lenovo_v2_search_page_content.xml',f'<ScrollView {ns} android:id="@+id/search_scroll" android:layout_width="match_parent" android:layout_height="match_parent" android:fillViewport="true" android:clipToPadding="false"><LinearLayout android:id="@+id/search_rows" android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"/></ScrollView>')
for folder in ['layout','layout-sw600dp','layout-sw600dp-land']:
 put(f'android/res/{folder}/lenovo_list_section_title_bar.xml',f'<FrameLayout {ns} android:id="@+id/delivery_title_slot" android:layout_width="match_parent" android:layout_height="wrap_content"/>')
put('android/AndroidManifest.xml',f'<manifest {ns}><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>')
put('android/build.gradle','''plugins { id 'com.android.library' version '8.7.3' }
android { namespace 'com.lenovo.delivery.searchpage'; compileSdk 35
 defaultConfig { minSdk 23 }
 sourceSets { main { manifest.srcFile 'AndroidManifest.xml'; res.srcDirs=['res']; java.srcDirs=['java']; assets.srcDirs=['assets'] } }
 compileOptions { sourceCompatibility JavaVersion.VERSION_1_8; targetCompatibility JavaVersion.VERSION_1_8 }
}
''')
put('android/settings.gradle',"pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name='search-page'\n")
assets=out/'android/assets/search';assets.mkdir(parents=True,exist_ok=True)
pool=json.loads((out/'sample-data.json').read_text())
for kind,apps in pool.items():
 for i,a in enumerate(apps):
  source=root/a['iconLocal'].lstrip('/');dest=f'{kind}_{i}.webp';Image.open(source).convert('RGB').resize((160,160)).save(assets/dest,'WEBP',quality=88);a['iconAsset']='search/'+dest
for name in ['portrait.png','landscape.png','video.png']:
 Image.open(root/'public/device-preview/search-adx'/name).save(assets/(name.replace('.png','.webp')),'WEBP',quality=90)
Image.open(root/'public/device-preview/search-banner/art.png').save(assets/'banner.webp','WEBP',quality=90)
dump('android/assets/search/apps.json',pool)
shutil.copyfile(root/'scripts/search-page-delivery/SearchPage.java',out/'android/java/com/lenovo/delivery/searchpage/SearchPage.java') if (out/'android/java/com/lenovo/delivery/searchpage').mkdir(parents=True,exist_ok=True) is None else None
(out/'tokens').mkdir(exist_ok=True);shutil.copyfile(root/'generated/tokens.css',out/'tokens/tokens.css');shutil.copyfile(root/'generated/android/code.xml',out/'tokens/base-code.xml')
dump('tokens/token-map.json',{'dimensions':{n:'@dimen/'+n for n in dims},'colors':{n:'@color/'+n for n in colors},'derived':{'row':'2*h_m3','sourceField':'SEARCH_FLOAT.width - size_40 - spacing_list_item_gap_pad = 344','landscapeResultField':'same as sourceField','inputField':'SEARCH_FLOAT.width - 2*(size_40 + spacing_list_item_gap_pad) = 288','float':'SEARCH_FLOAT.width=400; existing page geometry'}})
(out/'sample-data.json').unlink();(out/'asset-sources.json').unlink()
