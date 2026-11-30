import {z} from 'zod';
import {ScenarioV1Schema,ScenarioV2Schema,ScenarioSchema,MetadataMigrationRecordSchema,type Scenario} from './model';
import {ScenarioV3Schema,type ScenarioV3} from './model-v3';
import {ScenarioV4Schema,validateScenarioV4,type ScenarioV4} from './model-v4';
import {ItemizedMigrationRecordSchema,type ItemizedMigrationRecord} from './project-v5';
import {simulateV3} from './engine-v3';
import {parseProject} from './scenarios';
import {validateScenario} from './engine';
import {validateV3SourceMappings} from './migration-v3-mappings';

export const MAX_PROJECT_V6_BYTES=2_000_000;
const indexes=z.array(z.number().int().min(0).max(19)).max(20),sequence=z.number().int().min(1).max(40);
export const V6SourceEnvelopeSchema=z.object({schemaVersion:z.union([z.literal(5),z.literal(6)]),itemizedRecordIndexes:indexes,familyRecordIndexes:indexes}).strict();
export const FamilyMigrationRecordSchema=z.object({version:z.literal(1),archiveSequence:sequence,sourceSchema:z.union([z.literal(5),z.literal(6)]),sourceScenarioIds:z.array(ScenarioV3Schema.shape.id).min(1).max(20),sourceScenarios:z.array(ScenarioV3Schema).min(1).max(20),sourceEnvelope:V6SourceEnvelopeSchema}).strict();
export const ItemizedV2MigrationRecordSchema=ItemizedMigrationRecordSchema.extend({version:z.literal(2),archiveSequence:sequence,sourceSchema:z.literal(6),sourceEnvelope:V6SourceEnvelopeSchema.extend({schemaVersion:z.literal(6)}).strict()}).strict();
export const ProjectV6Schema=z.object({schemaVersion:z.literal(6),scenarios:z.array(z.discriminatedUnion('engineVersion',[ScenarioV1Schema,ScenarioV2Schema,ScenarioV3Schema,ScenarioV4Schema])).min(1).max(20),migration:z.object({legacy:MetadataMigrationRecordSchema.nullable(),itemized:z.array(z.discriminatedUnion('version',[ItemizedMigrationRecordSchema,ItemizedV2MigrationRecordSchema])).max(20),family:z.array(FamilyMigrationRecordSchema).max(20)}).strict()}).strict();
export type ProjectV6=z.infer<typeof ProjectV6Schema>;
export type FamilyMigrationRecord=z.infer<typeof FamilyMigrationRecordSchema>;
export type ItemizedV2MigrationRecord=z.infer<typeof ItemizedV2MigrationRecordSchema>;
export const projectV6Bytes=(input:unknown)=>new TextEncoder().encode(JSON.stringify(input)).length;
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
function sameIds(a:string[],b:string[]){return a.length===b.length&&new Set(a).size===a.length&&a.every(id=>b.includes(id));}
function forest<T extends {id:string;parentId:string|null;engineVersion:string}>(scenarios:T[]){
 const map=new Map(scenarios.map(s=>[s.id,s]));if(map.size!==scenarios.length)throw Error('人生 ID 重複');
 for(const s of scenarios){const seen=new Set([s.id]);let node=s;while(node.parentId!==null){const parent=map.get(node.parentId);if(!parent)throw Error('分支來源不存在，必須保留完整樹');if(parent.engineVersion!==node.engineVersion)throw Error('分支引擎版本不一致');if(seen.has(parent.id))throw Error('分支循環');seen.add(parent.id);node=parent;}}
 return map;
}
function numericV3(s:ScenarioV3){simulateV3(s);const {presentation:_,...base}=s;for(const h of s.history)simulateV3({...base,...h,history:[]});}
/** Cross-array order is checked before following a single archive reference. */
function validateArchiveOrder(p:ProjectV6){
 const {itemized,family}=p.migration;let previous=0,seenV2=false;
 for(const r of itemized){if(r.version===1){if(seenV2)throw Error('原分項紀錄必須是不可變前綴');}else{seenV2=true;if(r.archiveSequence<=previous)throw Error('分項封存順序無效');previous=r.archiveSequence;}}
 previous=0;for(const r of family){if(r.archiveSequence<=previous)throw Error('家庭封存順序無效');previous=r.archiveSequence;}
 const chronological=[...itemized.filter((r):r is ItemizedV2MigrationRecord=>r.version===2),...family].sort((a,b)=>a.archiveSequence-b.archiveSequence);
 if(chronological.some((r,i)=>r.archiveSequence!==i+1))throw Error('封存順序必須是無缺號的唯一1..N');
 for(const r of chronological){
  if(r.sourceSchema!==r.sourceEnvelope.schemaVersion)throw Error('封存來源容器版本不一致');
  const beforeItemized=itemized.flatMap((x,i)=>x.version===1||x.archiveSequence<r.archiveSequence?[i]:[]),beforeFamily=family.flatMap((x,i)=>x.archiveSequence<r.archiveSequence?[i]:[]);
  if(!same(beforeItemized,r.sourceEnvelope.itemizedRecordIndexes)||!same(beforeFamily,r.sourceEnvelope.familyRecordIndexes))throw Error('封存索引必須引用全部較早紀錄的完整前綴，不可前向或交叉循環');
  if(r.sourceSchema===5&&(r.archiveSequence!==1||beforeFamily.length))throw Error('schema5家庭升級必須是第一次封存');
 }
 // Version1's original schema5 prefix semantics are never rewritten to schema6 semantics.
 for(const [i,r]of itemized.entries())if(r.version===1){
  if(r.sourceSchema!==r.sourceEnvelope.schemaVersion)throw Error('舊分項來源容器版本不一致');
  if(r.sourceEnvelope.schemaVersion===5&&!same(r.sourceEnvelope.migration.itemizedRecordIndexes,Array.from({length:i},(_,n)=>n)))throw Error('舊分項紀錄必須引用完整前綴');
 }
}
function stateAt<S extends {revision:number;profile:unknown;events:unknown;presentation?:unknown;history:Array<{revision:number;profile:unknown;events:unknown;presentation?:unknown}>}>(s:S,revision:number){
 const state=s.revision===revision?s:s.history.find(x=>x.revision===revision);if(!state)throw Error('找不到封存升級的 baseline revision');
 return {revision:state.revision,profile:state.profile,events:state.events,...(state.presentation!==undefined?{presentation:state.presentation}:{})};
}
function validateFamilyBaseline(old:ScenarioV3,target:ScenarioV4){
 if(old.id!==target.id||old.parentId!==target.parentId||old.forkMonth!==target.forkMonth)throw Error('家庭 baseline 分支關係被改寫');
 if(old.revision===target.revision&&old.name!==target.name)throw Error('家庭 baseline 名稱被改寫');
 const oldStates=[old,...old.history];
 for(const oldState of oldStates){const baseline=stateAt(target,oldState.revision),expected={revision:oldState.revision,profile:{...oldState.profile,members:[]},events:oldState.events,...(oldState.presentation!==undefined?{presentation:oldState.presentation}:{})};if(!same(baseline,expected))throw Error('家庭 baseline 參數／角色／歷史被改寫，升級只可增加空成員');}
}
function itemizedBaseline(old:Scenario,target:ScenarioV3):ScenarioV3{
 if(old.parentId!==target.parentId||old.forkMonth!==target.forkMonth)throw Error('分項 baseline 分支關係被改寫');
 const current=stateAt(target,old.revision),history=old.history.map(h=>stateAt(target,h.revision));
 return ScenarioV3Schema.parse({id:old.id,name:old.name,parentId:old.parentId,forkMonth:old.forkMonth,engineVersion:'3.0.0',...current,history});
}
function oldSource(r:ItemizedMigrationRecord|ItemizedV2MigrationRecord){
 if(r.version===2||r.sourceEnvelope.schemaVersion===5)return parseProject({schemaVersion:4,scenarios:r.sourceScenarios,migration:null});
 const envelope=r.sourceEnvelope.schemaVersion===1?r.sourceEnvelope:{...r.sourceEnvelope,migration:null};return parseProject({...envelope,scenarios:r.sourceScenarios});
}
/**
 * STAGED codec: validates structure, archive provenance and all legacy/V3 months.
 * V4 financial execution/overflow checks belong to #70; production storage must stay closed until #71.
 */
export function parseProjectV6(input:unknown):ProjectV6{
 if(projectV6Bytes(input)>MAX_PROJECT_V6_BYTES)throw Error('schema6專案超過2 MB（包含全部來源封存）');
 const p=ProjectV6Schema.parse(input),live=forest(p.scenarios);validateArchiveOrder(p);
 for(const s of p.scenarios){if(s.engineVersion==='4.0.0')validateScenarioV4(s);else if(s.engineVersion==='3.0.0')numericV3(s);else validateScenario(s);}
 if(p.migration.legacy){const ids=p.migration.legacy.sourceScenarioIds;if(new Set(ids).size!==ids.length||ids.some(id=>!live.has(id)))throw Error('原始legacy遷移來源清單無效');}
 const virtualV3=new Map<string,ScenarioV3>();for(const s of p.scenarios)if(s.engineVersion==='3.0.0')virtualV3.set(s.id,s);
 const familyById=new Map<string,FamilyMigrationRecord>();
 for(const r of p.migration.family){
  if(!sameIds(r.sourceScenarioIds,r.sourceScenarios.map(s=>s.id)))throw Error('家庭封存來源清單不完整或重複');forest(r.sourceScenarios);
  for(const source of r.sourceScenarios){
   if(familyById.has(source.id))throw Error('同一人生不可重複家庭升級');familyById.set(source.id,r);numericV3(source);
   const target=live.get(source.id);if(!target||target.engineVersion!=='4.0.0')throw Error('家庭升級目標不存在或版本不符');validateFamilyBaseline(source,target);virtualV3.set(source.id,source);
  }
 }
 const itemizedIds=new Set<string>();
 for(const r of p.migration.itemized){
  if(!sameIds(r.sourceScenarioIds,r.sourceScenarios.map(s=>s.id)))throw Error('分項封存來源清單不完整或重複');
  if(r.version===1){const envelope=r.sourceEnvelope,legacy=envelope.schemaVersion===5?envelope.migration.legacy:envelope.schemaVersion===1?null:envelope.migration;if(!same(legacy,p.migration.legacy))throw Error('原始legacy遷移紀錄未保留');}
  const source=oldSource(r),targets:ScenarioV3[]=[];
  for(const old of source.scenarios){
   if(itemizedIds.has(old.id))throw Error('同一人生不可重複分項遷移');itemizedIds.add(old.id);
   const family=familyById.get(old.id);if(r.version===2&&family&&family.archiveSequence<=r.archiveSequence)throw Error('分項遷移必須先於家庭升級');
   const target=virtualV3.get(old.id);if(!target)throw Error('找不到有效V3分項 baseline');targets.push(itemizedBaseline(old,target));
  }
  validateV3SourceMappings(source,targets,r.mappings);
 }
 if(projectV6Bytes(p)>MAX_PROJECT_V6_BYTES)throw Error('schema6專案超過2 MB');return p;
}
export function exportProjectV6(input:unknown):string{return JSON.stringify(parseProjectV6(input));}
export function importProjectV6(json:string):ProjectV6{if(new TextEncoder().encode(json).length>MAX_PROJECT_V6_BYTES)throw Error('schema6專案超過2 MB');return parseProjectV6(JSON.parse(json));}
