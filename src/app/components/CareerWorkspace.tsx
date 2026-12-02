'use client';
import type {CareerEvent,Scenario,Snapshot} from '@/domain/model';
import {sourceOptions} from '../family-event-form';
import {careerStatusNames} from '../career-form';
import {formatCents as money} from '../money';
import {useModalFocus} from './FinancialForms';
export function CareerWorkspace({scenario,snapshot,returnFocus,onClose,onChoose,onLocate}:{scenario:Scenario;snapshot:Snapshot;returnFocus:HTMLElement|null;onClose:()=>void;onChoose:(type:CareerEvent['type'])=>void;onLocate:(month:number)=>void}){
 const modal=useModalFocus(true,onClose,returnFocus),names=new Map([...sourceOptions(scenario,'income'),...sourceOptions(scenario,'expense')].map(x=>[x.id,x.name])),canAdd=scenario.events.length<100&&snapshot.month<(90-scenario.profile.age)*12;
 function locate(id:string|null){onLocate(scenario.events.find(e=>e.id===id)?.month??0);}
 return <section ref={modal} className="editor" role="dialog" aria-modal="true" aria-label="退休與再就業總覽"><div className="familyPanel"><p className="eyebrow">第 {snapshot.month} 月 · {scenario.name}</p><h2>退休與再就業總覽</h2><p>明示狀態：{careerStatusNames[snapshot.career.status]}{snapshot.career.sinceMonth!==null?` · 第${snapshot.career.sinceMonth}月起`:''}</p><p>本月實際收入 {money(snapshot.income)} · 支出 {money(snapshot.expenses)} · 現金變化 {money(snapshot.cashFlow)}</p><p>收入與退休狀態分開記錄；未選來源不會自動停止，退休也可保留兼職或薪資。月0只記期初，實際收支由月1開始。</p><button onClick={()=>locate(snapshot.career.sourceEventId)}>查看職涯狀態來源</button>
 {(['incomes','expenses'] as const).map(group=><section key={group} aria-label={group==='incomes'?'退休收入來源':'退休支出預算'}><h3>{group==='incomes'?'逐筆收入':'逐項支出'}</h3><ul className="familyOverview">{Object.entries(snapshot.items[group]).map(([id,x])=><li key={id}><strong>{names.get(id)??id}</strong><p>{x.active?'有效':'已結束'} · 月額 {money(x.value)} · 本月實際 {money(Math.abs(x.flow))}</p><button onClick={()=>locate(x.lastStateEventId??(x.sourceKind==='event'?x.sourceId:x.originEventId))}>查看{names.get(id)??id}來源</button></li>)}</ul></section>)}
 <div className="actions"><button disabled={!canAdd||snapshot.career.status==='retired'} onClick={()=>onChoose('retirement')}>規劃退休</button><button disabled={!canAdd||snapshot.career.status!=='retired'} onClick={()=>onChoose('reemployment')}>規劃再就業</button><button onClick={onClose}>關閉退休總覽</button></div>{!canAdd&&<p>已到事件上限或人生終點，請先回到較早月份。</p>}</div></section>;
}
