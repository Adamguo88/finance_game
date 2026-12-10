'use strict';
const A=require('node:assert/strict');
const {newState,action,advance,WEEK,DAY}=require('../src/engine.js');
const {estateInfo}=require('../src/estate.js');
const {leaseFindJobs,tenancyView,tenancyReview,tenancyNextTalk}=require('../src/tenancy.js');
const ok=(s,k,v)=>A.equal(action(s,k,v),'',k);
const no=(s,k,v)=>A(action(s,k,v),k);
const deals=(s,mode,target='high')=>ok(s,'tenantDeal',{target,mode});
function setup(target='high'){
 const s=newState();s.cash=200000;
 ok(s,'lot',target);
 for(let i=0;i<2;i++)ok(s,'build',{target,kind:'house'});
 advance(s,estateInfo(s,target).completionAt);
 ok(s,'rent',{target,mode:'direct'});
 const v=s.lots[target].lease;
 no(s,'tenantAuto',{target,mode:'on'});
 ok(s,'tenantCare',{target,route:'hired'});
 const stamp=s.t,c=s.cash;
 ok(s,'tenantAuto',{target,mode:'on'});
 A.equal(s.t,stamp);A.equal(s.cash,c);
 A.equal(v.rate,target==='low'?4840:3520);
 no(s,'tenantAuto',{target,mode:'on'});
 no(s,'tenantDeal',{target,mode:'defer'});
 return {s,v,p:s.lots[target]};
}
function enterReview(s,v,after=tenancyNextTalk(v,WEEK)){
 advance(s,after);
 A.equal(v.term%3,0);
 A.equal(v.careDone,true);A.equal(v.careAt,null);
 A.equal(leaseFindJobs(s).find(j=>j.kind==='talk').at,v.end);
}
{
 const {s,v,p}=setup();
 const before=s.earn;
 const talk=tenancyNextTalk(v,WEEK);
 A.equal(talk,v.end+5*WEEK);
 advance(s,v.end);
 A.equal(v.term,2);A.equal(s.earn-before,10560);
 A.equal(v.rate,2880);A(v.careDone);A.equal(v.careAt,null);
 A(!s.agenda.some(e=>e.k==='tenant-care'));
 A(!leaseFindJobs(s).length);
 A.equal(tenancyView(s,'high',estateInfo(s,'high')).stable,2880);
 enterReview(s,v,talk);
 A.equal(tenancyReview(v),'timing');
 no(s,'tenantDeal',{target:'high',mode:'basic'});
 const beforeDeal=s.cash;
 deals(s,'defer');A.equal(s.cash,beforeDeal);
 no(s,'tenantDeal',{target:'high',mode:'lower'});
 no(s,'tenantAuto',{target:'high',mode:'off'});
 advance(s,v.end);const first=p.rentAt;
 A.equal(v.term,4);A(v.careDone);
 const beforeRent=s.earn;
 advance(s,first);
 A.equal(s.earn,beforeRent);A.equal(v.owed,2880);
 A.equal(leaseFindJobs(s).find(j=>j.kind==='owed').amount,2880);
 no(s,'stopRent','high');
 advance(s,first+WEEK);A.equal(v.owed,0);A.equal(s.earn,beforeRent+5760);
 advance(s,first+WEEK);A.equal(s.earn,beforeRent+5760);
 enterReview(s,v);
 A.equal(tenancyReview(v),'condition');
 const cash=s.cash;
 s.cash=2079;no(s,'tenantDeal',{target:'high',mode:'upkeep'});
 A.equal(v.renewPlan,null);A.equal(s.cash,2079);
 s.cash=cash;deals(s,'upkeep');A.equal(s.cash,cash-2080);
 A.equal(v.rate,2880);no(s,'tenantDeal',{target:'high',mode:'upkeep'});no(s,'stopRent','high');
 advance(s,v.end);A.equal(v.rate,3520);
 const old=s.earn;advance(s,p.rentAt+2*WEEK);A.equal(s.earn,old+10560);A.equal(v.rate,2880);
}
{
 const {s,v,p}=setup();
 enterReview(s,v);deals(s,'lower');advance(s,v.end);A.equal(v.rate,2496);
 const before=s.earn;advance(s,p.rentAt+2*WEEK);A.equal(s.earn-before,7488);
 enterReview(s,v);const pre=s.cash;deals(s,'basic');A.equal(s.cash,pre);
 advance(s,v.end);A.equal(v.rate,2560);
 const old=s.earn;advance(s,p.rentAt+2*WEEK);A.equal(s.earn,old+7680);
}
{
 const {s,v,p}=setup();
 enterReview(s,v);advance(s,v.end);
 A.equal(p.lease,null);A(p.vacantUntil>s.t);A(!s.agenda.some(e=>e.target==='high'&&e.k==='tenant'));
 no(s,'tenantDeal',{target:'high',mode:'defer'});
 advance(s,p.vacantUntil);ok(s,'rent','high');A.equal(p.lease.mode,'agent');
}
{
 const {s,v,p}=setup('low');
 // Bring the next storm to the end of the agreement to test clock ordering and repair requirement.
 const storm=s.agenda.find(e=>e.k==='storm');storm.at=v.end;
 advance(s,v.end-1);A.equal(p.damage,0);advance(s,v.end);
 A.equal(p.damage,18000);A.equal(p.lease,null);
 A.equal(s.earn,2*4840);
}
{
 const {s,v,p}=setup('low');
 let e=s.agenda.find(e=>e.k==='storm');
 e.at=v.end+12*WEEK;
 enterReview(s,v);deals(s,'defer','low');advance(s,v.end);advance(s,p.rentAt);
 const old=s.earn;const at=p.rentAt;e.at=at;advance(s,at);
 A.equal(p.damage,18000);
 A.equal(s.earn-old,3960,'collected earlier eligible rent despite new damage');
 A.equal(v.owed,0);
}
console.log('PASS fixed tenancy: stable authorization, unchanged costs, two contract windows, 2-week cash timing, once only, storm ordering, refusal, fallback and vacancy.');
