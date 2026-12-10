'use strict';
const assert=require('node:assert/strict');
const {newState,newWeek,action,advance,dutyAllowed,qty,modes,DAY,WEEK}=require('../src/engine.js');
const {crewRows,crewSlots,crewActive,crewClash,CREW_BASE,CREW_BENCH}=require('../src/crew.js');
const {growthRun}=require('../src/growth.js');
const {cashWeek}=require('../src/cashwave.js');
const H={modes,qty,DAY,WEEK,dutyAllowed},before=s=>[s.t,s.cash,s.earn,s.paid,s.due];
const run=(s,k,v)=>assert.equal(action(s,k,v),'',k);
const book=(s,m)=>{const x=crewSlots(s,H).find(x=>x.m===m);assert(!x.reason,x.reason);run(s,'crewBook',{site:'shop',id:x.id});return x;};
function startup(){
 const s=newState();run(s,'lease');const old=before(s);
 run(s,'crewSign',{site:'shop'});
 assert.deepEqual(before(s),[old[0],old[1]-CREW_BASE,0,old[3]+CREW_BASE,0]);
 const snapshot=before(s);assert.notEqual(action(s,'crewSign',{site:'shop'}),'');assert.deepEqual(before(s),snapshot);
 return s;
}
{
 const s=startup();const n=book(s,'noon'),d=book(s,'dinner');
 assert.match(crewSlots(s,H).find(x=>x.m==='am').reason,/最多先排兩/);
 assert.equal(crewRows(s).length,2);
 assert.equal(cashWeek(s,H).weak.filter(x=>x.n.includes('代班')).length,2);
 assert.equal(cashWeek(s,H).rows.filter(x=>x.n.includes('代班')).length,0);
 const beforeCancel=before(s);run(s,'crewCancel',{site:'shop',id:d.id});assert.deepEqual(before(s),beforeCancel);
 advance(s,n.start);assert(!s.open);assert.equal(s.crew.missed,1);assert.equal(s.cash,beforeCancel[1]);
 assert.match(s.receipts[0].data.detail,/未扣 700/);
 run(s,'release');const finalAt=crewActive(s).end;
 advance(s,finalAt+DAY);assert(!crewActive(s));assert.equal(s.crew.state,'ended');assert.equal(s.crew.fees,CREW_BASE);
}
{
 const s=startup();run(s,'buyMeal',{id:'bento',n:6});
 const n=book(s,'noon');const beforeRun=before(s);
 advance(s,n.start);assert.equal(s.cash,beforeRun[1]-n.fee);
 assert.equal(s.open.coveredBy,'crew');assert.equal(s.crew.started,1);
 assert(crewClash(s,n.end+59,n.end+72));
 assert.equal(crewClash(s,n.end+60,n.end+90),null);
 advance(s,n.end+90);assert(!s.open);assert.equal(s.crew.sales, s.lastSale.total);assert.equal(s.crew.cogs,s.lastSale.cogs);
 assert.equal(s.crew.fees,CREW_BASE+n.fee);
}
{
 const s=startup();const n=book(s,'noon');s.t=n.start-45;
 s.growth={bay:'open',done:2};const offer={i:0,deadline:s.t+DAY,ownMins:195,kit:19000};
 const blocked=growthRun(s,offer,'crew','basic',H);
 assert.match(blocked.why,/撞到 午餐/);
 assert.equal(growthRun(s,offer,'self','basic',H).why,'');
 assert.equal(growthRun(s,offer,'helper','basic',H).why,'');
 run(s,'crewCancel',{site:'shop',id:n.id});
 const free=growthRun(s,offer,'crew','basic',H);assert.equal(free.why,'');assert.equal(free.bench,CREW_BENCH);
}
{
 const s=startup();const d=book(s,'dinner');
 run(s,'release');assert(!crewRows(s).length);assert(!s.agenda.some(e=>e.k==='crew-start'));
 advance(s,d.end);assert(!s.open);assert.equal(s.crew.fees,CREW_BASE);
 assert.notEqual(action(newWeek('weekday'),'crewSign',{site:'shop'}),'');
}
console.log('PASS 排班成本、跨業衝突、休息界線、通知、取消與到期。');
