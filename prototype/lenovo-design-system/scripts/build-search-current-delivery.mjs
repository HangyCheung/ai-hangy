#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {build} from 'vite';
import react from '@vitejs/plugin-react';
import sharp from 'sharp';
import {SCREENS} from '../src/screens/index.js';
const root=fileURLToPath(new URL('../',import.meta.url));
const release=path.resolve(process.argv[2]||path.join(root,'../../output/search-delivery-2026-11-24'));
const out=path.join(release,'v2_search_page');
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'search-current-'));
fs.mkdirSync(path.join(out,'demo'),{recursive:true});
const mime={'.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.webp':'image/webp','.woff2':'font/woff2','.ttf':'font/ttf'};
const assets={},assetSources={};
const add=async(key,file)=>{if(!fs.existsSync(file))throw Error('Missing asset '+file);let data=fs.readFileSync(file),type=mime[path.extname(file)];if(!type)return;if(type.startsWith('image/')&&type!=='image/svg+xml'){data=await sharp(data).resize({width:400,height:400,fit:'inside',withoutEnlargement:true}).webp({quality:85}).toBuffer();type='image/webp';}assets[key]='data:'+type+';base64,'+data.toString('base64');assetSources[key]=file;};
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(path.join(d,e.name)):[path.join(d,e.name)]);
for(const folder of ['icons/figma','public/fonts','public/device-preview/search-adx','public/device-preview/search-banner'])for(const f of walk(path.join(root,folder)))if(mime[path.extname(f)])await add('/'+path.relative(root,f).replace(/^public\//,''),f);
for(const f of ['keyboard-phone.png','keyboard-pad.png','keyboard-pad-landscape.png']){const file=path.join(root,'public/placeholders',f);assets['/placeholders/'+f]='data:image/png;base64,'+fs.readFileSync(file).toString('base64');assetSources['/placeholders/'+f]=file;}
for(const f of ['public/tag/recommend-label.svg','public/player/oic_player_triangle_right_fill_s.svg','public/player/oic_player_triangle_right_fill_m.svg'])if(fs.existsSync(path.join(root,f)))await add('/'+f.replace(/^public\//,''),path.join(root,f));
const pool={};
for(const kind of ['app','game']){const file=kind==='app'?'apps':'games';pool[kind]=JSON.parse(fs.readFileSync(path.join(root,'generated/device-preview/data',file+'.json'))).apps.map(a=>({...a,screenshots:{phone:[],pad:[]}}));for(const a of pool[kind])await add(a.iconLocal,path.join(root,a.iconLocal.replace(/^\//,'')));}
fs.writeFileSync(path.join(tmp,'data.json'),JSON.stringify(pool));
fs.writeFileSync(path.join(out,'sample-data.json'),JSON.stringify(pool,null,2));
fs.writeFileSync(path.join(out,'asset-sources.json'),JSON.stringify(assetSources,null,2));
const selected=SCREENS.filter(s=>['search','search-result'].includes(s.id)).map(s=>JSON.parse(JSON.stringify(s),(k,v)=>k==='moduleGroup'?undefined:v));
const entry=SCREENS.find(s=>s.id==='explore');selected.push({...entry,embed:null,nav:null,bands:[]});selected.push({id:'play',poolRange:SCREENS.find(s=>s.id==='play').poolRange});
await build({root,configFile:false,publicDir:false,resolve:{alias:{'./sample-data.json':path.join(tmp,'data.json')}},plugins:[{name:'search-only-offline',enforce:'pre',transform(source,file){
 if(file===path.join(root,'src/asset-url.js'))return 'const assets='+JSON.stringify(assets)+';export const assetUrl=p=>{if(String(p).startsWith("/generated/packages/"))return "#";if(String(p).startsWith("data:"))return p;const r=assets[p];if(!r)throw Error("Missing offline search asset "+p);return r;};';
 if(file===path.join(root,'src/banner-covers.js'))return 'export const BANNER_COVERS={regular:[],game:[]};';
 if(file===path.join(root,'src/screens/index.js'))return 'export const SCREENS='+JSON.stringify(selected)+';export const screenById=id=>SCREENS.find(s=>s.id===id);export const detailGroupForScreen=()=>null;export const BAND_TYPES=new Set();'+['ACTION_TARGETS','DETAIL_ROOT','DETAIL_ROOTS','DETAIL_TABS','SCREEN_PARENTS','STARTUP_PREVIEWS','SEARCH_LADDER','SHELL_TAB_TARGETS','TAB_ROOTS','TITLE_ACTION_TARGETS'].map(k=>'export const '+k+'='+(k==='STARTUP_PREVIEWS'?'[]':'{}')+';').join('');
 if(file===path.join(root,'src/device-preview.jsx')){
  const registry=source.match(/const BANDS = \{[\s\S]*?\n\};/);if(!registry)throw Error('Band registry not found');
  return source.replace('const embedAppPool = useMemo(() => {','const embedAppPool = useMemo(() => { if(!screen.embed)return [];').replace(/function downloadTaskRecords\([\s\S]*?\n\}/,'function downloadTaskRecords(){return [];}').replace(/function updateAppRecords\([\s\S]*?\n\}/,'function updateAppRecords(){return [];}').replace(registry[0],'const BANDS={appRows:AppRows,appGrid:AppGrid,hotSearch:HotSearch};').replace('const searchOrderedApps =','export const searchOrderedApps =').replace('const highlightMatch =','export const highlightMatch =');
 }
 if(file===path.join(root,'src/main.jsx'))return source.replace(/const rootElement =[\s\S]*?\/\/ 与内容区共用/,'// 与内容区共用').replace(/const DevicePreviewPage = React.lazy\([^\n]+/,'const DevicePreviewPage=()=>null;');
 if(file===path.join(root,'src/styles.css'))return source.replace(/@import url\("https:[^\n]+\n/g,'');
}},react()],define:{'process.env.NODE_ENV':JSON.stringify('production')},build:{outDir:path.join(tmp,'bundle'),cssMinify:false,cssCodeSplit:false,assetsInlineLimit:Infinity,lib:{entry:path.join(root,'scripts/search-page-delivery/demo.jsx'),name:'SearchDelivery',formats:['iife'],fileName:()=> 'demo.js'},minify:true},logLevel:'error'});
let css=walk(path.join(tmp,'bundle')).filter(f=>f.endsWith('.css')).map(f=>fs.readFileSync(f,'utf8')).join('\n');
const local=u=>assets[u]||assets[u.replace(/^\.\.\//,'/')];
css=css.replace(/[^{}]+\{[^{}]*url\([^{}]*\)[^{}]*\}/g,rule=>{let missing=false;const result=rule.replace(/url\((['"]?)([^)'"\n]+)\1\)/g,(m,q,u)=>{if(u.startsWith('data:')||u.startsWith('#'))return m;const a=local(u);if(!a){missing=true;return m;}return 'url("'+a+'")';});return missing?'':result;});
css=css.replace(/\b(?:v2_|minigame_)/g,'internal_');
if(/@import\s/.test(css))throw Error('CSS imports remain');
let js=fs.readFileSync(path.join(tmp,'bundle/demo.js'),'utf8').replace(/\b(?:v2_|minigame_)/g,'internal_');
for(const f of ['index','phone','pad-portrait','pad-landscape'])fs.writeFileSync(path.join(out,'demo',f+'.html'),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src data:; font-src data:; style-src 'unsafe-inline'; script-src 'unsafe-inline';"><title>搜索页面 · 离线交付</title><style>${css.replaceAll('</style','<\\/style')}</style><body data-frame="${f==='index'?'all':f}"><div id="search-delivery"></div><script>${js.replaceAll('</script','<\\/script')}</script></body></html>`);
execFileSync('python3',[path.join(root,'scripts/search-page-delivery/native.py'),out],{stdio:'inherit'});
console.log(out);
