'use strict';
const A=require('node:assert/strict'),e=require('../src/engine.js'),c=require('../src/menu-counter.js'),{MEALS}=require('../src/shop.js');
const D=e.DAY,h={DAY:D,modes:e.modes,MEALS,qty:e.qty,dutyAllowed:e.dutyAllowed};
function formal(t=300){
 const s=e.newState();s.t=t;s.agenda=[];s.cash=250000;s.lots.high.stage='ready';s.shop.leased=true;
 s.store={id:1,state:'ready',concept:'day',at:0,note:0,shifts:0,units:0,sales:0,cogs:0,labor:0,seats:0,paid:0};
 return s;
}
function v(s,m='noon',targets=[24,12],fresh='early'){
 return {site:'market',m,cycle:c.counterWindow(s,m,h).cycle,targets,fresh};
}
const food=(m,id,n,exp)=>({m,id,n,exp,q:'ready'});
{
 A.equal(c.counterWindow(e.newState(),'am',h),null);
 A.equal(c.counterWindow(e.newWeek('weekday'),'noon',h),null);
 A.notEqual(e.action(e.newState(),'buyMeal',{id:'deskSoup',n:6}),'');
 const s=formal();A.equal(c.counterQuote(s,v(s,'noon',[30,30],'hidden'),h),null);
 A.equal(c.counterQuote(s,v(s,'noon',[11,12]),h),null);
}
{
 const s=formal(),w=c.counterWindow(s,'noon',h);
 s.stock=[food('noon','noodles',5,w.end+1),food('noon','bento',7,w.open+30),food('noon','bento',2,w.open),food('dinner','rice',13,w.end+100)];
 let q=c.counterQuote(s,v(s),h);
 A.equal(q.n,24);A.equal(q.pick[0].add,19);A.equal(q.pick[1].add,5);
 A.equal(q.pick[1].before,2);A.equal(q.pick[1].early,7);A.equal(q.pick[0].whole,5);
 A.equal(q.other,13);A.equal(q.pay,19*490+5*690);A.equal(q.free,45);
 const whole=c.counterQuote(s,v(s,'noon',[24,12],'whole'),h);
 A.equal(whole.pick[1].add,12);A.equal(whole.pay-q.pay,7*690);
 const funds=s.cash,t=s.t;
 A.equal(e.action(s,'counterApply',v(s)),'');
 A.equal(s.cash,funds-q.pay);A.equal(s.t,t+15);
 A.equal(s.open,null);A.equal(e.qty(s),51);
 q=c.counterQuote(s,v(s),h);A.equal(q.pay,0);
 const before=[s.cash,s.t,e.qty(s)];
 A.equal(e.action(s,'counterApply',v(s)),'');A.deepEqual([s.cash,s.t,e.qty(s)],before);
 A.equal(e.action(s,'counterDrop',v(s)),'');A.deepEqual([s.cash,s.t,e.qty(s)],before);
}
{
 const s=formal(),w=c.counterWindow(s,'noon',h);
 s.stock=[{m:'am',n:36,q:'basic',exp:w.end+30},food('noon','bento',6,w.open-2)];
 const a=c.counterQuote(s,v(s),h);
 A.equal(a.free,30);A.match(a.why,/冰櫃/);
 A.notEqual(e.action(s,'counterApply',v(s)),'');A.equal(e.qty(s),42);
 const fit=v(s,'noon',[18,12]);
 A.equal(e.action(s,'counterApply',fit),'');A.equal(e.qty(s),72);
 e.advance(s,w.open-15);A.equal(e.action(s,'storeHire',{site:'high',m:'noon'}),'');
 A.notEqual(e.action(s,'counterDrop',fit),'');
 const before=s.cash;e.advance(s,w.end);
 const r=s.lastSale.counter;A(r.signature>0&&r.quick>0);A(r.quick<=18&&r.signature<=12);
 A.equal(s.cash,before+s.lastSale.total);
 A.equal(s.lastSale.byMeal.noodles,r.quick);A.equal(s.lastSale.byMeal.bento,r.signature);
}
{
 const scenarios=[];
 for(const targets of [[24,12],[0,30]]){
  const s=formal(2*D+300),w=c.counterWindow(s,'noon',h),draft=v(s,'noon',targets);
  A.equal(e.action(s,'counterApply',draft),'');e.advance(s,w.open-15);
  A.equal(e.action(s,'storeHire',{site:'high',m:'noon'}),'');
  e.advance(s,w.end);
  const x=s.lastSale,z=x.counter;scenarios.push({cash:s.cash,sold:x.sold,z});
  A.equal(x.sold,z.quick+z.signature);
  A.equal(x.total,z.quick*MEALS.noodles.price+z.signature*(MEALS.bento.price+c.COUNTER_ADD)+230*x.store.seats);
 }
 A(scenarios[0].cash>scenarios[1].cash);
 A(scenarios[0].sold>scenarios[1].sold);
 A(scenarios[1].z.missed>scenarios[0].z.missed);
}
{
 const s=formal();s.store.concept='night';
 const w=c.counterWindow(s,'pm',h),d=v(s,'pm',[12,24]);
 A.equal(e.action(s,'counterApply',d),'');
 e.advance(s,w.open-15);A.equal(e.action(s,'storeHire',{site:'high',m:'pm'}),'');
 e.advance(s,D);A(s.open?.counter);A.notEqual(e.action(s,'storeHire',{site:'high',m:'pm'}),'');
 e.advance(s,w.end);A(s.lastSale.counter.signature);A.equal(s.lastSale.at,D+120);
 const next=c.counterWindow(s,'pm',h);A.equal(next.cycle,1);
 A.equal(c.counterLive(s,'pm',next.cycle),null);
}
console.log('PASS menu top-up: single real payment, SKU-specific fresh/early/old, exact missing quantities, capacity, scoped menu, mixed customers, planned tier premium from real sale, and overnight.');
