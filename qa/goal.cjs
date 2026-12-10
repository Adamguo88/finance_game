'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),G=require('../src/goal.js');
const {DAY,WEEK,newState,newWeek,advance,action}=E;
function seed(){
 const s=newState();s.t=71*DAY+420;s.agenda=[];s.cash=87500;s.shop.leased=true;s.growth={bay:'sold',done:2};
 Object.assign(s.lots.high,{stage:'ready',level:1,revision:3,kind:'house',tenant:true,lease:{mode:'agent'}});
 return s;
}
const choose=(s,kind,property)=>action(s,'goalsStart',{site:'hall',kind,property});
const h={DAY,WEEK};
const row=(s,id)=>G.goalRows(s).find(x=>x.id===id);
{
 const s=newState();A.notEqual(choose(s,'reserve'),'');A.equal(s.cash,60000);
 const a=newWeek('weekday');A.notEqual(choose(a,'reserve'),'');
}
{
 const s=seed();A.equal(choose(s,'reserve'),'');const g=s.goal;
 A.equal(s.cash,87500);A.equal(g.floor,63000);A.notEqual(choose(s,'service'),'');
 s.cash=62000;advance(s,72*DAY+300);
 A.deepEqual(g.breach,{at:72*DAY+300,cash:62000});
 s.cash=110000;G.goalWages(s,9000);s.earn+=2560;G.goalAfter(s,{k:'tenant',target:'high',at:s.t},0);
 advance(s,g.end);
 A.equal(g.state,'missed');A.equal(row(s,'gain').ok,true);A.equal(row(s,'floor').ok,false);A.equal(g.sampled,14);
 A.equal(s.cash,110000,'goals never pay or seize anything');
}
{
 const s=seed();A.equal(choose(s,'reserve'),'');
 A.equal(action(s,'loan'),'');A.equal(s.goal.debt,true);
 A.equal(s.earn,0,'new credit is not revenue');
 A.equal(action(s,'goalsDrop',{site:'hall',id:s.goal.id}),'');
 A.equal(s.goal.state,'cancelled');A(!s.agenda.some(e=>e.k==='goals-sample'));
 A.notEqual(choose(s,'service'),'');advance(s,s.t+DAY);
 A.equal(choose(s,'service'),'');A.equal(s.agenda.filter(e=>e.k==='goals-sample').length,14);
}
{
 const s=seed();A.equal(choose(s,'service'),'');const g=s.goal;
 const old={begin:g.start-1,m:'dinner',sold:6,total:6000,cogs:3000,fee:0};
 G.goalSale(s,old);A.equal(row(s,'dinner').now,0);
 for(const m of ['am','noon','dinner','pm'])G.goalSale(s,{...old,begin:g.start,m});
 s.earn+=16000;G.goalAfter(s,{k:'growth-pay',at:s.t},0);
 A.equal(row(s,'work').now,1);
 s.earn+=2560;G.goalAfter(s,{k:'tenant',target:'high',at:s.t},16000);
 advance(s,g.end);
 A.equal(g.state,'won');A.equal(s.cash,87500);A.equal(s.receipts.filter(x=>x.data?.title==='兩週目標達成').length,1);
 advance(s,s.t+DAY);A.equal(s.receipts.filter(x=>x.data?.title==='兩週目標達成').length,1);
 A.equal(choose(s,'service'),'','may choose again without a new save');
}
{
 const s=seed();s.lots.high.tenant=false;s.lots.high.lease=null;
 A.equal(choose(s,'upgrade','high'),'');s.lots.high.level=2;
 G.goalAfter(s,{k:'build',target:'high',at:s.t+600},0,1);
 A.equal(row(s,'build').ok,true);
 s.earn+=2560;G.goalAfter(s,{k:'tenant',target:'low',at:s.t+900},0,1);
 A.equal(row(s,'rent').now,0);
 s.lots.high.revision=9;
 s.earn+=2560;G.goalAfter(s,{k:'tenant',target:'high',at:s.t+900},2560,1);
 A.equal(row(s,'rent').now,0,'cannot substitute a repurchased lot');
}
{
 const s=seed();A.equal(choose(s,'reserve'),'');
 Object.assign(s.lots.low,{stage:'ready',kind:'house',level:1});
 A.equal(action(s,'sell','low'),'');const due=s.agenda.find(e=>e.k==='estateSale');A(due);
 advance(s,due.at);
 A(s.goal.assetCash>8000);A.equal(row(s,'gain').now,0);A.equal(row(s,'lines').now,0);
}
console.log('PASS goals: optional free entry, real-source counts, daily reserve, new-debt flag, stale-timer cancellation, same-asset rent, no sale boost, and open-ended play.');
