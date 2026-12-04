import {orderEvents,type Snapshot} from '../domain/engine';
import type {LifeEvent,Scenario} from '../domain/model';
import {isForwardStep,type PlaybackFrame} from './motion';
export interface ArrivalView {scenario:Scenario;rows:readonly Snapshot[]}
export interface EventArrival {scenarioId:string;month:number;events:LifeEvent[];snapshot:Snapshot}
function atMonth(event:LifeEvent,snapshot:Snapshot){
 if(event.month===snapshot.month)return true;
 if((event.type==='recurringExpense'||event.type==='recurringInvestment')&&event.month<snapshot.month){const plan=snapshot.recurringPlans[event.planId];return !!plan&&plan.originEventId===event.id&&plan.monthAmount>0;}
 return false;
}
export function hasEventsAtMonth(month:number,views:readonly ArrivalView[]){if(!Number.isInteger(month)||month<0)throw Error('無效到達月份');return views.some(v=>{const snapshot=v.rows[month];return !!snapshot&&snapshot.month===month&&v.scenario.events.some(e=>atMonth(e,snapshot));});}
/** Read-only arrival projection. All financial values and flow order belong to the engine. */
export function eventArrivals(previous:PlaybackFrame|null,next:PlaybackFrame,views:readonly ArrivalView[]):EventArrival[]{
 if(!Number.isInteger(next.month)||next.month<0)throw Error('無效到達月份');
 if(!isForwardStep(previous,next))return [];
 return eventsAtMonth(next.month,views);
}
/** Explicit read-only review, including after a crisis takes precedence. */
export function eventsAtMonth(month:number,views:readonly ArrivalView[]):EventArrival[]{
 if(!Number.isInteger(month)||month<0)throw Error('無效到達月份');
 return views.flatMap(({scenario,rows})=>{
  const snapshot=rows[month];
  if(!snapshot||snapshot.month!==month)throw Error('到達月份缺少對應快照');
  const events=orderEvents(scenario.events).filter(e=>atMonth(e,snapshot));
  return events.length?[{scenarioId:scenario.id,month,events:structuredClone(events),snapshot:structuredClone(snapshot)}]:[];
 });
}
