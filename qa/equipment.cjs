'use strict';
const A=require('node:assert/strict'),{DAY,newState,action,advance}=require('../src/engine.js');
const k=(s,key,id)=>action(s,key,{site:'market',id});
function setup(){const s=newState();A.equal(k(s,'eqStart'),'');return s;}
const act=(s,key,v)=>A.equal(k(s,key,v),'');
const facts=s=>{act(s,'eqProbe','stamp');act(s,'eqProbe','load');};
{
 const s=setup();facts(s);act(s,'eqDeal','buy');A.equal(s.cash,45500);
 A(k(s,'eqProbe','load'));act(s,'eqFix');A.equal(s.cash,42100);
 act(s,'eqSend','slow');const date=s.gear.freight.payAt;
 A.equal(s.gear.status,'receivable');A.equal(s.cash,42100);A(k(s,'eqFollow'));
 advance(s,date-1);A.equal(s.cash,42100);advance(s,date);A.equal(s.cash,75700);
 A(k(s,'eqSend','fast'));act(s,'eqStart');A.equal(s.gear.status,'paid');
 act(s,'eqFollow');advance(s,s.gear.followAt);A.equal(s.cash,80300);A(k(s,'eqFollow'));
}
{
 const s=setup();act(s,'eqDeal','consign');A.equal(s.cash,60000);A(k(s,'eqSend','slow'));
 facts(s);act(s,'eqFix');A.equal(s.cash,59100);
 A(k(s,'eqSend','slow'));advance(s,s.gear.fixedAt);act(s,'eqSend','slow');
 advance(s,s.gear.freight.payAt);A.equal(s.cash,67500);A.equal(s.gear.received,8400);
}
{
 const s=setup();act(s,'eqDeal','buy');act(s,'eqSend','fast');A.equal(s.cash,57900);
 A(!s.gear.trust);A(k(s,'eqFollow'));A(k(s,'eqDeal','buy'));
}
{
 const s=setup();facts(s);act(s,'eqDeal','buy');act(s,'eqFix');act(s,'eqHire');
 const start=s.gear.hired.start;
 A(k(s,'eqSend','fast'));A(k(s,'eqSalvage'));A.equal(s.cash,42100);
 advance(s,start+3*DAY);A.equal(s.cash,39700);
 advance(s,start+7*DAY);A.equal(s.cash,39500);
 advance(s,start+14*DAY);A.equal(s.cash,36900);
 act(s,'eqSalvage');advance(s,s.gear.salvageAt);A.equal(s.cash,48500);
 A(k(s,'eqSalvage'));A.equal(s.gear.received,27200);
}
{
 const s=setup();advance(s,s.gear.fastBy-45);
 act(s,'eqDeal','consign');A.match(k(s,'eqSend','fast'),/截止/);A.equal(s.cash,60000);
 act(s,'eqExit');act(s,'eqStart');A(k(s,'eqDeal','buy'));A.equal(s.gear.status,'closed');
}
console.log('PASS: early equipment evidence, purchase and commission, liability timing, sale/retain exclusivity and no replay income.');
{
 const s=setup();facts(s);act(s,'eqDeal','buy');act(s,'eqFix');
 A.equal(action(s,'lease'), '');
 A.equal(action(s,'eqInstall',{site:'shop'}),'');
 A(k(s,'eqHire'));A(k(s,'eqSend','fast'));
 A.equal(action(s,'stock',{m:'am',n:12,q:'basic'}),'');
 const track=s.stock[0],old=s.t+2*DAY;
 A.equal(track.exp,old+DAY);A.equal(track.coldBase,old);
 const meal=Object.keys(require('../src/shop.js').MEALS)[0];
 A.equal(action(s,'buyMeal',{id:meal,n:6}),'');
 A.equal(s.stock.find(b=>b.q==='ready').exp-s.t,DAY);
 advance(s,old+30);A.equal(track.n,12);
 A.equal(action(s,'eqUninstall',{site:'shop'}),'');
 A.equal(s.stock.length,0);A(!s.agenda.some(e=>e.k==='eq-power'));
}
{
 const s=setup();facts(s);act(s,'eqDeal','buy');act(s,'eqFix');
 A.equal(action(s,'lease'),'');
 A.equal(action(s,'eqInstall',{site:'shop'}),'');
 const electric=s.agenda.find(e=>e.k==='eq-power');
 advance(s,electric.at-2*DAY-120);
 A.equal(action(s,'stock',{m:'am',n:12,q:'basic'}),'');
 const original=s.stock[0].coldBase;
 A(original<electric.at&&s.stock[0].exp>electric.at);
 advance(s,electric.at-1);
 s.cash=0;const debt=s.due; // Model-only inability to pay fixture; browser playtests never inject money.
 advance(s,electric.at);
 A.equal(s.due,debt+1600);A.equal(s.stock.length,0);
 A(!s.gear.power);A(!s.agenda.some(e=>e.k==='eq-power'));
 A(action(s,'eqResume',{site:'shop'}));
 s.cash=s.due;A.equal(action(s,'pay'),'');
 A.equal(action(s,'eqResume',{site:'shop'}),'');
 A(s.gear.power);A.equal(s.stock.length,0);
}
