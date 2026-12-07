import {simulate,orderEvents,type Snapshot} from './engine';
import type {SessionGame} from './session-game';
import {simulationSource} from './session-game';
import type {Scenario,LifeEvent} from './model';
export const comparisonFields=['cash','assets','debt','netWorth','income','expenses','payment','interest','cashFlow'] as const;
const environmentTypes=new Set(['investmentReturn','expenseInflation','assetGrowth','assetRevalue','loanRateChange','assumptionEnd']);
function initial(s:Scenario){const {id:_,version:__,...profile}=s.profile;return JSON.stringify(profile);}
const canonicalEvents=(events:LifeEvent[])=>JSON.stringify([...events].sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0));
function cumulative(rows:readonly Snapshot[]){let amount=0n;return rows.map(row=>amount+=BigInt(row.interest));}
export function compareLives(game:SessionGame,leftId:string,rightId:string){
 const left=game.project.scenarios.find(s=>s.id===leftId),right=game.project.scenarios.find(s=>s.id===rightId);
 if(!left||!right||leftId===rightId)throw Error('請選擇兩條不同且存在的人生');
 const leftRows=simulate(left),rightRows=simulate(right),horizon=Math.min(leftRows.length,rightRows.length)-1;
 const a=leftRows.slice(0,horizon+1),b=rightRows.slice(0,horizon+1),leftInterest=cumulative(a),rightInterest=cumulative(b),ls=simulationSource(game,leftId),rs=simulationSource(game,rightId);
 const leftEvents=new Map(orderEvents(left.events).map(e=>[e.id,e])),rightEvents=new Map(orderEvents(right.events).map(e=>[e.id,e]));
 const differences=[...new Set([...leftEvents.keys(),...rightEvents.keys()])].flatMap(id=>{const l=leftEvents.get(id),r=rightEvents.get(id);return JSON.stringify(l)===JSON.stringify(r)?[]:[{id,left:l?structuredClone(l):null,right:r?structuredClone(r):null,firstPossibleMonth:Math.min(l?.month??Infinity,r?.month??Infinity)}];}).sort((x,y)=>x.firstPossibleMonth-y.firstPossibleMonth||x.id.localeCompare(y.id));
 return {left:structuredClone(left),right:structuredClone(right),leftRows:a,rightRows:b,horizon,leftHorizon:leftRows.length-1,rightHorizon:rightRows.length-1,leftInterest,rightInterest,initialConditionsDiffer:initial(left)!==initial(right),sourceVersionsDiffer:ls.source.baselineId!==rs.source.baselineId||ls.source.revision!==rs.source.revision,environmentAssumptionsDiffer:canonicalEvents(left.events.filter(e=>environmentTypes.has(e.type)))!==canonicalEvents(right.events.filter(e=>environmentTypes.has(e.type))),firstFinancialDifferenceMonth:a.find((row,i)=>comparisonFields.some(field=>row[field]!==b[i][field]))?.month??null,differences};
}
