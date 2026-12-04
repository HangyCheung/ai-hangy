import React, {useCallback, useEffect, useLayoutEffect, useRef, useState} from 'react';
import {createRoot} from 'react-dom/client';
import {DeviceScreen, DetailNotice, FRAMES} from '../../src/device-preview.jsx';
import {screenById} from '../../src/screens/index.js';
import {normalizePool} from '../../src/layout-rules.js';

const pool={app:normalizePool(@@RECORDS@@)};
const states=['默认状态','新功能提醒','LiveLink','应用描述末行空间不足','应用描述末行空间足够'];
const modes=[['常规详情','detail-info'],['沉浸式详情','detail-immersive-info'],['不在架详情','detail-unlisted-info']];
const frames=['Phone','Pad 竖屏','Pad 横屏'];

function Board({frame,scale,screen,theme,state,onClose,onAction,onBack}){
  const layerRef=useRef(null);
  const [ready,setReady]=useState(false);
  useLayoutEffect(()=>setReady(true),[]);
  const notice=state===1&&screen.id!=='welcome-return';
  useLayoutEffect(()=>{
    layerRef.current?.querySelector(':scope > .dp-frame')?.toggleAttribute('inert',notice);
  },[notice]);
  return <figure>
    <figcaption>{frame.label} · {frame.width} × {frame.height}</figcaption>
    <div className="delivery-viewport" style={{width:frame.width*scale,height:frame.height*scale}}>
      <div className="delivery-layer" style={{width:frame.width,height:frame.height,transform:'scale('+scale+')'}}>
        <div className="delivery-screen" ref={layerRef}>
          <DeviceScreen screen={screen} frameId={frame.id} pool={pool} theme={theme}
            interactive detailNoticeOpen={notice} liveLinkPreview={state===2}
            appInfoPreview={state===3?"below":state===4?"beside":undefined}
            actions={{goBack:onBack,pressAction:onAction}}/>
          {ready&&notice&&<DetailNotice frameId={frame.id} layerRef={layerRef} theme={theme} onClose={onClose}/>}
        </div>
      </div>
    </div>
  </figure>;
}
function Preview(){
  const [detail,setDetail]=useState(false), [mode,setMode]=useState(0);
  const [device,setDevice]=useState(-1), [theme,setTheme]=useState('light');
  const [state,setState]=useState(0), [status,setStatus]=useState('');
  const [width,setWidth]=useState(innerWidth);
  const close=useCallback(()=>setState(0),[]);
  useEffect(()=>{
    const resize=()=>setWidth(innerWidth);
    window.addEventListener('resize',resize);
    return ()=>window.removeEventListener('resize',resize);
  },[]);
  useLayoutEffect(()=>{document.documentElement.dataset.theme=theme;},[theme]);
  function changePage(value){
    if(value===detail)return;
    setDetail(value);setState(0);setStatus('');
  }
  const original=screenById(detail?modes[mode][1]:'welcome-return');
  const screen={...original,shell:{...original.shell,statusBar:false}};
  return <>
    <header className="delivery-toolbar">
      <div aria-label="交付内容">
        <button type="button" aria-pressed={!detail} onClick={()=>changePage(false)}>好久不见</button>
        <button type="button" aria-pressed={detail} onClick={()=>changePage(true)}>应用详情</button>
      </div>
      <div aria-label="画板">{['三屏平铺',...frames].map((label,i)=><button key={label} type="button"
        aria-pressed={device===i-1} onClick={()=>setDevice(i-1)}>{label}</button>)}</div>
      <button type="button" aria-pressed={theme==='dark'} onClick={()=>setTheme(theme==='light'?'dark':'light')}>
        {theme==='light'?'深色模式':'浅色模式'}
      </button>
      {detail&&<>
        <div aria-label="详情类型">{modes.map(([label],i)=><button key={label} type="button"
          aria-pressed={mode===i} onClick={()=>setMode(i)}>{label}</button>)}</div>
        <div aria-label="预览状态">{states.map((label,i)=><button key={label} type="button"
          aria-pressed={state===i} onClick={()=>setState(i)}>{label}</button>)}</div>
      </>}
    </header>
    <p className="delivery-status" role="status">{status}</p>
    <main className="delivery-boards">{FRAMES.filter((_,i)=>device<0||device===i).map(frame=><Board
      key={screen.id+frame.id} frame={frame} scale={Math.min(device<0?0.5:1,Math.max(1,width-34)/frame.width)}
      screen={screen} theme={theme} state={state} onClose={close}
      onBack={()=>changePage(false)} onAction={label=>setStatus('已触发「'+label+'」回调。')}/>)}</main>
  </>;
}
createRoot(document.getElementById('delivery-root')).render(<Preview/>);
