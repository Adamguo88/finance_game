'use strict';
const A=require('node:assert/strict'),g=require('../src/engine.js'),c=require('../src/cashwave.js');
const h={...g};
{
 const s=g.newState();s.t=100;s.cash=8920;s.shop.leased=true;
 s.agenda=[{id:'living:now',k:'living',at:300},{id:'lease:now',k:'lease',at:800},{id:'claim:id',k:'claim',at:900,amount:30000}];
 const before=JSON.stringify(s),q=c.cashWeek(s,h);
 A.equal(q.need,11000);A.equal(q.first.gap,2080);A.equal(q.first.when,800);A.equal(q.pocket,30000);A.equal(q.nextDue,2080);
 A.equal(JSON.stringify(s),before);
 const reverse=c.cashWeek({...s,agenda:[...s.agenda.slice(0,2),{...s.agenda[2],at:800}]},h);
 A.equal(reverse.first,null);
 g.advance(s,900);A.equal(s.cash,30000);A.equal(s.due,2080);
}
for(const damage of [0,18000]){
 const s=g.newState(),when=s.t+3*g.DAY;
 s.lots.low={tenant:true,stage:'ready',damage:0,lease:{id:1,mode:'agent',rate:3520},revision:0,rentAt:when};
 s.agenda.push({id:'tenant:low:1',k:'tenant',at:when,target:'low',token:0,leaseID:1});
 const d=c.cashAdvanceQuote(s,'low',h);A.equal(d.credit,2816);A.equal(d.discount,704);
 const pre=s.cash;
 A.equal(g.action(s,'cwAdvance',{site:'low',k:'low',when}),'');A.equal(s.cash,pre+2816);
 A(g.action(s,'cwAdvance',{site:'low',k:'low',when}));
 A.match(g.action(s,'stopRent','low'),/已提前/);
 s.lots.low.damage=damage;g.advance(s,when);
 A.equal(s.cash,pre+2816-(damage?2816:0));A(!s.lots.low.lease.prepaid);
 g.advance(s,when);A.equal(s.cash,pre+2816-(damage?2816:0));
}
console.log('七天表：先後與真未付、預收一次、屋況退款、與直接過帳一致。');
