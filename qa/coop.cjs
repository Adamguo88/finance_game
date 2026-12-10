'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),C=require('../src/coop.js');
const {newState,action,advance,qty,DAY,WEEK}=E;
const {cashWeek}=require('../src/cashwave.js');
const seed=()=>{const s=newState();s.manager={id:1,state:'closed',end:s.t,done:3};s.growth={bay:'open',done:3,origin:s.t};s.stock=[];return s;};
const sign=(s,branch)=>action(s,'coopChoose',{site:'garage',branch});
const close=(s,site)=>action(s,'coopClose',{site,round:s.manager.id});
const buy=s=>action(s,'coopStock',{site:'market'});
{
 const s=seed(),base=s.cash;
 A.notEqual(sign(s,'market'),'');A.equal(s.cash,base);
 A.notEqual(action(s,'buyMeal',{id:'commuter',n:12}),'');
 A.equal(action(s,'lease'),'');
 A.equal(sign(s,'market'),'');const hold=s.coop.pending;
 A.equal(s.cash,base-12000-2200);
 const book=cashWeek(s,{DAY,WEEK});
 A(book.weak.some(r=>r.when===hold.open&&r.val===-8600),'tail is a decision, not automatic');
 A(!book.rows.some(r=>r.val===-8600));

 A.notEqual(sign(s,'community'),'');A.notEqual(close(s,'hall'),'');
 advance(s,hold.cut-29);
 A.notEqual(close(s,'market'),'');
 advance(s,hold.cut);
 A.equal(s.cash,base-14200);A(!s.coop.pending);A(!s.coop.branch);
 A.equal(C.coopOffer(s,{DAY,WEEK}),false);
 s.manager.id++;A.equal(C.coopOffer(s,{DAY,WEEK}),true);
}
{
 const s=seed();A.equal(action(s,'lease'),'');A.equal(sign(s,'market'),'');
 advance(s,s.coop.pending.cut-30);A.equal(close(s,'market'),'');A.equal(s.t,DAY+660);
 A.equal(s.coop.branch,'market');A(!s.coop.pending);
 A.notEqual(buy(s),'');
 advance(s,2*DAY+300);
 A.equal(buy(s),'');A.equal(s.t,2*DAY+315);A.equal(qty(s,'am','ready'),12);
 A.notEqual(buy(s),'');
 const c=s.cash;A.equal(action(s,'hire','am'),'');A.equal(s.cash,c-2800);
 const at=s.t;
 advance(s,at+74);A.equal(s.open.sold,0);
 advance(s,2*DAY+390);A.equal(s.open.sold,4);A.equal(s.cash,c-2800+4200);
 advance(s,2*DAY+420);A.equal(s.open.sold,8);
 advance(s,2*DAY+450);A.equal(s.open.sold,12);
 advance(s,2*DAY+600);A.equal(s.lastSale.byMeal.commuter,12);A.equal(s.lastSale.total,12600);
 A.equal(s.cash,c-2800+12600);
}
{
 const s=seed();action(s,'lease');s.coop={branch:'market'};
 const c=s.cash;s.crew={slots:{a:{m:'am'}}};s.agenda.push({k:'crew-start',slot:'a',at:s.t+15});
 A.match(buy(s),/代班/);A.equal(s.cash,c);s.agenda=s.agenda.filter(e=>e.k!=='crew-start');
 A.equal(buy(s),'');const paid=s.cash;
 // Time can pass with no operation; inventory disappearing is not a new payment.
 advance(s,s.t-s.t%DAY+600);
 A.equal(s.cash,paid);A.equal(qty(s,'am','ready'),0);A(s.receipts.some(r=>r.data?.title==='通勤批次未售報廢'));
}
{
 const s=seed();A.equal(sign(s,'community'),'');advance(s,s.coop.pending.open);A.equal(close(s,'hall'),'');
 A.equal(C.coopCommunity(s),true);A.notEqual(buy(s),'');
 s.manager.id++;A.equal(C.coopOffer(s,{DAY,WEEK}),false);
 advance(s,s.coop.switchAt);A.equal(C.coopOffer(s,{DAY,WEEK}),true);
}
console.log('PASS: cooperative eligibility and time gates, exact fees, one branch and one daily batch, cutoff, real timed sales, inventory expiration and staff scheduling.');
