'use strict';
const A=require('node:assert/strict'), g=require('../src/engine'),p=require('../src/pulse'),F=require('../src/fleet'),{MEALS}=require('../src/shop');
const h={...g,MEALS},D=g.DAY, dealer={site:'dealer'}, hall={site:'hall'}, market={site:'market'}, garage={site:'garage'};
const act=(s,k,v)=>A.equal(g.action(s,k,v),'',k);
function retained(s){
 for(const kind of ['body','mech'])act(s,'carCheck',{...garage,id:'a',kind});
 act(s,'carInspect',{...dealer,id:'a',part:'tires'});act(s,'carRecords',{...dealer,id:'a'});
 act(s,'carNegotiate',{...dealer,id:'a'});act(s,'carBuy',{...dealer,id:'a'});
 act(s,'carRepair',{...garage,kind:'tires'});
}
{
 const s=g.newState();A(g.action(g.newWeek('weekday'),'pulseJoin',hall));
 A(g.action(s,'pulseJoin',market));A.equal(p.pulseView(s,h),null);
 act(s,'pulseJoin',hall);A.equal(s.cash,60000);A.equal(s.t,300);
 A.equal(s.receipts.length,1);A.equal(s.receipts[0].data.kind,'預告');A(g.action(s,'pulseJoin',hall));
 g.advance(s,2*D+299);
 A.equal(p.pulseTraffic(s,'dinner',h),0);A.deepEqual(p.pulseSources(s,h),[]);
 g.advance(s,2*D+300);A.equal(p.pulseTraffic(s,'dinner',h),3);A.equal(p.pulseTraffic(s,'am',h),-1);
 g.advance(s,6*D+300);A.equal(p.pulseTraffic(s,'dinner',h),0);
 g.advance(s,7*D+300);A.equal(s.receipts[0].data.title,'轉運通勤週');A(p.pulseView(s,h).visible);
 g.advance(s,9*D+300);A.equal(p.pulseTraffic(s,'noon',h),3);
 g.advance(s,16*D+300);A.equal(p.pulseTraffic(s,'noon',h),-2);
 g.advance(s,23*D+300);A.equal(p.pulseTraffic(s,'dinner',h),3);
}
{
 const s=g.newState();s.cash=100000;retained(s);act(s,'lease');act(s,'pulseJoin',hall);
 g.advance(s,s.marketPulse.base);
 const before=s.cash,t=s.t;
 A.deepEqual(p.pulseSources(s,h).map(x=>[x.id,x.cost,x.time,x.reason]),[['self',13320,45,''],['vendor',15840,20,'']]);
 act(s,'pulseBuy',{...market,id:'self'});A.equal(s.cash,before-13320);A.equal(s.t,t+45);
 A.equal(g.qty(s,'dinner'),18);A.equal(s.stock[0].unitCost,740);
 A(g.action(s,'pulseBuy',{...market,id:'vendor'}));
 g.advance(s,Math.floor(s.t/D)*D+1035);act(s,'hire','dinner');
 g.advance(s,s.open.end);A.equal(s.lastSale.sold,18);A.equal(s.lastSale.cogs,13320);A.equal(s.lastSale.total,24840);A.equal(s.lastSale.fee,2400);
}
{
 const s=g.newState();s.cash=100000;retained(s);act(s,'lease');act(s,'pulseJoin',hall);
 g.advance(s,s.marketPulse.base+3*D+500);
 const o=F.fleetOffers(s,h).find(x=>x.id==='market');A.equal(o.gross,18400);
 act(s,'carRent',{...dealer,id:'market'});
 A.match(p.pulseSources(s,h)[0].reason,/租走/);A.equal(p.pulseSources(s,h)[1].reason,'');
 act(s,'pulseBuy',{...market,id:'vendor'});
 A.equal(s.stock[0].unitCost,880);
 g.advance(s,o.due);A(s.fleet.active,'Signed contract survives expiry of campaign');A.equal(s.earn,0);
 act(s,'carRentReturn',dealer);A.equal(s.earn,18400);A.equal(s.fleet.last.gross,18400);
 A.equal(p.pulseVehicle(s,h),null);A.equal(F.fleetOffers(s,h).some(x=>x.id==='civic'),false);
 g.advance(s,s.marketPulse.base+7*D);
 A.equal(p.pulseVehicle(s,h).gross,9800);
 // Buying one market car cannot create a second contract inside the same round,
 // even after the short first job returns while the phase is still active.
 act(s,'carRent',{...dealer,id:'market'});
 const due=s.fleet.active.due;g.advance(s,due);act(s,'carRentReturn',dealer);
 A.equal(p.pulseVehicle(s,h),null);A(g.action(s,'carRent',{...dealer,id:'market'}));
}
{
 const s=g.newState();act(s,'lease');act(s,'pulseJoin',hall);
 g.advance(s,s.marketPulse.base);
 const stamp=s.cash;
 act(s,'pulseBuy',{...market,id:'vendor'});
 A.equal(s.cash,stamp-15840);
 const exp=s.stock[0].exp;g.advance(s,exp-1);
 A(!s.receipts.some(x=>x.kind==='food-waste'));
 g.advance(s,exp);A.equal(s.cash,stamp-15840);
 const lost=s.receipts.find(x=>x.kind==='food-waste');A.deepEqual(lost.data,{at:exp,n:18,cost:15840});
 g.advance(s,exp);A.equal(s.receipts.filter(x=>x.kind==='food-waste').length,1);
}
console.log('PASS pulse: dates/preview/activity windows; exact traffic/stock costs; stock and car contracts once; no repricing at close; standard week untouched.');
