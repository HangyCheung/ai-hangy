import React,{useState} from "react";
import {createRoot} from "react-dom/client";
import {PopupPreview,SEARCH_FEEDBACK_POPUP} from "../../src/popup-preview.jsx";
import {FRAMES} from "../../src/layout-rules.js";
function Demo(){
 const [frame,F]=useState(document.body.dataset.frame),[theme,T]=useState("light"),[generation,G]=useState(0),[closed,C]=useState({}),[event,E]=useState("");
 return <main data-theme={theme}>
  <div className="toolbar">
   <label>画板 <select aria-label="画板" value={frame} onChange={e=>{F(e.target.value);C({})}}><option value="all">全部画板平铺</option>{FRAMES.map(f=><option key={f.id} value={f.id}>{f.label}</option>)}</select></label>
   <label>模式 <select aria-label="模式" value={theme} onChange={e=>T(e.target.value)}><option value="light">浅色</option><option value="dark">深色</option></select></label>
   <button onClick={()=>{C({});G(n=>n+1);E("")}}>重新打开</button><output role="status">{event}</output>
  </div>
  <div className="boards">{FRAMES.filter(f=>frame==="all"||f.id===frame).map(f=><section className="board" key={f.id}>
   <h2>{f.label} · {f.width}×{f.height}dp</h2>
   <div className="stage" style={{"--w":f.width+"px","--h":f.height+"px"}}>{closed[f.id]?<p className="closed">反馈已关闭，可点击「重新打开」</p>:<PopupPreview key={generation} popup={SEARCH_FEEDBACK_POPUP} kind={f.kind} frameId={f.id} theme={theme} onClose={action=>{C(x=>({...x,[f.id]:true}));E(action==="提交反馈"?"模拟提交成功；未发送网络请求":"已关闭反馈")}}/>}</div>
  </section>)}</div>
 </main>;
}
createRoot(document.getElementById("demo")).render(<Demo/>);
