import {EventSchema,type CareerEvent,type Scenario} from '@/domain/model';
import {createFamilyEventDraft} from './family-event-form';
import {orderedSelections} from './event-form';
import {parseMoney} from './input-money';
export const careerEventTypes=['retirement','reemployment'] as const;
export const careerStatusNames={unspecified:'尚未安排退休',retired:'退休生活',reemployed:'再就業'};
export function createCareerDraft(type:CareerEvent['type'],s:Scenario,current:number,id:()=>string):CareerEvent{
 const seed=createFamilyEventDraft('incomeEnd',s,current,id);
 return {id:seed.id,month:seed.month,sequence:seed.sequence,dependsOn:[],type,name:'',stopIncomeIds:[],startIncomes:[],budgetChanges:[]};
}
/** Row identities come from the editor, not a JSON field; all values still pass the one domain schema. */
export function readCareerForm(initial:CareerEvent,data:FormData,incomeIds:string[],budgetIds:string[]):CareerEvent{
 const text=(key:string)=>{const x=data.get(key);if(typeof x!=='string')throw Error('請明確填寫完整參數');return x;};
 const integer=(key:string)=>{const x=text(key);if(!/^\d{1,5}$/.test(x))throw Error('月份與順序請輸入完整整數');return Number(x);};
 return EventSchema.parse({id:initial.id,type:initial.type,name:text('name'),month:integer('month'),sequence:integer('sequence'),dependsOn:orderedSelections(data,'dependsOn',initial.dependsOn),stopIncomeIds:orderedSelections(data,'stopIncomeIds',initial.stopIncomeIds),startIncomes:incomeIds.map(id=>({id,name:text('incomeName.'+id),kind:text('incomeKind.'+id),amount:parseMoney(text('incomeAmount.'+id)),endMonth:text('incomeEnd.'+id)===''?null:integer('incomeEnd.'+id)})),budgetChanges:budgetIds.map(id=>({expenseId:text('budgetTarget.'+id),amount:parseMoney(text('budgetAmount.'+id))}))}) as CareerEvent;
}
