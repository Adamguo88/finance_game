import {parseProject,type Project} from './project';
import type {ScenarioBasis} from './scenarios';

function current(input:unknown,basis:ScenarioBasis){
 const project=parseProject(input);
 const scenario=project.scenarios.find(item=>item.id===basis.scenarioId);
 if(!scenario)throw Error('找不到目前人生');
 if(scenario.revision!==basis.revision)throw Error('預覽已過期，請重新開啟目前人生');
 return {project,scenario};
}

export function renameScenario(input:unknown,basis:ScenarioBasis,name:string):Project{
 const {project,scenario}=current(input,basis);
 const trimmed=name.trim();
 if(!trimmed||trimmed.length>80)throw Error('人生名稱請輸入1–80字');
 if(trimmed===scenario.name)return project;
 return parseProject({...project,scenarios:project.scenarios.map(item=>item.id===scenario.id?{...item,name:trimmed}:item)});
}

export function descendantIds(project:Project,id:string):string[]{
 if(!project.scenarios.some(item=>item.id===id))throw Error('找不到目前人生');
 const ids=new Set([id]);
 let changed=true;
 while(changed){
  changed=false;
  for(const item of project.scenarios)if(item.parentId&&ids.has(item.parentId)&&!ids.has(item.id)){ids.add(item.id);changed=true;}
 }
 return [...ids];
}

/** Caller must show the subtree preview and request an explicit confirmation. */
export function deleteScenarioTree(input:unknown,basis:ScenarioBasis):Project{
 const {project,scenario}=current(input,basis);
 const ids=new Set(descendantIds(project,scenario.id));
 if(ids.size===project.scenarios.length)throw Error('至少保留一個人生');
 return parseProject({...project,scenarios:project.scenarios.filter(item=>!ids.has(item.id))});
}
