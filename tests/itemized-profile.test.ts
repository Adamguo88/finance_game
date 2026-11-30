import {describe,it,expect} from 'vitest';
import {itemizedFixture} from './fixtures/itemized';
import {createV3StateEditSession} from '../src/domain/event-preview-v3';
import {itemReferencesV3,resolveItemReferencesV3} from '../src/domain/itemized-references';
import {forkV3Scenario} from '../src/domain/scenarios-v3';
import {parseProjectV5} from '../src/domain/project-v5';
import {readProfileFormV3} from '../src/app/itemized-profile-form';
import type {LifeEventV3} from '../src/domain/model-v3';
const basis={scenarioId:'root',revision:1};
const event:LifeEventV3={id:'pause',type:'unemployment',version:2,month:2,sequence:0,dependsOn:[],incomeId:'salary',duration:2,replacementIncome:0};
describe('initial itemized state and explicit references',()=>{
 it('reassigns removed salary to side in one revision, preserves two independent debt schedules and complete history',()=>{
  const p=itemizedFixture(),s=p.scenarios[0];s.events=[event];const original=structuredClone(p),profile=structuredClone(s.profile);profile.incomes=profile.incomes.filter(x=>x.id!=='salary');
  const refs=itemReferencesV3(s.profile,s.events);expect(refs[0]).toMatchObject({targetId:'salary',ownerId:'pause',kind:'income'});
  expect(()=>resolveItemReferencesV3(s.profile,profile,s.events,{})).toThrow('重新指定');
  const update=resolveItemReferencesV3(s.profile,profile,s.events,{[refs[0].key]:'side'}),session=createV3StateEditSession(p,basis,update),preview=session.getPreview();
  expect(preview.months[1].after.income).toBe(1000000);expect(preview.months[2].after.income).toBe(0);expect(preview.months[4].after.income).toBe(1000000);
  expect(preview.months[1].after.payment).toBe(10000);expect(preview.months[2].after.payment).toBe(30000);
  const next=session.confirm(p).scenarios[0];expect(next.revision).toBe(2);expect(next.profile.version).toBe(2);expect(next.history).toEqual([{revision:1,profile:s.profile,events:s.events}]);expect(p).toEqual(original);expect(parseProjectV5({...p,scenarios:[next]}).scenarios[0]).toEqual(next);
 });
 it('rejects wrong-kind replacements and ended targets without modifying original data',()=>{
  const p=itemizedFixture(),s=p.scenarios[0];s.events=[event];const profile=structuredClone(s.profile);profile.incomes.shift();const ref=itemReferencesV3(s.profile,s.events)[0];
  expect(()=>resolveItemReferencesV3(s.profile,profile,s.events,{[ref.key]:'rent'})).toThrow('無效');profile.incomes[0].endMonth=2;expect(()=>createV3StateEditSession(p,basis,resolveItemReferencesV3(s.profile,profile,s.events,{[ref.key]:'side'}))).toThrow('已終止');expect(s.profile.incomes).toHaveLength(2);
 });
 it('lists both rent-change and purchase-stop references and rejects duplicate stop targets atomically',()=>{
  const p=itemizedFixture(),s=p.scenarios[0];s.profile.expenses.push({...s.profile.expenses[1],id:'rent2',name:'第二租金'});
  s.events=[{id:'rent-change',type:'rentChange',version:2,month:1,sequence:0,dependsOn:[],expenseId:'rent',amount:1200000},{id:'house',type:'buyHouse',version:3,month:3,sequence:0,dependsOn:[],assetId:'house-asset',name:'住宅',price:10000,downPayment:10000,fee:0,loan:null,holdingExpense:null,stopExpenseIds:['rent','rent2']}];
  const profile=structuredClone(s.profile);profile.expenses=profile.expenses.filter(x=>x.id!=='rent');const refs=itemReferencesV3(s.profile,s.events);expect(refs.filter(r=>r.targetId==='rent')).toHaveLength(2);
  const update=resolveItemReferencesV3(s.profile,profile,s.events,Object.fromEntries(refs.filter(r=>r.targetId==='rent').map(r=>[r.key,'rent2'])));expect(()=>createV3StateEditSession(p,basis,update)).toThrow();expect(s.profile.expenses).toHaveLength(3);
 });
 it('requires explicit collateral reassignment and leaves removed liabilities with no lingering references',()=>{
  const p=itemizedFixture(),s=p.scenarios[0],asset={id:'asset',name:'原資產',kind:'other' as const,startMonth:0,endMonth:null,openingValue:10000};s.profile.assets=[asset,{...asset,id:'new-asset'}];s.profile.liabilities[0].securedAssetId='asset';const profile=structuredClone(s.profile);profile.assets.shift();const ref=itemReferencesV3(s.profile,s.events)[0];
  const update=resolveItemReferencesV3(s.profile,profile,s.events,{[ref.key]:'new-asset'});const next=createV3StateEditSession(p,basis,update).confirm(p).scenarios[0];if(next.engineVersion!=='3.0.0')throw Error('fixture');expect(next.profile.liabilities[0].securedAssetId).toBe('new-asset');profile.liabilities.shift();expect(()=>resolveItemReferencesV3(s.profile,profile,[],{})).not.toThrow();
 });
 it('rejects profile edits in child, preserves parent, and invalidates stale or cancelled confirmation',()=>{
  const p=itemizedFixture(),branched=forkV3Scenario(p,basis,'child','分支',1),profile=structuredClone(p.scenarios[0].profile);profile.cash+=1;
  expect(()=>createV3StateEditSession(branched,{scenarioId:'child',revision:1},{profile})).toThrow('分支');
  const session=createV3StateEditSession(branched,basis,{profile}),changed=structuredClone(branched);changed.scenarios[1].name='已改';expect(()=>session.confirm(changed)).toThrow('工作資料');session.cancel();expect(()=>session.confirm(branched)).toThrow('取消');expect(branched.scenarios[0]).toEqual(p.scenarios[0]);
 });
 it('reports both horizons when changing age, compares only shared months and validates full new horizon',()=>{
  const p=itemizedFixture(),profile=structuredClone(p.scenarios[0].profile);profile.age=88;let preview=createV3StateEditSession(p,basis,{profile}).getPreview();expect(preview.summary).toMatchObject({beforeHorizon:12,afterHorizon:24,monthsCompared:13});expect(preview.fullPeriod).toHaveLength(25);expect(preview.fullPeriod[24].before).toBeNull();expect(preview.fullPeriod[24].after?.cash).toBeGreaterThan(0);
  const extended=createV3StateEditSession(p,basis,{profile}).confirm(p);profile.age=89;preview=createV3StateEditSession(extended,{scenarioId:'root',revision:2},{profile:{...profile,version:2}}).getPreview();expect(preview.summary).toMatchObject({beforeHorizon:24,afterHorizon:12,monthsCompared:13});
 });
 it('preserves no-op state and rejects scientific money or fractional months in form input',()=>{
  const p=itemizedFixture();expect(createV3StateEditSession(p,basis,{profile:p.scenarios[0].profile}).confirm(p)).toEqual(p);
  const data=new FormData();data.set('age','89');data.set('cash','1e3');expect(()=>readProfileFormV3(p.scenarios[0].profile,data)).toThrow();data.set('age','89.1');expect(()=>readProfileFormV3(p.scenarios[0].profile,data)).toThrow('完整整數');
 });
});
