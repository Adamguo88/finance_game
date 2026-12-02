import {EventSchema,type LifeEvent,type Scenario} from '@/domain/model';
import {createFamilyEventDraft} from './family-event-form';
import {centsInput} from './event-form';
import {parseMoney} from './input-money';
export const planEventTypes=['familyCostPlan','familyPlanEnd'] as const;
export type PlanCard=Extract<LifeEvent,{type:typeof planEventTypes[number]}>;
export function isPlanCard(e:LifeEvent):e is PlanCard{return (planEventTypes as readonly string[]).includes(e.type);}
export interface PlanRows{stages:{id:string;name:string;startMonth:string;endMonth:string;amount:string}[];oneOffs:{id:string;name:string;month:string;amount:string}[]}
export function createPlanDraft(type:PlanCard['type'],s:Scenario,current:number,id:()=>string):PlanCard{
 const seed=createFamilyEventDraft('memberEnd',s,current,id),base={id:seed.id,month:seed.month,sequence:seed.sequence,dependsOn:seed.dependsOn};
 return type==='familyPlanEnd'?{...base,type,planId:''}:{...base,type,planId:id(),name:'',memberId:'',purpose:'' as 'education',stages:[],oneOffs:[]};
}
export function planRows(e:PlanCard):PlanRows{return e.type==='familyPlanEnd'?{stages:[],oneOffs:[]}:{stages:e.stages.map(x=>({id:x.expenseId,name:x.name,startMonth:String(x.startMonth),endMonth:x.endMonth===null?'':String(x.endMonth),amount:centsInput(x.amount)})),oneOffs:e.oneOffs.map(x=>({id:x.flowId,name:x.name,month:String(x.month),amount:centsInput(x.amount)}))};}
export function readPlanForm(initial:PlanCard,d:FormData,rows:PlanRows):PlanCard{
 const text=(k:string)=>{const v=d.get(k);if(typeof v!=='string')throw Error('請填寫完整計畫參數');return v;},integer=(raw:string)=>{if(!/^\d{1,5}$/.test(raw))throw Error('月份與順序請輸入完整整數');return Number(raw);};
 const base={id:initial.id,month:integer(text('month')),sequence:integer(text('sequence')),dependsOn:d.getAll('dependsOn').map(x=>{if(typeof x!=='string')throw Error('事件關聯格式無效');return x;})};
 if(initial.type==='familyPlanEnd')return EventSchema.parse({...base,type:initial.type,planId:text('planId')}) as PlanCard;
 if(rows.stages.length>20||rows.oneOffs.length>20)throw Error('每份計畫最多20段費用與20筆一次成本');
 return EventSchema.parse({...base,type:initial.type,planId:initial.planId,name:text('name'),memberId:text('memberId'),purpose:text('purpose'),stages:rows.stages.map(x=>({expenseId:x.id,name:x.name,startMonth:integer(x.startMonth),endMonth:x.endMonth===''?null:integer(x.endMonth),amount:parseMoney(x.amount)})),oneOffs:rows.oneOffs.map(x=>({flowId:x.id,name:x.name,month:integer(x.month),amount:parseMoney(x.amount)}))}) as PlanCard;
}
