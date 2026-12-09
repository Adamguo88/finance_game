'use strict';
const A=require('node:assert/strict'),e=require('../src/engine.js'),w=require('../src/week.js');
const {modes,DAY,newWeek,action,advance,shopTick,qty,dutyAllowed,shiftPrep,fit}=e;
function act(s,key,v){const err=action(s,key,v);A.equal(err,'',key+' @ '+e.moment(s.t));}
function at(s,t){if(t<s.t)return false;advance(s,t);return true;}
function job(s,d){
 if(!at(s,(d-1)*DAY+330)||!e.canStartWork(s))return false;
 act(s,'work');for(const k of ['job','market','shop','job'])act(s,'workTask',k);
 return true;
}
function buy(s,lot){
 if(qty(s)+lot.n>72||s.cash<lot.cost*lot.n)return false;
 if(!dutyAllowed(s,lot.id?15:30))return false;
 act(s,lot.id?'buyMeal':'stock',lot.id?{id:lot.id,n:lot.n}:{m:lot.m,n:lot.n,q:lot.q||'basic'});
 return true;
}
const raw=(m,n)=>({m,n,cost:modes[m].cost});
const dish=(id,n)=>({id,n,cost:require('../src/shop.js').MEALS[id].cost});
function shift(s,d,k,lot,staff){
 const abs=(d-1)*DAY+modes[k].start;
 if(!at(s,Math.max(s.t,abs-60))||s.t>abs+15)return false;
 if(qty(s,k)<(lot.n===36?12:lot.n))buy(s,lot);
 if(!qty(s,k))return false;
 if(!at(s,Math.max(s.t,abs-shiftPrep(s,k))))return false;
 const f=fit(s,k);if(!f||s.open||!staff&&!dutyAllowed(s,f.end-s.t)||staff&&s.cash<e.staffFee(s,k))return false;
 const count=s.week.stats.sold;
 act(s,staff?'hire':'open',k);
 const steps=[];
 if(staff){
  while(s.open){
   const o=s.open,stamp=s.agenda.find(x=>x.k==='staff-sale').at;
   advance(s,stamp);steps.push(o.cust);
  }
 }else{
  while(s.open){
   const o=s.open;
   shopTick(s);steps.push(o.cust);
  }
 }
 const band=w.weekBand(s,k,modes[k],d-1,f.first,f.end);
 if(band){
  const shoppers=steps.reduce((a,b)=>a+b,0);
  A(shoppers>=band.low&&shoppers<=band.high,JSON.stringify({k,d,band,shoppers}));
  A(s.week.stats.sold-count<=shoppers);
 }
 return true;
}
const strategies={
 conservative(s,d){
  if([1,3,5].includes(d))job(s,d);
  if([2,4,6,7].includes(d))shift(s,d,'am',raw('am',12),false);
 },
 growth(s,d){
  if(d<=7)shift(s,d,'am',raw('am',36),true);
  if([2,3,5,6,7].includes(d))shift(s,d,'dinner',dish('fish',12),false);
 },
 hybrid(s,d){
  if([1,3,5].includes(d))job(s,d);
  if([1,4,6].includes(d))shift(s,d,'noon',dish('bento',6),false);
  if([2,5,7].includes(d))shift(s,d,'pm',raw('pm',12),false);
 }
};
function run(key,fn){
 const s=newWeek(key);
 act(s,'lease');for(let d=1;d<=7;d++)fn(s,d);
 act(s,'wait',w.WEEK_FINAL_AT+DAY);
 A.equal(s.t,w.WEEK_FINAL_AT);
 A.ok(s.week.report);
 A.equal(s.week.report.cash,s.cash);
 A.equal(s.week.report.stall,s.week.report.sales-s.week.report.stock-s.week.report.staff-s.week.report.lease);
 A(s.week.report.lease<=15000&&s.week.report.lease>=12000);
 if(!s.week.report.due)A.equal(s.week.report.lease,15000);
 return s.week.report;
}
const rows=[];
for(const key of Object.keys(w.WEEK_SCENARIOS)){
 for(const [name,fn] of Object.entries(strategies)){
  const r=run(key,fn);
  A.deepEqual(r,run(key,fn),'same scenario and steps must replay exactly');
  rows.push([key,name,r.cash,r.stall,r.wages,r.expired,r.waste,r.stockValue,r.due]);
 }
}
A(rows.some(x=>x[3]<0));
A(rows.some(x=>x[3]>0));
A(new Set(rows.map(x=>x[2])).size>4);
{
 const s=newWeek('rain');
 act(s,'lease');
 act(s,'stock',{m:'am',n:36});
 act(s,'stock',{m:'am',n:12});
 A(s.cash<18000);
 act(s,'wait',w.WEEK_FINAL_AT+DAY*3);
 A(s.week.report.due>0);A.equal(s.week.report.expired,48);A.equal(s.week.report.waste,48*380);
 const r=JSON.stringify(s.week.report);
 const old=s.t,owing=s.due;act(s,'aid');
 A(s.cash>0);A(s.t>old);
 act(s,'pay');A(s.due<owing);A.equal(JSON.stringify(s.week.report),r);
}
{
 const s=newWeek('weekday');advance(s,330);
 act(s,'lease');act(s,'loan');
 act(s,'wait',w.WEEK_FINAL_AT+720);
 A.equal(s.cash,20600);
 A.equal(s.week.report.futureLoan,21000);
 A.equal(s.week.report.lease,15000);
 A.equal(s.week.report.netIn,0);
 const settled=s.cash;act(s,'wait',s.t+15);A.equal(s.cash,settled);
}
{
 const s=e.newState();act(s,'wait',w.WEEK_FINAL_AT);
 A.equal(s.week,undefined);A.equal(s.cash,52000);
}
console.log('scenario,strategy,cash,stall_cash,wages,spoiled,cost_of_waste,unsold_stock,due');
for(const row of rows)console.log(row.join(','));
console.log('PASS: 3 scenarios × 3 strategies, exact replay, forecast bounds, no double settlement, recovery after arrears, base sandbox unaffected.');
