import type {LifeEvent} from '../domain/model';
import type {Snapshot} from '../domain/engine';
import type {WorldArea} from '../scene/LifeWorld';
export const sceneAreas:Record<WorldArea,{label:string;x:number;y:number}>={home:{label:'住宅區',x:700,y:330},work:{label:'工作區',x:350,y:200},finance:{label:'財務小屋',x:250,y:375},park:{label:'休憩公園',x:580,y:435},family:{label:'家庭區',x:630,y:235},education:{label:'扶養與教育區',x:420,y:430},garage:{label:'車庫',x:180,y:290},medical:{label:'醫療與保障區',x:820,y:245},investment:{label:'投資與環境區',x:770,y:120}};
const eventAreas={recurringExpense:'finance',recurringInvestment:'investment',recurringEnd:'finance',expenseChange:'finance',incomeChange:'work',unemployment:'work',rentChange:'home',buyHouse:'home',memberStart:'family',memberRelationChange:'family',memberEnd:'family',oneOffCashflow:'finance',incomeStart:'work',incomeEnd:'work',expenseStart:'finance',expenseEnd:'finance',familyCostPlan:'education',familyPlanEnd:'education',buyVehicle:'garage',sellAsset:'finance',borrow:'finance',loanPayoff:'finance',loanPrepay:'finance',refinance:'finance',retirement:'park',reemployment:'work',policyStart:'medical',policyEnd:'medical',medicalLoss:'medical',claimPayment:'medical',investmentStart:'investment',investmentTransfer:'investment',investmentReturn:'investment',expenseInflation:'investment',loanRateChange:'investment',assetRevalue:'investment',assetGrowth:'investment',assumptionEnd:'investment'} satisfies Record<LifeEvent['type'],WorldArea>;
/** Classification and source projection only; never infer a card's independent financial effect. */
export function eventScene(event:LifeEvent,snapshot:Snapshot){
 const plan=event.type==='recurringExpense'||event.type==='recurringInvestment'?snapshot.recurringPlans[event.planId]:undefined,occurrenceNumber=plan&&plan.originEventId===event.id&&plan.monthAmount>0&&event.month<=snapshot.month?plan.postedCount:null;
 if(event.month!==snapshot.month&&occurrenceNumber===null)throw Error('卡牌與演出快照月份不一致');
 let area:WorldArea=eventAreas[event.type];
 if(event.type==='recurringExpense'&&event.memberId!==null)area='family';
 if(event.type==='recurringEnd')area=snapshot.recurringPlans[event.planId]?.type==='recurringInvestment'?'investment':'finance';
 if(event.type==='oneOffCashflow'){if(event.purpose==='education')area='education';else if(event.memberId!==null||['wedding','birth','dependent'].includes(event.purpose))area='family';}
 if(event.type==='incomeStart'&&event.memberId!==null)area='family';
 if(event.type==='expenseStart')area=event.expense.kind==='rent'?'home':event.memberId!==null?'family':'finance';
 if(event.type==='expenseEnd'||event.type==='expenseChange')area=snapshot.items.expenses[event.expenseId]?.kind==='rent'?'home':'finance';
 if(event.type==='sellAsset')area=snapshot.items.assets[event.assetId]?.kind==='vehicle'?'garage':snapshot.items.assets[event.assetId]?.kind==='property'?'home':'finance';
 const flows=snapshot.flows.flatMap((flow,index)=>flow.sourceKind==='event'&&flow.sourceId===event.id?[{...flow,index}]:[]);
 return {area,...sceneAreas[area],flows,occurrenceNumber};
}
