import {EventSchema,type InsuranceEvent,type Scenario} from '@/domain/model';
import {createFamilyEventDraft} from './family-event-form';
import {orderedSelections} from './event-form';
import {parseMoney} from './input-money';
export const insuranceEventTypes=['policyStart','policyEnd','medicalLoss','claimPayment'] as const;
export const lossKindNames={medical:'醫療',accident:'意外'};
export const approvalReasons={covered:'依明確保障核定',uninsured:'明確無保障','excluded-kind':'保障不涵蓋此類型'};
export function createInsuranceDraft(type:InsuranceEvent['type'],s:Scenario,current:number,id:()=>string):InsuranceEvent{
 const seed=createFamilyEventDraft('incomeEnd',s,current,id),base={id:seed.id,month:seed.month,sequence:seed.sequence,dependsOn:[]};
 if(type==='policyStart')return {...base,type,policyId:id(),name:'',endMonth:null,coveredKinds:[],deductible:-1,shareBps:-1,cap:-1,premium:{expenseId:id(),name:'',amount:-1}};
 if(type==='policyEnd')return {...base,type,policyId:''};
 if(type==='medicalLoss')return {...base,type,lossId:id(),name:'',kind:'' as 'medical',amount:-1,excluded:-1,policyId:''};
 return {...base,type,flowId:id(),name:'',lossId:'',amount:-1};
}
export function readInsuranceForm(initial:InsuranceEvent,d:FormData):InsuranceEvent{
 const text=(k:string)=>{const x=d.get(k);if(typeof x!=='string')throw Error('請明確填寫完整參數');return x;};
 const integer=(k:string)=>{const x=text(k);if(!/^\d{1,5}$/.test(x))throw Error('月份與順序請輸入完整整數');return Number(x);};
 const money=(k:string)=>parseMoney(text(k)),base={id:initial.id,type:initial.type,month:integer('month'),sequence:integer('sequence'),dependsOn:orderedSelections(d,'dependsOn',initial.dependsOn)};
 let candidate:unknown;
 if(initial.type==='policyStart'){
  const percent=text('share');if(!/^\d{1,3}(\.\d{1,2})?$/.test(percent))throw Error('分攤率請明填0–100%，最多兩位小數');const [whole,fraction='']=percent.split('.'),shareBps=Number(whole)*100+Number(fraction.padEnd(2,'0'));
  candidate={...base,policyId:initial.policyId,name:text('name'),endMonth:text('endMonth')===''?null:integer('endMonth'),coveredKinds:orderedSelections(d,'coveredKinds',initial.coveredKinds),deductible:money('deductible'),shareBps,cap:money('cap'),premium:{expenseId:initial.premium.expenseId,name:text('premiumName'),amount:money('premium')}};
 }else if(initial.type==='policyEnd')candidate={...base,policyId:text('policyId')};
 else if(initial.type==='medicalLoss'){const key=text('policyId');if(key==='')throw Error('請明選保障或無保障');candidate={...base,lossId:initial.lossId,name:text('name'),kind:text('kind'),amount:money('amount'),excluded:money('excluded'),policyId:key==='none'?null:key.startsWith('policy:')?key.slice(7):(()=>{throw Error('請明選有效保障');})()};}
 else candidate={...base,flowId:initial.flowId,name:text('name'),lossId:text('lossId'),amount:money('amount')};
 return EventSchema.parse(candidate) as InsuranceEvent;
}
export function insuranceOptions(s:Scenario){const policies=s.events.filter(e=>e.type==='policyStart'),losses=s.events.filter(e=>e.type==='medicalLoss'),names=new Map<string,string>();for(const e of policies){names.set(e.policyId,e.name);names.set(e.premium.expenseId,e.premium.name);}for(const e of losses)names.set(e.lossId,e.name);for(const e of s.events)if(e.type==='claimPayment')names.set(e.flowId,e.name);return {policies,losses,names};}
