import {z} from 'zod';
import {ProfileSchema,type Scenario} from './model';
import {AvatarPresentationSchema} from './avatar-metadata';
import {simulate} from './engine';
const state={name:z.string().trim().min(1).max(80),profile:ProfileSchema,presentation:AvatarPresentationSchema.optional()};
export const BaselineRevisionSchema=z.object({revision:ProfileSchema.shape.version,...state}).strict();
export const BaselineSchema=z.object({id:ProfileSchema.shape.id,...state,revision:ProfileSchema.shape.version,history:z.array(BaselineRevisionSchema).max(1000)}).strict();
export type Baseline=z.infer<typeof BaselineSchema>;
export type BaselineRevision=z.infer<typeof BaselineRevisionSchema>;
export function baselineRevision(b:Baseline,revision:number):BaselineRevision{
 const value=b.revision===revision?b:b.history.find(h=>h.revision===revision);
 if(!value)throw Error('基線來源修訂不存在');
 return value;
}
export function baselineScenario(value:BaselineRevision):Scenario{
 return {id:'baseline-preview',name:value.name,parentId:null,forkMonth:null,revision:1,profile:structuredClone(value.profile),events:[],history:[],...(value.presentation?{presentation:structuredClone(value.presentation)}:{})};
}
export function validateBaseline(b:Baseline){
 if(b.revision!==b.history.length+1)throw Error('基線修訂歷史不完整');
 for(const [i,h]of [...b.history,b].entries()){
  if(h.revision!==i+1||h.profile.id!==b.profile.id||h.profile.version>h.revision)throw Error('基線歷史識別或修訂無效');
  simulate(baselineScenario(h));
 }
}
