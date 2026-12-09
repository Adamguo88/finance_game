'use strict';
const A=require('node:assert/strict');
const g=require('../src/engine');
function doIt(s,k,v){A.equal(g.action(s,k,v),'',k);return s}
function sales(s){let n=0;while(s.open&&n++<36)g.shopTick(s);A(!s.open);}
{
const s=g.newState();
A.equal(g.canStartWork(s),false);
A.equal(g.nextWorkClock(s),330);
doIt(s,'wait',g.nextWorkClock(s));doIt(s,'work');
A.equal(s.cash,60000);A.equal(s.t,330);A.equal(s.payroll,0);
A(g.action(s,'work'));A(g.action(s,'wait',s.t+g.DAY));A(g.action(s,'rest'));
A(g.action(s,'aid'));A(g.action(s,'workTask','market'));
A.equal(g.getWorkState(s).expectedSite,'job');
doIt(s,'workTask','job');A(g.action(s,'workTask','job'));A.equal(s.cash,60000);
doIt(s,'workTask','market');A(g.action(s,'workTask','job'));
doIt(s,'workTask','shop');A.equal(s.cash,60000);
doIt(s,'workTask','job');
A.equal(s.cash,69000);A.equal(s.t,510);A.equal(s.payroll,9000);
A.equal(g.getWorkState(s),null);A.deepEqual(s.lastShift,{id:'bakery:1',status:'paid'});
A(g.action(s,'work'));A(g.action(s,'workTask','job'));
doIt(s,'wait',g.WEEK+540);A.equal(s.cash,61000);A.equal(s.floods,1);
}
{
const s=g.newState();
const complete=()=>{doIt(s,'work');for(const site of ['job','market','shop','job'])doIt(s,'workTask',site);};
for(const d of [1,3,5]){
 const at=g.nextWorkClock(s);A.equal(g.day(at),d);doIt(s,'wait',at);complete();
}
A.equal(s.payroll,27000);A.equal(g.day(g.nextWorkClock(s)),8);
doIt(s,'wait',6*g.DAY+330);
A(g.action(s,'work'));A.equal(s.payroll,27000);
}
{
const s=g.newState();
doIt(s,'wait',g.nextWorkClock(s));doIt(s,'work');doIt(s,'workTask','job');doIt(s,'abortWork');
A(g.action(s,'work'));A(g.action(s,'workTask','job'));A.equal(s.payroll,0);
A.equal(s.lastShift.status,'aborted');A.equal(g.day(g.nextWorkClock(s)),3);
doIt(s,'wait',g.nextWorkClock(s));doIt(s,'work');
g.advance(s,g.getWorkState(s).endAt+1);
A.equal(g.getWorkState(s),null);A.equal(s.lastShift.status,'expired');A.equal(s.payroll,0);
A.equal(g.day(g.nextWorkClock(s)),5);
doIt(s,'wait',g.nextWorkClock(s));
A(!g.action(s,'work'));A.equal(s.cash,60000);
}
{
const s=g.newState();
doIt(s,'lease');doIt(s,'stock',{m:'am',n:24});doIt(s,'open','am');sales(s);
A.equal(s.lastSale.sold,24);A.equal(s.lastSale.total,21600);
A(s.cash>60000);
doIt(s,'cover','shop');doIt(s,'wait',g.WEEK+540);
A.equal(s.shop.damage,24000);A.equal(s.damage[0].cover,18000);
doIt(s,'claim',s.damage[0].id);A(g.action(s,'claim',s.damage[0].id));A.equal(s.claims.length,1);
doIt(s,'repair','shop');A.equal(s.shop.damage,0);
const before=s.cash,c=s.claims[0];g.advance(s,c.at);
A.equal(s.cash,before-11000+18000);A.equal(s.claims.length,0);
}
{
const s=g.newState();
doIt(s,'lease');doIt(s,'stock',{m:'pm',n:24});doIt(s,'wait',1230);doIt(s,'open','pm');sales(s);
A.equal(s.t,1560);A.equal(s.restUntil,1920);
A.equal(s.shifts.pm,0);
doIt(s,'wait',1770);A(g.action(s,'work'));A(g.action(s,'open','am'));
}
{
const s=g.newState();
doIt(s,'lot','low');doIt(s,'build','low');doIt(s,'build','low');
A(g.action(s,'build','low'));A(g.action(s,'rent','low'));
g.advance(s,s.agenda.find(e=>e.k==='build').at);A.equal(s.lots.low.stage,'ready');
doIt(s,'rent','low');const due=s.agenda.find(e=>e.k==='tenant').at;
g.advance(s,g.WEEK+540);A.equal(s.lots.low.damage,18000);
g.advance(s,due);A.equal(s.cash,12000);doIt(s,'aid');doIt(s,'repair','low');A.equal(s.cash,0);A.equal(s.lots.low.damage,0);
g.advance(s,s.agenda.find(e=>e.k==='tenant').at);A(s.log.some(e=>e.s.includes('租金 3,520')));
}
{
const s=g.newState();doIt(s,'loan');A(g.action(s,'loan'));A.equal(s.cash,78000);A.equal(s.earn,0);
g.advance(s,g.WEEK*82);A(s.due>0);A.equal(s.cash,0);A.equal(s.floods>1,true);
doIt(s,'aid');A.equal(s.cash,6000);A(g.action(s,'aid'));doIt(s,'pay');A.equal(s.cash,0);
}
{
const s=g.newState();doIt(s,'lease');doIt(s,'stock',{m:'pm',n:12});
g.advance(s,g.WEEK+510);doIt(s,'cover','shop');g.advance(s,g.WEEK+540);
A.equal(s.damage[0].cover,0);A(g.action(s,'claim',s.damage[0].id));
}
{
const s=g.newState();doIt(s,'lease');doIt(s,'stock',{m:'am',n:12});doIt(s,'open','am');g.shopTick(s);doIt(s,'stop');A(g.action(s,'open','am'));
}
const leave=g.newState();doIt(leave,'lease');g.advance(leave,g.WEEK+540);doIt(leave,'release');A.equal(leave.due,24000);A(!leave.agenda.some(x=>x.k==='lease'));
{
const s=g.newState();
A(g.action(s,'aid'));s.cash=0;doIt(s,'aid');g.advance(s,g.DAY+300);doIt(s,'aid');g.advance(s,2*g.DAY+300);
A(g.action(s,'aid'));A.equal(s.cash,12000);
g.advance(s,g.WEEK+300);doIt(s,'aid');
}
console.log('PASS: eleven model scenarios; includes roster cap, waits and replays never paying, ordered bakery tasks, abort/expiry, protection, rent, recovery and 82 weeks.');
