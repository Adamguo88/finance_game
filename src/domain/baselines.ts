import {z} from 'zod';
import {ProfileSchema,type Profile,type Scenario} from './model';
import {AvatarPresentationSchema,type AvatarPresentation} from './avatar-metadata';
import {parseProject,type Project} from './project';
import {baselineRevision,baselineScenario,type Baseline,type BaselineRevision} from './baseline-model';
import {simulate} from './engine';
export interface BaselineBasis {baselineId:string;revision:number}
const dataSchema=z.object({name:z.string().trim().min(1).max(80),profile:ProfileSchema,presentation:AvatarPresentationSchema.optional()}).strict();
export type BaselineInput=z.infer<typeof dataSchema>;
function snapshot(b:Baseline):BaselineRevision{return structuredClone({revision:b.revision,name:b.name,profile:b.profile,...(b.presentation?{presentation:b.presentation}:{})});}
function baseline(input:BaselineInput,id:string):Baseline{return {...dataSchema.parse(input),id,revision:1,history:[],profile:{...structuredClone(input.profile),version:1}};}
function simulation(b:BaselineRevision,source:BaselineBasis,id:string,name:string):Scenario{return {...baselineScenario(b),id,name,profile:{...structuredClone(b.profile),version:1},baselineSource:{...source}};}
export function createBaselineProject(name:string,profile:Profile,scenarioId:string,baselineId:string,baselineName:string,presentation?:AvatarPresentation){
 const b=baseline({name:baselineName,profile,presentation},baselineId);
 return parseProject({format:'life-studio',baselines:[b],scenarios:[simulation(b,{baselineId,revision:1},scenarioId,name)]});
}
function session(source:Project,candidate:Project,before:BaselineRevision|null,after:BaselineRevision){
 const signature=JSON.stringify(source),prior=before?simulate(baselineScenario(before)):[],next=simulate(baselineScenario(after));
 const fullPeriod=Array.from({length:Math.max(prior.length,next.length)},(_,month)=>({month,before:prior[month]?{cash:prior[month].cash,netWorth:prior[month].netWorth}:null,after:next[month]?{cash:next[month].cash,netWorth:next[month].netWorth}:null}));
 const changed=fullPeriod.filter(r=>JSON.stringify(r.before)!==JSON.stringify(r.after));
 const preview={baseline:{before:before?structuredClone(before):null,after:structuredClone(after)},summary:{beforeHorizon:prior.length?prior.length-1:null,afterHorizon:next.length-1,monthsCompared:Math.min(prior.length,next.length),changedMonths:changed.length,firstChangedMonth:changed[0]?.month??null},fullPeriod};
 let closed=false;
 function open(){if(closed)throw Error('基線預覽已取消或套用，請重新預覽');}
 return {getPreview(){open();return structuredClone(preview);},cancel(){closed=true;},confirm(current:unknown){open();if(JSON.stringify(parseProject(current))!==signature)throw Error('工作資料已改變，請重新建立基線預覽');const result=parseProject(candidate);closed=true;return result;}};
}
export type BaselineSession=ReturnType<typeof session>;
export function createBaselineSession(input:unknown,id:string,values:BaselineInput){
 const p=parseProject(input);if((p.baselines??[]).length>=20)throw Error('最多20份基線');if(p.baselines?.some(b=>b.id===id))throw Error('基線 ID 重複');
 const b=baseline(values,id),candidate=parseProject({...p,baselines:[...(p.baselines??[]),b]});
 return session(p,candidate,null,snapshot(b));
}
export function editBaselineSession(input:unknown,basis:BaselineBasis,values:BaselineInput){
 const p=parseProject(input),old=p.baselines?.find(b=>b.id===basis.baselineId);if(!old)throw Error('找不到基線');if(old.revision!==basis.revision)throw Error('基線預覽已過期');
 const patch=dataSchema.parse(values);if(patch.profile.id!==old.profile.id||patch.profile.version!==old.profile.version)throw Error('基線初始資料識別或修訂已改變');
 const appearance=patch.presentation??old.presentation;
 const financial=JSON.stringify(patch.profile)!==JSON.stringify(old.profile)||JSON.stringify(appearance)!==JSON.stringify(old.presentation),changed=financial||patch.name!==old.name;
 if(!changed)return session(p,p,snapshot(old),snapshot(old));
 if(old.history.length>=1000)throw Error('基線修改歷史已達1000筆，請保留完整備份');
 const b={...old,...patch,presentation:appearance,profile:{...patch.profile,version:old.profile.version+(financial?1:0)},revision:old.revision+1,history:[...old.history,snapshot(old)]};
 // Omitted appearance retains the original input; no implicit removal.
 if(!appearance)delete b.presentation;
 const candidate=parseProject({...p,baselines:p.baselines!.map(x=>x.id===b.id?b:x)});
 return session(p,candidate,snapshot(old),snapshot(b));
}
export function createSimulationSession(input:unknown,basis:BaselineBasis,id:string,name:string){
 const p=parseProject(input),b=p.baselines?.find(b=>b.id===basis.baselineId);if(!b)throw Error('找不到基線');if(p.scenarios.length>=20)throw Error('最多20個人生');if(p.scenarios.some(s=>s.id===id))throw Error('人生 ID 重複');
 const revision=baselineRevision(b,basis.revision),s=simulation(revision,basis,id,name),candidate=parseProject({...p,scenarios:[...p.scenarios,s]});
 return session(p,candidate,null,{...revision,profile:s.profile});
}
