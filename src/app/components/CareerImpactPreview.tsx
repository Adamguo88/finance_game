'use client';
import {useState,type RefObject} from 'react';
import {eventImpactFields,type createEventEditSession} from '@/domain/event-preview';
import {careerStatusNames} from '../career-form';
import {formatCents as money} from '../money';
type Session=ReturnType<typeof createEventEditSession>;
const labels={cash:'現金',assets:'資產',debt:'負債',netWorth:'淨資產',income:'收入',expenses:'支出',payment:'貸款本息',interest:'利息',cashFlow:'現金變化'};
export function CareerImpactPreview({session,names,headingRef,onConfirm}:{session:Session;names:Map<string,string>;headingRef:RefObject<HTMLHeadingElement|null>;onConfirm:()=>void}){
 const [preview]=useState(()=>session.getPreview()),[selected,setSelected]=useState(preview.summary.firstCareerChangedMonth??preview.summary.firstChangedMonth??0),[page,setPage]=useState(0),impact=session.getItemImpact(selected),row=preview.months[selected],career=preview.careerMonths[selected],groups=['incomes','expenses'] as const;
 return <section aria-label="退休與再就業影響預覽" className="familyImpact"><h3 ref={headingRef} tabIndex={-1}>確認退休與再就業影響</h3><p>完整期間第0–{preview.fullPeriod.length-1}月，{preview.summary.changedMonths}個月金額不同。另有{preview.summary.changedCareerMonths}個月明示職涯狀態不同；未選收入與預算保留。確認只更新工作，另按儲存。</p><label>比較月份<select aria-label="比較退休月份" value={selected} onChange={e=>setSelected(Number(e.target.value))}>{preview.fullPeriod.map(x=><option key={x.month} value={x.month}>第 {x.month} 月</option>)}</select></label>
 {row&&<div className="familyTableScroll"><table><caption>第 {selected} 月財務比較（元）</caption><thead><tr><th>項目</th><th>目前</th><th>候選</th></tr></thead><tbody>{eventImpactFields.map(f=><tr key={f}><th>{labels[f]}</th><td>{money(row.before[f])}</td><td>{money(row.after[f])}</td></tr>)}</tbody></table></div>}
 <p>明示狀態：目前 {career?.before?careerStatusNames[career.before.status]:'超出期間'} → 候選 {career?.after?careerStatusNames[career.after.status]:'超出期間'}</p>
 {groups.map(group=><div className="familyTableScroll" key={group}><table><caption>{group==='incomes'?'收入來源':'支出預算'}：每月基準／有效狀態（元）</caption><thead><tr><th>來源</th><th>目前</th><th>候選</th></tr></thead><tbody>{[...new Set([...Object.keys(impact.before?.[group]??{}),...Object.keys(impact.after?.[group]??{})])].map(id=><tr key={id}><th>{names.get(id)??id}</th>{[impact.before?.[group][id],impact.after?.[group][id]].map((x,i)=><td key={i}>{!x?'尚未建立':`${money(x.value)} · ${x.active?'有效':'已結束'}`}</td>)}</tr>)}</tbody></table></div>)}
 <div className="familyTableScroll"><table><caption>完整期間現金與淨資產（元）</caption><thead><tr><th>月份</th><th>原現金</th><th>候選現金</th><th>原淨資產</th><th>候選淨資產</th></tr></thead><tbody>{preview.fullPeriod.slice(page*12,page*12+12).map(r=><tr key={r.month}><th>{r.month}</th><td>{r.before?money(r.before.cash):'超出原期間'}</td><td>{r.after?money(r.after.cash):'超出候選期間'}</td><td>{r.before?money(r.before.netWorth):'超出原期間'}</td><td>{r.after?money(r.after.netWorth):'超出候選期間'}</td></tr>)}</tbody></table></div><div className="actions"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>前12個月</button><button disabled={(page+1)*12>=preview.fullPeriod.length} onClick={()=>setPage(p=>p+1)}>後12個月</button><button className="primary" onClick={onConfirm}>確認套用退休變更</button></div>
 </section>;
}
