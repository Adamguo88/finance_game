'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),R=require('../src/relay.js');
const {cashWeek}=require('../src/cashwave.js');
const {streetSpace}=require('../src/street.js'),{depotSpace}=require('../src/depot.js');
const {DAY,WEEK,newState,advance,action,qty,shopTick}=E;
function seed(){
 const s=newState();
 s.t=56*DAY+300;s.cash=120000;s.agenda=[];s.shop.leased=true;s.lots.high.stage='ready';s.lots.high.kind='house';
 return s;
}
const actionAt=(s,key,m)=>action(s,key,{site:'high',m});
{
 const s=seed(),b=s.cash;
 A.equal(actionAt(s,'relayFit'),'');A.equal(s.cash,b-18000);
 A.equal(R.relayLock(s,'high'),true);A.notEqual(action(s,'rent','high'),'');
 A.notEqual(action(s,'sell','high'),'');
 A.equal(streetSpace(s,'high'),false);A.equal(depotSpace(s,'high'),false);
 A.notEqual(actionAt(s,'relayHire','am'),'');
 const at=s.relay.at;advance(s,at);
 A.equal(R.relayReady(s),true);A.equal(R.relayCanServe(s),false);
 A(cashWeek(s,{DAY,WEEK}).rows.some(x=>x.val===-1500&&x.n==='坡地備援維護'));
 advance(s,at+WEEK);A.equal(s.cash,b-19500);
 A.equal(actionAt(s,'relayStrike'),'');const old=s.t,c=s.cash;
 A.equal(R.relayLock(s,'high'),false);A.equal(streetSpace(s,'high'),true);A.equal(depotSpace(s,'high'),true);
 advance(s,old+2*WEEK);A.equal(s.cash,c);
 A.equal(action(s,'rent','high'),'');
}
{
 const s=seed();A.equal(actionAt(s,'relayFit'),'');advance(s,s.relay.at);
 const base=(Math.floor(s.t/DAY)+1)*DAY,am=base+315;
 advance(s,am);
 s.shop.damage=24000;
 s.stock.push({m:'am',n:12,q:'ready',id:'commuter',exp:base+600});
 A.notEqual(actionAt(s,'relayHire','am'),'','River commuters do not transfer to the high-site');
 s.stock.push({m:'am',n:12,q:'ready',id:'riceball',exp:base+600});
 const t=s.t,c=s.cash;A.equal(actionAt(s,'relayHire','am'),'');A.equal(s.cash,c-2800);A.equal(s.open.site,'high');
 A.notEqual(actionAt(s,'relayStrike'),'');A.notEqual(action(s,'hire','am'),'');
 s.agenda.push({at:t+45,k:'storm',id:'mock-storm'});
 advance(s,t+45);
 A.equal(s.open.site,'high','another storm cannot shut down the protected location');
 A.equal(qty(s,'am','ready')>0,true);
 advance(s,base+600);
 A(s.lastSale.total>0);A.equal(s.lastSale.site,'high');A.equal(s.relay.sales,s.lastSale.total);
 A.equal(s.shop.damage,24000);A.notEqual(actionAt(s,'relayHire','am'),'');
 A.equal(actionAt(s,'relayStrike'),'');A.equal(s.shop.damage,24000);
}
{
 const s=seed(),c=s.cash;s.lots.high.tenant=true;
 A.notEqual(actionAt(s,'relayFit'),'');A.equal(s.cash,c);
}
console.log('PASS relay: exclusive building use, completion, cash-booked upkeep, real storm fallback, sale once, no commuter relocation, and standard rent restores.');
