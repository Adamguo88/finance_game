import type {CustomCard,CustomCardHistory,CustomPlay} from './custom-cards';
import type {Goal,GoalHistory} from './goals';
import {changeState,restoreScenarioRevision,duplicateScenario,type ScenarioBasis} from './scenarios';
import {parseProject,type Project} from './project';
import type {Scenario} from './model';
export interface BaselineSource{baselineId:string;revision:number}
export interface SessionGame{id:string;customCards:CustomCard[];customCardRevision:number;customCardHistory:CustomCardHistory[];customPlays:Record<string,CustomPlay[]>;goals:Goal[];goalRevision:number;goalHistory:GoalHistory[];baseline:Project;project:Project;origins:Record<string,BaselineSource>;undoTargets:Record<string,number[]>}
export function validateCustomPlayCapacity(plays:Record<string,CustomPlay[]>){if(new TextEncoder().encode(JSON.stringify(plays)).length>2000000)throw Error('自訂出牌來源紀錄超過2 MB');return plays;}
export interface BaselineBasis{sessionId:string;baselineId:string;revision:number}
export function baselineBasis(game:SessionGame):BaselineBasis{const s=game.baseline.scenarios[0];return {sessionId:game.id,baselineId:s.id,revision:s.revision};}
function baseline(input:Project){const p=parseProject(input);if(p.scenarios.length!==1)throw Error('本局起點只能有一份資料');const s=p.scenarios[0];if(s.parentId!==null||s.events.length||s.history.some(h=>h.events.length))throw Error('本局起點不能包含人生事件或分支');return p;}
function check(game:SessionGame,basis:BaselineBasis){const s=game.baseline.scenarios[0];if(game.id!==basis.sessionId||s.id!==basis.baselineId||s.revision!==basis.revision)throw Error('本局起點已變更，請重新開啟預覽');return s;}
export function createSessionGame(input:Project,id:string):SessionGame{
 if(!id.trim())throw Error('本局識別不可空白');const p=baseline(input),s=p.scenarios[0];
 return {id,customCards:[],customCardRevision:1,customCardHistory:[],customPlays:{[s.id]:[]},goals:[],goalRevision:1,goalHistory:[],baseline:structuredClone(p),project:structuredClone(p),undoTargets:{[s.id]:[]},origins:{[s.id]:{baselineId:s.id,revision:s.revision}}};
}
export function reviseBaseline(game:SessionGame,basis:BaselineBasis,candidate:Project):SessionGame{
 const before=check(game,basis),next=baseline(candidate),s=next.scenarios[0];
 if(JSON.stringify(next)===JSON.stringify(game.baseline))return game;
 const expected=changeState(game.baseline,{scenarioId:before.id,revision:before.revision},{profile:{...s.profile,version:before.profile.version},...(s.presentation?{presentation:s.presentation}:{})});
 if(JSON.stringify(expected)!==JSON.stringify(next))throw Error('本局起點修訂須保留完整前一版與識別');
 return {...game,baseline:structuredClone(next)};
}
export function createSimulation(game:SessionGame,basis:BaselineBasis,id:string,name:string):SessionGame{
 const s=check(game,basis);if(!id.trim()||game.project.scenarios.some(x=>x.id===id))throw Error('人生識別無效或重複');
 if(!name.trim()||name.trim().length>80)throw Error('人生名稱請輸入1–80字');
 const simulation:Scenario={...structuredClone(s),id,name:name.trim(),parentId:null,forkMonth:null,revision:1,events:[],history:[]};
 const project=parseProject({...game.project,scenarios:[...game.project.scenarios,simulation]});
 return {...game,project,origins:{...game.origins,[id]:{baselineId:s.id,revision:s.revision}},undoTargets:{...game.undoTargets,[id]:[]},customPlays:{...game.customPlays,[id]:[]}};
}
export function replaceSimulationProject(game:SessionGame,input:Project):SessionGame{
 const project=parseProject(input);for(const s of project.scenarios)if(s.parentId===null&&!Object.hasOwn(game.origins,s.id))throw Error('人生缺少本局起點來源');
 const undoTargets:Record<string,number[]>=Object.create(null),origins:Record<string,BaselineSource>=Object.create(null);
 for(const s of project.scenarios){const before=game.project.scenarios.find(x=>x.id===s.id),targets=Object.hasOwn(game.undoTargets,s.id)?game.undoTargets[s.id]:[];undoTargets[s.id]=before&&s.revision>before.revision?[...targets,before.revision]:[...targets];if(s.parentId===null)origins[s.id]=structuredClone(game.origins[s.id]);}
 const customPlays:Record<string,CustomPlay[]>=Object.create(null),byId=new Map(project.scenarios.map(s=>[s.id,s]));
 function inherited(id:string):CustomPlay[]{if(Object.hasOwn(game.customPlays,id))return game.customPlays[id];const s=byId.get(id);return s?.parentId?inherited(s.parentId):[];}
 for(const s of project.scenarios){const ids=new Set([...s.events,...s.history.flatMap(h=>h.events)].map(e=>e.id));customPlays[s.id]=structuredClone(inherited(s.id).filter(play=>play.events.some(e=>ids.has(e.id))));}
 return {...game,project,origins,undoTargets,customPlays:validateCustomPlayCapacity(customPlays)};
}
export function simulationSource(game:SessionGame,id:string){
 const scenarios=new Map(game.project.scenarios.map(s=>[s.id,s]));let root=scenarios.get(id);if(!root)throw Error('找不到目前人生');
 const seen=new Set<string>();while(root.parentId!==null){if(seen.has(root.id))throw Error('分支來源循環');seen.add(root.id);root=scenarios.get(root.parentId);if(!root)throw Error('分支來源不存在');}
 const source=Object.hasOwn(game.origins,root.id)?game.origins[root.id]:undefined;if(!source)throw Error('人生缺少本局起點來源');
 const current=game.baseline.scenarios[0],version=current.revision===source.revision?current:current.history.find(h=>h.revision===source.revision);
 if(source.baselineId!==current.id||!version)throw Error('找不到人生來源版本');
 const scenario=scenarios.get(id)!;
 return {source:structuredClone(source),profile:structuredClone(version.profile),presentation:structuredClone(version.presentation),changed:JSON.stringify({...scenario.profile,version:0})!==JSON.stringify({...version.profile,version:0})||JSON.stringify(scenario.presentation)!==JSON.stringify(version.presentation),latest:source.revision===current.revision};
}

export function undoSimulation(game:SessionGame,basis:ScenarioBasis):SessionGame{
 const stack=Object.hasOwn(game.undoTargets,basis.scenarioId)?game.undoTargets[basis.scenarioId]:[],revision=stack.at(-1);if(revision===undefined)throw Error('目前人生沒有可撤銷的修改');
 const project=restoreScenarioRevision(game.project,basis,revision);
 return {...game,project,undoTargets:{...game.undoTargets,[basis.scenarioId]:stack.slice(0,-1)}};
}
export function duplicateSimulation(game:SessionGame,basis:ScenarioBasis,id:string,name:string):SessionGame{
 const project=duplicateScenario(game.project,basis,id,name),s=project.scenarios.find(s=>s.id===id)!;
 const origins=s.parentId===null?{...game.origins,[id]:simulationSource(game,basis.scenarioId).source}:{...game.origins};
 const eventIds=new Set(s.events.map(e=>e.id)),plays=Object.hasOwn(game.customPlays,basis.scenarioId)?game.customPlays[basis.scenarioId]:[];
 return {...game,project,origins,undoTargets:{...game.undoTargets,[id]:[]},customPlays:validateCustomPlayCapacity({...game.customPlays,[id]:structuredClone(plays.filter(p=>p.events.some(e=>eventIds.has(e.id))))})};
}
