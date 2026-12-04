import {investmentOptions} from './investment-form';
import type {LifeEvent,Scenario,Snapshot} from '@/domain/model';
import {sourceOptions} from './family-event-form';
import {relationNames} from './family-entry';
import {simulate} from '@/domain/engine';
export interface MemoirEntry {id:string;kind:'start'|'event'|'branch'|'gap'|'end';month:number;title:string;description:string;origin:string;locked:boolean;future:boolean;snapshot:Snapshot;order:number}
const money=(n:number)=>new Intl.NumberFormat('zh-TW',{style:'currency',currency:'TWD',maximumFractionDigits:2}).format(n/100);
function describe(event:LifeEvent,scenario:Scenario){const investmentName=(id:string)=>investmentOptions(scenario).names.get(id)??id;const name=(id:string,kind:'member'|'income'|'expense')=>sourceOptions(scenario,kind).find(x=>x.id===id)?.name??id;switch(event.type){
 case 'recurringExpense':case 'recurringInvestment':return {title:event.type==='recurringExpense'?'週期支出計畫':'定期投入計畫',description:`${event.name}：首次第 ${event.schedule.firstMonth} 月，每 ${event.schedule.intervalMonths} 月一次，每次 ${money(event.amount)}、費用 ${money(event.fee)}；結束月 ${event.schedule.endMonth??'模型終點之後'} 不含，未來不提前入帳。`};
 case 'recurringEnd':return {title:'週期計畫終止',description:`計畫 ${event.planId} 從第 ${event.month} 月停止未來到期，不退還已付。`};
 case 'investmentStart':return {title:'投資來源建立',description:`${event.name}：從零持有值建立，不自動投入本金。`};
 case 'investmentTransfer':return {title:'投資本金轉換',description:`${investmentName(event.assetId)}：${event.direction==='in'?'投入':'贖回'} ${money(event.amount)}，費用 ${money(event.fee)}；本金不當收入。`};
 case 'investmentReturn':case 'assetGrowth':case 'expenseInflation':return {title:'明確環境假設',description:`${event.type==='expenseInflation'?event.expenseIds.map(investmentName).join('、'):investmentName(event.assetId)}；月比例 ${event.monthlyRatePpm/10000}%，第 ${event.month} 月至 ${event.endMonth??'模型終點'}（結束月不含），依原始來源及明確終止計算。`};
 case 'assetRevalue':return {title:'資產價格重估',description:`指定資產 ${investmentName(event.assetId)} 新價 ${money(event.value)}，不改現金。`};
 case 'loanRateChange':return {title:'可變貸款利率設定',description:`指定 ${investmentName(event.liabilityId)} 年名目利率 ${event.annualRatePpm/10000}%，未選貸款不變。`};
 case 'assumptionEnd':return {title:'環境假設終止',description:`第 ${event.month} 月起結束 ${investmentName(event.assumptionEventId)}，已發生重估不回復。`};
 case 'policyStart':return {title:'保障與保費開始',description:`${event.name}從第 ${event.month} 月生效，明確每月保費 ${money(event.premium.amount)}、總額度 ${money(event.cap)}；不自動重置或推測條款。`};
 case 'policyEnd':return {title:'保障與保費結束',description:`第 ${event.month} 月停止保障 ${scenario.events.filter(e=>e.type==='policyStart').find(e=>e.policyId===event.policyId)?.name??event.policyId} 及連結保費，之前已核定未付仍保留。`};
 case 'medicalLoss':return {title:'明確醫療／意外損失',description:`${event.name}全額支出 ${money(event.amount)}，明確排除額 ${money(event.excluded)}；核定依指定保障，未給付不當可用現金。`};
 case 'claimPayment':return {title:'理賠給付排程',description:`${event.name}：第 ${event.month} 月給付 ${money(event.amount)}，指定損失 ${scenario.events.filter(e=>e.type==='medicalLoss').find(e=>e.lossId===event.lossId)?.name??event.lossId}，不超過核定未付金額。`};
 case 'retirement':case 'reemployment':return {title:event.type==='retirement'?'明確退休排程':'退休後再就業',description:`${event.name}：第 ${event.month} 月停止 ${event.stopIncomeIds.map(id=>name(id,'income')).join('、')||'無'}；新增 ${event.startIncomes.map(x=>`${x.name} ${money(x.amount)}`).join('、')||'無'}；調整 ${event.budgetChanges.map(x=>`${name(x.expenseId,'expense')} ${money(x.amount)}`).join('、')||'無'}。未選來源與預算保留，不由年齡推測。`};
 case 'buyVehicle':return {title:'購車排程',description:`${event.name}：價款 ${money(event.price)}、自付 ${money(event.downPayment)}、費用 ${money(event.fee)}；貸款及持有費由使用者明確設定。`};
 case 'sellAsset':return {title:'資產出售排程',description:`指定資產 ${event.assetId} 售價 ${money(event.price)}、費用 ${money(event.fee)}，明確結清 ${event.settlements.length} 筆擔保負債；不將售價當收入。`};
 case 'borrow':return {title:'明確借款排程',description:`${event.name} 借入 ${money(event.principal)}，首付款月 ${event.schedule.firstPaymentMonth}；本金不是收入，不自動借款。`};
 case 'loanPayoff':return {title:'全部提前清償',description:`第 ${event.month} 月清償指定負債 ${event.liabilityId} 的本金與當月應付利息，另付費用 ${money(event.fee)}；不再扣舊常規款。`};
 case 'loanPrepay':return {title:'部分提前還本',description:`指定負債 ${event.liabilityId} 常規款後再還本金 ${money(event.principal)}、費用 ${money(event.fee)}；${event.mode==='recast'?'剩餘期數重算月付':event.mode==='keepPayment'?'維持月付縮短期數':'只減固定餘額'}。`};
 case 'refinance':return {title:'再融資排程',description:`結清指定舊貸 ${event.liabilityId}，新借 ${event.newLoan.name} ${money(event.newLoan.principal)}；新首付第 ${event.newLoan.firstPaymentMonth} 月，另付費用 ${money(event.fee)}，費用不默默併入本金。`};
 case 'buyHouse':return {title:'購屋排程',description:`排定總價 ${money(event.price)}、自備款 ${money(event.downPayment)}、費用 ${money(event.fee)}；停租項目由使用者明確指定。`};
 case 'unemployment':return {title:'職涯暫停排程',description:`排定第 ${event.month}–${event.month+event.duration-1} 月暫停工作，每月替代收入 ${money(event.replacementIncome)}。超出模擬期間的月份不列入快照。`};
 case 'incomeChange':return {title:'正常月薪調整',description:`排定正常月薪改為 ${money(event.amount)}；職涯暫停期間仍採替代收入。`};
 case 'expenseChange':return {title:'指定支出預算調整',description:`${name(event.expenseId,'expense')} 新月額 ${money(event.amount)}，其他來源保留。`};
 case 'rentChange':return {title:'租金調整',description:`排定每月租金改為 ${money(event.amount)}，持續到下一個租金事件。`};
 case 'memberStart':return {title:'家庭成員加入排程',description:`${event.name}從第 ${event.month} 月加入模型；關係由使用者明確設定，不自動產生成本。`};
 case 'memberRelationChange':return {title:'家庭關係調整',description:`指定成員 ${name(event.memberId,'member')} 的關係調整為 ${relationNames[event.relation]}。`};
 case 'memberEnd':return {title:'成員期間結束',description:`第 ${event.month} 月起不再有效；不推測原因或自動取消費用。`};
 case 'oneOffCashflow':return {title:'一次收支排程',description:`${event.name}：${event.direction==='income'?'收入':'支出'} ${money(event.amount)}，只在第 ${event.month} 月入帳。`};
 case 'incomeStart':return {title:'收入來源開始',description:`${event.income.name}每月 ${money(event.income.amount)}，從第 ${event.month} 月開始。`};
 case 'expenseStart':return {title:'支出項目開始',description:`${event.expense.name}每月 ${money(event.expense.amount)}，從第 ${event.month} 月開始。`};
 case 'incomeEnd':return {title:'收入來源結束',description:`第 ${event.month} 月起停止指定收入 ${name(event.incomeId,'income')}。`};
 case 'expenseEnd':return {title:'支出項目結束',description:`第 ${event.month} 月起停止指定支出 ${name(event.expenseId,'expense')}。`};
 case 'familyCostPlan':return {title:'家庭費用計畫',description:`${event.name}：${event.stages.length} 段費用與 ${event.oneOffs.length} 筆一次成本，綁定成員 ${name(event.memberId,'member')}；依實際排程入帳，不預扣未來費用。`};
 case 'familyPlanEnd':return {title:'家庭計畫結束',description:`第 ${event.month} 月起停止計畫 ${scenario.events.filter(e=>e.type==='familyCostPlan').find(e=>e.planId===event.planId)?.name??event.planId} 的未來費用，已付費用不退款。`};
}}
/** Read-only deterministic projection of the selected scenario, never its parent's current finances. */
export function buildMemoir(scenario:Scenario,observedMonth:number,parentName:string|null){
 if(!Number.isInteger(observedMonth)||observedMonth<0)throw Error('無效回顧月份');
 const rows=simulate(scenario),horizon=rows.length-1,through=Math.min(observedMonth,horizon),entries:MemoirEntry[]=[];
 const add=(id:string,kind:MemoirEntry['kind'],month:number,title:string,description:string,origin:string,order:number,locked=false)=>entries.push({id,kind,month,title,description,origin,order,locked,future:month>through,snapshot:rows[month]});
 add('start:0','start',0,'這段模擬的起點',`從 ${scenario.profile.age} 歲開始，初始現金 ${money(scenario.profile.cash)}。收入、支出、資產與負債依各自項目及排程計算。`,'初始資料與月 0 快照',0);
 for(const event of scenario.events){const text=describe(event,scenario),locked=scenario.forkMonth!==null&&event.month<=scenario.forkMonth;add('event:'+event.id,'event',event.month,text.title,text.description,`事件 ${event.id} · type=${event.type}${locked?' · 承接排程，已鎖定':' · 本方案排程'}`,10,locked);}
 for(let month=1;month<rows.length;month++)if(rows[month].gap!==rows[month-1].gap)add('gap:'+month,'gap',month,rows[month].gap?'現金缺口開始':'現金回到非負餘額',rows[month].gap?`本月快照現金為 ${money(rows[month].cash)}，仍保留負現金，不自動借款。`:`本月快照現金為 ${money(rows[month].cash)}；這是全部已排事件及收支共同模擬的結果。`,'月度快照衍生標記，不是新增事件',20);
 if(scenario.forkMonth!==null)add('branch:'+scenario.forkMonth,'branch',scenario.forkMonth,'另一種可能的分支點',`在第 ${scenario.forkMonth} 月結束從「${parentName??scenario.parentId}」分支；此前事件已鎖定。此摘要以分支自身的資料重建，不讀取父人生後續的財務修改。`,'方案關係 parentId='+scenario.parentId,30);
 add('end:'+horizon,'end',horizon,'模型的 90 歲期間終點','以目前版本的條件模擬到這個月份，不是實際壽命預測。','模擬期間上限與月度快照',40);
 entries.sort((a,b)=>a.month-b.month||a.order-b.order||(a.id<b.id?-1:a.id>b.id?1:0));
 return {scenarioId:scenario.id,revision:scenario.revision,profileVersion:scenario.profile.version,through,horizon,entries};
}
