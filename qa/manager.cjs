'use strict';
const A=require('node:assert/strict'),e=require('../src/engine'),m=require('../src/manager'),w=require('../src/cashwave');
function start(plan,cash=200000){
 const s=e.newState();s.t=14*e.DAY+300;s.agenda=[];s.cash=cash;
 s.workshop={report:{client:1},closed:false};e.action(s,'wsGrowJoin',{site:'garage'});s.growth.bay='open';s.growth.done=3;
 A.equal(e.action(s,'mgrSign',{site:'garage',plan}),'');A.equal(s.cash,cash);A(m.mgrLock(s));
 A(e.action(s,'wsGrowExit',{site:'garage'}));A(e.action(s,'capSign',{site:'garage',key:'dealer'}));
 e.advance(s,s.manager.start);return s;
}
const to=(s,i)=>e.advance(s,s.manager.start+i*e.WEEK);
const p=(s,k,i=s.manager.current.i)=>e.action(s,k,{site:'garage',id:s.manager.id,i});
{
 const s=start('lean'),b=s.manager,first=b.current;
 A.equal(m.mgrUpcomingWitness(s,{DAY:e.DAY,WEEK:e.WEEK}),b.start+2*e.WEEK+4*e.DAY+420);
 A.equal(s.cash,170000);A.equal(first.phase,'making');A(e.action(s,'wsGrowAccept',{site:'garage',i:1}));
 e.advance(s,first.finish);A.equal(first.phase,'receivable');A.equal(s.cash,170000);
 A(w.cashWeek(s,{DAY:e.DAY,WEEK:e.WEEK}).rows.some(x=>x.val===64400));
 e.advance(s,first.at);A.equal(s.cash,234400);A(!Object.keys(b.sales).length);
 to(s,1);A.equal(b.current.phase,'approval');A.equal(s.cash,234400);
 A.equal(p(s,'mgrDecline'),'');A.equal(s.cash,234400);
 to(s,2);A.equal(b.current.phase,'approval');A.equal(p(s,'mgrMake'),'');
 const third=b.current;A.equal(s.cash,209000);A.equal(third.phase,'ready');
 e.advance(s,third.due-45);A.equal(p(s,'mgrCheck'),'');A.equal(third.phase,'receivable');
 e.advance(s,third.at);A.equal(s.cash,280200);A.equal(b.missed,0);A.equal(b.skips,1);
}
{
 const s=start('wide',57000),b=s.manager;A.equal(b.current.phase,'approval');A.equal(s.cash,57000);
 A.match(b.current.why,/25,000/);
 p(s,'mgrExit');e.advance(s,b.end+e.WEEK);A.equal(s.cash,57000);A(!Object.keys(b.sales).length);
}
{
 const s=start('wide'),b=s.manager;to(s,2);const j=b.current;
 A.equal(j.phase,'making');A.equal(m.mgrDeadline(s),j.due);A(p(s,'mgrExit'));
 e.advance(s,j.due);A.equal(j.phase,'missed');A.equal(b.missed,1);A.equal(j.cost,36800);
 A.equal(p(s,'mgrExit'),'');const c=s.cash;e.advance(s,b.end+2*e.WEEK);A.equal(s.cash,c);
}
{
 const s=start('wide');to(s,1);const b=s.manager,j=b.current;e.advance(s,j.finish);
 const pending=j.at,cash=s.cash;A.equal(p(s,'mgrExit'),'');
 A.equal(e.action(s,'mgrSign',{site:'garage',plan:'lean'}),'');
 e.advance(s,pending);A(s.manager.previous>=78600);A(s.cash>cash);A(!Object.values(s.manager.sales).some(r=>r.at===pending));
}
console.log('PASS 店長費、上限及保留金、互斥工位、本人驗收、沒做不扣、已付失約、退出與舊款唯一入帳。');
