import path from 'node:path';
const imports=root=>`import React,{useState} from ${JSON.stringify(path.join(root,'node_modules/react/index.js'))};
import {createRoot} from ${JSON.stringify(path.join(root,'node_modules/react-dom/client.js'))};
import {assetUrl} from ${JSON.stringify(path.join(root,'src/asset-url.js'))};
import './demo.css';
const frames=[['phone','Phone',360,800],['pad-portrait','Pad 竖屏',800,1280],['pad-landscape','Pad 横屏',1280,800]];
const params=new URLSearchParams(location.search);
`;
export const managementDemoStyles=`
.demo-board .dp-frame{box-sizing:content-box}
.demo-board > .dp-screen-stack{width:var(--demo-board-width);height:var(--demo-board-height)}
.demo-board .dp-frame > .dp-content{margin-block:0!important}
.demo-board .dp-scroll{padding-block-start:0!important}
.demo-board .dp-frame > .system-demo-status,.demo-board .dp-frame > .system-demo-home,.demo-board .dp-frame > [data-slot="titleBar"]{display:none!important}
.demo-board .dp-write-review-indicator{display:none}
.demo-board .dp-frame > .dp-review-popover,.demo-board .dp-frame > .dp-write-review{z-index:10}
.demo-board .dp-dialog-host{background:var(--color-ui-basic-bg-base-1)}
.demo-toolbar button{font:inherit;cursor:pointer;color:var(--color-functional-green-6);background:var(--color-ui-basic-fill-element-2);border:0;border-radius:var(--android-r-full);padding:var(--android-size-8) var(--android-size-16)}
`;
export function managementDemoSource({root,screen,pool}){
 if(screen==='install-history')return historyDemoSource({root,screen,pool});
 return imports(root)+`import {InteractiveDevice,DeviceScreen} from ${JSON.stringify(path.join(root,'src/device-preview.jsx'))};
import {SCREENS} from ${JSON.stringify(path.join(root,'src/screens/index.js'))};
const sourcePool=${JSON.stringify(pool)};
const pool=Object.fromEntries(Object.entries(sourcePool).map(([k,list])=>[k,list.map(a=>({...a,iconUrl:assetUrl(a.iconUrl)}))]));
function Demo(){
 const [frame,setFrame]=useState(params.get('frame')||document.body.dataset.frame||'all');
 const [theme,setTheme]=useState(params.get('theme')==='dark'?'dark':'light');
 const [state,setState]=useState(params.get('state')||'default');
 const [event,setEvent]=useState('');
 const [generation,setGeneration]=useState(0);
 const states=${JSON.stringify(screen==='mine'?[['default','默认状态'],['empty','无更新/无任务'],['logged-out','未登录']]:screen==='uninstall'?[['default','全部'],['cleanup','去清理：近30天未使用并全选']]:screen==='updates'?[['default','默认状态'],['empty','无待更新'],['cta','CTA提示'],['ignored','已忽略更新'],['ignored-empty','已忽略缺省']]:[['default','默认状态']])};
 const start=state==='ignored'?'ignored-updates':${JSON.stringify(screen)};
 return <main data-theme={theme}><div className="demo-toolbar"><label>视口 <select aria-label="视口" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板平铺</option>{frames.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><label>状态 <select aria-label="状态" value={state} onChange={e=>{setState(e.target.value);setGeneration(n=>n+1)}}>{states.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button onClick={()=>setGeneration(n=>n+1)}>重置本轮演示</button><output aria-live="polite">{event}</output></div><div className="demo-boards">{frames.filter(([id])=>frame==='all'||frame===id).map(([id,label,width,height])=><section className="demo-board" key={id} style={{'--demo-board-width':width+'px','--demo-board-height':height+'px'}}><h2>{label} · {width}×{height}dp</h2>{state==='ignored-empty'?<DeviceScreen screen={{...SCREENS.find(s=>s.id==='ignored-updates'),nav:null,shell:{homeIndicator:false}}} frameId={id} theme={theme} pool={pool} interactive ignoredUpdateSession={{apps:[],setApps:()=>{}}}/>:<InteractiveDevice key={generation+':'+start} startScreen={start} frameId={id} theme={theme} pool={pool} mineBranch={state==='empty'?1:state==='cta'?2:state==='logged-out'?3:0} deliveryCleanup={state==='cleanup'} onHostNavigate={route=>setEvent('宿主事件：'+JSON.stringify(route))}/>}</section>)}</div></main>;
}
createRoot(document.getElementById('download-delivery')).render(<Demo/>);
`;
}
export function settingsDemoSource({root,pool,pages}){
 return imports(root)+`import {InteractiveDevice} from ${JSON.stringify(path.join(root,'src/device-preview.jsx'))};
const pages=${JSON.stringify(pages)};
const sourcePool=${JSON.stringify(pool)};
const pool=Object.fromEntries(Object.entries(sourcePool).map(([k,list])=>[k,list.map(a=>({...a,iconUrl:assetUrl(a.iconUrl)}))]));
function Demo(){
 const [frame,setFrame]=useState(params.get('frame')||document.body.dataset.frame||'all');
 const [theme,setTheme]=useState(params.get('theme')==='dark'?'dark':'light');
 const initial=pages.some(p=>p.id===params.get('page'))?params.get('page'):'settings';
 const [start,setStart]=useState(initial),[current,setCurrent]=useState(initial),[generation,setGeneration]=useState(0),[event,setEvent]=useState('');
 const show=id=>{setStart(id);setCurrent(id);setGeneration(n=>n+1)};
 return <main data-theme={theme}><div className="demo-toolbar"><label>视口 <select aria-label="视口" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板平铺</option>{frames.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><label>页面 <select aria-label="页面" value={current} onChange={e=>show(e.target.value)}>{pages.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button disabled={!pages.find(p=>p.id===current)?.parent} onClick={()=>show(pages.find(p=>p.id===current).parent)}>返回上页</button><button onClick={()=>show('settings')}>返回设置首页</button><output aria-live="polite">{event}</output></div><div className="demo-boards">{frames.filter(([id])=>frame==='all'||frame===id).map(([id,label,width,height])=><section className="demo-board" key={id} style={{'--demo-board-width':width+'px','--demo-board-height':height+'px'}}><h2>{label} · {width}×{height}dp</h2><InteractiveDevice key={generation+':'+start} startScreen={start} frameId={id} theme={theme} pool={pool} onScreenChange={setCurrent} onHostNavigate={route=>setEvent('宿主事件：'+JSON.stringify(route))}/></section>)}</div></main>;
}
createRoot(document.getElementById('download-delivery')).render(<Demo/>);
`;
}
function historyDemoSource({root,screen,pool}){
 return imports(root)+`import {DeviceScreen} from ${JSON.stringify(path.join(root,'src/device-preview.jsx'))};
import {SCREENS} from ${JSON.stringify(path.join(root,'src/screens/index.js'))};
const sourcePool=${JSON.stringify(pool)};
const pool=Object.fromEntries(Object.entries(sourcePool).map(([k,list])=>[k,list.map(a=>({...a,iconUrl:assetUrl(a.iconUrl)}))]));
function Demo(){
 const [frame,setFrame]=useState(params.get('frame')||document.body.dataset.frame||'all');
 const [theme,setTheme]=useState(params.get('theme')==='dark'?'dark':'light');
 const [state,setState]=useState(params.get('state')||'default');
 const [event,setEvent]=useState('');
 const original=SCREENS.find(s=>s.id==='install-history');
 const current={...original,nav:null,shell:{homeIndicator:false,segmentedTab:{...original.shell.segmentedTab,active:state==='games'?1:0}}};
 return <main data-theme={theme}><div className="demo-toolbar"><label>视口 <select aria-label="视口" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板平铺</option>{frames.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><label>状态 <select aria-label="状态" value={state} onChange={e=>setState(e.target.value)}><option value="default">应用</option><option value="games">游戏</option><option value="empty">缺省状态</option></select></label><output>{event}</output></div><div className="demo-boards">{frames.filter(([id])=>frame==='all'||frame===id).map(([id,label,width,height])=><section className="demo-board" key={id} style={{'--demo-board-width':width+'px','--demo-board-height':height+'px'}}><h2>{label} · {width}×{height}dp</h2><DeviceScreen historyEmpty={state==='empty'} key={state} screen={current} frameId={id} theme={theme} pool={pool} interactive actions={{selectNav:route=>setEvent('宿主频道：'+route),openApp:a=>setEvent('宿主应用：'+a.name)}}/></section>)}</div></main>;
}
createRoot(document.getElementById('download-delivery')).render(<Demo/>);
`;
}
export function commentDemoSource({root}){
 return imports(root)+`import {ReviewRow,WriteReviewSheet} from ${JSON.stringify(path.join(root,'src/device-preview.jsx'))};
import {ShellTitleBar} from ${JSON.stringify(path.join(root,'src/shell-components.jsx'))};
const short='朋友推荐来的，试了一下确实不错。整体操作逻辑很清晰，上手几乎零门槛，不需要额外学习成本。界面干净利落，没有花里胡哨的弹窗和冗余信息干扰，该有的功能一目了然，用起来很省心。';
function Demo(){
 const [frame,setFrame]=useState(params.get('frame')||document.body.dataset.frame||'all');
 const [theme,setTheme]=useState(params.get('theme')==='dark'?'dark':'light');
 const [mode,setMode]=useState(params.get('state')==='write'?'write':'view');
 const [long,setLong]=useState(params.get('state')==='long-content');
 const [open,setOpen]=useState(true);
 const entry={author:'一颗青柠',avatar:'/avatars/review-women-44.jpg',rating:4.5,hot:true,text:long?Array(8).fill(short).join('\\n\\n'):short,date:'2026/10/3',user:'cy128de',likes:128};
 return <main data-theme={theme}><div className="demo-toolbar"><label>视口 <select aria-label="视口" value={frame} onChange={e=>setFrame(e.target.value)}><option value="all">全部画板平铺</option>{frames.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>setTheme(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><button onClick={()=>{setMode('view');setOpen(true)}}>查看评论</button><button onClick={()=>{setMode('write');setOpen(true)}}>写评论</button><label><input type="checkbox" checked={long} onChange={e=>setLong(e.target.checked)}/>长评论</label></div><div className="demo-boards">{frames.filter(([id])=>frame==='all'||frame===id).map(([id,label,width,height])=><section className="demo-board" key={id} style={{'--demo-board-width':width+'px','--demo-board-height':height+'px'}}><h2>{label} · {width}×{height}dp</h2><div className={'dp-frame dp-dialog-host '+(id==='phone'?'dp-frame-phone':'dp-frame-pad')} data-screen="detail-reviews" data-frame={id} data-detail="true" style={{'--dp-frame-width':width+'px','--dp-frame-height':height+'px'}}>{open&&(mode==='write'?<WriteReviewSheet kind={id==='phone'?'phone':'pad'} frameId={id} theme={theme} onClose={()=>setOpen(false)}/>:id==='phone'?<ReviewRow entry={entry} index={0} kind="phone" expanded/>:<div className="dp-review-popover" data-theme={theme}><button className="dp-review-popover-backdrop" aria-label="关闭评论详情" onClick={()=>setOpen(false)}/><div className="dp-review-popover-card"><ShellTitleBar variant="title" title="查看评论" kind="pad" back={false} icons={['close']} onClose={()=>setOpen(false)}/><ReviewRow entry={entry} index={0} kind="pad" expanded isPopover/></div></div>)}</div></section>)}</div></main>
}
createRoot(document.getElementById('download-delivery')).render(<Demo/>);
`;
}
