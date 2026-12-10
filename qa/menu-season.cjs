'use strict';
const A=require('node:assert/strict');
const e=require('../src/engine.js'),f=require('../src/menu-season.js'),{MEALS}=require('../src/shop.js');
const h={DAY:e.DAY,dutyAllowed:e.dutyAllowed,modes:e.modes,MEALS,qty:e.qty},D=e.DAY;
const restricted=(s,q,key,n)=>e.action(s,key,{site:'market',cycle:q.cycle,n});
function fixture(i=0){
 const s=e.newState();s.agenda=[];s.cash=200000;s.store={id:1,state:'ready',concept:'day',at:0,note:0,shifts:0,units:0,sales:0,cogs:0,labor:0,seats:0,paid:0};
 s.lots.high.stage='ready';s.shop.leased=true;
 s.t=(8+i*14-2)*D;
 return [s,f.seasonView(s,h)];
}
{
 const empty=e.newState(),news=e.newWeek('weekday');
 A.equal(f.seasonView(empty,h),null);A.equal(f.seasonView(news,h),null);
 A.notEqual(e.action(empty,'buyMeal',{id:'seasonRice',n:6}),'');
 A.notEqual(e.action(empty,'menuBook',{cycle:8,site:'market'}),'');
}
{
 const [s,q]=fixture(),start=s.cash;
 A.equal(restricted(s,q,'menuBook'),'');
 A.equal(s.cash,start-q.meal.cost*36);A.equal(e.qty(s),0);A.equal(s.earn,0);
 A.notEqual(restricted(s,q,'menuBook'),'');A.notEqual(restricted(s,q,'menuPick'),'');
 e.advance(s,q.cut-f.SEASON_WORK);
 A(s.receipts.some(x=>x.kind==='season'&&x.data.title.includes('取貨開始')));
 A.equal(restricted(s,q,'menuPick'),'');A.equal(s.t,q.cut);A.equal(s.cash,start-q.meal.cost*36);
 A.equal(e.qty(s),36);A.equal(s.stock[0].unitCost,q.meal.cost);
 A.notEqual(restricted(s,q,'menuPick'),'');
 A.notEqual(e.action(s,'hire',q.m),'','river must not count formal special stock');
 A.equal(e.action(s,'storeHire',{site:'high',m:q.m}),'');
 e.advance(s,q.end);
 const {season:record}=s.lastSale;
 A.equal(record.bought,36);A(record.sold>20);A.equal(record.discarded+record.sold,36);
 A.equal(s.cash,start-record.cash-e.modes[q.m].staff-900+record.revenue);
 A.equal(e.qty(s),0);A.equal(s.lastSale.cogs,record.sold*q.meal.cost);
 A.equal(s.due,0);
 const cash=s.cash;e.advance(s,q.end+1);A.equal(s.cash,cash);
 A.notEqual(restricted(s,q,'menuSpot',6),'');
}
{
 const [s,q]=fixture(1),start=s.cash;
 A.equal(restricted(s,q,'menuBook'),'');
 e.advance(s,q.cut-14);A.notEqual(restricted(s,q,'menuPick'),'');
 e.advance(s,q.cut+1);A.equal(s.store.seasonPick.state,'missed');A.equal(s.cash,start-q.meal.cost*36);
 A.equal(e.qty(s),0);A.equal(s.receipts.filter(x=>x.kind==='season'&&x.data.title==='整箱預付未能取貨').length,1);
 e.advance(s,q.end+1);
 A.equal(s.cash,start-q.meal.cost*36);A.equal(f.seasonView(s,h).i,2);
}
{
 const [s,q]=fixture(1),start=s.cash;
 e.advance(s,q.from);A.equal(restricted(s,q,'menuSpot',6),'');
 A.equal(restricted(s,q,'menuSpot',6),'');A.notEqual(restricted(s,q,'menuSpot',6),'');
 A.notEqual(restricted(s,q,'menuBook'),'');A.equal(e.qty(s),12);
 A.equal(s.cash,start-(q.meal.cost+q.pattern.add)*12);
 const spent=s.cash;
 e.advance(s,q.end+1);A.equal(e.qty(s),0);A.equal(s.cash,spent);
 A(s.receipts.some(r=>r.data.title==='限定菜未售報廢'));
}
{
 const [s,q]=fixture(2);e.advance(s,q.from);
 A.equal(restricted(s,q,'menuSpot',12),'');
 A.equal(e.action(s,'buyMeal',{id:'rice',n:24}),'');
 e.advance(s,q.cut-15);A.equal(e.action(s,'storeHire',{site:'high',m:q.m}),'');
 e.advance(s,q.end-91);
 A.equal(s.open.byMeal[q.id]??0,0);A(s.open.byMeal.rice>0,'regular meal sells during the lull');
 e.advance(s,q.end);A(s.lastSale.season.sold>0);A(s.lastSale.season.sold<=12);
}
{
 const [s,q]=fixture(0);A.equal(restricted(s,q,'menuBook'),'');
 e.advance(s,q.from-16);
 A.equal(e.action(s,'buyMeal',{id:'bento',n:36}),'');
 A.equal(e.action(s,'buyMeal',{id:'bento',n:6}),'');
 e.advance(s,q.from+14);
 A.notEqual(restricted(s,q,'menuPick'),'');A.equal(e.qty(s),42);
 A.equal(e.action(s,'storeExit',{site:'high'}),'');A.equal(s.store.seasonPick.state,'missed');
 A.equal(s.agenda.some(x=>x.k==='menu-miss'),false);
}
{
 const [s,q]=fixture(3);e.advance(s,q.from);A.equal(restricted(s,q,'menuSpot',24),'');
 e.advance(s,q.cut-15);A.equal(e.action(s,'storeHire',{site:'high',m:q.m}),'');
 A(s.open);e.advance(s,(q.cycle+1)*D);A(s.open&&s.open.m==='pm');
 A(f.seasonView(s,h).m==='pm');e.advance(s,q.end);A(s.lastSale.season.sold>0);
 A.equal(s.lastSale.at,(q.cycle+1)*D+120);A.equal(e.qty(s),0);
}
console.log('PASS seasonal: advance cash vs pickup, exact deadline, quiet split order limit, after-event demand with regular meals, retire/no pickup/no refund, overnight stock, base week unchanged.');
