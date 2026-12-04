from pathlib import Path
import sys,json,hashlib,shutil,re,xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[2];out=Path(sys.argv[1]);repo=root.parents[1]
code='v2_search_empty_feedback';name='V2-搜索缺省反馈';ns='xmlns:android="http://schemas.android.com/apk/res/android"'
def put(p,s):
 if p.startswith('android/res/'):
  for k in globals().get('dims',[])+globals().get('colors',[]):
   s=s.replace('name="'+k+'"','name="empty_'+k+'"').replace('@dimen/'+k+'"','@dimen/empty_'+k+'"').replace('@color/'+k+'"','@color/empty_'+k+'"')
 f=out/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)
def dump(p,v):put(p,json.dumps(v,ensure_ascii=False,indent=2)+'\n')
nodes={n.get('name'):n for n in ET.parse(root/'generated/android/code.xml').getroot()}
dims=['size_20','size_14','size_button_14','h_m2','h_l1','g_list_item_2','p_button_m2','mw_button_m3','r_full','spacing_screen_margin_phone']
put('android/res/values/dimens.xml','<resources>'+''.join(ET.tostring(nodes[k],encoding='unicode') for k in dims)+'<dimen name="empty_copy_width">300dp</dimen></resources>')
colors=['ui_basic_bg_base_1','ui_basic_text_1','ui_basic_text_2','ui_basic_text_3','ui_basic_fill_element_2']
for folder in ['values','values-night']:
 col={n.get('name'):n for n in ET.parse(root/f'generated/android/base-colors/{folder}/colors.xml').getroot()}
 put(f'android/res/{folder}/colors.xml','<resources>'+''.join(ET.tostring(col[k],encoding='unicode') for k in colors)+'</resources>')
put('android/res/values/strings.xml','''<resources><string name="empty_title">未找到</string><string name="empty_normal">与“%1$s”相关的结果</string><string name="empty_hint">试试其他关键词</string><string name="empty_maintenance">“%1$s”由于开发者原因，已暂停维护</string><string name="empty_sensitive">变号软件很危险，让他们先回火星呆一下！</string><string name="empty_feedback_action">去反馈</string><string name="empty_font_family">HYQiHei</string><integer name="empty_title_weight">600</integer><integer name="empty_body_weight">400</integer></resources>''')
put('android/res/drawable/empty_feedback_button.xml',f'<shape {ns}><solid android:color="@color/ui_basic_fill_element_2"/><corners android:radius="@dimen/r_full"/></shape>')
comment=f'''<!-- group_type_code: {code} | group_type_name: {name}
模块: 搜索缺省反馈 | 关键词: 搜索 未找到 缺省 暂停维护 敏感应用
标题: 未找到; 卡片: 无卡片底; 尺寸: 文案300dp; 按钮Button black M; 适配: Phone/Pad横竖屏; 露边: 不适用
Figma: JakQ1Sd8r5p7GmDxsX2CyR 6732:172329; 文案按本轮确认覆盖
维护: scripts/build-search-empty-delivery.mjs 与 search-empty-delivery/
入口: lenovo_{code}.xml; 内容: lenovo_{code}_content.xml; XML还原: docs/XML_RESTORATION.md -->'''
content=f'''<LinearLayout {ns} android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical" android:gravity="center" android:paddingLeft="@dimen/spacing_screen_margin_phone" android:paddingRight="@dimen/spacing_screen_margin_phone" android:paddingBottom="@dimen/h_l1">
<LinearLayout android:layout_width="@dimen/empty_copy_width" android:layout_height="wrap_content" android:orientation="vertical">
<TextView android:layout_width="match_parent" android:layout_height="wrap_content" android:text="@string/empty_title" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_20" android:fontFamily="@string/empty_font_family" android:gravity="center"/>
<TextView android:id="@+id/empty_description" android:layout_width="match_parent" android:layout_height="wrap_content" android:layout_marginTop="@dimen/g_list_item_2" android:text="@string/empty_hint" android:textColor="@color/ui_basic_text_3" android:textSize="@dimen/size_14" android:fontFamily="@string/empty_font_family" android:gravity="center"/>
</LinearLayout><Button android:id="@+id/empty_feedback_action" android:layout_width="wrap_content" android:layout_height="@dimen/h_m2" android:minHeight="@dimen/h_m2" android:minWidth="@dimen/mw_button_m3" android:layout_marginTop="@dimen/size_20" android:paddingLeft="@dimen/p_button_m2" android:paddingRight="@dimen/p_button_m2" android:paddingTop="0dp" android:paddingBottom="0dp" android:background="@drawable/empty_feedback_button" android:text="@string/empty_feedback_action" android:textSize="@dimen/size_button_14" android:textColor="@color/ui_basic_text_1" android:fontFamily="@string/empty_font_family" android:textAllCaps="false"/></LinearLayout>'''
for folder in ['layout','layout-sw600dp','layout-sw600dp-land']:
 put(f'android/res/{folder}/lenovo_{code}.xml',comment+f'<LinearLayout {ns} android:layout_width="match_parent" android:layout_height="match_parent" android:orientation="vertical"><include layout="@layout/lenovo_list_section_title_bar"/><include layout="@layout/lenovo_{code}_content"/></LinearLayout>')
 put(f'android/res/{folder}/lenovo_{code}_content.xml',content)
 put(f'android/res/{folder}/lenovo_list_section_title_bar.xml',f'<FrameLayout {ns} android:id="@+id/delivery_title_slot" android:layout_width="match_parent" android:layout_height="wrap_content"/>')
put('android/java/com/lenovo/delivery/searchempty/SearchEmptyFeedback.java','''package com.lenovo.delivery.searchempty;
import android.content.Context;
import android.graphics.Typeface;
import android.os.Build;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.TextView;
public final class SearchEmptyFeedback {
 public enum Type { EMPTY, MAINTENANCE, SENSITIVE }
 public interface Host { void onFeedback(Type type, String query); }
 public static View create(Context c, ViewGroup parent, Type type, String query, String legacyResolvedAppName, Host host) {
  View view=LayoutInflater.from(c).inflate(R.layout.lenovo_v2_search_empty_feedback,parent,false);
  String description=type==Type.MAINTENANCE?c.getString(R.string.empty_maintenance,legacyResolvedAppName):type==Type.SENSITIVE?c.getString(R.string.empty_sensitive):query==null||query.isEmpty()?c.getString(R.string.empty_hint):c.getString(R.string.empty_normal,query);
  ((TextView)view.findViewById(R.id.empty_description)).setText(description);
  styleFonts(view,c);
  view.findViewById(R.id.empty_feedback_action).setOnClickListener(v->{if(host!=null)host.onFeedback(type,query);});
  return view;
 }
 private static void styleFonts(View view,Context c) {
  if(view instanceof TextView){TextView text=(TextView)view;int weight=c.getResources().getInteger(text.getText().toString().equals(c.getString(R.string.empty_title))?R.integer.empty_title_weight:R.integer.empty_body_weight);Typeface family=Typeface.create(c.getString(R.string.empty_font_family),Typeface.NORMAL);text.setTypeface(Build.VERSION.SDK_INT>=28?Typeface.create(family,weight,false):Typeface.create(family,weight>400?Typeface.BOLD:Typeface.NORMAL));}
  if(view instanceof ViewGroup){ViewGroup group=(ViewGroup)view;for(int i=0;i<group.getChildCount();i++)styleFonts(group.getChildAt(i),c);}
 }
}
''')
put('android/AndroidManifest.xml',f'<manifest {ns}><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>')
put('android/build.gradle','plugins { id "com.android.library" version "8.7.3" }\nandroid { namespace "com.lenovo.delivery.searchempty"; compileSdk 35; defaultConfig { minSdk 23 }; compileOptions { sourceCompatibility JavaVersion.VERSION_1_8; targetCompatibility JavaVersion.VERSION_1_8 }; sourceSets { main { manifest.srcFile "AndroidManifest.xml"; res.srcDirs = ["res"]; java.srcDirs = ["java"] } } }\n')
put('android/settings.gradle','pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name="search-empty-feedback"\n')
put('tokens/tokens.css',(root/'generated/tokens.css').read_text())
dump('tokens/token-map.json',{'dimensions':{k:'@dimen/empty_'+k for k in dims},'colors':{k:'@color/empty_'+k for k in colors},'copyWidth':'SEARCH_RESULT_EMPTY_WIDTH=300; Figma6732:172329','fontFamily':'Type.Title3.Bold / Type.Subtitle3.Regular / Type.Button2.Regular: HYQiHei','fontWeights':{'title':600,'descriptionAndButton':400}})
def doc(file,title,body):put(file,f'# {title}\n\n版本：1.0.0 · 2026-11-24\n\ngroup_type_code: {code}\ngroup_type_name: {name}\n\n'+body+'\n')
rules='''包含普通未找到、暂停维护、敏感应用三态，均显示“未找到”和“去反馈”。普通说明为与“当前query”相关的结果，空query为“试试其他关键词”；暂停维护为“XXX”由于开发者原因，已暂停维护；敏感说明为“变号软件很危险，让他们先回火星呆一下！”。接口返回类型决定正式状态，暂停维护名称沿用旧版逻辑，由宿主传入；预览仅用输入值演示。去反馈仅提供宿主回调，不包含弹窗、问题选项、输入表单或提交逻辑。'''
doc('README.md','搜索缺省反馈交付',rules+'\n\n打开demo/index.html平铺三画板，或打开单画板HTML，支持深浅色和Chip三态切换。所有脚本、字体和样式内嵌。Android XML/Java为可编译接入参考，真实设备视觉与系统字体需宿主验收。')
doc('ADAPTATION_RULES.md','适配规则','Phone360×800、Pad竖800×1280、Pad横1280×800；文案宽300dp，容器左右取screen_margin_phone，标题20sp/600、说明14sp/400；说明间距g_list_item_2，按钮间距size_20。按钮black M，32dp高、66dp最小宽。内容占满宿主剩余区域，底部保留h_l1。没有应用列表、素材轮播或卡片露边。')
doc('docs/IMPLEMENTATION.md','实现说明',rules+'\n\nDemo从当前AppRows提取缺省分支，复用ButtonSpecimen、ShellChipsTabM及同源CSS；无键盘和反馈表单。原生SearchEmptyFeedback.create(context,parent,type,query,legacyResolvedAppName,host)返回未挂载View；宿主添加到原搜索结果内容槽，负责接口类型映射、主题和反馈入口。原生HYQiHei需宿主提供，系统缺少时回退系统字体；此项不视为视觉验收通过。')
doc('docs/REFERENCES.md','来源','Figma https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR?node-id=6732-172329\n\n文案以2026-11-24用户确认为准；源代码指纹见spec.json。')
doc('docs/XML_RESTORATION.md','XML还原','入口include通用标题插槽与本模块content，两层结构。标题插槽为空，不包含搜索顶栏；内容内标题“未找到”属于EmptyState。Phone / Pad横竖屏分别放layout / layout-sw600dp / layout-sw600dp-land。颜色有values-night，尺寸、圆角、字体资源见tokens/token-map.json。按钮调用宿主回调，不内嵌其他组件包。')
doc('docs/GLOBAL_CARD_RULE.md','横向卡片规则','本模块无横向卡片，不适用宽度与露边公式；无数据不能伪造推荐卡。全局来源05-docs/global-horizontal-card-rule.md。')
doc('docs/VISUAL_ACCEPTANCE.md','验证边界','语法、AAPT2资源编译/链接、缺失引用和Java编译见NATIVE_VALIDATION.json；浏览器三端深浅色三态见OFFLINE_VALIDATION.json。file://直接打开受浏览器安全策略限制，未实测；自包含静态检查和HTTP功能检查分别记录。Android真机视觉、宿主字体和真实反馈接口未验收，不能用编译通过替代。')
doc('CHANGELOG.md','更新记录','1.0.0：独立输出三个缺省反馈状态；排除去反馈表单；底部复用ADX同款Chip控件。')
sources=['src/device-preview.jsx','src/device-preview.css','src/empty-state-copy.css','src/main.jsx','src/shell-components.jsx','src/shell-components.css','generated/tokens.css','scripts/build-search-empty-delivery.mjs','scripts/search-empty-delivery/demo.jsx','scripts/search-empty-delivery/package.py']
dump('spec.json',{'group_type_code':code,'group_type_name':name,'version':'1.0.0','androidLayout':f'android/res/layout/lenovo_{code}.xml','layoutDependencies':['lenovo_list_section_title_bar',f'lenovo_{code}_content'],'variants':{'states':['empty','maintenance','sensitive'],'frames':[[360,800],[800,1280],[1280,800]],'themes':['light','dark'],'copyWidth':300,'button':{'height':32,'minWidth':66}},'rules':{'backendResultType':True,'legacyApplicationName':'unchanged; host provided','feedbackFormIncluded':False},'dependencies':{'minSdk':23,'compileSdk':35,'java':8,'agp':'8.7.3','nativeFont':'host supplies HYQiHei'},'sourceFingerprints':{f:hashlib.sha256((root/f).read_bytes()).hexdigest() for f in sources}})
