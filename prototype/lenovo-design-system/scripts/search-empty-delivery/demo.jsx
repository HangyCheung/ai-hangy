import React,{useState} from 'react';
import {createRoot} from 'react-dom/client';
import {ShellChipsTabM} from '../../src/shell-components.jsx';
import {EmptyFeedback} from './empty-source.jsx';
import {FRAMES} from '../../src/layout-rules.js';
const codes=['empty-feedback','empty-feedback-maintenance','empty-feedback-sensitive'];
function Demo(){
 const [frame,F]=useState(document.body.dataset.frame),[theme,T]=useState('light'),[state,S]=useState(0),[query,Q]=useState('省电助手'),[notice,N]=useState('');
 return <main data-theme={theme}><header><label>画板 <select aria-label="画板" value={frame} onChange={e=>F(e.target.value)}><option value="all">全部画板平铺</option>{FRAMES.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label><label>模式 <select aria-label="模式" value={theme} onChange={e=>T(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label><label>示例名称 / 搜索词 <input aria-label="示例名称 / 搜索词" value={query} onChange={e=>Q(e.target.value)}/></label></header><div className="boards">{FRAMES.filter(f=>frame==='all'||frame===f.id).map(f=><article key={f.id}><h2>{f.label} · {f.width}×{f.height}dp</h2><div className="board" style={{width:f.width,height:f.height,'--dp-frame-height':f.height+'px','--dp-inset-top':'0px','--dp-inset-bottom':'0px'}}><EmptyFeedback band={{emptyFeedbackType:codes[state],emptyFeedbackQuery:query}} onSearchFeedback={()=>N('宿主回调：去反馈；本包不含反馈表单')}/></div></article>)}</div><footer><ShellChipsTabM items={['普通未找到','暂停维护','敏感应用']} active={state} onChange={S}/><output role="status">{notice}</output></footer></main>;
}
createRoot(document.getElementById('demo')).render(<Demo/>);
