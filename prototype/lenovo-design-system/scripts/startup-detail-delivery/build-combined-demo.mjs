import fs from 'node:fs';
import path from 'node:path';
import {build} from 'vite';
import {IMMERSIVE_DETAIL} from '../../src/layout-rules.js';
import {BANNER_COVERS} from '../../src/banner-covers.js';

const [demo,scratch]=process.argv.slice(2);
const app=path.resolve(import.meta.dirname,'../..');
const read=p=>fs.readFileSync(path.join(app,p),'utf8');
const embedded={};
function copyAsset(id,source){
  const relative=id.replace(/^\/+/,'');
  const target=path.join(demo,'assets',relative);
  const from=source?path.join(app,source):[path.join(app,'public',relative),path.join(app,relative)]
    .find(p=>fs.existsSync(p));
  if(!from)throw Error('Missing delivery asset: '+relative);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(from,target);
  const mime={'.svg':'image/svg+xml','.jpg':'image/jpeg','.png':'image/png'}[path.extname(relative)];
  if(mime&&(relative.endsWith('.svg')||relative.startsWith('banner/')||relative.startsWith('immersive/'))){
    embedded[relative]='data:'+mime+';base64,'+fs.readFileSync(from).toString('base64');
  }
  return './assets/'+relative;
}
const media=JSON.parse(read('generated/device-preview/data/apps.json')).apps.slice(0,24);
const records=media.map((a,i)=>{
  const {appId,name,iconLocal,rating,installCount,sizeBytes,tagline,description,developer,version,releaseDate,screenshots,shotRatios,category}=a;
  copyAsset(iconLocal);
  if(i===0)Object.values(screenshots??{}).flat().forEach(id=>copyAsset(id));
  return {appId,name,iconLocal,rating,installCount,sizeBytes,tagline,description,developer,version,releaseDate,category,
    ...(i===0?{screenshots,shotRatios}:{})};
});
for(const file of ['install-hero-light-3x.png','welcome-return/hero-3x.png','welcome-return/shadow.svg','detail-notice-line.svg',
  'livelink-chevron.svg',...Array.from({length:12},(_,i)=>'welcome-return/app-'+(i+1)+'-3x.jpg')])copyAsset('/device-preview/'+file);
copyAsset('/device-preview/livelink-art.png','scripts/startup-detail-delivery/livelink-art-3x.png');
for(const file of fs.readdirSync(path.join(app,'public/avatars')).filter(f=>f.endsWith('.jpg')))copyAsset('/avatars/'+file);
// The fixed detail record uses the same stable cover selection as the product.
let heroHash=2166136261;
for(const char of media[0].appId)heroHash=Math.imul(heroHash^char.charCodeAt(0),16777619);
/* 该交付包只出 Phone 详情，取竖屏池；横屏池是预裁的 2560×540，不在这里用。 */
const heroPool=IMMERSIVE_DETAIL.heroPool.portrait;
for(const cover of new Set([...BANNER_COVERS.regular.slice(0,6),heroPool[(heroHash>>>0)%heroPool.length]]))copyAsset(cover);
const detailAssets=[
  '/icons/figma/checkbox/oic_checkmark_thick_bold.svg',
  '/icons/figma/ic_star_filled.svg','/icons/figma/ic_star_outline.svg',
  '/icons/figma/ic_external-link_outline.svg','/icons/figma/ic_help-circle_outline.svg',
  '/icons/figma/ic_chevron-right_outline.svg','/icons/figma/ic_chevron-left_outline.svg',
  '/icons/figma/ic_cloud-download_outline.svg','/icons/figma/ic_more-vertical_outline.svg',
  '/icons/figma/ic_close_outline.svg','/icons/figma/ic_chevron-down_outline.svg',
  '/icons/figma/ic_diamond-gold_filled.png','/icons/figma/ic_download_outline.svg',
  '/icons/figma/ic_hand-verify_filled.svg','/icons/figma/ic_more-horizontal_outline.svg',
  '/icons/figma/ic_shield-check_filled.svg','/icons/figma/ic_star-circle_filled.svg',
  '/player/oic_player_triangle_right_fill_s.svg','/icons/figma/ic_thumb-up_outline.svg','/icons/figma/ic_fire_filled.svg',
];
for(const id of detailAssets){
  if(fs.existsSync(path.join(app,'public',id)))copyAsset(id);
}

const entry=path.join(app,'scripts/startup-detail-delivery/combined-demo.jsx');
const cssNames=new Set(['styles.css','device-preview.css','shell-components.css','component-content-modules.css','theme-fade.css','tag-recommend.css']);
const devicePage=read('src/device-preview-page.css');
const extras=read('scripts/startup-detail-delivery/combined-demo.css')+
  '\n:root{'+devicePage.match(/--dpv-dark-scrim:[^;]+;/)[0]+'}';
// Keep the delivery namespace independent from internal component IDs in the reusable renderer.
const previewNames=s=>s.replace(/\bv2_([a-z0-9_]+)/g,'preview_component_$1');
const inlineAsset=(asset,source)=>{
  const bytes=fs.readFileSync(source);
  const ext=path.extname(asset);
  const mime={'.woff2':'font/woff2','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg'}[ext];
  if(!mime)return null;
  copyAsset(asset,path.relative(app,source));
  return 'data:'+mime+';base64,'+bytes.toString('base64');
};
const cssAssets=css=>css.replace(/url\(["']?(\/(?:fonts|icons|device-preview)\/[^)"']+|\.\.\/icons\/[^)"']+)["']?\)/g,(full,src)=>{
  const asset=src.replace(/^\.\./,'');
  if(asset.startsWith('/device-preview/mine/'))return 'none';
  const source=[path.join(app,'public',asset),path.join(app,asset)].find(f=>fs.existsSync(f));
  return source?'url("'+inlineAsset(asset,source)+'")':full;
});
const bundles=await build({root:app,configFile:false,publicDir:false,logLevel:'error',
  define:{'process.env.NODE_ENV':JSON.stringify('production')},
  plugins:[{name:'offline-page-states',enforce:'pre',
    load(id){
      if(id===entry)return read(path.relative(app,entry)).replace('@@RECORDS@@',()=>JSON.stringify(records));
      if(id===path.join(app,'src/asset-url.js'))return 'const embedded='+JSON.stringify(embedded)+
        ';export const assetUrl=p=>{const id=String(p||"").replace(/^\\/+/, "");return embedded[id]||new URL("./assets/"+id,document.baseURI).href;}';
    },
    transform(code,id){
      if(!id.startsWith(path.join(app,'src')+path.sep))return;
      if(cssNames.has(path.basename(id)))return previewNames(cssAssets(code));
      if(id.endsWith('/src/device-preview.jsx')){
        return previewNames(code.replace('function DetailNotice({','export function DetailNotice({')
          .replace('          onPress={() => {\n            if (!interactive) return;','          onPress={(label) => {\n            if (!interactive) return;')
          .replace('            actions?.pressAction?.();','            actions?.pressAction?.(label);'));
      }
      if(/\.[jt]sx?$/.test(id))return previewNames(code);
    }
  }],
  build:{write:false,target:'chrome120',cssCodeSplit:false,minify:true,lib:{entry,name:'DeliveryPreview',formats:['iife']}}
});
const output=bundles[0].output;
const js=previewNames(output.find(x=>x.type==='chunk').code).replace(/<\/script/gi,'<\\/script');
const css=previewNames(output.filter(x=>x.fileName.endsWith('.css')).map(x=>x.source).join('\n'));
fs.writeFileSync(path.join(demo,'index.html'),[
  '<!doctype html><html lang="zh-CN" data-theme="light"><meta charset="utf-8">',
  '<meta name="viewport" content="width=device-width, initial-scale=1">',
  '<title>Android 3.0 · 页面状态研发交付</title>',
  '<style>',css,extras,'</style><div id="delivery-root"></div><script>',js,'</script></html>'
].join('\n'));
const tokenCss=read('generated/tokens.css');
const palettes=tokenCss.split('[data-theme="dark"]').map(x=>Object.fromEntries(
  [...x.matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(([,k,v])=>[k,v])));
fs.writeFileSync(path.join(scratch,'preview-tokens.json'),JSON.stringify({light:palettes[0],dark:palettes[1]},null,2));
fs.writeFileSync(path.join(scratch,'preview-tokens.css'),tokenCss);
