import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import sharp from 'sharp';
import {buildPageDemo,writeScopedGlobalRule} from './page-delivery-demo.mjs';
import {managementDemoStyles} from './management-delivery-demos.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const tokenXml=fs.readFileSync(path.join(root,'generated/android/code.xml'),'utf8');
const specText=fs.readFileSync(path.join(root,'src/device-preview.jsx'),'utf8');
const error=specText.match(/const downloadErrorCopy = "([^"]+)"/)[1];
const boards=[['phone','Phone',360,800],['pad-portrait','Pad 竖屏',800,1280],['pad-landscape','Pad 横屏',1280,800]];
const hash=f=>createHash('sha256').update(fs.readFileSync(f)).digest('hex');
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
for(const [screen,id,name] of [['downloads','v2_download_manager','下载管理'],['updates','v2_app_updates','应用更新']]){
 const download=screen==='downloads';
 const out=path.join(root,'generated/packages',id+'_download_error');
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'download-error-'));
 try {
 fs.rmSync(out,{force:true,recursive:true});
 const write=(f,s)=>{const dest=path.join(out,f);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.writeFileSync(dest,s);};
 const group='V2-'+name;
 const common='group_type_code: '+id+'\ngroup_type_name: '+group+'\n\n';
 const copySpec=fs.readFileSync(path.join(root,'../../spec',download?'download-manager-spec.md':'mine-page-spec.md'),'utf8').split(/^#{2,3} 下载异常\n/m)[1].split(/^## /m)[0].trim();
 const entry='lenovo_'+id, content=entry+'_content';
 const assets=download?'public/device-preview/downloads/xiaohongshu.png':'public/device-preview/system-updates/535886823.png';
 const folder='android/res/';
 write(folder+'drawable-nodpi/error_app.png',await sharp(path.join(root,assets)).png().toBuffer());
 const header='<!--\n'+common+'模块 '+name+'；关键词 下载异常 重试 交付 Android XML\n标题与内容两层；图标 size_50；卡片 r_l1；无露边。Phone / Pad 横竖屏。\n来源 Figma '+(download?'5759:180289':'5986:143237')+' 页面及本轮异常参考图。\n维护 scripts/build-download-error-delivery.mjs；入口 '+entry+'；内容 '+content+'；见 docs/XML_RESTORATION.md\n-->\n';
 for(const q of ['layout','layout-sw600dp','layout-sw600dp-land'])write(folder+q+'/'+entry+'.xml',header+`<LinearLayout ${ns} android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical"><include layout="@layout/lenovo_list_section_title_bar"/><include layout="@layout/${content}"/></LinearLayout>`);
 write(folder+'layout/lenovo_list_section_title_bar.xml',`<TextView ${ns} android:layout_width="match_parent" android:layout_height="@dimen/h_m3" android:gravity="center_vertical" android:text="@string/error_group" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_title_16"/>`);
 write(folder+'values/strings.xml',`<resources><string name="error_group">${download?'下载任务（5）':'系统应用更新（8）'}</string><string name="error_app">${download?'小红书':'Chrome'}</string><string name="error_hint">${error}</string><string name="error_retry">重试</string><string name="error_cancel">取消下载</string><string name="error_update_notes">浏览网页，安全快速上网</string></resources>`);
 write(folder+'drawable/error_card.xml',`<shape ${ns}><solid android:color="@color/ui_advanced_fill_list_item_card"/><corners android:radius="@dimen/r_l1"/></shape>`);
 write(folder+'drawable/error_action.xml',`<shape ${ns}><solid android:color="@color/ui_basic_fill_element_2"/><corners android:radius="@dimen/r_full"/></shape>`);
 write(folder+'layout/'+content+'.xml',`<LinearLayout ${ns} android:layout_width="match_parent" android:layout_height="wrap_content" android:orientation="vertical" android:background="@drawable/error_card">
 <LinearLayout android:layout_width="match_parent" android:layout_height="wrap_content" android:padding="@dimen/size_12" android:gravity="center_vertical">
 <ImageView android:layout_width="@dimen/size_50" android:layout_height="@dimen/size_50" android:src="@drawable/error_app" android:contentDescription="@null"/>
 <LinearLayout android:layout_width="0dp" android:layout_weight="1" android:layout_height="wrap_content" android:orientation="vertical" android:paddingStart="@dimen/size_12">
 <TextView android:layout_width="match_parent" android:layout_height="wrap_content" android:text="@string/error_app" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_title_16" android:textStyle="bold"/>
 <TextView android:id="@+id/download_error_message" android:layout_width="match_parent" android:layout_height="wrap_content" android:text="@string/error_hint" android:textColor="@color/functional_red_6" android:textSize="@dimen/size_subtitle_12"/>
 </LinearLayout>
 ${download?'<Button android:id="@+id/download_error_cancel" android:layout_width="@dimen/size_40" android:layout_height="@dimen/h_m2" android:text="×" android:contentDescription="@string/error_cancel" android:textColor="@color/ui_basic_text_2" android:background="@android:color/transparent"/>':''}
 <Button android:id="@+id/download_error_retry" android:layout_width="@dimen/mw_button_m3" android:layout_height="@dimen/h_m2" android:background="@drawable/error_action" android:text="@string/error_retry" android:textColor="@color/functional_green_6" android:textSize="@dimen/size_button_14"/>
 </LinearLayout>
 ${download?'':'<TextView android:id="@+id/download_error_notes" android:layout_width="match_parent" android:layout_height="wrap_content" android:padding="@dimen/size_12" android:text="@string/error_update_notes" android:textColor="@color/ui_basic_text_2" android:textSize="@dimen/size_subtitle_12"/>'}
 </LinearLayout>`);
 const dims=['h_m3','h_m2','size_title_16','r_l1','r_full','size_12','size_50','size_40','size_subtitle_12','mw_button_m3','size_button_14'];
 const colors=['ui_basic_text_1','ui_basic_text_2','ui_advanced_fill_list_item_card','ui_basic_fill_element_2','functional_red_6','functional_green_6'];
 function value(type,k,theme){const read=n=>tokenXml.match(new RegExp('<'+type+' name="'+n+'">([^<]+)'))?.[1];const result=read(k+'_'+theme)??read(k);if(!result)throw Error(k);return '<'+type+' name="'+k+'">'+result+'</'+type+'>';}
 for(const theme of ['light','dark']){
  const values='<resources>'+[...colors.map(k=>value('color',k,theme)),...dims.map(k=>value('dimen',k,theme))].join('\n')+'</resources>';
  write(folder+(theme==='dark'?'values-night':'values')+'/tokens.xml',values);write('tokens/'+theme+'.xml',values);
 }
 const pkg='com.lenovo.'+(download?'downloaderror':'updateerror');
 write('android/AndroidManifest.xml',`<manifest ${ns} package="${pkg}"/>`);
 write('android/java/DownloadErrorBinder.java',`package ${pkg};
 import android.view.View;
 import android.widget.TextView;
 public final class DownloadErrorBinder {
   public static void bind(View row, CharSequence message, Runnable retry${download?', Runnable cancel':', Runnable openNotes'}) {
     ((TextView) row.findViewById(R.id.download_error_message)).setText(message);
     row.findViewById(R.id.download_error_retry).setOnClickListener(view -> retry.run());
     ${download?'row.findViewById(R.id.download_error_cancel).setOnClickListener(view -> cancel.run());':'row.findViewById(R.id.download_error_notes).setOnClickListener(view -> openNotes.run());'}
   }
 }
 `);
 const run=(cmd,args)=>execFileSync(cmd,args,{stdio:'pipe'});
 const nativeFiles=fs.readdirSync(path.join(out,'android'),{recursive:true}).filter(f=>f.endsWith('.xml'));
 for(const f of nativeFiles)run('xmllint',['--noout',path.join(out,'android',f)]);
 const compiled=path.join(tmp,'resources.zip');
 run(process.env.DOWNLOAD_AAPT2,['compile','--dir',path.join(out,'android/res'),'-o',compiled]);
 run(process.env.DOWNLOAD_AAPT2,['link','-I',process.env.DOWNLOAD_ANDROID_JAR,'--manifest',path.join(out,'android/AndroidManifest.xml'),'--java',tmp,'-o',path.join(tmp,'check.apk'),compiled]);
 run(process.env.DOWNLOAD_JAVAC,['-cp',process.env.DOWNLOAD_ANDROID_JAR,'-d',tmp,path.join(tmp,...pkg.split('.'),'R.java'),path.join(out,'android/java/DownloadErrorBinder.java')]);
 const pool={app:JSON.parse(fs.readFileSync(path.join(root,'generated/device-preview/data/apps.json'))).apps.map(a=>({...a,id:a.appId,iconUrl:a.iconLocal}))};
 const demoSource=`import React,{useState} from 'react';
 import {createRoot} from 'react-dom/client';
 import {InteractiveDevice} from ${JSON.stringify(path.join(root,'src/device-preview.jsx'))};
 import {assetUrl} from ${JSON.stringify(path.join(root,'src/asset-url.js'))};
 import './demo.css';
 const boards=${JSON.stringify(boards)};
 const pool=${JSON.stringify(pool)};pool.app=pool.app.map(a=>({...a,iconUrl:assetUrl(a.iconUrl)}));
 function Demo(){const [frame,setFrame]=useState(document.body.dataset.frame);const [theme,setTheme]=useState('light');const [reset,restart]=useState(0);
 return <main data-theme={theme}><div className="demo-toolbar"><select aria-label="画板" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板</option>{boards.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select><select aria-label="主题" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select><button onClick={()=>restart(reset+1)}>重置下载异常</button></div><div className="demo-boards">{boards.filter(([id])=>frame==='all'||id===frame).map(([id,label,w,h])=><section key={id} className="demo-board" style={{'--demo-board-width':w+'px','--demo-board-height':h+'px'}}><h2>{label}</h2><InteractiveDevice key={reset} frameId={id} startScreen="${screen}" theme={theme} pool={pool} downloadBranch={${download?3:0}} mineBranch={${download?0:8}}/></section>)}</div></main>}
 createRoot(document.getElementById('download-delivery')).render(<Demo/>);`;
 await buildPageDemo({root,out,tmp,id,screenId:screen,title:name+' · 下载异常',pool,demoSource,demoStyles:managementDemoStyles,extraAssets:[['generated/device-preview/media/apps','/generated/device-preview/media/apps/'],...(download?[]:[['public/device-preview/system-updates','/device-preview/system-updates/'],['public/device-preview/mine-management','/device-preview/mine-management/'],['public/device-preview/downloads','/device-preview/downloads/']])]});
 writeScopedGlobalRule(root,out,id,group);
 for(const [file,body] of Object.entries({
  'README.md':'打开 demo/index.html，或任一独立画板 HTML。Demo 以下载异常起始，支持重试及重置。Android 内容 XML 与 Java 接入代码仅交付异常项，宿主将其接入原页面。',
  'ADAPTATION_RULES.md':'Phone 360×800、Pad 竖屏 800×1280、横屏 1280×800，支持深浅色。异常项沿用所在列表的布局。',
  'CHANGELOG.md':'1.0.0 · 下载异常专项交付。',
  'docs/IMPLEMENTATION.md':copySpec+'\n\nJava Binder 接收业务文案及重试回调，下载管理另外接取消，应用更新另外接更新说明回调。宿主负责真实任务状态。',
  'docs/REFERENCES.md':'真机预览 src/device-preview.jsx、src/device-preview.css；本轮异常参考图。图标 '+assets,
  'docs/XML_RESTORATION.md':'入口 '+entry+'，包含 SectionTitleBar 与 '+content+'。各方向由 layout 限定目录映射。Java Binder 绑定文案与回调，由宿主置入原列表。',
  'docs/VISUAL_ACCEPTANCE.md':'通过 xmllint、aapt2 资源编译及链接、Java 编译。Android 真机视觉未验。'
 }))write(file,'# '+name+' · 下载异常\n\n'+common+body+'\n');
 write('spec.json',JSON.stringify({version:'1.0.0',group_type_code:id,group_type_name:group,states:['download-error'],boards,themes:['light','dark'],androidLayout:'android/res/layout/'+entry+'.xml',layoutDependencies:[content,'lenovo_list_section_title_bar'],rules:copySpec,token:'functional_red_6'},null,2));
 const files=fs.readdirSync(out,{recursive:true}).filter(f=>fs.statSync(path.join(out,f)).isFile());
 write('DELIVERY_MANIFEST.json',JSON.stringify({version:'1.0.0',group_type_code:id,group_type_name:group,files:[...files,'DELIVERY_MANIFEST.json'].sort(),sha256:Object.fromEntries(files.map(f=>[f,hash(path.join(out,f))]))},null,2));
 const zip=out+'.zip';fs.rmSync(zip,{force:true});execFileSync('zip',['-qr',zip,path.basename(out)],{cwd:path.dirname(out)});run('unzip',['-t',zip]);console.log(zip);
 } finally {fs.rmSync(tmp,{recursive:true,force:true});}
}
