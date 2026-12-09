'use strict';
const A=require('node:assert/strict'),g=require('../src/engine'),{estateInfo,estateKinds}=require('../src/estate');
const {DAY,WEEK}=g;
const act=(s,k,v)=>A.equal(g.action(s,k,v),'',k+' @ '+g.moment(s.t));
const bad=(s,k,v)=>A(g.action(s,k,v),k);
function wait(s,v) {
 while(s.t<v){
  const before=s.t;act(s,'wait',Math.min(v,s.t+31*DAY));A(s.t>before);
 }
}
function work(s){
 act(s,'work');for(const site of ['job','market','shop','job'])act(s,'workTask',site);
}
function data(s,w){
 return {week:w,cash:s.cash,due:s.due,earn:s.earn,paid:s.paid,payroll:s.payroll,builds:s.builds,storms:s.floods,
  low:s.lots.low.stage==='ready'?estateInfo(s,'low').label:'-',high:s.lots.high.stage==='ready'?estateInfo(s,'high').label:'-'};
}
const checkpoints=[1,8,26,52,80];
function simple(name,fn){
 const s=g.newState();let calls=0;
 for(const w of checkpoints){const end=w*WEEK+300;calls+=fn(s,end);A.equal(s.t,end);console.log(name,JSON.stringify(data(s,w)), 'actions:'+calls);}
 return s;
}
simple('idle',(s,t)=>{wait(s,t);return 0;});
const bakery=simple('bakery',(s,t)=>{
 let count=0;
 for(;;){const next=g.nextWorkClock(s);if(next>=t||next===null)break;wait(s,next);if(!g.canStartWork(s))break;work(s);count+=5;}
 wait(s,t);return count;
});
A.equal(bakery.payroll,2160000);A.equal(bakery.cash,1580000);A.equal(bakery.due,0);
const aid=simple('relief-only',(s,end)=>{
 let calls=0;
 for(let t=s.t;t<end;t+=DAY){wait(s,t);if(g.canAid(s)){act(s,'aid');calls++;}if(s.due&&s.cash){act(s,'pay');calls++;}}
 wait(s,end);return calls;
});
A.equal(aid.due,0);
function schedule(s,target,kind,upgrade=false){
 act(s,'lot',target);act(s,'build',{target,kind});
 bad(s,'build',{target,kind:kind==='house'?'office':'house'});
 act(s,'build',target);bad(s,'rent',target);bad(s,'sell',target);
 const at=estateInfo(s,target).completionAt;
 wait(s,at-1);A.equal(s.lots[target].stage,'build');
 wait(s,at);A.equal(s.lots[target].stage,'ready');
 if(upgrade){
  if(s.lots[target].damage)act(s,'repair',target);
  act(s,'upgrade',target);bad(s,'upgrade',target);bad(s,'sell',target);
  const end=estateInfo(s,target).completionAt;
  wait(s,end-1);A.equal(s.lots[target].level,1);
  wait(s,end);A.equal(s.lots[target].level,2);
 }
}
function capitalize(s,n){
 while(s.cash<n){const next=g.nextWorkClock(s);A.notEqual(next,null);wait(s,next);work(s);}
}
function cashflowProject(kind,level,target){
 const s=g.newState(),cfg=estateKinds[kind];const requested=g.floors[target].price+cfg.prep+cfg.build+(level===2?cfg.upgrade:0);
 capitalize(s,requested+84000);
 schedule(s,target,kind,level===2);
 if(s.lots[target].damage)act(s,'repair',target);
 const i=estateInfo(s,target);const closeDays=cfg.marketDays;
 if(i.rent){
   act(s,'rent',target);bad(s,'rent',target);bad(s,'sell',target);bad(s,'upgrade',target);
   const prior=s.earn,when=s.lots[target].rentAt;wait(s,when-1);A.equal(s.earn,prior);
   wait(s,when);
   A.equal(s.earn,prior+(s.lots[target].damage?0:Math.floor(i.rent*.8)));
   act(s,'stopRent',target);A(!s.agenda.some(z=>z.target===target&&z.k==='tenant'));
 }else bad(s,'rent',target);
 act(s,'sell',target);const p=s.lots[target].listing;bad(s,'sell',target);bad(s,'rent',target);
 A.equal(p.at,s.t+closeDays*DAY);
 const before=s.earn;wait(s,p.at-1);A.equal(s.earn,before);wait(s,p.at);
 A(s.earn>=before);A.equal(s.lots[target].stage,'empty');
 const after=s.earn;wait(s,s.t+WEEK);A.equal(s.earn,after);
 A(!s.agenda.some(z=>z.target===target));
 console.log('property',kind,level,target,JSON.stringify({requested,rent:i.rent,hold:i.hold,closeDays,price:p.price,realized:after-before,damagedScheduled:i.damage}));
}
for(const kind of Object.keys(estateKinds))for(const level of [1,2])for(const target of ['low','high'])cashflowProject(kind,level,target);
function passiveTower(){
 const s=g.newState(),c=estateKinds.tower,goal=g.floors.high.price+c.prep+c.build+c.upgrade+36000;
 let readyAt=0,passive=0;
 for(const w of checkpoints){
  const end=w*WEEK+300;
  for(;;){
   if(s.cash>=goal&&!readyAt){
    schedule(s,'high','tower',true);act(s,'rent','high');readyAt=s.t;passive=s.earn;break;
   }
   if(readyAt)break;
   const t=g.nextWorkClock(s);if(t>=end)break;
   wait(s,t);work(s);
  }
  wait(s,end);console.log('tower-income',JSON.stringify({...data(s,w),readyAt,passiveGross:s.earn-passive}));
 }
 A(readyAt>WEEK&&readyAt<26*WEEK);A.equal(s.due,0);
 return s;
}
passiveTower();
{
 const s=g.newState();act(s,'lease');act(s,'loan');act(s,'lot','low');
 act(s,'build','low');act(s,'build','low');wait(s,estateInfo(s,'low').completionAt);act(s,'rent','low');
 wait(s,7*WEEK+540);
 A.equal(s.cash,0);A(s.due>0);A.equal(s.loan.left,0);A(s.loan.late>0);bad(s,'loan');
 const before=s.due;act(s,'aid');act(s,'pay');A.equal(s.due,before-6000);
 while(s.due){
  const t=g.nextWorkClock(s);wait(s,t);work(s);act(s,'pay');
 }
 A.equal(s.loan.late,0);act(s,'loan');
 console.log('arrears-recovered',JSON.stringify({...data(s,g.day(s.t)/7),dueAtStress:before,loan:s.loan}));
}
{
 const s=g.newState();act(s,'lease');
 const t1=s.agenda.find(x=>x.k==='storm').at;
 wait(s,t1);A.equal(s.shop.damage,24000);
 const t2=s.agenda.find(x=>x.k==='storm').at;
 capitalize(s,76000);wait(s,t2-60);
 const cash=s.cash,paid=s.paid;
 act(s,'repair','shop');
 A.equal(s.t,t2+60);A.equal(s.shop.damage,24000);A.equal(s.cash,cash-24000);A.equal(s.paid,paid+24000);
 A.match(s.log[0].s,/施工途中再遇暴雨，新增 24,000 待修/);
 A.equal(s.log[0].k,'bad');
 A.deepEqual(s.damage.map(x=>x.id),['storm:1:shop','storm:2:shop']);
 act(s,'repair','shop');A.equal(s.shop.damage,0);A.match(s.log[0].s,/修好了/);
 console.log('repair storm race: previous repair paid once, new damage kept and reported, subsequent normal repair works');
}
{
 const s=g.newState();bad(s,'cancelPrep','low');act(s,'lot','low');bad(s,'cancelPrep','low');
 act(s,'build',{target:'low',kind:'office'});
 A.equal(s.cash,15500);bad(s,'build','low');bad(s,'sell','low');
 wait(s,3*WEEK+300);
 A(s.due>0);const oldDue=s.due,oldPay=s.paid,oldEarn=s.earn;
 const oldHold=s.agenda.find(x=>x.k==='estateHold'&&x.target==='low').at;
 A.equal(estateInfo(s,'low').cancelRefund,9000);
 act(s,'cancelPrep','low');A.equal(s.cash,9000);A.equal(s.due,oldDue);A.equal(s.paid,oldPay);A.equal(s.earn,oldEarn);
 A.equal(s.estateRefunds,9000);A.equal(s.lots.low.stage,'land');A.equal(estateInfo(s,'low').cancelRefund,0);
 bad(s,'cancelPrep','low');A.equal(s.cash,9000);A(!s.agenda.some(x=>x.k==='estateHold'&&x.target==='low'));
 wait(s,oldHold);A.equal(s.cash,9000);A.equal(s.due,oldDue);
 act(s,'sell','low');const close=s.lots.low.listing.at;
 wait(s,close);A.equal(s.cash,26000);A.equal(s.lots.low.stage,'empty');A.equal(s.due,oldDue);
 console.log('cancel prep: refund once, historic dues retained, later holding canceled, land remains tradable');
}
{
 const s=g.newState();act(s,'lot','low');act(s,'build',{target:'low',kind:'office'});
 act(s,'cancelPrep','low');
 const oldWeek=s.t+WEEK;
 act(s,'build',{target:'low',kind:'house'});act(s,'build','low');bad(s,'cancelPrep','low');
 wait(s,oldWeek);
 A.equal(s.lots.low.kind,'house');A.equal(s.lots.low.stage,'ready');
 A(!s.agenda.some(x=>x.k==='estateHold'&&x.target==='low'));
 A.equal(s.estateRefunds,9000);
}
{
 const s=g.newState(),c=estateKinds.development,goal=g.floors.high.price+c.prep+c.build+24000;
 let closed=0,cashReadyAt=0;
 for(const w of checkpoints){
  const end=w*WEEK+300;
  while(s.t<end){
   const p=s.lots.high;
   if(!cashReadyAt){
    if(s.cash>=goal)cashReadyAt=s.t;
    else{const next=g.nextWorkClock(s);if(next+180>end)break;wait(s,next);work(s);continue;}
   }
   if(p.listing){
    if(p.listing.at>end)break;
    wait(s,p.listing.at);closed++;continue;
   }
   if(p.stage==='ready'){act(s,'sell','high');continue;}
   if(p.stage==='build'){if(p.completionAt>end)break;wait(s,p.completionAt);continue;}
   if(p.stage==='empty'){
    if(s.t+120>end)break;
    A(s.cash>=goal-24000);
    act(s,'lot','high');act(s,'build',{target:'high',kind:'development'});act(s,'build','high');
   }
  }
  wait(s,end);
  console.log('developer-flip',JSON.stringify({...data(s,w),closed,cashReadyAt}));
 }
 A(closed>50);A.equal(s.due,0);
}
{
 const s=g.newState();
 capitalize(s,225000);schedule(s,'low','office');
 if(s.lots.low.damage)act(s,'repair','low');
 let t=s.agenda.find(x=>x.k==='storm').at;
 wait(s,t-DAY+1);act(s,'cover','low');
 wait(s,t);
 const no=s.damage.find(x=>x.id==='storm:'+s.floods+':low');A.equal(no.cover,0);bad(s,'claim',no.id);
 act(s,'repair','low');
 while(s.lots.low.policy.until>=s.agenda.find(x=>x.k==='storm').at){
  t=s.agenda.find(x=>x.k==='storm').at;wait(s,t);act(s,'repair','low');
 }
 t=s.agenda.find(x=>x.k==='storm').at;wait(s,t-DAY);act(s,'cover','low');
 wait(s,t);
 const yes=s.damage.find(x=>x.id==='storm:'+s.floods+':low');A.equal(yes.cover,20000);
 act(s,'claim',yes.id);bad(s,'claim',yes.id);
 const at=s.claims[0].at,earned=s.earn;
 wait(s,at-1);A.equal(s.earn,earned);wait(s,at);A.equal(s.earn,earned+20000);
 act(s,'repair','low');
 console.log('claim boundaries: 1 minute late = 0; exact 1-day lead = 20,000 on damage 28,000; no credit before 7 days');
}
console.log('PASS: all 4 building types × 2 grades × 2 elevations, recurrent rent/cost, gated repeatable 80 weeks, arrears recovery, and repair and cancellation regressions.');
