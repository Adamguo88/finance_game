import {parseProject,type Project} from './project';
import {changeEvents,forkScenario,type ScenarioBasis} from './scenarios';
import {simulate} from './engine';
import type {LifeEvent,Snapshot} from './model';
export function gapSummary(rows:Snapshot[]){const gaps=rows.filter(r=>r.cash<0);return {first:gaps[0]?.month??null,count:gaps.length,maximum:Math.max(0,...gaps.map(r=>-r.cash))};}
export function gapArrival(rows:Snapshot[],from:number,to:number){for(let m=from+1;m<=to;m++)if(rows[m]?.cash<0&&rows[m-1]?.cash>=0)return m;return null;}
export function createGapDecision(input:unknown,basis:ScenarioBasis,events:LifeEvent[],branch?:{id:string;name:string;month:number}){
 const base=parseProject(input),signature=JSON.stringify(base),source=base.scenarios.find(s=>s.id===basis.scenarioId);
 if(!source||source.revision!==basis.revision)throw Error('來源已過期');
 const prepared=branch?forkScenario(base,basis,branch.id,branch.name,branch.month):base;
 const target=prepared.scenarios.find(s=>s.id===(branch?.id??source.id))!;
 const canonical=(items:LifeEvent[])=>JSON.stringify([...items].sort((a,b)=>a.id.localeCompare(b.id)));
 if(canonical(source.events)===canonical(events))throw Error('尚未設定任何策略；建立分支不會改善現金');
 const candidate=changeEvents(prepared,{scenarioId:target.id,revision:target.revision},events);
 const next=candidate.scenarios.find(s=>s.id===target.id)!;
 if(canonical(source.events)===canonical(next.events))throw Error('尚未設定任何策略；建立分支不會改善現金');
 const before=simulate(source),after=simulate(next);
 let closed=false;
 return {sourceId:source.id,targetId:target.id,branch:!!branch,before:gapSummary(before),after:gapSummary(after),rows:before.map((r,i)=>({month:r.month,before:r.cash,after:after[i].cash})),cancel(){closed=true;},confirm(current:Project){if(closed)throw Error('預覽已取消或套用');if(JSON.stringify(parseProject(current))!==signature)throw Error('工作資料已改變，請重新預覽');const result=parseProject(candidate);closed=true;return result;}};
}
