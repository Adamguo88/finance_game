import type {Profile,LifeEvent} from './model';
/** Inherited collateral is derived from the original input graph, never guessed by names. */
export function transportCollateral(profile:Profile,events:readonly LifeEvent[]){
 const collateral=new Map<string,string|null>(profile.liabilities.map(l=>[l.id,l.securedAssetId]));
 for(const e of events){if((e.type==='buyHouse'||e.type==='buyVehicle')&&e.loan)collateral.set(e.loan.liabilityId,e.assetId);if(e.type==='borrow')collateral.set(e.liabilityId,e.securedAssetId);}
 let pending=events.filter(e=>e.type==='refinance');
 while(pending.length){const next= pending.filter(e=>{if(!collateral.has(e.liabilityId))return true;collateral.set(e.newLoan.liabilityId,collateral.get(e.liabilityId)!);return false;});if(next.length===pending.length)break;pending=next;}
 return collateral;
}
interface Definition{kind:string;subtype:string;start:number;end:number}
interface Context{definitions:Map<string,Definition>;ends:Map<string,{month:number;eventId:string}>;effectiveEnd:(key:string)=>number;target:(key:string,kind:'asset'|'expense'|'liability',at:number,subtype?:string)=>Definition}
/** Structural checks only. Outstanding balances and payoff amounts require the production simulation. */
export function validateTransportState(profile:Profile,events:LifeEvent[],ctx:Context){
 const collateral=transportCollateral(profile,events),operations=new Set<string>();
 function disposition(id:string,e:LifeEvent){const d=ctx.definitions.get(id);if(!d||d.kind!=='liability'||e.month<=d.start||e.month>=d.end)throw Error('貸款尚未生效、已終止或不可同月借入與處分');const ended=ctx.ends.get(id);if(ended&&ended.eventId!==e.id&&ended.month<=e.month)throw Error('貸款已結清或同月處分衝突');const key=JSON.stringify([id,e.month]);if(operations.has(key))throw Error('同筆貸款同月處分互斥');operations.add(key);if(profile.liabilities.some(l=>l.id===id&&l.openingBalance===0))throw Error('零餘額負債不可處分');return d;}
 for(const e of events){
  if(e.type==='borrow'&&e.securedAssetId!==null)ctx.target(e.securedAssetId,'asset',e.month);
  if(e.type==='sellAsset'){
   if(new Set(e.settlements.map(x=>x.liabilityId)).size!==e.settlements.length||new Set(e.stopExpenseIds).size!==e.stopExpenseIds.length)throw Error('出售結清或停止持有費目標重複');
   for(const x of e.settlements){disposition(x.liabilityId,e);if(collateral.get(x.liabilityId)!==e.assetId)throw Error('出售結清目標不是此資產的擔保負債');}
  }
  if(e.type==='loanPayoff'||e.type==='refinance'||e.type==='loanPrepay'){
   const d=disposition(e.liabilityId,e);
   if(e.type==='loanPrepay'&&((d.subtype==='static')!==(e.mode==='balanceOnly')))throw Error('提前還款模式與負債種類不符');
   if(e.type==='refinance'){if(!collateral.has(e.newLoan.liabilityId))throw Error('再融資來源擔保關係未解析');const asset=collateral.get(e.newLoan.liabilityId);if(asset!==null&&asset!==undefined)ctx.target(asset,'asset',e.month);}
  }
 }
 return {collateral};
}
/** Caller supplies actual balances at the sale point, after prior actions; scheduled/natural payoff is never guessed. */
export function validateSaleSettlements(event:Extract<LifeEvent,{type:'sellAsset'}>,collateral:ReadonlyMap<string,string|null>,outstanding:ReadonlyMap<string,bigint>){
 const expected=new Set([...outstanding].filter(([id,balance])=>balance>0n&&collateral.get(id)===event.assetId).map(([id])=>id)),selected=event.settlements.map(x=>x.liabilityId);
 if(new Set(selected).size!==selected.length||selected.length!==expected.size||selected.some(id=>!expected.has(id)))throw Error('出售須明確結清此資產全部仍有餘額的擔保負債，不可包含零餘額或無關負債');
}
