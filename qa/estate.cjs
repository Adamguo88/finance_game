'use strict';
const A=require('node:assert/strict');
const {estateKinds,estateInfo,estateDamage,estateAction,estateEvent}=require('../src/estate');
const DAY=1440,WEEK=7*DAY;
const mk=(cash=60000)=>({t:300,cash,due:0,earn:0,paid:0,lots:{low:{stage:'empty',damage:0},high:{stage:'empty',damage:0}},agenda:[],log:[],damage:[],claims:[],builds:0});
const h={DAY,WEEK,dutyAllowed:()=>true,duty:()=>{},spend(s,n){if(s.cash<n)return false;s.cash-=n;s.paid+=n;return true;},
  income(s,n){s.cash+=n;s.earn+=n;},settle(s,n){const x=Math.min(s.cash,n);h.spend(s,x);s.due+=n-x;return x;},
  event(s,id,at,k,extra){if(!s.agenda.some(e=>e.id===id))s.agenda.push({id,at,k,...extra});},
  advance(s,until){for(;;){const next=s.agenda.filter(x=>x.at<=until).sort((a,b)=>a.at-b.at||a.id.localeCompare(b.id))[0];if(!next)break;s.t=next.at;s.agenda.splice(s.agenda.indexOf(next),1);A(estateEvent(s,next,h));}s.t=until;},
  say(s,msg){s.log.push(msg);}};
const op=(s,k,v)=>A.equal(estateAction(s,k,v,h),'',k);
const err=(s,k,v)=>A(estateAction(s,k,v,h),k);
function project(s,target,kind){
 op(s,'lot',target);op(s,'build',{target,kind});A.equal(s.lots[target].stage,'prep');
 A.equal(estateInfo(s,target).nextCost,estateKinds[kind].build);
 for(const k of Object.keys(estateKinds))if(k!==kind)err(s,'build',{target,kind:k});
 op(s,'build',target);A.equal(s.lots[target].stage,'build');
 A.equal(estateInfo(s,target).completionAt,s.t+estateKinds[kind].duration);
 err(s,'rent',target);err(s,'sell',target);err(s,'build',target);
 h.advance(s,s.t+estateKinds[kind].duration);
 A.equal(s.lots[target].stage,'ready');A.equal(estateInfo(s,target).level,1);
}
{
const s=mk();project(s,'low','house');A.equal(s.cash,20000);A.equal(estateDamage(s,'low'),18000);
op(s,'rent','low');err(s,'rent','low');err(s,'sell','low');err(s,'upgrade','low');
s.lots.low.damage=18000;A.equal(estateDamage(s,'low'),0);
h.advance(s,s.lots.low.rentAt);A.equal(s.cash,20000);
s.lots.low.damage=0;
h.advance(s,s.lots.low.rentAt);A.equal(s.cash,24400);
op(s,'stopRent','low');err(s,'stopRent','low');
A.equal(s.agenda.some(e=>e.k==='tenant'),false);
}
{
const s=mk(300000);project(s,'high','office');A.equal(estateDamage(s,'high'),0);
op(s,'upgrade','high');err(s,'upgrade','high');err(s,'rent','high');err(s,'sell','high');
h.advance(s,estateInfo(s,'high').completionAt);
A.equal(estateInfo(s,'high').level,2);A.equal(estateInfo(s,'high').rent,16400);
op(s,'rent','high');const due=s.lots.high.rentAt;h.advance(s,due);A.equal(s.earn,16400);
op(s,'stopRent','high');op(s,'sell','high');const listing=s.lots.high.listing;
A.equal(listing.at-s.t,2*DAY);err(s,'rent','high');err(s,'upgrade','high');err(s,'sell','high');
h.advance(s,listing.at-1);A.equal(s.earn,16400);
h.advance(s,listing.at);A.equal(s.earn,16400+listing.price);
h.advance(s,s.t+3*WEEK);A.equal(s.earn,16400+listing.price);A(!s.agenda.length);
}
{
const s=mk(300000);project(s,'low','tower');A.equal(estateInfo(s,'low').rent,19300);
A.equal(estateDamage(s,'low'),43000);
s.cash=0;h.advance(s,s.agenda.find(e=>e.k==='estateHold').at);A.equal(s.due,4600);
}
{
const s=mk(400000);project(s,'low','development');A.equal(estateInfo(s,'low').rent,0);err(s,'rent','low');
const coverage={id:'stored-damage',cover:20000,claimed:true};s.damage=[coverage];
s.claims=[{id:'claim:stored-damage'}];s.lots.low.policy={from:0,until:s.t+WEEK};
op(s,'sell','low');const listing=s.lots.low.listing;
A.equal(listing.at-s.t,3*DAY);A.equal(s.earn,0);A(s.lots.low.policy);
s.lots.low.damage=estateDamage(s,'low');h.advance(s,listing.at);
A.equal(s.earn,listing.price-52000);A.equal(s.lots.low.policy,null);
A.deepEqual(s.damage,[coverage]);A.deepEqual(s.claims,[{id:'claim:stored-damage'}]);
op(s,'lot','low');A.equal(s.lots.low.damage,0);A.equal(s.lots.low.tenant,false);
const old=s.earn;h.advance(s,s.t+3*WEEK);A.equal(s.earn,old);A.equal(s.lots.low.stage,'land');
}
{
const g=require('../src/engine');
const s=g.newState();s.cash=300000;
const act=(k,v)=>A.equal(g.action(s,k,v),'',k);
act('lot','low');act('build',{target:'low',kind:'office'});act('build','low');
g.advance(s,estateInfo(s,'low').completionAt);act('cover','low');
const storm=s.agenda.find(e=>e.k==='storm').at;
g.advance(s,storm-2*DAY);act('sell','low');
const price=s.lots.low.listing.price;
A.equal(s.lots.low.listing.at,storm);
g.advance(s,storm);
A.equal(s.earn,price-28000);A.equal(s.lots.low.stage,'empty');
const loss=s.damage.find(x=>x.target==='low');A.equal(loss.amount,28000);A.equal(loss.cover,20000);
act('claim',loss.id);A(g.action(s,'claim',loss.id));
g.advance(s,s.claims[0].at);
A.equal(s.earn,price-28000+20000);
}
console.log('PASS: property choices, construction/upgrade gates, weekly rent and liabilities, depth-based flood exposure, delayed sale and insurance snapshot preservation.');
