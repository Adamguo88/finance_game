import {resolveCycleSchedule,type ResolvedCycle} from './cycle-schedule';
import {validateAssumptions} from './investment';
import {transportCollateral,validateTransportState} from './transport';
import {z} from 'zod';
import {AvatarPresentationSchema} from './avatar-metadata';

/** Single strict financial input model. */
export const MAX_MONEY=1_000_000_000_000;
const id=z.string().min(1).max(160).regex(/^[^\u0000-\u001f\u007f]+$/);
const name=z.string().trim().min(1).max(80);
const money=z.number().int().min(0).max(MAX_MONEY);
const month=z.number().int().min(1).max(864);
const version=z.number().int().positive().max(Number.MAX_SAFE_INTEGER);
const entity={id,name,startMonth:z.number().int().min(0).max(864),endMonth:z.number().int().min(1).max(865).nullable()};
export const IncomeSchema=z.object({...entity,amount:money,kind:z.enum(['salary','side','pension','other'])}).strict();
export const ExpenseSchema=z.object({...entity,amount:money,kind:z.enum(['living','rent','holding','dependent','education','premium','other'])}).strict();
export const AssetSchema=z.object({...entity,openingValue:money,kind:z.enum(['other','property','vehicle','investment'])}).strict();
export const ScheduleSchema=z.object({annualRatePpm:z.number().int().min(0).max(300000),rateMode:z.enum(['fixed','variable']),firstPaymentMonth:month,termMonths:z.number().int().min(1).max(480)}).strict();
export const LiabilitySchema=z.discriminatedUnion('kind',[
 z.object({...entity,openingBalance:money,kind:z.literal('static'),securedAssetId:id.nullable(),schedule:z.null()}).strict(),
 z.object({...entity,openingBalance:money.positive(),kind:z.literal('amortizing'),securedAssetId:id.nullable(),schedule:ScheduleSchema}).strict()
]);
const relation=z.enum(['partner','spouse','child','dependent','other']);
export const MemberSchema=z.object({id,name,relation,startMonth:z.number().int().min(0).max(864),endMonth:z.number().int().min(1).max(865).nullable()}).strict();
export const ProfileSchema=z.object({id,version,age:z.number().int().min(18).max(89),cash:money,incomes:z.array(IncomeSchema).max(20),expenses:z.array(ExpenseSchema).max(20),assets:z.array(AssetSchema).max(20),liabilities:z.array(LiabilitySchema).max(20),members:z.array(MemberSchema).max(20).optional()}).strict();
const envelope={id,month,sequence:z.number().int().min(0).max(9999),dependsOn:z.array(id).max(100)};
export const FinancialEventSchema=z.discriminatedUnion('type',[
 z.object({...envelope,type:z.literal('incomeChange'),incomeId:id,amount:money}).strict(),
 z.object({...envelope,type:z.literal('unemployment'),incomeId:id,duration:z.number().int().min(1).max(120),replacementIncome:money}).strict(),
 z.object({...envelope,type:z.literal('rentChange'),expenseId:id,amount:money}).strict(),
 z.object({...envelope,type:z.literal('expenseChange'),expenseId:id,amount:money}).strict(),
 z.object({...envelope,type:z.literal('buyHouse'),assetId:id,name,price:money.positive(),downPayment:money,fee:money,
  loan:ScheduleSchema.extend({liabilityId:id,name}).strict().nullable(),
  holdingExpense:z.object({expenseId:id,name,amount:money}).strict().nullable(),stopExpenseIds:z.array(id).max(120)
 }).strict()
]);
export const TransportEventSchema=z.discriminatedUnion('type',[
 z.object({...envelope,type:z.literal('buyVehicle'),assetId:id,name,price:money.positive(),downPayment:money,fee:money,loan:ScheduleSchema.extend({liabilityId:id,name}).strict().nullable(),holdingExpense:z.object({expenseId:id,name,amount:money,endMonth:z.number().int().min(1).max(865).nullable()}).strict().nullable()}).strict(),
 z.object({...envelope,type:z.literal('sellAsset'),assetId:id,price:money,fee:money,settlements:z.array(z.object({liabilityId:id,fee:money}).strict()).max(120),stopExpenseIds:z.array(id).max(120)}).strict(),
 z.object({...envelope,type:z.literal('borrow'),liabilityId:id,name,principal:money.positive(),securedAssetId:id.nullable(),schedule:ScheduleSchema}).strict(),
 z.object({...envelope,type:z.literal('loanPayoff'),liabilityId:id,fee:money}).strict(),
 z.object({...envelope,type:z.literal('loanPrepay'),liabilityId:id,principal:money.positive(),fee:money,mode:z.enum(['keepPayment','recast','balanceOnly'])}).strict(),
 z.object({...envelope,type:z.literal('refinance'),liabilityId:id,fee:money,newLoan:ScheduleSchema.extend({liabilityId:id,name,principal:money.positive()}).strict()}).strict()
]);
const careerPayload={...envelope,name,stopIncomeIds:z.array(id).max(120),startIncomes:z.array(IncomeSchema.omit({startMonth:true})).max(20),budgetChanges:z.array(z.object({expenseId:id,amount:money}).strict()).max(120)};
export const CareerEventSchema=z.discriminatedUnion('type',[
 z.object({...careerPayload,type:z.literal('retirement')}).strict(),
 z.object({...careerPayload,type:z.literal('reemployment')}).strict()
]);
const familyEnd=z.number().int().min(1).max(865).nullable();
export const FamilyStageSchema=z.object({expenseId:id,name,startMonth:month,endMonth:familyEnd,amount:money}).strict();
export const FamilyOnceSchema=z.object({flowId:id,name,month,amount:money}).strict();
export const InsuranceEventSchema=z.discriminatedUnion('type',[
 z.object({...envelope,type:z.literal('policyStart'),policyId:id,name,endMonth:familyEnd,coveredKinds:z.array(z.enum(['medical','accident'])).min(1).max(2),deductible:money,shareBps:z.number().int().min(0).max(10000),cap:money,premium:z.object({expenseId:id,name,amount:money}).strict()}).strict(),
 z.object({...envelope,type:z.literal('policyEnd'),policyId:id}).strict(),
 z.object({...envelope,type:z.literal('medicalLoss'),lossId:id,name,kind:z.enum(['medical','accident']),amount:money,excluded:money,policyId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('claimPayment'),flowId:id,name,lossId:id,amount:money.positive()}).strict()
]);
const monthlyRatePpm=z.number().int().min(-1000000).max(1000000);
export const InvestmentEventSchema=z.discriminatedUnion('type',[
 z.object({...envelope,type:z.literal('investmentStart'),assetId:id,name}).strict(),
 z.object({...envelope,type:z.literal('investmentTransfer'),assetId:id,direction:z.enum(['in','out']),amount:money.positive(),fee:money}).strict(),
 z.object({...envelope,type:z.literal('investmentReturn'),assetId:id,monthlyRatePpm,endMonth:familyEnd}).strict(),
 z.object({...envelope,type:z.literal('expenseInflation'),expenseIds:z.array(id).min(1).max(120),monthlyRatePpm,endMonth:familyEnd}).strict(),
 z.object({...envelope,type:z.literal('loanRateChange'),liabilityId:id,annualRatePpm:z.number().int().min(0).max(300000)}).strict(),
 z.object({...envelope,type:z.literal('assetRevalue'),assetId:id,value:money}).strict(),
 z.object({...envelope,type:z.literal('assetGrowth'),assetId:id,monthlyRatePpm,endMonth:familyEnd}).strict(),
 z.object({...envelope,type:z.literal('assumptionEnd'),assumptionEventId:id}).strict()
]);
export type InvestmentEvent=z.infer<typeof InvestmentEventSchema>;
export function isInvestmentEvent(e:LifeEvent):e is InvestmentEvent{return InvestmentEventSchema.options.some(x=>x.shape.type.value===e.type);}
const CycleScheduleSchema=z.object({firstMonth:month,intervalMonths:z.number().int().min(1).max(120),endMonth:familyEnd}).strict();
export const RecurringEventSchema=z.discriminatedUnion('type',[
 z.object({...envelope,type:z.literal('recurringExpense'),planId:id,flowId:id,name,amount:money.positive(),fee:money,memberId:id.nullable(),schedule:CycleScheduleSchema}).strict(),
 z.object({...envelope,type:z.literal('recurringInvestment'),planId:id,name,assetId:id,amount:money.positive(),fee:money,schedule:CycleScheduleSchema}).strict(),
 z.object({...envelope,type:z.literal('recurringEnd'),planId:id}).strict()
]);
export type RecurringPlan=z.infer<typeof RecurringEventSchema> & {type:'recurringExpense'|'recurringInvestment'};
export const EventSchema=z.discriminatedUnion('type',[
 ...RecurringEventSchema.options,
 ...InvestmentEventSchema.options,
 ...FinancialEventSchema.options,
 ...TransportEventSchema.options,
 ...CareerEventSchema.options,
 ...InsuranceEventSchema.options,
 z.object({...envelope,type:z.literal('memberStart'),memberId:id,name,relation,endMonth:familyEnd}).strict(),
 z.object({...envelope,type:z.literal('memberRelationChange'),memberId:id,relation}).strict(),
 z.object({...envelope,type:z.literal('memberEnd'),memberId:id}).strict(),
 z.object({...envelope,type:z.literal('oneOffCashflow'),flowId:id,name,direction:z.enum(['income','expense']),purpose:z.enum(['wedding','birth','dependent','education','gift','bonus','other']),amount:money,memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('incomeStart'),income:IncomeSchema.omit({startMonth:true}),memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('expenseStart'),expense:ExpenseSchema.omit({startMonth:true}),memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('incomeEnd'),incomeId:id}).strict(),
 z.object({...envelope,type:z.literal('expenseEnd'),expenseId:id}).strict(),
 z.object({...envelope,type:z.literal('familyCostPlan'),planId:id,name,memberId:id,purpose:z.enum(['dependent','education']),stages:z.array(FamilyStageSchema).max(20),oneOffs:z.array(FamilyOnceSchema).max(20)}).strict(),
 z.object({...envelope,type:z.literal('familyPlanEnd'),planId:id}).strict()
]);
export type InsuranceEvent=z.infer<typeof InsuranceEventSchema>;
export function isInsuranceEvent(e:LifeEvent):e is InsuranceEvent{return ['policyStart','policyEnd','medicalLoss','claimPayment'].includes(e.type);}
export type CareerEvent=z.infer<typeof CareerEventSchema>;
export function isCareerEvent(e:LifeEvent):e is CareerEvent{return e.type==='retirement'||e.type==='reemployment';}
export type TransportEvent=z.infer<typeof TransportEventSchema>;
export function isTransportEvent(e:LifeEvent):e is TransportEvent{return ['buyVehicle','sellAsset','borrow','loanPayoff','loanPrepay','refinance'].includes(e.type);}
export type FinancialEvent=z.infer<typeof FinancialEventSchema>;
export type Member=z.infer<typeof MemberSchema>;
export type FamilyPlan=Extract<LifeEvent,{type:'familyCostPlan'}>;
export function isFinancialEvent(event:LifeEvent):event is FinancialEvent{return ['incomeChange','unemployment','rentChange','expenseChange','buyHouse'].includes(event.type);}
const state={profile:ProfileSchema,events:z.array(EventSchema).max(100),presentation:AvatarPresentationSchema.optional()};
export const BaselineSourceSchema=z.object({baselineId:id,revision:version}).strict();
export const ScenarioSchema=z.object({baselineSource:BaselineSourceSchema.optional(),id,name,parentId:id.nullable(),forkMonth:z.number().int().min(0).max(863).nullable(),revision:version,...state,history:z.array(z.object({revision:version,...state}).strict()).max(1000)}).strict();
export type Profile=z.infer<typeof ProfileSchema>;
export type LifeEvent=z.infer<typeof EventSchema>;
export type Scenario=z.infer<typeof ScenarioSchema>;
export type Liability=z.infer<typeof LiabilitySchema>;
export type Schedule=z.infer<typeof ScheduleSchema>;

type Kind='income'|'expense'|'asset'|'liability'|'member'|'plan'|'flow'|'policy'|'loss'|'cycle';
export interface Reference{ownerEventId:string|null;ownerId:string;targetId:string;targetKind:Kind|'event';reason:string}
/** References remain useful on an invalid deletion candidate; no validation or mutation is performed here. */
export function getReferences(profile:Profile,events:readonly LifeEvent[]):Reference[]{
 const refs:Reference[]=[],collateral=transportCollateral(profile,events);
 function add(ownerEventId:string|null,ownerId:string,targetId:string,targetKind:Reference['targetKind'],reason:string){refs.push({ownerEventId,ownerId,targetId,targetKind,reason});}
 for(const l of profile.liabilities)if(l.securedAssetId!==null)add(null,l.id,l.securedAssetId,'asset','initial-collateral');
 for(const e of events){
  if(e.type==='assumptionEnd')add(e.id,e.id,e.assumptionEventId,'event','assumption-target');
  if(e.type==='expenseInflation')for(const key of e.expenseIds)add(e.id,e.id,key,'expense','inflation-target');
  if('assetId' in e&&['investmentTransfer','investmentReturn','assetGrowth','assetRevalue','recurringInvestment'].includes(e.type))add(e.id,e.id,e.assetId,'asset','valuation-target');
  if(e.type==='loanRateChange')add(e.id,e.id,e.liabilityId,'liability','rate-target');
  for(const dependency of e.dependsOn)add(e.id,e.id,dependency,'event','dependency');
  if('incomeId' in e)add(e.id,e.id,e.incomeId,'income','income-target');
  if('expenseId' in e)add(e.id,e.id,e.expenseId,'expense','expense-target');
  if('memberId' in e&&e.memberId!==null&&e.type!=='memberStart'){
   add(e.id,e.type==='familyCostPlan'?e.planId:e.id,e.memberId,'member','member-target');
   if(e.type==='familyCostPlan'){
    for(const x of e.stages)add(e.id,x.expenseId,e.memberId,'member','stage-member');
    for(const x of e.oneOffs)add(e.id,x.flowId,e.memberId,'member','once-member');
   }
  }
  if(e.type==='policyEnd'||e.type==='medicalLoss'&&e.policyId!==null)add(e.id,e.id,e.policyId!,'policy','policy-target');
  if(e.type==='claimPayment')add(e.id,e.id,e.lossId,'loss','loss-target');
  if(isCareerEvent(e)){for(const key of e.stopIncomeIds)add(e.id,e.id,key,'income','career-stop');for(const x of e.budgetChanges)add(e.id,e.id,x.expenseId,'expense','career-budget');}
  if(e.type==='recurringEnd')add(e.id,e.id,e.planId,'cycle','cycle-target');
  if(e.type==='familyPlanEnd')add(e.id,e.id,e.planId,'plan','plan-target');
  if(e.type==='sellAsset'){add(e.id,e.id,e.assetId,'asset','sale-asset');for(const x of e.settlements)add(e.id,e.id,x.liabilityId,'liability','sale-settlement');for(const x of e.stopExpenseIds)add(e.id,e.id,x,'expense','stop-holding');}
  if(e.type==='borrow'&&e.securedAssetId!==null)add(e.id,e.liabilityId,e.securedAssetId,'asset','borrowing-collateral');
  if(e.type==='loanPayoff'||e.type==='loanPrepay'||e.type==='refinance')add(e.id,e.id,e.liabilityId,'liability','liability-target');
  if(e.type==='refinance'&&collateral.get(e.newLoan.liabilityId))add(e.id,e.newLoan.liabilityId,collateral.get(e.newLoan.liabilityId)!,'asset','refinance-collateral');
  if(e.type==='buyVehicle'&&e.loan)add(e.id,e.loan.liabilityId,e.assetId,'asset','purchase-collateral');
  if(e.type==='buyHouse'){
   for(const expenseId of e.stopExpenseIds)add(e.id,e.id,expenseId,'expense','stop-rent');
   if(e.loan)add(e.id,e.loan.liabilityId,e.assetId,'asset','purchase-collateral');
  }
 }
 return refs;
}
interface Definition{kind:Kind;subtype:string;start:number;end:number;createdBy:string|null;memberId:string|null;planId:string|null;policyId:string|null}
/** Financial phases, not visible sequence, govern same-month dependency feasibility. */
export function eventPhase(e:LifeEvent):0|2|4{return e.type==='loanPrepay'?4:e.type==='investmentTransfer'||e.type==='buyHouse'||e.type==='oneOffCashflow'||e.type==='medicalLoss'||e.type==='claimPayment'||isTransportEvent(e)?2:0;}
export function eventOncePriority(e:LifeEvent):number{if(e.type==='medicalLoss'||e.type==='claimPayment')return 4;if(e.type==='oneOffCashflow')return e.direction==='income'?0:4;if(e.type==='borrow')return 0;if(e.type==='sellAsset')return 1;if(e.type==='loanPayoff'||e.type==='refinance')return 2;if(e.type==='investmentTransfer'||e.type==='buyHouse'||e.type==='buyVehicle')return 3;return 0;}
export function resolveState(profile:Profile,events:LifeEvent[]){
 const H=(90-profile.age)*12,definitions=new Map<string,Definition>(),counts=new Map<Kind,number>();
 function define(key:string,kind:Kind,subtype:string,start:number,end:number|null,createdBy:string|null=null,memberId:string|null=null,planId:string|null=null,policyId:string|null=null){
  if(definitions.has(key))throw Error('財務／家庭實體 ID 重複');
  if(start>H||end!==null&&(end<=start||end>H+1))throw Error('實體期間無效');
  const count=(counts.get(kind)??0)+1;if(count>120)throw Error('實體含巢狀定義超過120筆');counts.set(kind,count);
  definitions.set(key,{kind,subtype,start,end:end??H+1,createdBy,memberId,planId,policyId});
 }
 const groups=[['income',profile.incomes,'amount'],['expense',profile.expenses,'amount'],['asset',profile.assets,'openingValue'],['liability',profile.liabilities,'openingBalance']] as const;
 for(const [kind,rows,field]of groups){
  let total=0n;
  for(const x of rows){if(x.startMonth!==0)throw Error('初始實體必須從月0開始');if((kind==='asset'||kind==='liability')&&x.endMonth!==null)throw Error('資產／負債不可隱式終止');total+=BigInt((x as unknown as Record<string,number>)[field]);define(x.id,kind,x.kind,0,x.endMonth);}
  if(total>BigInt(MAX_MONEY))throw Error('初始分項合計超過金額上限');
 }
 for(const m of profile.members??[]){if(m.startMonth!==0)throw Error('初始成員必須從月0開始');define(m.id,'member',m.relation,0,m.endMonth);}
 const eventMap=new Map<string,LifeEvent>(),slots=new Set<string>();let houses=0;
 for(const e of events){
  if(eventMap.has(e.id))throw Error('事件 ID 重複');eventMap.set(e.id,e);
  if(e.month>H)throw Error('事件超出人生終點');
  const slot=JSON.stringify([e.month,e.sequence]);if(slots.has(slot))throw Error('同月 sequence 重複');slots.add(slot);
  if(e.type==='recurringExpense'||e.type==='recurringInvestment'){if(e.schedule.firstMonth<e.month)throw Error('週期首次不可早於建立月份');resolveCycleSchedule(e.schedule,H);define(e.planId,'cycle',e.type,e.month,e.schedule.endMonth,e.id);if(e.type==='recurringExpense')define(e.flowId,'flow','recurring-expense',e.month,e.schedule.endMonth,e.id,null,e.planId);}
  if(e.type==='investmentStart')define(e.assetId,'asset','investment',e.month,null,e.id);
  if(e.type==='policyStart'){if(new Set(e.coveredKinds).size!==e.coveredKinds.length)throw Error('保障類型不可重複');define(e.policyId,'policy','insurance',e.month,e.endMonth,e.id);define(e.premium.expenseId,'expense','premium',e.month,e.endMonth,e.id,null,null,e.policyId);}
  if(e.type==='medicalLoss'){if(e.excluded>e.amount)throw Error('排除額不可超過全額損失');define(e.lossId,'loss',e.kind,e.month,null,e.id);}
  if(e.type==='claimPayment')define(e.flowId,'flow','claim',e.month,e.month+1,e.id);
  if(isCareerEvent(e))for(const x of e.startIncomes)define(x.id,'income',x.kind,e.month,x.endMonth,e.id);
  if(e.type==='memberStart')define(e.memberId,'member',e.relation,e.month,e.endMonth,e.id);
  if(e.type==='incomeStart')define(e.income.id,'income',e.income.kind,e.month,e.income.endMonth,e.id,e.memberId);
  if(e.type==='expenseStart')define(e.expense.id,'expense',e.expense.kind,e.month,e.expense.endMonth,e.id,e.memberId);
  if(e.type==='oneOffCashflow')define(e.flowId,'flow',e.direction,e.month,e.month+1,e.id,e.memberId);
  if(e.type==='familyCostPlan'){
   define(e.planId,'plan',e.purpose,e.month,null,e.id,e.memberId);
   if(!e.stages.length&&!e.oneOffs.length)throw Error('計畫至少需要一段費用或一次成本');
   for(const x of e.stages){if(x.startMonth<e.month)throw Error('分段不可早於計畫建立');define(x.expenseId,'expense',e.purpose,x.startMonth,x.endMonth,e.id,e.memberId,e.planId);}
   const sorted=[...e.stages].sort((a,b)=>a.startMonth-b.startMonth);
   for(let i=1;i<sorted.length;i++)if((sorted[i-1].endMonth??H+1)>sorted[i].startMonth)throw Error('計畫原始分段期間重疊');
   for(const x of e.oneOffs){if(x.month<e.month)throw Error('一次成本不可早於計畫建立');define(x.flowId,'flow','expense',x.month,x.month+1,e.id,e.memberId,e.planId);}
  }
  if(e.type==='buyVehicle'){if(e.downPayment>e.price)throw Error('自備款不可超過價款');if((e.loan===null)!==(e.price===e.downPayment))throw Error('貸款與價款差額不一致');if(e.loan&&(e.loan.firstPaymentMonth<e.month||e.loan.firstPaymentMonth>H))throw Error('貸款首付月份無效');define(e.assetId,'asset','vehicle',e.month,null,e.id);if(e.loan)define(e.loan.liabilityId,'liability','amortizing',e.month,null,e.id);if(e.holdingExpense)define(e.holdingExpense.expenseId,'expense','holding',e.month,e.holdingExpense.endMonth,e.id);}
  if(e.type==='borrow'){if(e.schedule.firstPaymentMonth<e.month||e.schedule.firstPaymentMonth>H)throw Error('貸款首付月份無效');define(e.liabilityId,'liability','amortizing',e.month,null,e.id);}
  if(e.type==='refinance'){if(e.newLoan.firstPaymentMonth<=e.month||e.newLoan.firstPaymentMonth>H)throw Error('再融資首付最早下月且不可超出人生終點');define(e.newLoan.liabilityId,'liability','amortizing',e.month,null,e.id);}
  if(e.type==='buyHouse'){
   if(++houses>1)throw Error('目前模型最多一筆購屋事件');
   if(e.downPayment>e.price)throw Error('自備款不可超過價款');
   if((e.loan===null)!==(e.price===e.downPayment))throw Error('貸款與價款差額不一致');
   if(e.loan&&(e.loan.firstPaymentMonth<e.month||e.loan.firstPaymentMonth>H))throw Error('貸款首付月份無效');
   define(e.assetId,'asset','property',e.month,null,e.id);
   if(e.loan)define(e.loan.liabilityId,'liability','amortizing',e.month,null,e.id);
   if(e.holdingExpense)define(e.holdingExpense.expenseId,'expense','holding',e.month,null,e.id);
  }
 }
 // Resolve the whole dependency graph before checking same-month creator ancestry.
 const ancestors=new Map<string,Set<string>>(),visiting=new Set<string>();
 function visit(e:LifeEvent):Set<string>{
  if(visiting.has(e.id))throw Error('事件依賴循環');const known=ancestors.get(e.id);if(known)return known;
  visiting.add(e.id);const result=new Set<string>();
  if(new Set(e.dependsOn).size!==e.dependsOn.length)throw Error('事件依賴重複');
  for(const key of e.dependsOn){const dependency=eventMap.get(key);if(!dependency)throw Error('找不到依賴事件');if(dependency.month>e.month)throw Error('不可依賴未來事件');if(dependency.month===e.month&&eventPhase(dependency)>eventPhase(e))throw Error('依賴與財務階段衝突');result.add(key);for(const a of visit(dependency))result.add(a);}
  visiting.delete(e.id);ancestors.set(e.id,result);return result;
 }
 for(const e of events)visit(e);
 function get(key:string,kind:Kind){const d=definitions.get(key);if(!d||d.kind!==kind)throw Error('事件目標不存在或類型不符');return d;}
 const refs=getReferences(profile,events);
 for(const ref of refs){
  if(ref.targetKind==='event')continue;const d=get(ref.targetId,ref.targetKind);
  if(ref.ownerEventId===null){if(d.start!==0)throw Error('初始擔保資產不存在');continue;}
  const e=eventMap.get(ref.ownerEventId)!,creator=d.createdBy===null?null:eventMap.get(d.createdBy)!;
  if(creator&&creator.id!==e.id&&creator.month===e.month&&!ancestors.get(e.id)!.has(creator.id))throw Error('同月目標缺少建立事件依賴');
 }
 for(const l of profile.liabilities)if(l.schedule&&l.schedule.firstPaymentMonth>H)throw Error('負債首付超出人生終點');
 // Keep original periods intact; derived ends are collected atomically and then intersected.
 const ends=new Map<string,{month:number;eventId:string}>();
 function end(key:string,kind:Kind,e:LifeEvent,subtype?:string){const d=get(key,kind);if(subtype&&d.subtype!==subtype)throw Error('終止目標種類不符');if(d.policyId!==null&&e.type==='expenseEnd')throw Error('連結保費跟隨保障期間，請終止保障');if(e.month<=d.start||e.month>=d.end)throw Error('目標尚未生效或已終止，不可同月啟閉');if(ends.has(key))throw Error('同一目標有重複／衝突終止');ends.set(key,{month:e.month,eventId:e.id});}
 for(const e of events){
  if(e.type==='recurringEnd')end(e.planId,'cycle',e);
  if(e.type==='policyEnd')end(e.policyId,'policy',e);
  if(e.type==='memberEnd')end(e.memberId,'member',e);
  if(e.type==='incomeEnd')end(e.incomeId,'income',e);
  if(isCareerEvent(e))for(const key of e.stopIncomeIds)end(key,'income',e);
  if(e.type==='expenseEnd')end(e.expenseId,'expense',e);
  if(e.type==='familyPlanEnd')end(e.planId,'plan',e);
  if(e.type==='sellAsset'){end(e.assetId,'asset',e);for(const x of e.settlements)end(x.liabilityId,'liability',e);for(const key of e.stopExpenseIds)end(key,'expense',e,'holding');}
  if(e.type==='loanPayoff'||e.type==='refinance')end(e.liabilityId,'liability',e);
  if(e.type==='buyHouse'){if(new Set(e.stopExpenseIds).size!==e.stopExpenseIds.length)throw Error('停租目標重複');for(const key of e.stopExpenseIds)end(key,'expense',e,'rent');}
 }
 function effectiveEnd(key:string):number{const d=definitions.get(key)!;return Math.min(d.end,ends.get(key)?.month??Infinity,d.planId===null?Infinity:effectiveEnd(d.planId),d.policyId===null?Infinity:effectiveEnd(d.policyId));}
 for(const [key,termination]of ends){const d=definitions.get(key)!;if(d.planId!==null&&termination.month>=effectiveEnd(d.planId))throw Error('分段已由計畫終止，不可重複終止');}
 function target(key:string,kind:Kind,at:number,subtype?:string){const d=get(key,kind);if(subtype&&d.subtype!==subtype)throw Error('目標種類不符');if(at<d.start||at>=effectiveEnd(key))throw Error('目標尚未生效或已終止');return d;}
 let career:'unspecified'|'retired'|'reemployed'='unspecified';const careerMonths=new Set<number>();
 for(const e of [...events].sort((a,b)=>a.month-b.month||a.sequence-b.sequence)){if(!isCareerEvent(e))continue;
  if(careerMonths.has(e.month))throw Error('同月只能安排一次退休或再就業');careerMonths.add(e.month);
  if(e.type==='retirement'){if(career==='retired')throw Error('已退休，請先安排再就業');career='retired';}
  else{if(career!=='retired')throw Error('再就業之前需要較早的退休事件');career='reemployed';}
 }
 const changes=new Set<string>(),pauses=new Map<string,Array<[number,number]>>();
 for(const e of events){
  if(e.type==='medicalLoss'&&e.policyId!==null)target(e.policyId,'policy',e.month);
  if(e.type==='claimPayment')target(e.lossId,'loss',e.month);
  if(e.type==='incomeChange'||e.type==='unemployment')target(e.incomeId,'income',e.month);
  if(e.type==='expenseChange')target(e.expenseId,'expense',e.month);
  if(e.type==='rentChange')target(e.expenseId,'expense',e.month,'rent');
  if(e.type==='memberRelationChange')target(e.memberId,'member',e.month);
  if(e.type==='oneOffCashflow'&&e.memberId!==null)target(e.memberId,'member',e.month);
  if(e.type==='familyCostPlan')target(e.memberId,'member',e.month);

  if(isCareerEvent(e)){
   const targets=new Set<string>();for(const x of e.budgetChanges){target(x.expenseId,'expense',e.month);const key=JSON.stringify(['expense',x.expenseId,e.month]);if(targets.has(x.expenseId)||changes.has(key))throw Error('同月重複設定同一支出預算');targets.add(x.expenseId);changes.add(key);}
  }
  if(e.type==='incomeChange'||e.type==='rentChange'||e.type==='expenseChange'||e.type==='memberRelationChange'){
   const key=JSON.stringify([(e.type==='rentChange'||e.type==='expenseChange')?'expense':e.type,'incomeId' in e?e.incomeId:'expenseId' in e?e.expenseId:e.memberId,e.month]);if(changes.has(key))throw Error('同月重複設定同一目標');changes.add(key);
  }
  if(e.type==='unemployment'){
   const spans=pauses.get(e.incomeId)??[],last=Math.min(e.month+e.duration,effectiveEnd(e.incomeId));
   if(spans.some(([a,b])=>e.month<b&&last>a))throw Error('同收入中斷期間重疊');spans.push([e.month,last]);pauses.set(e.incomeId,spans);
  }
 }
 for(const [key,d]of definitions){
  if(d.memberId===null||d.kind==='plan')continue;
  const until=effectiveEnd(key);if(until<=d.start)continue; // Explicit plan cancellation can suppress a future stage/once.
  const member=get(d.memberId,'member');
  if(d.start<member.start||until>effectiveEnd(d.memberId))throw Error('成員期間未涵蓋仍有效的收入／費用，請明確處理引用');
 }
 const cycles=new Map<string,{event:RecurringPlan;schedule:ResolvedCycle}>();
 for(const e of events)if(e.type==='recurringExpense'||e.type==='recurringInvestment'){
  const schedule=resolveCycleSchedule(e.schedule,H,ends.get(e.planId)?.month??null);
  if(e.type==='recurringInvestment'){target(e.assetId,'asset',e.month,'investment');if(schedule.lastMonth!==null)target(e.assetId,'asset',schedule.lastMonth,'investment');}
  else if(e.memberId!==null){target(e.memberId,'member',e.month);if(schedule.lastMonth!==null)target(e.memberId,'member',schedule.lastMonth);}
  cycles.set(e.planId,{event:e,schedule});
 }
 const transport=validateTransportState(profile,events,{definitions,ends,effectiveEnd,target});
 const assumptions=validateAssumptions(profile,events,{definitions,effectiveEnd});
 return {definitions,ends,effectiveEnd,transport,assumptions,cycles};
}
export function validateScenario(input:unknown):Scenario{
 const s=ScenarioSchema.parse(input),H=(90-s.profile.age)*12;
 if((s.parentId===null)!==(s.forkMonth===null)||s.parentId===s.id||s.forkMonth!==null&&s.forkMonth>=H)throw Error('分支資訊無效');
 resolveState(s.profile,s.events);const revisions=new Set<number>();
 for(const h of s.history){if(h.revision>=s.revision||revisions.has(h.revision))throw Error('歷史 revision 無效');revisions.add(h.revision);resolveState(h.profile,h.events);if(s.forkMonth!==null&&s.forkMonth>=(90-h.profile.age)*12)throw Error('歷史分支點無效');}
 return s;
}

export type {Project} from './project';
export type {Snapshot} from './engine';
/** Synthetic starting example. Amounts are integer TWD cents. */
export const initialProject:import('./project').Project={format:'life-studio',scenarios:[{
 id:'original',name:'我的人生',parentId:null,forkMonth:null,revision:1,history:[],events:[],
 presentation:{version:1,hair:'short',clothing:'forest'},
 profile:{id:'profile',version:1,age:26,cash:80000000,
 incomes:[{id:'salary',name:'薪資',kind:'salary',amount:5000000,startMonth:0,endMonth:null}],
 expenses:[{id:'living',name:'生活費',kind:'living',amount:3000000,startMonth:0,endMonth:null},{id:'rent',name:'租金',kind:'rent',amount:0,startMonth:0,endMonth:null}],
 assets:[{id:'other-asset',name:'其他資產',kind:'other',openingValue:20000000,startMonth:0,endMonth:null}],liabilities:[]}
}]};
