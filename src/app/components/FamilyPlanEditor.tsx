'use client';
import {EditorWidthControl} from './EditorDock';
import {MonthInput} from './MonthInput';
import {useEffect,useRef,useState} from 'react';
import {getReferences,type Project,type Scenario} from '@/domain/model';
import {createEventEditSession} from '@/domain/event-preview';
import {eventNames} from '../event-form';
import {sourceOptions} from '../family-event-form';
import {planRows,readPlanForm,type PlanCard,type PlanRows} from '../family-plan-form';
import {FamilyImpactPreview,type FamilyPreview} from './FamilyImpactPreview';
import {useModalFocus} from './FinancialForms';
import {userMessage} from '../messages';
type Session=ReturnType<typeof createEventEditSession>;
export function FamilyPlanEditor({candidateOnly=false,project,scenario,event,isNew,removing=false,returnFocus,onClose,onApply}:{candidateOnly?:boolean;project:Project;scenario:Scenario;event:PlanCard;isNew:boolean;removing?:boolean;returnFocus:HTMLElement|null;onClose:()=>void;onApply:(p:Project)=>void}){
 const [rows,setRows]=useState(()=>planRows(event)),[error,setError]=useState(''),[review,setReview]=useState<{session:Session;preview:FamilyPreview}|null>(null),form=useRef<HTMLFormElement>(null),heading=useRef<HTMLHeadingElement>(null),sessionRef=useRef<Session|null>(null);
 useEffect(()=>()=>sessionRef.current?.cancel(),[]);
 function invalidate(){sessionRef.current?.cancel();sessionRef.current=null;setReview(null);setError('');}
 function close(){invalidate();onClose();}
 const modal=useModalFocus(true,close,returnFocus);
 function preview(){invalidate();try{const next=removing?null:readPlanForm(event,new FormData(form.current!),rows),events=removing?scenario.events.filter(e=>e.id!==event.id):isNew?[...scenario.events,next!]:scenario.events.map(e=>e.id===event.id?next!:e),session=createEventEditSession(project,{scenarioId:scenario.id,revision:scenario.revision},events);sessionRef.current=session;setReview({session,preview:session.getPreview()});requestAnimationFrame(()=>heading.current?.focus());}catch(e){setError(userMessage(e));}}
 function update(kind:keyof PlanRows,id:string,patch:Record<string,string>){invalidate();setRows({...rows,[kind]:rows[kind].map(x=>x.id===id?{...x,...patch}:x)});}
 function remove(kind:keyof PlanRows,id:string){invalidate();setRows({...rows,[kind]:rows[kind].filter(x=>x.id!==id)});}
 const ids=event.type==='familyCostPlan'?[event.planId,...event.stages.map(x=>x.expenseId),...event.oneOffs.map(x=>x.flowId)]:[],refs=getReferences(scenario.profile,scenario.events).filter(r=>r.ownerEventId!==event.id&&(ids.includes(r.targetId)||r.targetKind==='event'&&r.targetId===event.id));
 return <section ref={modal} className="editor" role="dialog" aria-modal="true" aria-label={removing?'移除家庭計畫':'設定家庭計畫'}><div className="familyPanel"><EditorWidthControl/>{candidateOnly&&<p role="status">正在設定危機候選草稿：此表單確認只加入草稿。返回後仍須預覽並確認整個危機方案，才會更新目前人生。</p>}<h2>{removing?'移除':isNew?'新增':'編輯'}{eventNames[event.type]}</h2><p>{scenario.name} · 所有分段、一次成本與引用會一併驗證。預覽不改工作，確認後套用至本局。</p>
 {removing?<><p>移除原計畫會重算整段人生。若只想停止未來費用，請新增「結束家庭計畫」；已鎖定的原計畫不能移除。</p>{refs.map((r,i)=><p key={i}>第 {scenario.events.find(e=>e.id===r.ownerEventId)?.month} 月 · {eventNames[scenario.events.find(e=>e.id===r.ownerEventId)!.type]}仍引用此計畫／分段。</p>)}<button onClick={preview}>預覽移除影響</button></>:<form ref={form} noValidate onChange={invalidate} onSubmit={e=>{e.preventDefault();preview();}}>
 <MonthInput startAge={scenario.profile.age} minimum={(scenario.forkMonth??0)+1} defaultValue={event.month} label="發生月份"/>
 {event.type==='familyPlanEnd'?<><label>指定家庭計畫<select name="planId" aria-label="指定家庭計畫" defaultValue={event.planId}><option value="">請明確選擇計畫</option>{scenario.events.filter(e=>e.type==='familyCostPlan').map((e,i)=><option key={e.id} value={e.planId}>{i+1}. {e.name} · 第 {e.month} 月建立</option>)}</select></label><p>生效月起停止這份計畫的未來分段與一次成本；已付不退款，原排程與過去快照保留。終止月須晚於建立月；已鎖定計畫可新增未來終止。</p></>:<>
 <label>計畫名稱<input name="name" maxLength={80} defaultValue={event.name}/></label><label>指定成員<select name="memberId" aria-label="指定成員" defaultValue={event.memberId}><option value="">請明確選擇成員</option>{sourceOptions(scenario,'member').map((m,i)=><option key={m.id} value={m.id}>{i+1}. {m.name} · 第 {m.startMonth} 月起</option>)}</select></label><label>計畫用途<select name="purpose" aria-label="計畫用途" defaultValue={event.purpose}><option value="">請明確選擇用途</option><option value="dependent">扶養</option><option value="education">教育</option></select></label><p>不預設學制、補助或費用。區間包含開始月、不包含結束月；分段不可重疊，可相接。一次成本只扣一次，不另輸入總費用。</p>
 {rows.stages.map((x,i)=><fieldset key={x.id} aria-label={`費用分段 ${i+1}`}><legend>費用分段 {i+1}</legend><label>分段名稱<input value={x.name} maxLength={80} onChange={e=>update('stages',x.id,{name:e.target.value})}/></label><label>開始月份<input inputMode="numeric" value={x.startMonth} onChange={e=>update('stages',x.id,{startMonth:e.target.value})}/></label><label>結束月份（空白表示持續）<input inputMode="numeric" value={x.endMonth} onChange={e=>update('stages',x.id,{endMonth:e.target.value})}/></label><label>每月金額（元）<input inputMode="decimal" maxLength={14} value={x.amount} onChange={e=>update('stages',x.id,{amount:e.target.value})}/></label><button type="button" onClick={()=>remove('stages',x.id)}>移除分段 {i+1}</button></fieldset>)}
 <button type="button" disabled={rows.stages.length>=20} onClick={()=>{invalidate();setRows({...rows,stages:[...rows.stages,{id:crypto.randomUUID(),name:'',startMonth:'',endMonth:'',amount:''}]});}}>新增費用分段</button>
 {rows.oneOffs.map((x,i)=><fieldset key={x.id} aria-label={`一次成本 ${i+1}`}><legend>一次成本 {i+1}</legend><label>成本名稱<input value={x.name} maxLength={80} onChange={e=>update('oneOffs',x.id,{name:e.target.value})}/></label><label>入帳月份<input inputMode="numeric" value={x.month} onChange={e=>update('oneOffs',x.id,{month:e.target.value})}/></label><label>一次金額（元）<input inputMode="decimal" maxLength={14} value={x.amount} onChange={e=>update('oneOffs',x.id,{amount:e.target.value})}/></label><button type="button" onClick={()=>remove('oneOffs',x.id)}>移除一次成本 {i+1}</button></fieldset>)}
 <button type="button" disabled={rows.oneOffs.length>=20} onClick={()=>{invalidate();setRows({...rows,oneOffs:[...rows.oneOffs,{id:crypto.randomUUID(),name:'',month:'',amount:''}]});}}>新增一次成本</button></>}
 <details><summary>同月順序與事件關聯</summary><label>同月順序（從0開始）<input name="sequence" inputMode="numeric" defaultValue={event.sequence}/></label><fieldset><legend>先執行哪些事件</legend>{scenario.events.filter(e=>e.id!==event.id).map(e=><label key={e.id}><input type="checkbox" name="dependsOn" value={e.id} defaultChecked={event.dependsOn.includes(e.id)}/>第 {e.month} 月 · {eventNames[e.type]} · 順序 {e.sequence}</label>)}</fieldset></details><button type="submit">預覽完整家庭影響</button></form>}
 {error&&<p role="alert">{error}</p>}{review&&<FamilyImpactPreview preview={review.preview} headingRef={heading} onConfirm={()=>{try{const next=review.session.confirm(project);sessionRef.current=null;onApply(next);}catch(e){setError(userMessage(e));}}}/>}
 <button onClick={close}>取消家庭計畫</button></div></section>;
}
