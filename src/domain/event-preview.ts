import {parseProject} from './project';
import {changeState,type StateUpdate,type ScenarioBasis} from './scenarios';
import {simulate} from './engine';
import {resolveState,type LifeEvent,type Scenario} from './model';
import {resolveCycleSchedule} from './cycle-schedule';
export const eventImpactFields=['cash','assets','debt','netWorth','income','expenses','payment','interest','cashFlow'] as const;
type Field=typeof eventImpactFields[number];
export interface EventImpactMonth {month:number;before:Record<Field,number>;after:Record<Field,number>;delta:Record<Field,string>}
/** Sealed full-workspace preview; confirmation never writes storage or mutates its source. */
export function createEventEditSession(input:unknown,basis:ScenarioBasis,events:LifeEvent[]){
 return createStateEditSession(input,basis,{events});
}
export function createStateEditSession(input:unknown,basis:ScenarioBasis,update:StateUpdate){
 const source=parseProject(input),signature=JSON.stringify(source),candidate=changeState(source,basis,update);
 const old=source.scenarios.find(s=>s.id===basis.scenarioId) as Scenario,next=candidate.scenarios.find(s=>s.id===basis.scenarioId) as Scenario;
 const before=simulate(old),after=simulate(next);
 const months:EventImpactMonth[]=before.slice(0,Math.min(before.length,after.length)).map((row,i)=>({month:row.month,before:Object.fromEntries(eventImpactFields.map(f=>[f,row[f]])) as Record<Field,number>,after:Object.fromEntries(eventImpactFields.map(f=>[f,after[i][f]])) as Record<Field,number>,delta:Object.fromEntries(eventImpactFields.map(f=>[f,(BigInt(after[i][f])-BigInt(row[f])).toString()])) as Record<Field,string>}));
 const fullPeriod=Array.from({length:Math.max(before.length,after.length)},(_,month)=>({month,before:before[month]?{cash:before[month].cash,netWorth:before[month].netWorth}:null,after:after[month]?{cash:after[month].cash,netWorth:after[month].netWorth}:null}));
 const investmentState=(s:typeof before[number]|undefined)=>s?{assumptions:s.assumptions,assets:s.items.assets,expenses:s.items.expenses,loans:s.items.liabilities,effects:s.effects.filter(e=>['investmentReturn','assetGrowth','assetRevalue'].includes(e.kind)),flows:s.flows.filter(f=>f.category==='investmentTransfer'||f.category==='fee')}:null;
 const investmentChanged=fullPeriod.filter(({month})=>JSON.stringify(investmentState(before[month]))!==JSON.stringify(investmentState(after[month])));
 const insuranceChanged=fullPeriod.filter(({month})=>JSON.stringify(before[month]?.insurance??null)!==JSON.stringify(after[month]?.insurance??null));
 const careerMonths=fullPeriod.map(({month})=>({month,before:before[month]?.career??null,after:after[month]?.career??null}));
 const careerChanged=careerMonths.filter(m=>JSON.stringify(m.before)!==JSON.stringify(m.after));
 const familyMonths=fullPeriod.map(({month})=>({month,before:before[month]?{members:before[month].members,plans:before[month].familyPlans}:null,after:after[month]?{members:after[month].members,plans:after[month].familyPlans}:null}));
 const familyChanged=familyMonths.filter(m=>JSON.stringify(m.before)!==JSON.stringify(m.after));
 const recurringState=(row:typeof before[number]|undefined)=>{if(!row)return null;const ids=new Set(Object.values(row.recurringPlans).map(p=>p.originEventId));return {plans:row.recurringPlans,flows:row.flows.flatMap((f,index)=>f.sourceKind==='event'&&ids.has(f.sourceId)?[{...f,index}]:[])};};
 const recurringMonths=fullPeriod.map(({month})=>({month,before:before[month]?.recurringPlans??null,after:after[month]?.recurringPlans??null})),recurringChanged=recurringMonths.filter(m=>JSON.stringify(m.before)!==JSON.stringify(m.after));
 const schedules=(s:Scenario)=>Object.fromEntries([...resolveState(s.profile,s.events).cycles].map(([id,{event,schedule}])=>[id,{name:event.name,type:event.type,originEventId:event.id,createdMonth:event.month,targetId:event.type==='recurringInvestment'?event.assetId:event.flowId,memberId:event.type==='recurringExpense'?event.memberId:null,firstMonth:event.schedule.firstMonth,intervalMonths:event.schedule.intervalMonths,endMonth:event.schedule.endMonth,effectiveEnd:schedule.effectiveEnd,count:schedule.count,cancelledCount:resolveCycleSchedule(event.schedule,(90-s.profile.age)*12).count-schedule.count,lastMonth:schedule.lastMonth}]));
 const recurringSchedules={before:schedules(old),after:schedules(next)};
 const changed=months.filter(row=>eventImpactFields.some(f=>row.delta[f]!=='0'));
 const summary={changedRecurringMonths:recurringChanged.length,firstRecurringChangedMonth:recurringChanged[0]?.month??null,changedInvestmentMonths:investmentChanged.length,firstInvestmentChangedMonth:investmentChanged[0]?.month??null,changedInsuranceMonths:insuranceChanged.length,firstInsuranceChangedMonth:insuranceChanged[0]?.month??null,changedCareerMonths:careerChanged.length,firstCareerChangedMonth:careerChanged[0]?.month??null,changedFamilyMonths:familyChanged.length,firstFamilyChangedMonth:familyChanged[0]?.month??null,beforeHorizon:before.length-1,afterHorizon:after.length-1,monthsCompared:months.length,changedMonths:changed.length,firstChangedMonth:changed[0]?.month??null,last:months[months.length-1],maxAbsoluteDelta:Object.fromEntries(eventImpactFields.map(f=>[f,months.reduce((max,row)=>{const n=BigInt(row.delta[f]),abs=n<0n?-n:n;return abs>max?abs:max;},0n).toString()])) as Record<Field,string>};
 let closed=false;
 function open(){if(closed)throw Error('預覽已取消或套用，請重新建立預覽');}
 return {getRecurringImpact(month:number){open();if(!Number.isInteger(month)||month<0||month>=fullPeriod.length)throw Error('比較月份超出預覽期間');return structuredClone({month,before:recurringState(before[month]),after:recurringState(after[month])});},getInvestmentImpact(month:number){open();if(!Number.isInteger(month)||month<0||month>=fullPeriod.length)throw Error('比較月份超出預覽期間');return structuredClone({month,before:investmentState(before[month]),after:investmentState(after[month])});},getInsuranceImpact(month:number){open();if(!Number.isInteger(month)||month<0||month>=fullPeriod.length)throw Error('比較月份超出預覽期間');return structuredClone({month,before:before[month]?.insurance??null,after:after[month]?.insurance??null});},getItemImpact(month:number){open();if(!Number.isInteger(month)||month<0||month>=fullPeriod.length)throw Error('比較月份超出預覽期間');return structuredClone({month,before:before[month]?.items??null,after:after[month]?.items??null});},getPreview(){open();return structuredClone({scenarioId:old.id,revision:old.revision,summary,months,fullPeriod,familyMonths,careerMonths,recurringMonths,recurringSchedules,events:next.events});},cancel(){closed=true;},confirm(current:unknown){open();if(JSON.stringify(parseProject(current))!==signature)throw Error('工作資料已改變，請重新建立事件預覽');const result=parseProject(candidate);closed=true;return result;}};
}
