'use client';
import {EditorWidthControl} from './EditorDock';
import {MonthInput} from './MonthInput';
import {useEffect,useRef,useState} from 'react';
import {getReferences,type Project,type Scenario} from '@/domain/model';
import {createEventEditSession} from '@/domain/event-preview';
import {eventNames,centsInput} from '../event-form';
import {readFamilyEventForm,sourceOptions,purposeNames,incomeKinds,expenseKinds,type FamilyCard} from '../family-event-form';
import {relationNames} from '../family-entry';
import {FamilyImpactPreview,type FamilyPreview} from './FamilyImpactPreview';
import {useModalFocus} from './FinancialForms';
import {userMessage} from '../messages';
type Session=ReturnType<typeof createEventEditSession>;
export function FamilyEventEditor({candidateOnly=false,project,scenario,event,isNew,removing=false,returnFocus,onClose,onApply}:{candidateOnly?:boolean;project:Project;scenario:Scenario;event:FamilyCard;isNew:boolean;removing?:boolean;returnFocus:HTMLElement|null;onClose:()=>void;onApply:(p:Project)=>void}){
 const [error,setError]=useState(''),[review,setReview]=useState<{session:Session;preview:FamilyPreview}|null>(null),form=useRef<HTMLFormElement>(null),heading=useRef<HTMLHeadingElement>(null),sessionRef=useRef<Session|null>(null);
 useEffect(()=>()=>sessionRef.current?.cancel(),[]);
 function invalidate(){sessionRef.current?.cancel();sessionRef.current=null;setReview(null);setError('');}
 function close(){invalidate();onClose();}
 const modal=useModalFocus(true,close,returnFocus);
 function preview(){invalidate();try{const next=removing?null:readFamilyEventForm(event,new FormData(form.current!)),events=removing?scenario.events.filter(e=>e.id!==event.id):isNew?[...scenario.events,next!]:scenario.events.map(e=>e.id===event.id?next!:e),session=createEventEditSession(project,{scenarioId:scenario.id,revision:scenario.revision},events);sessionRef.current=session;setReview({session,preview:session.getPreview()});requestAnimationFrame(()=>heading.current?.focus());}catch(e){setError(userMessage(e));}}
 function choices(name:string,label:string,items:Record<string,string>,value:string,optional=false){return <label>{label}<select aria-label={label} name={name} required={!optional} defaultValue={value}><option value="">{optional?'明確不綁定成員':'請明確選擇'}</option>{Object.entries(items).map(([id,text])=><option key={id} value={id}>{text}</option>)}</select></label>;}
 function target(kind:'member'|'income'|'expense',optional=false){const options=sourceOptions(scenario,kind).filter(x=>x.originEventId!==event.id),value=kind==='member'&&'memberId' in event?event.memberId??'':kind==='income'&&'incomeId' in event?event.incomeId:kind==='expense'&&'expenseId' in event?event.expenseId:'';return <label>{kind==='member'?'指定成員':kind==='income'?'指定收入來源':'指定支出項目'}<select aria-label={kind==='member'?'指定成員':kind==='income'?'指定收入來源':'指定支出項目'} name={kind==='member'?'memberId':'target'} required={!optional} defaultValue={value}><option value="">{optional?'明確不綁定成員':'請指定來源'}</option>{options.map((x,i)=><option key={x.id} value={x.id}>{i+1}. {x.name} · 第 {x.startMonth} 月起 · {x.endMonth===null?'未設自然終點':`第 ${x.endMonth} 月起結束`} · {x.originEventId?'事件建立':'初始資料'}</option>)}</select></label>;}
 const source=event.type==='incomeStart'?event.income:event.type==='expenseStart'?event.expense:null;
 const referencedId=event.type==='memberStart'?event.memberId:source?.id??(event.type==='oneOffCashflow'?event.flowId:null);
 const refs=getReferences(scenario.profile,scenario.events).filter(r=>r.ownerEventId!==event.id&&(r.targetId===referencedId||r.targetKind==='event'&&r.targetId===event.id));
 return <section ref={modal} className="editor" role="dialog" aria-modal="true" aria-label={removing?'移除家庭事件':'設定家庭事件'}><div className="familyPanel"><EditorWidthControl/>{candidateOnly&&<p role="status">正在設定危機候選草稿：此表單確認只加入草稿。返回後仍須預覽並確認整個危機方案，才會更新目前人生。</p>}<h2>{removing?'移除':isNew?'新增':'編輯'}{eventNames[event.type]}</h2><p>{scenario.name} · 預覽不改工作；確認後套用至本局。同月建立後使用的來源，須明確選擇建立事件作為先執行關聯。完整候選會檢查有效期間與分支鎖定。</p>
 {removing?<><p>移除前需明確處理全部引用與關聯，不會一併刪除其他事件。</p>{refs.map((r,i)=><p key={i}>第 {scenario.events.find(e=>e.id===r.ownerEventId)?.month} 月 · {eventNames[scenario.events.find(e=>e.id===r.ownerEventId)!.type]}仍引用此事件／來源。</p>)}<button onClick={preview}>預覽移除影響</button></>:<form ref={form} noValidate onChange={invalidate} onSubmit={e=>{e.preventDefault();preview();}}>
 <MonthInput startAge={scenario.profile.age} minimum={(scenario.forkMonth??0)+1} defaultValue={event.month} label="發生月份"/>
 {(event.type==='memberStart'||event.type==='oneOffCashflow'||source)&&<label>名稱<input name="name" maxLength={80} defaultValue={source?.name??('name' in event?event.name:'')}/></label>}
 {event.type==='memberStart'||event.type==='memberRelationChange'?<>{event.type==='memberRelationChange'&&target('member')}{choices('relation','家庭關係',relationNames,event.relation)}</>:event.type==='memberEnd'?target('member'):null}
 {(event.type==='memberStart'||source)&&<label>結束月份（此月起不再有效，空白表示持續）<input name="endMonth" inputMode="numeric" defaultValue={source?.endMonth??(event.type==='memberStart'?event.endMonth??'':'')}/></label>}
 {event.type==='oneOffCashflow'&&<>{choices('direction','收支方向',{income:'收入',expense:'支出'},event.direction)}{choices('purpose','用途',purposeNames,event.purpose)}{target('member',true)}</>}
 {source&&<>{choices('kind','來源種類',event.type==='incomeStart'?incomeKinds:expenseKinds,source.kind)}{target('member',true)}</>}
 {(source||event.type==='oneOffCashflow')&&<label>{source?'每月金額':'一次金額'}（元）<input name="amount" inputMode="decimal" maxLength={14} defaultValue={centsInput(source?.amount??(event.type==='oneOffCashflow'?event.amount:0))}/></label>}
 {event.type==='incomeEnd'&&target('income')}{event.type==='expenseEnd'&&target('expense')}
 {event.type==='memberEnd'&&<p>成員結束不會自動停費。請先明確安排綁定來源／計畫的終止或重新指定，再預覽成員結束；仍有超期引用時不能套用。</p>}
 {(event.type==='incomeEnd'||event.type==='expenseEnd')&&<p>此月起停止指定來源，保留已付紀錄，不影響其他收支或貸款。</p>}
 <details><summary>同月順序與事件關聯</summary><label>同月順序（從0開始）<input name="sequence" inputMode="numeric" defaultValue={event.sequence}/></label><fieldset><legend>先執行哪些事件</legend>{scenario.events.filter(e=>e.id!==event.id).map(e=><label key={e.id}><input type="checkbox" name="dependsOn" value={e.id} defaultChecked={event.dependsOn.includes(e.id)}/>第 {e.month} 月 · {eventNames[e.type]} · 順序 {e.sequence}</label>)}</fieldset></details>
 <button type="submit">預覽完整家庭影響</button></form>}
 {error&&<p role="alert">{error}</p>}{review&&<FamilyImpactPreview preview={review.preview} headingRef={heading} onConfirm={()=>{try{const next=review.session.confirm(project);sessionRef.current=null;onApply(next);}catch(e){setError(userMessage(e));}}}/>}
 <button onClick={close}>取消家庭事件</button></div></section>;
}
