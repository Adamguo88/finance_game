'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),P=require('../src/pair.js');
const {DAY,WEEK,action,newState,advance,modes,qty,dutyAllowed}=E;
const act=(s,k,v={})=>action(s,k,{site:'market',serial:s.marketPair?.open?.id,...v});
const h={DAY,WEEK,modes,qty,dutyAllowed,say:()=>{}};
function base(){
 const s=newState();
 s.t=85*DAY+400;s.agenda=[];s.cash=50000;s.shop.leased=true;
 P.pairUnlock(s,{kind:'service',state:'won',id:12},h);
 return s;
}
{
 const s=newState();s.shop.leased=true;
 A.notEqual(act(s,'pairBook',{group:'day',term:'bundle'}),'');
 P.pairUnlock(s,{kind:'service',state:'missed',id:1},h);
 P.pairUnlock(s,{kind:'upgrade',state:'won',id:1},h);
 A.equal(s.marketPair,undefined);
}
{
 const s=base();
 P.pairUnlock(s,{kind:'service',state:'won',id:13},h);
 A.equal(s.marketPair.earned,12);
 A.equal(act(s,'pairBook',{group:'day',term:'bundle'}),'');
 const o=s.marketPair.open;
 A.equal(s.cash,49000);A.equal(qty(s),0);
 A.notEqual(act(s,'pairBook',{group:'night',term:'split'}),'');
 A.notEqual(act(s,'pairPick',{meal:'am'}),'');
 advance(s,o.legs.am.cut-15);
 s.cash=9959;A.notEqual(act(s,'pairPick',{meal:'am'}),'');A.equal(s.cash,9959);
 s.cash=12000;s.stock=[{m:'dinner',id:'rice',q:'ready',n:49,exp:s.t+10*DAY}];
 A.notEqual(act(s,'pairPick',{meal:'am'}),'');
 s.stock[0].n=48;
 A.equal(act(s,'pairPick',{meal:'am'}),'');
 A.equal(s.t,o.legs.am.cut);A.equal(s.cash,2040);A.equal(qty(s),72);
 A.notEqual(act(s,'pairPick',{meal:'am'}),'');
 A.notEqual(act(s,'pairCancel'),'');
 P.pairSold(s,{m:'am'},12,10000);
 A.equal(o.legs.am.sold,0,'regular stock does not count');
 P.pairSold(s,s.stock.find(b=>b.m==='am'),8,7200);
 P.pairSold(s,s.stock.find(b=>b.m==='noon'),8,8400);
 const finalCash=s.cash;
 advance(s,o.close);
 A.equal(s.cash,finalCash);A.equal(o.cost,10960);A.equal(s.marketPair.last.net,4640);A.equal(s.marketPair.last.state,'met');
 A.equal(s.marketPair.next,o.close+7*DAY);A.equal(qty(s),48);
 A.notEqual(act(s,'pairBook',{group:'day',term:'bundle'}),'');
}
{
 const s=base();A.equal(act(s,'pairBook',{group:'night',term:'split'}),'');const o=s.marketPair.open;
 advance(s,o.legs.dinner.start);A.equal(act(s,'pairPick',{meal:'dinner'}),'');
 s.shop.damage=24000;advance(s,o.legs.pm.start);
 A.notEqual(act(s,'pairPick',{meal:'pm'}),'');
 s.relay={state:'ready'};A.notEqual(act(s,'pairPick',{meal:'pm'}),'');
 s.lots.high.stage='ready';A.equal(act(s,'pairPick',{meal:'pm'}),'');
 advance(s,o.close);
 A.equal(s.marketPair.last.state,'missed');A.equal(s.marketPair.next,o.close+14*DAY);
 A.equal(s.cash,50000-1700-6600-4680);
}
{
 const s=base();A.equal(act(s,'pairBook',{group:'day',term:'split'}),'');const o=s.marketPair.open;
 advance(s,o.legs.am.cut-14);A.notEqual(act(s,'pairPick',{meal:'am'}),'');
 A.equal(act(s,'pairCancel'),'');A.equal(s.cash,48300);A.equal(s.marketPair.last.state,'cancelled');
 advance(s,o.close);A.equal(s.marketPair.last.state,'cancelled');A.equal(s.due,0);
}
console.log('PASS pair: real unlock only, one contract, exact window, cash and storage, no duplicate or ordinary stock, fallback, no refund/reward, and once-only timers.');
