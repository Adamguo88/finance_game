'use client';
import {RecurringEventEditor} from './RecurringEventEditor';
import {createRecurringDraft,isRecurringEvent} from '../recurring-form';
import {useRef,useState} from 'react';
import {isFinancialEvent,isTransportEvent,isCareerEvent,isInsuranceEvent,isInvestmentEvent,type LifeEvent,type Project,type Scenario} from '@/domain/model';
import {forkScenario} from '@/domain/scenarios';
import {createGapDecision} from '@/domain/gap-decision';
import {createEventDraft,eventNames} from '../event-form';
import {createTransportDraft} from '../transport-form';
import {createFamilyEventDraft,isFamilyCard} from '../family-event-form';
import {isPlanCard} from '../family-plan-form';
import {FamilyPlanEditor} from './FamilyPlanEditor';
import {CareerEventEditor} from './CareerEventEditor';
import {InsuranceEventEditor} from './InsuranceEventEditor';
import {InvestmentEventEditor} from './InvestmentEventEditor';
import {EventEditor} from './EventEditor';
import {TransportEventEditor} from './TransportEventEditor';
import {FamilyEventEditor} from './FamilyEventEditor';
import {useModalFocus} from './FinancialForms';
import {formatCents as money} from '../money';
import {userMessage} from '../messages';
type Review=ReturnType<typeof createGapDecision>;
export function GapDecision({project,scenario,month,onClose,onApply,returnFocus}:{project:Project;scenario:Scenario;month:number;onClose:()=>void;onApply:(p:Project,target:string,source:string)=>void;returnFocus:HTMLElement|null}){
 const [route,setRoute]=useState('original'),[name,setName]=useState('危機應對的另一人生'),[point,setPoint]=useState(String(Math.max(scenario.forkMonth??0,month-1))),[working,setWorking]=useState<Project|null>(null),[target,setTarget]=useState(scenario.id),[error,setError]=useState(''),[editor,setEditor]=useState<{event:LifeEvent;isNew:boolean}|null>(null),[review,setReview]=useState<Review|null>(null),[page,setPage]=useState(0);
 const previewHeading=useRef<HTMLHeadingElement>(null);
 function focusPreview(){requestAnimationFrame(()=>previewHeading.current?.focus());}
 function turnPage(next:number){setPage(next);focusPreview();}
 const branch=useRef<{id:string;name:string;month:number}|undefined>(undefined),base=useRef(project);
 function invalidate(){review?.cancel();setReview(null);setError('');}
 function close(){review?.cancel();onClose();}
 const ref=useModalFocus(!editor,close,returnFocus),s=(working??project).scenarios.find(s=>s.id===target)!;
 function prepare(){try{branch.current=route==='branch'?{id:crypto.randomUUID(),name,month:Number(point)}:undefined;if(route==='branch'&&point.trim()==='')throw Error('請填入分支月份');const p=branch.current?forkScenario(base.current,{scenarioId:scenario.id,revision:scenario.revision},branch.current.id,branch.current.name,branch.current.month):structuredClone(base.current);setTarget(branch.current?.id??scenario.id);setWorking(p);setError('');}catch(e){setError(userMessage(e));}}
 function add(type:'expenseChange'|'sellAsset'|'borrow'|'oneOffCashflow'|'recurringEnd'){
 try{invalidate();const id=()=>crypto.randomUUID(),at=Math.max(0,month-1),event=type==='recurringEnd'?createRecurringDraft(type,s,at,id):type==='expenseChange'?createEventDraft(type,s,at,id):type==='oneOffCashflow'?createFamilyEventDraft(type,s,at,id):createTransportDraft(type,s,at,id);setEditor({event,isNew:true});}catch(e){setError(userMessage(e));}}
 function staged(p:Project){setWorking(p);setEditor(null);invalidate();}
 if(editor&&working){const props={candidateOnly:true,project:working,scenario:s,...editor,onApply:staged,onClose:()=>setEditor(null),returnFocus:null};if(isRecurringEvent(editor.event))return <RecurringEventEditor {...props} event={editor.event}/>;if(isPlanCard(editor.event))return <FamilyPlanEditor {...props} event={editor.event}/>;if(isCareerEvent(editor.event))return <CareerEventEditor {...props} event={editor.event}/>;if(isInsuranceEvent(editor.event))return <InsuranceEventEditor {...props} event={editor.event}/>;if(isInvestmentEvent(editor.event))return <InvestmentEventEditor {...props} event={editor.event}/>;if(isFinancialEvent(editor.event))return <EventEditor {...props} event={editor.event}/>;if(isTransportEvent(editor.event))return <TransportEventEditor {...props} event={editor.event}/>;if(isFamilyCard(editor.event))return <FamilyEventEditor {...props} event={editor.event}/>;}
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="可執行危機方案"><div className="familyPanel"><h2>可執行危機方案</h2><p>來源：{scenario.name} · 決策觀察月份 {month}。草稿只在此視窗，確認完整方案後才更新工作；套用至本局才寫入本機。</p>
 {!working?<><label>套用途徑<select value={route} onChange={e=>setRoute(e.target.value)}><option value="original">修改原劇本（保留既有鎖定）</option><option value="branch">建立新人生（來源不變）</option></select></label>{route==='branch'&&<><label>新人生名稱<input value={name} onChange={e=>setName(e.target.value)}/></label><label>分支月份<input value={point} onChange={e=>setPoint(e.target.value)}/></label><p>分支點及以前鎖定。修改第 {month} 月須在該月前分支；來源已鎖定的過去不可解鎖。</p></>}<button onClick={prepare}>開始設定候選方案</button></>:<><h3>候選策略 · {s.name}</h3><p>可以組合多項策略；每項先驗證完整排程，最後再與原方案比較。沒有可行策略時可以取消，資料保持原樣。</p><div className="actions"><button onClick={()=>add('expenseChange')}>設定支出調整</button><button onClick={()=>add('recurringEnd')}>終止週期計畫</button><button onClick={()=>add('sellAsset')}>設定出售資產</button><button onClick={()=>add('oneOffCashflow')}>設定明示一次資金</button><button onClick={()=>add('borrow')}>明確選擇借款與還款</button></div>
 <h3>延後計畫</h3><p>只改指定事件月份；相關首付、期間及依賴不會自動改動。錯誤保留在表單，請明確調整。</p>{s.events.map(e=><div key={e.id}>第 {e.month} 月 · {eventNames[e.type]} <button disabled={e.month<=(s.forkMonth??0)} onClick={()=>{invalidate();setEditor({event:structuredClone(e),isNew:false});}}>修改計畫：{eventNames[e.type]}</button></div>)}
 <button onClick={()=>{invalidate();try{setReview(createGapDecision(base.current,{scenarioId:scenario.id,revision:scenario.revision},s.events,branch.current));setPage(0);focusPreview();}catch(e){setError(userMessage(e));}}}>預覽整個危機方案</button>
 {review&&<section aria-label="危機完整期間預覽"><h3 ref={previewHeading} tabIndex={-1}>完整期間：第0–{review.rows.length-1}月</h3>{[['原方案',review.before],['候選方案',review.after]].map(([label,summary])=>{const x=summary as Review['after'];return <p key={String(label)}>{String(label)}：首次缺口 {x.first===null?'無':`第 ${x.first} 月`}；剩餘缺口 {x.count} 個月；最大缺口 {money(x.maximum)}</p>;})}<p className={review.after.count?'warning':''}>{review.after.count?'仍有現金缺口，方案無法解決完整期間的資金不足。':'依目前明確設定，完整期間沒有現金缺口；不代表未來保證。'}</p><div className="familyTableScroll"><table><caption>原方案與候選逐月現金</caption><thead><tr><th>月</th><th>原方案</th><th>候選</th></tr></thead><tbody>{review.rows.slice(page*24,(page+1)*24).map(r=><tr key={r.month}><th>{r.month}</th><td>{money(r.before)}</td><td>{money(r.after)}</td></tr>)}</tbody></table></div><button disabled={!page} onClick={()=>turnPage(page-1)}>前24月</button><button disabled={(page+1)*24>=review.rows.length} onClick={()=>turnPage(page+1)}>後24月</button><button onClick={()=>{try{onApply(review.confirm(project),review.targetId,review.sourceId);}catch(e){setError(userMessage(e));}}}>確認套用完整危機方案</button></section>}</>}
 {error&&<p role="alert">{error}</p>}<button onClick={close}>取消危機方案</button></div></section>;
}
