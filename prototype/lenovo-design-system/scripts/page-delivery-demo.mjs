import fs from 'node:fs';
import path from 'node:path';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import sharp from 'sharp';
import * as screenData from '../src/screens/index.js';
const { SCREENS }=screenData;
export const horizontalCardWidth=(viewport,n,margin,gap,peek)=>Math.round((viewport-margin-n*gap-peek)/n);
export function packageDemoFont(root,out) {
  const bytes=fs.readFileSync(path.join(root,'band-demo/src/assets/fonts/D-DIN Exp Bold.ttf'));
  const directory=path.join(out,'demo/fonts');fs.mkdirSync(directory,{recursive:true});
  fs.writeFileSync(path.join(directory,'D-DIN-Exp-Bold.ttf'),bytes);
  return `@font-face{font-family:"D-DIN Exp";src:url("data:font/ttf;base64,${bytes.toString('base64')}") format("truetype");font-style:normal;font-weight:100 900;font-display:block;}`;
}
export async function buildPageDemo({root,out,tmp,id,screenId,title,pool={app:[]},screenIds=[screenId],demoSource=null,demoStyles="",extraAssets=[]}) {
 const files=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(e=>e.isDirectory()?files(path.join(dir,e.name)):[path.join(dir,e.name)]);
 const write=(p,data)=>{const f=path.join(out,p);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);};
  // 离线纯内容 Demo。构建期裁掉宿主壳层；交付 HTML 为经典脚本，无模块加载、fetch 或外链。
  const src=path.join(root,'src');
  const extra = ['downloads','install-history'].includes(screenId)?[]:screenId==='mine'?[['public/device-preview/mine','/device-preview/mine/'],['public/icons/figma/minigames','/icons/figma/minigames/'],['generated/device-preview/media/apps','/generated/device-preview/media/apps/']]:[['generated/device-preview/media/apps','/generated/device-preview/media/apps/'],['public/icons/figma/ic_warning_circle.svg','/icons/figma/ic_warning_circle.svg']];
  const assetMap={};
  for(const [directory,prefix] of [['icons','/icons/'],...(screenId==='install-history'?[]:[['public/device-preview/mine/profile/ic_user_outline.svg','/device-preview/mine/profile/ic_user_outline.svg'],['public/tag/recommend-label.svg','/tag/recommend-label.svg']]),['public/fonts','/fonts/'],...(screenId==='downloads'?[['public/device-preview/downloads','/device-preview/downloads/']]:screenId==='mine'?[['public/device-preview/downloads/xiaohongshu.png','/device-preview/downloads/xiaohongshu.png'],...Array.from({length:3},(_,i)=>['public/device-preview/mine-management/updates-'+i+'.png','/device-preview/mine-management/updates-'+i+'.png'])]:[]),...extra,...extraAssets]) {
    for(const f of (fs.statSync(path.join(root,directory)).isDirectory()?files(path.join(root,directory)):[path.join(root,directory)])) {
      const ext=path.extname(f); let mime={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf'}[ext];
      if(ext==='.png')mime=(await sharp(f).metadata()).format==='jpeg'?'image/jpeg':'image/png';
      if(mime&&mime.startsWith('font/')){const dest=path.join(out,'demo/fonts',path.basename(f));fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f,dest);}
      if(mime)assetMap[prefix+(fs.statSync(path.join(root,directory)).isDirectory()?path.relative(path.join(root,directory),f).split(path.sep).join('/'):'')]='data:'+mime+';base64,'+fs.readFileSync(f).toString('base64');
    }
  }
  const demoEntry=path.join(tmp,'entry.jsx');
  const selectedScreens=SCREENS.filter(s=>screenIds.includes(s.id)).map(s=>({...s,nav:null,shell:{bottomAction:s.shell?.bottomAction,segmentedTab:s.shell?.segmentedTab,homeIndicator:false}}));
  const bandTypes=new Set();const gather=list=>(list||[]).forEach(b=>{bandTypes.add(b.type);if(b.left)gather([b.left,b.right]);});selectedScreens.forEach(s=>{gather(s.bands);Object.values(s.segmentedTabBands||{}).forEach(gather);Object.values(s.tabBands||{}).forEach(gather);});
  fs.writeFileSync(demoEntry,`import React,{useState} from ${JSON.stringify(path.join(root,'node_modules/react/index.js'))};
import {createRoot} from ${JSON.stringify(path.join(root,'node_modules/react-dom/client.js'))};
import {DeviceScreen,downloadTaskRecords} from ${JSON.stringify(path.join(src,'device-preview.jsx'))};
import {SCREENS} from ${JSON.stringify(path.join(src,'screens/index.js'))};
import {assetUrl} from ${JSON.stringify(path.join(src,'asset-url.js'))};
import './demo.css';
const screenId=${JSON.stringify(screenId)};
const original=SCREENS.find(s=>s.id===screenId);
const screen={...original,nav:null,shell:{bottomAction:original.shell.bottomAction,homeIndicator:false}};

const sourcePool=${JSON.stringify(pool)};
const pool=Object.fromEntries(Object.entries(sourcePool).map(([key,items])=>[key,items.map(a=>({...a,iconUrl:assetUrl(a.iconUrl)}))]));
const params=new URLSearchParams(location.search);
const frames=[['phone','Phone',360,800],['pad-portrait','Pad 竖屏',800,1280],['pad-landscape','Pad 横屏',1280,800]];
function Demo(){
 const [frame,setFrame]=useState(params.get('frame')||document.body.dataset.frame||'all');
 const [theme,setTheme]=useState(params.get('theme')==='dark'?'dark':'light');
 const [indexes,setIndexes]=useState(()=>Array.from({length:({default:1,two:2,multiple:5,empty:0})[params.get('state')]??1},(_,i)=>i));
 const [paused,setPaused]=useState(false),[padPaused,setPadPaused]=useState({});
 const [event,setEvent]=useState('');
 const session={indexes,setIndexes,paused,setPaused,padPaused,setPadPaused,apps:downloadTaskRecords(pool,frame!=='phone')};
 const reset=n=>{setIndexes(Array.from({length:n},(_,i)=>i));setPaused(false);setPadPaused({});};
 return <main data-theme={theme}><div className="demo-toolbar"><label>视口 <select aria-label="视口" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板平铺</option>{frames.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label>{screenId!=='uninstall'&&<label>{screenId==='mine'?'首页状态':'任务'} <select aria-label="任务" value={indexes.length} onChange={e=>reset(Number(e.target.value))}>{(screenId==='mine'?[1,0]:[0,1,2,5]).map(n=><option key={n} value={n}>{screenId==='mine'?(n?'默认状态':'无更新/无任务'):n+'个任务'}</option>)}</select></label>}<output aria-live="polite">{event}</output></div><div className="demo-boards">{frames.filter(([id])=>frame==='all'||frame===id).map(([id,label,width,height])=><section className="demo-board" key={id}><h2>{label} · {width}×{height}dp</h2><DeviceScreen screen={screen} frameId={id} theme={theme} pool={pool} interactive actions={{openScreen:route=>setEvent('宿主路由：'+route),selectNav:route=>setEvent('宿主频道：'+route),openApp:app=>setEvent('宿主应用：'+(app.name||app.appName||''))}} mineBranch={indexes.length?0:1} downloadSession={session}/></section>)}</div></main>;
}
createRoot(document.getElementById('download-delivery')).render(<Demo/>);`);
  fs.writeFileSync(path.join(tmp,'demo.css'),`html,body{margin:0;padding:0}main{min-height:100vh;background:var(--color-ui-basic-bg-base-1);color:var(--color-ui-basic-text-1);font-family:var(--font-system)}.demo-toolbar{display:flex;gap:var(--android-size-16);padding:var(--android-size-16);flex-wrap:wrap}.demo-toolbar select{font:inherit;color:inherit;background:var(--color-ui-basic-bg-base-3);padding:var(--android-size-8);border:var(--android-stroke-width) solid var(--color-ui-basic-line-1);border-radius:var(--android-r-m1)}.demo-boards{display:flex;align-items:flex-start;gap:var(--android-size-24);padding:var(--android-size-16);overflow:auto}.demo-board{flex-shrink:0}.demo-board h2{font-size:var(--android-size-title-16);margin:0 0 var(--android-size-12)}.demo-board .dp-scroll-top-overlay{display:none}.demo-board .bottom-action-demo-device{height:calc(var(--android-h-l1) + var(--android-size-24))}`);
  if(screenId==='mine') {
    const androidTokens=fs.readFileSync(path.join(root,'generated/android/code.xml'),'utf8');
    const dim=key=>parseFloat(androidTokens.match(new RegExp('<dimen name="'+key+'">([^<]+)'))?.[1]);
    const widths=[['phone',360,1],['pad-portrait',800,2],['pad-landscape',1280,3]].map(([frame,viewport,n])=>{const margin=dim(n===1?'spacing_screen_margin_phone':'spacing_screen_margin_pad'),gap=dim(n===1?'spacing_list_item_gap_phone':'spacing_list_item_gap_pad'),peek=margin/2+dim('size_12');return [frame,horizontalCardWidth(viewport,n,margin,gap,peek)];});
    fs.appendFileSync(path.join(tmp,'demo.css'),`
.demo-board .dp-frame[data-screen="mine"] .dp-ranking-track[data-kind="three"]{gap:var(--android-spacing-list-item-gap-phone);padding-inline-start:var(--android-spacing-screen-margin-phone);padding-inline-end:var(--android-spacing-screen-margin-phone)}
.demo-board .dp-frame-pad[data-screen="mine"] .dp-ranking-track[data-kind="three"]{gap:var(--android-spacing-list-item-gap-pad);padding-inline-start:var(--android-spacing-screen-margin-pad);padding-inline-end:var(--android-spacing-screen-margin-pad)}
${widths.map(([frame,width])=>'.demo-board .dp-frame[data-frame="'+frame+'"][data-screen="mine"] .dp-ranking-track[data-kind="three"] > .ranking-three{flex:0 0 '+width+'px;scroll-snap-align:start}').join('\n')}
`);
  }
  if(!demoSource&&['mine','uninstall'].includes(screenId)){const demo=await import('./management-delivery-demos.mjs');demoSource=demo.managementDemoSource({root,screen:screenId,pool});demoStyles+=demo.managementDemoStyles;}
  if(demoSource)fs.writeFileSync(demoEntry,demoSource);
  if(demoStyles)fs.appendFileSync(path.join(tmp,'demo.css'),demoStyles);
  await build({root:tmp,configFile:false,publicDir:false,define:{'process.env.NODE_ENV':JSON.stringify('production')},resolve:{alias:{react:path.join(root,'node_modules/react'),'react-dom':path.join(root,'node_modules/react-dom')}},plugins:[{
    name:'download-content-only',enforce:'pre',
    transform(source,file){
      if(file===path.join(src,'asset-url.js'))return 'const assets='+JSON.stringify(assetMap)+'; export const assetUrl=p=>assets[p]||p;';
      if(file===path.join(src,'screens/index.js'))return `export const SCREENS=${JSON.stringify(selectedScreens.map(s=>JSON.parse(JSON.stringify(s),(key,value)=>key==='moduleGroup'?undefined:value)))}; export const screenById=id=>SCREENS.find(s=>s.id===id); export const BAND_TYPES=new Set(); export const detailGroupForScreen=()=>null; ${['ACTION_TARGETS','DETAIL_ROOT','DETAIL_ROOTS','DETAIL_TABS','SCREEN_PARENTS','STARTUP_PREVIEWS','SEARCH_LADDER','SHELL_TAB_TARGETS','TAB_ROOTS','TITLE_ACTION_TARGETS'].map(k=>'export const '+k+'='+JSON.stringify(screenData[k])+';').join('')}`;
      if(file===path.join(src,'module-groups.js'))return 'export const MODULE_GROUPS=[]; export const MODULE_GROUP_IDS=new Set(); export const moduleGroupById=()=>null; export const moduleGroupIdForBand=()=>null;';
      if(file===path.join(src,'editor-detail.jsx'))return 'export const EditorDetailCard=()=>null; export const editorDetailBlocks=()=>[];';
      if(file===path.join(src,'shell-components.jsx'))return source.replace(/<div className="bottom-action-demo-home">[\s\S]*?<\/div>/g,'').replace(/export function ShellHomeIndicator\(\) \{[\s\S]*?\n\}/,'export function ShellHomeIndicator(){return null;}');
      if(file===path.join(src,'device-preview.jsx')){
        const registry=source.match(/const BANDS = \{([\s\S]*?)\n\};/);
        if(!registry)throw new Error('Missing band registry');
        const entries=[...registry[1].matchAll(/(\w+):\s*(\w+)/g)].filter(m=>bandTypes.has(m[1])).map(m=>m[1]+':'+m[2]);
        return source.replace('function downloadTaskRecords(', 'export function downloadTaskRecords(').replace(registry[0],'const BANDS={'+entries.join(',')+'};')
          .replace(/\b(?:v2_|minigame_)/g,'internal_').replace('(!embed || screen.scrollUnderChrome) && (','false && (')
          .replace('export function InteractiveDevice({','export function InteractiveDevice({\n  onHostNavigate,\n  deliveryCleanup = false,')
          .replace('useState(0);\n  /* 一级导航切换计数','useState(deliveryCleanup ? 1 : 0);\n  /* 一级导航切换计数')
          .replace('        enterToken={rootEnterToken}', '        uninstallInitialFilter={uninstallInitialFilter}\n        enterToken={rootEnterToken}')
          .replace('      if (!screenId) return;','      if (!screenId) return; if(!'+JSON.stringify(screenIds)+'.includes(screenId)){onHostNavigate?.(target);return;}')
          .replace('    selectNav: (id) => {','    selectNav: (id) => { onHostNavigate?.({channel:id}); return;')
          .replace('    openApp: (app, poolKey, cover) => {','    openApp: (app, poolKey, cover) => { onHostNavigate?.({app:app.name}); return;');
      }
      if(file===path.join(src,'main.jsx'))return source.replace(/const rootElement =[\s\S]*?\/\/ 与内容区共用/, '// 与内容区共用').replace(/const DevicePreviewPage = React.lazy\([^\n]+/, 'const DevicePreviewPage = () => null;');
      if(file===path.join(src,'styles.css'))return source.replace(/@import url\("https:[^\n]+\n/g,'');
    }
  },react()],build:{outDir:path.join(tmp,'bundle'),cssMinify:false,assetsInlineLimit:Infinity,cssCodeSplit:false,lib:{cssFileName:'delivery',entry:demoEntry,name:'DownloadContentDemo',formats:['iife'],fileName:()=> 'delivery.js'},chunkSizeWarningLimit:6000},logLevel:'error'});
  let css=files(path.join(tmp,'bundle')).filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync(f,'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g,'').replace(/[^{}]*\bv2_[^{}]*\{[^{}]*\}/g,'');
  if(['install-history','updates','downloads'].includes(screenId))css=css.replace(/[^{}]*\{[^{}]*url\(["']?(?:\/device-preview\/(?:gifts|mine\/profile)\/|\/tag\/)[^{}]*\}/g,'');
  css=css.replace(/url\((['"]?)([^)'"\n]+)\1\)/g,(whole,quote,url)=>{
    if(url.startsWith('data:')||url.startsWith('#'))return whole;
    let data=assetMap[url];
    if(!data&&url.startsWith('../icons/'))data=assetMap['/icons/'+url.slice('../icons/'.length)];
    if(!data)throw new Error('离线CSS资源未闭合: '+url);
    return 'url("'+data+'")';
  });
  css=packageDemoFont(root,out)+css;
  const js=fs.readFileSync(path.join(tmp,'bundle/delivery.js'),'utf8');
  if(/@import\s/.test(css)||files(path.join(tmp,'bundle')).filter(f=>f.endsWith('.js')).length!==1)throw new Error('离线Demo仍有动态加载');
  const html=frame=>`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} · 纯内容离线 Demo</title><style>${css.replaceAll('</style','<\\/style')}</style></head><body data-frame="${frame}"><div id="download-delivery"></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`;
  write('demo/index.html',html('all'));
  for(const frame of ['phone','pad-portrait','pad-landscape'])write('demo/'+frame+'.html',html(frame));
  const forbidden=[...new Set([...js.matchAll(/\bv2_[a-z0-9_]+/g)].map(m=>m[0]).filter(v=>v!==id))];
  if(forbidden.length)throw new Error('Demo包含其他模块: '+forbidden.join(','));


}

export function writeScopedGlobalRule(root,out,id,group){
 const source=fs.readFileSync(path.join(root,'../../05-docs/global-horizontal-card-rule.md'),'utf8');
 const body=source.replace(/\b(?:v2_|minigame_)[a-z0-9_]+/g,'（卡型标识由宿主管理）');
 const target=path.join(out,'docs/GLOBAL_CARD_RULE.md');fs.mkdirSync(path.dirname(target),{recursive:true});
 fs.writeFileSync(target,`group_type_code: ${id}\ngroup_type_name: ${group}\n\n`+body);
}
