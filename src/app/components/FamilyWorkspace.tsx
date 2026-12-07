'use client';
import {useEffect,useRef,useState} from 'react';
import type {Project,Scenario,Snapshot} from '@/domain/model';
import {createStateEditSession} from '@/domain/event-preview';
import {memberDrafts,memberReferenceGroups,prepareMemberUpdate,relationNames,type MemberDraft} from '../family-entry';
import {FamilyImpactPreview,type FamilyPreview} from './FamilyImpactPreview';
import {useModalFocus} from './FinancialForms';
import {eventNames} from '../event-form';
import {formatCents as money} from '../money';
import {userMessage} from '../messages';
type Session=ReturnType<typeof createStateEditSession>;
export function FamilyWorkspace({project,scenario,snapshot,returnFocus,onClose,onApply,onLocate,onConfigure,onConfigureEducation,baselineOnly=false}:{baselineOnly?:boolean;project:Project;scenario:Scenario;snapshot:Snapshot;returnFocus:HTMLElement|null;onClose:()=>void;onApply:(p:Project)=>void;onLocate:(month:number)=>void;onConfigure:()=>void;onConfigureEducation:()=>void}){
 const [editing,setEditing]=useState(false),[rows,setRows]=useState(()=>memberDrafts(scenario)),[choices,setChoices]=useState<Record<string,string>>({}),[problem,setProblem]=useState(''),[review,setReview]=useState<{session:Session;preview:FamilyPreview}|null>(null);
 const draftHeading=useRef<HTMLHeadingElement>(null),reviewHeading=useRef<HTMLHeadingElement>(null);
 const latestSession=useRef<Session|null>(null);
 useEffect(()=>()=>latestSession.current?.cancel(),[]);
 function invalidate(){latestSession.current?.cancel();latestSession.current=null;setReview(null);setProblem('');}
 function close(){invalidate();onClose();}
 const modal=useModalFocus(true,close,returnFocus),groups=memberReferenceGroups(scenario,rows);
 useEffect(()=>{if(editing)draftHeading.current?.focus();},[editing]);
 function change(id:string,patch:Partial<MemberDraft>){invalidate();setRows(rows.map(m=>m.id===id?{...m,...patch}:m));}
 function preview(){invalidate();try{const session=createStateEditSession(project,{scenarioId:scenario.id,revision:scenario.revision},prepareMemberUpdate(scenario,rows,choices));latestSession.current=session;setReview({session,preview:session.getPreview()});requestAnimationFrame(()=>reviewHeading.current?.focus());}catch(e){setProblem(userMessage(e));}}
 function locate(eventId:string|null){const event=scenario.events.find(e=>e.id===eventId);onLocate(event?.month??0);}
 const members=Object.entries(snapshot.members),plans=Object.entries(snapshot.familyPlans);
 return <section ref={modal} className="editor" role="dialog" aria-modal="true" aria-label={baselineOnly?'本局起點家庭':'家庭與教育'}><div className="familyPanel"><p className="eyebrow">YOUR FAMILY, YOUR CHOICES · 第 {snapshot.month} 月</p><h2>{baselineOnly?'本局起點':scenario.name}的家庭與教育</h2>{baselineOnly&&<p className="warning">只修訂本局起點，新建人生才採用此版本；既有人生不變。</p>}<p>家庭關係、成員與費用由你明確設定。沒有設定代表未指定，不代表單身、沒有子女或沒有家庭責任。</p>
 {!editing?<><section aria-label="目前家庭成員"><h3>當月家庭成員</h3>{!members.length?<p>目前沒有已設定的家庭成員。</p>:<ul className="familyOverview">{members.map(([id,m])=><li key={id}><strong>{m.name}</strong><p>{relationNames[m.relation]} · {m.active?'有效':'已結束'} · 第 {m.startMonth} 月起，{m.endMonth===null?'持續':`第 ${m.endMonth} 月起結束`}</p><button onClick={()=>locate(m.lastStateEventId??m.originEventId)}>查看{m.originEventId===null?'初始':'成員'}來源</button></li>)}</ul>}</section>
 <section aria-label="目前家庭計畫"><h3>扶養與教育計畫</h3>{!plans.length?<p>目前沒有已建立的家庭費用計畫。</p>:<ul className="familyOverview">{plans.map(([id,p])=><li key={id}><strong>{p.name}</strong><p>成員：{snapshot.members[p.memberId]?.name??'指定成員'} · {p.purpose==='education'?'教育':'扶養'} · {p.active?p.stageActive?'當月分段有效':'已規劃，當月無有效分段':'已終止'}</p><p>本月費用 {money(p.monthCost)} · 已付費用 {money(p.paidCost)}</p><button onClick={()=>locate(p.endedByEventId??p.originEventId)}>查看計畫來源</button></li>)}</ul>}</section>
 <div className="actions">{!baselineOnly&&<><button onClick={onConfigure}>規劃家庭事件</button><button onClick={onConfigureEducation}>規劃扶養與教育計畫</button></>}<button disabled={scenario.parentId!==null} onClick={()=>setEditing(true)}>管理初始成員</button></div>{scenario.parentId!==null&&<p>分支保留初始成員，請選擇原始人生修改。此處顯示這個分支自己的家庭狀態。</p>}
 </>:<><h3 ref={draftHeading} tabIndex={-1}>管理月0的初始成員</h3><p>修改會重算完整人生並保留原資料。移除成員若仍有引用，需在同一候選明確重新指定；不會自動刪除計畫或取消費用。</p><form onSubmit={e=>{e.preventDefault();preview();}} noValidate>{rows.length===0&&<p>尚未設定初始成員。</p>}{rows.map((m,i)=><fieldset key={m.id} aria-label={`初始成員 ${i+1}`}><legend>初始成員 {i+1}</legend><label>名稱<input required maxLength={80} value={m.name} onChange={e=>change(m.id,{name:e.target.value})}/></label><label>關係<select required aria-label="關係" value={m.relation} onChange={e=>change(m.id,{relation:e.target.value})}><option value="">請明確選擇關係</option>{Object.entries(relationNames).map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label><label>結束月份（此月起不再有效，空白表示持續）<input inputMode="numeric" value={m.endMonth} onChange={e=>change(m.id,{endMonth:e.target.value})}/></label><button type="button" onClick={()=>{invalidate();setChoices({});setRows(rows.filter(row=>row.id!==m.id));}}>移除成員 {i+1}</button></fieldset>)}<button type="button" disabled={rows.length>=20} onClick={()=>{invalidate();setChoices({});setRows([...rows,{id:crypto.randomUUID(),name:'',relation:'',endMonth:''}]);}}>新增初始成員</button>
 {!!groups.length&&<fieldset aria-label="已移除成員的引用"><legend>已移除成員的引用</legend>{groups.map(group=>{const event=scenario.events.find(e=>e.id===group.eventId)!,original=scenario.profile.members?.find(m=>m.id===group.targetId);return <label key={group.key}>第 {event.month} 月 · {eventNames[event.type]} · 原成員：{original?.name}<select required aria-label={`重新指定第 ${event.month} 月${eventNames[event.type]}`} value={choices[group.key]??''} onChange={e=>{invalidate();setChoices({...choices,[group.key]:e.target.value});}}><option value="">請重新指定成員</option>{rows.map((row,i)=><option key={row.id} value={row.id}>{i+1}. {row.name||'尚未命名'} · {relationNames[row.relation as keyof typeof relationNames]??'未選關係'}</option>)}</select><small>此設定一併適用於 {group.references.length} 筆相關引用，包含計畫內的分段與一次成本。</small></label>;})}</fieldset>}
 <button type="submit">預覽完整家庭影響</button></form></>}
 {problem&&<p role="alert">{problem}</p>}{review&&<FamilyImpactPreview preview={review.preview} headingRef={reviewHeading} onConfirm={()=>{try{const next=review.session.confirm(project);latestSession.current=null;onApply(next);}catch(e){setProblem(userMessage(e));}}}/>}
 <button onClick={close}>{editing?'取消家庭變更':'關閉家庭與教育'}</button></div></section>;
}
