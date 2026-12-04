'use client';
import {useMemo,useState,useRef,useEffect} from 'react';
import type {Scenario,Snapshot} from '@/domain/model';
import {scheduleTracks,visibleCycleMarkers,cycleTotal,cyclePage,type CycleTrack} from './schedule-tracks';
import {TIMELINE_LABEL as LABEL} from './timeline-layout';
import {formatCents as money} from '../money';

export function ScheduleTracks({scenario,rows,cell,from,to,onSeek,onSource}:{scenario:Scenario;rows:readonly Snapshot[];cell:number;from:number;to:number;onSeek:(month:number)=>void;onSource:(id:string|null,month:number)=>void}){
 const {cycles,agreements}=useMemo(()=>scheduleTracks(scenario,rows),[scenario,rows]);
 const [selected,setSelected]=useState<string|null>(null),[page,setPage]=useState(0),heading=useRef<HTMLHeadingElement>(null),summaries=useRef(new Map<string,HTMLButtonElement>());
 const track=cycles.find(c=>c.id===selected);
 useEffect(()=>{if(selected!==null)heading.current?.focus();},[selected,page]);
 function details(c:CycleTrack,index=0){setSelected(c.id);setPage(Math.floor(index/50));}
 return <>
 {cycles.map(c=>{const {schedule:s}=c,markers=visibleCycleMarkers(s,from,to,cell),total=cycleTotal(s);return <div className="trackLane cycleScheduleLane" key={c.id} style={{height:142}} aria-label={'週期軌道：'+c.name}>
  <strong className="trackLabel" title={c.name}>{c.name}</strong>
  <div className="scheduleOriginal" style={{left:LABEL+s.firstMonth*cell,width:(s.rawEnd-s.firstMonth)*cell}} aria-hidden="true"><i style={{width:Math.max(0,s.effectiveEnd-s.firstMonth)*cell}}/></div>
  <button ref={node=>{if(node)summaries.current.set(c.id,node);else summaries.current.delete(c.id);}} className="scheduleSummary" style={{left:LABEL+Math.max(s.firstMonth,from)*cell}} onClick={()=>details(c)} aria-label={'查看週期明細：'+c.name}>{c.kind} · 原定{total}次／有效{s.count}次／取消{total-s.count}次 · 每{c.schedule.intervalMonths}月</button>
  {markers.map(m=><button key={m.firstIndex} className={'cycleMarker'+(m.cancelled?' cancelled':'')} style={{left:LABEL+m.month*cell}} aria-label={`${c.name}，第${m.firstIndex+1}${m.count>1?'–'+(m.lastIndex+1):''}次${m.cancelled?'已取消':'預定到期'}，${m.count}筆，開啟明細`} onClick={()=>details(c,m.firstIndex)}>{m.count>1?m.count:m.cancelled?'×':'●'}</button>)}
 </div>;})}
 {agreements.map(a=><div key={a.id} className="trackLane agreementScheduleLane" style={{height:90}} aria-label={a.kind+'長約：'+a.name}><strong className="trackLabel" title={a.name}>{a.kind} · {a.name}</strong><div className="scheduleOriginal" style={{left:LABEL+a.start*cell,width:(a.rawEnd-a.start)*cell}} aria-hidden="true"><i style={{width:(a.effectiveEnd-a.start)*cell}}/></div><button className="scheduleSummary" style={{left:LABEL+Math.max(a.start,from)*cell}} onClick={()=>onSource(a.originEventId,a.originEventId?scenario.events.find(e=>e.id===a.originEventId)!.month:0)}>{a.name} · 原定第{a.start}–{a.rawEnd}月（不含終點） · {a.effectiveEnd<a.rawEnd?`有效至第${a.effectiveEnd}月前`:'依原排程'} · 查看來源</button></div>)}
 {track&&<div className="cycleDetails" style={{marginLeft:LABEL+from*cell,width:Math.max(260,(to-from)*cell)}} role="region" aria-label={'週期明細：'+track.name}>
  <h4 ref={heading} tabIndex={-1}>{track.name} · 原定到期明細</h4><p>保留原次序與取消範圍；以下是排程，不代表已付款。每頁最多50筆。密集標記顯示筆數，點選可展開對應頁。</p>
  <p>首次第{track.schedule.firstMonth}月 · 原定終點第{track.schedule.rawEnd}月（不含） · 有效終點第{track.schedule.effectiveEnd}月（不含）。每次{track.kind} {money(track.amount)}，費用 {money(track.fee)}。</p>
  <button onClick={()=>onSource(track.originEventId,track.createdMonth)}>定位原卡：{track.name}</button>
  <div className="familyTableScroll"><table><caption>{track.name} 原定到期清單</caption><thead><tr><th>原次序</th><th>月份</th><th>排程狀態</th><th>操作</th></tr></thead><tbody>{cyclePage(track.schedule,page).map(o=><tr key={o.index}><th>{o.index+1}</th><td>{o.month}</td><td>{o.cancelled?'已取消':'有效排程'}</td><td><button onClick={()=>onSeek(o.month)}>查看第{o.month}月快照</button></td></tr>)}</tbody></table></div>
  <div className="actions"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>週期前50筆</button><span role="status">第{page+1}／{Math.ceil(cycleTotal(track.schedule)/50)}頁，共{cycleTotal(track.schedule)}筆</span><button disabled={(page+1)*50>=cycleTotal(track.schedule)} onClick={()=>setPage(p=>p+1)}>週期後50筆</button><button onClick={()=>{setSelected(null);requestAnimationFrame(()=>summaries.current.get(track.id)?.focus());}}>關閉週期明細</button></div>
 </div>}
 </>;
}
