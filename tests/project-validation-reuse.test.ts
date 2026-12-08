import {it,expect} from 'vitest';
import {initialProject,type Profile} from '../src/domain/model';
import {parseProject} from '../src/domain/project';
function quietProject(){
 const p=structuredClone(initialProject),s=p.scenarios[0];s.profile.age=18;
 s.profile.incomes=Array.from({length:20},(_,i)=>({...s.profile.incomes[0],id:'cached-income-'+i,amount:0}));return p;
}
const unsafeEvents=(profile:Profile)=>profile.incomes.map((income,i)=>({id:'change-'+i,type:'incomeChange' as const,month:1,sequence:i,dependsOn:[],incomeId:income.id,amount:1000000000000}));
it('同內容重驗仍回傳獨立副本，修改結果不污染原始或後續候選',()=>{
 const input=structuredClone(initialProject),s=input.scenarios[0];s.revision=2;s.history=[{revision:1,profile:structuredClone(s.profile),events:[]}];
 const first=parseProject(input);first.scenarios[0].profile.cash=0;first.scenarios[0].history[0].profile.cash=0;
 const again=parseProject(input);expect(again).toStrictEqual(input);expect(again).not.toBe(input);expect(again.scenarios[0].history[0].profile).not.toBe(input.scenarios[0].history[0].profile);
});
it('已通過的相同ID與revision改入未來溢位事件仍拒絕',()=>{
 const p=quietProject();parseProject(p);p.scenarios[0].events=unsafeEvents(p.scenarios[0].profile);
 expect(()=>parseProject(p)).toThrow('安全範圍');expect(()=>parseProject(p)).toThrow('安全範圍');
});
it('只有歷史內容被改成未來溢位，也不能沿用先前有效結果',()=>{
 const p=quietProject(),s=p.scenarios[0];s.revision=2;s.history=[{revision:1,profile:structuredClone(s.profile),events:[]}];parseProject(p);
 s.history[0].events=unsafeEvents(s.history[0].profile);expect(()=>parseProject(p)).toThrow('安全範圍');
});
it('同JSON文字的未知undefined欄位仍先被strict schema拒絕',()=>{
 const p=structuredClone(initialProject);parseProject(p);const before=JSON.stringify(p);Object.assign(p,{legacyMode:undefined});
 expect(JSON.stringify(p)).toBe(before);expect(()=>parseProject(p)).toThrow();
});
it('不把可選undefined或負零正規化掉，保留回傳值語義',()=>{
 const p=structuredClone(initialProject);delete p.scenarios[0].presentation;p.scenarios[0].profile.cash=0;parseProject(p);const before=JSON.stringify(p);
 Object.assign(p.scenarios[0],{presentation:undefined});p.scenarios[0].profile.cash=-0;expect(JSON.stringify(p)).toBe(before);
 const result=parseProject(p);expect(Object.hasOwn(result.scenarios[0],'presentation')).toBe(true);expect(Object.is(result.scenarios[0].profile.cash,-0)).toBe(true);
});
