'use client';
import {EditorWidthControl} from './EditorDock';
import {MonthInput} from './MonthInput';
import {useEffect,useRef,useState} from 'react';
import {getReferences,type InvestmentEvent,type Project,type Scenario} from '@/domain/model';
import {createEventEditSession} from '@/domain/event-preview';
import {investmentOptions,readInvestmentForm,rateInput} from '../investment-form';
import {centsInput,eventNames} from '../event-form';
import {useModalFocus} from './FinancialForms';
import {InvestmentImpactPreview} from './InvestmentImpactPreview';
import {userMessage} from '../messages';
type Session=ReturnType<typeof createEventEditSession>;
export function InvestmentEventEditor({candidateOnly=false,project,scenario,event,isNew,removing=false,returnFocus,onClose,onApply}:{candidateOnly?:boolean;project:Project;scenario:Scenario;event:InvestmentEvent;isNew:boolean;removing?:boolean;returnFocus:HTMLElement|null;onClose:()=>void;onApply:(p:Project)=>void}){
 const [error,setError]=useState(''),[review,setReview]=useState<{session:Session;names:Map<string,string>;key:number}|null>(null),form=useRef<HTMLFormElement>(null),heading=useRef<HTMLHeadingElement>(null),sessionRef=useRef<Session|null>(null),reviewKey=useRef(0);useEffect(()=>()=>sessionRef.current?.cancel(),[]);
 function invalidate(){sessionRef.current?.cancel();sessionRef.current=null;setReview(null);setError('');}function close(){invalidate();onClose();}
 const modal=useModalFocus(true,close,returnFocus),options=investmentOptions(scenario);
 function preview(){invalidate();try{const next=removing?null:readInvestmentForm(event,new FormData(form.current!)),events=removing?scenario.events.filter(e=>e.id!==event.id):isNew?[...scenario.events,next!]:scenario.events.map(e=>e.id===event.id?next!:e),session=createEventEditSession(project,{scenarioId:scenario.id,revision:scenario.revision},events);sessionRef.current=session;setReview({session,names:investmentOptions({...scenario,events}).names,key:++reviewKey.current});requestAnimationFrame(()=>heading.current?.focus());}catch(e){setError(userMessage(e));}}
 function amount(key:string,label:string,value:number){return <label>{label}（元）<input name={key} inputMode="decimal" maxLength={14} defaultValue={value<0?'':centsInput(value)}/></label>;}
 const proportion=event.type==='investmentReturn'||event.type==='expenseInflation'||event.type==='assetGrowth';
 const assets=options.assets.filter(x=>(x.kind==='investment')===(event.type==='investmentTransfer'||event.type==='investmentReturn'));
 return <section ref={modal} className="editor" role="dialog" aria-modal="true" aria-label={removing?'移除投資環境事件':'設定投資與環境'}><div className="familyPanel"><EditorWidthControl/>{candidateOnly&&<p role="status">正在設定危機候選草稿：此表單確認只加入草稿。返回後仍須預覽並確認整個危機方案，才會更新目前人生。</p>}<h2>{removing?'移除：':''}{eventNames[event.type]}</h2><p>由你明確設定假設，沒有行情、隨機市場或保證收益。投入本金不是收入，重估不產生現金；確認後仍須另按儲存。</p>
 {removing?<><p>移除須完整驗證，不自動刪除相關交易或終止事件。</p><ul>{getReferences(scenario.profile,scenario.events).filter(r=>r.ownerEventId===event.id||r.targetId===event.id||event.type==='investmentStart'&&r.targetId===event.assetId).map((r,i)=><li key={i}>引用 · {options.names.get(r.targetId)??r.targetId}</li>)}</ul><button onClick={preview}>預覽移除投資環境事件</button></>:<form ref={form} noValidate onSubmit={e=>{e.preventDefault();preview();}} onInput={invalidate} onChange={invalidate}>
 <MonthInput startAge={scenario.profile.age} minimum={(scenario.forkMonth??0)+1} defaultValue={event.month} label="發生月份"/>
 {event.type==='investmentStart'&&<label>投資來源名稱<input name="name" maxLength={80} defaultValue={event.name}/></label>}
 {'assetId' in event&&event.type!=='investmentStart'&&<label>指定資產<select name="assetId" aria-label="指定資產" defaultValue={event.assetId}><option value="">請明確選擇</option>{assets.map(x=><option key={x.id} value={x.id}>{x.name} · 第{x.startMonth}月起</option>)}</select></label>}
 {event.type==='investmentTransfer'&&<><label>本金方向<select name="direction" aria-label="本金方向" defaultValue={event.direction}><option value="">請明確選擇</option><option value="in">投入</option><option value="out">贖回</option></select></label>{amount('amount','本金金額',event.amount)}{amount('fee','本次費用',event.fee)}<p>費用另列，投入不享當月期初報酬；贖回不得超過持有值。同月新來源須明選依賴。</p></>}
 {event.type==='expenseInflation'&&<fieldset><legend>明確指定支出</legend>{options.expenses.map(x=><label key={x.id} className="careerChoice"><input type="checkbox" name="expenseIds" value={x.id} defaultChecked={event.expenseIds.includes(x.id)}/>{x.name} · 第{x.startMonth}月起</label>)}</fieldset>}
 {proportion&&<><label>每月比例（%）<input name="monthlyRate" inputMode="decimal" maxLength={9} defaultValue={isNew?'':rateInput(event.monthlyRatePpm)}/></label><label>假設結束月份（留空至人生終點）<input name="endMonth" inputMode="numeric" defaultValue={event.endMonth??''}/></label><p>−100% 至 100%，最多四位小數；結束月份不含該月。明確設定支出金額優先於當月通膨。零比例仍是可追溯的假設。</p></>}
 {event.type==='loanRateChange'&&<><label>指定可變貸款<select name="liabilityId" aria-label="指定可變貸款" defaultValue={event.liabilityId}><option value="">請明確選擇</option>{options.loans.map(x=><option key={x.id} value={x.id}>{x.name} · 第{x.startMonth}月起</option>)}</select></label><label>名目年利率（%）<input name="annualRate" inputMode="decimal" maxLength={7} defaultValue={isNew?'':rateInput(event.annualRatePpm)}/></label><p>以當時本金與剩餘期數重算月付，不改固定貸款；首付款前不提前計息。</p></>}
 {event.type==='assetRevalue'&&amount('value','明確資產新價',event.value)}
 {event.type==='assumptionEnd'&&<><label>指定原假設<select name="assumptionEventId" aria-label="指定原假設" defaultValue={event.assumptionEventId}><option value="">請明確選擇</option>{options.assumptions.map(x=><option key={x.id} value={x.id}>{options.names.get(x.id)}</option>)}</select></label><p>本月起停止整張假設，不退款、不回復已發生數字；可在分支新增未來終止，保留過去卡牌。通膨假設的全部已選支出一起終止。</p></>}
 {event.type==='investmentStart'&&<p>只建立零持有值來源，本金須另行明確投入；不自動給定資產或收益。</p>}
 <details><summary>同月順序與事件關聯</summary><label>同月順序<input name="sequence" inputMode="numeric" defaultValue={event.sequence}/></label>{scenario.events.filter(e=>e.id!==event.id).map(e=><label className="careerChoice" key={e.id}><input type="checkbox" name="dependsOn" value={e.id} defaultChecked={event.dependsOn.includes(e.id)}/>第{e.month}月 · {eventNames[e.type]}</label>)}</details><button type="submit">預覽完整投資環境影響</button></form>}
 {error&&<p role="alert">{error}</p>}{review&&<InvestmentImpactPreview key={review.key} session={review.session} names={review.names} headingRef={heading} onConfirm={()=>{try{const next=review.session.confirm(project);sessionRef.current=null;onApply(next);}catch(e){setError(userMessage(e));}}}/>}
 <button onClick={close}>取消投資環境事件</button></div></section>;
}
