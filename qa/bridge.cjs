'use strict';
const A=require('node:assert/strict'),g=require('../src/engine.js'),b=require('../src/bridge.js'),c=require('../src/cashwave.js');
const setup=(claim)=>{
 const s=g.newState();s.cash=8920;s.shop.leased=true;
 s.agenda=[{id:'living:a',at:s.t+2*g.DAY,k:'living'},{id:'lease:a',at:s.t+5*g.DAY,k:'lease'}];
 if(claim)s.agenda.push({id:'claim:a',at:s.t+7*g.DAY,k:'claim',amount:30000});
 return s;
};
function book(s){
 const q=b.bridgeOpening(s,g);A.equal(q.gap.gap,2080);
 A.equal(g.action(s,'brTake',{site:'hall',at:q.at}),'');
 A.equal(s.cash,12920);A.equal(s.earn,0);A.equal(s.bridge.amount,4480);
 A(g.action(s,'brTake',{site:'hall',at:q.at}));A.match(g.action(s,'loan'),/不能疊借/);
 return q;
}
{
 const s=setup(true),q=book(s);
 A.equal(b.bridgePreview(s,g,{at:q.at,amount:q.amount}).first,null);
 g.advance(s,q.at);A.equal(s.cash,27440);A.equal(s.due,0);A.equal(s.bridge.state,'paid');A.equal(s.earn,30000);
 g.advance(s,q.at);A.equal(s.cash,27440);
}
{
 const s=setup(false),q=book(s);
 A.equal(b.bridgePreview(s,g,{at:q.at,amount:q.amount}).first.gap,2560);
 const renew=(amt)=>{
  const a=b.bridgeRenewQuote(s,g);A.equal(a.amount,amt);const prev=s.cash,earn=s.earn;
  A.equal(g.action(s,'brRenew',{site:'hall',at:a.at,amount:amt}),'');
  A.equal(s.cash,prev+2000);A.equal(s.earn,earn);A.equal(s.agenda.filter(e=>e.k==='bridge-due').length,1);
 };
 renew(7452);renew(11154);A.equal(b.bridgeRenewQuote(s,g),null);
 A.equal(s.bridge.fees,3154);A.equal(s.bridge.lent,8000);
 const when=s.bridge.at;g.advance(s,when);A.equal(s.bridge.state,'missed');A(s.due>=11154);
 const arrears=s.due;g.advance(s,when);A.equal(s.due,arrears);A(!b.bridgeOpening(s,g));A.equal(c.cashWeek(s,g).rows.filter(x=>x.n==='短期借據應還').length,0);
}
{
 const s=setup(false),q=book(s);
 g.advance(s,q.at);A.equal(s.bridge.paid,1920);A.equal(s.bridge.short,2560);A.equal(s.due,2560);
 const checked=JSON.stringify(s);
 g.advance(s,q.at);A.equal(JSON.stringify(s),checked);
}
console.log('短借：不認列所得、同時一張借據、兩次換約與逾期只轉一次通過。');
