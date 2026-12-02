import {describe,it,expect} from 'vitest';
import {validateScenario,getReferences,type Scenario,type LifeEvent} from '../src/domain/model';
import {familyScenario,familyPlan,memberStart} from './fixtures/family';
function withPlan(){const s=familyScenario();s.events=[familyPlan()];return s;}
function stopPlan(month=4):Extract<LifeEvent,{type:'familyPlanEnd'}>{return {id:'stop-plan',type:'familyPlanEnd',month,sequence:1,dependsOn:[],planId:'plan'};}
function once(id='once',month=2,sequence=1):Extract<LifeEvent,{type:'oneOffCashflow'}>{return {id,type:'oneOffCashflow',month,sequence,dependsOn:[],flowId:id+'-flow',name:'一次收入',direction:'income',purpose:'gift',amount:0,memberId:'child'};}
function sourceStart():Extract<LifeEvent,{type:'incomeStart'}>{return {id:'source-start',type:'incomeStart',month:2,sequence:1,dependsOn:[],income:{id:'new-income',name:'新收入',kind:'side',amount:1000000,endMonth:null},memberId:null};}
function house():Extract<LifeEvent,{type:'buyHouse'}>{return {id:'house',type:'buyHouse',month:3,sequence:0,dependsOn:[],assetId:'home',name:'住宅',price:100000,downPayment:100000,fee:0,loan:null,holdingExpense:null,stopExpenseIds:['rent']};}
describe('family model lifecycle and reference validation',()=>{
 it('accepts explicit staged costs and independent debts without changing its input',()=>{const s=withPlan(),before=structuredClone(s),parsed=validateScenario(s);expect(parsed).toEqual(before);expect(s).toEqual(before);expect(parsed).not.toBe(s);expect(parsed.profile.liabilities.map(x=>x.id)).toEqual(['loan-a','loan-b']);});
 it('supports all fourteen registered payloads in their own valid scenarios',()=>{const examples:LifeEvent[]=[memberStart(),{id:'relation',type:'memberRelationChange',month:2,sequence:0,dependsOn:[],memberId:'child',relation:'other'},{id:'end-member',type:'memberEnd',month:2,sequence:0,dependsOn:[],memberId:'child'},once(),sourceStart(),{id:'expense-start',type:'expenseStart',month:2,sequence:0,dependsOn:[],expense:{id:'new-expense',name:'費用',kind:'dependent',amount:1,endMonth:null},memberId:'child'},{id:'income-end',type:'incomeEnd',month:2,sequence:0,dependsOn:[],incomeId:'salary'},{id:'expense-end',type:'expenseEnd',month:2,sequence:0,dependsOn:[],expenseId:'living'},familyPlan(),{id:'raise',type:'incomeChange',month:2,sequence:0,dependsOn:[],incomeId:'salary',amount:5500000},{id:'pause',type:'unemployment',month:2,sequence:0,dependsOn:[],incomeId:'salary',duration:2,replacementIncome:0},{id:'rent-change',type:'rentChange',month:2,sequence:0,dependsOn:[],expenseId:'rent',amount:0},house()];for(const e of examples){const s=familyScenario();s.events=[e];expect(()=>validateScenario(s)).not.toThrow();}const s=withPlan();s.events.push(stopPlan());expect(()=>validateScenario(s)).not.toThrow();expect(new Set([...examples,stopPlan()].map(e=>e.type)).size).toBe(14);});
 it('allows adjacent stages, explicit zero amounts and an exclusive H+1 endpoint',()=>{const s=withPlan(),p=familyPlan();p.stages.push({expenseId:'next-stage',name:'第二階段',startMonth:6,endMonth:13,amount:0});s.events=[p];expect(()=>validateScenario(s)).not.toThrow();});
 it('can explicitly stop a locked-origin plan before its first cost while ending the member',()=>{const s=withPlan();s.parentId='parent';s.forkMonth=2;s.events.push(stopPlan(3),{id:'member-end',type:'memberEnd',month:3,sequence:0,dependsOn:[],memberId:'child'});expect(()=>validateScenario(s)).not.toThrow();});
 it('accepts member and stage end in one candidate without implicitly ending the whole plan',()=>{const s=withPlan();s.events.push({id:'member-end',type:'memberEnd',month:4,sequence:0,dependsOn:[],memberId:'child'},{id:'stage-end',type:'expenseEnd',month:4,sequence:1,dependsOn:[],expenseId:'tuition'});expect(()=>validateScenario(s)).not.toThrow();});
 it('requires direct or transitive creation dependency when targeting a new same-month source',()=>{const s=familyScenario(),start=sourceStart(),change:LifeEvent={id:'new-raise',type:'incomeChange',month:2,sequence:2,dependsOn:[],incomeId:'new-income',amount:2};s.events=[start,change];expect(()=>validateScenario(s)).toThrow();change.dependsOn=['source-start'];expect(()=>validateScenario(s)).not.toThrow();const bridge:LifeEvent={id:'bridge',type:'memberRelationChange',month:2,sequence:3,dependsOn:['source-start'],memberId:'child',relation:'other'};change.dependsOn=['bridge'];s.events.push(bridge);expect(()=>validateScenario(s)).not.toThrow();});
 it('accepts same-month new member and plan only with an explicit creation dependency',()=>{const s=familyScenario(),start=memberStart(),plan=familyPlan();plan.memberId=start.memberId;plan.sequence=1;s.events=[start,plan];expect(()=>validateScenario(s)).toThrow();plan.dependsOn=[start.id];expect(()=>validateScenario(s)).not.toThrow();});
 it('separates opaque event and entity namespaces, including prototype-like IDs',()=>{const s=withPlan();s.profile.members![0].id='__proto__';const p=familyPlan();p.memberId='__proto__';p.planId='plan-event';s.events=[p];expect(()=>validateScenario(s)).not.toThrow();});
 it('validates history with its own members and IDs rather than borrowing current definitions',()=>{const s=withPlan(),old=withPlan();old.profile.members![0].id='older-member';const p=familyPlan();p.memberId='older-member';s.revision=2;s.history=[{revision:1,profile:old.profile,events:[p]}];expect(()=>validateScenario(s)).not.toThrow();s.history[0].events=[familyPlan()];expect(()=>validateScenario(s)).toThrow();});
 const invalid:Array<[string,(s:Scenario)=>void]>=[
 ['duplicate cross-category member ID',s=>{s.profile.members![0].id='salary';}],
 ['initial member starts in future',s=>{s.profile.members![0].startMonth=1;}],
 ['control character ID',s=>{s.profile.members![0].id='bad\n';}],
 ['empty member lifetime',s=>{s.profile.members![0].endMonth=0;}],
 ['lifetime beyond horizon',s=>{s.profile.members![0].endMonth=14;}],
 ['member ends before remaining costs',s=>{s.profile.members![0].endMonth=4;}],
 ['missing member',s=>{s.profile.members=[];}],
 ['stage before plan creation',s=>{const p=familyPlan();p.stages[0].startMonth=1;s.events=[p];}],
 ['overlapping original stages even if cancelled',s=>{const p=familyPlan();p.stages.push({expenseId:'overlap',name:'重疊',startMonth:4,endMonth:7,amount:0});s.events=[p,stopPlan(3)];}],
 ['stage empty interval',s=>{const p=familyPlan();p.stages[0].endMonth=3;s.events=[p];}],
 ['once before plan',s=>{const p=familyPlan();p.oneOffs[0].month=1;s.events=[p];}],
 ['once beyond horizon',s=>{const p=familyPlan();p.oneOffs[0].month=13;s.events=[p];}],
 ['duplicate stage and once ID',s=>{const p=familyPlan();p.oneOffs[0].flowId='tuition';s.events=[p];}],
 ['empty plan',s=>{const p=familyPlan();p.stages=[];p.oneOffs=[];s.events=[p];}],
 ['fractional money',s=>{s.profile.cash=0.5;}],
 ['negative once cost',s=>{const p=familyPlan();p.oneOffs[0].amount=-1;s.events=[p];}],
 ['aggregate initial money cap',s=>{s.profile.incomes[0].amount=1000000000000;}],
 ['memberEnd alone must not cancel plan',s=>{s.events.push({id:'end',type:'memberEnd',month:4,sequence:0,dependsOn:[],memberId:'child'});}],
 ['end plan at creation month',s=>{s.events.push(stopPlan(2));}],
 ['repeated end plan',s=>{s.events.push(stopPlan(4),{...stopPlan(5),id:'again'});}],
 ['end missing plan',s=>{s.events.push({...stopPlan(),planId:'missing'});}],
 ['oneoff at member exclusive end',s=>{s.events=[];s.profile.members![0].endMonth=3;s.events.push(once('one',3));}],
 ['member-linked source exceeds member lifetime',s=>{s.events=[];s.profile.members![0].endMonth=3;s.events.push({...sourceStart(),memberId:'child'});}],
 ['wrong type for income target',s=>{s.events=[{id:'bad',type:'incomeEnd',month:3,sequence:0,dependsOn:[],incomeId:'rent'}];}],
 ['same-month source start and end',s=>{s.events=[sourceStart(),{id:'end',type:'incomeEnd',month:2,sequence:2,dependsOn:['source-start'],incomeId:'new-income'}];}],
 ['source end after scheduled end',s=>{s.events=[];s.profile.incomes[0].endMonth=3;s.events.push({id:'end',type:'incomeEnd',month:3,sequence:0,dependsOn:[],incomeId:'salary'});}],
 ['rent stopped twice',s=>{s.events=[house(),{id:'end',type:'expenseEnd',month:3,sequence:1,dependsOn:[],expenseId:'rent'}];}],
 ['rent change on purchase stop month',s=>{s.events=[house(),{id:'rent-change',type:'rentChange',month:3,sequence:1,dependsOn:[],expenseId:'rent',amount:1}];}],
 ['member relation at ended month',s=>{s.events=[];s.profile.members![0].endMonth=3;s.events.push({id:'relation',type:'memberRelationChange',month:3,sequence:0,dependsOn:[],memberId:'child',relation:'spouse'});}],
 ['repeated same-month relation',s=>{s.events=[];s.events.push({id:'a',type:'memberRelationChange',month:3,sequence:0,dependsOn:[],memberId:'child',relation:'spouse'},{id:'b',type:'memberRelationChange',month:3,sequence:1,dependsOn:[],memberId:'child',relation:'other'});}],
 ['duplicate same-month sequence',s=>{s.events.push(once('once',2,0));}],
 ['duplicate event ID',s=>{s.events.push(once('plan-event',3,1));}],
 ['missing dependency',s=>{s.events[0].dependsOn=['missing'];}],
 ['duplicate dependency',s=>{s.events.push(once('earlier',1));s.events[0].dependsOn=['earlier','earlier'];}],
 ['future dependency',s=>{s.events.push(once('later',3));s.events[0].dependsOn=['later'];}],
 ['later same-month financial phase',s=>{s.events.push(once());s.events[0].dependsOn=['once'];}],
 ['cycle',s=>{s.events=[{...once('a',2,0),dependsOn:['b']},{...once('b',2,1),dependsOn:['a']}];}],
 ['implicit asset termination',s=>{s.profile.assets=[{id:'asset',name:'資產',kind:'other',startMonth:0,endMonth:3,openingValue:1}];}],
 ['future collateral for initial debt',s=>{s.events=[house()];s.profile.liabilities[0].securedAssetId='home';}],
 ['first payment beyond horizon',s=>{s.profile.liabilities[0].schedule!.firstPaymentMonth=13;}],
 ['unfunded house',s=>{s.events=[{...house(),downPayment:0}];}],
 ['invalid branch',s=>{s.parentId='parent';}],
 ['terminal branch point',s=>{s.parentId='parent';s.forkMonth=12;}],
 ['self branch',s=>{s.parentId=s.id;s.forkMonth=1;}],
 ['future history revision',s=>{s.history=[{revision:1,profile:structuredClone(s.profile),events:[]}];}],
 ['duplicate history revision',s=>{s.revision=2;const h={revision:1,profile:structuredClone(s.profile),events:[]};s.history=[h,h];}],
 ['nested capacity bypass',s=>{s.profile.age=18;s.events=Array.from({length:7},(_,i)=>({...familyPlan(),id:'p'+i,planId:'plan'+i,month:1,sequence:i,oneOffs:[],stages:Array.from({length:20},(_,j)=>({expenseId:`e${i}-${j}`,name:'費用',startMonth:2+j*2,endMonth:3+j*2,amount:0}))}));}]
 ];
 it.each(invalid)('rejects %s without modifying input',(_name,change)=>{const s=withPlan();change(s);const before=structuredClone(s);expect(()=>validateScenario(s)).toThrow();expect(s).toEqual(before);});
 it('accepts a plan containing only a once cost and a cost at the final modeled month',()=>{const s=familyScenario(),p=familyPlan();p.stages=[];p.oneOffs[0].month=12;s.events=[p];expect(()=>validateScenario(s)).not.toThrow();p.oneOffs[0].month=13;expect(()=>validateScenario(s)).toThrow();});
 it('requires explicit source end alongside member end for a linked future income',()=>{const s=familyScenario(),start=sourceStart();start.memberId='child';s.events=[start,{id:'member-end',type:'memberEnd',month:4,sequence:0,dependsOn:[],memberId:'child'}];expect(()=>validateScenario(s)).toThrow();s.events.push({id:'source-end',type:'incomeEnd',month:4,sequence:1,dependsOn:[],incomeId:'new-income'});expect(()=>validateScenario(s)).not.toThrow();s.events.push({id:'raise',type:'incomeChange',month:4,sequence:2,dependsOn:[],incomeId:'new-income',amount:1});expect(()=>validateScenario(s)).toThrow();});
 it('rejects a cost before a future member exists even if the definition appears in the same file',()=>{const s=familyScenario(),start=memberStart();start.month=3;s.events=[start,{...once(),memberId:start.memberId}];expect(()=>validateScenario(s)).toThrow();});
 it('does not allow explicit stage termination after the enclosing plan is already stopped',()=>{const s=withPlan();s.events.push(stopPlan(3),{id:'stage-end',type:'expenseEnd',month:4,sequence:1,dependsOn:[],expenseId:'tuition'});expect(()=>validateScenario(s)).toThrow();});
 it('rejects direct self-dependency and same-target duplicate changes',()=>{const s=familyScenario(),e=once();e.dependsOn=[e.id];s.events=[e];expect(()=>validateScenario(s)).toThrow();const change:LifeEvent={id:'a',type:'incomeChange',month:2,sequence:0,dependsOn:[],incomeId:'salary',amount:1};s.events=[change,{...change,id:'b',sequence:1}];expect(()=>validateScenario(s)).toThrow();});
 it('allows adjacent pauses and rejects overlap on only the selected source',()=>{const s=familyScenario(),pause:LifeEvent={id:'a',type:'unemployment',month:2,sequence:0,dependsOn:[],incomeId:'salary',duration:2,replacementIncome:0};s.events=[pause,{...pause,id:'b',month:4}];expect(()=>validateScenario(s)).not.toThrow();s.events[1].month=3;expect(()=>validateScenario(s)).toThrow();s.events[1]={...pause,id:'b',incomeId:'side',sequence:1};expect(()=>validateScenario(s)).not.toThrow();});
 it('counts once definitions across all plans rather than accepting a nested capacity bypass',()=>{const s=familyScenario();s.events=Array.from({length:7},(_,i)=>({...familyPlan(),id:'p'+i,planId:'plan'+i,month:1,sequence:i,stages:[],oneOffs:Array.from({length:20},(_,j)=>({flowId:`f${i}-${j}`,name:'費用',month:2,amount:0}))}));expect(()=>validateScenario(s)).toThrow('120');});
 it('revalidates a historical branch point against that history age',()=>{const s=familyScenario();s.profile.age=88;s.parentId='parent';s.forkMonth=13;s.revision=2;const old=familyScenario();s.history=[{revision:1,profile:old.profile,events:[]}];expect(()=>validateScenario(s)).toThrow('歷史分支點');});
 it('lists all member/plan/stage/once/dependency references without conflating event IDs',()=>{const s=withPlan();s.events.push(stopPlan());const refs=getReferences(s.profile,s.events);expect(refs.filter(r=>r.targetId==='child').map(r=>r.ownerId)).toEqual(['plan','tuition','registration']);expect(refs).toContainEqual(expect.objectContaining({ownerEventId:'stop-plan',targetId:'plan',targetKind:'plan'}));s.events[0].dependsOn=['child'];expect(getReferences(s.profile,s.events)).toContainEqual(expect.objectContaining({targetId:'child',targetKind:'event'}));expect(()=>validateScenario(s)).toThrow();});
 it('rejects unknown fields, types, versions and missing explicit bindings',()=>{const s=withPlan();for(const candidate of [{...s,engineVersion:'4.1.0'},{...s,profile:{...s.profile,income:1}},{...s,events:[{...once(),memberId:undefined}]},{...s,events:[{...familyPlan(),version:2}]},{...s,events:[{...familyPlan(),type:'retirement'}]},{...s,events:[{...once(),purpose:'loan'}]}])expect(()=>validateScenario(candidate)).toThrow();});
});
