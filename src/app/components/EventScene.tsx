'use client';
import {useEffect,useId,useRef,useState} from 'react';
import type {LifeEvent,Scenario} from '@/domain/model';
import type {Snapshot} from '@/domain/engine';
import {eventScene} from '@/presentation/event-scene';
import {LifeWorld} from '@/scene/LifeWorld';
import {formatCents as money} from '../money';
export function EventScene({event,snapshot,scenario,reduced}:{event:LifeEvent;snapshot:Snapshot;scenario:Scenario;reduced:boolean}){
 const scene=eventScene(event,snapshot),[index,setIndex]=useState(0),[replay,setReplay]=useState(0),marker=useId(),flow=scene.flows[index];
 const statusRef=useRef<HTMLParagraphElement>(null);
 useEffect(()=>{if(index!==0||replay!==0)statusRef.current?.focus();},[index,replay]);
 return <section aria-label="這張卡牌的生活演出" className={'eventScene'+(reduced?' reduced':'')} data-scene-area={scene.area}><p className="sceneCaption">卡牌關聯區域：{scene.label} · 第 {snapshot.month} 月的模擬狀態{scene.occurrenceNumber!==null?` · 第${scene.occurrenceNumber}次到期`:''}</p><div className="eventSceneWorld"><LifeWorld snapshot={snapshot} appearance={scenario.presentation} age={scenario.profile.age+Math.floor(snapshot.month/12)}/><svg className="eventAreaOverlay" viewBox="0 0 1000 500" role="img" aria-label={'卡牌區域標記：'+scene.label}><circle className="eventAreaRing" cx={scene.x} cy={scene.y} r="48"/><text x={scene.x} y={Math.max(25,scene.y-58)} textAnchor="middle">{scene.label}</text></svg></div>
 <section aria-label="本卡牌直接來源金流"><h3>沿著這張卡牌的資金來源查看</h3><p>僅列出本月直接以此卡牌為來源的實際金流，不是獨立貢獻估計；其他收支請看下方同月全表。</p>{flow?<><p ref={statusRef} tabIndex={-1} role="status">第 {index+1} / {scene.flows.length} 筆 · 同月全表第 {flow.index+1} 筆 · {money(flow.amount)}</p><svg key={replay+':'+index} className="eventMoneyPath" viewBox="0 0 600 120" role="img" aria-label={`${scene.label}：${flow.amount>0?'現金流入':'現金流出'} ${money(flow.amount)}`}><defs><marker id={marker} markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0L8 4L0 8Z" fill="currentColor"/></marker></defs><rect x="5" y="25" width="170" height="70" rx="16"/><rect x="425" y="25" width="170" height="70" rx="16"/><text x="90" y="65" textAnchor="middle">{scene.label}</text><text x="510" y="65" textAnchor="middle">現金</text><path className="moneyTravel" d={flow.amount>0?'M185 60H415':'M415 60H185'} markerEnd={`url(#${marker})`}/></svg><p>項目來源：{flow.entityId} · 卡牌：{flow.sourceId}</p><button disabled={index===scene.flows.length-1} onClick={()=>setIndex(index+1)}>下一筆本卡牌金流</button><button onClick={()=>{setIndex(0);setReplay(replay+1);}}>重播本卡牌資金動線</button></>:<p>本月沒有直接以這張卡牌為來源的金流。狀態、非現金變動或其他來源影響，請查看當月全表與卡牌參數。</p>}</section></section>;
}
