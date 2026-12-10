'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),S=require('../src/store.js'),R=require('../src/relay.js'),CW=require('../src/cashwave.js');
const {DAY,WEEK,newState,newWeek,advance,action,dutyAllowed,qty,modes}=E;
const call=(s,k,v={})=>action(s,k,{site:'high',...v}),h={DAY,WEEK,dutyAllowed,qty,modes,say:()=>{}};
function setup(){
 const s=newState();s.agenda=[];s.cash=90000;s.shop.leased=true;
 s.lots.high={stage:'ready',kind:'house',damage:0,policy:null};return s;
}
{
 const s=setup();
 A.notEqual(call(s,'storeFit',{concept:'day'}),'');A.equal(s.cash,90000);
 for(let i=0;i<4;i++)S.storeRecord(s,{m:'am',total:10000,cogs:4000,fee:2000},h);
 A.equal(s.storeInvite,undefined,'single meal type is insufficient');
 S.storeRecord(s,{m:'noon',total:500,cogs:300,fee:300},h);A.equal(s.storeInvite,undefined,'losing shifts not accepted');
 S.storeRecord(s,{m:'noon',total:10000,cogs:6000,fee:1000},h);A.equal(s.storeInvite,true);
 s.lots.high.tenant=true;A.notEqual(call(s,'storeFit',{concept:'day'}),'');
 s.lots.high.tenant=false;A.equal(call(s,'storeFit',{concept:'day'}),'');A.equal(s.cash,62000);
 const a=s.store.at;A.equal(s.store.state,'building');
 A.notEqual(action(s,'sell','high'),'');A.notEqual(action(s,'rent','high'),'');
 A.equal(S.storeBatches(s).length,2);A.notEqual(call(s,'storeHire',{m:'am'}),'');
 advance(s,a);A.equal(R.relaySite(s),'high');
 A.equal(action(s,'release'),'');A.equal(s.shop.leased,false);
 A.equal(S.storeOpen(s),true);A.equal(S.storeBatches(s).length,4);
 A.equal(action(s,'buyMeal',{id:'bento',n:24}),'');A.equal(qty(s,'noon'),24);
 const ready=Math.floor(s.t/DAY)*DAY+675;
 advance(s,ready);
 A.equal(call(s,'storeHire',{m:'noon'}),'');A.equal(s.open.fee,2700);
 A.notEqual(call(s,'storeExit'),'');A.notEqual(call(s,'storeFlip',{concept:'night'}),'');
 advance(s,s.open.end);
 A(s.store.units>0);A(s.store.sales>0);A(s.store.seats>0);A(s.store.seats<=s.store.units);A.equal(s.store.shifts,1);
 A.notEqual(call(s,'storeHire',{m:'noon'}),'');
 const old=s.cash;
 advance(s,a+WEEK);A.equal(s.cash,old-S.STORE_UPKEEP);A.equal(s.store.paid,S.STORE_UPKEEP);
 A.equal(call(s,'storeFlip',{concept:'night'}),'');
 A.equal(s.cash,old-S.STORE_UPKEEP-S.STORE_FLIP);
 A.equal(s.store.concept,'day');const next=s.store.change.at;
 advance(s,next);A.equal(s.store.concept,'night');
 A.equal(call(s,'storeExit'),'');A.equal(s.store.state,'closed');A.equal(R.relaySite(s),'shop');
 A(!s.agenda.some(x=>x.k.startsWith('store-')));
 A.equal(action(s,'rent','high'),'');
}
{
 const s=setup();s.storeInvite=true;s.goal={state:'active',site:'high'};
 A.notEqual(call(s,'storeFit',{concept:'night'}),'');
 const wk=newWeek('weekday');wk.storeInvite=true;A.notEqual(call(wk,'storeFit',{concept:'day'}),'');
}
{
 const open={m:'dinner',storeConcept:'night'};
 A.equal(S.storeCover(open,1080,DAY),230);A.equal(S.storeCover(open,1200,DAY),0);
 A.equal(S.storeCover({m:'dinner',storeConcept:'day'},1080,DAY),0);
 A(S.storeTraffic(open,4*DAY+1100,DAY)>S.storeTraffic(open,1100,DAY));
}
{
 const s=setup();s.storeInvite=true;A.equal(call(s,'storeFit',{concept:'night'}),'');
 advance(s,s.store.at);const fee=s.agenda.find(e=>e.k==='store-fee');
 s.cash=1000;advance(s,fee.at);A.equal(s.cash,0);A.equal(s.due,3500);A.equal(s.store.paid,1000);
 A.equal(call(s,'storeExit'),'');A.equal(s.due,3500);A(!s.agenda.some(e=>e.k==='store-fee'));
}
console.log('PASS store: profit gate, separate rooms, real inventory and service, busy and time constraints, fees, changeover, and rollback only of future operations.');
