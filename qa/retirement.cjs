'use strict';
const A=require('node:assert/strict'),g=require('../src/engine.js');
const free=g.newState(),at=JSON.stringify(free);
A.equal(g.newOrderTrial,undefined);
for(const key of ['orderAccept','orderShip','orderNegotiate','orderCancel','orderSalvage']){
 A.equal(g.action(free,key,{id:'school'}),'這個行動沒有開放。');
 A.equal(JSON.stringify(free),at);
}
A.equal(free.cash,60000);A.equal(free.orders,undefined);
const week=g.newWeek('weekday');
A.equal(week.cash,32000);A(week.week);A.equal(week.orders,undefined);
A.match(g.action(week,'wsSign',{site:'garage',id:'broker'}),/自由探索/);
const equipment=g.action(free,'eqStart',{site:'market'});
A.equal(equipment,'');A.equal(free.cash,60000);
console.log('PASS retirement: unavailable delivery actions cannot mutate the sandbox; week and free entry behavior are preserved.');
