'use strict';
const A=require('node:assert/strict');
const {newState,action,advance,WEEK,DAY}=require('../src/engine.js');
const {estateInfo}=require('../src/estate.js');
const {leaseFindJobs,tenancyView}=require('../src/tenancy.js');
function ok(s,k,v){A.equal(action(s,k,v),'',k);}
function bad(s,k,v){A(action(s,k,v),k);}
function setup(place='high',kind='house'){
 const s=newState();s.cash=400000;ok(s,'lot',place);
 ok(s,'build',{target:place,kind});ok(s,'build',{target:place,kind});
 advance(s,estateInfo(s,place).completionAt);return s;
}
function sign(s,target='high'){ok(s,'rent',{target,mode:'direct'});return s.lots[target].lease;}
function care(s,route='hired',target='high'){ok(s,'tenantCare',{target,route});}
{
 const s=setup(),v=sign(s);const r=s.lots.high.rentAt,start=s.t;
 A.equal(v.careAt,start+3*DAY);A.equal(v.rate,3520);A.equal(leaseFindJobs(s)[0].kind,'care');
 bad(s,'tenantCare',{target:'high',route:'car'});
 A.equal(s.t,start);
 const cash=s.cash;care(s);A.equal(s.cash,cash-3100);A.equal(s.t,start+90);A(v.careDone);
 bad(s,'tenantCare',{target:'high',route:'hired'});bad(s,'tenantRenew','high');
 advance(s,r-1);A.equal(s.earn,0);advance(s,r);A.equal(s.earn,3520);A.equal(leaseFindJobs(s)[0].kind,'end');
 advance(s,v.end-WEEK);ok(s,'tenantRenew','high');bad(s,'tenantRenew','high');
 advance(s,v.end);A.equal(v.term,2);A.equal(s.earn,3*3520);A(!v.careDone);A.equal(leaseFindJobs(s)[0].kind,'care');
 const at=v.careAt;ok(s,'tenantExtend','high');bad(s,'tenantExtend','high');
 A.equal(v.rate,3040);A.equal(v.careAt,at+DAY);advance(s,at);A(s.lots.high.tenant);
 care(s);
 advance(s,v.end);A.equal(s.earn,3*3520+3*3040);A.equal(s.lots.high.tenant,false);A.equal(s.lots.high.vacantUntil,s.t+2*DAY);
 bad(s,'rent','high');
 const earned=s.earn;advance(s,s.lots.high.vacantUntil);ok(s,'rent','high');
 A.equal(tenancyView(s,'high',estateInfo(s,'high')).lease.rate,2560);
 advance(s,s.lots.high.rentAt);A.equal(s.earn,earned+2560);
 ok(s,'stopRent','high');A(!s.agenda.some(x=>x.target==='high'&&x.k==='tenant'));bad(s,'rent','high');
}
{
 const s=setup(),v=sign(s);
 advance(s,v.careAt-90);bad(s,'tenantCare',{target:'high',route:'hired'});
 advance(s,v.end);A.equal(s.earn,0);A.equal(s.lots.high.lease,null);
 A.equal(s.agenda.filter(x=>x.target==='high'&&x.k.startsWith('tenant')).length,0);
}
{
 const s=setup(),v=sign(s);
 ok(s,'carInspect',{site:'dealer',id:'a',part:'tires'});ok(s,'carBuy',{site:'dealer',id:'a'});
 bad(s,'tenantCare',{target:'high',route:'car'});
 ok(s,'carRepair',{site:'garage',kind:'tires'});
 const cash=s.cash,t=s.t;care(s,'car');
 A.equal(s.cash,cash-1200);A.equal(s.t,t+45);A(v.careDone);
 ok(s,'carQuote',{site:'dealer'});ok(s,'carSale',{site:'dealer'});
 A(!tenancyView(s,'high',estateInfo(s,'high')).car.ok);
}
{
 const s=setup('low'),storm=s.agenda.find(x=>x.k==='storm').at;
 advance(s,storm-45);const v=sign(s,'low'),cash=s.cash;
 care(s,'hired','low');
 A.equal(s.cash,cash-3100);A(!v.careDone);A.equal(s.lots.low.damage,18000);
 ok(s,'repair','low');care(s,'hired','low');A(v.careDone);
}
{
 const s=setup('low'),at=s.t+WEEK;
 ok(s,'rent','low');
 s.agenda.find(x=>x.k==='storm').at=at;
 advance(s,at);
 A.equal(s.lots.low.damage,18000);A.equal(s.earn,0);
}
console.log('PASS: rental route gating, actual vs scheduled cash, renewal/expiry, one extension, uninsured visit collision, vehicle state, no duplicate rent.');
