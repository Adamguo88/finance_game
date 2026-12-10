'use strict';
const A=require('node:assert/strict'),g=require('../src/engine.js'),{leaseFindJobs}=require('../src/tenancy.js'),{corpAgenda}=require('../src/corporate.js'),{wsUpcoming,wsView}=require('../src/workshop.js'),{haulFocus}=require('../src/haul.js'),{eqSchedule}=require('../src/equipment.js'),{planMeal,planTracked,planToggle,planBoard}=require('../src/planner.js');
const h={...g,leaseFindJobs,corpAgenda,wsUpcoming,wsView,haulFocus,eqSchedule};
{
 const s=g.newState();
 A(!planTracked(s,'am'));A(planToggle(s,'am'));A(planTracked(s,'am'));
 A.equal(planMeal(s,'am',h).target,'shop');
 A.equal(g.action(s,'lease'),'');
 A.equal(planMeal(s,'am',h).target,'market');
 A.equal(g.action(s,'stock',{m:'am',n:12}),'');
 A.match(planMeal(s,'am',h).label,/可以準備/);
 A.equal(g.action(s,'hire','am'),'');
 A.match(planMeal(s,'am',h).label,/員工正在/);
 A.equal(g.action(s,'rest'),'');
 A.doesNotMatch(planMeal(s,'am',h).label,/可以準備/);
 A(planToggle(s,'am'));A(!planTracked(s,'am'));
 A(!planBoard(s,h).food.some(x=>x.id==='food:am'));
}
{
 const s=g.newState();
 s.shop.leased=true;s.t=g.DAY;
 s.stock=[{m:'pm',n:12,exp:s.t+g.DAY}];
 A.match(planMeal(s,'pm',h).label,/可以準備/);
 s.shifts.pm=0;const next=planMeal(s,'pm',h);
 A(next.at>s.t);A(!next.urgent);A.doesNotMatch(next.label,/可以準備/);
 s.stock[0].exp=s.t+20;
 A.equal(planMeal(s,'pm',h).target,'market');
}
{
 const s=g.newState(),t=s.t;
 s.due=4200;s.loan={left:3,late:0};s.agenda.push({id:'loan:test',at:t+500,k:'loan'});
 s.lots.high={...s.lots.high,stage:'build',completionAt:t+1200,policy:null,damage:0};
 s.carsTrial={owned:{saleAt:t+130,sold:false}};
 s.damage.push({id:'damage:1',target:'low',cover:2000,claimed:false});
 s.claims.push({id:'claim:1',target:'high',at:t+300,amount:7600});
 s.gear={status:'holding',fastBy:t+400,slowBy:t+900,mode:'consign',fixedAt:0};
 s.agenda.push({id:'equipment:pay',at:t+230,k:'eq-paid'});
 s.haul={contract:{id:'supply',status:'accepted',until:t+410}};
 s.lots.low.corp={status:'setup',fitBy:t+420};
 const before=JSON.stringify(s),a=planBoard(s,h);
 for(const id of ['overdue','bill:loan','claim:damage:1','pending:claim:1','prop-build:high','car','gear-offer','haul','corp:low'])A(a.items.some(x=>x.id===id),id);
 A.equal(a.items.find(x=>x.id==='car').passive,true);
 A.equal(a.items.find(x=>x.id==='haul').arrival,'workshop');
 A.equal(JSON.stringify(s),before);
}
{
 const s=g.newState();s.cash=1000;s.agenda[0].at=s.t+60;
 const due=planBoard(s,h).items.find(r=>r.id==='bill:living');
 A.equal(due.group,'now');A(due.urgent);A.match(due.summary,/還差 7,000/);
 A.equal(s.cash,1000);A.equal(s.due,0);
}
console.log('PASS planner: four meal lifecycle, midnight cycle, due/read-only projections, assets, allocations and no automatic effects.');
