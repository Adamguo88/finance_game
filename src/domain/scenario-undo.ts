import {parseProject,type Project} from './project';
import type {Scenario} from './model';
import type {ScenarioBasis} from './scenarios';

/** Restores a recorded input as a new revision. History is never truncated. */
export function restoreScenarioRevision(input:unknown,basis:ScenarioBasis,targetRevision:number):Project{
 const project=parseProject(input);
 const scenario=project.scenarios.find(item=>item.id===basis.scenarioId);
 if(!scenario)throw Error('找不到目前人生');
 if(scenario.revision!==basis.revision)throw Error('預覽已過期，請重新開啟目前人生');
 const previous=scenario.history.find(item=>item.revision===targetRevision);
 if(!previous)throw Error('找不到要還原的歷史修訂');
 if(scenario.history.length>=1000)throw Error('修改歷史已達1000筆，請保留完整備份並另建人生規劃');
 if(scenario.parentId!==null&&JSON.stringify(previous.profile)!==JSON.stringify(scenario.profile))throw Error('分支的初始資料不可修改');
 if(scenario.forkMonth!==null){
  const past=(events:Scenario['events'])=>JSON.stringify(events.filter(event=>event.month<=scenario.forkMonth!).sort((a,b)=>a.id.localeCompare(b.id)));
  if(past(previous.events)!==past(scenario.events))throw Error('分支點以前的事件不可修改');
 }
 const profileInput=(profile:Scenario['profile'])=>JSON.stringify({...profile,version:0});
 const profileChanged=profileInput(previous.profile)!==profileInput(scenario.profile);
 const same=!profileChanged&&JSON.stringify(previous.events)===JSON.stringify(scenario.events)&&JSON.stringify(previous.presentation??null)===JSON.stringify(scenario.presentation??null);
 if(same)return project;
 const record={revision:scenario.revision,profile:structuredClone(scenario.profile),events:structuredClone(scenario.events),...(scenario.presentation?{presentation:structuredClone(scenario.presentation)}:{})};
 const restored:Scenario={...scenario,profile:profileChanged?{...structuredClone(previous.profile),version:scenario.profile.version+1}:scenario.profile,events:structuredClone(previous.events),revision:scenario.revision+1,history:[...scenario.history,record]};
 if(previous.presentation)restored.presentation=structuredClone(previous.presentation);
 else delete restored.presentation;
 return parseProject({...project,scenarios:project.scenarios.map(item=>item.id===scenario.id?restored:item)});
}
