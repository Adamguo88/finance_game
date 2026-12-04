import type {FinancialEvent,LifeEvent,Scenario} from '../domain/model';
import {parseMoney as cents} from './input-money';
export const financialEventTypes=['incomeChange','unemployment','rentChange','expenseChange','buyHouse'] as const;
export const eventNames:Record<LifeEvent['type'],string>={recurringExpense:'週期支出',recurringInvestment:'定期投資投入',recurringEnd:'終止週期計畫',expenseChange:'調整指定支出',investmentStart:'建立投資來源',investmentTransfer:'投資投入或贖回',investmentReturn:'投資月報酬假設',expenseInflation:'指定支出通膨',loanRateChange:'可變貸款利率',assetRevalue:'資產價格重估',assetGrowth:'資產月成長假設',assumptionEnd:'結束環境假設',policyStart:'開始保障與保費',policyEnd:'結束保障與保費',medicalLoss:'醫療或意外損失',claimPayment:'理賠給付',retirement:'安排退休',reemployment:'退休後再就業',buyVehicle:'購買車輛',sellAsset:'出售資產',borrow:'明確新增借款',loanPayoff:'全部提前清償',loanPrepay:'部分提前還本',refinance:'再融資',memberStart:'加入家庭成員',memberRelationChange:'調整家庭關係',memberEnd:'結束成員期間',oneOffCashflow:'一次收支',incomeStart:'新增收入來源',expenseStart:'新增支出項目',incomeEnd:'結束收入來源',expenseEnd:'結束支出項目',familyCostPlan:'扶養與教育計畫',familyPlanEnd:'結束家庭計畫',incomeChange:'調整指定收入',unemployment:'暫停指定收入',rentChange:'調整指定租金',buyHouse:'購買住宅'};
export function centsInput(value:number){const n=BigInt(value);return `${n/100n}.${String(n%100n).padStart(2,'0')}`;}
export function percentInput(ppm:number){return `${Math.floor(ppm/10000)}.${String(ppm%10000).padStart(4,'0')}`;}
export function parsePercentPpm(value:string){if(value.length>7||!/^\d{1,2}(?:\.\d{1,4})?$/.test(value))throw Error('年利率請輸入0–30%，最多四位小數');const [whole,fraction='']=value.split('.'),ppm=Number(BigInt(whole)*10000n+BigInt(fraction.padEnd(4,'0')));if(ppm>300000)throw Error('年利率不可超過30%');return ppm;}
export function createEventDraft(type:FinancialEvent['type'],scenario:Scenario,currentMonth:number,id:()=>string):FinancialEvent{
 if(scenario.events.length>=100)throw Error('此人生已達100個事件上限');
 const horizon=(90-scenario.profile.age)*12,month=Math.max(currentMonth+1,(scenario.forkMonth??0)+1);
 if(month>horizon)throw Error('已到人生終點，請先回到較早月份');
 const sequence=Math.max(-1,...scenario.events.filter(e=>e.month===month).map(e=>e.sequence))+1,base={id:id(),month,sequence,dependsOn:[]};
 if(type==='incomeChange')return {...base,type,incomeId:'',amount:0};
 if(type==='unemployment')return {...base,type,incomeId:'',duration:1,replacementIncome:0};
 if(type==='rentChange'||type==='expenseChange')return {...base,type,expenseId:'',amount:0};
 if(scenario.events.some(e=>e.type==='buyHouse'))throw Error('此人生已有住宅購買事件，請編輯原事件');
 return {...base,type,assetId:id(),name:'住宅',price:0,downPayment:0,fee:0,loan:{liabilityId:id(),name:'房貸',annualRatePpm:0,rateMode:'fixed',firstPaymentMonth:month,termMonths:12},holdingExpense:null,stopExpenseIds:[]};
}
/** Preserve original reference order on no-op reads; explicit new selections append in form order. */
export function orderedSelections(data:FormData,key:string,prior:readonly string[]):string[]{const values=data.getAll(key).map(x=>{if(typeof x!=='string')throw Error('引用格式無效');return x;});if(new Set(values).size!==values.length)throw Error('引用選擇重複');return [...prior.filter(x=>values.includes(x)),...values.filter(x=>!prior.includes(x))];}
export function readEventForm(initial:FinancialEvent,data:FormData,extra:{loanId:string;holdingId:string}):FinancialEvent{
 const text=(key:string)=>{const value=data.get(key);if(typeof value!=='string')throw Error('請填寫完整事件參數');return value;};
 const integer=(key:string)=>{const raw=text(key);if(!/^\d{1,5}$/.test(raw))throw Error('月份、期數與順序請輸入完整整數');return Number(raw);};
 const multiple=(key:string)=>orderedSelections(data,key,key==='dependsOn'?initial.dependsOn:initial.type==='buyHouse'&&key==='stopExpenseIds'?initial.stopExpenseIds:[]);
 const base={id:initial.id,month:integer('month'),sequence:integer('sequence'),dependsOn:multiple('dependsOn')};
 if(initial.type==='incomeChange')return {...base,type:initial.type,incomeId:text('target'),amount:cents(text('amount'))};
 if(initial.type==='unemployment')return {...base,type:initial.type,incomeId:text('target'),duration:integer('duration'),replacementIncome:cents(text('replacementIncome'))};
 if(initial.type==='rentChange'||initial.type==='expenseChange')return {...base,type:initial.type,expenseId:text('target'),amount:cents(text('amount'))};
 return {...base,type:'buyHouse',assetId:initial.assetId,name:text('name'),price:cents(text('price')),downPayment:cents(text('downPayment')),fee:cents(text('fee')),
  loan:data.has('loanEnabled')?{liabilityId:initial.loan?.liabilityId??extra.loanId,name:text('loanName'),annualRatePpm:parsePercentPpm(text('annualRate')),rateMode:initial.loan?.rateMode??'fixed',firstPaymentMonth:integer('firstPaymentMonth'),termMonths:integer('termMonths')}:null,
  holdingExpense:data.has('holdingEnabled')?{expenseId:initial.holdingExpense?.expenseId??extra.holdingId,name:text('holdingName'),amount:cents(text('holdingAmount'))}:null,stopExpenseIds:multiple('stopExpenseIds')};
}
