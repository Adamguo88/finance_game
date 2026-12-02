'use client';
import {useState} from 'react';
import type {createStateEditSession} from '@/domain/event-preview';
import {eventImpactFields} from '@/domain/event-preview';
import {formatCents as money} from '../money';
import {relationNames} from '../family-entry';
export type FamilyPreview=ReturnType<ReturnType<typeof createStateEditSession>['getPreview']>;
const labels={cash:'現金',assets:'資產',debt:'負債',netWorth:'淨資產',income:'收入',expenses:'支出',payment:'貸款本息',interest:'利息',cashFlow:'現金變化'};
function FamilyState({value}:{value:FamilyPreview['familyMonths'][number]['before']}){
 if(value===null)return <span>超出此方案期間</span>;
 return <><ul className="familyStateList">{Object.entries(value.members).map(([id,m])=><li key={id}>{m.name} · {relationNames[m.relation]} · {m.active?'有效':'已結束'} · 第 {m.startMonth} 月起，{m.endMonth===null?'持續':`第 ${m.endMonth} 月起結束`}</li>)}</ul>{Object.keys(value.members).length===0&&<p>家庭成員未設定</p>}{Object.entries(value.plans).map(([id,p])=><p key={id}>{p.name} · 成員：{value.members[p.memberId]?.name??p.memberId} · {p.purpose==='education'?'教育':'扶養'} · {p.active?p.stageActive?'當月分段有效':'已規劃，當月無有效分段':'已終止'} · 本月 {money(p.monthCost)} · 已付 {money(p.paidCost)}</p>)}</>;
}
/** Shared review surface for initial members and subsequent family card editors. */
export function FamilyImpactPreview({preview,headingRef,onConfirm}:{preview:FamilyPreview;headingRef:React.RefObject<HTMLHeadingElement|null>;onConfirm:()=>void}){
 const [page,setPage]=useState(0),[selected,setSelected]=useState(preview.summary.firstFamilyChangedMonth??preview.summary.firstChangedMonth??0),current=Math.min(selected,preview.familyMonths.length-1),row=preview.familyMonths[current],financial=preview.months[current];
 return <section aria-label="家庭影響預覽" className="familyImpact"><h3 ref={headingRef} tabIndex={-1}>確認家庭與財務影響</h3><p>檢查完整期間第 0–{Math.max(preview.summary.beforeHorizon,preview.summary.afterHorizon)} 月。{preview.summary.changedFamilyMonths} 個月家庭狀態不同，{preview.summary.changedMonths} 個月金額不同。</p><p>首次家庭差異：{preview.summary.firstFamilyChangedMonth===null?'無':`第 ${preview.summary.firstFamilyChangedMonth} 月`}；首次金額差異：{preview.summary.firstChangedMonth===null?'無':`第 ${preview.summary.firstChangedMonth} 月`}。關係變更不會自動新增費用。</p>
 <label>比較家庭月份<select aria-label="比較家庭月份" value={current} onChange={e=>setSelected(Number(e.target.value))}>{preview.familyMonths.map(m=><option key={m.month} value={m.month}>第 {m.month} 月</option>)}</select></label>
 <div className="familyCompare"><section aria-label="目前家庭狀態"><h4>目前設定</h4><FamilyState value={row.before}/></section><section aria-label="候選家庭狀態"><h4>候選設定</h4><FamilyState value={row.after}/></section></div>
 {financial&&<div className="familyTableScroll"><table><caption>第 {current} 月財務比較（元）</caption><thead><tr><th>欄位</th><th>目前</th><th>候選</th></tr></thead><tbody>{eventImpactFields.map(f=><tr key={f}><th scope="row">{labels[f]}</th><td>{money(financial.before[f])}</td><td>{money(financial.after[f])}</td></tr>)}</tbody></table></div>}
 <div className="familyTableScroll"><table><caption>完整期間現金與淨資產（元）</caption><thead><tr><th>月份</th><th>原現金</th><th>候選現金</th><th>原淨資產</th><th>候選淨資產</th></tr></thead><tbody>{preview.fullPeriod.slice(page*12,page*12+12).map(r=><tr key={r.month}><th>第 {r.month} 月</th><td>{r.before?money(r.before.cash):'超出原期間'}</td><td>{r.after?money(r.after.cash):'超出候選期間'}</td><td>{r.before?money(r.before.netWorth):'超出原期間'}</td><td>{r.after?money(r.after.netWorth):'超出候選期間'}</td></tr>)}</tbody></table></div><div className="actions"><button disabled={page===0} onClick={()=>setPage(p=>p-1)}>前12個月</button><button disabled={(page+1)*12>=preview.fullPeriod.length} onClick={()=>setPage(p=>p+1)}>後12個月</button><button className="primary" onClick={onConfirm}>確認套用家庭變更</button></div><p>確認只更新目前工作，仍須另按儲存。</p>
 </section>;
}
