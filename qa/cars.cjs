'use strict';
const a=require('node:assert/strict');
const g=require('../src/engine');
const {carView,carEvent}=require('../src/cars');
const dealer=(id,extra)=>({site:'dealer',id,...extra});
const garage=(id,extra)=>({site:'garage',id,...extra});
const car=(s,id)=>carView(s).cars.find(c=>c.id===id);
const act=(s,key,v)=>a.equal(g.action(s,key,v),'',key);
{
 const s=g.newState();
 a.equal(s.cash,60000);a.equal(car(s,'a').points.tires,null);a.equal(car(s,'b').checks.body.result,null);
 a(g.action(s,'carInspect',garage('a',{part:'tires'})));
 act(s,'carNegotiate',dealer('a'));a.equal(car(s,'a').discount,0);
 act(s,'carInspect',dealer('a',{part:'tires'}));act(s,'carRecords',dealer('a'));
 a(g.action(s,'carNegotiate',dealer('a')));
 a(g.action(s,'carCase',dealer('commute')));
 a.equal(s.cash,60000);
}
{
 const s=g.newState();
 act(s,'carRecords',dealer('a'));act(s,'carInspect',dealer('a',{part:'tires'}));
 act(s,'carNegotiate',dealer('a'));a.equal(car(s,'a').offer,47200);
 act(s,'carBuy',dealer('a'));a.equal(s.cash,12300);a.equal(s.earn,0);
 a(g.action(s,'carBuy',dealer('b')));a(g.action(s,'carAbort',dealer()));
 a(g.action(s,'carSale',dealer()));
 act(s,'carRepair',garage('a',{kind:'tires'}));a.equal(s.cash,8700);
 a(g.action(s,'carRepair',garage('a',{kind:'tires'})));
 act(s,'carQuote',dealer());a.equal(carView(s).owned.saleQuote,53500);a.equal(s.cash,8700);
 act(s,'carSale',dealer());const due=carView(s).owned.saleAt, payment=s.agenda.find(e=>e.k==='car-sale');
 a.equal(due,s.t+2*g.DAY);
 a(g.action(s,'carSale',dealer()));a(g.action(s,'carRepair',garage('a',{kind:'tires'})));
 g.advance(s,due-1);a.equal(s.cash,8700);a.equal(s.earn,0);
 g.advance(s,due);a.equal(s.cash,62200);a.equal(s.earn,53500);
 a(carEvent(s,payment,{}));a.equal(s.cash,62200);a.equal(s.earn,53500);
 a(g.action(s,'carBuy',dealer('a')));a.equal(carView(s).closed,true);
}
{
 const s=g.newState();
 act(s,'carDrive',dealer('b'));a.match(car(s,'b').drive,/症狀/);a.equal(car(s,'b').checks.body.result,null);
 act(s,'carCheck',garage('b',{kind:'body'}));a.match(car(s,'b').checks.body.result,/結構尺寸不符/);
 a(g.action(s,'carCheck',garage('b',{kind:'body'})));a.equal(s.cash,58400);
 act(s,'carNegotiate',dealer('b'));a.equal(car(s,'b').offer,34000);
 act(s,'carAbort',dealer());a.equal(s.cash,58400);a.equal(s.earn,0);
 a(g.action(s,'carCase',dealer('commute')));a(g.action(s,'carBuy',dealer('a')));
}
{
 const s=g.newState();
 act(s,'carCase',dealer('commute'));act(s,'carDrive',dealer('b'));
 act(s,'carCheck',garage('b',{kind:'body'}));act(s,'carCheck',garage('b',{kind:'mech'}));
 a.match(car(s,'b').checks.body.result,/範圍內/);a.match(car(s,'b').checks.mech.result,/磨耗件/);
 act(s,'carNegotiate',dealer('b'));a.equal(car(s,'b').offer,34500);
 act(s,'carBuy',dealer('b'));a.deepEqual(carView(s).owned.repairOptions.map(x=>x.id),['alignment']);
 act(s,'carRepair',garage('b',{kind:'alignment'}));a.equal(s.cash,20400);
 act(s,'carQuote',dealer());a.equal(carView(s).owned.saleQuote,43000);
 act(s,'carSale',dealer());g.advance(s,carView(s).owned.saleAt);a.equal(s.cash,63400);
}
{
 const s=g.newState();
 act(s,'carBuy',dealer('b'));a.equal(carView(s).owned.repairOptions.length,0);
 a(g.action(s,'carRepair',garage('b',{kind:'alignment'})));
 act(s,'carCheck',garage('b',{kind:'mech'}));
 a.equal(carView(s).owned.repairOptions.length,0);
 const cash=s.cash;
 act(s,'carCheck',garage('b',{kind:'body'}));a.equal(s.cash,cash-1600);
 a.deepEqual(carView(s).owned.repairOptions.map(x=>x.id),['body']);
 act(s,'carQuote',dealer());a.equal(carView(s).owned.saleQuote,24500);
 act(s,'carRepair',garage('b',{kind:'body'}));a.equal(carView(s).owned.saleQuote,null);
 act(s,'carQuote',dealer());a.equal(carView(s).owned.saleQuote,43500);
 act(s,'carSale',dealer());g.advance(s,carView(s).owned.saleAt);a.equal(s.cash,45400);
}
console.log('cars: evidence vs blind offer, two valid B decisions, abandoned sunk fees, repair disclosure, delayed once-only proceeds');
