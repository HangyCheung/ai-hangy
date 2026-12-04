import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { build } from "vite";

export async function buildPopupFullDemo(root, output, cases) {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), "popup-full-scene-"));
  const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
  const mime = (f) => ({".svg":"image/svg+xml",".png":"image/png",".jpg":"image/jpeg",".jpeg":"image/jpeg",".webp":"image/webp",".woff2":"font/woff2",".woff":"font/woff"}[path.extname(f)] || "application/octet-stream");
  const uri = (f) => "data:" + mime(f) + ";base64," + fs.readFileSync(f).toString("base64");
  const inlineCss = (css, from) => css.replace(/url\((['"]?)([^)'"]+)\1\)/g, (all, _, url) => {
    if (/^(data:|https?:|#)/.test(url)) return all;
    const file = url.startsWith("/") ? path.join(root,"public",url) : path.resolve(path.dirname(from),url);
    if (/\.(woff2?|ttf)$/.test(url) && fs.existsSync(file)) return 'url("' + uri(file) + '")';
    return url.startsWith("/") ? 'url(".' + url + '")' : all;
  });
  const frames = {};
  for (const id of ["empty-state","toast"]) {
    const file = path.join(root,"generated/packages",id,"demo/index.html");
    let html = fs.readFileSync(file,"utf8");
    html = html.replace(/<link[^>]*href="([^"]+\.css)"[^>]*>/g, (_,url) => {
      const cssFile = path.resolve(path.dirname(file),url);
      const css = fs.readFileSync(cssFile,"utf8").replace(/url\((['"]?)([^)'"]+)\1\)/g, (all,quote,resource) => {
        if (/^(data:|https?:|#)/.test(resource)) return all;
        const asset = path.resolve(path.dirname(cssFile),resource);
        if (!fs.existsSync(asset)) throw new Error("Missing iframe asset: "+asset);
        return 'url("' + uri(asset) + '")';
      });
      return "<style>"+css+"</style>";
    });
    html = html.replace(/\bsrc="([^"]+)"/g, (all, resource) => {
      if (/^(data:|https?:|#)/.test(resource)) return all;
      const asset=path.resolve(path.dirname(file),resource);
      if (!fs.existsSync(asset)) throw new Error("Missing iframe image: "+asset);
      return 'src="'+uri(asset)+'"';
    });
    frames["/generated/packages/"+id+"/demo/"] = html;
  }
  await build({
    root, configFile:path.join(root,"vite.config.js"), publicDir:false, logLevel:"warn",
    define:{"process.env.NODE_ENV":JSON.stringify("production")},
    plugins:[{name:"popup-offline-frames",enforce:"pre",transform(code,id) {
      if (id.endsWith("/src/asset-url.js")) return "export const assetUrl = (path) => window.__popupAsset(path);";
      if (id.endsWith("/src/main.jsx")) return code.replaceAll("src={demoAssetUrl(", "srcDoc={window.__popupFrame(");
    }}],
    build:{outDir:temp,emptyOutDir:true,cssCodeSplit:false,
      lib:{entry:path.join(root,"scripts/popup-dialog-delivery/scene-entry.jsx"),formats:["iife"],name:"PopupDelivery",fileName:()=>"scene.js"},
      rollupOptions:{output:{inlineDynamicImports:true}}}
  });
  fs.mkdirSync(output,{recursive:true});
  const popupAssets=new Set(["store-0.png",...Array.from({length:5},(_,i)=>"survey-face-"+i+".svg"),...cases.flatMap(c=>c.image?[c.light,c.dark]:[])]);
  for (const top of ["avatars","banner","card-groups","device-preview","fonts","grid-banner","icons","immersive","placeholders","player","tag"]) {
    const dir=path.join(root,"public",top);
    if (!fs.existsSync(dir)) continue;
    for (const f of walk(dir).filter(f=>/\.(png|jpe?g|webp|svg|gif|woff2?|ttf|mp4)$/i.test(f))) {
      if (f.includes("/device-preview/popups/") && !popupAssets.has(path.basename(f))) continue;
      const dest=path.join(output,path.relative(path.join(root,"public"),f)); fs.mkdirSync(path.dirname(dest),{recursive:true});fs.copyFileSync(f,dest);
    }
  }
  const media=path.join(root,"generated/device-preview/media");
  fs.cpSync(media,path.join(output,"generated/device-preview/media"),{recursive:true});
  const data={};
  for (const rel of ["generated/device-preview/data/apps.json","generated/device-preview/data/games.json","generated/data/minigames.json"]) data["/"+rel]=JSON.parse(fs.readFileSync(path.join(root,rel),"utf8"));
  const cssFiles=walk(temp).filter(f=>f.endsWith(".css"));
  const css=cssFiles.map(f=>inlineCss(fs.readFileSync(f,"utf8"),f)).join("\n");
  const js=fs.readFileSync(path.join(temp,"scene.js"),"utf8").replaceAll("</script","<\\/script");
  const safe=(v)=>JSON.stringify(v).replaceAll("<","\\u003c");
  const bootstrap=`window.addEventListener("error",e=>console.error(e.error?.stack||e.message));const ROOT=new URL("./",location.href);window.__popupAsset=(p)=>new URL(String(p||"").replace(/^\\/+/, ""),ROOT).href;const DATA=${safe(data)};const FRAMES=${safe(frames)};const rebase=(v)=>Array.isArray(v)?v.map(rebase):v&&typeof v==="object"?Object.fromEntries(Object.entries(v).map(([k,x])=>[k,rebase(x)])):typeof v==="string"&&v.startsWith("/")?window.__popupAsset(v):v;window.fetch=async(u)=>{const p="/"+new URL(u,ROOT).pathname.slice(ROOT.pathname.length);if(!(p in DATA))throw Error("Offline data unavailable: "+p);return new Response(JSON.stringify(rebase(DATA[p])),{headers:{"Content-Type":"application/json"}})};window.__popupFrame=(p)=>{const key=new URL(p,ROOT).pathname.slice(ROOT.pathname.length);const found=FRAMES["/"+key.replace(/index.html$/,"")];if(!found)throw Error("Unknown offline component: "+p);return found;};`;
  for (const frame of ["phone","pad-portrait","pad-landscape"]) {
    fs.writeFileSync(path.join(output,frame+".html"),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>弹窗完整画板 · ${frame}</title><style>${css}\nhtml,body{height:100%;overflow:hidden}#popup-delivery-root{height:100%;padding:var(--android-size-16);box-sizing:border-box}</style><div id="popup-delivery-root"></div><script>${bootstrap}if(!location.hash)location.hash="popup-preview?frame=${frame}&popup=notification&theme=light";</script><script>${js}</script></html>`);
  }
  const option=cases.map(c=>'<option value="'+c.id+'">'+c.label+(c.padOnly?"（仅Pad）":"")+'</option>').join("");
  fs.writeFileSync(path.join(output,"index.html"),`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>应用内弹窗 · 完整画板离线Demo</title><style>${css}\nbody{padding:var(--android-size-16)}.delivery-controls{display:flex;flex-wrap:wrap;gap:var(--android-size-16);padding-block-end:var(--android-size-16)}.delivery-boards{display:flex;gap:var(--android-size-16);overflow:auto;align-items:start}iframe{border:0;flex:none;width:480px;height:1000px;background:var(--color-ui-basic-bg-base-1)}iframe[data-frame="pad-portrait"]{width:620px}iframe[data-frame="pad-landscape"]{width:900px}</style><div class="delivery-controls"><label>弹窗 <select id="popup">${option}</select></label><label>模式 <select id="theme"><option value="light">浅色</option><option value="dark">深色</option></select></label><label>画板 <select id="frame"><option value="all">全部平铺</option><option value="phone">Phone</option><option value="pad-portrait">Pad竖屏</option><option value="pad-landscape">Pad横屏</option></select></label></div><div class="delivery-boards">${["phone","pad-portrait","pad-landscape"].map(id=>'<iframe title="'+id+'" data-frame="'+id+'" src="'+id+'.html"></iframe>').join("")}</div><script>const boards=[...document.querySelectorAll("iframe")];function update(){for(const b of boards){b.style.display=frame.value==="all"||frame.value===b.dataset.frame?"block":"none";b.contentWindow.postMessage({type:"popup-delivery-select",popup:popup.value,theme:theme.value},"*");}}const popup=document.querySelector("#popup"),theme=document.querySelector("#theme"),frame=document.querySelector("#frame");for(const e of [popup,theme,frame])e.addEventListener("change",update);for(const b of boards)b.addEventListener("load",update);</script></html>`);
  fs.rmSync(temp,{recursive:true,force:true});
}
