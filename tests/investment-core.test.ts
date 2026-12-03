import {it,expect} from 'vitest';
import reference from '../docs/fixtures/pc-event-contract.json';
import {simulate} from '../src/domain/engine';
import {validateScenario,getReferences,type LifeEvent} from '../src/domain/model';
import {investmentFixture,investmentAsset,returnEvent,transferEvent} from './fixtures/investment';
import {reassignReferences,referenceKey} from '../src/domain/item-references';
import {changeEvents,forkScenario} from '../src/domain/scenarios';
import {exportProject,importProject} from '../src/domain/project';
const base={month:1,sequence:0,dependsOn:[]};
const codes=['investment-opening-value-only','investment-redemption-not-income','investment-loss','investment-total-loss','valuation-round-value-before-delta','inflation-explicit-amount-wins','variable-rate-recast','asset-revaluation-not-cash'];
for(const c of reference.cases.filter(x=>codes.includes(x.id)))it(`production adapter preserves ${c.id} fixed expected`,()=>{
 const p=investmentFixture(),s=p.scenarios[0],n=(k:string)=>(c.inputs as Record<string,unknown>)[k] as number;let actual:unknown;
 if(c.operation==='invest'){
  s.profile.cash=n('cash');s.profile.assets=[{...investmentAsset,openingValue:n('asset')}];s.events=[{...returnEvent,monthlyRatePpm:n('monthlyBps')*100},{...transferEvent,direction:(c.inputs as {direction:'in'|'out'}).direction,amount:n('amount'),fee:n('fee')}];
  const r=simulate(s,1)[1];actual={cash:r.cash,asset:r.assets,netWorth:r.netWorth,valuationGain:r.effects.reduce((n,e)=>n+e.amount,0),income:r.income};
 }else if(c.operation==='return'){
  s.profile.assets=[{...investmentAsset,openingValue:n('asset')}];s.events=[{...returnEvent,monthlyRatePpm:n('monthlyBps')*100}];const r=simulate(s,1)[1];actual={asset:r.assets,valuationGain:r.effects[0].amount,cashChange:r.cashFlow};
 }else if(c.operation==='inflation'){
  s.profile.expenses=[{id:'living',name:'生活',kind:'living',amount:n('base'),startMonth:0,endMonth:null},{id:'rent',name:'租金',kind:'rent',amount:n('rent'),startMonth:0,endMonth:null}];
  s.events=[{...base,id:'inflate',type:'expenseInflation',expenseIds:['living'],monthlyRatePpm:n('monthlyBps')*100,endMonth:4},{id:'budget',type:'retirement',month:n('overrideMonth'),sequence:0,dependsOn:[],name:'明確預算',stopIncomeIds:[],startIncomes:[],budgetChanges:[{expenseId:'living',amount:n('overrideAmount')}]}];const rows=simulate(s,n('horizon')).slice(1);actual={selectedExpense:rows.map(r=>r.items.expenses.living.value),totalExpense:rows.map(r=>r.expenses)};
 }else if(c.operation==='rateChange'){
  s.profile.liabilities=[{id:'loan',name:'可變貸款',kind:'amortizing',openingBalance:n('principal'),startMonth:0,endMonth:null,securedAssetId:null,schedule:{annualRatePpm:0,rateMode:'variable',firstPaymentMonth:1,termMonths:n('term')}}];s.events=[{...base,id:'rate',type:'loanRateChange',liabilityId:'loan',annualRatePpm:n('annualBps')*100}];const rows=simulate(s,2).slice(1);actual={payment:rows.map(r=>r.payment),interest:rows.map(r=>r.interest),balance:rows.map(r=>r.debt)};
 }else{
  s.profile.assets=[{...investmentAsset,kind:'other',openingValue:n('oldValue')}];s.events=[{...base,id:'price',type:'assetRevalue',assetId:'asset',value:n('newValue')}];const rows=simulate(s,1);actual={asset:rows[1].assets,netWorthChange:rows[1].netWorth-rows[0].netWorth,cashChange:rows[1].cashFlow};
 }
 expect(actual).toEqual(c.expected);
});
it('new investment requires explicit same-month dependency and earns returns only next month',()=>{
 const p=investmentFixture([{...base,id:'start',type:'investmentStart',assetId:'asset',name:'新投資'},{...transferEvent,dependsOn:['start'],fee:0},{...returnEvent,id:'next-return',month:2,monthlyRatePpm:10000}]);const rows=simulate(p.scenarios[0],2);expect(rows[1]).toMatchObject({assets:500000,cash:-500000,income:0});expect(rows[2]).toMatchObject({assets:505000,cash:-500000,income:0});
 p.scenarios[0].events[1].dependsOn=[];expect(()=>validateScenario(p.scenarios[0])).toThrow(/依賴/);
});
it('multiple transfers obey ready dependencies before sequence and reject an early oversized redemption',()=>{
 const p=investmentFixture([{...transferEvent,fee:0,sequence:9},{...transferEvent,id:'redeem',direction:'out',amount:1200000,fee:0,sequence:0,dependsOn:['transfer']}]);p.scenarios[0].profile.assets=[{...investmentAsset}];expect(simulate(p.scenarios[0],1)[1]).toMatchObject({assets:300000,cash:700000});p.scenarios[0].events[1].dependsOn=[];expect(()=>simulate(p.scenarios[0],1)).toThrow(/贖回/);
});
it('future assumption termination preserves past, compounds from the current value and isolates forks',()=>{
 const p=investmentFixture([returnEvent]);p.scenarios[0].profile.assets=[{...investmentAsset}];const f=forkScenario(p,{scenarioId:'root',revision:1},'child','未來假設',1),child=f.scenarios[1];
 const events:LifeEvent[]=[...child.events,{id:'end',type:'assumptionEnd',assumptionEventId:'return',month:2,sequence:0,dependsOn:[]},{...returnEvent,id:'replacement',month:2,sequence:1,monthlyRatePpm:-100000,endMonth:4}];
 const changed=changeEvents(f,{scenarioId:'child',revision:child.revision},events),rows=simulate(changed.scenarios[1],3);expect(rows[1].assets).toBe(1010000);expect(rows[2].assets).toBe(909000);expect(rows[3].assets).toBe(818100);expect(rows[2].assumptions.return).toMatchObject({active:false,endedByEventId:'end'});expect(rows[1].assumptions.return.endedByEventId).toBeNull();expect(changed.scenarios[0]).toEqual(p.scenarios[0]);expect(changed.scenarios[1].history).toHaveLength(1);expect(importProject(exportProject(changed))).toEqual(changed);
 expect(()=>changeEvents(f,{scenarioId:'child',revision:child.revision},[{...returnEvent,endMonth:2}])).toThrow(/不可修改/);
});
for(const [name,patch]of [ ['below minus100',{monthlyRatePpm:-1000001}],['fractional',{monthlyRatePpm:0.5}],['late end',{endMonth:14}],['empty interval',{endMonth:1}],['new monthly asset',{month:0}] ] as const)it(`rejects ${name}`,()=>{const p=investmentFixture([{...returnEvent,...patch}]);p.scenarios[0].profile.assets=[{...investmentAsset}];expect(()=>simulate(p.scenarios[0],1)).toThrow();});
it('rejects overlaps, valuation collisions and post-sale references; explicit end resolves a future sale',()=>{
 const p=investmentFixture([returnEvent,{...returnEvent,id:'overlap',sequence:1}]);p.scenarios[0].profile.assets=[{...investmentAsset}];expect(()=>simulate(p.scenarios[0],1)).toThrow(/重疊/);
 p.scenarios[0].events=[returnEvent,{...base,id:'sale',type:'sellAsset',assetId:'asset',price:0,fee:0,settlements:[],stopExpenseIds:[],month:3}];expect(()=>simulate(p.scenarios[0],3)).toThrow(/期間/);
 p.scenarios[0].events.push({...base,id:'end',type:'assumptionEnd',assumptionEventId:'return',month:3,sequence:1});expect(simulate(p.scenarios[0],3)[3].assets).toBe(0);
 p.scenarios[0].profile.assets[0].kind='other';p.scenarios[0].events=[{...returnEvent,type:'assetGrowth'},{...base,id:'price',type:'assetRevalue',assetId:'asset',value:1,sequence:1}];expect(()=>simulate(p.scenarios[0],1)).toThrow(/互斥/);
});
it('keeps full loss zero until an explicit deposit and checks valuation overflow',()=>{
 const p=investmentFixture([{...returnEvent,monthlyRatePpm:-1000000},{...transferEvent,month:2,fee:0}]);p.scenarios[0].profile.assets=[{...investmentAsset}];const rows=simulate(p.scenarios[0],3);expect(rows.map(r=>r.assets)).toEqual([1000000,0,500000,0]);
 p.scenarios[0].events=[{...returnEvent,monthlyRatePpm:1000000,endMonth:null}];p.scenarios[0].profile.age=88;p.scenarios[0].profile.assets[0].openingValue=1000000000000;expect(()=>simulate(p.scenarios[0],24)).toThrow(/安全/);
});
it('does not silently change fixed-rate or zero-balance loans',()=>{
 const p=investmentFixture([{...base,id:'rate',type:'loanRateChange',liabilityId:'loan',annualRatePpm:100000}]);p.scenarios[0].profile.liabilities=[{id:'loan',name:'固定',kind:'amortizing',openingBalance:100,startMonth:0,endMonth:null,securedAssetId:null,schedule:{annualRatePpm:0,rateMode:'fixed',firstPaymentMonth:1,termMonths:1}}];expect(()=>simulate(p.scenarios[0],1)).toThrow(/可變/);p.scenarios[0].profile.liabilities[0].schedule!.rateMode='variable';p.scenarios[0].events[0].month=2;expect(()=>simulate(p.scenarios[0],2)).toThrow(/清償/);
});
it('references can swap explicitly selected inflation slots without losing their original identity',()=>{
 const p=investmentFixture([{...base,id:'inflation',type:'expenseInflation',expenseIds:['a','b'],monthlyRatePpm:10000,endMonth:3}]);p.scenarios[0].profile.expenses=['a','b'].map(id=>({id,name:id,kind:'living',amount:100,startMonth:0,endMonth:null}));const refs=getReferences(p.scenarios[0].profile,p.scenarios[0].events),next=reassignReferences(p.scenarios[0].profile,p.scenarios[0].events,Object.fromEntries(refs.map(r=>[referenceKey(r),r.targetId==='a'?'b':'a'])));expect(next.events[0]).toMatchObject({expenseIds:['b','a']});expect(p.scenarios[0].events[0]).toMatchObject({expenseIds:['a','b']});
});
it('defers loan interest until first payment while storing the explicit new rate',()=>{
 const p=investmentFixture([{...base,id:'rate',type:'loanRateChange',liabilityId:'loan',annualRatePpm:120000}]);p.scenarios[0].profile.liabilities=[{id:'loan',name:'可變',kind:'amortizing',openingBalance:100000,startMonth:0,endMonth:null,securedAssetId:null,schedule:{annualRatePpm:0,rateMode:'variable',firstPaymentMonth:3,termMonths:2}}];const rows=simulate(p.scenarios[0],4);expect(rows[1]).toMatchObject({debt:100000,payment:0,interest:0});expect(rows[2].items.liabilities.loan.loan).toMatchObject({annualRatePpm:120000,remainingTerm:2,scheduledPayment:50751});expect(rows[3]).toMatchObject({payment:50751,interest:1000,debt:50249});expect(rows[4]).toMatchObject({payment:50751,interest:502,debt:0});
});
it('selected premium inflation uses actual costs and explicit budgets win regardless of sequence',()=>{
 const p=investmentFixture([{...base,id:'policy',type:'policyStart',policyId:'policy',name:'保障',endMonth:null,coveredKinds:['medical'],deductible:0,shareBps:0,cap:0,premium:{expenseId:'premium',name:'保費',amount:100}},{...base,id:'inflate',type:'expenseInflation',expenseIds:['premium'],monthlyRatePpm:10000,endMonth:5,sequence:1,dependsOn:['policy']},{...base,id:'budget',type:'retirement',month:3,sequence:8,name:'明確預算',stopIncomeIds:[],startIncomes:[],budgetChanges:[{expenseId:'premium',amount:200}]}]);const rows=simulate(p.scenarios[0],4);expect(rows.slice(1).map(r=>r.insurance.policies.policy.monthPremium)).toEqual([100,101,200,202]);expect(rows[4].insurance.policies.policy.paidPremium).toBe(603);
});
for(const event of [
 {...base,id:'end',type:'assumptionEnd',assumptionEventId:'missing'},
 {...base,id:'end',type:'assumptionEnd',assumptionEventId:'return'},
 {...base,id:'bad-inflation',type:'expenseInflation',expenseIds:['absent'],monthlyRatePpm:0,endMonth:null},
] as LifeEvent[])it(`rejects invalid assumption reference ${event.id} ${event.type}`,()=>{const p=investmentFixture([returnEvent,{...event,sequence:1}]);p.scenarios[0].profile.assets=[{...investmentAsset}];expect(()=>simulate(p.scenarios[0],1)).toThrow();});
it('noninvestment asset growth ends without undoing gains and later explicit price is noncash',()=>{
 const p=investmentFixture([{...returnEvent,type:'assetGrowth',endMonth:3},{...base,id:'price',type:'assetRevalue',assetId:'asset',value:800000,month:3}]);p.scenarios[0].profile.assets=[{...investmentAsset,kind:'property'}];const rows=simulate(p.scenarios[0],4);expect(rows.map(r=>r.assets)).toEqual([1000000,1010000,1020100,800000,800000]);expect(rows.every(r=>r.cash===0&&r.income===0&&r.cashFlow===0)).toBe(true);expect(rows[3].effects).toEqual([{sourceId:'price',entityId:'asset',kind:'assetRevalue',amount:-220100}]);
});
it('a changed variable rate affects same-month full payoff interest once',()=>{
 const p=investmentFixture([{...base,id:'rate',type:'loanRateChange',liabilityId:'loan',annualRatePpm:120000},{...base,id:'payoff',type:'loanPayoff',liabilityId:'loan',fee:0,sequence:1}]);p.scenarios[0].profile.liabilities=[{id:'loan',name:'可變',kind:'amortizing',openingBalance:100000,startMonth:0,endMonth:null,securedAssetId:null,schedule:{annualRatePpm:0,rateMode:'variable',firstPaymentMonth:1,termMonths:2}}];const r=simulate(p.scenarios[0],1)[1];expect(r).toMatchObject({cash:-101000,debt:0,payment:101000,interest:1000});expect(r.flows.filter(f=>f.category==='interest')).toHaveLength(1);
});
it('future termination can resolve a short expense source but duplicate endings stay invalid',()=>{
 const inflation:LifeEvent={...base,id:'inflation',type:'expenseInflation',expenseIds:['living'],monthlyRatePpm:10000,endMonth:null},end:LifeEvent={id:'end',type:'assumptionEnd',assumptionEventId:'inflation',month:3,sequence:0,dependsOn:[]};const p=investmentFixture([inflation]);p.scenarios[0].profile.expenses=[{id:'living',name:'生活',kind:'living',amount:100,startMonth:0,endMonth:3}];expect(()=>simulate(p.scenarios[0],3)).toThrow(/期間/);p.scenarios[0].events.push(end);expect(simulate(p.scenarios[0],3).map(r=>r.expenses)).toEqual([0,101,102,0]);p.scenarios[0].events.push({...end,id:'twice',month:2});expect(()=>simulate(p.scenarios[0],3)).toThrow(/重複/);
});
