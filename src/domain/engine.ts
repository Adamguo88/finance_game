import {cycleOccurrenceIndex,resolveCycleSchedule} from './cycle-schedule';
import {isAssumption,investmentMovement} from './investment';
import {validateSaleSettlements} from './transport';
import {validateScenario,resolveState,eventPhase,eventOncePriority,isCareerEvent,isTransportEvent,MAX_MONEY,type Scenario,type LifeEvent,type Schedule} from './model';

const MAX_SAFE=BigInt(Number.MAX_SAFE_INTEGER);
function safe(value:bigint):number{if(value>MAX_SAFE||value< -MAX_SAFE)throw Error('數值超出安全範圍');return Number(value);}
function roundPositive(numerator:bigint,denominator:bigint):bigint{return (2n*numerator+denominator)/(2n*denominator);}
/** Exact nominal-annual / 12 annuity; no floating point rate or rounding drift. */
export function loanPayment(principal:number,annualRatePpm:number,termMonths:number):number{
 if(!Number.isSafeInteger(principal)||principal<0||principal>MAX_MONEY||!Number.isInteger(annualRatePpm)||annualRatePpm<0||annualRatePpm>300000||!Number.isInteger(termMonths)||termMonths<1||termMonths>480)throw Error('貸款參數無效');
 const p=BigInt(principal),rate=BigInt(annualRatePpm),denominator=12000000n,n=BigInt(termMonths);
 if(rate===0n)return safe(roundPositive(p,n));
 const up=(denominator+rate)**n,down=denominator**n;
 return safe(roundPositive(p*rate*up,denominator*(up-down)));
}
export type FlowCategory='income'|'expense'|'interest'|'principalDraw'|'principalRepay'|'assetPurchase'|'assetSale'|'investmentTransfer'|'fee'|'claim';
export interface CashFlow{sourceId:string;sourceKind:'entity'|'event';entityId:string;category:FlowCategory;amount:number}
export interface Effect{sourceId:string;entityId:string;kind:'incomeChange'|'rentChange'|'assetCreated'|'liabilityCreated'|'expenseStopped'|'assetSold'|'liabilityClosed'|'loanPrepaid'|'expenseChange'|'investmentReturn'|'assetGrowth'|'assetRevalue';amount:number}
export interface MemberSnapshot{name:string;relation:import('./model').Member['relation'];active:boolean;startMonth:number;endMonth:number|null;originEventId:string|null;lastStateEventId:string|null}
export interface FamilyPlanSnapshot{name:string;memberId:string;purpose:'dependent'|'education';active:boolean;stageActive:boolean;originEventId:string;endedByEventId:string|null;monthCost:number;paidCost:number}
export interface LoanSnapshot{annualRatePpm:number;rateMode:'fixed'|'variable';firstPaymentMonth:number;remainingTerm:number;scheduledPayment:number}
export interface ItemSnapshot{securedAssetId?:string|null;loan?:LoanSnapshot|null;lastStateEventId?:string|null;memberId?:string|null;startMonth?:number;endMonth?:number|null;value:number;flow:number;active:boolean;sourceId:string;sourceKind:'entity'|'event';originEventId:string|null;kind:string}
export interface CareerSnapshot{status:'unspecified'|'retired'|'reemployed';sourceEventId:string|null;sinceMonth:number|null}
export interface PolicySnapshot{name:string;active:boolean;startMonth:number;endMonth:number|null;coveredKinds:('medical'|'accident')[];deductible:number;shareBps:number;cap:number;remainingCap:number;reserved:number;premiumExpenseId:string;declaredPremium:number;monthlyPremium:number;monthPremium:number;paidPremium:number;originEventId:string;lastStateEventId:string}
export interface LossSnapshot{name:string;kind:'medical'|'accident';month:number;gross:number;excluded:number;policyId:string|null;approvalReason:'covered'|'uninsured'|'excluded-kind';approved:number;paid:number;outstanding:number;originEventId:string;lastPaymentEventId:string|null}
export interface InsuranceSnapshot{policies:Record<string,PolicySnapshot>;losses:Record<string,LossSnapshot>}
export interface AssumptionSnapshot{type:'investmentReturn'|'expenseInflation'|'assetGrowth';targets:string[];monthlyRatePpm:number;startMonth:number;endMonth:number;active:boolean;endedByEventId:string|null}
export interface RecurringSnapshot{name:string;type:'recurringExpense'|'recurringInvestment';originEventId:string;createdMonth:number;firstMonth:number;intervalMonths:number;endMonth:number|null;effectiveEnd:number;active:boolean;nextMonth:number|null;postedCount:number;monthAmount:number;monthFee:number;paidAmount:number;paidFee:number;endedByEventId:string|null}
export interface Snapshot{
 recurringPlans:Record<string,RecurringSnapshot>;
 assumptions:Record<string,AssumptionSnapshot>;
 insurance:InsuranceSnapshot;career:CareerSnapshot;month:number;cash:number;assets:number;debt:number;netWorth:number;income:number;expenses:number;payment:number;interest:number;cashFlow:number;gap:boolean;employed:boolean;ownsHome:boolean;
 items:{incomes:Record<string,ItemSnapshot>;expenses:Record<string,ItemSnapshot>;assets:Record<string,ItemSnapshot>;liabilities:Record<string,ItemSnapshot>};flows:CashFlow[];effects:Effect[];members:Record<string,MemberSnapshot>;familyPlans:Record<string,FamilyPlanSnapshot>;
}
interface ItemState{ id:string;value:bigint;start:number;end:number|null;kind:string;sourceId:string;sourceKind:'entity'|'event';originEventId:string|null;memberId?:string|null;planId?:string;policyId?:string;family?:boolean;lastStateEventId?:string|null }
interface LoanState extends ItemState{schedule:Schedule|null;remaining:number;due:bigint;securedAssetId:string|null}
function source(id:string){return {sourceId:id,sourceKind:'entity' as const,originEventId:null};}
function active(item:ItemState,month:number){return item.start<=month&&(item.end===null||month<item.end);}
const oncePriority=eventOncePriority;
/** Canonical execution order for already validated events, also used by read-only timelines. */
export function orderEvents(events:readonly LifeEvent[]):LifeEvent[]{
 const pending=[...events],seen=new Set<string>(),result:LifeEvent[]=[];
 while(pending.length){
  const ready=pending.filter(e=>e.dependsOn.every(id=>seen.has(id))).sort((a,b)=>a.month-b.month||eventPhase(a)-eventPhase(b)||oncePriority(a)-oncePriority(b)||a.sequence-b.sequence||a.id.localeCompare(b.id,'en'));
  // validateScenario rejects missing/cyclic/future dependencies before this point.
  if(!ready.length)throw Error('無法排序事件依賴');
  const next=ready[0];pending.splice(pending.indexOf(next),1);result.push(next);seen.add(next.id);
 }
 return result;
}
/** Deterministic monthly execution, independent of playback and rendering. */
export function simulate(input:Scenario,horizon=(90-input.profile.age)*12):Snapshot[]{
 const s=validateScenario(input),p=s.profile,lifecycle=resolveState(p,s.events);
 if(!Number.isInteger(horizon)||horizon<0||horizon>(90-p.age)*12)throw Error('無效模擬期間');
 let cash=BigInt(p.cash),career:CareerSnapshot={status:'unspecified',sourceEventId:null,sinceMonth:null};
 const incomes:ItemState[]=p.incomes.map(x=>({id:x.id,value:BigInt(x.amount),start:0,end:x.endMonth,kind:x.kind,...source(x.id)}));
 const expenses:ItemState[]=p.expenses.map(x=>({id:x.id,value:BigInt(x.amount),start:0,end:x.endMonth,kind:x.kind,...source(x.id)}));
 const assets:ItemState[]=p.assets.map(x=>({id:x.id,value:BigInt(x.openingValue),start:0,end:null,kind:x.kind,...source(x.id)}));
 function createLoan(id:string,balance:number,schedule:Schedule|null,start:number,originEventId:string|null,securedAssetId:string|null=null):LoanState{return {id,value:BigInt(balance),start,end:null,kind:schedule?'amortizing':'static',...source(id),originEventId,lastStateEventId:originEventId,securedAssetId,schedule,remaining:schedule?.termMonths??0,due:schedule?BigInt(loanPayment(balance,schedule.annualRatePpm,schedule.termMonths)):0n};}
 const loans:LoanState[]=p.liabilities.map(x=>createLoan(x.id,x.openingBalance,x.schedule,0,null,x.securedAssetId));
 const events=orderEvents(s.events),rows:Snapshot[]=[];
 const members=new Map<string,MemberSnapshot>();
 for(const m of p.members??[])members.set(m.id,{name:m.name,relation:m.relation,active:true,startMonth:0,endMonth:m.endMonth,originEventId:null,lastStateEventId:null});
 const plans=new Map<string,{event:Extract<LifeEvent,{type:'familyCostPlan'}>;paid:bigint}>();
 const cycles=new Map<string,{event:import('./model').RecurringPlan;postedCount:number;paidAmount:bigint;paidFee:bigint;lastPostMonth:number}>();
 const policies=new Map<string,{event:Extract<LifeEvent,{type:'policyStart'}>;end:number|null;remaining:bigint;reserved:bigint;paidPremium:bigint;lastStateEventId:string}>();
 const losses=new Map<string,{event:Extract<LifeEvent,{type:'medicalLoss'}>;approved:bigint;paid:bigint;approvalReason:LossSnapshot['approvalReason'];lastPaymentEventId:string|null}>();


 for(let month=0;month<=horizon;month++){
  const opening=cash,flows:CashFlow[]=[],effects:Effect[]=[],incomeValues=new Map<string,bigint>(),expenseValues=new Map<string,bigint>();
  let income=0n,expense=0n,payment=0n,interest=0n;
  function post(item:Pick<ItemState,'id'|'sourceId'|'sourceKind'>,category:FlowCategory,amount:bigint){
   // Check each posted amount and running balance, not only a potentially cancelling final sum.
   safe(amount);cash+=amount;safe(cash);
   if(amount!==0n)flows.push({sourceId:item.sourceId,sourceKind:item.sourceKind,entityId:item.id,category,amount:safe(amount)});
  }
  if(month>0){
   const current=events.filter(e=>e.month===month);
   // Phase 0: explicit lifecycle changes. Source periods are compiled without rewriting input.
   for(const e of current){
    if(e.type==='recurringExpense'||e.type==='recurringInvestment')cycles.set(e.planId,{event:e,postedCount:0,paidAmount:0n,paidFee:0n,lastPostMonth:-1});
    if(e.type==='investmentStart')assets.push({id:e.assetId,value:0n,start:month,end:null,kind:'investment',...source(e.assetId),originEventId:e.id,lastStateEventId:e.id});
    if(e.type==='loanRateChange'){const loan=loans.find(x=>x.id===e.liabilityId);if(!loan||!loan.schedule||loan.value<=0n||loan.remaining<=0)throw Error('貸款已清償，不能變更利率');loan.schedule={...loan.schedule,annualRatePpm:e.annualRatePpm};loan.due=BigInt(loanPayment(safe(loan.value),e.annualRatePpm,loan.remaining));loan.lastStateEventId=e.id;}
    if(e.type==='policyStart'){policies.set(e.policyId,{event:e,end:e.endMonth,remaining:BigInt(e.cap),reserved:0n,paidPremium:0n,lastStateEventId:e.id});const x=e.premium;expenses.push({id:x.expenseId,value:BigInt(x.amount),start:e.month,end:e.endMonth,kind:'premium',policyId:e.policyId,sourceId:e.id,sourceKind:'event',originEventId:e.id,lastStateEventId:e.id});}
    if(e.type==='policyEnd'){const policy=policies.get(e.policyId)!;policy.end=e.month;policy.lastStateEventId=e.id;const item=expenses.find(x=>x.id===policy.event.premium.expenseId)!;item.end=e.month;item.lastStateEventId=e.id;}
    if(isCareerEvent(e)){
     career={status:e.type==='retirement'?'retired':'reemployed',sourceEventId:e.id,sinceMonth:e.month};
     for(const key of e.stopIncomeIds){const item=incomes.find(x=>x.id===key)!;item.end=e.month;item.lastStateEventId=e.id;}
     for(const x of e.startIncomes)incomes.push({id:x.id,value:BigInt(x.amount),start:e.month,end:x.endMonth,kind:x.kind,sourceId:e.id,sourceKind:'event',originEventId:e.id,family:true,lastStateEventId:e.id});
     for(const x of e.budgetChanges){const item=expenses.find(item=>item.id===x.expenseId)!;item.value=BigInt(x.amount);item.sourceId=e.id;item.sourceKind='event';item.lastStateEventId=e.id;effects.push({sourceId:e.id,entityId:x.expenseId,kind:'expenseChange',amount:x.amount});}
    }
    if(e.type==='memberStart')members.set(e.memberId,{name:e.name,relation:e.relation,active:true,startMonth:e.month,endMonth:e.endMonth,originEventId:e.id,lastStateEventId:e.id});
    if(e.type==='memberRelationChange'){const member=members.get(e.memberId)!;member.relation=e.relation;member.lastStateEventId=e.id;}
    if(e.type==='memberEnd'){const member=members.get(e.memberId)!;member.endMonth=e.month;member.lastStateEventId=e.id;}
    if(e.type==='incomeStart'||e.type==='expenseStart'){
     const x=e.type==='incomeStart'?e.income:e.expense,list=e.type==='incomeStart'?incomes:expenses;
     list.push({id:x.id,value:BigInt(x.amount),start:e.month,end:x.endMonth,kind:x.kind,sourceId:e.id,sourceKind:'event',originEventId:e.id,memberId:e.memberId,family:true});
    }
    if(e.type==='familyCostPlan'){
     plans.set(e.planId,{event:e,paid:0n});
     for(const stage of e.stages)expenses.push({id:stage.expenseId,value:BigInt(stage.amount),start:stage.startMonth,end:stage.endMonth,kind:e.purpose,sourceId:e.id,sourceKind:'event',originEventId:e.id,memberId:e.memberId,planId:e.planId,family:true});
    }
    if(e.type==='incomeChange'||e.type==='rentChange'||e.type==='expenseChange'){
     const list=e.type==='incomeChange'?incomes:expenses,key=e.type==='incomeChange'?e.incomeId:e.expenseId,item=list.find(x=>x.id===key)!;
     item.value=BigInt(e.amount);item.sourceId=e.id;item.sourceKind='event';if(item.lastStateEventId!==undefined)item.lastStateEventId=e.id;
     effects.push({sourceId:e.id,entityId:key,kind:e.type,amount:e.amount});
    }
    if(e.type==='familyPlanEnd')for(const item of expenses)if(item.planId===e.planId)item.end=Math.min(item.end??Infinity,e.month);
    if(e.type==='incomeEnd'){const item=incomes.find(x=>x.id===e.incomeId)!;item.end=e.month;if(item.lastStateEventId!==undefined)item.lastStateEventId=e.id;}
    if(e.type==='expenseEnd'){const item=expenses.find(x=>x.id===e.expenseId)!;item.end=e.month;if(item.lastStateEventId!==undefined)item.lastStateEventId=e.id;effects.push({sourceId:e.id,entityId:e.expenseId,kind:'expenseStopped',amount:0});}
   }
   // Explicit valuations precede transfers; no return is earned by this month's new deposits.
   const overrides=new Set(current.flatMap(e=>(e.type==='rentChange'||e.type==='expenseChange')?[e.expenseId]:isCareerEvent(e)?e.budgetChanges.map(x=>x.expenseId):[]));
   const scale=(value:bigint,rate:number)=>{const result=roundPositive(value*BigInt(1000000+rate),1000000n);safe(result);return result;};
   for(const e of events){
    if(!isAssumption(e)||e.month>month||month>=Math.min(e.endMonth??((90-p.age)*12+1),lifecycle.assumptions.get(e.id)?.month??Infinity))continue;
    if(e.type==='expenseInflation'){
     for(const id of e.expenseIds){const item=expenses.find(x=>x.id===id);if(!item||!active(item,month)||item.start===month||overrides.has(id))continue;item.value=scale(item.value,e.monthlyRatePpm);item.sourceId=e.id;item.sourceKind='event';item.lastStateEventId=e.id;}
    }else{const item=assets.find(x=>x.id===e.assetId)!;const before=item.value;item.value=scale(before,e.monthlyRatePpm);item.lastStateEventId=e.id;effects.push({sourceId:e.id,entityId:item.id,kind:e.type,amount:safe(item.value-before)});}
   }
   for(const e of current)if(e.type==='assetRevalue'){const item=assets.find(x=>x.id===e.assetId)!;const before=item.value;item.value=BigInt(e.value);item.lastStateEventId=e.id;effects.push({sourceId:e.id,entityId:item.id,kind:'assetRevalue',amount:safe(item.value-before)});}
   // Phase 1: opening loans accrue once. Newly created loans accrue separately at phase 4.
   const accrued=new Map<string,bigint>();
   function accrue(loan:LoanState){return loan.schedule&&month>=loan.schedule.firstPaymentMonth&&loan.value>0n?roundPositive(loan.value*BigInt(loan.schedule.annualRatePpm),12000000n):0n;}
   for(const loan of loans)accrued.set(loan.id,accrue(loan));
   // Phase 2: dependencies first; ready income/borrowing, sale, payoff/refinance, purchase, then expense.
   // Future plan costs retain their origin's sequence/month/array index.
   type Operation={origin:LifeEvent;index:number;category:number;entityId:string;amount?:number;planId?:string;cyclePlanId?:string};
   const pending:Operation[]=[];
   for(const e of current){if(e.type==='investmentTransfer')pending.push({origin:e,index:-1,category:3,entityId:e.assetId});if(e.type==='medicalLoss'||e.type==='claimPayment')pending.push({origin:e,index:-1,category:4,entityId:e.type==='medicalLoss'?e.lossId:e.flowId});if(e.type==='buyHouse'||isTransportEvent(e)&&eventPhase(e)===2)pending.push({origin:e,index:-1,category:oncePriority(e),entityId:'assetId' in e?e.assetId:e.liabilityId});if(e.type==='oneOffCashflow')pending.push({origin:e,index:-1,category:e.direction==='income'?0:4,entityId:e.flowId,amount:e.amount});}
   for(const [planId,{event:e}]of plans)if(month<lifecycle.effectiveEnd(planId))e.oneOffs.forEach((x,index)=>{if(x.month===month)pending.push({origin:e,index,category:4,entityId:x.flowId,amount:x.amount,planId});});
   for(const [planId,{event:e}]of cycles){const index=cycleOccurrenceIndex(lifecycle.cycles.get(planId)!.schedule,month);if(index!==null)pending.push({origin:e,index,category:e.type==='recurringInvestment'?3:4,entityId:e.type==='recurringInvestment'?e.assetId:e.flowId,amount:e.amount,cyclePlanId:planId});}
   const done=new Set<string>();
   // Non-phase2 origins have already been applied. Phase2 dependencies gate all own operations.
   const available=(op:Operation)=>op.origin.dependsOn.every(id=>{const dependency=events.find(e=>e.id===id)!;return dependency.month<month||eventPhase(dependency)===0||done.has(id);});
   function fee(id:string,eventId:string,amount:number){post({id,sourceId:eventId,sourceKind:'event'},'fee',-BigInt(amount));expense+=BigInt(amount);}
   function closeLoan(id:string,eventId:string,closingFee:number){
    const l=loans.find(x=>x.id===id);if(!l||!active(l,month)||l.value<=0n)throw Error('負債已結清或沒有可清償本金');
    const cost=accrued.get(l.id)??0n,eventSource={id:l.id,sourceId:eventId,sourceKind:'event' as const};
    post(eventSource,'interest',-cost);post(eventSource,'principalRepay',-l.value);fee(l.id,eventId,closingFee);payment+=l.value+cost;interest+=cost;l.value=0n;l.remaining=0;l.due=0n;l.end=month;l.lastStateEventId=eventId;accrued.delete(l.id);effects.push({sourceId:eventId,entityId:l.id,kind:'liabilityClosed',amount:0});
   }
   while(pending.length){
    const ready=pending.filter(available).sort((a,b)=>a.category-b.category||a.origin.sequence-b.origin.sequence||a.origin.month-b.origin.month||a.index-b.index||a.origin.id.localeCompare(b.origin.id,'en'));
    if(!ready.length)throw Error('一次收支依賴無法執行');
    const op=ready[0];pending.splice(pending.indexOf(op),1);const e=op.origin;
    if(e.type==='investmentTransfer'||e.type==='recurringInvestment'){
     const asset=assets.find(x=>x.id===e.assetId)!,eventSource={id:e.assetId,sourceId:e.id,sourceKind:'event' as const},movement=investmentMovement(asset.value,e.amount,e.type==='recurringInvestment'?'in':e.direction);
     asset.value=movement.value;safe(asset.value);asset.lastStateEventId=e.id;post(eventSource,'investmentTransfer',movement.cash);fee(e.assetId,e.id,e.fee);
    }else if(e.type==='buyHouse'||e.type==='buyVehicle'){
    const eventSource={sourceId:e.id,sourceKind:'event' as const};
    if(e.loan){
     const principal=e.price-e.downPayment;
     loans.push(createLoan(e.loan.liabilityId,principal,e.loan,e.month,e.id,e.assetId));
     post({id:e.loan.liabilityId,...eventSource},'principalDraw',BigInt(principal));
     effects.push({sourceId:e.id,entityId:e.loan.liabilityId,kind:'liabilityCreated',amount:principal});
    }
    assets.push({id:e.assetId,value:BigInt(e.price),start:month,end:null,kind:e.type==='buyHouse'?'property':'vehicle',...source(e.assetId),originEventId:e.id,lastStateEventId:e.id});
    post({id:e.assetId,...eventSource},'assetPurchase',-BigInt(e.price));
    post({id:e.assetId,...eventSource},'fee',-BigInt(e.fee));expense+=BigInt(e.fee);
    effects.push({sourceId:e.id,entityId:e.assetId,kind:'assetCreated',amount:e.price});
    for(const key of e.type==='buyHouse'?e.stopExpenseIds:[]){expenses.find(x=>x.id===key)!.end=month;effects.push({sourceId:e.id,entityId:key,kind:'expenseStopped',amount:0});}
    if(e.holdingExpense){const x=e.holdingExpense;expenses.push({id:x.expenseId,value:BigInt(x.amount),start:month,end:e.type==='buyVehicle'?e.holdingExpense.endMonth:null,kind:'holding',...source(x.expenseId),originEventId:e.id});}
    }else if(e.type==='borrow'){
     loans.push(createLoan(e.liabilityId,e.principal,e.schedule,month,e.id,e.securedAssetId));post({id:e.liabilityId,sourceId:e.id,sourceKind:'event'},'principalDraw',BigInt(e.principal));effects.push({sourceId:e.id,entityId:e.liabilityId,kind:'liabilityCreated',amount:e.principal});
    }else if(e.type==='sellAsset'){
     const asset=assets.find(x=>x.id===e.assetId);if(!asset||!active(asset,month))throw Error('資產尚未持有或已出售');
     validateSaleSettlements(e,lifecycle.transport.collateral,new Map(loans.map(l=>[l.id,l.value])));
     post({id:e.assetId,sourceId:e.id,sourceKind:'event'},'assetSale',BigInt(e.price));fee(e.assetId,e.id,e.fee);
     for(const x of e.settlements)closeLoan(x.liabilityId,e.id,x.fee);
     asset.value=0n;asset.end=month;asset.lastStateEventId=e.id;effects.push({sourceId:e.id,entityId:e.assetId,kind:'assetSold',amount:e.price});
     for(const id of e.stopExpenseIds){expenses.find(x=>x.id===id)!.end=month;effects.push({sourceId:e.id,entityId:id,kind:'expenseStopped',amount:0});}
    }else if(e.type==='loanPayoff')closeLoan(e.liabilityId,e.id,e.fee);
    else if(e.type==='refinance'){
     closeLoan(e.liabilityId,e.id,e.fee);const n=e.newLoan;loans.push(createLoan(n.liabilityId,n.principal,n,month,e.id,lifecycle.transport.collateral.get(n.liabilityId)??null));post({id:n.liabilityId,sourceId:e.id,sourceKind:'event'},'principalDraw',BigInt(n.principal));effects.push({sourceId:e.id,entityId:n.liabilityId,kind:'liabilityCreated',amount:n.principal});
    }else if(e.type==='medicalLoss'){
     const policy=e.policyId===null?null:policies.get(e.policyId)!,covered=!!policy&&policy.event.coveredKinds.includes(e.kind),eligible=policy?BigInt(e.amount)-BigInt(e.excluded)-BigInt(policy.event.deductible):0n;
     const scaled=covered&&eligible>0n?roundPositive(eligible*BigInt(policy!.event.shareBps),10000n):0n,approved=policy&&scaled>policy.remaining?policy.remaining:scaled;
     if(policy){policy.remaining-=approved;policy.reserved+=approved;}
     losses.set(e.lossId,{event:e,approved,paid:0n,approvalReason:policy?covered?'covered':'excluded-kind':'uninsured',lastPaymentEventId:null});
     post({id:e.lossId,sourceId:e.id,sourceKind:'event'},'expense',-BigInt(e.amount));expense+=BigInt(e.amount);
    }else if(e.type==='claimPayment'){
     const loss=losses.get(e.lossId),amount=BigInt(e.amount);if(!loss||amount>loss.approved-loss.paid)throw Error('給付超過核定未付金額或損失尚未發生');
     loss.paid+=amount;loss.lastPaymentEventId=e.id;post({id:e.flowId,sourceId:e.id,sourceKind:'event'},'claim',amount);income+=amount;
    }else{
     const amount=BigInt(op.amount!),direction=op.category===0?1n:-1n;
     post({id:op.entityId,sourceId:e.id,sourceKind:'event'},direction===1n?'income':'expense',direction*amount);
     if(direction===1n)income+=amount;else expense+=amount;
     if(e.type==='recurringExpense')fee(e.flowId,e.id,e.fee);
     if(op.planId){const plan=plans.get(op.planId)!;plan.paid+=amount;safe(plan.paid);}
    }
    if(op.cyclePlanId&&(e.type==='recurringExpense'||e.type==='recurringInvestment')){const cycle=cycles.get(op.cyclePlanId)!;cycle.postedCount++;cycle.paidAmount+=BigInt(e.amount);cycle.paidFee+=BigInt(e.fee);cycle.lastPostMonth=month;safe(cycle.paidAmount);safe(cycle.paidFee);}
    if(!pending.some(x=>x.origin.id===e.id))done.add(e.id);
   }
   for(const item of incomes){
    if(!active(item,month))continue;
    const pause=events.find((e):e is Extract<LifeEvent,{type:'unemployment'}>=>e.type==='unemployment'&&e.incomeId===item.id&&e.month<=month&&month<e.month+e.duration);
    const value=pause?BigInt(pause.replacementIncome):item.value;
    incomeValues.set(item.id,value);income+=value;
    post(pause?{id:item.id,sourceId:pause.id,sourceKind:'event'}:item,'income',value);
   }
   for(const item of expenses){if(!active(item,month))continue;expenseValues.set(item.id,item.value);expense+=item.value;post(item,'expense',-item.value);if(item.policyId)policies.get(item.policyId)!.paidPremium+=item.value;if(item.planId){const plan=plans.get(item.planId)!;plan.paid+=item.value;safe(plan.paid);}}
   for(const loan of loans){
    if(!loan.schedule||loan.value===0n||month<loan.schedule.firstPaymentMonth)continue;
    const cost=accrued.get(loan.id)??accrue(loan),total=loan.value+cost;
    const due=loan.remaining===1?total:loan.due<total?loan.due:total;
    post(loan,'interest',-cost);post(loan,'principalRepay',-(due-cost));
    loan.value=total-due;loan.remaining--;payment+=due;interest+=cost;
    safe(loan.value);
   }
   // Phase 4 extra principal follows the unchanged current-month ordinary payment.
   for(const e of current){if(e.type!=='loanPrepay')continue;const l=loans.find(x=>x.id===e.liabilityId),amount=BigInt(e.principal);
    if(!l||!active(l,month)||l.value<=0n||amount>l.value)throw Error('額外本金超過常規付款後剩餘本金，或負債已結清');
    post({id:l.id,sourceId:e.id,sourceKind:'event'},'principalRepay',-amount);fee(l.id,e.id,e.fee);l.value-=amount;payment+=amount;l.lastStateEventId=e.id;
    if(l.value===0n){l.remaining=0;l.due=0n;l.end=month;}
    else if(l.schedule){
     if(e.mode==='recast')l.due=BigInt(loanPayment(safe(l.value),l.schedule.annualRatePpm,l.remaining));
     else{let balance=l.value;for(let n=1;n<=l.remaining;n++){const cost=roundPositive(balance*BigInt(l.schedule.annualRatePpm),12000000n),total=balance+cost,due=n===l.remaining?total:l.due<total?l.due:total;balance=total-due;if(balance===0n){l.remaining=n;break;}}}
    }
    effects.push({sourceId:e.id,entityId:l.id,kind:'loanPrepaid',amount:e.principal});
   }
  }
  function snapshots(items:ItemState[],kind:'income'|'expense'|'asset'|'liability'):Record<string,ItemSnapshot>{return Object.fromEntries(items.map(item=>{
   const pause=kind==='income'&&month>0&&active(item,month)?events.find((e):e is Extract<LifeEvent,{type:'unemployment'}>=>e.type==='unemployment'&&e.incomeId===item.id&&e.month<=month&&month<e.month+e.duration):undefined;
   const value=(kind==='income'||kind==='expense')&&!active(item,month)?0n:pause?BigInt(pause.replacementIncome):item.value;
   const itemFlow=kind==='income'?incomeValues.get(item.id)??0n:kind==='expense'?-(expenseValues.get(item.id)??0n):flows.filter(f=>f.entityId===item.id).reduce((sum,f)=>sum+BigInt(f.amount),0n);
   return [item.id,{...(item.lastStateEventId!==undefined?{startMonth:item.start,endMonth:item.end,lastStateEventId:item.lastStateEventId}:{}),...(item.family?{memberId:item.memberId??null,startMonth:item.start,endMonth:item.end}:{}),...((kind==='asset'||kind==='liability')?{startMonth:item.start,endMonth:item.end,lastStateEventId:item.lastStateEventId??null}:{}),...(kind==='liability'?{securedAssetId:(item as LoanState).securedAssetId,loan:(item as LoanState).schedule?{annualRatePpm:(item as LoanState).schedule!.annualRatePpm,rateMode:(item as LoanState).schedule!.rateMode,firstPaymentMonth:(item as LoanState).schedule!.firstPaymentMonth,remainingTerm:item.value===0n?0:(item as LoanState).remaining,scheduledPayment:item.value===0n?0:safe((item as LoanState).due)}:null}:{}),value:safe(value),flow:safe(itemFlow),active:active(item,month)&&(kind!=='liability'||item.value>0n),sourceId:pause?.id??item.sourceId,sourceKind:pause?'event':item.sourceKind,originEventId:item.originEventId,kind:item.kind}];
  }));}
  const memberSnapshot=Object.fromEntries([...members].map(([id,m])=>[id,{...m,active:month>=m.startMonth&&(m.endMonth===null||month<m.endMonth)}]));
  const familyPlans=Object.fromEntries([...plans].map(([id,{event:e,paid}])=>{
   const active=month>=e.month&&month<lifecycle.effectiveEnd(id),ended=lifecycle.ends.get(id);
   const costEntities=new Set([...e.stages.map(x=>x.expenseId),...e.oneOffs.map(x=>x.flowId)]);
   const monthCost=flows.filter(f=>costEntities.has(f.entityId)&&f.category==='expense').reduce((n,f)=>n-BigInt(f.amount),0n);
   return [id,{name:e.name,memberId:e.memberId,purpose:e.purpose,active,stageActive:active&&e.stages.some(x=>month>=x.startMonth&&month<lifecycle.effectiveEnd(x.expenseId)),originEventId:e.id,endedByEventId:ended&&month>=ended.month?ended.eventId:null,monthCost:safe(monthCost),paidCost:safe(paid)}];
  }));
  const recurringPlans:Record<string,RecurringSnapshot>=Object.fromEntries([...cycles].map(([id,c])=>{
   const e=c.event,ending=lifecycle.ends.get(id),ended=ending&&month>=ending.month?ending:null,visible=resolveCycleSchedule(e.schedule,(90-p.age)*12,ended?.month??null),nextIndex=Math.max(0,Math.floor((month-e.schedule.firstMonth)/e.schedule.intervalMonths)+1),next=e.schedule.firstMonth+nextIndex*e.schedule.intervalMonths;
   return [id,{name:e.name,type:e.type,originEventId:e.id,createdMonth:e.month,firstMonth:e.schedule.firstMonth,intervalMonths:e.schedule.intervalMonths,endMonth:e.schedule.endMonth,effectiveEnd:visible.effectiveEnd,active:month<visible.effectiveEnd,nextMonth:next<visible.effectiveEnd?next:null,postedCount:c.postedCount,monthAmount:c.lastPostMonth===month?e.amount:0,monthFee:c.lastPostMonth===month?e.fee:0,paidAmount:safe(c.paidAmount),paidFee:safe(c.paidFee),endedByEventId:ended?.eventId??null}];
  }));
  const assetTotal=assets.reduce((sum,item)=>sum+item.value,0n),debt=loans.reduce((sum,item)=>sum+item.value,0n);
  const insurance:InsuranceSnapshot={policies:Object.fromEntries([...policies].map(([id,p])=>{const e=p.event,item=expenses.find(x=>x.id===e.premium.expenseId)!,enabled=active(item,month);return [id,{name:e.name,active:enabled,startMonth:e.month,endMonth:p.end,coveredKinds:[...e.coveredKinds],deductible:e.deductible,shareBps:e.shareBps,cap:e.cap,remainingCap:safe(p.remaining),reserved:safe(p.reserved),premiumExpenseId:e.premium.expenseId,declaredPremium:e.premium.amount,monthlyPremium:enabled?safe(item.value):0,monthPremium:safe(expenseValues.get(item.id)??0n),paidPremium:safe(p.paidPremium),originEventId:e.id,lastStateEventId:p.lastStateEventId}];})),losses:Object.fromEntries([...losses].map(([id,l])=>[id,{name:l.event.name,kind:l.event.kind,month:l.event.month,gross:l.event.amount,excluded:l.event.excluded,policyId:l.event.policyId,approvalReason:l.approvalReason,approved:safe(l.approved),paid:safe(l.paid),outstanding:safe(l.approved-l.paid),originEventId:l.event.id,lastPaymentEventId:l.lastPaymentEventId}]))};
  const assumptions:Record<string,AssumptionSnapshot>=Object.fromEntries(events.filter(isAssumption).filter(e=>e.month<=month).map(e=>{const ending=lifecycle.assumptions.get(e.id),endMonth=Math.min(e.endMonth??((90-p.age)*12+1),ending?.month??Infinity);return [e.id,{type:e.type,targets:e.type==='expenseInflation'?[...e.expenseIds]:[e.assetId],monthlyRatePpm:e.monthlyRatePpm,startMonth:e.month,endMonth,active:month<endMonth,endedByEventId:ending&&month>=ending.month?ending.eventId:null}];}));
  rows.push({recurringPlans,assumptions,insurance,career:{...career},month,cash:safe(cash),assets:safe(assetTotal),debt:safe(debt),netWorth:safe(cash+assetTotal-debt),income:safe(income),expenses:safe(expense),payment:safe(payment),interest:safe(interest),cashFlow:safe(cash-opening),gap:cash<0n,employed:month===0?incomes.some(x=>active(x,month)&&x.kind==='salary'&&x.value>0n):incomes.some(x=>x.kind==='salary'&&(incomeValues.get(x.id)??0n)>0n),ownsHome:assets.some(x=>x.kind==='property'&&active(x,month)),items:{incomes:snapshots(incomes,'income'),expenses:snapshots(expenses,'expense'),assets:snapshots(assets,'asset'),liabilities:snapshots(loans,'liability')},flows,effects,members:memberSnapshot,familyPlans});
 }
 return rows;
}
