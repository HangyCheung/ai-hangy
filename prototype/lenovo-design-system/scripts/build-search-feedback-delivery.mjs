import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import {fileURLToPath} from "node:url";
import {build} from "vite";
import react from "@vitejs/plugin-react";
import {execFileSync} from "node:child_process";
import {FRAMES,SEARCH_KEYBOARD,WRITE_REVIEW,PHONE_POPUP_MAX_HEIGHT_RATIO} from "../src/layout-rules.js";
const root=fs.realpathSync(fileURLToPath(new URL("../",import.meta.url)));
const out=path.resolve(process.argv[2]||path.join(root,"../../output/search-feedback-delivery/v2_search_feedback"));
process.env.SEARCH_FEEDBACK_OUT=out;
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"search-feedback-demo-"));
execFileSync("python3",[path.join(root,"scripts/search-feedback-delivery/prepare.py")]);
const assets=JSON.parse(fs.readFileSync(path.join(out,"assets.json")));
await build({root,configFile:false,publicDir:false,plugins:[{name:"feedback-only",enforce:"pre",transform(source,file){
 if(file===path.join(root,"src/layout-rules.js"))return "export const FRAMES="+JSON.stringify(FRAMES)+";export const SEARCH_KEYBOARD="+JSON.stringify(SEARCH_KEYBOARD)+";export const WRITE_REVIEW="+JSON.stringify(WRITE_REVIEW)+";export const PHONE_POPUP_MAX_HEIGHT_RATIO="+PHONE_POPUP_MAX_HEIGHT_RATIO+";";
 if(file===path.join(root,"src/popup-preview.jsx"))return source.replace(/export const POPUP_CASES = \[[\s\S]*?\n\];/,"export const POPUP_CASES=[SEARCH_FEEDBACK_POPUP];");
 if(file===path.join(root,"src/main.jsx")){
  const a=source.indexOf("function ButtonSpecimen("),b=source.indexOf("function ProgressButtonSpecimen(",a);
  return "import React,{useState} from \"react\";export "+source.slice(a,b)+";export const ListItemAppSpecimen=()=>null;";
 }
 if(file===path.join(root,"src/shell-components.jsx"))return "export const ShellHomeIndicator=()=>null;";
 if(file===path.join(root,"src/asset-url.js"))return "const assets="+JSON.stringify(assets)+";export const assetUrl=p=>{if(!assets[p])throw Error(\"Missing delivery asset \"+p);return assets[p]};";
 if(file===path.join(root,"src/popup-preview.css"))return "";
}},react()],define:{"process.env.NODE_ENV":JSON.stringify("production")},build:{outDir:path.join(tmp,"bundle"),lib:{entry:path.join(root,"scripts/search-feedback-delivery/demo.jsx"),name:"SearchFeedbackDemo",formats:["iife"],fileName:()=>"demo.js"},minify:true},logLevel:"error"});
const js=fs.readFileSync(path.join(tmp,"bundle/demo.js"),"utf8");
let css=fs.readFileSync(path.join(out,"demo-source.css"),"utf8");
css=css.replace(/url\((['"]?)(\/[^)'"\n]+)\1\)/g,(m,q,p)=>{if(!assets[p])throw Error("Missing CSS asset "+p);return "url(\""+assets[p]+"\")";});
fs.mkdirSync(path.join(out,"demo"),{recursive:true});
for(const f of ["all",...FRAMES.map(f=>f.id)]){
 const html=`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \u0027none\u0027; img-src data:; font-src data:; style-src \u0027unsafe-inline\u0027; script-src \u0027unsafe-inline\u0027"><title>搜索反馈 · 离线 Demo</title><style>${css}</style><body data-frame="${f}"><div id="demo"></div><script>${js.replaceAll("</script","<\\/script")}</script></body></html>`;
 fs.writeFileSync(path.join(out,"demo",(f==="all"?"index":f)+".html"),html);
}
execFileSync("python3",[path.join(root,"scripts/search-feedback-delivery/verify.py")],{stdio:"inherit"});
execFileSync("python3",[path.join(root,"scripts/search-feedback-delivery/finalize.py")],{stdio:"inherit"});
fs.rmSync(tmp,{recursive:true,force:true});
console.log(out);
