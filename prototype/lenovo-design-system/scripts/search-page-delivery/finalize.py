from pathlib import Path
import json,re,hashlib,subprocess,sys,zipfile,shutil
repo=Path(__file__).resolve().parents[4];root=repo/'prototype/lenovo-design-system';release=Path(sys.argv[1]).resolve()
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def write(p,s):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(s)
def dump(p,v):write(p,json.dumps(v,ensure_ascii=False,indent=2)+'\n')
common='''## 使用与验证边界

解压后可直接打开 demo/index.html（三画板平铺），也可打开 phone.html、pad-portrait.html、pad-landscape.html。脚本、样式、字体、图片均已内嵌；无需开发服务器或外网。语音仅展示入口；安装、应用详情、下载、频道切换和反馈均通过宿主回调接入，不在本包内请求业务接口。

XML 语法、AAPT2 编译/链接及随包 Java 代码编译结果见 NATIVE_VALIDATION.json。离线静态闭合与浏览器运行记录见 OFFLINE_VALIDATION.json。浏览器安全策略禁止 file 协议，file:// 直接打开未实测；本地 HTTP 功能检查不替代该项。未运行 Android 设备视觉验收、真实 IME 验收或 Gradle AAR 构建，不把资源编译通过写成视觉验收通过。
'''
for code,name in ([('v2_search_page','V2-搜索页面')] if '--page-only' in sys.argv else [('v2_search_page','V2-搜索页面'),('v2_search_feedback','V2-搜索反馈')]):
 p=release/code;version='1.1.0';date='2026-11-25' if code.endswith('page') else '2026-11-24';docs=p/'docs';docs.mkdir(exist_ok=True)
 def md(file,title,body):
  if '--page-only' in sys.argv:
   body=body.replace('在 onFeedback(query,type) 中调用配套搜索反馈组件的 SearchFeedbackDialog.show(...)；反馈与页面分包，不内嵌第二份表单。','onFeedback(query,type) 交给宿主既有反馈入口；本轮交付不包含反馈表单。').replace('两包的 lenovo_list_section_title_bar.xml 是字节一致的标题插槽，具体业务header由各自绑定器放入','搜索页面与缺省反馈包的 lenovo_list_section_title_bar.xml 是字节一致的标题插槽，具体业务header由各自绑定器放入')
  write(p/file,f'# {title}\n\n版本：{version} · {date}\n\ngroup_type_code: {code}\ngroup_type_name: {name}\n\n'+body+'\n')
 sourcefiles=['src/device-preview.jsx','src/screens/index.js','src/shell-components.jsx','src/shell-components.css','src/device-preview.css','src/main.jsx','src/component-registry.js','src/layout-rules.js','generated/tokens.css'] if code.endswith('page') else ['src/popup-preview.jsx','src/popup-preview.css','src/scrollbar-textarea.jsx','src/scrollbar-activity.js','src/main.jsx','src/layout-rules.js','generated/tokens.css']
 sourcefiles+=[str(f.relative_to(root)) for f in (root/'scripts/search-page-delivery' if code.endswith('page') else root/'scripts/search-feedback-delivery').glob('*') if f.is_file()]
 sourcefiles+=['scripts/build-search-current-delivery.mjs' if code.endswith('page') else 'scripts/build-search-feedback-delivery.mjs']
 fingerprints={f:sha(root/f) for f in sourcefiles};fingerprints['spec/search-page-spec.md']=sha(repo/'spec/search-page-spec.md')
 if code.endswith('page'):
  rules='''本包覆盖来源搜索入口、搜索前、搜索中、搜索结果及九个预览状态。搜索前和搜索中为输入框 + 语音/搜索 + 最右关闭；无左侧返回，无方案切换控件。语音26dp、按钮40dp；输入态和结果页框内均无左侧搜索图标，保留清空。Pad 横屏浮窗保留来源频道菜单或标题。结果页左侧显示「搜索结果」。入口和结果页搜索框均为 344dp，浮窗输入框为 288dp，左侧均与 400dp 浮窗对齐。结果页右侧关闭按钮为 40dp，距搜索框 16dp。

缺省类型由接口结果决定，不按关键词硬编码。暂停维护名称由宿主沿用旧版逻辑传入；说明为“XXX”由于开发者原因，已暂停维护；敏感说明为“变号软件很危险，让他们先回火星呆一下！”。三态均保留去反馈。
'''
  md('README.md','搜索页面交付',rules+common+'\n先读 docs/IMPLEMENTATION.md 与 docs/HOST_INTEGRATION.md；原生入口 android/res/layout/lenovo_v2_search_page.xml。内容列表页面实例没有作为独立卡片组重新交付。')
  md('ADAPTATION_RULES.md','页面适配',rules+'\nPhone360×800、Pad竖800×1280、横1280×800；结果行1/2/3列，图标50dp、行高80dp，结果区顶部外距0，左右4/18dp。截图纯图5张，组合1封面+5截图；Pad不展示截图。屏幕状态栏、系统手势条和底部导航由宿主管理，不含在Demo/原生页面中。原生IME由宿主传入遮挡尺寸；滚动末尾保留h_l1（48dp）。\n\n横向卡片与素材宽度按GLOBAL_CARD_RULE.md取整；内容不足不拉伸，无数据整段隐藏。')
  md('docs/IMPLEMENTATION.md','实现说明',rules+'\nDemo直接引用当前DeviceScreen、SearchSuggest、HotSearch、AppRows和壳层组件，构建时裁除无关内容带和全局壳层；搜索前后业务状态由独立Demo宿主管理。所有图片经本地内嵌，不依赖Apple/Figma临时链接。应用数据为项目既有官方素材池样例。\n\nAndroid的SearchPage.java是原生资源接入实现，Host接口提供提交、关闭、应用、安装、秒玩、预约、下载、频道和反馈回调。showResults(query,type,legacyResolvedAppName)只消费宿主返回结果，不自行判敏感或解析旧版应用名。setScreenshotMode与setAdxMode独立保存选择；默认SCREENSHOTS为PORTRAIT，ADX为NONE。\n\nNative参考实现已编译；真实接口、原商店字体及系统IME适配需宿主接入。Android各卡片的像素级对照尚待设备视觉验收，以本包HTML同源Demo及SEARCH_PAGE_SPEC.md为设计参考。')
  md('docs/HOST_INTEGRATION.md','宿主接入','''1. 将 android 作为 Library 导入，minSdk23、compileSdk35、Java8、AGP8.7.3。使用 SearchPage(context,parent,host)，把 view() 加入宿主容器。
2. setData(applicationList,gameList) 提供旧版既有数据字段；sample(context,false/true) 只用于联调样例。
3. open() 开始搜索；showEntry() 展示来源搜索入口。onSubmit(query) 请求原有接口，再用 showResults(query, ResultType, legacyResolvedAppName) 回填。应用名称从旧版链路取得，不新增回退。
4. 后端类型映射到 EMPTY、MAINTENANCE、SENSITIVE；其他结果样式按接口数据设置，不用搜索词命中逻辑。
5. 在 onFeedback(query,type) 中调用配套搜索反馈组件的 SearchFeedbackDialog.show(...)；反馈与页面分包，不内嵌第二份表单。
6. 宿主从 WindowInsets 取得IME/导航遮挡，调用 setBottomInset(pixels)。宿主管理状态栏、导航、关闭页面栈、成功/失败Toast与网络请求。
7. 两包的 lenovo_list_section_title_bar.xml 是字节一致的标题插槽，具体业务header由各自绑定器放入；联合导入校验见 COMBINED_NATIVE_VALIDATION.json。

示例：
```java
SearchPage page = new SearchPage(context, parent, callbacks);
parent.addView(page.view());
page.setData(SearchPage.sample(context, false), SearchPage.sample(context, true));
page.open();
// 请求完成后；name 参数来自原商店名称解析链路。
page.showResults(query, SearchPage.ResultType.MAINTENANCE, name);
```
''')
  md('docs/XML_RESTORATION.md','XML还原','入口lenovo_v2_search_page.xml include lenovo_list_section_title_bar与lenovo_v2_search_page_content。通用标题插槽复用两包同名资源，SearchPage绑定器装配lenovo_search_page_header。layout-sw600dp、layout-sw600dp-land以及values限定符表达三档；不在宿主复制业务行。\n\nres/drawable含SearchField浮层、普通/绿色按钮与语音/搜索/关闭/清空Vector；assets/search含真实应用图标、三类媒体与Banner。tokens/token-map.json映射回基础变量；搜索浮窗400dp为既有页面几何常量，其余来自token及其派生公式。所有引用经AAPT2链接。')
  spec={'group_type_code':code,'group_type_name':name,'version':version,'releaseDate':date,'androidLayout':'android/res/layout/lenovo_v2_search_page.xml','layoutDependencies':['lenovo_list_section_title_bar','lenovo_search_page_header','lenovo_v2_search_page_content'],'dependencies':{'minSdk':23,'compileSdk':35,'java':8,'agp':'8.7.3','externalModule':'host feedback callback; feedback form excluded'},'variants':{'frames':[[360,800],[800,1280],[1280,800]],'resultColumns':[1,2,3],'voiceIcon':26,'floatingButton':40,'landscape':{'entry':352,'input':304,'float':400,'result':352,'resultTitle':'搜索结果','actionGap':8,'sameStart':True},'results':['default','screenshots','games','adx','download-recommendation','banner','empty-feedback','empty-feedback-maintenance','empty-feedback-sensitive'],'screenshotCounts':{'image':5,'video':6},'themes':['light','dark']},'rules':{'backendControlsEmptyType':True,'legacyApplicationName':'unchanged; supplied by host','feedbackButton':'all three empty types','voice':'display only'},'sourceFingerprints':fingerprints}
  # Search page spec only; no unrelated popup rules or XML.
  shutil.copyfile(repo/'spec/search-page-spec.md',docs/'SEARCH_PAGE_SPEC.md')
 else:
  spec=json.loads((p/'spec.json').read_text());spec.update(version=version,releaseDate='2026-11-24',sourceFingerprints=fingerprints)
  md('README.md','搜索反馈交付','独立的搜索反馈组件；普通未找到、暂停维护、敏感应用都通过同一“去反馈”入口调用本组件。五个原因单选，200个Unicode码点上限，空白可提交，超限禁用；打开自动聚焦及弹出键盘。\n\n原生调用 SearchFeedbackDialog.show(activity,dark,callback)。callback只通知宿主；由宿主发送业务请求、处理成功关闭与失败保留内容。原型Demo只模拟提交，不请求外网。'+common)
  # Keep the existing module-specific docs while removing historical validation claims.
  md('docs/IMPLEMENTATION.md','反馈实现','使用当前PopupPreview与SEARCH_FEEDBACK_POPUP同源组件构建离线Demo；Android绑定器提供真实IME、五项原因单选、Unicode计数与提交回调。关闭重开重置表单。\n\n本包不含满意度调查、NPS或其他弹窗。Phone输入区216dp，Pad160dp；Pad480dp居中。Phone超高规则沿用当前组件Spec；宿主接入后需验收IME避让和小屏可视区。真实提交回调尚未接网络，失败保留内容/重试由宿主实现。')
  md('docs/XML_RESTORATION.md','反馈XML还原','入口lenovo_v2_search_feedback.xml include lenovo_list_section_title_bar与lenovo_v2_search_feedback_content。前者为两包共用的标题插槽，绑定器向其装配lenovo_search_feedback_header。layout-sw600dp与-land独立表达Pad布局。\n\nSearchFeedbackDialog.java绑定单选、200字计数、提交与关闭。真实IME通过adjustResize避让，系统壳层归宿主；资源别名见tokens/token-map.json。')
  md('docs/HOST_INTEGRATION.md','反馈接入','从搜索页面的onFeedback回调调用SearchFeedbackDialog.show(activity,dark,callback)。onSubmit(reason,comment)通知宿主提交；onClose()表示主动关闭。原因、文本、来源搜索词与接口返回类型分别传递给原有业务，原名称取值不变。\n\n本包回调演示会关闭表单；正式产品成功/失败行为按已确认弹窗Spec接入，不把表单关闭当作成功响应。两包共用的标题插槽资源字节一致，其余资源前缀隔离。')
 spec.update(sourceCommit=subprocess.check_output(['git','rev-parse','HEAD'],cwd=repo,text=True).strip(),sourceMode='working-tree',validation={'native':'docs/NATIVE_VALIDATION.json','offline':'docs/OFFLINE_VALIDATION.json','combined':'docs/COMBINED_NATIVE_VALIDATION.json'})
 dump(p/'spec.json',spec)
 md('docs/REFERENCES.md','设计来源','Figma: https://www.figma.com/design/JakQ1Sd8r5p7GmDxsX2CyR\n\n语音7426:126035；搜索结果186:11056；缺省反馈6732:172329；搜索反馈6777:180395。来源代码与文件指纹见spec.json.sourceFingerprints；使用当前工作区文件，不把HEAD当作未提交改动的内容指纹。')
 rule=(repo/'05-docs/global-horizontal-card-rule.md').read_text();rule=re.sub(r'\b(?:v2_|minigame_)[a-z0-9_]+','（宿主卡型标识）',rule)
 md('docs/GLOBAL_CARD_RULE.md','横向卡片规则',rule if code.endswith('page') else '本反馈组件没有横向卡片组，宽度/露边规则不适用。全局规则来源05-docs/global-horizontal-card-rule.md。')
 md('docs/VISUAL_ACCEPTANCE.md','验收状态',common+'\n本轮范围仅搜索页面与搜索反馈；不作全站回归。浏览器逐项结果、直接file协议限制以及原生未验收项必须与随包JSON一致。')
 md('CHANGELOG.md','变更记录',f'{version} / {date}：Pad 横屏结果页补齐左侧标题，搜索框与入口共用宽度和间距。' if code.endswith('page') else f'{version} / {date}：更新独立搜索反馈表单。')
 # All declarations are local or embedded; runtime/functionality record is a separate artifact.
 htmls=list((p/'demo').glob('*.html'));static=[]
 for h in htmls:
  s=h.read_text();assert not re.search(r'<script[^>]+src=',s);assert not re.search(r'<link[^>]+href=["\'](?!data:)',s)
  assert not re.search(r'url\(["\']?(?:https?:|/(?!/))',s.split('<script>')[0]),h
  js=re.search(r'<script>([\s\S]*?)</script>',s)[1];check=release/'syntax-check.js';check.write_text(js);subprocess.run(['node','--check',str(check)],check=True);check.unlink()
  static.append({'file':str(h.relative_to(p)),'sha256':sha(h),'classicScript':True,'embeddedStylesFontsImages':True,'externalResourceTags':0})
 offline=p/'docs/OFFLINE_VALIDATION.json';report=json.loads(offline.read_text()) if offline.exists() else {};report.update(staticClosure='passed',fileProtocol={'status':'blocked_by_browser_security_policy','directOpenTested':False},html=static);dump(offline,report)
 inventory=[{'path':str(f.relative_to(p)),'bytes':f.stat().st_size,'sha256':sha(f)} for f in sorted(p.rglob('*')) if f.is_file() and f.name!='DELIVERY_MANIFEST.json']
 dump(p/'DELIVERY_MANIFEST.json',{'group_type_code':code,'group_type_name':name,'version':version,'files':inventory+[{'path':'DELIVERY_MANIFEST.json','sha256':None,'note':'self-reference excluded from content hash'}]})
 archive=release/(code+'.zip')
 with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
  for f in sorted(p.rglob('*')):
   if f.is_file():z.write(f,code+'/'+str(f.relative_to(p)))
 with zipfile.ZipFile(archive) as z:
  assert z.testzip() is None
  for row in inventory:assert hashlib.sha256(z.read(code+'/'+row['path'])).hexdigest()==row['sha256']
 subprocess.run(['unzip','-tq',str(archive)],check=True);print(archive,archive.stat().st_size,'bytes',len(inventory)+1,'files')
write(release/'SHA256SUMS.txt',''.join(sha(f)+'  '+f.name+'\n' for f in sorted(release.glob('*.zip'))))
if '--page-only' in sys.argv:
 write(release/'README.md','''# 搜索页面交付 · 2026-11-25

v2_search_page.zip 更新 Pad 横屏搜索结果顶栏。解压后可查看 docs/SEARCH_PAGE_SPEC.md、docs/HOST_INTEGRATION.md 和验收记录。SHA256SUMS.txt 可核验归档。
''')
else:
 write(release/'README.md','''# 搜索交付 · 2026-11-24

- v2_search_page.zip：搜索页面、三态与结果预览、Android资源及接入代码。
- v2_search_feedback.zip：独立搜索反馈表单。

每包先看README.md、docs/HOST_INTEGRATION.md、docs/VISUAL_ACCEPTANCE.md与spec.json。不要把编译通过当成Android设备视觉验收。file协议直开受工具安全策略阻止，当前保留该项未实测记录；静态自包含与本地HTTP运行分别记录。SHA256SUMS.txt可核验压缩包。
''')
