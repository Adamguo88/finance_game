import {RecurringEventSchema,type LifeEvent,type Scenario} from '@/domain/model';
import {createFamilyEventDraft,sourceOptions} from './family-event-form';
import {sourceNames} from './source-names';
import {investmentOptions} from './investment-form';
import {orderedSelections} from './event-form';
import {parseMoney} from './input-money';
export const recurringEventTypes=['recurringExpense','recurringInvestment','recurringEnd'] as const;
export type RecurringEvent=Extract<LifeEvent,{type:typeof recurringEventTypes[number]}>;
export function isRecurringEvent(e:LifeEvent):e is RecurringEvent{return (recurringEventTypes as readonly string[]).includes(e.type);}
export function createRecurringDraft(type:RecurringEvent['type'],s:Scenario,current:number,id:()=>string):RecurringEvent{
 const seed=createFamilyEventDraft('memberEnd',s,current,id),base={id:seed.id,type,month:seed.month,sequence:seed.sequence,dependsOn:[]};
 if(type==='recurringEnd')return {...base,type,planId:''};
 const plan={...base,planId:id(),name:'',amount:-1,fee:-1,schedule:{firstMonth:-1,intervalMonths:-1,endMonth:null}};
 return type==='recurringExpense'?{...plan,type,flowId:id(),memberId:''}:{...plan,type,assetId:''};
}
export function recurringOptions(s:Scenario){const investment=investmentOptions(s),members=sourceOptions(s,'member'),plans=s.events.filter((e):e is Extract<LifeEvent,{type:'recurringExpense'|'recurringInvestment'}>=>e.type==='recurringExpense'||e.type==='recurringInvestment'),names=sourceNames(s);for(const m of members)names.set(m.id,m.name);for(const e of plans){names.set(e.planId,e.name);if(e.type==='recurringExpense')names.set(e.flowId,e.name);}return {assets:investment.assets.filter(x=>x.kind==='investment'),members,plans,names};}
export function readRecurringForm(initial:RecurringEvent,d:FormData):RecurringEvent{
 const text=(key:string)=>{const value=d.get(key);if(typeof value!=='string')throw Error('請明確填寫完整週期參數');return value;},integer=(key:string)=>{const value=text(key);if(!/^\d{1,5}$/.test(value))throw Error('月份、間隔與順序請輸入完整整數');return Number(value);};
 const base={id:initial.id,type:initial.type,month:integer('month'),sequence:integer('sequence'),dependsOn:orderedSelections(d,'dependsOn',initial.dependsOn)};
 if(initial.type==='recurringEnd')return RecurringEventSchema.parse({...base,planId:text('planId')});
 const mode=text('endMode');if(!['model','month'].includes(mode))throw Error('請明確選擇週期終點');
 const schedule={firstMonth:integer('firstMonth'),intervalMonths:integer('intervalMonths'),endMonth:mode==='model'?null:integer('endMonth')},plan={...base,planId:initial.planId,name:text('name'),amount:parseMoney(text('amount')),fee:parseMoney(text('fee')),schedule};
 if(initial.type==='recurringInvestment')return RecurringEventSchema.parse({...plan,assetId:text('assetId')});
 const raw=text('memberId');if(raw!=='none'&&(!raw.startsWith('member:')||raw.length<=7))throw Error('請明確選擇成員或不綁定');
 return RecurringEventSchema.parse({...plan,flowId:initial.flowId,memberId:raw==='none'?null:raw.slice(7)});
}
/** Pure UI candidate construction; the one manager/session validates the complete result. */
export function recurringCandidate(s:Scenario,event:RecurringEvent,isNew:boolean,removing:boolean,d:FormData,endId:string){
 if(removing)return s.events.filter(e=>e.id!==event.id);
 const next=readRecurringForm(event,d),events=isNew?[...s.events,next]:s.events.map(e=>e.id===event.id?next:e);
 if(isNew&&next.type!=='recurringEnd'){
  const stop=d.get('stopPlanId');if(stop!==null&&stop!=='none'){
   if(typeof stop!=='string'||!stop.startsWith('plan:')||stop.length<=5)throw Error('請明確選擇替代的舊計畫');
   const used=new Set(events.filter(e=>e.month===next.month).map(e=>e.sequence));let sequence=0;while(used.has(sequence))sequence++;
   events.push({id:endId,type:'recurringEnd',month:next.month,sequence,dependsOn:[],planId:stop.slice(5)});
  }
 }
 return events;
}
