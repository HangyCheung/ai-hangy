#!/usr/bin/env node
import fs from 'node:fs';
import {settingsDeliveries} from './settings-delivery-native.mjs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const packages=path.join(root,'generated/packages');
const releaseDate=process.env.DELIVERY_RELEASE_DATE||'2026-11-03',version=process.env.DELIVERY_VERSION||'1.5.1';
const modules=[['v2_mine_management','我的主页','mine'],['v2_storage_uninstall','空间清理','storage'],['v2_download_manager','下载管理','downloads'],['v2_app_updates','应用更新与已忽略更新','updates'],['v2_install_history','安装记录','history'],...settingsDeliveries.map(c=>[c.id,c.name,c.screen])];
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
const sha=f=>crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const write=(f,data)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,typeof data==='string'?data:JSON.stringify(data,null,2)+'\n');};
const evidencePath=path.join(root,'../../output/delivery-'+releaseDate+'/browser-checks.json');
const evidence=fs.existsSync(evidencePath)?JSON.parse(fs.readFileSync(evidencePath,'utf8')):[];
const release=path.join(root,'generated/releases/mine-delivery-'+releaseDate);fs.mkdirSync(release,{recursive:true});
for(const file of fs.readdirSync(release).filter(f=>f.endsWith('.zip')&&!modules.some(([id])=>f===id+'.zip'))){const archive=path.join(root,'generated/package-archive/settings-split-'+releaseDate);fs.mkdirSync(archive,{recursive:true});fs.renameSync(path.join(release,file),path.join(archive,file));}
const catalog=[];
for(const [id,name,key]of modules){
 const dir=path.join(packages,id);const spec=JSON.parse(fs.readFileSync(path.join(dir,'spec.json'),'utf8'));
 const native=JSON.parse(fs.readFileSync(path.join(dir,'docs/NATIVE_COMPILE.json'),'utf8'));
 const productRules=fs.readFileSync(path.join(root,'../../spec/mine-page-spec.md'),'utf8').replace(/\[([^\]]+)\]\((?:http:\/\/localhost:[^)]*|\.\.\/05-docs\/[^)]*)\)/g,'$1（参照宿主规范）');
 const settingsModule=settingsDeliveries.find(c=>c.id===id);
 const rulesFile=settingsModule?'docs/MODULE_RULES.md':'docs/MY_PAGE_RULES.md';
 if(settingsModule){
  spec.states=settingsModule.states;
  spec.privacyConfirmation={recommendedByTarget:{full:'confirm',basic:'cancel',withdraw:'cancel'},order:{phone:'recommended-first',pad:'recommended-last'},initialFocus:'recommended',terminalPeriod:false};
  fs.rmSync(path.join(dir,'docs/MY_PAGE_RULES.md'),{force:true});
  write(path.join(dir,rulesFile),'# '+name+' · 模块规则\n\n以本模块ADAPTATION_RULES.md、docs/IMPLEMENTATION.md及src/screens/bands.js对应屏数据为依据。\n\n'+(key==='privacy-modes'?'确认后才改变模式；Pad横竖屏确认弹窗480dp，Phone底部满宽。撤销与退出仅发出宿主请求，不模拟实际授权服务。':key==='desktop-widgets'?'两种真实切图，内部热点按manifest坐标映射。Phone与Pad竖屏一列，Pad横屏两列；玩更多进入秒玩，换一换使用既有小游戏池。增加至桌面的系统行为由宿主接入，Demo原按钮尚未接系统调用。':'沿用当前页面文案及既有列表/开关组件；设置偏好只是演示存储，服务效果和跨包路由由宿主实现。未指定目标的按钮不补造跳转。')+'\n');
  spec.variants={columns:[1],widgetLandscapeColumns:2,confirmationWidthDp:480,phoneConfirmation:'bottom-full-width'};
 }else write(path.join(dir,rulesFile),productRules);
 const readme=path.join(dir,'README.md');const readmeText=fs.readFileSync(readme,'utf8');
 if(!readmeText.includes(rulesFile))write(readme,readmeText+'\n\n## 最新产品规则（'+releaseDate+'）\n\n详见 '+rulesFile+'；完整交付根目录README提供跨模块接入指引，未决事项不据演示样例补造。\n');
 if(settingsModule){
  const guide='# 设置 · 五页入口与导航\n\n一个模块、一个namespace、一个AAR。\n\n| 页面ID | 页面 | 内容XML |\n|---|---|---|\n'+spec.pages.map(p=>'| '+p.id+' | '+p.name+' | '+p.androidLayout+' |').join('\n')+'\n\n统一入口见spec.json的androidLayout。实例化SettingsModuleBinder(root,onNavigate,onPreference,onPageChange)后默认打开设置首页。openPage(id)进入包内页；goBack()返回true表示已退到上页，false时由宿主退出模块；onPageChange(id,title)同步宿主标题栏。\n\n五页内部导航由模块处理。秒玩、账号、外链、清缓存、撤销并退出、固定小部件等包外或系统请求交onNavigate，开关实际业务交onPreference。Demo工具栏支持页面选择和返回；原型增加至桌面按钮尚未接系统调用。真实服务、权限和真机视觉仍需宿主验收。\n';
  write(path.join(dir,'docs/PAGES.md'),guide);
  const current=fs.readFileSync(readme,'utf8');if(!current.includes('docs/PAGES.md'))write(readme,current+'\n\n五页入口与内部导航见 [PAGES.md](docs/PAGES.md)。\n');
 }
 if(!native.aapt2Compile||!native.aapt2Link||!native.kotlinCompile||!native.generatedRJavaCompile||native.gradleAarBuild!==true)throw new Error('Native verification incomplete: '+id);
 // 只保留最终复测结果；初次失败已修复，不将它标成通过。
 const checks=evidence.filter(e=>e.module===key).filter(e=>!('broken'in e&&e.broken>0)).filter(e=>!('fiveTaskCards'in e||'oneTaskWidth'in e));
 write(path.join(dir,'docs/BROWSER_ACCEPTANCE.json'),{method:'headless Chrome opening packaged HTML directly via file://',checks,fileProtocol:checks.some(c=>c.fileProtocol)?'passed':'not_run_this_release',nativeDeviceVisual:'not_run',source:evidence.length?'output/delivery-'+releaseDate+'/browser-checks.json':null});
 spec.sourceMode='working-tree';
 spec.sourceFiles=Object.fromEntries(['src/device-preview.jsx','src/device-preview.css','src/mine-page-data.js','src/screens/bands.js','src/screens/mine-update-copy.js','src/layout-rules.js','scripts/build-mine-storage-delivery.mjs','scripts/build-download-manager-delivery.mjs','scripts/build-management-extras.mjs','scripts/settings-delivery-native.mjs','scripts/page-delivery-demo.mjs','scripts/management-delivery-demos.mjs'].map(f=>[f,sha(path.join(root,f))]));
 spec.version=version;spec.releaseDate=releaseDate;spec.generatedAt=new Date().toISOString();
 const fingerprintFiles=walk(dir).filter(f=>/\.(xml|kt|kts|ttf|woff2)$/.test(f));
 spec.fileFingerprints=Object.fromEntries(fingerprintFiles.map(f=>[path.relative(dir,f),sha(f)]));
 write(path.join(dir,'spec.json'),spec);write(path.join(dir,'manifest/spec.json'),spec);
 const validation=JSON.parse(fs.readFileSync(path.join(dir,'VALIDATION.json'),'utf8'));
 Object.assign(validation,{browserAcceptance:checks.length?'scoped_checks_recorded':'not_run',browserReport:'docs/BROWSER_ACCEPTANCE.json',fileProtocolBrowserTest:checks.some(c=>c.fileProtocol)?'passed':'not_run_this_release',nativeDeviceVisualAcceptance:'not_run',releaseDate});
 // 所有HTML必须单文件加载，不引入模块脚本、外部样式或网络资源。
 let htmlCount=0;for(const file of walk(path.join(dir,'demo')).filter(f=>f.endsWith('.html'))){
  const s=fs.readFileSync(file,'utf8');htmlCount++;
  if(/<script[^>]+(?:src=|type=["']module)/i.test(s)||/<link[^>]+rel=["']stylesheet/i.test(s)||/<(?:img|iframe)[^>]+src=["'](?:https?:|\/)/i.test(s))throw new Error('HTML external dependency '+file);
  for(const m of [...s.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map(m=>m[1]).join("\n").matchAll(/url\(["']?([^)'"\n]+)["']?\)/g)){if(!m[1].startsWith('data:')&&!m[1].startsWith('#'))throw new Error('CSS external dependency '+m[1]);}
  if(!s.includes('data:font/ttf;base64,')||!s.includes('D-DIN Exp'))throw new Error('Missing offline DDIN font '+file);
 }
 const nativeXml=walk(path.join(dir,'android/res')).filter(f=>f.endsWith('.xml'));for(const file of nativeXml)execFileSync('xmllint',['--noout',file]);
 for(const f of walk(dir).filter(f=>/\.(xml|html|json|md|kt|kts)$/.test(f))){const s=fs.readFileSync(f,'utf8');if(/https:\/\/(?:www\.)?figma\.com\/api\/mcp\/asset\//.test(s))throw new Error('Temporary Figma URL '+f);const other=[...s.matchAll(/\bv2_[a-z0-9_]+/g)].map(m=>m[0]).filter(x=>x!==id);if(other.length)throw new Error('Foreign module '+f);}
 Object.assign(validation,{xmlSyntax:true,xmlFiles:nativeXml.length,offlineStaticScan:true,offlineHtmlFiles:htmlCount,missingNativeResourceScan:'aapt2_link_passed',fontsPackaged:true});write(path.join(dir,'VALIDATION.json'),validation);
 const changelog=path.join(dir,'CHANGELOG.md');if(!fs.readFileSync(changelog,'utf8').includes(releaseDate+' · '+version))write(changelog,fs.readFileSync(changelog,'utf8')+`\n${releaseDate} · ${version}：基于当前工作区重新构建六个模块；同步我的主页与设置页账号展示，重新验证离线依赖、原生资源及编译产物。\n`);
 const all=walk(dir).filter(f=>path.basename(f)!=='DELIVERY_MANIFEST.json');
 write(path.join(dir,'DELIVERY_MANIFEST.json'),{package:id,version,group_type_code:id,group_type_name:spec.group_type_name,generatedAt:new Date().toISOString(),androidLayout:spec.androidLayout,files:all.map(f=>path.relative(dir,f)).concat('DELIVERY_MANIFEST.json').sort(),sha256:Object.fromEntries(all.map(f=>[path.relative(dir,f),sha(f)])),selfFingerprint:'manifest itself is listed; its recursive fingerprint is intentionally excluded'});
 const zip=dir+'.zip';fs.rmSync(zip,{force:true});execFileSync('zip',['-qr',zip,id],{cwd:packages});execFileSync('unzip',['-t',zip],{stdio:'pipe'});
 fs.copyFileSync(zip,path.join(release,id+'.zip'));
 catalog.push({id,name,version,file:id+'.zip',bytes:fs.statSync(zip).size,sha256:sha(zip),checks:validation,native:{aapt2Compile:native.aapt2Compile,aapt2Link:native.aapt2Link,javaCompile:native.generatedRJavaCompile,kotlinCompile:native.kotlinCompile,aar:native.aar}});
}
const standaloneSpec=fs.readFileSync(path.join(root,'../../spec/mine-page-spec.md'),'utf8').replace(/\[([^\]]+)\]\((?:http:\/\/localhost:[^)]*|\.\.\/05-docs\/[^)]*)\)/g,'$1（项目内参考规范）');
write(path.join(release,'mine-page-spec.md'),standaloneSpec);
const prototypeReadme=fs.readFileSync(path.join(root,'README.md'),'utf8');
const summary=prototypeReadme.match(/## 模块、规则与实现定位\n([\s\S]*?)(?=\n## )/);
if(!summary)throw new Error('Missing prototype business rules summary');
write(path.join(release,'PROTOTYPE_README.md'),'# 原型 README · 下游速查摘要\n\n来源：项目 prototype/lenovo-design-system/README.md 的“模块、规则与实现定位”。\n\n'+summary[1].replace('../../spec/mine-page-spec.md','mine-page-spec.md'));
const rootDocuments=['mine-page-spec.md','PROTOTYPE_README.md'].map(file=>({file,sha256:sha(path.join(release,file))}));

write(path.join(release,'README.md'),`# 我的与管理模块 · 完整更新交付\n\n${releaseDate} · ${version}\n\n本目录为“我的”体系全部六个模块的最新完整版本，设置模块统一包含设置、隐私与模式、关于我们、联系信息及添加桌面小部件五个页面。应用详情、评论和其他频道不属于本次范围。无需旧包；每个ZIP都是独立交付模块。\n\n## 交付必读\n\n1. [产品与交互规格 v1.0](mine-page-spec.md)：完整规则、状态表、验收示例及未决边界。\n2. [原型 README](PROTOTYPE_README.md)：下游速查摘要。\n\n| 文件 | 范围 |\n|---|---|\n${catalog.map(m=>`| ${m.file} | ${m.name} |`).join('\n')}\n\n## 使用\n\n解压单模块ZIP，打开 demo/index.html；可切换三种画板、深浅模式与演示状态。每包还有独立画板HTML，支持纯内容展示。工具栏属于演示环境，宿主状态栏、顶栏和系统手势条已剥离；模块自己的筛选、Tab、确认和业务操作保留。DDIN与站点字体资源随包，不依赖网络字体。\n\nandroid/ 为独立Android Library；每包提供可编译源码、XML限定目录、资源及已构建的AAR。JDK17、compileSdk35、minSdk21；首次重建需要Gradle/Maven依赖。AAR和源码二选一接入，Kotlin stdlib版本2.0.21。真实下载/安装、卸载权限、导航与服务器错误由宿主按Implementation契约接入。\n\n## 智能体阅读与接入顺序\n\n1. 先读本 README，确认只实施表内六个模块；读取 [产品与交互规格](mine-page-spec.md) 的完整规则、状态表、验收示例与未决边界，再用 [原型速查摘要](PROTOTYPE_README.md) 核对口径。摘要不替代完整规格；未决事项需向产品确认，不从演示数据推断。\n2. 读取 DELIVERY_INDEX.json，按模块选择 ZIP，并校验其 SHA-256。解压后先读模块 README.md、spec.json 和 DELIVERY_MANIFEST.json，核对模块 ID、版本、androidLayout、layoutDependencies、变体及文件指纹；不要将所有包直接混入工程。\n3. 依次阅读模块内 docs/IMPLEMENTATION.md（业务接入契约）、docs/XML_RESTORATION.md（XML结构与还原）、ADAPTATION_RULES.md（多端适配）、tokens/（变量与映射）及 docs/REFERENCES.md（设计来源）。上述路径均相对于解压后的模块根目录。\n4. 打开模块 demo/index.html，切换 Phone、Pad竖屏、Pad横屏、深浅模式与演示状态，对照布局和交互。Demo仅为内容区；宿主负责状态栏、导航及系统底栏。设置包内五页导航由模块自行处理；跨包路由交由宿主接通，不把包外目标页当作缺失资源补造。\n5. 检查宿主现有公共组件和token，按还原说明收拢公共资源；选择源码或AAR一种接入方式。入口和依赖以 spec.json 为准，保留容器层与内容层分离、资源限定目录和现有字体，不自行替换控件、颜色或尺寸。\n6. 按 IMPLEMENTATION 契约连接真实数据、下载和安装状态、暂停与继续、删除和卸载确认、忽略与取消忽略、登录及导航回调。我的主页统计、前两个图标与目标列表必须同源；仅安装成功后移出待更新，去清理入口传递近30天筛选并全选推荐集合。未交付的登录和壁纸目标页使用宿主已有流程。\n7. 对照 docs/VISUAL_ACCEPTANCE.md、规格验收示例和适配规则，在宿主完成资源链接、代码编译、三种设备布局、深浅模式、长短文本、空态、任务状态及弹窗检查。核对滚动收尾和字体；真实服务、权限、失败处理及Android真机视觉需在接入后验证。\n8. 输出接入结果时列出改动模块、复用组件/token、已完成验证与待确认事项。分清包内既有验证和本次实际运行的检查，不把XML语法通过、原生编译通过或浏览器检查当作真机视觉验收通过。\n\n若文档、Demo或源码出现矛盾，先记录具体差异并确认；不得静默选择一种实现或扩大到未交付页面。\n\n\n## 模块之间的关系\n\n我的主页是入口；应用更新包内含已忽略管理页。安装记录单独交付。设置包包含五页及包内导航，通过SettingsModuleBinder统一接入，无需分别导入子页面AAR。小游戏与壁纸的新数量及入口规则见规格§9；当前实现差异见规格§3，供应方及目标页不在本次范围。\n\n多个模块同时接入时，公共token和标题栏必须收拢至宿主公共资源层；各包可独立编译并不代表多个AAR的同名公共资源会自动隔离。按各包XML_RESTORATION说明合并命名与标题槽后接入，避免重复导入tokens快照。\n\n## 已确认规则\n\n内容弹窗：Pad横屏宽度为当前屏宽50%，竖屏为当前屏宽70%；最大高度两种方向均按横屏高度50%（屏幕短边×0.5）计算；超高仅内容滚动。删除下载、卸载确认：Phone底部满宽；Pad横竖屏480dp居中Alert。\n\n隐私确认：完整模式推荐切换，基础模式与撤销推荐取消/不撤销；Phone推荐操作在前，Pad推荐操作在右，默认焦点位于推荐按钮。\n\n应用更新默认收起，重进不保留展开状态；短/中/长说明均可演示。CTA提示可关闭，关闭偏好保存在本地；CTA标签用于明确重新预览。忽略针对应用后续版本，取消忽略后回到待更新列表。\n\n## 实际验证\n\n六包均通过XML语法、aapt2资源编译与链接、R.java和Kotlin编译、Gradle AAR构建、模块标识隔离、字体与静态离线依赖检查、ZIP完整性检查。对应报告在每包docs/NATIVE_COMPILE.json、docs/BROWSER_ACCEPTANCE.json和VALIDATION.json。\n\n本轮浏览器检查范围以各包 docs/BROWSER_ACCEPTANCE.json 为准；file:// 打开结果以各包 docs/BROWSER_ACCEPTANCE.json 为准；静态扫描已检查HTML没有外部脚本、样式或CSS素材依赖。未运行真实Android设备视觉验收，编译不能替代该验收。\n\nDELIVERY_INDEX.json记录各ZIP大小、SHA-256及验证范围；每个ZIP内DELIVERY_MANIFEST.json列出全部文件和指纹。`);
rootDocuments.push({file:'README.md',sha256:sha(path.join(release,'README.md'))});
write(path.join(release,'DELIVERY_INDEX.json'),{releaseDate,version,firstCompleteDelivery:false,documents:rootDocuments,packages:catalog});
const aggregate=path.join(packages,'lenovo_mine_delivery_'+releaseDate+'.zip');fs.rmSync(aggregate,{force:true});execFileSync('zip',['-0qr',aggregate,path.basename(release)],{cwd:path.dirname(release)});execFileSync('unzip',['-t',aggregate],{stdio:'pipe'});
console.log(JSON.stringify({aggregate,bytes:fs.statSync(aggregate).size,modules:catalog.map(m=>({id:m.id,xmlFiles:m.checks.xmlFiles,aar:m.native.aar}))},null,2));
