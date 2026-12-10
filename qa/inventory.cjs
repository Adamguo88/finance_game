'use strict';
const A=require('node:assert/strict');
const e=require('../src/engine.js'),i=require('../src/shop.js');
const {newState,action,advance,qty,DAY,shopTick,modes,shiftPrep}=e;
const buy=(s,id,n=6)=>action(s,'buyMeal',{id,n});
A.notEqual(buy(newState(),'commuter'),'','Reserved stock cannot bypass authorization via the normal store');
A.notEqual(buy(newState(),'seasonRice'),'','Seasonal stock cannot be acquired at normal prices');
function simUntilClose(s){for(let n=0;s.open&&n<30;n++)shopTick(s);A.equal(s.open,null);}
for(const [id,item] of Object.entries(i.MEALS).filter(([,m])=>!m.contract&&!m.special&&!m.planOnly)){
 const s=newState(),m=modes[item.m];A.equal(action(s,'lease'),'');
 const cash=s.cash,earn=s.earn;
 A.equal(buy(s,id),'');A.equal(s.cash,cash-item.cost*6);A.equal(s.earn,earn);
 A.equal(s.t,315);A.equal(qty(s,item.m,'ready'),6);A.equal(shiftPrep(s,item.m),15);
 A.notEqual(action(s,'eatMeal',id),'');A.equal(qty(s),6);
 if(item.m!=='am'){A.notEqual(action(s,'open','am'),'');A.equal(qty(s),6);}
 advance(s,m.start-15);
 A.equal(action(s,'open',item.m),'');
 A.equal(s.cash,cash-item.cost*6);
 simUntilClose(s);
 A.equal(s.lastSale.byMeal[id],6);
 A.equal(s.lastSale.total,item.price*6);A.equal(s.lastSale.cogs,item.cost*6);
 A.equal(s.lastSale.soldReady,6);A.equal(qty(s),0);
 const settled=s.cash;A.notEqual(action(s,'open',item.m),'');shopTick(s);A.equal(s.cash,settled);
}
{
 const s=newState();
 A.equal(buy(s,'bento',6),''); const t=s.t,c=s.cash;
 A.notEqual(buy(s,'bento',36),'');A.notEqual(buy(s,'constructor'),'');A.equal(s.cash,c);A.equal(s.t,t);
 A.equal(action(s,'stock',{m:'am',n:36}),'');
 A.equal(action(s,'stock',{m:'am',n:24}),'');
 A.equal(buy(s,'riceball',6),'');A.equal(qty(s),72);
 A.notEqual(buy(s,'riceball',6),'');
 A.notEqual(action(s,'stock',{m:'am',n:12}),'');A.equal(qty(s),72);
 A.notEqual(action(s,'stock',{m:'dinner',n:12}),'');A.equal(qty(s),72);
 const x=i.mealGroups(s);A.equal(x.find(x=>x.id==='bento').exp,t+DAY);
 const beforeExpiry=s.cash;advance(s,t+DAY);
 A.equal(i.mealGroups(s).some(x=>x.id==='bento'),false);
 A(s.log.some(x=>x.s.includes('熟食到期報廢')));
 A.equal(s.cash,beforeExpiry);
}
{
 const s=newState();
 A.equal(action(s,'lease'),'');
 A.equal(buy(s,'bento',12),'');advance(s,675);
 const start=s.cash;A.equal(action(s,'hire','noon'),'');A.equal(s.cash,start-1800);
 A.notEqual(action(s,'hire','noon'),'');A.equal(s.cash,start-1800);
 A.equal(action(s,'rest'),'');
 A.equal(s.lastSale.soldReady,12);
 A.equal(s.lastSale.cogs,8280);A.equal(s.lastSale.total,12600);
 A.equal(s.cash,start-1800+12600);
}
{
 const s=newState();action(s,'lease');buy(s,'riceball',12);
 action(s,'stock',{m:'am',n:12});action(s,'stock',{m:'am',n:12,q:'premium'});advance(s,360);
 A.equal(action(s,'hire','am'),'');
 let prev=0;
 while(s.open){
  const o=s.open,at=s.agenda.find(x=>x.k==='staff-sale').at;
  advance(s,at);
  A(o.sold-prev<=o.cust);prev=o.sold;
 }
 A.equal(s.lastSale.total,s.lastSale.soldBasic*900+s.lastSale.soldPremium*1200+s.lastSale.soldReady*820);
 A.equal(s.lastSale.soldReady,12);
}
{
 const s=newState();advance(s,330);action(s,'work');A.notEqual(buy(s,'omelet'),'');
 action(s,'workTask','job');A.equal(i.workItem(s),'麵包托盤');
 action(s,'workTask','market');A.equal(i.workItem(s),'已分裝的麵包');
 action(s,'workTask','shop');A.equal(i.workItem(s),'差事交貨回執');
 action(s,'workTask','job');A.equal(i.workItem(s),null);
}
console.log('PASS: all six prepared dishes sell only in their shifts; exact charges, sales, COGS, capacity, expiration, pooled demand, staff/rest, no meal consumption or double income.');
