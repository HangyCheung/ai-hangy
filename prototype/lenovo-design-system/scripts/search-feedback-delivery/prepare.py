import os
from pathlib import Path
import re,json,base64,subprocess,hashlib,shutil
root=Path(__file__).resolve().parents[2]
out=Path(os.environ.get("SEARCH_FEEDBACK_OUT",str(root.parents[1]/"output/search-feedback-delivery/v2_search_feedback")))
out.mkdir(parents=True,exist_ok=True)
def read(p):return (root/p).read_text()
def put(p,s):
 f=out/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)
def dump(p,s):put(p,json.dumps(s,ensure_ascii=False,indent=2)+"\n")
popup=read("src/popup-preview.jsx")
assets={}
for f in ["icons/figma/ic_close_outline.svg","public/placeholders/keyboard-phone.png","public/placeholders/keyboard-pad.png","public/placeholders/keyboard-pad-landscape.png","public/fonts/HYQiHei-55S-7.woff2","public/fonts/HYQiHei-70S-10.woff2"]:
 mime={".svg":"image/svg+xml",".png":"image/png",".woff2":"font/woff2"}[Path(f).suffix]
 assets["/"+f.removeprefix("public/")]="data:"+mime+";base64,"+base64.b64encode((root/f).read_bytes()).decode()
def rules(s,selectors):
 s=re.sub(r"/\*[\s\S]*?\*/","",s)
 return "\n".join(m[0] for m in re.finditer(r"([^{}]+)\{([^{}]*)\}",s) if any(v.strip().startswith(tuple(selectors)) for v in m[1].strip().split(",")))
field=read("src/device-preview.css")
css=read("generated/tokens.css")
for f,w in [("HYQiHei-55S-7.woff2",400),("HYQiHei-70S-10.woff2",600)]:
 css+="@font-face{font-family:HYQiHei;src:url(\""+assets["/fonts/"+f]+"\");font-weight:"+str(w)+";font-display:block}"
css+=rules(read("src/styles.css"),[".ds-button-specimen"])+rules(read("src/shell-components.css"),[".titlebar-demo-floating",".titlebar-demo-icon",".tabs-demo-item",".tabs-demo-chip-s"])
css+=field[field.index(".dp-write-review-field {"):field.index("/* 底部操作条：88")]+read("src/popup-preview.css")
css+=read("scripts/search-feedback-delivery/demo.css")
put("demo-source.css",css)
dump("assets.json",assets)
code="v2_search_feedback";name="V2-搜索反馈";entry="lenovo_"+code
reasons=["无此应用","排序不够靠前","盗版或虚假应用","结果不相关","其他问题"]
tokens=read("generated/tokens.css").split('[data-theme="dark"] {')
def token(key,mode=0):
 return re.findall(r"--"+re.escape(key)+r": ([^;]+);",tokens[mode])[-1]
colors={"panel":"color-ui-basic-bg-base-2","field":"color-ui-advanced-fill-list-item-card","text":"color-ui-basic-text-1","secondary":"color-ui-basic-text-2","hint":"color-ui-basic-text-3","accent":"color-functional-green-6","on_accent":"color-on-accent-default","neutral":"color-ui-basic-fill-element-2","sheet":"color-ui-advanced-scrim-sheet","error":"color-functional-red-6"}
dims={"corner":"android-r-l2","field_corner":"android-r-l1","pad_inset":"android-spacing-screen-margin-pad","phone_inset":"android-p-list-item-3","chip_inset":"android-p-button-m2","chip_height":"android-h-m1","chip_text":"android-size-subtitle-12","chip_gap":"android-size-12","header":"android-h-l3","close":"android-size-40","body":"android-size-body-14","title":"android-size-16","count":"android-size-subtitle-12","button":"android-size-button-16","button_height":"android-h-l1","gap":"android-size-8","large_gap":"android-size-24","action_gap":"android-size-20","action_inset":"android-size-16","bottom":"android-g-list-item-1","top_phone":"android-spacing-list-item-padding-phone","top_pad":"android-size-16"}
def android_color(v):
 if v.startswith("#"):return "#"+v[7:9]+v[1:7] if len(v)==9 else v
 nums=re.findall(r"[\d.]+",v);return "#%02X%02X%02X%02X"%(round(float(nums[3])*255),int(nums[0]),int(nums[1]),int(nums[2]))
for i,folder in enumerate(["values","values-night"]):
 put("android/res/"+folder+"/colors.xml",'<resources>'+"".join('<color name="feedback_'+k+'">'+android_color(token(v,i))+"</color>" for k,v in colors.items())+"</resources>")
vals={k:float(token(v).removesuffix("px")) for k,v in dims.items()}
vals.update(pad_width=float(token("android-width-button-progress").removesuffix("px"))+float(token("android-width-button-progress-half").removesuffix("px")),field_phone=216,field_pad=float(token("android-h-xl").removesuffix("px"))*2)
put("android/res/values/dimens.xml","<resources>"+"".join('<dimen name="feedback_'+k+'">'+str(v)+('sp' if k in ["body","title","count","button","chip_text"] else 'dp')+"</dimen>" for k,v in vals.items())+'<bool name="feedback_is_pad">false</bool></resources>')
for folder in ["values-sw600dp","values-sw600dp-land"]:put("android/res/"+folder+"/device.xml",'<resources><bool name="feedback_is_pad">true</bool></resources>')
dump("tokens/token-map.json",{"colors":colors,"dimensions":dims,"geometry":{"padWidth":"android-width-button-progress + android-width-button-progress-half","phoneField":"WRITE_REVIEW.fieldHeight","padField":"android-h-xl * 2"}})
put("tokens/tokens.css",read("generated/tokens.css"))
put("android/res/values/strings.xml",'<resources><string name="feedback_title">反馈</string><string name="feedback_close">关闭</string><string name="feedback_hint">请对要找的应用名称、类型、特点等进行补充</string><string name="feedback_limit">不超过200字</string><string name="feedback_submit">提交反馈</string><string name="feedback_count">0/200</string></resources>')
put("android/res/values/styles.xml",'<resources><style name="SearchFeedbackTheme" parent="android:style/Theme.Material.Light.Dialog.NoActionBar"><item name="android:windowBackground">@android:color/transparent</item><item name="android:windowMinWidthMajor">0dp</item><item name="android:windowMinWidthMinor">0dp</item><item name="android:windowNoTitle">true</item></style></resources>')
ns='xmlns:android="http://schemas.android.com/apk/res/android"'
base='android:layout_width="match_parent" android:layout_height="wrap_content"'
comment=f"<!-- Module: {code} 搜索反馈 | group_type_code: {code} | group_type_name: {name}\nKeywords: 打包 下载 ZIP DEMO 导出 交付 反馈 搜索反馈\nTitle: 反馈; Card: Phone全宽底部覆层，Pad480dp居中; Content: 五项单选、200字说明与提交\nAdaptation: Phone360x800 / Pad800x1280 / Pad1280x800; IME避让; Peek: 不适用\nFigma: JakQ1Sd8r5p7GmDxsX2CyR 6777:180395\nMaintenance: scripts/build-search-feedback-delivery.mjs 与 search-feedback-delivery/\nEntry: {entry}.xml; Content: {entry}_content.xml; Restoration: docs/XML_RESTORATION.md -->"
for folder,pad in [("layout",False),("layout-sw600dp",True),("layout-sw600dp-land",True)]:
 put(f"android/res/{folder}/{entry}.xml",comment+f'<LinearLayout {ns} {base} android:orientation="vertical" android:paddingTop="@dimen/feedback_top_{"pad" if pad else "phone"}"><include layout="@layout/lenovo_list_section_title_bar"/><include layout="@layout/{entry}_content"/></LinearLayout>')
 side="pad_inset" if pad else "phone_inset"
 put(f"android/res/{folder}/lenovo_search_feedback_header.xml",f'<FrameLayout {ns} android:layout_width="match_parent" android:layout_height="@dimen/feedback_header"><TextView android:layout_width="match_parent" android:layout_height="match_parent" android:gravity="center" android:text="@string/feedback_title" android:textColor="@color/feedback_text" android:textSize="@dimen/feedback_title" android:textStyle="bold"/><ImageButton android:id="@+id/feedback_close" android:layout_width="@dimen/feedback_close" android:layout_height="@dimen/feedback_close" android:layout_gravity="end|center_vertical" android:layout_marginEnd="@dimen/feedback_{side}" android:src="@drawable/feedback_close" android:contentDescription="@string/feedback_close"/></FrameLayout>')
 content=f'<LinearLayout {ns} android:id="@+id/feedback_content" {base} android:orientation="vertical"><LinearLayout android:id="@+id/feedback_reasons" {base} android:orientation="vertical" android:paddingLeft="@dimen/feedback_{side}" android:paddingRight="@dimen/feedback_{side}" android:paddingTop="@dimen/feedback_action_inset" android:paddingBottom="@dimen/feedback_action_inset"/><LinearLayout {base} android:paddingLeft="@dimen/feedback_{side}" android:paddingRight="@dimen/feedback_{side}" android:paddingTop="@dimen/feedback_gap" android:paddingBottom="@dimen/feedback_gap"><LinearLayout android:id="@+id/feedback_field" android:layout_width="match_parent" android:layout_height="@dimen/feedback_field_{"pad" if pad else "phone"}" android:orientation="vertical"><EditText android:id="@+id/feedback_input" android:layout_width="match_parent" android:layout_height="0dp" android:layout_weight="1" android:gravity="top" android:inputType="textMultiLine|textCapSentences" android:background="@android:color/transparent" android:padding="@dimen/feedback_phone_inset" android:textSize="@dimen/feedback_body" android:textColor="@color/feedback_text" android:textColorHint="@color/feedback_hint" android:hint="@string/feedback_hint"/><LinearLayout {base} android:paddingLeft="@dimen/feedback_phone_inset" android:paddingRight="@dimen/feedback_phone_inset" android:paddingTop="@dimen/feedback_gap" android:paddingBottom="@dimen/feedback_gap"><TextView android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:text="@string/feedback_limit" android:textColor="@color/feedback_secondary" android:textSize="@dimen/feedback_count"/><TextView android:id="@+id/feedback_count" android:layout_width="wrap_content" android:layout_height="wrap_content" android:text="@string/feedback_count" android:textColor="@color/feedback_secondary" android:textSize="@dimen/feedback_count"/></LinearLayout></LinearLayout></LinearLayout><LinearLayout {base} android:paddingLeft="@dimen/feedback_{"pad_inset" if pad else "action_inset"}" android:paddingRight="@dimen/feedback_{"pad_inset" if pad else "action_inset"}" android:paddingTop="@dimen/feedback_{"large_gap" if pad else "action_gap"}" android:paddingBottom="@dimen/feedback_{"action_gap" if pad else "bottom"}"><Button android:id="@+id/feedback_submit" android:layout_width="match_parent" android:layout_height="@dimen/feedback_button_height" android:text="@string/feedback_submit" android:textSize="@dimen/feedback_button" android:textStyle="bold" android:textAllCaps="false"/></LinearLayout></LinearLayout>'
 put(f"android/res/{folder}/{entry}_content.xml",content)
close_path=re.search(r'<path[^>]* d="([^"]+)"',read("icons/figma/ic_close_outline.svg"))[1]
put("android/res/drawable/feedback_close.xml",f'<vector {ns} android:width="26dp" android:height="26dp" android:viewportWidth="24" android:viewportHeight="24"><path android:fillColor="@color/feedback_text" android:pathData="{close_path}"/></vector>')
java=read("scripts/search-feedback-delivery/SearchFeedbackDialog.java").replace("/* REASONS */",",".join(json.dumps(r,ensure_ascii=False) for r in reasons))
put("android/java/com/lenovo/delivery/searchfeedback/SearchFeedbackDialog.java",java)
put("android/AndroidManifest.xml",f'<manifest {ns}><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>')
put("android/build.gradle",'plugins { id "com.android.library" version "8.7.3" }\nandroid { namespace "com.lenovo.delivery.searchfeedback"; compileSdk 35; defaultConfig { minSdk 23 }; compileOptions { sourceCompatibility JavaVersion.VERSION_1_8; targetCompatibility JavaVersion.VERSION_1_8 }; sourceSets { main { manifest.srcFile "AndroidManifest.xml"; res.srcDirs = ["res"]; java.srcDirs = ["java"] } } }\n')
put("android/settings.gradle",'pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name="search-feedback"\n')

for folder in ['layout','layout-sw600dp','layout-sw600dp-land']:
 put(f'android/res/{folder}/lenovo_list_section_title_bar.xml',f'<FrameLayout {ns} android:id="@+id/delivery_title_slot" android:layout_width="match_parent" android:layout_height="wrap_content"/>')
