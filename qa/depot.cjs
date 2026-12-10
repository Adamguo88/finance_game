'use strict';
const A=require('node:assert/strict'),e=require('../src/engine'),d=require('../src/depot'),g=require('../src/growth'),{cashWeek}=require('../src/cashwave');
const H={DAY:e.DAY,WEEK:e.WEEK,dutyAllowed:e.dutyAllowed};
function ok(s,k,v,site='garage'){A.equal(e.action(s,k,{site,...v}),'',k);}
function base(){
 const s=e.newState();s.t=48*e.DAY+300;s.cash=200000;s.agenda=[];
 s.lots.high.stage='ready';s.lots.low.stage='ready';
 s.workshop={report:{client:1},closed:false};
 ok(s,'wsGrowJoin',{});s.growth.done=2;s.growth.bay='open';
 return s;
}
function order(s,mode){
 ok(s,'dpOrder',{mode});return s.depot.pending;
}
function pickup(s,p){
 e.advance(s,p.at);A(!d.depotKit(s));
 ok(s,'dpPickup',{id:p.id},p.site);
}
{
 const s=base(),o=order(s,'small');A.equal(s.cash,183500);
 A(!d.depotKit(s));
 A.notEqual(e.action(s,'dpPickup',{site:'market',id:o.id}),'');
 pickup(s,o);A.equal(s.cash,183500);A.equal(d.depotKit(s).n,1);
 A(!s.depot.pending);A.notEqual(e.action(s,'dpPickup',{site:'market',id:o.id}),'');
 const x=g.growthOffer(s,H);ok(s,'wsGrowAccept',{i:x.i});
 const direct=g.growthRun(s,x,'self','matched',H,'cash'),stock=g.growthRun(s,x,'self','matched',H,'stock');
 A.equal(direct.cost-stock.cost,x.kit);A.equal(stock.prepaid,16500);
 const t=s.cash;ok(s,'wsGrowStart',{i:x.i,by:'self',parts:'matched',source:'stock'});
 A.equal(s.cash,t-stock.cost);A.equal(s.growth.job.spent,stock.cost+16500);
 A(!d.depotKit(s));A.equal(s.depot.used,1);
}
{
 const s=base(),o=order(s,'small');e.advance(s,o.keep);
 A.equal(s.cash,198200);A.equal(s.earn,0);A.equal(s.depot.expense,1800);A(!d.depotKit(s));
 e.advance(s,o.keep+e.DAY);A.equal(s.cash,198200);
}
{
 const s=base();ok(s,'dpBuild',{k:'low'});
 A(d.depotLock(s,'low'));A.notEqual(e.action(s,'sell','low'),'');
 A.notEqual(e.action(s,'dpOrder',{site:'garage',mode:'bulk'}),'');
 e.advance(s,s.depot.at);
 const o=order(s,'bulk');pickup(s,o);
 A.equal(d.depotKit(s).n,3);
 const t=s.t+H.DAY;s.agenda.push({k:'storm',at:t,id:'test:rain'});
 e.advance(s,t);A.equal(s.lots.low.damage,18000);A.equal(s.depot.rain,1);
 A.equal(d.depotStock(s)[0].n,2);A(!d.depotKit(s));
 A(!s.damage.find(x=>x.target==='low').cover);
 A(cashWeek(s,H).rows.some(x=>x.val===-3900&&x.n.includes('備件倉')));
 const b=s.cash;ok(s,'dpClose',{});
 A(!d.depotLock(s,'low'));A.equal(s.cash,b);A.equal(s.depot.salvage.total,11000);
 e.advance(s,s.depot.salvage.at);A.equal(s.cash,b+11000);
 A(!s.agenda.some(x=>x.k==='depot-hold'));e.advance(s,s.t+H.DAY);A.equal(s.cash,b+11000);
}
{
 const s=base(),p=order(s,'small');pickup(s,p);
 const until=d.depotKit(s).until,c=s.cash;
 e.advance(s,until);A.equal(s.cash,c);A.equal(s.depot.expired,1);A(!d.depotKit(s));A.equal(s.earn,0);
}
console.log('PASS 備件先付後領、存貨一次沖掉標準料、到期損失、淹水與折價退出。');
