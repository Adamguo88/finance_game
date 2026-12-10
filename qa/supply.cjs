'use strict';
const A=require('node:assert/strict'),g=require('../src/engine'),u=require('../src/supply'),{MEALS}=require('../src/shop');
const h={...g,MEALS},D=g.DAY,market={site:'market'},hall={site:'hall'},act=(s,k,v=market)=>A.equal(g.action(s,k,v),'',k);
const open=()=>{const s=g.newState();act(s,'lease');act(s,'pulseJoin',hall);g.advance(s,s.marketPulse.base);return s;};
const reserve=(s,id='shared')=>act(s,'supplyReserve',{...market,id});
const pick=s=>act(s,'supplyPick');
{
 const s=open(),start=s.cash;
 A(!u.supplyQuote(g.newWeek('weekday'),h));
 const q0=JSON.stringify(s);A.equal(u.supplyQuote(s,h).checked,false);A.equal(JSON.stringify(s),q0);
 act(s,'supplyCheck');const q=u.supplyQuote(s,h);A(q.checked&&q.risky);
 A.equal(q.promised,2*D+960);A.equal(q.late,2*D+1215);
 reserve(s);A.equal(s.cash,start-4960);A.equal(g.qty(s,'dinner'),0);A(g.action(s,'supplyPick',market));
 g.advance(s,q.promised);A.equal(s.supplier.order.status,'delayed');A.equal(s.cash,start-4960);A.equal(s.earn,0);
 A(g.action(s,'supplyReserve',{...market,id:'priority'}));
 act(s,'supplySwap');A.equal(s.cash,start-10920);A.equal(g.qty(s,'dinner'),12);A.equal(s.stock[0].unitCost,910);
 A.equal(s.supplier.trust,0);A(!u.supplyQuote(s,h));A(g.action(s,'supplySwap',market));
 g.advance(s,2*D+1035);act(s,'hire','dinner');g.advance(s,s.open.end);
 A.equal(s.lastSale.total,16560);A.equal(s.lastSale.cogs,10920);
}
{
 const s=open(),before=s.cash,paid=s.paid;
 reserve(s);const o=s.supplier.order;g.advance(s,o.promise);
 act(s,'supplyCancel');A.equal(s.cash,before);A.equal(s.earn,0);A.equal(s.paid,paid);
 A(g.action(s,'supplyCancel',market));A.equal(s.cash,before);A(!u.supplyQuote(s,h));
}
{
 const s=open();const cash=s.cash;
 reserve(s);const o=s.supplier.order;g.advance(s,o.ready);
 A.equal(s.supplier.order.status,'ready');
 pick(s);A.equal(s.cash,cash-14880);A.equal(s.supplier.last.at,o.ready+15);
 A.equal(s.stock[0].unitCost,620);A.equal(s.supplier.trust,1);
 A(g.action(s,'supplyPick',market));A.equal(s.cash,cash-14880);
}
{
 const s=open(),base=s.marketPulse.base;
 const start=s.cash;reserve(s,'priority');
 const o=s.supplier.order;A.equal(o.balance,0);A.equal(s.cash,start-20160);g.advance(s,o.ready);A.equal(s.supplier.order.status,'ready');
 g.advance(s,o.keep);A.equal(s.cash,start-1200);A.equal(s.earn,0);A.equal(s.supplier.trust,0);
 A(g.action(s,'supplyCancel',market));
 g.advance(s,base+7*D);s.cash=75000;act(s,'repair','shop');reserve(s);g.advance(s,s.supplier.order.ready);pick(s);
 g.advance(s,base+14*D);s.cash=50000;reserve(s);g.advance(s,s.supplier.order.ready);pick(s);
 A.equal(s.supplier.trust,2);
 g.advance(s,base+21*D);
 const q=u.supplyOptions(s,h).find(x=>x.id==='priority');
 A.equal(q.deposit,6720);A.equal(q.balance,13440);A.equal(q.gross,20160);
}
{
 const s=open();reserve(s);
 s.cash=9000;const o=s.supplier.order;g.advance(s,o.ready);
 const t=s.t,copy=JSON.stringify(s);
 A.match(g.action(s,'supplyPick',market),/付不起尾款/);A.equal(s.t,t);A.equal(JSON.stringify(s),copy);
}
console.log('PASS supply: visible evidence, delayed fallback and full refunds, deadlines, ordered credit, paid inventory only, no duplicate refund or inventory.');
