import {expect,it} from 'vitest';
import {createBaselineProject,createBaselineSession,editBaselineSession,createSimulationSession} from '../src/domain/baselines';
import {baselineRevision} from '../src/domain/baseline-model';
import {parseProject,exportProject,importProject} from '../src/domain/project';
import {forkScenario,changeProfile,changeEvents} from '../src/domain/scenarios';
import {simulate} from '../src/domain/engine';
import {itemizedFixture} from './fixtures/itemized';
import type {Profile} from '../src/domain/model';
const appearance={version:1 as const,hair:'long' as const,clothing:'ocean' as const};
function profile():Profile{return {id:'p',version:1,age:89,cash:100000,incomes:[{id:'salary',name:'收入',kind:'salary',amount:10000,startMonth:0,endMonth:null}],expenses:[{id:'living',name:'支出',kind:'living',amount:2000,startMonth:0,endMonth:null}],assets:[],liabilities:[]};}
const basis={baselineId:'base',revision:1};
const project=()=>createBaselineProject('人生A',profile(),'a','base','真實起點',appearance);
it('固定數字與基線／模擬／父子雙向隔離，保存全部修訂與原始來源',()=>{
 const p=project(),before=structuredClone(p);expect(simulate(p.scenarios[0])[1].cash).toBe(108000);expect(simulate(p.scenarios[0])[12].cash).toBe(196000);
 const fork=forkScenario(p,{scenarioId:'a',revision:1},'child','分支',2),oldScenarios=structuredClone(fork.scenarios),b=fork.baselines![0];
 const session=editBaselineSession(fork,basis,{name:b.name,profile:{...b.profile,cash:200000}}),next=session.confirm(fork);
 expect(next.scenarios).toEqual(oldScenarios);expect(next.baselines![0].revision).toBe(2);expect(next.baselines![0].profile.version).toBe(2);expect(next.baselines![0].presentation).toEqual(appearance);expect(baselineRevision(next.baselines![0],1).profile.cash).toBe(100000);
 const spawned=createSimulationSession(next,{baselineId:'base',revision:2},'b','人生B').confirm(next),lifeB=spawned.scenarios[2];expect(lifeB.profile.version).toBe(1);expect(lifeB.baselineSource).toEqual({baselineId:'base',revision:2});expect(simulate(lifeB)[1].cash).toBe(208000);
 const changed=changeEvents(spawned,{scenarioId:'a',revision:1},[{id:'raise',type:'incomeChange',month:1,sequence:0,dependsOn:[],incomeId:'salary',amount:20000}]);expect(simulate(changed.scenarios[0])[1].cash).toBe(118000);expect(changed.baselines).toEqual(spawned.baselines);expect(changed.scenarios[1]).toEqual(oldScenarios[1]);expect(changed.scenarios[2]).toEqual(lifeB);
 const restored=importProject(exportProject(changed));expect(restored).toEqual(changed);expect(p).toEqual(before);expect(restored.scenarios[1].baselineSource).toEqual(basis);
});
it('現行未連結資料不被自動轉成基線，明選複製不包含事件或現在快照',()=>{
 const p=itemizedFixture();p.scenarios[0].events=[{id:'raise',type:'incomeChange',month:1,sequence:0,dependsOn:[],incomeId:'salary',amount:6000000}];const before=structuredClone(p);
 expect(Object.keys(parseProject(p))).toEqual(['format','scenarios']);expect(parseProject(p).scenarios[0].baselineSource).toBeUndefined();
 const s=createBaselineSession(p,'base',{name:'明確複製',profile:p.scenarios[0].profile}),next=s.confirm(p);expect(next.scenarios).toEqual(before.scenarios);expect(next.baselines![0].profile.incomes[0].amount).toBe(5000000);
 const created=createSimulationSession(next,basis,'copy','獨立').confirm(next);expect(created.scenarios[1].events).toEqual([]);expect(created.scenarios[1].history).toEqual([]);expect(created.scenarios[1].profile).toEqual(next.baselines![0].profile);
});
it('基線新建、來源／預覽讀回及確認結果均沒有共享可修改物件',()=>{
 const input=profile(),p=createBaselineProject('A',input,'a','base','B',appearance);input.incomes[0].amount=1;expect(p.baselines![0].profile.incomes[0].amount).toBe(10000);
 const session=createSimulationSession(p,basis,'b','B'),view=session.getPreview();view.baseline.after.profile.cash=0;view.fullPeriod[0].after!.cash=0;
 const result=session.confirm(p);expect(result.scenarios[1].profile.cash).toBe(100000);result.scenarios[1].profile.incomes[0].amount=5;result.baselines![0].profile.cash=0;expect(p.baselines![0].profile.cash).toBe(100000);expect(result.scenarios[0].profile.incomes[0].amount).toBe(10000);expect(result.baselines![0].profile.incomes[0].amount).toBe(10000);
 expect(()=>session.confirm(p)).toThrow('取消或套用');
});
it('取消、no-op與錯誤保留修訂；任何基線或模擬改動使舊預覽過期',()=>{
 const p=project(),b=p.baselines![0],values={name:b.name,profile:b.profile,presentation:b.presentation};
 expect(editBaselineSession(p,basis,values).confirm(p)).toEqual(p);
 const cancelled=editBaselineSession(p,basis,{...values,name:'新名稱'});cancelled.cancel();expect(()=>cancelled.confirm(p)).toThrow();
 const session=createSimulationSession(p,basis,'new','新人生'),changed=editBaselineSession(p,basis,{...values,name:'名稱修訂'}).confirm(p);expect(()=>session.confirm(changed)).toThrow('工作資料已改變');
 const other=createSimulationSession(p,basis,'new','新人生'),profileChanged=changeProfile(p,{scenarioId:'a',revision:1},{...p.scenarios[0].profile,cash:200000});expect(()=>other.confirm(profileChanged)).toThrow('工作資料已改變');
 expect(()=>editBaselineSession(changed,basis,values)).toThrow('過期');expect(()=>editBaselineSession(p,basis,{...values,profile:{...b.profile,id:'other'}})).toThrow('識別');expect(p.baselines![0].revision).toBe(1);
});
it('名稱、外觀與無金額家庭修訂保留歷史，歷史修訂可建立獨立模擬',()=>{
 const p=project(),b=p.baselines![0],renamed=editBaselineSession(p,basis,{name:'重新命名',profile:b.profile}).confirm(p),next=editBaselineSession(renamed,{baselineId:'base',revision:2},{name:'重新命名',profile:{...renamed.baselines![0].profile,members:[{id:'member',name:'明選成員',relation:'other',startMonth:0,endMonth:null}]},presentation:{...appearance,hair:'short'}}).confirm(renamed);
 expect(renamed.baselines![0].profile.version).toBe(1);expect(next.baselines![0].profile.version).toBe(2);expect(next.baselines![0].history).toHaveLength(2);expect(next.scenarios).toEqual(p.scenarios);
 const old=createSimulationSession(next,basis,'old','舊起點').confirm(next).scenarios.at(-1)!;expect(old.profile.members).toBeUndefined();expect(old.presentation).toEqual(appearance);expect(old.baselineSource).toEqual(basis);
});
it('缺來源、缺修訂、錯誤引用及分支來源矛盾拒絕，不放寬舊格式',()=>{
 const p=project();for(const src of [{baselineId:'missing',revision:1},{baselineId:'base',revision:2}])expect(()=>parseProject({...p,scenarios:[{...p.scenarios[0],baselineSource:src}]})).toThrow('來源');
 const fork=forkScenario(p,{scenarioId:'a',revision:1},'child','分支',2);delete fork.scenarios[1].baselineSource;expect(()=>parseProject(fork)).toThrow('不一致');
 expect(()=>parseProject({...p,baselines:[...p.baselines!,...p.baselines!]})).toThrow('重複');expect(()=>parseProject({...p,baselines:[{...p.baselines![0],revision:2}]})).toThrow('歷史');
 expect(()=>editBaselineSession(p,basis,{name:' ',profile:profile()})).toThrow();expect(()=>createSimulationSession(p,basis,'a','重複')).toThrow('重複');expect(()=>createSimulationSession(p,basis,'x',' ')).toThrow();
 const bad=profile();bad.liabilities=[{id:'loan',name:'錯誤擔保',kind:'static',openingBalance:100,startMonth:0,endMonth:null,securedAssetId:'missing',schedule:null}];expect(()=>createBaselineSession(p,'invalid',{name:'錯誤',profile:bad})).toThrow();
 expect(()=>importProject(JSON.stringify({schemaVersion:6,scenarios:[]}))).toThrow('重新建立');
});
it('分支基線標記不能解鎖過去或改父人生；改模擬起點不回寫來源',()=>{
 const p=project(),fork=forkScenario(p,{scenarioId:'a',revision:1},'child','分支',2);expect(()=>changeProfile(fork,{scenarioId:'child',revision:1},{...fork.scenarios[1].profile,cash:1})).toThrow('初始');
 const changed=changeProfile(fork,{scenarioId:'a',revision:1},{...fork.scenarios[0].profile,cash:300000});expect(changed.baselines).toEqual(p.baselines);expect(changed.scenarios[0].baselineSource).toEqual(basis);expect(changed.scenarios[1]).toEqual(fork.scenarios[1]);
});
it('20份基線、20人生、1000歷史及2MB容量均拒絕，不裁剪輸入',()=>{
 const p=project(),b=p.baselines![0],full={...p,baselines:Array.from({length:20},(_,i)=>({...structuredClone(b),id:i?'base'+i:'base'}))};expect(()=>createBaselineSession(full,'extra',{name:'超限',profile:profile()})).toThrow('20');
 const lives={...p,scenarios:Array.from({length:20},(_,i)=>({...structuredClone(p.scenarios[0]),id:i?'life'+i:'a'}))};expect(()=>createSimulationSession(lives,basis,'extra','超限')).toThrow('20');
 const {id:_,history:__,...revision}=b,history=Array.from({length:1000},(_,i)=>({...structuredClone(revision),revision:i+1})),capped={...p,baselines:[{...b,revision:1001,history}]};expect(()=>editBaselineSession(capped,{baselineId:'base',revision:1001},{name:'改名',profile:b.profile})).toThrow('1000');
 const large=structuredClone(capped);large.baselines[0].history.forEach(h=>{h.profile.incomes=Array.from({length:20},(_,i)=>({...h.profile.incomes[0],id:'income'+i,name:'合成長名稱'.repeat(16)}));});const original=JSON.stringify(large);expect(()=>parseProject(large)).toThrow('2 MB');expect(JSON.stringify(large)).toBe(original);
},15000);
it('所有基線修訂均經完整期間驗證，不能在歷史藏超限或無效期間',()=>{
 const p=project(),b=p.baselines![0],next=editBaselineSession(p,basis,{name:'第二版',profile:b.profile}).confirm(p);const h=next.baselines![0].history[0];h.profile.age=18;h.profile.incomes=Array.from({length:20},(_,i)=>({...h.profile.incomes[0],id:'overflow'+i,amount:1000000000000}));expect(()=>parseProject(next)).toThrow('上限');
});
