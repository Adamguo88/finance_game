import {MemberSchema,getReferences,type Member,type Reference,type Scenario} from '@/domain/model';
import {referenceKey,reassignReferences} from '@/domain/item-references';
export const relationNames:Record<Member['relation'],string>={partner:'伴侶',spouse:'配偶',child:'子女',dependent:'扶養對象',other:'其他關係'};
export interface MemberDraft{id:string;name:string;relation:string;endMonth:string}
export const memberDrafts=(scenario:Scenario):MemberDraft[]=>(scenario.profile.members??[]).map(m=>({id:m.id,name:m.name,relation:m.relation,endMonth:m.endMonth===null?'':String(m.endMonth)}));
export interface MemberReferenceGroup{key:string;eventId:string;targetId:string;references:Reference[]}
/** A plan owns one member binding shared by all its stage and once definitions. */
export function memberReferenceGroups(scenario:Scenario,rows:MemberDraft[]):MemberReferenceGroup[]{
 const retained=new Set(rows.map(m=>m.id)),groups=new Map<string,MemberReferenceGroup>();
 for(const ref of getReferences(scenario.profile,scenario.events)){
  if(ref.targetKind!=='member'||retained.has(ref.targetId)||ref.ownerEventId===null)continue;
  // Event-created members are independent of this initial-member editor.
  if(!(scenario.profile.members??[]).some(m=>m.id===ref.targetId))continue;
  const key=JSON.stringify([ref.ownerEventId,ref.targetId]),group=groups.get(key)??{key,eventId:ref.ownerEventId,targetId:ref.targetId,references:[]};group.references.push(ref);groups.set(key,group);
 }
 return [...groups.values()];
}
/** Form parsing and explicit reference choices only. The domain preview validates the complete candidate. */
export function prepareMemberUpdate(scenario:Scenario,rows:MemberDraft[],choices:Record<string,string>){
 if(scenario.parentId!==null)throw Error('分支保留初始成員，請先選擇原始人生。');
 if(!Array.isArray(rows)||rows.length>20)throw Error('最多20名初始成員');
 const members=rows.map(row=>{if(row.endMonth!==''&&!/^\d{1,3}$/.test(row.endMonth))throw Error('結束月份請輸入完整整數，空白表示持續。');return MemberSchema.parse({id:row.id,name:row.name,relation:row.relation,startMonth:0,endMonth:row.endMonth===''?null:Number(row.endMonth)});});
 if(new Set(members.map(m=>m.id)).size!==members.length)throw Error('成員ID重複');
 const groups=memberReferenceGroups(scenario,rows),keys=new Set(groups.map(g=>g.key)),replacements:Record<string,string>={};
 for(const key of Object.keys(choices))if(!keys.has(key))throw Error('引用已改變，請重新指定');
 for(const group of groups){const target=choices[group.key];if(!target)throw Error('移除的成員仍有引用，請重新指定。');if(!members.some(m=>m.id===target))throw Error('替代成員無效，請明確選擇清單中的成員。');for(const ref of group.references)replacements[referenceKey(ref)]=target;}
 const profile=JSON.stringify(members)===JSON.stringify(scenario.profile.members??[])?structuredClone(scenario.profile):{...structuredClone(scenario.profile),members};
 return reassignReferences(profile,scenario.events,replacements);
}
