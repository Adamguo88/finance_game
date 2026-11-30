import {z} from 'zod';
import {AvatarPresentationSchema} from './avatar-metadata';
import {ProfileV3Schema,IncomeV3Schema,ExpenseV3Schema,EventV3Schema,ScenarioV3Schema,MAX_V3_MONEY} from './model-v3';

/** Staged structural/lifecycle model only; not a financial engine or production schema6 codec. */
export const V4_ENGINE_VERSION='4.0.0' as const;
const id=ProfileV3Schema.shape.id,name=IncomeV3Schema.shape.name,money=ProfileV3Schema.shape.cash;
const month=z.number().int().min(1).max(864),endMonth=z.number().int().min(1).max(865).nullable();
const relation=z.enum(['partner','spouse','child','dependent','other']);
export const MemberV4Schema=z.object({id,name,relation,startMonth:z.number().int().min(0).max(864),endMonth}).strict();
export const ProfileV4Schema=ProfileV3Schema.extend({members:z.array(MemberV4Schema).max(20)}).strict();
const envelope={id,version:z.literal(1),month,sequence:z.number().int().min(0).max(9999),dependsOn:z.array(id).max(100)};
export const FamilyStageV4Schema=z.object({expenseId:id,name,startMonth:month,endMonth,amount:money}).strict();
export const FamilyOnceV4Schema=z.object({flowId:id,name,month,amount:money}).strict();
export const EventV4Schema=z.discriminatedUnion('type',[
 ...EventV3Schema.options,
 z.object({...envelope,type:z.literal('memberStart'),memberId:id,name,relation,endMonth}).strict(),
 z.object({...envelope,type:z.literal('memberRelationChange'),memberId:id,relation}).strict(),
 z.object({...envelope,type:z.literal('memberEnd'),memberId:id}).strict(),
 z.object({...envelope,type:z.literal('oneOffCashflow'),flowId:id,name,direction:z.enum(['income','expense']),purpose:z.enum(['wedding','birth','dependent','education','gift','bonus','other']),amount:money,memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('incomeStart'),income:IncomeV3Schema.omit({startMonth:true}),memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('expenseStart'),expense:ExpenseV3Schema.omit({startMonth:true}),memberId:id.nullable()}).strict(),
 z.object({...envelope,type:z.literal('incomeEnd'),incomeId:id}).strict(),
 z.object({...envelope,type:z.literal('expenseEnd'),expenseId:id}).strict(),
 z.object({...envelope,type:z.literal('familyCostPlan'),planId:id,name,memberId:id,purpose:z.enum(['dependent','education']),stages:z.array(FamilyStageV4Schema).max(20),oneOffs:z.array(FamilyOnceV4Schema).max(20)}).strict(),
 z.object({...envelope,type:z.literal('familyPlanEnd'),planId:id}).strict()
]);
const state={profile:ProfileV4Schema,events:z.array(EventV4Schema).max(100),presentation:AvatarPresentationSchema.optional()};
export const ScenarioV4Schema=ScenarioV3Schema.extend({engineVersion:z.literal(V4_ENGINE_VERSION),...state,history:z.array(z.object({revision:ScenarioV3Schema.shape.revision,...state}).strict()).max(1000)}).strict();
export type ProfileV4=z.infer<typeof ProfileV4Schema>;
export type LifeEventV4=z.infer<typeof EventV4Schema>;
export type ScenarioV4=z.infer<typeof ScenarioV4Schema>;
export type MemberV4=z.infer<typeof MemberV4Schema>;
export type FamilyPlanV4=Extract<LifeEventV4,{type:'familyCostPlan'}>;
type Kind='income'|'expense'|'asset'|'liability'|'member'|'plan'|'flow';
export interface V4Reference{ownerEventId:string|null;ownerId:string;targetId:string;targetKind:Kind|'event';reason:string}
/** References remain useful on an invalid deletion candidate; no validation or mutation is performed here. */
export function getV4References(profile:ProfileV4,events:readonly LifeEventV4[]):V4Reference[]{
 const refs:V4Reference[]=[];
 function add(ownerEventId:string|null,ownerId:string,targetId:string,targetKind:V4Reference['targetKind'],reason:string){refs.push({ownerEventId,ownerId,targetId,targetKind,reason});}
 for(const l of profile.liabilities)if(l.securedAssetId!==null)add(null,l.id,l.securedAssetId,'asset','initial-collateral');
 for(const e of events){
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
  if(e.type==='familyPlanEnd')add(e.id,e.id,e.planId,'plan','plan-target');
  if(e.type==='buyHouse'){
   for(const expenseId of e.stopExpenseIds)add(e.id,e.id,expenseId,'expense','stop-rent');
   if(e.loan)add(e.id,e.loan.liabilityId,e.assetId,'asset','purchase-collateral');
  }
 }
 return refs;
}
interface Definition{kind:Kind;subtype:string;start:number;end:number;createdBy:string|null;memberId:string|null;planId:string|null}
/** Financial phases, not visible sequence, govern same-month dependency feasibility. */
export function eventPhaseV4(e:LifeEventV4):0|2{return e.type==='buyHouse'||e.type==='oneOffCashflow'?2:0;}
function validateState(profile:ProfileV4,events:LifeEventV4[]){
 const H=(90-profile.age)*12,definitions=new Map<string,Definition>(),counts=new Map<Kind,number>();
 function define(key:string,kind:Kind,subtype:string,start:number,end:number|null,createdBy:string|null=null,memberId:string|null=null,planId:string|null=null){
  if(definitions.has(key))throw Error('財務／家庭實體 ID 重複');
  if(start>H||end!==null&&(end<=start||end>H+1))throw Error('實體期間無效');
  const count=(counts.get(kind)??0)+1;if(count>120)throw Error('實體含巢狀定義超過120筆');counts.set(kind,count);
  definitions.set(key,{kind,subtype,start,end:end??H+1,createdBy,memberId,planId});
 }
 const groups=[['income',profile.incomes,'amount'],['expense',profile.expenses,'amount'],['asset',profile.assets,'openingValue'],['liability',profile.liabilities,'openingBalance']] as const;
 for(const [kind,rows,field]of groups){
  let total=0n;
  for(const x of rows){if(x.startMonth!==0)throw Error('初始實體必須從月0開始');if((kind==='asset'||kind==='liability')&&x.endMonth!==null)throw Error('資產／負債不可隱式終止');total+=BigInt((x as unknown as Record<string,number>)[field]);define(x.id,kind,x.kind,0,x.endMonth);}
  if(total>BigInt(MAX_V3_MONEY))throw Error('初始分項合計超過金額上限');
 }
 for(const m of profile.members){if(m.startMonth!==0)throw Error('初始成員必須從月0開始');define(m.id,'member',m.relation,0,m.endMonth);}
 const eventMap=new Map<string,LifeEventV4>(),slots=new Set<string>();let houses=0;
 for(const e of events){
  if(eventMap.has(e.id))throw Error('事件 ID 重複');eventMap.set(e.id,e);
  if(e.month>H)throw Error('事件超出人生終點');
  const slot=JSON.stringify([e.month,e.sequence]);if(slots.has(slot))throw Error('同月 sequence 重複');slots.add(slot);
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
 function visit(e:LifeEventV4):Set<string>{
  if(visiting.has(e.id))throw Error('事件依賴循環');const known=ancestors.get(e.id);if(known)return known;
  visiting.add(e.id);const result=new Set<string>();
  if(new Set(e.dependsOn).size!==e.dependsOn.length)throw Error('事件依賴重複');
  for(const key of e.dependsOn){const dependency=eventMap.get(key);if(!dependency)throw Error('找不到依賴事件');if(dependency.month>e.month)throw Error('不可依賴未來事件');if(dependency.month===e.month&&eventPhaseV4(dependency)>eventPhaseV4(e))throw Error('依賴與財務階段衝突');result.add(key);for(const a of visit(dependency))result.add(a);}
  visiting.delete(e.id);ancestors.set(e.id,result);return result;
 }
 for(const e of events)visit(e);
 function get(key:string,kind:Kind){const d=definitions.get(key);if(!d||d.kind!==kind)throw Error('事件目標不存在或類型不符');return d;}
 const refs=getV4References(profile,events);
 for(const ref of refs){
  if(ref.targetKind==='event')continue;const d=get(ref.targetId,ref.targetKind);
  if(ref.ownerEventId===null){if(d.start!==0)throw Error('初始擔保資產不存在');continue;}
  const e=eventMap.get(ref.ownerEventId)!,creator=d.createdBy===null?null:eventMap.get(d.createdBy)!;
  if(creator&&creator.id!==e.id&&creator.month===e.month&&!ancestors.get(e.id)!.has(creator.id))throw Error('同月目標缺少建立事件依賴');
 }
 for(const l of profile.liabilities)if(l.schedule&&l.schedule.firstPaymentMonth>H)throw Error('負債首付超出人生終點');
 // Keep original periods intact; derived ends are collected atomically and then intersected.
 const ends=new Map<string,{month:number;eventId:string}>();
 function end(key:string,kind:Kind,e:LifeEventV4,subtype?:string){const d=get(key,kind);if(subtype&&d.subtype!==subtype)throw Error('終止目標種類不符');if(e.month<=d.start||e.month>=d.end)throw Error('目標尚未生效或已終止，不可同月啟閉');if(ends.has(key))throw Error('同一目標有重複／衝突終止');ends.set(key,{month:e.month,eventId:e.id});}
 for(const e of events){
  if(e.type==='memberEnd')end(e.memberId,'member',e);
  if(e.type==='incomeEnd')end(e.incomeId,'income',e);
  if(e.type==='expenseEnd')end(e.expenseId,'expense',e);
  if(e.type==='familyPlanEnd')end(e.planId,'plan',e);
  if(e.type==='buyHouse'){if(new Set(e.stopExpenseIds).size!==e.stopExpenseIds.length)throw Error('停租目標重複');for(const key of e.stopExpenseIds)end(key,'expense',e,'rent');}
 }
 function effectiveEnd(key:string):number{const d=definitions.get(key)!;return Math.min(d.end,ends.get(key)?.month??Infinity,d.planId===null?Infinity:effectiveEnd(d.planId));}
 for(const [key,termination]of ends){const d=definitions.get(key)!;if(d.planId!==null&&termination.month>=effectiveEnd(d.planId))throw Error('分段已由計畫終止，不可重複終止');}
 function target(key:string,kind:Kind,at:number,subtype?:string){const d=get(key,kind);if(subtype&&d.subtype!==subtype)throw Error('目標種類不符');if(at<d.start||at>=effectiveEnd(key))throw Error('目標尚未生效或已終止');return d;}
 const changes=new Set<string>(),pauses=new Map<string,Array<[number,number]>>();
 for(const e of events){
  if(e.type==='incomeChange'||e.type==='unemployment')target(e.incomeId,'income',e.month);
  if(e.type==='rentChange')target(e.expenseId,'expense',e.month,'rent');
  if(e.type==='memberRelationChange')target(e.memberId,'member',e.month);
  if(e.type==='oneOffCashflow'&&e.memberId!==null)target(e.memberId,'member',e.month);
  if(e.type==='familyCostPlan')target(e.memberId,'member',e.month);
  if(e.type==='incomeChange'||e.type==='rentChange'||e.type==='memberRelationChange'){
   const key=JSON.stringify([e.type,'incomeId' in e?e.incomeId:'expenseId' in e?e.expenseId:e.memberId,e.month]);if(changes.has(key))throw Error('同月重複設定同一目標');changes.add(key);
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
}
export function validateScenarioV4(input:unknown):ScenarioV4{
 const s=ScenarioV4Schema.parse(input),H=(90-s.profile.age)*12;
 if((s.parentId===null)!==(s.forkMonth===null)||s.parentId===s.id||s.forkMonth!==null&&s.forkMonth>=H)throw Error('分支資訊無效');
 validateState(s.profile,s.events);const revisions=new Set<number>();
 for(const h of s.history){if(h.revision>=s.revision||revisions.has(h.revision))throw Error('歷史 revision 無效');revisions.add(h.revision);validateState(h.profile,h.events);if(s.forkMonth!==null&&s.forkMonth>=(90-h.profile.age)*12)throw Error('歷史分支點無效');}
 return s;
}
