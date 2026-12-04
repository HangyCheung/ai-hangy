#!/usr/bin/env node
// 两个页面各自生成独立原生资源/同源离线 Demo，不把路由目标页面打入包。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { createServer } from 'vite';
import react from '@vitejs/plugin-react';
import { SCREENS } from '../src/screens/index.js';
import { buildPageDemo, horizontalCardWidth, writeScopedGlobalRule } from './page-delivery-demo.mjs';
import { verifyNative } from './verify-download-manager-native.mjs';
import { cleanupSummary, unusedAppCandidates, deviceStorage, maskAccount, profileAccount, systemUpdateSamples } from '../src/mine-page-data.js';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const files=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(d,e.name)):[path.join(d,e.name)]);
const appRecords=JSON.parse(read('generated/device-preview/data/apps.json')).apps;
const games=JSON.parse(read('generated/data/minigames.json')).records;
const pool={app:appRecords.map(a=>({...a,id:a.appId,iconUrl:a.iconLocal,description:a.description||a.tagline})),minigame:games.map(a=>({...a,id:a.name,name:a.appName||a.name}))};
const originalNodeEnv=process.env.NODE_ENV;
const server=await createServer({root,configFile:false,plugins:[react()],server:{middlewareMode:true,hmr:false},appType:'custom',logLevel:'error'});
const mineExplore={};
try {const source=await server.ssrLoadModule('/src/device-preview.jsx');const page=SCREENS.find(s=>s.id==='mine');
 for(const [frame,kind]of [['phone','phone'],['pad-portrait','pad'],['pad-landscape','pad']]) {const bands=page.bands.filter(b=>!b.frame||b.frame===frame||b.frame===kind);const planned=source.planBands(bands,pool,source.screenSeed('mine:'+frame+':0:0'),0,1);mineExplore[frame]=source.pickApps(pool,planned.find(b=>b.type==='rankingCards').apps);}
} finally {await server.close();if(originalNodeEnv===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=originalNodeEnv;}

const XML_DELIVERY_KEYWORDS='打包 下载 压缩包 交付包 ZIP DEMO 导出 交付 给研发 资源包';
const configs=[{screenId:'mine',id:'v2_mine_management',name:'我的主页',group:'V2-我的主页-核心管理卡片组',namespace:'com.lenovo.mine',binder:'MinePageBinder.kt',project:'mine-home',figma:'5552:147615 / 5605:166209 / 5670:234228'},
{screenId:'uninstall',id:'v2_storage_uninstall',name:'空间清理',group:'V2-空间清理与卸载确认弹窗',namespace:'com.lenovo.storage',binder:'StoragePageBinder.kt',project:'storage-manager',figma:'5241:110679 / 5241:110562 / 5738:90435 / 5945:138836 / 5945:138895'}];
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
const kstr=s=>JSON.stringify(String(s)).replaceAll('$','\\$');
const ns='xmlns:android="http://schemas.android.com/apk/res/android"';
const match='android:layout_width="match_parent" android:layout_height="wrap_content"';
const wrap='android:layout_width="wrap_content" android:layout_height="wrap_content"';
const xml=b=>`<?xml version="1.0" encoding="utf-8"?>\n${b}\n`;
const resources=items=>xml('<resources>\n'+items.join('\n')+'\n</resources>');
const tokenText=read('generated/android/code.xml')+read('generated/android/component-resources.xml');
const tokenMap=new Map([...tokenText.matchAll(/<(color|dimen|string|integer|bool) name="([^"]+)">([^<]*)<\/\1>/g)].map(m=>[m[1]+'/'+m[2],{type:m[1],name:m[2],value:m[3]}]));
const dp=k=>parseFloat(tokenMap.get('dimen/'+k)?.value??(()=>{throw new Error('Missing token '+k)})());

for(const config of configs.filter(c=>!process.env.DELIVERY_SCREEN||c.screenId===process.env.DELIVERY_SCREEN)){
 const {id,name,group,namespace,binder,project,screenId}=config;
 const out=path.join(root,'generated/packages',id),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'page-delivery-'));
 fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
 const write=(p,v)=>{const f=path.join(out,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,v);};
 const copy=(f,p)=>{const dest=path.join(out,p);fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f,dest);};
 const r='android/res';
 const rules='Phone 360×800、Pad竖屏800×1280、横屏1280×800；边距Phone16/Pad30来自既有token。纯内容不绘制状态栏、宿主顶栏与系统手势条。横滑宽度按全局公式取整，数量不足不拉伸或补位，0项不渲染该货架。';
 const header=`<!--
LENOVO V2 MODULE DELIVERY
Keywords: ${XML_DELIVERY_KEYWORDS}
Module: ${id} | ${name}
group_type_code: ${id}
group_type_name: ${group}
Figma: JakQ1Sd8r5p7GmDxsX2CyR / ${config.figma}
Title: ${name}
Card: ${screenId==='mine'?'用户资料、管理卡、空间入口、小游戏、壁纸、服务、继续探索':'存储用量、筛选、多选应用、业务卸载操作条、二次确认'}
Size: Phone360 / Pad800 / Pad1280；所有显式尺寸来自token
Adaptation: ${rules}
Peek: 按 docs/GLOBAL_CARD_RULE.md；筛选与任务列表不露边
Gradient: 既有ScrollOverlay业务操作条渐隐或none
Background-gradient: none
Detail: 仅向宿主回调，不打入其他页面
Entry: @layout/lenovo_${id}
Content: @layout/lenovo_${id}_content
Restore: docs/XML_RESTORATION.md
Maintenance: 修改同源组件或本模块生成器后，重建并验证；禁止手改生成产物
-->`;
 const layout=(file,body,qual='layout')=>write(`${r}/${qual}/${file}.xml`,xml(header+'\n'+body));
 const text=(s,attrs='',style='PageText')=>`<TextView ${wrap} style="@style/${style}" android:text="${escape(s)}" ${attrs}/>`;
 const title=s=>{const more={'空间管理':'mineStorageMore','我的小游戏':'mineGamesMore','我的壁纸':'mineWallpapersMore','在这里，继续探索':'mineExploreMore'}[s];return `<FrameLayout android:layout_width="match_parent" android:layout_height="@dimen/h_m3">${text(s,'android:layout_gravity="center_vertical" android:textStyle="bold"')}${more?`<ImageButton android:id="@+id/${more}" android:layout_width="@dimen/size_24" android:layout_height="@dimen/size_24" android:layout_gravity="end|center_vertical" android:padding="@dimen/p_list_item_1" android:background="@android:color/transparent" android:tint="@color/ui_basic_text_2" android:src="@drawable/page_more" android:contentDescription="更多"/>`:''}</FrameLayout>`;};
 const button=(label,key,primary=false)=>`<Button android:id="@+id/${key}" style="@style/PageButton" android:layout_width="wrap_content" android:layout_height="@dimen/h_m2" android:minWidth="@dimen/mw_button_m3" android:minHeight="0dp" android:text="${escape(label)}"${primary?' android:background="@drawable/page_primary" android:textColor="@color/on_accent_default"':''}/>`;
 const image=(src,dim='size_56',attrs='')=>`<ImageView android:layout_width="@dimen/${dim}" android:layout_height="@dimen/${dim}" android:src="${src}" android:contentDescription="@null" android:scaleType="centerCrop" android:background="@drawable/page_icon" android:clipToOutline="true" ${attrs}/>`;
 const assetSources=new Map();
 const raster=async(source,label)=>{const resource='page_'+label.replace(/[^a-z0-9_]/g,'_');if(!assetSources.has(source)){assetSources.set(source,{resource,source});const dest=path.join(out,r,'drawable-nodpi',resource+'.png');fs.mkdirSync(path.dirname(dest),{recursive:true});await sharp(path.join(root,source),{density:192}).png().toFile(dest);}return '@drawable/'+assetSources.get(source).resource;};
 const resolveAsset=p=>p.startsWith('/generated/')?p.slice(1):fs.existsSync(path.join(root,'public',p))?'public'+p:p.slice(1);
 const appAssets=[];for(let i=0;i<12;i++)appAssets.push(await raster(resolveAsset(pool.app[i].iconUrl),'app_'+i));
 const shape=(file,color,radius)=>write(`${r}/drawable/${file}.xml`,xml(`<shape ${ns}><solid android:color="@color/${color}"/><corners android:radius="@dimen/${radius}"/></shape>`));
 const arrow=read('icons/figma/ic_chevron-right_outline.svg');const arrowPaths=[...arrow.matchAll(/ d="([^"]+)"/g)].map(m=>m[1]);
 if(!arrowPaths.length)throw new Error('Missing chevron paths');
 write(`${r}/drawable/page_more.xml`,xml(`<vector ${ns} android:width="@dimen/size_24" android:height="@dimen/size_24" android:viewportWidth="24" android:viewportHeight="24">${arrowPaths.map(data=>`<path android:pathData="${data}" android:fillColor="@color/ui_basic_text_2"/>`).join('')}</vector>`));
 shape('page_card','ui_advanced_fill_list_item_card','r_l1');shape('page_icon','ui_basic_fill_element_2','r_m2');shape('page_button','ui_basic_fill_element_2','r_full');shape('page_primary','functional_green_6','r_full');shape('page_danger','functional_red_6','r_full');shape('page_dialog','ui_basic_bg_base_2','r_l2');
 write(`${r}/drawable/page_button_selector.xml`,xml(`<selector ${ns}><item android:state_pressed="true" android:drawable="@drawable/page_button"/><item android:drawable="@drawable/page_button"/></selector>`));
 write(`${r}/drawable/page_chip.xml`,xml(`<selector ${ns}><item android:state_checked="true" android:drawable="@drawable/page_primary"/><item android:drawable="@drawable/page_button"/></selector>`));
 write(`${r}/color/page_action_text.xml`,xml(`<selector ${ns}><item android:state_enabled="false" android:color="@color/ui_basic_text_3"/><item android:color="@color/functional_green_6"/></selector>`));
 write(`${r}/values/styles.xml`,resources([`<style name="PageText"><item name="android:fontFamily">@string/font_hyqihei</item><item name="android:textColor">@color/ui_basic_text_1</item><item name="android:textSize">@dimen/size_title_16</item><item name="android:maxLines">1</item><item name="android:ellipsize">end</item></style><style name="PageSecondary" parent="PageText"><item name="android:textSize">@dimen/size_subtitle_12</item><item name="android:textColor">@color/ui_basic_text_2</item></style><style name="PageButton" parent="PageText"><item name="android:textSize">@dimen/size_button_14</item><item name="android:textColor">@color/page_action_text</item><item name="android:background">@drawable/page_button_selector</item><item name="android:paddingStart">@dimen/p_button_l1</item><item name="android:paddingEnd">@dimen/p_button_l1</item><item name="android:stateListAnimator">@null</item></style>`]));
 const aliases={page_margin:'@dimen/spacing_screen_margin_phone',page_top:'@dimen/h_l3',page_bottom:`${dp('h_l1')+dp('size_24')}dp`,page_tail:screenId==='mine'?'@dimen/h_l1':`${dp('h_l1')*2+dp('size_24')}dp`,page_dialog_width:'@dimen/width_button_progress',page_wallpaper_width:`${dp('size_50')*2}dp`,page_wallpaper_height:`${dp('h_xl')*2}dp`};
 const extraTokens=new Map(Object.entries(aliases).map(([key,v])=>['dimen/'+key,{type:'dimen',name:key,value:v}]));
 layout('lenovo_list_section_title_bar',`<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="@dimen/page_top" android:paddingStart="@dimen/page_margin">${text(name,'android:layout_gravity="center" android:textStyle="bold"')}</FrameLayout>`);
 let body='',nativeDependencies=[],binderSource='';
 if(screenId==='mine'){
  config.figma='5552:147615 / 5605:166209 / 5670:234228';
  const avatar=await raster('public/device-preview/mine/profile/avatar.png','avatar');
  const emptyUpdates=await raster('icons/figma/ic_update_outline.svg','empty_updates');
  const emptyDownloads=await raster('icons/figma/ic_upgrade_filled.svg','empty_downloads');
  const clean=await raster('public/device-preview/mine/storage/clean.png','clean');
  const xhs=await raster('public/device-preview/downloads/xiaohongshu.png','task_xhs');
  const anonymous=await raster('public/device-preview/mine/profile/ic_user_outline.svg','anonymous');
  const updateFirst=await raster('public'+systemUpdateSamples[0].iconUrl,'update_first');
  const updateSecond=await raster('public'+systemUpdateSamples[1].iconUrl,'update_second');
  const summary=cleanupSummary(unusedAppCandidates(pool.app.slice(0,12)));
  const profile=`<LinearLayout android:id="@+id/mineProfile" ${match} android:gravity="center_vertical" android:padding="@dimen/size_16">${image(avatar,'size_56','android:id="@+id/mineAvatar"')}<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="@dimen/size_12">${text('Hangy','android:id="@+id/mineNickname" android:textSize="@dimen/size_title_24"')}${text(maskAccount(profileAccount),'android:id="@+id/mineAccount"','PageSecondary')}</LinearLayout></LinearLayout>`;
  const stat=(label,copy,key,icon)=>`<LinearLayout android:id="@+id/${key}" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:padding="@dimen/size_16" android:orientation="vertical" android:clickable="true" android:focusable="true" android:background="@drawable/page_card"><LinearLayout ${wrap}>${text(label,'android:textStyle="bold"')}${label==='待更新'?text(String(systemUpdateSamples.length+21),'android:id="@+id/mineUpdateBadge" android:textColor="@color/functional_red_6"','PageSecondary'):''}</LinearLayout>${text(copy,`android:id="@+id/${key}Copy"`,'PageSecondary')}<FrameLayout android:layout_width="match_parent" android:layout_height="@dimen/size_56">${image(updateSecond,'size_40',`android:id="@+id/${key}Back" android:translationX="@dimen/size_24" android:layout_gravity="center_vertical" android:visibility="${key==='mineDownloads'?'gone':'visible'}"`)}${image(icon,'size_40',`android:id="@+id/${key}Icon" android:layout_gravity="center_vertical"`)}</FrameLayout></LinearLayout>`;
  layout('lenovo_mine_stats',`<LinearLayout ${ns} ${match} android:orientation="horizontal" android:layout_marginBottom="@dimen/size_16">${stat('待更新',(systemUpdateSamples.length+21)+'个应用未更新','mineUpdates',updateFirst)}${stat('下载管理','1个任务','mineDownloads',xhs)}</LinearLayout>`);
  layout('lenovo_mine_storage',`<LinearLayout ${ns} android:id="@+id/mineStorage" ${match} android:background="@drawable/page_card" android:orientation="vertical" android:padding="@dimen/size_16">${title('空间管理')}<LinearLayout ${match} android:gravity="center_vertical">${image(clean)}<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="@dimen/size_12">${text(summary.count+'个应用推荐卸载，共'+summary.size,'android:id="@+id/mineCleanupSummary"')}${text('存储空间：'+(deviceStorage.totalGb-deviceStorage.usedGb)+'GB可用/ '+deviceStorage.totalGb+'GB','android:id="@+id/mineStorageCapacity"','PageSecondary')}</LinearLayout>${button('去清理','mineClean')}</LinearLayout></LinearLayout>`);
  const gameAssets=[];for(let i=0;i<8;i++)gameAssets.push(await raster(resolveAsset(games[i].iconUrl),'game_'+i));
  const serviceNames=['VIP俱乐部','安装记录','我的收藏','我的预约','应用备份','我的消息','意见反馈','检查更新'];
  const serviceFiles=['vip','history','favorite','reserve','backup','message','feedback','check-update'];
  const serviceAssets=[];for(let i=0;i<8;i++)serviceAssets.push(await raster('public/device-preview/mine/services/'+serviceFiles[i]+'.svg','service_'+i));
  for(const [qual,columns] of [['layout',1],['layout-sw600dp',2],['layout-sw600dp-land',3]]){
   const gameCount=columns===1?5:8;
   const gamesXml=games.slice(0,gameCount).map((a,i)=>`<LinearLayout android:id="@+id/mineGame${i}" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:gravity="center_horizontal" android:padding="@dimen/p_list_item_2">${image(gameAssets[i],'size_40')}${text(a.name||a.appName,'','PageSecondary')}</LinearLayout>`).join('');
   layout('lenovo_mine_games',`<LinearLayout ${ns} android:id="@+id/mineGamesCard" ${match} android:background="@drawable/page_card" android:orientation="vertical">${title('我的小游戏')}<LinearLayout ${match}>${gamesXml}</LinearLayout></LinearLayout>`,qual);
   const wallpaperCount=columns===1?4:columns===2?6:5;
   const papers=[];for(let i=0;i<wallpaperCount;i++)papers.push(await raster(`public/device-preview/mine/wallpapers/${columns===1?'phone-':''}${String(i+1).padStart(2,'0')}.png`,(columns===1?'phone_':'pad_')+'wallpaper_'+i));
   const paperCells=papers.map((src,i)=>`<ImageView android:id="@+id/mineWallpaper${i}" android:layout_width="0dp" android:layout_height="@dimen/page_wallpaper_height" android:layout_columnWeight="1" android:layout_column="${i}" android:layout_gravity="fill_horizontal" android:layout_margin="@dimen/p_list_item_1" android:src="${src}" android:scaleType="centerCrop" android:background="@drawable/page_icon" android:clipToOutline="true" android:contentDescription="壁纸${i+1}"/>`).join('');
   layout('lenovo_mine_wallpapers',`<LinearLayout ${ns} ${match} android:background="@drawable/page_card" android:orientation="vertical">${title('我的壁纸')}<GridLayout ${match} android:columnCount="${wallpaperCount}">${paperCells}</GridLayout></LinearLayout>`,qual);
   const serviceCols=columns===1?4:8;
   const service=serviceNames.map((label,i)=>`<LinearLayout android:id="@+id/mineService${i}" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_columnWeight="1" android:layout_column="${i%serviceCols}" android:layout_row="${Math.floor(i/serviceCols)}" android:layout_gravity="fill_horizontal" android:gravity="center" android:orientation="vertical" android:padding="@dimen/p_list_item_2">${image(serviceAssets[i],'size_24')}${text(label,'','PageSecondary')}</LinearLayout>`).join('');
   layout('lenovo_mine_services',`<LinearLayout ${ns} ${match} android:orientation="vertical" android:background="@drawable/page_card">${title('其他服务')}<GridLayout ${match} android:columnCount="${serviceCols}">${service}</GridLayout></LinearLayout>`,qual);
   const manage=columns===1?'<include layout="@layout/lenovo_mine_stats"/><include layout="@layout/lenovo_mine_storage"/>':`<LinearLayout ${match} android:orientation="horizontal"><include layout="@layout/lenovo_mine_stats" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"/><include layout="@layout/lenovo_mine_storage" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/size_16"/></LinearLayout>`;
   const shelves=columns===3?`<LinearLayout ${match} android:orientation="horizontal"><include layout="@layout/lenovo_mine_games" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1"/><include layout="@layout/lenovo_mine_wallpapers" android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:layout_marginStart="@dimen/size_16"/></LinearLayout>`:'<include layout="@layout/lenovo_mine_games"/><include layout="@layout/lenovo_mine_wallpapers"/>';
   layout(`lenovo_${id}_content`,`<ScrollView ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:clipToPadding="false" android:paddingBottom="@dimen/page_tail" android:scrollbars="none"><LinearLayout ${match} android:orientation="vertical" android:paddingStart="@dimen/page_margin" android:paddingEnd="@dimen/page_margin">${profile}${manage}${shelves}<include layout="@layout/lenovo_mine_services"/><include layout="@layout/lenovo_mine_explore"/></LinearLayout></ScrollView>`,qual);
  }
  for(const [qual,frame]of [['layout','phone'],['layout-sw600dp','pad-portrait'],['layout-sw600dp-land','pad-landscape']]) {
   const exploreApps=[];for(let i=0;i<15;i++){const app=mineExplore[frame][i];const icon=await raster(resolveAsset(app.iconUrl),'explore_'+frame.replaceAll('-','_')+'_'+i);exploreApps.push(`<LinearLayout android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:gravity="center_vertical" android:padding="@dimen/p_list_item_2">${image(icon)}<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="@dimen/size_12">${text(app.name)}${text((app.description||app.tagline||'').split('\n')[0],'','PageSecondary')}</LinearLayout>${button('安装','mineInstall'+i)}</LinearLayout>`);}
   const groups=Array.from({length:5},(_,i)=>`<LinearLayout android:layout_width="@dimen/page_explore_width" android:layout_height="wrap_content" android:layout_marginEnd="@dimen/page_explore_gap" android:orientation="vertical">${exploreApps.slice(i*3,i*3+3).join('')}</LinearLayout>`).join('');
   layout('lenovo_mine_explore',`<LinearLayout ${ns} ${match} android:orientation="vertical">${title('在这里，继续探索')}<HorizontalScrollView android:id="@+id/mineExploreScroll" ${match} android:scrollbars="none"><LinearLayout ${wrap} android:orientation="horizontal">${groups}</LinearLayout></HorizontalScrollView></LinearLayout>`,qual);
  }
  aliases.page_explore_width=`${Math.round((360-dp('spacing_screen_margin_phone')-dp('spacing_list_item_gap_phone')-(dp('spacing_screen_margin_phone')/2+dp('size_12'))))}dp`;aliases.page_explore_gap='@dimen/spacing_list_item_gap_phone';
  binderSource=`package ${namespace}
import android.view.View
import android.widget.*
import android.text.SpannableString
import android.text.Spanned
import android.text.style.ForegroundColorSpan
class MinePageBinder(private val root: View, private val onNavigate:(String)->Unit) {
 private var wallpaperContentIds=emptyList<String>()
 fun setWallpaperContentIds(ids:List<String>){wallpaperContentIds=ids.toList()}
 init {
  mapOf(R.id.mineUpdates to "updates", R.id.mineDownloads to "downloads", R.id.mineStorage to "uninstall", R.id.mineClean to "uninstall:unused30",R.id.mineStorageMore to "uninstall",R.id.mineGamesMore to "play",R.id.mineGamesCard to "play",R.id.mineWallpapersMore to "wallpapers",R.id.mineExploreMore to "explore").forEach { (id,route)->root.findViewById<View>(id).setOnClickListener { onNavigate(route) } }
  val services=listOf(${serviceNames.map(kstr).join(',')})
  val serviceIds=listOf(${serviceNames.map((_,i)=>'R.id.mineService'+i).join(',')})
  serviceIds.forEachIndexed { i,id->root.findViewById<View>(id).setOnClickListener { onNavigate("service:"+services[i]) } }
  val games=listOf(${Array.from({length:8},(_,i)=>'R.id.mineGame'+i).join(',')})
  games.forEach { id->root.findViewById<View>(id)?.apply { isClickable=true; setOnClickListener { /* 小游戏单项暂不跳转。 */ } } }
  listOf(${Array.from({length:15},(_,i)=>'R.id.mineInstall'+i).join(',')}).forEachIndexed { i,id->root.findViewById<View>(id)?.setOnClickListener { onNavigate("install:"+i) } }
  listOf(${Array.from({length:6},(_,i)=>'R.id.mineWallpaper'+i).join(',')}).forEachIndexed { i,id->root.findViewById<View>(id)?.setOnClickListener { wallpaperContentIds.getOrNull(i)?.let{onNavigate("wallpaper:"+it)} } }
 }
 data class ManagedApp(val id:String,val icon:Int,val state:String="waiting")
 fun setProfile(loggedIn:Boolean,nickname:String,account:String) {
  root.findViewById<TextView>(R.id.mineNickname).text=if(loggedIn)nickname else "点击登录"
  val masked=if(account.contains("@")) { val local=account.substringBeforeLast("@"); val hidden=minOf(6,if(local.length<=2)1 else local.length-2); val left=(local.length-hidden+1)/2; local.take(left)+"*".repeat(hidden)+local.drop(left+hidden)+"@"+account.substringAfterLast("@") } else account.take(3)+"****"+account.takeLast(4)
  root.findViewById<TextView>(R.id.mineAccount).text=if(loggedIn)masked else "登录账号尊享更多优质服务"
  root.findViewById<ImageView>(R.id.mineAvatar).setImageResource(if(loggedIn) R.drawable.${avatar.split('/')[1]} else R.drawable.${anonymous.split('/')[1]})
  root.findViewById<View>(R.id.mineProfile).setOnClickListener { if(!loggedIn)onNavigate("login") }
 }
 fun setManagementState(updateCount:Int,downloadCount:Int) {
  val count=updateCount.coerceAtMost(99)
  root.findViewById<TextView>(R.id.mineUpdatesCopy).text=if(updateCount==0)"暂无待更新" else "\${count}个应用未更新"
  root.findViewById<TextView>(R.id.mineUpdateBadge).text=count.toString()
  root.findViewById<View>(R.id.mineUpdateBadge).visibility=if(updateCount==0)View.GONE else View.VISIBLE
  root.findViewById<TextView>(R.id.mineDownloadsCopy).text=if(downloadCount==0)"暂无任务" else "\${downloadCount}个任务"
  root.findViewById<ImageView>(R.id.mineUpdatesIcon).setImageResource(if(updateCount==0)R.drawable.${emptyUpdates.split('/')[1]} else R.drawable.${updateFirst.split('/')[1]})
  root.findViewById<ImageView>(R.id.mineDownloadsIcon).setImageResource(if(downloadCount==0)R.drawable.${emptyDownloads.split('/')[1]} else R.drawable.${xhs.split('/')[1]})
  root.findViewById<View>(R.id.mineUpdatesBack).visibility=if(updateCount>1)View.VISIBLE else View.GONE
  root.findViewById<View>(R.id.mineDownloadsBack).visibility=if(downloadCount>1)View.VISIBLE else View.GONE
 }
 fun setManagementData(orderedUpdates:List<ManagedApp>,orderedTasks:List<ManagedApp>) {
  val updates=orderedUpdates.filter{it.state !in setOf("installed","ignored")}
  val tasks=orderedTasks.filter{it.state !in setOf("installed","deleted")}
  setManagementState(updates.size,tasks.size)
  listOf(Triple(updates,R.id.mineUpdatesIcon,R.id.mineUpdatesBack),Triple(tasks,R.id.mineDownloadsIcon,R.id.mineDownloadsBack)).forEach{(items,front,back)->
   items.getOrNull(0)?.let{root.findViewById<ImageView>(front).setImageResource(it.icon)}
   items.getOrNull(1)?.let{root.findViewById<ImageView>(back).setImageResource(it.icon)}
  }
 }
 fun setStorage(totalGb:Double,freeGb:Double,unusedCandidateSizesMb:List<Double>) {
  val mb=unusedCandidateSizesMb.sum()
  val amount=if(mb<1024)"\${kotlin.math.floor(mb).toLong()} MB" else String.format(java.util.Locale.ROOT,"%.2f GB",mb/1024)
  root.findViewById<TextView>(R.id.mineCleanupSummary).text="\${unusedCandidateSizesMb.size}个应用推荐卸载，共\${amount}"
  val free=freeGb.toString();val line="存储空间：\${free}GB可用/ \${totalGb}GB";val span=SpannableString(line)
  if(freeGb<totalGb*0.2)span.setSpan(ForegroundColorSpan(root.resources.getColor(R.color.functional_red_6)),5,5+free.length,Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
  root.findViewById<TextView>(R.id.mineStorageCapacity).text=span
 }

}
`;
 }else{
  aliases.page_dialog_width=`${dp('width_button_progress')+dp('width_button_progress_half')}dp`;
  aliases.page_dialog_body_height=`${dp('size_body_14')*1.5}dp`;
  aliases.page_dialog_check_height=`${dp('size_body_14')*1.5+dp('g_list_item_2')*2}dp`;
  const warning=await raster('public/icons/figma/ic_warning_circle.svg','warning');
  const used=`<LinearLayout ${match} android:orientation="vertical" android:background="@drawable/page_card" android:padding="@dimen/size_24"><LinearLayout ${match} android:gravity="center_vertical">${text('56.5 GB','android:layout_width="0dp" android:layout_weight="1" android:textSize="@dimen/size_title_24"').replace('android:layout_width="wrap_content" ','')}${text('/ 256 GB','','PageSecondary')}${button('深度清理','storageDeepClean')}</LinearLayout><LinearLayout android:layout_width="match_parent" android:layout_height="@dimen/size_12" android:layout_marginTop="@dimen/size_16"><View android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="12" android:background="@color/functional_green_6"/><View android:layout_width="0dp" android:layout_height="match_parent" android:layout_weight="26" android:background="@color/ui_basic_fill_element_3"/><Space android:layout_width="0dp" android:layout_height="0dp" android:layout_weight="62"/></LinearLayout>${text('应用12%    其他26%','','PageSecondary')}</LinearLayout>`.replace('android:layout_marginTop="@dimen/size_16"','android:layout_marginTop="@dimen/p_list_item_2"');
  const filters=`<HorizontalScrollView ${match} android:scrollbars="none"><RadioGroup android:id="@+id/storageFilters" ${wrap} android:orientation="horizontal" android:checkedButton="@id/storageFilter0">${['全部','近30天未使用（3）','占用超过 1GB（2）'].map((label,i)=>`<RadioButton android:id="@+id/storageFilter${i}" ${wrap} style="@style/PageText" android:button="@null" android:background="@drawable/page_chip" android:padding="@dimen/size_12" android:text="${label}"/>`).join('')}</RadioGroup></HorizontalScrollView>`;
  const module8=(body)=>`<LinearLayout ${match} android:orientation="vertical" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2">${body}</LinearLayout>`;
  layout('lenovo_storage_usage',`<LinearLayout ${ns} ${match} android:orientation="vertical">${module8(used)}${module8(filters)}</LinearLayout>`);
  layout('lenovo_storage_app_item',`<LinearLayout ${ns} android:layout_width="match_parent" android:layout_height="@dimen/h_xl" android:gravity="center_vertical" android:padding="@dimen/size_12">${image(appAssets[0],'size_56','android:id="@+id/storageAppIcon"')}<LinearLayout android:layout_width="0dp" android:layout_height="wrap_content" android:layout_weight="1" android:orientation="vertical" android:layout_marginStart="@dimen/size_12">${text(pool.app[0].name,'android:id="@+id/storageAppName"')}${text('90M ｜ 版本 7.8.40','android:id="@+id/storageAppMeta"','PageSecondary')}${text('1天前','android:id="@+id/storageAppDays"','PageSecondary')}</LinearLayout><CheckBox android:id="@+id/storageSelected" ${wrap} android:buttonTint="@color/functional_green_6" android:contentDescription="选择应用"/></LinearLayout>`);
  const sampleRows=Array.from({length:12},()=>'<include layout="@layout/lenovo_storage_app_item"/>').join('');
  layout(`lenovo_${id}_content`,`<ScrollView ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:clipToPadding="false" android:paddingBottom="@dimen/page_tail" android:scrollbars="none"><LinearLayout ${match} android:orientation="vertical" android:paddingStart="@dimen/page_margin" android:paddingEnd="@dimen/page_margin"><include layout="@layout/lenovo_storage_usage"/><LinearLayout android:id="@+id/storageAppList" ${match} android:orientation="vertical" android:paddingTop="@dimen/p_list_item_2" android:paddingBottom="@dimen/p_list_item_2"><LinearLayout ${match} android:orientation="vertical" android:background="@drawable/page_card">${sampleRows}</LinearLayout></LinearLayout></LinearLayout></ScrollView>`);
  layout('lenovo_storage_bottom',`<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="@dimen/page_bottom" android:padding="@dimen/size_12"><Button android:id="@+id/storageUninstall" style="@style/PageButton" android:layout_width="@dimen/width_button_progress" android:layout_height="@dimen/h_l1" android:layout_gravity="center" android:text="一键卸载" android:background="@drawable/page_primary" android:textColor="@color/on_accent_default"/></FrameLayout>`);
  for(const [qual,pad]of [['layout',false],['layout-sw600dp',true]])layout('lenovo_storage_dialog',pad ? `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent"><LinearLayout android:layout_width="@dimen/page_dialog_width" android:layout_height="wrap_content" android:layout_gravity="center" android:background="@drawable/page_dialog" android:paddingTop="@dimen/size_16" android:orientation="vertical"><LinearLayout ${match} android:gravity="center" android:orientation="vertical" android:padding="@dimen/size_24"><LinearLayout ${match} android:gravity="center" android:paddingTop="@dimen/p_list_item_1" android:paddingBottom="@dimen/size_16">${image(warning,'h_l1').replace('@drawable/page_icon','@android:color/transparent')}</LinearLayout><TextView android:id="@+id/storageDialogTitle" android:layout_width="match_parent" android:layout_height="@dimen/size_24" style="@style/PageText" android:gravity="center" android:text="卸载应用" android:textSize="@dimen/size_title_20" android:textStyle="bold" android:includeFontPadding="false"/><TextView android:layout_width="match_parent" android:layout_height="@dimen/page_dialog_body_height" style="@style/PageText" android:gravity="center" android:layout_marginTop="@dimen/p_list_item_2" android:text="将卸载应用并删除所有应用数据" android:textSize="@dimen/size_body_14" android:includeFontPadding="false"/></LinearLayout><LinearLayout ${match} android:gravity="center" android:paddingBottom="@dimen/size_20"><CheckBox android:id="@+id/storageAgreement" android:layout_width="wrap_content" android:layout_height="@dimen/page_dialog_check_height" style="@style/PageText" android:textSize="@dimen/size_body_14" android:minHeight="0dp" android:buttonTint="@color/functional_green_6" android:text="卸载后聊天记录、文件等数据将无法恢复"/></LinearLayout><LinearLayout ${match} android:orientation="horizontal" android:paddingStart="@dimen/size_20" android:paddingEnd="@dimen/size_20" android:paddingBottom="@dimen/size_20">${button('取消','storageCancel').replace('android:layout_width="wrap_content"','android:layout_width="0dp" android:layout_weight="1"').replace('@dimen/h_m2','@dimen/h_l1').replace('android:text="取消"','android:text="取消" android:textColor="@color/ui_basic_text_1" android:textSize="@dimen/size_button_16"')}${button('确认卸载','storageConfirm',true).replace('android:layout_width="wrap_content"','android:layout_width="0dp" android:layout_weight="1" android:layout_marginStart="@dimen/size_12"').replace('@dimen/h_m2','@dimen/h_l1').replace('android:text="确认卸载"','android:text="确认卸载" android:textSize="@dimen/size_button_16"')}</LinearLayout></LinearLayout></FrameLayout>` : `<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent"><LinearLayout android:layout_width="${pad?'@dimen/page_dialog_width':'match_parent'}" android:layout_height="wrap_content" android:layout_gravity="${pad?'center':'bottom'}" android:background="@drawable/page_dialog" android:padding="@dimen/size_24" android:orientation="vertical">${image(warning,'size_24','android:layout_gravity="center_horizontal"').replace('@drawable/page_icon','@android:color/transparent')}${text('卸载应用','android:id="@+id/storageDialogTitle" android:layout_gravity="center" android:textStyle="bold"')}${text('将卸载应用并删除所有应用数据','android:layout_gravity="center"','PageSecondary')}<CheckBox android:id="@+id/storageAgreement" ${match} style="@style/PageSecondary" android:text="卸载后聊天记录、文件等数据将无法恢复" android:maxLines="3" android:buttonTint="@color/functional_green_6"/><LinearLayout ${match}>${button('确认卸载','storageConfirm').replace('@drawable/page_button_selector','@drawable/page_danger').replace('android:text="确认卸载"','android:text="确认卸载" android:background="@drawable/page_danger" android:textColor="@color/on_accent_default"')}${button('取消','storageCancel')}</LinearLayout></LinearLayout></FrameLayout>`,qual);
  const samples=pool.app.slice(0,12).map((a,i)=>{const mb=i>=3&&i<6?[256,312,190][i-3]:i<2?[2458,1843][i]:(String(a.appId||a.name).length*17+i*13)%120+40;return `App(${kstr(a.appId||a.name)},${kstr(a.name)},R.drawable.${appAssets[i].split('/')[1]},${mb},${i>=3&&i<6?[45,68,92][i-3]:i*2+1})`;});
  binderSource=`package ${namespace}
import android.app.Dialog
import android.view.*
import android.widget.*
class StoragePageBinder(private val root:View, private val onUninstall:(List<App>)->Unit, private val onDeepClean:()->Unit) {
 data class App(val id:String,val name:String,val icon:Int,val sizeMb:Int,val days:Int)
 companion object { fun sampleApps()=listOf(${samples.join(',')}) }
 private val context get()=root.context
 private var apps=emptyList<App>()
 private var filter=0
 private val selected=mutableSetOf<String>()
 init {
  root.findViewById<RadioGroup>(R.id.storageFilters).setOnCheckedChangeListener { _,id ->
   filter=when(id){R.id.storageFilter1->1;R.id.storageFilter2->2;else->0}
   selected.clear(); if(filter>0)selected.addAll(visible().map{it.id}); render()
  }
  root.findViewById<View>(R.id.storageDeepClean).setOnClickListener{onDeepClean()}
  root.findViewById<View>(R.id.storageUninstall).setOnClickListener{if(selected.isNotEmpty())confirm()}
 }
 fun submit(items:List<App>) {apps=items.toList();selected.retainAll(apps.map{it.id}.toSet());render()}
 fun selectFilter(index:Int){root.findViewById<RadioGroup>(R.id.storageFilters).check(listOf(R.id.storageFilter0,R.id.storageFilter1,R.id.storageFilter2)[index])}
 private fun visible():List<App> = when(filter){1->apps.filter{it.days>30};2->apps.filter{it.sizeMb>1024};else->apps}
 private fun render(){
  val list=root.findViewById<LinearLayout>(R.id.storageAppList);list.removeAllViews()
  visible().forEachIndexed{i,app->
   val row=LayoutInflater.from(context).inflate(R.layout.lenovo_storage_app_item,list,false)
   row.findViewById<ImageView>(R.id.storageAppIcon).setImageResource(app.icon)
   row.findViewById<TextView>(R.id.storageAppName).text=app.name
   row.findViewById<TextView>(R.id.storageAppMeta).text=(if(filter==2)String.format(java.util.Locale.ROOT,"%.1f GB",app.sizeMb/1024.0)else "\${app.sizeMb}M")+" ｜ 版本 7.8.\${40+i}"
   row.findViewById<TextView>(R.id.storageAppDays).text="\${app.days}天前"
   val box=row.findViewById<CheckBox>(R.id.storageSelected);box.isChecked=selected.contains(app.id)
   box.setOnCheckedChangeListener{_,checked->if(checked)selected.add(app.id)else selected.remove(app.id);updateBottom()}
   row.setOnClickListener{box.isChecked=!box.isChecked};list.addView(row)
  };updateBottom()
 }
 private fun updateBottom(){
  val chosen=visible().filter{selected.contains(it.id)}
  val total=chosen.sumOf{it.sizeMb}
  val amount=if(total>=1024)String.format(java.util.Locale.ROOT,"%.2f GB",total/1024.0) else "\${total}MB"
  root.findViewById<Button>(R.id.storageUninstall).apply{isEnabled=chosen.isNotEmpty();text=if(chosen.isEmpty())"一键卸载" else "一键卸载（\${chosen.size}个，\${amount}）"}
 }

 @Suppress("DEPRECATION") private fun color(id:Int)=context.resources.getColor(id)
 private fun confirm(){
  val pad=context.resources.configuration.smallestScreenWidthDp>=600
  val dialog=Dialog(context);dialog.requestWindowFeature(Window.FEATURE_NO_TITLE)
  val view=LayoutInflater.from(context).inflate(R.layout.lenovo_storage_dialog,null)
  view.findViewById<TextView>(R.id.storageDialogTitle).text="卸载 \${selected.size} 个应用"
  val confirm=view.findViewById<Button>(R.id.storageConfirm);confirm.isEnabled=false
  view.findViewById<CheckBox>(R.id.storageAgreement).setOnCheckedChangeListener{_,checked->confirm.isEnabled=checked}
  view.findViewById<View>(R.id.storageCancel).setOnClickListener{dialog.dismiss()}
  confirm.setOnClickListener{val chosen=visible().filter{selected.contains(it.id)};dialog.dismiss();onUninstall(chosen);selected.clear();render()}
  dialog.setContentView(view);dialog.window?.apply{setBackgroundDrawableResource(android.R.color.transparent);addFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND);setDimAmount(android.graphics.Color.alpha(color(R.color.page_dialog_scrim))/255f)}
  dialog.show();dialog.window?.setLayout(ViewGroup.LayoutParams.MATCH_PARENT,ViewGroup.LayoutParams.MATCH_PARENT)
 }
}
`;
 }
 const footer=screenId==='uninstall'?'<include layout="@layout/lenovo_storage_bottom" android:layout_width="match_parent" android:layout_height="@dimen/page_bottom" android:layout_gravity="bottom"/>':'';
 layout(`lenovo_${id}`,`<FrameLayout ${ns} android:layout_width="match_parent" android:layout_height="match_parent" android:background="@color/ui_basic_bg_base_1"><include layout="@layout/lenovo_${id}_content" android:layout_width="match_parent" android:layout_height="match_parent" android:layout_marginTop="@dimen/page_top"/><include layout="@layout/lenovo_list_section_title_bar"/>${footer}</FrameLayout>`);
 for(const [qual,columns]of [['values',1],['values-sw600dp',2],['values-sw600dp-land',3]]){
  const entries=[`<integer name="page_columns">${columns}</integer>`];
  if(columns>1){entries.push('<dimen name="page_margin">@dimen/spacing_screen_margin_pad</dimen>');
   if(screenId==='mine'){const width=Math.round(((columns===2?800:1280)-dp('spacing_screen_margin_pad')-columns*dp('spacing_list_item_gap_pad')-(dp('spacing_screen_margin_pad')/2+dp('size_12')))/columns);entries.push(`<dimen name="page_explore_width">${width}dp</dimen>`,'<dimen name="page_explore_gap">@dimen/spacing_list_item_gap_pad</dimen>',`<dimen name="page_wallpaper_height">${dp('h_xl')+dp('size_40')}dp</dimen>`);}}
  write(`${r}/${qual}/page_config.xml`,resources(entries));
 }
 for(const [key,value]of Object.entries(aliases))extraTokens.set('dimen/'+key,{type:'dimen',name:key,value});
 // 文字收拢为原生 strings，固定中文样件与业务数值在 binder 契约中声明。
 const strings=new Map();
 for(const f of files(path.join(out,r)).filter(f=>f.endsWith('.xml'))){
  let source=fs.readFileSync(f,'utf8');
  source=source.replace(/android:(text|contentDescription)="([^@][^"]*)"/g,(_,attribute,value)=>{if(!strings.has(value))strings.set(value,'page_text_'+strings.size);return `android:${attribute}="@string/${strings.get(value)}"`;});
  fs.writeFileSync(f,source);
 }
 write(`${r}/values/strings.xml`,resources([...strings].map(([value,key])=>`<string name="${key}">${value.replaceAll("'","\\'")}</string>`)));
 const localNames=new Set([...strings.values()]);
 const needed=new Map();
 const collect=(type,key)=>{
  const k=type+'/'+key;if(needed.has(k)||localNames.has(key))return;
  if(key.startsWith('page_')&&!extraTokens.has(k))return;
  const item=extraTokens.get(k)||tokenMap.get(k)||(type==='color'&&tokenMap.get('color/'+key+'_light')?{type,name:key,value:tokenMap.get('color/'+key+'_light').value}:null);
  if(!item)throw new Error('Unresolved native token '+k);needed.set(k,item);
  for(const m of item.value.matchAll(/@(color|dimen|string)\/([a-z0-9_]+)/g))collect(m[1],m[2]);
 };
 const nativeXml=files(path.join(out,r)).filter(f=>f.endsWith('.xml')).map(f=>fs.readFileSync(f,'utf8')).join('\n');
 for(const m of nativeXml.matchAll(/@(color|dimen|string)\/([a-z0-9_]+)/g))collect(m[1],m[2]);
 for(const key of extraTokens.keys()){const [type,name]=key.split('/');collect(type,name);}
 if(screenId==='uninstall'){
  const light=tokenMap.get('color/ui_advanced_scrim_sheet_light').value;
  const dark=tokenMap.get('color/ui_advanced_scrim_dialog_alert_dark').value;
  write(`${r}/values/dialog_scrim.xml`,resources([`<color name="page_dialog_scrim">${light}</color>`]));
  write(`${r}/values-night/dialog_scrim.xml`,resources([`<color name="page_dialog_scrim">#${Math.round(255 * 0.7).toString(16)}${dark.slice(3)}</color>`]));
 }
 const definition=t=>`<${t.type} name="${t.name}">${t.value}</${t.type}>`;
 write(`${r}/values/page_tokens.xml`,resources([...needed.values()].map(definition)));
 write(`${r}/values-night/page_colors.xml`,resources([...needed.values()].filter(t=>t.type==='color').map(t=>({...t,value:tokenMap.get('color/'+t.name+'_dark')?.value||t.value})).map(definition)));
 write('tokens/code.xml',resources([...needed.values()].map(definition)));
 write('tokens/SOURCES.json',JSON.stringify({sources:['generated/android/code.xml','generated/android/component-resources.xml','src/device-preview.css'],aliases,scrimSource:'标准弹窗：Sheet / 深色 Dialog Alert 70%',integerRounding:'round((container-screen_margin-N*gap-targetPeek)/N)'},null,2));
 write('android/kotlin/'+binder,binderSource);
 write('android/AndroidManifest.xml',xml(`<manifest ${ns}/>`));
 write('android/settings.gradle.kts',`pluginManagement { repositories { google(); mavenCentral(); gradlePluginPortal() } }\ndependencyResolutionManagement { repositories { google(); mavenCentral() } }\nrootProject.name = "${project}"\n`);
 write('android/build.gradle.kts',`plugins { id("com.android.library") version "8.7.3"; id("org.jetbrains.kotlin.android") version "2.0.21" }\nandroid { namespace="${namespace}"; compileSdk=35; defaultConfig { minSdk=21 }; sourceSets["main"].apply { manifest.srcFile("AndroidManifest.xml"); res.setSrcDirs(listOf("res")); java.setSrcDirs(listOf("kotlin")) }; compileOptions { sourceCompatibility=JavaVersion.VERSION_17; targetCompatibility=JavaVersion.VERSION_17 }; kotlinOptions { jvmTarget="17" } }\n`);
 for(const f of files(path.join(root,'scripts/download-manager-native')))copy(f,'android/'+path.relative(path.join(root,'scripts/download-manager-native'),f));
 fs.chmodSync(path.join(out,'android/gradlew'),0o755);
 await buildPageDemo({root,out,tmp,id,screenId,title:name,pool:screenId==='mine'?pool:{app:pool.app.slice(0,12)}});
 writeScopedGlobalRule(root,out,id,group);
 copy(path.join(root,'../../05-docs/delivery-package-standard.md'),'docs/DELIVERY_STANDARD.md');
 write('docs/ASSET_SOURCES.json',JSON.stringify([...assetSources.values()],null,2));
 const states=screenId==='mine'?['default','no-updates/no-tasks','logged-out']:['all','unused-30-days','over-1gb','selected','confirmation'];
 const spec={id,version:'1.0.0',group_type_code:id,group_type_name:group,name,androidLayout:`${r}/layout/lenovo_${id}.xml`,layoutDependencies:files(path.join(out,r)).filter(f=>f.endsWith('.xml')&&path.basename(path.dirname(f)).startsWith('layout')).map(f=>path.relative(out,f)),boards:[{frame:'phone',width:360,height:800},{frame:'pad-portrait',width:800,height:1280},{frame:'pad-landscape',width:1280,height:800}],themes:['light','dark'],states,variants:{screenMarginPhone:dp('spacing_screen_margin_phone'),screenMarginPad:dp('spacing_screen_margin_pad'),rowHeight:dp('h_xl'),...(screenId==='uninstall'?{padDialogWidth:480,padDialogHeight:306}:{}),businessFooter:screenId==='mine'?0:dp('h_l1')+dp('size_24')},rules,horizontalRule:'docs/GLOBAL_CARD_RULE.md',horizontalCards:screenId==='mine'?{groupRows:3,count:15,widths:Object.fromEntries([['phone',360,1],['pad-portrait',800,2],['pad-landscape',1280,3]].map(([f,w,n])=>{const m=dp(n===1?'spacing_screen_margin_phone':'spacing_screen_margin_pad'),g=dp(n===1?'spacing_list_item_gap_phone':'spacing_list_item_gap_pad');return [f,horizontalCardWidth(w,n,m,g,m/2+dp('size_12'))]})),gaps:{phone:dp('spacing_list_item_gap_phone'),pad:dp('spacing_list_item_gap_pad')},actualPeek:{phone:20,'pad-portrait':26,'pad-landscape':26}}:null,demo:{entry:'demo/index.html',source:'src/device-preview.jsx',contentOnly:true,offline:true},namespace,nativeDependencies:[{id:'org.jetbrains.kotlin:kotlin-stdlib',version:'2.0.21'}],figma:{file:'JakQ1Sd8r5p7GmDxsX2CyR',nodes:config.figma}};
 const docs={
  'README.md':`# ${name} · 独立交付包\n\n${id} / ${group}\n\n双击 demo/index.html 打开单文件离线纯内容原型，支持三画板平铺/独立视口/深浅色。其他页面只回调宿主，不包含在包内。android/ 是可独立 assembleRelease 的 Android Library；JDK17、Gradle8.9、compileSdk35、minSdk21。配置 Android SDK 后执行 ./gradlew assembleRelease。已验证的 AAR 在 android/artifacts/。首次原生构建需联网获取 Gradle/Maven，离线 Demo 无网络依赖。\n\n原生标题栏、内容两层分离；res/ 限定目录自动处理 Pad 和方向。tokens/code.xml 为来源快照，不要与 res/values/page_tokens.xml 重复导入。直接使用 AAR 时还需 implementation("org.jetbrains.kotlin:kotlin-stdlib:2.0.21")。字体 HYQiHei 需宿主提供授权资源，否则系统回退。\n\n规格见 spec.json / manifest/spec.json，完整文件指纹见 DELIVERY_MANIFEST.json。`,
  'ADAPTATION_RULES.md':`# 适配规则\n\ngroup_type_code: ${id}\ngroup_type_name: ${group}\n\n${rules}\n\n${screenId==='mine'?'Phone管理卡纵向；Pad管理卡与空间入口并排；Pad横屏小游戏与壁纸并排。小游戏Phone5项/Pad8项；壁纸Phone4张/Pad竖6张/Pad横5张；其他服务Phone4列/Pad8列；继续探索15个应用按3行组横滑。':'存储用量与筛选通栏；应用12行，多选状态独立；近30天未使用3项、超过1GB2项；确认卸载需勾选不可恢复声明。Pad弹窗居中固定480dp且使用标准遮罩，Phone底部弹窗。'}\n\n横滑卡宽取整；实际整数余量为最终露边，详见 GLOBAL_CARD_RULE.md。`,
  'CHANGELOG.md':`# 变更记录\n\n${new Date().toISOString()}\n\n按用户附件v1.0及已确认的纯内容离线/原生生成标准重新独立导出。`,
  'docs/IMPLEMENTATION.md':`# 实现契约\n\n${id} / ${group}\n\nDemo直接构建当前页面与既有组件、样式，不另造卡片。移除状态栏、宿主顶栏、系统手势条；模块业务操作保留。模块路由仅通过宿主事件说明，不嵌入目标页。\n\n${screenId==='mine'?'MinePageBinder(root,onNavigate) 接收含标题/内容插槽的根。setManagementData(orderedUpdates,orderedTasks) 绑定同序列表，数量不受前两个图标限制；更新显示99封顶，仅安装成功或忽略后从更新候选移出，删除下载不会代表更新完成。setProfile绑定登录态、昵称与脱敏账号；setStorage绑定同一近30天推荐集合的size汇总和真实容量。宿主按回调打开更新、下载、空间管理及服务。recommend/install/minigame/wallpaper 路由在宿主实现。':'StoragePageBinder(root,onUninstall,onDeepClean)；submit(List<App>)绑定应用。sampleApps()为随包真实图标样例。筛选和勾选驱动数量/大小；确认勾选后才向宿主请求卸载。Demo只演示交互，不卸载系统应用；成功/失败/权限由宿主真实服务处理并重新submit。'}\n\n源码数据与业务服务边界见 XML_RESTORATION.md。`,
  'docs/REFERENCES.md':`# 设计与代码来源\n\n${id} / ${group}\n\nFigma文件 JakQ1Sd8r5p7GmDxsX2CyR；节点 ${config.figma}。代码 src/device-preview.jsx、src/screens/index.js、src/screens/bands.js 和已登记基础组件。图标/头像/壁纸来自既有素材，见 ASSET_SOURCES.json。Token来源见 tokens/SOURCES.json。交付规则附件镜像 DELIVERY_STANDARD.md；GLOBAL_CARD_RULE.md根据附件公式及项目已有露边规则整理，原引用文件在本轮开始时缺失。`,
  'docs/VISUAL_ACCEPTANCE.md':`# 验收\n\n构建检查 XML语法、资源链接、Kotlin编译、Gradle AAR、模块隔离、清单与ZIP。实际编译结果在 NATIVE_COMPILE.json。浏览器结果独立记录，不用编译替代真机视觉验收。\n\n范围：三画板、深浅模式、页面状态、按压/横滑、整数宽度、露边与滚动留白、模块交互与弹窗、本地素材完整性。file协议受浏览器工具限制时如实记录，不宣称实测通过。`,
  'docs/XML_RESTORATION.md':`# XML还原与接入\n\n入口 ${spec.androidLayout} include 标题栏及内容XML；宿主系统栏/安全区不要放进内容布局。可把 android/ 作为Library接入，或合入res/与kotlin/并调整namespace。运行 ./gradlew assembleRelease 可生成AAR。\n\n${screenId==='mine'?'实例化 MinePageBinder 后调用setManagementData传入当前统一排序列表，并用setProfile绑定用户状态。setManagementState仅为兼容的计数演示接口，不代替实际取图列表。setStorage的候选仅为近30天未使用的推荐集合；低于20%只高亮可用容量数字。setWallpaperContentIds需绑定真实内容标识后再导航，未绑定不以位置索引伪造内容ID。uninstall:unused30回调表示进入空间清理、选择近30天未使用并全选；uninstall整卡回调保持默认筛选。':'实例化 StoragePageBinder 后submit(sampleApps())；去清理入口在submit后调用selectFilter(1)，选中近30天未使用并勾选全部同源推荐集合；整卡入口保持默认筛选0。onUninstall 回调接真实卸载服务；不可恢复勾选仅本次弹窗有效，重开需重新确认。遮罩沿用标准弹窗规则，浅色 Sheet，深色 70%，无模糊。'}\n\n从源码模块接入由Kotlin插件提供stdlib，直接引用AAR需显式添加 kotlin-stdlib:2.0.21。字体授权由宿主负责。真机视觉、真实服务权限与失败处理在宿主验收。`,
 };
 for(const [p,v]of Object.entries(docs))write(p,v+'\n');
 const report=verifyNative(out,{namespace,binder,project});write('docs/NATIVE_COMPILE.json',JSON.stringify(report,null,2));spec.nativeArtifact=report.aar;
 write('spec.json',JSON.stringify(spec,null,2)+'\n');write('manifest/spec.json',JSON.stringify(spec,null,2)+'\n');
 const xmlFiles=files(path.join(out,'android/res')).filter(f=>f.endsWith('.xml'));for(const f of xmlFiles)execFileSync('xmllint',['--noout',f]);
 for(const f of files(out).filter(f=>/\.(html|xml|json|md|kt|kts)$/.test(f))){const ids=[...fs.readFileSync(f,'utf8').matchAll(/\bv2_[a-z0-9_]+/g)].map(m=>m[0]);if(ids.some(x=>x!==id))throw new Error('Module isolation failed '+f);}
 write('VALIDATION.json',JSON.stringify({xmlSyntax:true,xmlFiles:xmlFiles.length,resourceClosure:report.aapt2Link,nativeCompile:report.kotlinCompile,gradleAarBuild:report.gradleAarBuild,moduleIsolation:true,browserAcceptance:'pending',fileProtocolBrowserTest:'blocked_by_browser_tool_policy'},null,2));
 const all=files(out);write('DELIVERY_MANIFEST.json',JSON.stringify({package:id,version:'1.0.0',group_type_code:id,group_type_name:group,generatedAt:new Date().toISOString(),androidLayout:spec.androidLayout,files:all.map(f=>path.relative(out,f)).concat('DELIVERY_MANIFEST.json').sort(),sha256:Object.fromEntries(all.map(f=>[path.relative(out,f),crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex')]))},null,2));
 const zip=out+'.zip';fs.rmSync(zip,{force:true});execFileSync('zip',['-qr',zip,id],{cwd:path.dirname(out)});execFileSync('unzip',['-t',zip],{stdio:'pipe'});fs.rmSync(tmp,{recursive:true,force:true});
 console.log(JSON.stringify({package:id,path:zip,bytes:fs.statSync(zip).size,native:report.gradleAarBuild}));
}
