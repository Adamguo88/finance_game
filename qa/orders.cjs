'use strict';
const assert=require('node:assert/strict');
const engine=require('../src/engine');
const {startOrders,ordersQuote,ordersInvites,ordersMark,ordersEvent}=require('../src/orders');
const fresh=()=>startOrders(engine.newState());
const item=(s,id)=>s.orders.items.find(o=>o.id===id);
const act=(s,k,v)=>assert.equal(engine.action(s,k,v),'',k);
const accept=(s,id)=>act(s,'orderAccept',{id,site:item(s,id).site});
const buy=(s,n=12)=>act(s,'buyMeal',{id:'bento',n});
const way=(s,id,route='bridge',n)=>act(s,'orderShip',{id,site:'market',route,n});
const both=(s)=>{accept(s,'school');accept(s,'night');};
{
 const s=fresh();assert.equal(s.cash,28000);
 assert(engine.action(s,'orderAccept',{id:'school',site:'market'}));
 both(s);assert.equal(s.cash,31600);assert.equal(s.earn,0);
 assert(engine.action(s,'orderAccept',{id:'night',site:'shop'}));assert.equal(s.cash,31600);
 buy(s);buy(s);
 assert(engine.action(s,'orderShip',{id:'school',site:'hall',route:'bridge'}));
 const before=s.cash;
 way(s,'school');assert.equal(s.cash,before+12960);
 way(s,'night');assert.equal(s.cash,before+12960);assert.equal(engine.qty(s,'noon'),0);
 assert.equal(s.earn,12960+3600);assert.equal(item(s,'night').depositApplied,3600);assert.equal(item(s,'night').receivable,11280);
 assert.deepEqual(s.orders.trust,{school:2,night:2});
 assert(engine.action(s,'orderShip',{id:'night',site:'market',route:'bridge'}));
 act(s,'wait',10000);assert.equal(s.t,3*1440+300);
 const d4=ordersMark(s).day4;assert.equal(d4.orders.length,2);assert.equal(d4.trust.night,2);
 assert.deepEqual(ordersInvites(s).map(o=>[o.id,o.tier,o.quantity,o.price,o.deposit]),[
  ['school-repeat','priority',12,1260,0],['night-repeat','priority',12,1420,4800]]);
 accept(s,'school-repeat');buy(s);way(s,'school-repeat');
 assert.equal(item(s,'school-repeat').status,'fulfilled');
 const tail=item(s,'night').receivableAt;
 const tailEvent=s.agenda.find(e=>e.k==='order-tail');
 engine.advance(s,tail-1);const beforeTail=s.cash;
 engine.advance(s,tail);assert.equal(s.cash,beforeTail+11280);assert.equal(item(s,'night').receivable,0);
 engine.advance(s,tail);assert.equal(s.cash,beforeTail+11280);
 assert(ordersEvent(s,tailEvent,{}));assert.equal(s.cash,beforeTail+11280);
}
{
 const s=fresh();
 both(s);act(s,'wait',330);act(s,'work');for(const site of ['job','market','shop','job'])act(s,'workTask',site);
 assert.equal(s.payroll,9000);assert.equal(s.t,510);
 buy(s);buy(s);
 const quote=ordersQuote(s,'school','bridge',12);
 assert.equal(quote.eta,585);assert.equal(quote.overlapsClosure,true);assert.equal(quote.ok,false);
 assert.equal(ordersQuote(s,'school','detour').eta,620);
 way(s,'school','detour');assert.equal(ordersQuote(s,'night','detour').ok,false);
 act(s,'orderNegotiate',{id:'night',site:'shop'});
 assert(engine.action(s,'orderNegotiate',{id:'night',site:'shop'}));
 way(s,'night','detour');
 assert.equal(item(s,'night').deadline,1140);assert.equal(item(s,'night').status,'fulfilled');
 assert.equal(item(s,'night').receivable,9600);assert.equal(s.orders.trust.night,1);
}
{
 const s=fresh();both(s);buy(s);way(s,'night','bridge',6);
 assert.equal(item(s,'night').receivable,5640);assert.equal(item(s,'night').depositHeld,1800);
 assert.equal(engine.qty(s,'noon','ready'),6);
 assert(engine.action(s,'orderNegotiate',{id:'night',site:'shop'}));
 engine.advance(s,675);const before=s.cash;
 engine.advance(s,676);assert.equal(s.cash,before-1800);
 assert.equal(item(s,'school').status,'missed');assert.equal(item(s,'night').status,'missed');
 assert.equal(item(s,'night').refund,1800);assert.equal(engine.qty(s,'noon','ready'),6);
 engine.advance(s,677);assert.equal(s.cash,before-1800);
 engine.advance(s,3*1440+300);assert.equal(engine.qty(s,'noon','ready'),0);
 assert.equal(item(s,'night-repeat').quantity,6);assert.equal(item(s,'night-repeat').deposit,1200);
}
{
 const s=fresh();accept(s,'night');buy(s);
 s.cash=500;
 act(s,'orderCancel',{id:'night',site:'shop'});
 assert.equal(s.cash,0);assert.equal(s.due,3100);assert.equal(engine.qty(s,'noon'),12);
 assert(engine.action(s,'orderCancel',{id:'night',site:'shop'}));
 assert.equal(s.due,3100);
}
{
 const s=fresh();accept(s,'school');buy(s,6);buy(s,6);
 const [old,current]=s.stock;old.exp=s.t+45;
 assert.equal(ordersQuote(s,'school','bridge',12).eligible,6);
 way(s,'school','bridge',6);assert.equal(current.n,0);assert.equal(old.n,6);
 assert.equal(engine.qty(s,'noon'),0);
}
{
 const s=fresh();accept(s,'school');buy(s);
 assert(engine.action(s,'orderSalvage',{site:'market',n:6}));
 act(s,'orderCancel',{id:'school',site:'hall'});
 assert(engine.action(s,'orderSalvage',{site:'hall',n:6}));
 const cash=s.cash, at=s.t;
 act(s,'orderSalvage',{site:'market',n:6});
 assert.equal(s.cash,cash+6*490);assert.equal(s.t,at+20);assert.equal(engine.qty(s,'noon'),6);
 assert.equal(item(s,'school').delivered,0);assert.equal(s.orders.trust.school,0);
 assert(engine.action(s,'orderSalvage',{site:'market',n:6}));
 assert(s.cash<28000);
}
console.log('orders: on-time double route, collision & negotiation, missed/refunded partials, FIFO, trust & real repeat, deferred cash verified');
