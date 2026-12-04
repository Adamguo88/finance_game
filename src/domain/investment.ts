import type {Profile,LifeEvent,Schedule} from './model';
export type AssumptionEvent=Extract<LifeEvent,{type:'investmentReturn'|'expenseInflation'|'assetGrowth'}>;
export const isAssumption=(e:LifeEvent):e is AssumptionEvent=>e.type==='investmentReturn'||e.type==='expenseInflation'||e.type==='assetGrowth';
interface Context{definitions:Map<string,{kind:string;subtype:string;start:number;end:number}>;effectiveEnd:(id:string)=>number}
/** Whole-candidate lifecycle validation, shared by current state and every history. */
export function validateAssumptions(profile:Profile,events:LifeEvent[],ctx:Context){
 const H=(90-profile.age)*12,byId=new Map(events.map(e=>[e.id,e])),ends=new Map<string,{month:number;eventId:string}>();
 for(const e of events)if(e.type==='assumptionEnd'){
  const source=byId.get(e.assumptionEventId);if(!source||!isAssumption(source))throw Error('假設終止目標不存在或類型不符');
  if(e.month<=source.month||e.month>=(source.endMonth??H+1)||ends.has(source.id))throw Error('假設終止期間無效或重複終止');
  ends.set(source.id,{month:e.month,eventId:e.id});
 }
 const periods=new Map<string,Array<{start:number;end:number}>>(),prices=new Set<string>(),rates=new Set<string>();
 function target(id:string,kind:string,month:number){const d=ctx.definitions.get(id);if(!d||d.kind!==kind||month<d.start||month>=ctx.effectiveEnd(id))throw Error('假設／投資目標不存在或已終止');return d;}
 function schedule(id:string):Schedule|null{
  const initial=profile.liabilities.find(x=>x.id===id);if(initial)return initial.schedule;
  for(const e of events){if((e.type==='buyHouse'||e.type==='buyVehicle')&&e.loan?.liabilityId===id)return e.loan;if(e.type==='borrow'&&e.liabilityId===id)return e.schedule;if(e.type==='refinance'&&e.newLoan.liabilityId===id)return e.newLoan;}
  return null;
 }
 for(const e of events){
  if(e.type==='investmentTransfer'){if(target(e.assetId,'asset',e.month).subtype!=='investment')throw Error('投入／贖回只能指定投資資產');}
  if(isAssumption(e)){
   const until=Math.min(e.endMonth??H+1,ends.get(e.id)?.month??Infinity);
   if((e.endMonth??H+1)<=e.month||(e.endMonth??H+1)>H+1)throw Error('假設原始期間無效');
   const ids=e.type==='expenseInflation'?e.expenseIds:[e.assetId];if(new Set(ids).size!==ids.length)throw Error('通膨目標重複');
   for(const id of ids){const d=target(id,e.type==='expenseInflation'?'expense':'asset',e.month);
    if(until>ctx.effectiveEnd(id))throw Error('假設期間超出來源，請明確處理引用');
    if(e.type!=='expenseInflation'&&(d.start>=e.month||(d.subtype==='investment')!==(e.type==='investmentReturn')))throw Error('資產報酬種類不符或新購同月不可重估');
    const key=JSON.stringify([e.type==='expenseInflation'?'expense':'asset',id]),spans=periods.get(key)??[];
    if(spans.some(x=>e.month<x.end&&until>x.start))throw Error('同來源假設期間重疊');spans.push({start:e.month,end:until});periods.set(key,spans);
   }
  }
  if(e.type==='assetRevalue'){
   const d=target(e.assetId,'asset',e.month),key=JSON.stringify([e.assetId,e.month]);
   if(d.subtype==='investment'||d.start>=e.month||prices.has(key))throw Error('資產重估類型、新購月份或重複設定無效');prices.add(key);
  }
  if(e.type==='loanRateChange'){
   const d=ctx.definitions.get(e.liabilityId),sc=schedule(e.liabilityId),key=JSON.stringify([e.liabilityId,e.month]);
   if(!d||d.kind!=='liability'||d.start>=e.month||e.month>ctx.effectiveEnd(e.liabilityId)||!sc||sc.rateMode!=='variable'||rates.has(key))throw Error('利率變更僅限既有可變貸款且同月不可重複');rates.add(key);
  }
 }
 for(const e of events)if(e.type==='assetRevalue'&&(periods.get(JSON.stringify(['asset',e.assetId]))??[]).some(x=>e.month>=x.start&&e.month<x.end))throw Error('單次價格與比例重估同月互斥');
 return ends;
}

/** Shared principal conversion for single and recurring input; posting/fees remain in the one engine. */
export function investmentMovement(value:bigint,amount:number,direction:'in'|'out'){
 const principal=BigInt(amount),sign=direction==='in'?1n:-1n;
 if(direction==='out'&&principal>value)throw Error('贖回超過當時投資持有值');
 return {value:value+sign*principal,cash:-sign*principal};
}
