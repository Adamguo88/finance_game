'use client';
import {useEffect,useRef,useState} from 'react';
import type {EventArrival as Arrival} from '@/presentation/event-arrival';
import type {Project} from '@/domain/model';
import {sourceNames} from '../source-names';
import {EventScene} from './EventScene';
import {eventNames} from '../event-form';
import {formatCents as money} from '../money';
import {useModalFocus} from './FinancialForms';
const labels:Record<string,string>={id:'卡牌識別',type:'事件種類',month:'發生月',sequence:'同月序號',dependsOn:'依賴卡牌',name:'名稱',amount:'金額',incomeId:'收入來源',expenseId:'支出來源',assetId:'資產來源',liabilityId:'貸款來源',memberId:'家庭成員',planId:'費用計畫',flowId:'收支識別',direction:'收支方向',purpose:'用途',duration:'持續月數',replacementIncome:'每月替代收入',price:'價格',downPayment:'自備款',fee:'一次費用',loan:'貸款',holdingExpense:'持有支出',stopExpenseIds:'明確停止支出',annualRatePpm:'年利率（ppm）',monthlyRatePpm:'月比率（ppm）',ratePpm:'比率（ppm）',termMonths:'付款期數',firstPaymentMonth:'首付月份',startMonth:'開始月',endMonth:'結束月（不含）',relation:'成員關係',income:'收入項目',expense:'支出項目',kind:'來源類別',stages:'費用分段',oneOffs:'一次成本',policyId:'保障來源',lossId:'損失來源',premium:'保費',cap:'保障額度',deductible:'自付額',coveragePpm:'保障比例（ppm）',newLoan:'新貸款',settlements:'清償項目',startIncomes:'新增收入',stopIncomeIds:'停止收入',budgetChanges:'支出預算',mode:'處理方式',value:'價值',assumptionEventId:'環境假設來源',securedAssetId:'擔保資產',schedule:'付款排程',principal:'本金',excluded:'不列入保障金額',shareBps:'核定比例（萬分比）',coveredKinds:'保障範圍',rateMode:'利率方式',expenseIds:'支出來源'};
const flowLabels:Record<string,string>={income:'收入',expense:'支出',interest:'利息',principalDraw:'借入本金',principalRepay:'償還本金',assetPurchase:'購買資產',assetSale:'出售資產',investmentTransfer:'投資轉換',fee:'費用',claim:'理賠'};
const enumLabels:Record<string,string>={income:'收入',expense:'支出',in:'投入',out:'贖回',wedding:'婚禮',birth:'生養',dependent:'扶養',education:'教育',gift:'贈與',bonus:'獎金',other:'其他',partner:'伴侶',spouse:'配偶',child:'子女',medical:'醫療',accident:'意外',salary:'薪資',side:'兼職',rent:'租金',living:'生活',fixed:'固定利率',variable:'可變利率',keepPayment:'維持月付並縮期',recast:'維持期限重算月付',balanceOnly:'只減本金'};
const moneyKeys=new Set(['amount','replacementIncome','price','downPayment','fee','cap','deductible','value','openingBalance','principal','excluded']);
export function EventParameters({value,path=''}:{value:unknown;path?:string}){
 if(value===null)return <>未設定</>;
 if(Array.isArray(value))return value.length?<ol>{value.map((v,i)=><li key={i}><EventParameters value={v} path={path}/></li>)}</ol>:<>無</>;
 if(typeof value==='object')return <dl className="arrivalParameters">{Object.entries(value as Record<string,unknown>).filter(([key])=>key!=='type').map(([key,v])=><div key={key}><dt>{labels[key]??key}</dt><dd><EventParameters value={v} path={key}/></dd></div>)}</dl>;
 return <>{typeof value==='number'&&moneyKeys.has(path)?money(value):typeof value==='boolean'?(value?'是':'否'):typeof value==='string'&&['direction','purpose','relation','kind','rateMode','mode','coveredKinds'].includes(path)?(enumLabels[value]??value):String(value)}</>;
}
export function EventArrival({arrivals,project,canContinue,onClose,onContinue,returnFocus,reduced}:{arrivals:Arrival[];project:Project;canContinue:boolean;onClose:()=>void;onContinue:()=>void;returnFocus:HTMLElement|null;reduced:boolean}){
 const cards=arrivals.flatMap(group=>group.events.map(event=>({group,event}))),[index,setIndex]=useState(0),[stage,setStage]=useState<'parameters'|'outcome'>('parameters'),ref=useModalFocus(true,onClose,returnFocus);
 const heading=useRef<HTMLHeadingElement>(null);
 useEffect(()=>{heading.current?.focus();},[index,stage]);
 const {group,event}=cards[index],scenario=project.scenarios.find(s=>s.id===group.scenarioId)!,s=group.snapshot;
 const occurrence=event.type==='recurringExpense'||event.type==='recurringInvestment'?s.recurringPlans[event.planId]:undefined;
 const labels=sourceNames(scenario),itemName=(id:string)=>labels.get(id)??id;
 const originName=(id:string,kind:'entity'|'event')=>{if(kind==='entity')return itemName(id);const origin=scenario.events.find(e=>e.id===id);return origin?('name' in origin?origin.name:eventNames[origin.type]):id;};
 return <section ref={ref} className="editor" role="dialog" aria-modal="true" aria-label="當月事件回看"><div className="arrivalPanel"><p className="eyebrow">每個選擇，都有它的脈絡</p><p role="status">第 {s.month} 月 · 第 {index+1} / {cards.length} 張 · {scenario.name}</p><h2 ref={heading} tabIndex={-1}>{eventNames[event.type]}</h2><p>月份已暫停。這是已套用排程的唯讀回看，不會再次扣款或新增歷史。卡牌依原始來源排序，實際過帳次序以同月全表為準。</p>{occurrence&&<p>{occurrence.monthAmount>0?`第 ${s.month} 月 · 第 ${occurrence.postedCount} 次到期；原卡建立第 ${event.month} 月。`:`本月建立計畫，首次尚未到期；原始首次為第 ${occurrence.firstMonth} 月。`}</p>}
 {stage==='parameters'?<section aria-label="這張卡牌的參數"><h3>你安排的選擇</h3><EventParameters value={event}/><button className="primary" onClick={()=>setStage('outcome')}>查看當月生活與資金</button></section>:<section aria-label="當月生活與資金"><EventScene key={scenario.id+':'+event.id} event={event} snapshot={s} scenario={scenario} reduced={reduced}/><h3>同月的生活與資金</h3><p>以下包含這個人生本月全部事件與經常收支，不是這張卡牌的獨立貢獻。</p><p>當月現金 {money(s.cash)} · 本月現金變化 {money(s.cashFlow)} · 負債 {money(s.debt)}</p><div className="tableScroll"><table aria-label="當月實際資金來源"><thead><tr><th>來源</th><th>項目</th><th>類別</th><th>金額（TWD）</th></tr></thead><tbody>{s.flows.map((flow,i)=><tr key={i}><td>{flow.sourceKind==='event'?'卡牌':'初始項目'}：{originName(flow.sourceId,flow.sourceKind)}<small>（{flow.sourceId}）</small></td><td>{itemName(flow.entityId)}</td><td>{flowLabels[flow.category]??flow.category}</td><td>{money(flow.amount)}</td></tr>)}</tbody></table></div>{!s.flows.length&&<p>本月沒有實際資金流動；狀態改變不一定產生收支。</p>}<button onClick={()=>setStage('parameters')}>返回卡牌參數</button>{index<cards.length-1?<button className="primary" onClick={()=>{setIndex(index+1);setStage('parameters');}}>下一張卡牌</button>:<><p>本月卡牌已回看完畢。</p><button className="primary" disabled={!canContinue} onClick={onContinue}>繼續播放人生</button><button onClick={onClose}>留在本月</button></>}</section>}
 <button onClick={onClose}>略過當月演出，留在本月</button></div></section>;
}
