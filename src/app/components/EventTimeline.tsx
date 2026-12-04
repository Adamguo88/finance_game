'use client';
import {ScheduleTracks} from './ScheduleTracks';
import {isRecurringEvent} from '../recurring-form';
import {NewCardPalette} from './NewCardPalette';
import {NEW_CARD_MIME,newCardDropMonth} from '../timeline-drop';
import {unavailableReason,type EventType} from '../events/catalog';
import {monthToAge,readElapsedMonth} from '../age-month';
import {MonthInput} from './MonthInput';
import {useEffect,useId,useLayoutEffect,useMemo,useRef,useState} from 'react';
import type {Scenario,LifeEvent,Snapshot} from '@/domain/model';
import {formatCents as money} from '../money';
import {isInsuranceEvent,isCareerEvent,isTransportEvent} from '@/domain/model';
import {isFamilyCard} from '../family-event-form';
import {eventTitle} from './FinancialForms';
import {monthWidth,tickStep,rulerMonths,packEvents,packPlanSchedule,TIMELINE_LABEL as LABEL,TIMELINE_CARD as CARD,TIMELINE_ROW as ROW,type TimelineScale} from './timeline-layout';
import {isInvestmentEvent} from '@/domain/model';
const tracks=[['recurring','週期／長約'],['buyHouse','住宅'],['unemployment','職涯'],['rentChange','租金'],['expenseChange','支出預算'],['incomeChange','薪資'],['family','家庭'],['education','教育'],['transport','交通／貸款'],['career','退休／再就業'],['insurance','醫療／保障'],['investment','投資／環境']] as const;
export function EventTimeline({scenario,rows,month,editable,seekLimit,onStart,onMove,onOpen,onSeek,onAdd}:{scenario:Scenario;rows:readonly Snapshot[];month:number;editable:boolean;seekLimit?:number;onStart:()=>boolean;onMove:(id:string,month:number)=>void;onOpen:(event:LifeEvent)=>void;onSeek:(month:number)=>void;onAdd?:(type:EventType,month:number)=>void}){
 const newDrag=useRef<{type:EventType;scenario:Scenario;token:string}|null>(null);
 const [dropError,setDropError]=useState(''),[scrollLeft,setScrollLeft]=useState(0);
 const horizon=(90-scenario.profile.age)*12,scroll=useRef<HTMLDivElement>(null),help=useId();
 const [scale,setScale]=useState<TimelineScale>('year'),[viewport,setViewport]=useState(900),[target,setTarget]=useState(String(month)),[seekError,setSeekError]=useState(''),[focusRequest,setFocusRequest]=useState<string|null>(null);
 const CELL=monthWidth(scale,horizon,viewport),step=tickStep(scale,horizon),anchor=useRef<number|null>(null),planSchedules=useMemo(()=>packPlanSchedule(scenario,CELL),[scenario,CELL]);
 useEffect(()=>{const el=scroll.current;if(!el)return;const measure=()=>setViewport(el.clientWidth);measure();const observer=new ResizeObserver(measure);observer.observe(el);return()=>observer.disconnect();},[]);
 useEffect(()=>{setTarget(String(month));setSeekError('');},[month]);
 useLayoutEffect(()=>{if(anchor.current===null||!scroll.current)return;scroll.current.scrollLeft=Math.max(0,LABEL+anchor.current*CELL-scroll.current.clientWidth/2);anchor.current=null;},[CELL]);
 useEffect(()=>{const node=document.activeElement;if(node instanceof HTMLButtonElement&&node.dataset.eventId&&scroll.current?.contains(node))node.scrollIntoView({block:'nearest',inline:'nearest'});},[scenario.revision]);
 const gesture=useRef<{id:string;pointer:number;x:number;month:number;next:number;moved:boolean;cell:number;scrollLeft:number;node:HTMLButtonElement}|null>(null);
 const suppressClick=useRef(false);
 const [preview,setPreview]=useState<{id:string;month:number}|null>(null);
 const lower=(scenario.forkMonth??0)+1,seekHorizon=Math.min(horizon,seekLimit??horizon);
 useLayoutEffect(()=>{if(focusRequest!==null){focusEvent(focusRequest);setFocusRequest(null);}},[focusRequest,scenario.revision]);
 function move(id:string,at:number){setFocusRequest(id);onMove(id,at);}
 function locate(){scroll.current?.scrollTo({left:Math.max(0,LABEL+month*CELL-(scroll.current.clientWidth/2)),behavior:'instant'});}
 function cancelGesture(){const g=gesture.current;gesture.current=null;setPreview(null);suppressClick.current=true;if(g?.node.hasPointerCapture(g.pointer))g.node.releasePointerCapture(g.pointer);}
 function zoom(next:TimelineScale){cancelGesture();const el=scroll.current;if(el)anchor.current=Math.max(0,Math.min(horizon,(el.scrollLeft+el.clientWidth/2-LABEL)/CELL));setScale(next);}
 function focusEvent(id:string){const node=Array.from(scroll.current?.querySelectorAll<HTMLButtonElement>('[data-event-id]')??[]).find(n=>n.dataset.eventId===id);node?.focus({preventScroll:true});node?.scrollIntoView({block:'nearest',inline:'nearest'});const el=scroll.current;if(node&&el&&node.offsetLeft<el.scrollLeft+LABEL)el.scrollLeft=Math.max(0,node.offsetLeft-LABEL-8);}
 function navigateCard(node:HTMLButtonElement,key:string){const nodes=Array.from(node.closest('.trackLane')?.querySelectorAll<HTMLButtonElement>('[data-event-id]')??[]),index=nodes.indexOf(node);const at=key==='Home'?0:key==='End'?nodes.length-1:Math.max(0,Math.min(nodes.length-1,index+(key==='ArrowUp'?-1:1)));const next=nodes[at];if(next)focusEvent(next.dataset.eventId!);}
 function seek(e:React.FormEvent){e.preventDefault();let at:number;try{at=readElapsedMonth(target,scenario.profile.age,0,seekHorizon);}catch{setSeekError(`請輸入 0–${seekHorizon} 的整數月份。`);return;}if(!onStart())return;setSeekError('');setTarget(String(at));onSeek(at);locateMonth(at);}
 function seekReadonly(at:number){if(!onStart())return;if(at>seekHorizon||at<0){setSeekError(`此事件第 ${at} 月超出共同期間 0–${seekHorizon} 月，請切回單一人生檢視。`);return;}setSeekError('');onSeek(at);locateMonth(at);}
 function locateMonth(at:number){scroll.current?.scrollTo({left:Math.max(0,LABEL+at*CELL-(scroll.current.clientWidth/2)),behavior:'instant'});}
 return <section className="eventTimeline" aria-label="多軌事件時間軸">
  <div className="trackHeading"><h3>事件軌道 · {scenario.name}</h3><button type="button" onClick={locate}>定位目前月</button></div>
  <div className="trackTools"><label>縮放<select aria-label="時間軸縮放" value={scale} onChange={e=>zoom(e.target.value as TimelineScale)}><option value="month">月份詳覽</option><option value="year">年度規劃</option><option value="life">全人生概覽</option></select></label><form onSubmit={seek} noValidate><MonthInput startAge={scenario.profile.age} minimum={0} maximum={seekHorizon} label="跳至第幾月" ageLabel="定位年齡（歲）" name="seek" value={target} onValueChange={v=>{setTarget(v);setSeekError('');}} inputType="number" onFocus={()=>onStart()}/><button type="submit">跳轉月份</button></form><label>尋找事件<select aria-label="尋找時間軸事件" value="" onChange={e=>{if(onStart())focusEvent(e.target.value);}}><option value="">選擇要查看的事件…</option>{[...scenario.events].sort((a,b)=>a.month-b.month||a.id.localeCompare(b.id,'en')).map(e=><option key={e.id} value={e.id}>第 {e.month} 月 · {eventTitle(e)}</option>)}</select></label></div>
  {seekError&&<p id={help+'-seek-error'} role="alert">{seekError}</p>}
  <p id={help} className="muted">{editable?'拖曳卡片調整月份；左右鍵移動一月，Shift＋左右鍵移動一年，Enter 編輯。':'點選事件定位月份；切回編輯模式可調整。'} 上下鍵選擇同軌事件，Home／End 到首末張。分支點以前的事件鎖定。縮放與尋找事件不改目前月份，長時間軸可水平捲動。家庭卡牌移動後須預覽確認；分段／一次成本只定位月份，參數由整份計畫編輯。</p>
  {editable&&onAdd&&<NewCardPalette key={scenario.id+':'+scenario.revision} scenario={scenario} month={month} onAdd={(type,at)=>{setDropError('');onAdd(type,at);}} onStart={()=>{setDropError('');return onStart();}} onEnd={()=>{newDrag.current=null;}} onDrag={(e,type)=>{if(!onStart()){e.preventDefault();return;}const token=crypto.randomUUID();newDrag.current={type,scenario,token};e.dataTransfer.setData(NEW_CARD_MIME,token);e.dataTransfer.effectAllowed='copy';setDropError('');}}/>}
  {dropError&&<p role="alert">{dropError}</p>}
  <div ref={scroll} onScroll={e=>setScrollLeft(e.currentTarget.scrollLeft)} onDragOver={e=>{e.preventDefault();e.dataTransfer.dropEffect=editable&&newDrag.current&&e.dataTransfer.types.includes(NEW_CARD_MIME)?'copy':'none';}} onDrop={e=>{e.preventDefault();const drag=newDrag.current;newDrag.current=null;if(!editable||!onAdd||!drag){setDropError('請從本時間軸拖放盤選擇新卡，外部拖放不會匯入或新增事件');return;}try{if(drag.scenario!==scenario||e.dataTransfer.getData(NEW_CARD_MIME)!==drag.token)throw Error('拖放來源已失效，請重新選卡');const canvas=scroll.current?.querySelector<HTMLElement>('.trackCanvas');if(!canvas)throw Error('找不到時間軸');const at=newCardDropMonth(scenario,e.clientX,canvas.getBoundingClientRect().left,CELL,LABEL),reason=unavailableReason(drag.type,scenario,at-1);if(reason)throw Error(reason);setDropError('');onAdd(drag.type,at);}catch(error){setDropError((error as Error).message);}}} className="trackScroll" tabIndex={0} aria-label="事件軌道捲動區" aria-describedby={help}>
   <div className="trackCanvas" data-scale={scale} style={{width:LABEL+(horizon+1)*CELL+CARD}}>
    <div className="trackRuler" aria-hidden="true">{rulerMonths(horizon,step).map(at=><span key={at} style={{left:LABEL+at*CELL}}>{scale==='month'?`第 ${at} 月`:`${monthToAge(scenario.profile.age,at).years} 歲`}</span>)}</div>
    <div className="trackPlayhead" style={{left:LABEL+month*CELL}} aria-hidden="true"/>
    {tracks.map(([type,title])=>{
     const {cards,rows}=packEvents(scenario.events.filter(e=>type==='recurring'?isRecurringEvent(e):type==='investment'?isInvestmentEvent(e):type==='insurance'?isInsuranceEvent(e):type==='career'?isCareerEvent(e):type==='transport'?isTransportEvent(e):type==='family'?isFamilyCard(e):type==='education'?e.type==='familyCostPlan'||e.type==='familyPlanEnd':e.type===type),CELL,horizon,preview);
     return <div key={type} className="trackLane" style={{height:rows*ROW+8,backgroundImage:`repeating-linear-gradient(90deg,transparent 0,transparent ${step*CELL-1}px,#dfe5da ${step*CELL-1}px,#dfe5da ${step*CELL}px)`}}>
      <strong className="trackLabel">{title}</strong>
      {scenario.forkMonth!==null&&<div className="trackLocked" aria-hidden="true" style={{left:LABEL,width:(scenario.forkMonth+1)*CELL}}/>}
      {cards.length===0&&<span className="trackEmpty" style={{left:LABEL+8}}>尚無事件</span>}
      {cards.map(({event,at,duration,width,row})=>{
       const locked=event.month<lower,canMove=editable&&!locked;
       return <button key={event.id} type="button" className={'trackCard'+(locked?' locked':'')+(preview?.id===event.id?' moving':'')} data-event-id={event.id} style={{left:LABEL+at*CELL,top:row*ROW+8,width}} aria-label={`時間軸：${eventTitle(event)}，第 ${at} 月${locked?'，已鎖定':''}`} aria-describedby={help}
        onClick={e=>{if(suppressClick.current&&e.detail!==0){suppressClick.current=false;return;}suppressClick.current=false;if(editable&&!locked)onOpen(event);else seekReadonly(event.month);}}
        onKeyDown={e=>{if(e.key==='Escape'&&gesture.current){cancelGesture();e.preventDefault();return;}if(['ArrowUp','ArrowDown','Home','End'].includes(e.key)){e.preventDefault();navigateCard(e.currentTarget,e.key);return;}if(!canMove||!['ArrowLeft','ArrowRight'].includes(e.key))return;if(e.repeat){e.preventDefault();return;}e.preventDefault();if(!onStart())return;move(event.id,event.month+(e.key==='ArrowLeft'?-1:1)*(e.shiftKey?12:1));}}
        onPointerDown={e=>{suppressClick.current=false;if(!canMove||e.button!==0||!onStart())return;gesture.current={id:event.id,pointer:e.pointerId,x:e.clientX,month:event.month,next:event.month,moved:false,cell:CELL,scrollLeft:scroll.current?.scrollLeft??0,node:e.currentTarget};e.currentTarget.setPointerCapture(e.pointerId);}}
        onPointerMove={e=>{const g=gesture.current;if(!g||g.id!==event.id||g.pointer!==e.pointerId)return;const el=scroll.current;const distance=e.clientX-g.x+(el?.scrollLeft??0)-g.scrollLeft;if(Math.abs(distance)>4)g.moved=true;if(!g.moved)return;if(el){const rect=el.getBoundingClientRect();if(e.clientX>rect.right-24)el.scrollLeft+=24;else if(e.clientX<rect.left+LABEL+24)el.scrollLeft-=24;}const delta=e.clientX-g.x+(el?.scrollLeft??0)-g.scrollLeft;g.next=Math.min(horizon,Math.max(lower,g.month+Math.round(delta/g.cell)));setPreview({id:g.id,month:g.next});}}
        onPointerUp={e=>{const g=gesture.current;if(!g||g.id!==event.id||g.pointer!==e.pointerId)return;gesture.current=null;setPreview(null);suppressClick.current=g.moved;if(g.moved)move(g.id,g.next);}}
        onPointerCancel={cancelGesture}
        onLostPointerCapture={()=>{gesture.current=null;setPreview(null);}}
       >{event.type==='unemployment'&&<i className="trackDuration" aria-hidden="true" style={{width:Math.min(100,duration*CELL/width*100)+'%'}}/>}<strong>{eventTitle(event)}</strong><span>第 {at} 月{event.type==='unemployment'?`–${at+duration-1} 月`:''}{locked?' · 已鎖定':''}</span></button>;
      })}
     </div>;
    })}
    <ScheduleTracks key={scenario.id+':'+scenario.revision} scenario={scenario} rows={rows} cell={CELL} from={Math.max(0,scrollLeft/CELL)} to={Math.min(horizon,(scrollLeft+Math.max(0,viewport-LABEL))/CELL)} onSeek={seekReadonly} onSource={(id,at)=>{seekReadonly(at);if(id)focusEvent(id);}}/>
    {planSchedules.map(({plan,cards,rows})=><div key={plan.id} className="trackLane planScheduleLane" style={{height:rows*ROW+8}}><strong className="trackLabel" title={plan.name}>{plan.name}</strong>{cards.map(c=>{
     const period=c.kind==='once'?`第 ${c.start} 月一次成本`:`第 ${c.start}–${c.end} 月（不含結束月）`,actual=c.effectiveEnd===c.start?'已明確取消，無有效收費月':c.cancelled?`實際至第 ${c.effectiveEnd} 月前，後續已取消`:'依原排程';
     return <button key={c.id} className={'trackCard planScheduleCard'+(c.cancelled?' cancelled':'')} style={{left:LABEL+c.left,top:c.row*ROW+8,width:c.width}} aria-label={`計畫${c.kind==='once'?'一次成本':'分段'}：${c.name}，${period}，${actual}`} title={`${plan.name} · ${c.name} · ${period} · ${actual}`} onClick={()=>{seekReadonly(c.start);}}><strong>{c.name} · {money(c.amount)}{c.kind==='stage'?'/月':''}</strong><span>{period} · {actual}</span>{c.cancelled&&<span className="planCancelledNote">{c.effectiveEnd===c.start?'已取消':`第${c.effectiveEnd}月起停止`}</span>}{c.kind==='stage'&&<i className="trackDuration" aria-hidden="true" style={{width:c.activeWidth}}/>}</button>;
    })}</div>)}
   </div>
  </div>
 </section>;
}
