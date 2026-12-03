import {InvestmentEventSchema,type InvestmentEvent,type Scenario} from '@/domain/model';
import {isAssumption} from '@/domain/investment';
import {createFamilyEventDraft,sourceOptions} from './family-event-form';
import {transportOptions} from './transport-form';
import {orderedSelections,parsePercentPpm,eventNames} from './event-form';
import {parseMoney} from './input-money';
export const investmentEventTypes=['investmentStart','investmentTransfer','investmentReturn','expenseInflation','loanRateChange','assetRevalue','assetGrowth','assumptionEnd'] as const;
export function rateInput(ppm:number){const n=BigInt(ppm),abs=n<0n?-n:n;return `${n<0n?'-':''}${abs/10000n}.${String(abs%10000n).padStart(4,'0')}`;}
export function parseMonthlyRate(value:string){
 if(!/^-?\d{1,3}(?:\.\d{1,4})?$/.test(value))throw Error('月比例請輸入 −100% 至 100%，最多四位小數');
 const negative=value.startsWith('-'),[whole,fraction='']=value.replace(/^-/,'').split('.'),n=(BigInt(whole)*10000n+BigInt(fraction.padEnd(4,'0')))*(negative?-1n:1n);
 if(n< -1000000n||n>1000000n)throw Error('月比例不可超出 −100% 至 100%');return Number(n);
}
export function createInvestmentDraft(type:InvestmentEvent['type'],s:Scenario,current:number,id:()=>string):InvestmentEvent{
 const seed=createFamilyEventDraft('incomeEnd',s,current,id),base={id:seed.id,month:seed.month,sequence:seed.sequence,dependsOn:[]};
 switch(type){
 case 'investmentStart':return {...base,type,assetId:id(),name:''};
 case 'investmentTransfer':return {...base,type,assetId:'',direction:'' as 'in',amount:-1,fee:-1};
 case 'investmentReturn':case 'assetGrowth':return {...base,type,assetId:'',monthlyRatePpm:0,endMonth:null};
 case 'expenseInflation':return {...base,type,expenseIds:[],monthlyRatePpm:0,endMonth:null};
 case 'loanRateChange':return {...base,type,liabilityId:'',annualRatePpm:0};
 case 'assetRevalue':return {...base,type,assetId:'',value:-1};
 case 'assumptionEnd':return {...base,type,assumptionEventId:''};
 }
}
export function readInvestmentForm(initial:InvestmentEvent,d:FormData):InvestmentEvent{
 const text=(key:string)=>{const value=d.get(key);if(typeof value!=='string')throw Error('請明確填寫完整參數');return value;};
 const integer=(key:string)=>{const value=text(key);if(!/^\d{1,5}$/.test(value))throw Error('月份與順序請輸入完整整數');return Number(value);};
 const base={id:initial.id,type:initial.type,month:integer('month'),sequence:integer('sequence'),dependsOn:orderedSelections(d,'dependsOn',initial.dependsOn)};
 let next:unknown;
 switch(initial.type){
 case 'investmentStart':next={...base,assetId:initial.assetId,name:text('name')};break;
 case 'investmentTransfer':next={...base,assetId:text('assetId'),direction:text('direction'),amount:parseMoney(text('amount')),fee:parseMoney(text('fee'))};break;
 case 'investmentReturn':case 'assetGrowth':next={...base,assetId:text('assetId'),monthlyRatePpm:parseMonthlyRate(text('monthlyRate')),endMonth:text('endMonth')===''?null:integer('endMonth')};break;
 case 'expenseInflation':next={...base,expenseIds:orderedSelections(d,'expenseIds',initial.expenseIds),monthlyRatePpm:parseMonthlyRate(text('monthlyRate')),endMonth:text('endMonth')===''?null:integer('endMonth')};break;
 case 'loanRateChange':next={...base,liabilityId:text('liabilityId'),annualRatePpm:parsePercentPpm(text('annualRate'))};break;
 case 'assetRevalue':next={...base,assetId:text('assetId'),value:parseMoney(text('value'))};break;
 case 'assumptionEnd':next={...base,assumptionEventId:text('assumptionEventId')};break;
 }
 return InvestmentEventSchema.parse(next);
}
/** Definitions include future sources; only the shared domain decides whole-candidate validity. */
export function investmentOptions(s:Scenario){
 const transport=transportOptions(s),assets=[...transport.assets,...s.events.filter(e=>e.type==='investmentStart').map(e=>({id:e.assetId,name:e.name,kind:'investment',startMonth:e.month}))],expenses=sourceOptions(s,'expense');
 const loans=transport.loans.filter(x=>{const initial=s.profile.liabilities.find(l=>l.id===x.id);if(initial)return initial.schedule?.rateMode==='variable';return s.events.some(e=>(e.type==='buyHouse'||e.type==='buyVehicle')&&e.loan?.liabilityId===x.id&&e.loan.rateMode==='variable'||e.type==='borrow'&&e.liabilityId===x.id&&e.schedule.rateMode==='variable'||e.type==='refinance'&&e.newLoan.liabilityId===x.id&&e.newLoan.rateMode==='variable');});
 const names=new Map([...assets,...expenses,...transport.loans].map(x=>[x.id,x.name])),assumptions=s.events.filter(isAssumption);
 for(const e of assumptions)names.set(e.id,`${eventNames[e.type]} · ${(e.type==='expenseInflation'?e.expenseIds:[e.assetId]).map(id=>names.get(id)??id).join('、')} · 第${e.month}月`);
 return {assets,expenses,loans,assumptions,names};
}
