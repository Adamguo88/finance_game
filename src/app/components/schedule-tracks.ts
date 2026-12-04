import {resolveState,type Scenario,type Snapshot,type Schedule} from '@/domain/model';
import type {ResolvedCycle} from '@/domain/cycle-schedule';

export interface CycleTrack {id:string;name:string;originEventId:string;createdMonth:number;kind:'支出'|'投入';amount:number;fee:number;schedule:ResolvedCycle}
export interface AgreementTrack {id:string;name:string;kind:'保障'|'貸款';originEventId:string|null;start:number;rawEnd:number;effectiveEnd:number}
/** Read-only projections of validated definitions and existing snapshots; no financial replay. */
export function scheduleTracks(s:Scenario,rows:readonly Snapshot[]){
 const state=resolveState(s.profile,s.events),horizon=(90-s.profile.age)*12;
 const cycles:CycleTrack[]=[...state.cycles].map(([id,{event,schedule}])=>({id,name:event.name,originEventId:event.id,createdMonth:event.month,kind:event.type==='recurringExpense'?'支出':'投入',amount:event.amount,fee:event.fee,schedule}));
 const agreements:AgreementTrack[]=s.events.filter(e=>e.type==='policyStart').map(e=>({id:e.policyId,name:e.name,kind:'保障',originEventId:e.id,start:e.month,rawEnd:e.endMonth??horizon+1,effectiveEnd:state.effectiveEnd(e.policyId)}));
 function loan(id:string,name:string,schedule:Schedule|null,originEventId:string|null){
  if(!schedule)return;
  const start=schedule.firstPaymentMonth,rawEnd=Math.min(horizon+1,start+schedule.termMonths);
  // A final regular payment belongs to its month. An explicit payoff/refinance ends regular payments before that month.
  const cleared=rows.find(r=>r.month>=start&&r.items.liabilities[id]?.value===0);
  const effectiveEnd=Math.max(start,Math.min(rawEnd,state.effectiveEnd(id),cleared?cleared.month+1:horizon+1));
  agreements.push({id,name,kind:'貸款',originEventId,start,rawEnd,effectiveEnd});
 }
 for(const l of s.profile.liabilities)loan(l.id,l.name,l.schedule,null);
 for(const e of s.events){
  if((e.type==='buyHouse'||e.type==='buyVehicle')&&e.loan)loan(e.loan.liabilityId,e.loan.name,e.loan,e.id);
  if(e.type==='borrow')loan(e.liabilityId,e.name,e.schedule,e.id);
  if(e.type==='refinance')loan(e.newLoan.liabilityId,e.newLoan.name,e.newLoan,e.id);
 }
 return {cycles,agreements};
}
export function cycleTotal(cycle:ResolvedCycle){return Math.floor((cycle.rawEnd-1-cycle.firstMonth)/cycle.intervalMonths)+1;}
export function cyclePage(cycle:ResolvedCycle,page:number){
 const total=cycleTotal(cycle),start=Math.max(0,Math.min(Math.max(0,Math.ceil(total/50)-1),Math.floor(page)))*50;
 return Array.from({length:Math.min(50,total-start)},(_,n)=>{const index=start+n,month=cycle.firstMonth+index*cycle.intervalMonths;return {index,month,cancelled:month>=cycle.effectiveEnd};});
}
/** Bucket only the visible dates. Dense overview groups disclose count and original ordinal range. */
export function visibleCycleMarkers(cycle:ResolvedCycle,from:number,to:number,cell:number){
 const first=Math.max(0,Math.ceil((from-cycle.firstMonth)/cycle.intervalMonths)),last=Math.min(cycleTotal(cycle)-1,Math.floor((to-cycle.firstMonth)/cycle.intervalMonths));
 const buckets:{firstIndex:number;lastIndex:number;month:number;count:number;cancelled:boolean}[]=[];
 for(let index=first;index<=last;index++){
  const month=cycle.firstMonth+index*cycle.intervalMonths,cancelled=month>=cycle.effectiveEnd,bucket=buckets.at(-1);
  if(bucket&&bucket.cancelled===cancelled&&(month-bucket.month)*cell<28){bucket.lastIndex=index;bucket.count++;}
  else buckets.push({firstIndex:index,lastIndex:index,month,count:1,cancelled});
 }
 return buckets;
}
