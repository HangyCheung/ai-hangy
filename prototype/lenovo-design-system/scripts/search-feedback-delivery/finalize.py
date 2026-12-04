import os
from pathlib import Path
import json,re,hashlib,zipfile,subprocess,shutil
root=Path(__file__).resolve().parents[2];repo=root.parents[1]
code="v2_search_feedback";name="V2-搜索反馈";version="1.0.0"
out=Path(os.environ.get("SEARCH_FEEDBACK_OUT",str(repo/"output/search-feedback-delivery"/code)))
def put(p,s):
 f=out/p;f.parent.mkdir(parents=True,exist_ok=True);f.write_text(s)
def md(p,title,s):put(p,f"# {title}\n\ngroup_type_code: {code}\ngroup_type_name: {name}\n\n{s}\n")
def dump(p,s):put(p,json.dumps(s,ensure_ascii=False,indent=2)+"\n")
def sha(b):return hashlib.sha256(b).hexdigest()
for f in ["assets.json","demo-source.css","demo-entry.jsx"]:
 if (out/f).exists():(out/f).unlink()
md("README.md","搜索反馈完整交付",'版本 1.0.0。解压后直接打开 demo/index.html；也可打开 phone.html、pad-portrait.html、pad-landscape.html。支持三画板平铺、深浅模式、关闭与重新打开。所有脚本、字体、图标、键盘图片已内嵌，无网络请求。键盘为演示图片，输入使用真实 textarea。\n\n包含且仅包含搜索反馈：反馈标题、关闭、五项原因单选、补充说明、200字计数及提交。初始无原因；无需必填，沿用当前原型。超过200个Unicode码点时计数变红、提交禁用，回到200以内恢复。\n\nAndroid：导入 android 资源和 Java，调用 SearchFeedbackDialog.show(activity, dark, callback)。onSubmit(reason, comment) 交给宿主请求接口；onClose() 表示关闭。本包不包含服务端接口。Android用真实IME，不把Demo键盘图片带入原生布局。\n\n编译与浏览器检查记录见 docs/NATIVE_VALIDATION.json 和 docs/VISUAL_ACCEPTANCE.md；未构建AAR，未进行Android设备视觉验收。')
md("ADAPTATION_RULES.md","适配规则",'Phone 360×800dp，全宽底部覆层，在键盘上沿。Pad竖800×1280dp、横1280×800dp，弹窗宽480dp，在键盘以上可用区域居中。Phone字段216dp；Pad字段160dp。Phone内距14dp，Pad30dp；原因自动换行、间距12dp；关闭40dp、图标26dp、按钮高48dp。字段圆角r/l1，面板r/l2。所有颜色、字体和尺寸见tokens/。\n\nDemo键盘高度Phone294、Pad竖435、横249dp，来自SEARCH_KEYBOARD。Android使用adjustResize和真实IME；系统状态栏与手势区由宿主管理。无横滑、无露边。')
md("docs/IMPLEMENTATION.md","实现与状态",'Demo直接构建src/popup-preview.jsx中的PopupPreview与SEARCH_FEEDBACK_POPUP，按钮直接取ButtonSpecimen；使用该模块实际依赖的样式、关闭图标和键盘资源。不复制其它弹窗案例。\n\n原因单选，点新项替换旧项，再点当前项保持选中。补充反馈打开即聚焦；计数按Array.from(text).length（Android Character.codePointCount），200合法、201禁用。提交关闭表单，工具栏提示模拟提交成功，无外网提交。关闭图标、遮罩和Escape可关闭；重新打开清空选择和输入。\n\nAndroid回调将reason和comment分开传入，不拼接、不发送网络。宿主应负责请求结果、失败重试和业务埋点。')
md("docs/REFERENCES.md","来源",'设计来源：Figma文件JakQ1Sd8r5p7GmDxsX2CyR，节点6777:180395。实现来源src/popup-preview.jsx、src/popup-preview.css、src/main.jsx、src/shell-components.css、src/device-preview.css、src/layout-rules.js、generated/tokens.css。业务规则见05-docs/search-page-rule.md §5及AGENTS.md §8。未扩展为满意度调查或NPS。')
md("docs/XML_RESTORATION.md","XML还原",'入口android/res/layout/lenovo_v2_search_feedback.xml，include lenovo_list_section_title_bar与lenovo_v2_search_feedback_content。layout-sw600dp和layout-sw600dp-land保留Pad独立布局；values-night提供深色资源，values-sw600dp声明Pad。\n\n导入android/为Android Library（API23+，compileSdk35，AGP8.7.3，Java8）。SearchFeedbackDialog.java绑定单选原因、计数、超限禁用、关闭与提交，IME自动弹出。示例：SearchFeedbackDialog.show(activity, false, new SearchFeedbackDialog.Callback(){ public void onSubmit(String reason,String comment){ /* 宿主业务 */ } public void onClose(){} });\n\n颜色与尺寸别名可通过tokens/token-map.json映射回项目design token。Android字体沿用系统sans-serif；与Demo内嵌HYQiHei字形可能不同，设备视觉需接入方验收。构建环境可以用DOWNLOAD_AAPT2、DOWNLOAD_ANDROID_JAR、DOWNLOAD_JAVA_HOME指定。')
md("docs/GLOBAL_CARD_RULE.md","全局规则适用性",'搜索反馈无横向卡组，卡宽取整与露边规则不适用。来源05-docs/global-horizontal-card-rule.md。')
md("docs/VISUAL_ACCEPTANCE.md","验收记录",'浏览器：已对解包同源HTML经本地静态HTTP验证Phone浅色、Pad横竖屏深色；Pad宽480dp。关闭图标与键盘图片加载成功。已验证自动聚焦、五项原因单选、201字禁用、200个Emoji允许提交、模拟提交关闭、关闭与重新打开。\n\nDemo为内嵌经典脚本与样式，无模块加载或外链，CSP禁止外网。file协议离线检查见本轮OFFLINE_VALIDATION.json；未记录通过前不视为已验收。原生资源编译链接与Java编译通过，详见NATIVE_VALIDATION.json。Android设备视觉、真实IME适配及服务端提交尚未验收；未构建AAR。')
md("CHANGELOG.md","变更记录",'1.0.0：独立导出当前搜索反馈模块；包含可离线预览Demo、Phone/Pad XML、Java接入器、关闭图标、token映射与验收记录。')
source=["src/popup-preview.jsx","src/popup-preview.css","src/main.jsx","src/shell-components.css","src/device-preview.css","src/layout-rules.js","generated/tokens.css","scripts/build-search-feedback-delivery.mjs",*[str(f.relative_to(root)) for f in (root/"scripts/search-feedback-delivery").glob("*") if f.is_file()]]
dump("spec.json",{"group_type_code":code,"group_type_name":name,"version":version,"sourceCommit":subprocess.check_output(["git","rev-parse","HEAD"],cwd=repo,text=True).strip(),"sourceMode":"working-tree","sourceFingerprints":{f:sha((root/f).read_bytes()) for f in source},"androidLayout":"android/res/layout/lenovo_"+code+".xml","layoutDependencies":["lenovo_list_section_title_bar","lenovo_"+code+"_content"],"dependencies":{"minSdk":23,"compileSdk":35,"java":8,"agp":"8.7.3"},"figmaNode":"6777:180395","variants":[{"frame":"phone","board":[360,800],"width":"fill","keyboardHeight":294},{"frame":"pad-portrait","board":[800,1280],"width":480,"keyboardHeight":435},{"frame":"pad-landscape","board":[1280,800],"width":480,"keyboardHeight":249}],"themes":["light","dark"],"rules":{"reasons":"single; initially none; optional","textLimit":200,"count":"Unicode code points","submit":"disabled only over limit; host owns networking","keyboard":"automatic focus, real IME in native; bitmap in demo","close":"button,backdrop,Escape/Android back","reopen":"clear data"}})
for f in (out/"demo").glob("*.html"):
 s=f.read_text();js=re.search(r"<script>([\s\S]*?)</script>",s)[1];check=out/"check.js";check.write_text(js);subprocess.run(["node","--check",str(check)],check=True);check.unlink()
 assert not re.search(r"<(?:script|link)[^>]*(?:src|href)=",s)
 assert not re.search(r"url\([\"']?/(?!/)",s)
for f in out.rglob("*"):
 if f.is_file() and f.suffix in [".html",".xml",".java",".json",".md"]:
  assert set(re.findall(r"\bv2_[a-z0-9_]+",f.read_text()))<={code,code+"_content"},f
inventory=[{"path":str(f.relative_to(out)),"bytes":f.stat().st_size,"sha256":sha(f.read_bytes())} for f in sorted(out.rglob("*")) if f.is_file() and f.name!="DELIVERY_MANIFEST.json"]
dump("DELIVERY_MANIFEST.json",{"group_type_code":code,"group_type_name":name,"version":version,"files":inventory+[{"path":"DELIVERY_MANIFEST.json","sha256":None,"note":"self-reference"}]})
archive=out.parent/(code+".zip")
with zipfile.ZipFile(archive,"w",zipfile.ZIP_DEFLATED) as z:
 for f in sorted(out.rglob("*")):
  if f.is_file():z.write(f,code+"/"+str(f.relative_to(out)))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for row in inventory:assert sha(z.read(code+"/"+row["path"]))==row["sha256"]
subprocess.run(["unzip","-tq",str(archive)],check=True)
(out.parent/"SHA256SUMS.txt").write_text(sha(archive.read_bytes())+"  "+archive.name+"\n")
print(archive)
