import {z} from 'zod';
import {parseProjectV5} from './project-v5';
import {parseProjectV6,type ProjectV6} from './project-v6';
import {ScenarioV3Schema,type ScenarioV3} from './model-v3';
import type {ScenarioV4} from './model-v4';
import type {Scenario} from './model';
import {parseProject} from './scenarios';
import {validateV3SourceMappings} from './migration-v3-mappings';
function nextSequence(p:ProjectV6){return 1+p.migration.family.length+p.migration.itemized.filter(r=>r.version===2).length;}
function envelope(p:ProjectV6){return {schemaVersion:6 as const,itemizedRecordIndexes:p.migration.itemized.map((_,i)=>i),familyRecordIndexes:p.migration.family.map((_,i)=>i)};}
function lift(s:ScenarioV3):ScenarioV4{const clone=structuredClone(s);return {...clone,engineVersion:'4.0.0',profile:{...clone.profile,members:[]},history:clone.history.map(h=>({...h,profile:{...h.profile,members:[]}}))};}
/** Pure candidate only: no V4 simulation, backup acknowledgement, confirmation, workspace mutation or DB write. */
export function createV4UpgradeCandidate(input:unknown,selection:unknown):ProjectV6{
 if(input===null||typeof input!=='object'||!('schemaVersion' in input)||(input.schemaVersion!==5&&input.schemaVersion!==6))throw Error('家庭升級需要schema5或schema6來源');
 const source=input.schemaVersion===5?parseProjectV5(input):parseProjectV6(input),ids=z.array(ScenarioV3Schema.shape.id).min(1).max(20).parse(selection),chosen=new Set(ids);
 if(chosen.size!==ids.length)throw Error('升級人生選擇重複');
 const selected=source.scenarios.filter((s):s is ScenarioV3=>chosen.has(s.id)&&s.engineVersion==='3.0.0');
 if(selected.length!==ids.length)throw Error('只能選擇存在且尚未家庭升級的V3人生');
 for(const s of source.scenarios)if(s.parentId!==null&&chosen.has(s.id)!==chosen.has(s.parentId))throw Error('必須選取完整分支樹');
 const migration=source.schemaVersion===5?{...source.migration,family:[]}:source.migration;
 const base={schemaVersion:6 as const,scenarios:source.scenarios,migration};
 const record={version:1 as const,archiveSequence:nextSequence(base),sourceSchema:source.schemaVersion,sourceScenarioIds:selected.map(s=>s.id),sourceScenarios:selected,sourceEnvelope:source.schemaVersion===5?{schemaVersion:5 as const,itemizedRecordIndexes:migration.itemized.map((_,i)=>i),familyRecordIndexes:[]}:envelope(base)};
 return parseProjectV6({...base,scenarios:source.scenarios.map(s=>chosen.has(s.id)?lift(s as ScenarioV3):s),migration:{...migration,family:[...migration.family,record]}});
}
/** Legacy→V3 inside a staged schema6 project. Differences remain explicit; this does not apply or confirm them. */
export function createV3UpgradeCandidateInV6(input:unknown,proposals:unknown,mappings:unknown){
 const source=parseProjectV6(input),legacy=source.scenarios.filter((s):s is Scenario=>s.engineVersion==='1.0.0'||s.engineVersion==='2.0.0');
 if(!legacy.length)throw Error('沒有可分項升級的舊人生');
 const original=parseProject({schemaVersion:4,scenarios:legacy,migration:null}),validated=validateV3SourceMappings(original,proposals,mappings),selected=new Map(validated.comparison.proposedScenarios.map(s=>[s.id,s]));
 const record={version:2 as const,archiveSequence:nextSequence(source),sourceSchema:6 as const,sourceScenarioIds:[...selected.keys()],sourceScenarios:source.scenarios.filter((s):s is Scenario=>selected.has(s.id)&&(s.engineVersion==='1.0.0'||s.engineVersion==='2.0.0')),sourceEnvelope:envelope(source),mappings:validated.mappings};
 const candidate=parseProjectV6({...source,scenarios:source.scenarios.map(s=>selected.get(s.id)??s),migration:{...source.migration,itemized:[...source.migration.itemized,record]}});
 return {candidate,comparison:validated.comparison};
}
