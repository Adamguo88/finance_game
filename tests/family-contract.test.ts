import {readFileSync} from 'node:fs';
import {describe,it,expect} from 'vitest';
// Independent contract arithmetic only. This does NOT register or implement engine4/schema6.
// Production V4 must later consume these fixed expected values through its own adapter.
interface Period{id:string;start:number;end:number|null}
interface AmountPeriod extends Period{amount:number}
interface Once{id:string;month:number;amount:number;direction:'income'|'expense';memberId:string|null}
interface Plan{id:string;memberId:string;start:number;stop:number|null;stages:AmountPeriod[];oneOffs:Once[]}
interface Input{horizon:number;openingCash:number;members:Period[];plans:Plan[];oneOffs:Once[];incomes:AmountPeriod[]}
interface Result{activeMembers:string[][];income:number[];expenses:number[];cashFlow:number[];cash:number[];debt:number}
const fixtures=JSON.parse(readFileSync(new URL('../docs/fixtures/family-education-reference.json',import.meta.url),'utf8')) as {contractVersion:number;status:string;moneyUnit:string;cases:{id:string;inputs:Input;expected:Result}[]};
function reference(p:Input):Result{
 const H=p.horizon;if(!Number.isInteger(H)||H<1||H>864)throw Error('horizon');
 const safe=(n:bigint)=>{if(n>BigInt(Number.MAX_SAFE_INTEGER)||n< -BigInt(Number.MAX_SAFE_INTEGER))throw Error('overflow');return Number(n);};
 const amount=(n:number)=>{if(!Number.isSafeInteger(n)||n<0||n>1000000000000)throw Error('money');return BigInt(n);};
 const period=(x:Period)=>{if(!Number.isInteger(x.start)||x.start<0||x.start>H||x.end!==null&&(!Number.isInteger(x.end)||x.end<=x.start||x.end>H+1))throw Error('period');};
 const active=(x:Period,m:number)=>m>=x.start&&(x.end===null||m<x.end);
 const ids=new Set<string>();function define(id:string){if(!id||ids.has(id))throw Error('duplicate id');ids.add(id);}
 for(const x of p.members){define(x.id);period(x);}
 for(const x of p.incomes){define(x.id);period(x);amount(x.amount);}
 function member(id:string,m:number){const x=p.members.find(x=>x.id===id);if(!x||!active(x,m))throw Error('inactive member');}
 function once(x:Once,min=1){define(x.id);amount(x.amount);if(!Number.isInteger(x.month)||x.month<min||x.month>H)throw Error('once month');if(x.direction!=='income'&&x.direction!=='expense')throw Error('direction');}
 for(const x of p.oneOffs){once(x);if(x.memberId!==null)member(x.memberId,x.month);}
 for(const plan of p.plans){
  define(plan.id);if(!Number.isInteger(plan.start)||plan.start<1||plan.start>H||plan.stop!==null&&(!Number.isInteger(plan.stop)||plan.stop<=plan.start||plan.stop>H))throw Error('plan period');member(plan.memberId,plan.start);
  if(plan.stages.length>20||plan.oneOffs.length>20||plan.stages.length+plan.oneOffs.length===0)throw Error('plan capacity');
  for(const x of plan.stages){define(x.id);period(x);amount(x.amount);if(x.start<plan.start)throw Error('stage before plan');}
  const sorted=[...plan.stages].sort((a,b)=>a.start-b.start);for(let i=1;i<sorted.length;i++)if((sorted[i-1].end??H+1)>sorted[i].start)throw Error('overlap');
  for(const x of plan.oneOffs){once(x,plan.start);if(x.direction!=='expense')throw Error('plan income');}
  for(let m=plan.start;m<=H;m++)if(plan.stop===null||m<plan.stop){if(plan.stages.some(x=>active(x,m))||plan.oneOffs.some(x=>x.month===m))member(plan.memberId,m);}
 }
 let cash=amount(p.openingCash);const result:Result={activeMembers:[],income:[],expenses:[],cashFlow:[],cash:[],debt:0};
 for(let m=1;m<=H;m++){
  let income=0n,expense=0n;
  for(const x of p.incomes)if(active(x,m))income+=amount(x.amount);
  for(const x of p.oneOffs)if(x.month===m){if(x.direction==='income')income+=amount(x.amount);else expense+=amount(x.amount);}
  for(const plan of p.plans)if(m>=plan.start&&(plan.stop===null||m<plan.stop)){
   for(const x of plan.stages)if(active(x,m))expense+=amount(x.amount);
   for(const x of plan.oneOffs)if(x.month===m)expense+=amount(x.amount);
  }
  const flow=income-expense;cash+=flow;result.activeMembers.push(p.members.filter(x=>active(x,m)).map(x=>x.id));result.income.push(safe(income));result.expenses.push(safe(expense));result.cashFlow.push(safe(flow));result.cash.push(safe(cash));
 }
 return result;
}
describe('family/education contract references, not production V4',()=>{
 it.each(fixtures.cases)('$id',c=>expect(reference(c.inputs)).toEqual(c.expected));
 it('keeps reference-only status and unique example identities',()=>{expect(fixtures.contractVersion).toBe(1);expect(fixtures.status).toBe('reference-only-not-implemented');expect(fixtures.moneyUnit).toBe('TWD-cent');expect(new Set(fixtures.cases.map(x=>x.id)).size).toBe(8);});
 const source=()=>structuredClone(fixtures.cases[2].inputs);
 it.each([['fractional money',(p:Input)=>{p.plans[0].stages[0].amount=0.1;},'money'],['negative money',(p:Input)=>{p.plans[0].stages[0].amount=-1;},'money'],['over-cap money',(p:Input)=>{p.openingCash=1000000000001;},'money'],['empty period',(p:Input)=>{p.plans[0].stages[0].end=3;},'period'],['beyond horizon',(p:Input)=>{p.members[0].end=8;},'period'],['overlap',(p:Input)=>{p.plans[0].stages.push({id:'second',start:4,end:6,amount:1});},'overlap'],['member ends before fee',(p:Input)=>{p.members[0].end=5;},'inactive member'],['missing member',(p:Input)=>{p.plans[0].memberId='missing';},'inactive member'],['duplicate ID',(p:Input)=>{p.plans[0].stages[0].id='m';},'duplicate id'],['once before plan',(p:Input)=>{p.plans[0].oneOffs[0].month=2;},'once month'],['same-month start/end',(p:Input)=>{p.plans[0].stop=3;},'plan period']] as const)('rejects %s before accepting a reference plan',(_name,change,error)=>{const p=source();change(p);expect(()=>reference(p)).toThrow(error);});
 it('rejects cost at the member exclusive endpoint unless the plan is explicitly ended',()=>{const p=source();p.plans[0].oneOffs[0].month=6;expect(()=>reference(p)).toThrow('inactive member');p.plans[0].stop=6;expect(reference(p).expenses[5]).toBe(0);});
 it('preserves the #27 golden costs and member boundary rather than replacing their expected values',()=>{const legacy=JSON.parse(readFileSync(new URL('../docs/fixtures/pc-event-contract.json',import.meta.url),'utf8')) as {cases:{id:string;expected:Record<string,unknown>}[]};expect(fixtures.cases[2].expected.expenses).toEqual(legacy.cases.find(x=>x.id==='dependent-education-period')!.expected.expenses);expect(fixtures.cases[0].expected.activeMembers.map(x=>x.length>0)).toEqual(legacy.cases.find(x=>x.id==='member-no-inferred-cost')!.expected.active);});
});
