import {z} from 'zod';
import {ScenarioSchema} from './model';
import {simulate} from './engine';
export const PROJECT_FORMAT='life-studio';
export const MAX_PROJECT_BYTES=2_000_000;
export const ProjectSchema=z.object({format:z.literal(PROJECT_FORMAT),scenarios:z.array(ScenarioSchema).min(1).max(20)}).strict();
export type Project=z.infer<typeof ProjectSchema>;
const bytes=(input:unknown)=>new TextEncoder().encode(JSON.stringify(input)).length;
// Keep one in-memory JSON proof, never a Project or Snapshot; each call returns a fresh parsed copy.
let lastValidatedJson:string|undefined;
function signature(project:Project){
 let cacheable=true;
 const json=JSON.stringify(project,(_key,value:unknown)=>{
  // JSON omits undefined and merges -0 with 0. Revalidate these values instead of conflating them.
  if(value===undefined||typeof value==='number'&&Object.is(value,-0))cacheable=false;
  return value;
 });
 return {json,cacheable};
}
/** One format and one engine. Never converts or overwrites an older save. */
export function parseProject(input:unknown):Project{
 if(input===null||typeof input!=='object'||!('format' in input)||input.format!==PROJECT_FORMAT)throw Error('此存檔不是目前支援的格式，請重新建立人生；原始檔案未變更。');
 if(bytes(input)>MAX_PROJECT_BYTES)throw Error('專案超過2 MB（包含全部修改歷史）');
 const p=ProjectSchema.parse(input),proof=signature(p);
 // Schema and raw byte limits run on every call; only identical content can reuse financial validation.
 if(proof.cacheable&&typeof proof.json==='string'&&proof.json===lastValidatedJson)return p;
 const map=new Map(p.scenarios.map(s=>[s.id,s]));
 if(map.size!==p.scenarios.length)throw Error('人生 ID 重複');
 for(const s of p.scenarios){
  const seen=new Set([s.id]);let node=s;
  while(node.parentId!==null){const parent=map.get(node.parentId);if(!parent)throw Error('分支來源不存在');if(seen.has(parent.id))throw Error('分支循環');seen.add(parent.id);node=parent;}
  simulate(s);
  const {presentation:_,...base}=s;
  for(const h of s.history)simulate({...base,...h,history:[]});
 }
 if(new TextEncoder().encode(proof.json).length>MAX_PROJECT_BYTES)throw Error('專案超過2 MB');
 lastValidatedJson=proof.cacheable?proof.json:undefined;return p;
}
export function exportProject(input:unknown){return JSON.stringify(parseProject(input));}
export function importProject(json:string){if(new TextEncoder().encode(json).length>MAX_PROJECT_BYTES)throw Error('專案超過2 MB');return parseProject(JSON.parse(json));}
