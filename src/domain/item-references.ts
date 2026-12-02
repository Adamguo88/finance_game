import {getReferences,type Profile,type LifeEvent} from './model';
export interface ItemReference {key:string;ownerId:string;targetId:string;kind:'income'|'rent'|'asset';reason:string}
export function itemReferences(profile:Profile,events:LifeEvent[]):ItemReference[]{
 const refs:ItemReference[]=[];
 for(const e of events){
  if(e.type==='incomeChange'||e.type==='unemployment')refs.push({key:JSON.stringify(['income',e.id]),ownerId:e.id,targetId:e.incomeId,kind:'income',reason:`第 ${e.month} 月收入事件`});
  if(e.type==='rentChange')refs.push({key:JSON.stringify(['rent',e.id]),ownerId:e.id,targetId:e.expenseId,kind:'rent',reason:`第 ${e.month} 月調租事件`});
  if(e.type==='buyHouse')for(const id of e.stopExpenseIds)refs.push({key:JSON.stringify(['stop',e.id,id]),ownerId:e.id,targetId:id,kind:'rent',reason:`第 ${e.month} 月購屋停租`});
 }
 for(const l of profile.liabilities)if(l.securedAssetId!==null)refs.push({key:JSON.stringify(['secured',l.id]),ownerId:l.id,targetId:l.securedAssetId,kind:'asset',reason:`${l.name}的擔保資產`});
 return refs;
}
/** All broken references require an explicit replacement; validation happens atomically in the state manager. */
export function resolveItemReferences(original:Profile,profile:Profile,events:LifeEvent[],replacements:Record<string,string>){
 const ids=new Set([...profile.incomes,...profile.expenses,...profile.assets,...profile.liabilities].map(x=>x.id));
 const result={profile:structuredClone(profile),events:structuredClone(events)};
 for(const ref of itemReferences(original,events)){
  // A removed liability no longer needs its own collateral reference.
  if(ref.kind==='asset'&&!profile.liabilities.some(l=>l.id===ref.ownerId))continue;
  if(ids.has(ref.targetId))continue;
  const target=replacements[ref.key];
  if(!target)throw Error(`${ref.reason}仍引用已移除項目，請重新指定`);
  const valid=ref.kind==='income'?profile.incomes.some(x=>x.id===target):ref.kind==='rent'?profile.expenses.some(x=>x.id===target&&x.kind==='rent'):profile.assets.some(x=>x.id===target);
  if(!valid)throw Error(`${ref.reason}的替代項目無效`);
  if(ref.kind==='asset'){const l=result.profile.liabilities.find(x=>x.id===ref.ownerId)!;l.securedAssetId=target;}
  else {const e=result.events.find(x=>x.id===ref.ownerId)!;if('incomeId' in e)e.incomeId=target;else if('expenseId' in e)e.expenseId=target;else if(e.type==='buyHouse')e.stopExpenseIds=e.stopExpenseIds.map(x=>x===ref.targetId?target:x);}
 }
 return result;
}

/** Stable keys preserve the event/entity namespace even when both use the same opaque ID. */
export const referenceKey=(ref:import('./model').Reference)=>JSON.stringify([ref.ownerEventId,ref.ownerId,ref.targetKind,ref.targetId,ref.reason]);
/** Explicitly replace reference fields only; identities and unselected references are never guessed. */
export function reassignReferences(profile:Profile,events:LifeEvent[],replacements:Record<string,string>){
 const result={profile:structuredClone(profile),events:structuredClone(events)},refs=getReferences(profile,events),known=new Set(refs.map(referenceKey)),writes=new Map<string,string>();
 for(const key of Object.keys(replacements))if(!known.has(key))throw Error('引用清單已改變，請重新取得引用');
 for(const ref of refs){const key=referenceKey(ref);if(!Object.hasOwn(replacements,key))continue;const target=replacements[key];if(typeof target!=='string'||!target)throw Error('請明確指定替代引用');
  if(ref.ownerEventId===null){result.profile.liabilities.find(l=>l.id===ref.ownerId)!.securedAssetId=target;continue;}
  const e=result.events.find(e=>e.id===ref.ownerEventId)!;
  if(ref.reason==='purchase-collateral'||ref.reason==='refinance-collateral')throw Error('購買／再融資擔保由來源事件定義，請一併修改原事件');
  if(ref.reason==='borrowing-collateral'&&e.type==='borrow'){e.securedAssetId=target;continue;}
  if(ref.reason==='sale-settlement'&&e.type==='sellAsset'){e.settlements=e.settlements.map(x=>x.liabilityId===ref.targetId?{...x,liabilityId:target}:x);continue;}
  const field=ref.targetKind==='event'?'dependsOn':ref.reason==='stop-rent'||ref.reason==='stop-holding'?'stopExpenseIds':ref.targetKind==='member'?'memberId':ref.targetKind==='income'?'incomeId':ref.targetKind==='expense'?'expenseId':ref.targetKind==='asset'?'assetId':ref.targetKind==='liability'?'liabilityId':'planId';
  const write=JSON.stringify([e.id,field,field==='dependsOn'||field==='stopExpenseIds'?ref.targetId:null]),prior=writes.get(write);
  if(prior!==undefined&&prior!==target)throw Error('同一欄位的重新指定互相衝突');writes.set(write,target);
  if(field==='dependsOn')e.dependsOn=e.dependsOn.map(x=>x===ref.targetId?target:x);
  else if(field==='stopExpenseIds'&&(e.type==='buyHouse'||e.type==='sellAsset'))e.stopExpenseIds=e.stopExpenseIds.map(x=>x===ref.targetId?target:x);
  else Object.assign(e,{[field]:target});
 }
 return result;
}
