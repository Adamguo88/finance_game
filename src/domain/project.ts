import {z} from 'zod';
import {ScenarioSchema} from './model';
import {BaselineSchema,baselineRevision,validateBaseline} from './baseline-model';
import {simulate} from './engine';
export const PROJECT_FORMAT='life-studio';
export const MAX_PROJECT_BYTES=2_000_000;
export const ProjectSchema=z.object({format:z.literal(PROJECT_FORMAT),scenarios:z.array(ScenarioSchema).min(1).max(20),baselines:z.array(BaselineSchema).max(20).optional()}).strict();
export type Project=z.infer<typeof ProjectSchema>;
const bytes=(input:unknown)=>new TextEncoder().encode(JSON.stringify(input)).length;
/** One format and one engine. Never converts or overwrites an older save. */
export function parseProject(input:unknown):Project{
 if(input===null||typeof input!=='object'||!('format' in input)||input.format!==PROJECT_FORMAT)throw Error('此存檔不是目前支援的格式，請重新建立人生；原始檔案未變更。');
 if(bytes(input)>MAX_PROJECT_BYTES)throw Error('專案超過2 MB（包含全部修改歷史）');
 const p=ProjectSchema.parse(input),map=new Map(p.scenarios.map(s=>[s.id,s]));
 if(map.size!==p.scenarios.length)throw Error('人生 ID 重複');
 const baselines=new Map((p.baselines??[]).map(b=>[b.id,b]));
 if(baselines.size!==(p.baselines??[]).length)throw Error('基線 ID 重複');
 for(const b of baselines.values())validateBaseline(b);
 for(const s of p.scenarios){
  if(s.baselineSource){const b=baselines.get(s.baselineSource.baselineId);if(!b)throw Error('基線來源不存在');baselineRevision(b,s.baselineSource.revision);}
  if(s.parentId!==null){const parent=map.get(s.parentId);if(parent&&JSON.stringify(parent.baselineSource??null)!==JSON.stringify(s.baselineSource??null))throw Error('分支基線來源不一致');}
  const seen=new Set([s.id]);let node=s;
  while(node.parentId!==null){const parent=map.get(node.parentId);if(!parent)throw Error('分支來源不存在');if(seen.has(parent.id))throw Error('分支循環');seen.add(parent.id);node=parent;}
  simulate(s);
  const {presentation:_,...base}=s;
  for(const h of s.history)simulate({...base,...h,history:[]});
 }
 if(bytes(p)>MAX_PROJECT_BYTES)throw Error('專案超過2 MB');return p;
}
export function exportProject(input:unknown){return JSON.stringify(parseProject(input));}
export function importProject(json:string){if(new TextEncoder().encode(json).length>MAX_PROJECT_BYTES)throw Error('專案超過2 MB');return parseProject(JSON.parse(json));}
