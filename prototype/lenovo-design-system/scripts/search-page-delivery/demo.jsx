import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DeviceScreen,searchOrderedApps,highlightMatch} from '../../src/device-preview.jsx';
import {SCREENS} from '../../src/screens/index.js';
import {FRAMES,SEARCH_FLOAT,MOTION} from '../../src/layout-rules.js';
import {assetUrl} from '../../src/asset-url.js';
import DATA from './sample-data.json';
import {ShellChipsTabM} from '../../src/shell-components.jsx';
import './demo.css';
const states=['默认状态','应用截图','秒玩、游戏预约','ADX','下载推荐','Banner','缺省反馈'];
const codes=['default','screenshots','games','adx','download-recommendation','banner','empty-feedback'];
const emptyCodes=['empty-feedback','empty-feedback-maintenance','empty-feedback-sensitive'];
const modes=[{label:'9:16 截图',orientation:'portrait'},{label:'16:9 截图',orientation:'landscape'},{label:'视频 + 16:9 截图',orientation:'landscape',video:true},{label:'视频 + 9:16 截图',orientation:'portrait',video:true}];
const pool=Object.fromEntries(Object.entries(DATA).map(([k,v])=>[k,v.map(a=>({...a,id:a.appId,iconUrl:assetUrl(a.iconLocal)}))]));
function Board({frame,theme}){
 const [stage,S]=useState('entry'),[query,Q]=useState(''),[submitted,U]=useState(''),[kind,K]=useState('default'),[emptyKind,E]=useState('empty-feedback'),[shots,M]=useState(0),[adx,A]=useState(0),[keyboard,B]=useState(false),[notice,N]=useState('');
 const search=()=>{S('search');B(true)}, submit=(value)=>{const term=String(value??query).trim();if(!term)return;Q(term);U(term);S('search-result');B(false)},clear=()=>{Q('');search()},close=()=>{S('entry');Q('');U('');B(false);N('宿主回调：退出搜索')};
 const original=SCREENS.find(s=>s.id===(stage==='entry'?'explore':stage));
 const floating=stage==='search'&&frame.id==='pad-landscape';
 const screen={...original,nav:null,embed:null,shell:{...original.shell,statusBar:false,homeIndicator:false,tabs:frame.id==='pad-landscape'&&(stage==='entry'||stage==='search')?SCREENS.find(s=>s.id==='explore').shell.tabs:undefined},bands:stage==='entry'?[]:original.bands};
 if(floating)screen.columns={'pad-landscape':1};
 if(stage==='search-result')screen.bands=screen.bands.map(b=>({...b,promoted:kind==='adx',adxMedia:kind==='adx'&&adx>0?modes[adx-1]:undefined,mediaSecond:kind==='screenshots',screenshotMedia:kind==='screenshots'?modes[shots]:undefined,showGameResults:kind==='games',showDownloadRecommendation:kind==='download-recommendation',searchResultBanner:kind==='banner'?'banner':undefined,emptyFeedbackQuery:kind.startsWith('empty-feedback')?submitted:undefined,emptyFeedbackType:kind}));
 let data=pool;
 if(stage==='search-result'){
  const ordered=searchOrderedApps(pool,submitted),term=submitted.toLocaleLowerCase();
  let at=ordered.findIndex(a=>a.name.toLocaleLowerCase()===term);if(at<0)at=ordered.findIndex(a=>a.name.toLocaleLowerCase().startsWith(term));if(at<0)at=1;
  const target=ordered[at],first=ordered[at===0?1:0];
  data={...pool,app:[first,{...target,__highlightedName:highlightMatch(target.name,submitted)},...ordered.filter(a=>a.id!==first.id&&a.id!==target.id)]};
 }
 const actions={openSearch:()=>{if(stage==='search-result')Q(submitted);search()},exitSearch:close,goBack:close,selectTab:i=>{close();N('宿主频道：'+['探索','精选','排行','分类'][i])},openApp:a=>N('宿主应用详情：'+a.name),titleAction:a=>N('宿主操作：'+a),openSearchFeedback:()=>N('宿主回调：打开既有搜索反馈入口')};
 return <section className="delivery-board" data-board={frame.id}>
  <h2>{frame.label} · {frame.width}×{frame.height}dp</h2>
  <div className="delivery-controls"><button onClick={()=>{Q('');U('');S('entry');B(false)}}>重置</button><label>结果状态 <select aria-label="结果状态" value={kind.startsWith('empty-feedback')?'empty-feedback':kind} onChange={e=>{K(e.target.value==='empty-feedback'?emptyKind:e.target.value);if(!submitted){U('省电助手');Q('省电助手')}S('search-result');B(false)}}>{states.map((v,i)=><option key={v} value={codes[i]}>{v}</option>)}</select></label>{kind.startsWith('empty-feedback')&&<ShellChipsTabM items={['普通未找到','暂停维护','敏感应用']} active={emptyCodes.indexOf(kind)} onChange={i=>{E(emptyCodes[i]);K(emptyCodes[i])}}/>}{kind==='screenshots'&&<select aria-label="截图组合" value={shots} onChange={e=>M(+e.target.value)}>{modes.map((m,i)=><option key={i} value={i}>{m.label}</option>)}</select>}{kind==='adx'&&<select aria-label="ADX 组合" value={adx} onChange={e=>A(+e.target.value)}><option value="0">无图</option>{modes.map((m,i)=><option key={i} value={i+1}>{m.label}</option>)}</select>}</div>
  <div className={'dp-screen-stack delivery-stage'+(floating?' delivery-float':'')} data-mode={floating?'float':undefined} style={{width:frame.width,height:frame.height,'--dp-search-float-width':SEARCH_FLOAT.width+'px','--dp-search-float-inset':SEARCH_FLOAT.inset+'px','--dp-motion-slow':MOTION.slow.duration+'ms','--dp-ease-standard':MOTION.slow.easing}}>
   <div className={floating?'dp-search-panel':'delivery-screen'}><DeviceScreen screen={screen} frameId={frame.id} pool={data} theme={theme} interactive actions={actions} search={stage==='entry'?undefined:{editable:true,active:stage==='search',keyboard,query:stage==='search-result'?submitted:query,onChange:Q,onSubmit:submit,onClear:clear}}/></div>
  </div><output role="status">{notice}</output>
 </section>;
}
function Demo(){const [frame,F]=useState(document.body.dataset.frame||'all'),[theme,T]=useState('light');return <main data-theme={theme}><header className="delivery-toolbar"><label>画板 <select aria-label="画板" value={frame} onChange={e=>F(e.target.value)}><option value="all">全部画板平铺</option>{FRAMES.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>T(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><span>纯业务内容；系统状态栏、底部导航和手势区由宿主提供</span></header><div className="delivery-boards">{FRAMES.filter(f=>frame==='all'||frame===f.id).map(f=><Board key={f.id} frame={f} theme={theme}/>)}</div></main>}
createRoot(document.getElementById('search-delivery')).render(<Demo/>);
