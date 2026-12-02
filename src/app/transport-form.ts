import {EventSchema,type Scenario,type TransportEvent} from '@/domain/model';
import {transportCollateral} from '@/domain/transport';
import {createFamilyEventDraft,sourceOptions} from './family-event-form';
import {parsePercentPpm,orderedSelections} from './event-form';
import {parseMoney} from './input-money';
export const transportEventTypes=['buyVehicle','sellAsset','borrow','loanPayoff','loanPrepay','refinance'] as const;
export function createTransportDraft(type:TransportEvent['type'],s:Scenario,month:number,id:()=>string):TransportEvent{
 const seed=createFamilyEventDraft('memberEnd',s,month,id);if(type==='refinance'&&seed.month>=(90-s.profile.age)*12)throw Error('再融資需要下一付款月，請選擇較早月份');const base={id:seed.id,month:seed.month,sequence:seed.sequence,dependsOn:seed.dependsOn};
 const schedule={annualRatePpm:0,rateMode:'' as 'fixed',firstPaymentMonth:base.month,termMonths:12};
 switch(type){case 'buyVehicle':return {...base,type,assetId:id(),name:'',price:0,downPayment:0,fee:0,loan:null,holdingExpense:null};case 'sellAsset':return {...base,type,assetId:'',price:0,fee:0,settlements:[],stopExpenseIds:[]};case 'borrow':return {...base,type,liabilityId:id(),name:'',principal:0,securedAssetId:null,schedule};case 'loanPayoff':return {...base,type,liabilityId:'',fee:0};case 'loanPrepay':return {...base,type,liabilityId:'',principal:0,fee:0,mode:'' as 'keepPayment'};case 'refinance':return {...base,type,liabilityId:'',fee:0,newLoan:{...schedule,liabilityId:id(),name:'',principal:0,firstPaymentMonth:base.month+1}};}
}
export function readTransportForm(initial:TransportEvent,d:FormData,extra:{loanId:string;holdingId:string}):TransportEvent{
 const text=(k:string)=>{const v=d.get(k);if(typeof v!=='string')throw Error('請填寫完整交通／貸款參數');return v;},integer=(k:string)=>{const v=text(k);if(!/^\d{1,5}$/.test(v))throw Error('月份、期數與順序請輸入完整整數');return Number(v);},multiple=(k:string)=>orderedSelections(d,k,k==='dependsOn'?initial.dependsOn:initial.type==='sellAsset'&&k==='settlements'?initial.settlements.map(x=>x.liabilityId):initial.type==='sellAsset'&&k==='stopExpenseIds'?initial.stopExpenseIds:[]);
 const base={id:initial.id,month:integer('month'),sequence:integer('sequence'),dependsOn:multiple('dependsOn')},amount=(k:string)=>parseMoney(text(k)),schedule=()=>({annualRatePpm:parsePercentPpm(text('annualRate')),rateMode:text('rateMode'),firstPaymentMonth:integer('firstPaymentMonth'),termMonths:integer('termMonths')});let candidate:unknown;
 switch(initial.type){
 case 'buyVehicle':candidate={...base,type:initial.type,assetId:initial.assetId,name:text('name'),price:amount('price'),downPayment:amount('downPayment'),fee:amount('fee'),loan:d.has('loanEnabled')?{...schedule(),liabilityId:initial.loan?.liabilityId??extra.loanId,name:text('loanName')}:null,holdingExpense:d.has('holdingEnabled')?{expenseId:initial.holdingExpense?.expenseId??extra.holdingId,name:text('holdingName'),amount:amount('holdingAmount'),endMonth:text('endMonth')===''?null:integer('endMonth')}:null};break;
 case 'sellAsset':candidate={...base,type:initial.type,assetId:text('assetId'),price:amount('price'),fee:amount('fee'),settlements:multiple('settlements').map(liabilityId=>({liabilityId,fee:amount('settlementFee.'+liabilityId)})),stopExpenseIds:multiple('stopExpenseIds')};break;
 case 'borrow':candidate={...base,type:initial.type,liabilityId:initial.liabilityId,name:text('name'),principal:amount('principal'),securedAssetId:text('securedAssetId')||null,schedule:schedule()};break;
 case 'loanPayoff':candidate={...base,type:initial.type,liabilityId:text('target'),fee:amount('fee')};break;
 case 'loanPrepay':candidate={...base,type:initial.type,liabilityId:text('target'),principal:amount('principal'),fee:amount('fee'),mode:text('mode')};break;
 case 'refinance':candidate={...base,type:initial.type,liabilityId:text('target'),fee:amount('fee'),newLoan:{...schedule(),liabilityId:initial.newLoan.liabilityId,name:text('name'),principal:amount('principal')}};break;
 }
 return EventSchema.parse(candidate) as TransportEvent;
}
export function transportOptions(s:Scenario){
 const collateral=transportCollateral(s.profile,s.events),assets=s.profile.assets.map(x=>({id:x.id,name:x.name,kind:x.kind,startMonth:0})),loans=s.profile.liabilities.map(x=>({id:x.id,name:x.name,kind:x.kind,startMonth:0,securedAssetId:x.securedAssetId}));
 for(const e of s.events){if(e.type==='buyHouse'||e.type==='buyVehicle'){assets.push({id:e.assetId,name:e.name,kind:e.type==='buyHouse'?'property':'vehicle',startMonth:e.month});if(e.loan)loans.push({id:e.loan.liabilityId,name:e.loan.name,kind:'amortizing',startMonth:e.month,securedAssetId:e.assetId});}if(e.type==='borrow')loans.push({id:e.liabilityId,name:e.name,kind:'amortizing',startMonth:e.month,securedAssetId:e.securedAssetId});if(e.type==='refinance')loans.push({id:e.newLoan.liabilityId,name:e.newLoan.name,kind:'amortizing',startMonth:e.month,securedAssetId:collateral.get(e.newLoan.liabilityId)??null});}
 const holding=sourceOptions(s,'expense').filter(x=>x.kind==='holding'),names=new Map([...assets,...loans,...holding].map(x=>[x.id,x.name]));
 return {assets,loans,holding,names};
}
