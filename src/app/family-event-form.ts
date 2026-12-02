import {EventSchema,type LifeEvent,type Scenario} from '@/domain/model';
import {orderedSelections} from './event-form';
import {parseMoney} from './input-money';
export const familyEventTypes=['memberStart','memberRelationChange','memberEnd','oneOffCashflow','incomeStart','expenseStart','incomeEnd','expenseEnd'] as const;
export type FamilyEventType=typeof familyEventTypes[number];
export type FamilyCard=Extract<LifeEvent,{type:FamilyEventType}>;
export function isFamilyCard(e:LifeEvent):e is FamilyCard{return (familyEventTypes as readonly string[]).includes(e.type);}
export const purposeNames={wedding:'婚禮',birth:'生養',dependent:'扶養',education:'教育',gift:'贈與',bonus:'獎金',other:'其他用途'};
export const incomeKinds={salary:'薪資',side:'額外收入',pension:'退休收入',other:'其他收入'};
export const expenseKinds={living:'生活',rent:'租金',holding:'持有成本',dependent:'扶養',education:'教育',premium:'保費',other:'其他支出'};
/** Unvalidated UI drafts deliberately leave personal choices blank. Never commit before schema/domain review. */
export function createFamilyEventDraft(type:FamilyEventType,s:Scenario,current:number,id:()=>string):FamilyCard{
 if(s.events.length>=100)throw Error('此人生已達100個事件上限');
 const month=Math.max(current+1,(s.forkMonth??0)+1);if(month>(90-s.profile.age)*12)throw Error('已到人生終點，請先回到較早月份');
 const base={id:id(),month,sequence:Math.max(-1,...s.events.filter(e=>e.month===month).map(e=>e.sequence))+1,dependsOn:[]};
 switch(type){
 case 'memberStart':return {...base,type,memberId:id(),name:'',relation:'' as 'other',endMonth:null};
 case 'memberRelationChange':return {...base,type,memberId:'',relation:'' as 'other'};
 case 'memberEnd':return {...base,type,memberId:''};
 case 'oneOffCashflow':return {...base,type,flowId:id(),name:'',direction:'' as 'income',purpose:'' as 'other',amount:0,memberId:null};
 case 'incomeStart':return {...base,type,income:{id:id(),name:'',kind:'' as 'other',amount:0,endMonth:null},memberId:null};
 case 'expenseStart':return {...base,type,expense:{id:id(),name:'',kind:'' as 'other',amount:0,endMonth:null},memberId:null};
 case 'incomeEnd':return {...base,type,incomeId:''};
 case 'expenseEnd':return {...base,type,expenseId:''};
 }
}
export function readFamilyEventForm(initial:FamilyCard,d:FormData):FamilyCard{
 const text=(k:string)=>{const v=d.get(k);if(typeof v!=='string')throw Error('請填寫完整事件參數');return v;};
 const integer=(k:string)=>{const v=text(k);if(!/^\d{1,5}$/.test(v))throw Error('月份與順序請輸入完整整數');return Number(v);};
 const end=()=>text('endMonth')===''?null:integer('endMonth');
 const member=()=>text('memberId')||null;
 const base={id:initial.id,month:integer('month'),sequence:integer('sequence'),dependsOn:orderedSelections(d,'dependsOn',initial.dependsOn)};
 let candidate:unknown;
 switch(initial.type){
 case 'memberStart':candidate={...base,type:initial.type,memberId:initial.memberId,name:text('name'),relation:text('relation'),endMonth:end()};break;
 case 'memberRelationChange':candidate={...base,type:initial.type,memberId:text('memberId'),relation:text('relation')};break;
 case 'memberEnd':candidate={...base,type:initial.type,memberId:text('memberId')};break;
 case 'oneOffCashflow':candidate={...base,type:initial.type,flowId:initial.flowId,name:text('name'),direction:text('direction'),purpose:text('purpose'),amount:parseMoney(text('amount')),memberId:member()};break;
 case 'incomeStart':candidate={...base,type:initial.type,income:{id:initial.income.id,name:text('name'),kind:text('kind'),amount:parseMoney(text('amount')),endMonth:end()},memberId:member()};break;
 case 'expenseStart':candidate={...base,type:initial.type,expense:{id:initial.expense.id,name:text('name'),kind:text('kind'),amount:parseMoney(text('amount')),endMonth:end()},memberId:member()};break;
 case 'incomeEnd':candidate={...base,type:initial.type,incomeId:text('target')};break;
 case 'expenseEnd':candidate={...base,type:initial.type,expenseId:text('target')};break;
 }
 return EventSchema.parse(candidate) as FamilyCard;
}
export interface SourceOption{id:string;name:string;startMonth:number;endMonth:number|null;kind:string;amount?:number;originEventId:string|null}
/** All definitions, including future ones; complete candidate validation resolves effective lifetimes and same-month dependencies. */
export function sourceOptions(s:Scenario,kind:'income'|'expense'|'member'):SourceOption[]{
 const rows:SourceOption[]=(kind==='member'?s.profile.members??[]:kind==='income'?s.profile.incomes:s.profile.expenses).map(x=>({...x,kind:'kind' in x?x.kind:x.relation,originEventId:null}));
 for(const e of s.events){
  if(kind==='income'&&(e.type==='retirement'||e.type==='reemployment'))for(const x of e.startIncomes)rows.push({...x,startMonth:e.month,originEventId:e.id});
  if(kind==='expense'&&e.type==='policyStart')rows.push({id:e.premium.expenseId,name:e.premium.name,kind:'premium',amount:e.premium.amount,startMonth:e.month,endMonth:e.endMonth,originEventId:e.id});
  if(kind==='member'&&e.type==='memberStart')rows.push({id:e.memberId,name:e.name,kind:e.relation,startMonth:e.month,endMonth:e.endMonth,originEventId:e.id});
  if(kind==='income'&&e.type==='incomeStart')rows.push({...e.income,startMonth:e.month,originEventId:e.id});
  if(kind==='expense'&&e.type==='expenseStart')rows.push({...e.expense,startMonth:e.month,originEventId:e.id});
  if(kind==='expense'&&(e.type==='buyHouse'||e.type==='buyVehicle')&&e.holdingExpense)rows.push({id:e.holdingExpense.expenseId,name:e.holdingExpense.name,kind:'holding',amount:e.holdingExpense.amount,startMonth:e.month,endMonth:e.type==='buyVehicle'?e.holdingExpense.endMonth:null,originEventId:e.id});
  if(kind==='expense'&&e.type==='familyCostPlan')for(const stage of e.stages)rows.push({id:stage.expenseId,name:stage.name,kind:e.purpose,amount:stage.amount,startMonth:stage.startMonth,endMonth:stage.endMonth,originEventId:e.id});
 }
 return rows;
}
