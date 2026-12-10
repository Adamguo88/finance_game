'use strict';
const A=require('node:assert/strict'),e=require('../src/engine.js'),g=require('../src/growth.js');
const act=(s,k,v={})=>e.action(s,'wsGrow'+k,{site:'garage',...v});
function setup(cash=60000){
 const s=e.newState();s.cash=cash;s.workshop={report:{client:1},mode:'broker'};
 A.equal(act(s,'Join'),'');A.notEqual(act(s,'Join'),'');return s;
}
const helper={DAY:e.DAY,WEEK:e.WEEK,dutyAllowed:e.dutyAllowed};
{
 const s=setup(),offer=g.growthOffer(s,helper);
 A(offer.risky);A.equal(act(s,'Inspect'),'');
 A.equal(act(s,'Accept',{i:offer.i}),'');A.equal(s.cash,60000);
 const run=g.growthRun(s,s.growth.job,'rent','matched',helper);
 A.equal(act(s,'Start',{i:offer.i,by:'rent',parts:'matched'}),'');
 A.equal(s.cash,60000-run.cost);A(act(s,'Start',{i:offer.i,by:'rent',parts:'matched'}));
 e.advance(s,run.end);A.equal(s.growth.job.status,'ready');A.equal(s.cash,60000-run.cost);
 A.equal(act(s,'Check',{i:0}),'');A.equal(s.growth.ar[0].gross,offer.gross);A.equal(s.cash,60000-run.cost);
 const at=s.growth.ar[0].at;e.advance(s,at);A.equal(s.cash,60000-run.cost+offer.gross);
 e.advance(s,at);A.equal(s.cash,60000-run.cost+offer.gross);
}
{
 const s=setup(150000),offer=g.growthOffer(s,helper);
 A.equal(act(s,'Build'),'');A.equal(s.cash,58000);A(act(s,'Build'));
 A.equal(act(s,'Accept',{i:offer.i}),'');
 A.match(act(s,'Start',{i:0,by:'self',parts:'basic'}),/已完工/);
 e.advance(s,s.growth.bayAt);A.equal(s.growth.bay,'open');
 A.equal(act(s,'Start',{i:0,by:'self',parts:'basic'}),'');
 A.equal(s.growth.job.status,'ready');A.equal(act(s,'Check',{i:0}),'');A.equal(s.growth.job.status,'rework');
 A.equal(act(s,'Rework',{i:0}),'');A.equal(act(s,'Check',{i:0}),'');A.equal(s.growth.done,1);
 A.equal(act(s,'Exit'),'');e.advance(s,s.growth.bayAt);
 A.equal(s.growth.bay,'sold');A.equal(s.growth.paid,105200);A(act(s,'Build'));
 A.equal(Object.keys(s.growth.ar).length,0);A.equal(s.growth.paid,105200);A(!s.agenda.some(x=>x.k==='growth-hold'));
}
{
 const s=setup(),o=g.growthOffer(s,helper);
 A.equal(act(s,'Accept',{i:o.i}),'');A.equal(act(s,'Start',{i:o.i,by:'rent',parts:'basic'}),'');
 e.advance(s,o.deadline-g.GROW_CHECK);A.equal(act(s,'Check',{i:0}),'');
 A(!s.growth.job&&!Object.keys(s.growth.ar).length);A.equal(s.growth.missed,1);
 e.advance(s,s.growth.origin+e.WEEK);A.equal(g.growthOffer(s,helper).gross,78000);
}
console.log('第二工位：成本、交期邊界、欠款未入現金及退出款通過。');
