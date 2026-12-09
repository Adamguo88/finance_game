'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),H=require('../src/haul.js');
const {newState,action,advance,DAY}=E;
const garage=(id,by)=>({site:'garage',id,by});
function setup(car=true){
 const s=newState();
 // Deterministic test fixture for invariant checks only; browser scenarios acquire all assets normally.
 s.workshop={mode:'broker',report:{client:1},client:1};
 s.carsTrial={owned:car?{id:'a',repaired:'tires',sold:false,saleAt:null,saleQuote:55500}:null,records:{}};
 assertAct(s,'wsHaulAccept',garage('supply'));
 return s;
}
function assertAct(s,k,v){A.equal(action(s,k,v),'');}
{
 const s=setup(),gross=s.cash,j=s.haul.contract,at=s.t;
 A(action(s,'wsHaulAccept',garage('supply')));
 assertAct(s,'wsHaulSend',garage('supply','driver'));
 A.equal(s.cash,gross-11200); A.equal(s.t,at+15); A.equal(s.haul.carUntil,at+180);
 A.match(action(s,'carSale',{site:'dealer'}),/送修繕料/);
 A(action(s,'wsHaulSend',garage('supply','driver')));
 advance(s,j.end);A.equal(s.haul.carUntil,0);A.equal(j.status,'receivable');A.equal(s.cash,gross-11200);
 advance(s,j.payAt-1);A.equal(s.cash,gross-11200);
 advance(s,j.payAt);A.equal(s.cash,gross-11200+24800);A.equal(H.haulOptions(s).next,'fleet');
 assertAct(s,'wsHaulAccept',garage('fleet'));A.equal(s.haul.history[0].status,'paid');
 advance(s,s.haul.contract.until);A.equal(H.haulOptions(s).next,null);
}
{
 const s=setup(false),j=s.haul.contract,due=j.until;
 A.match(action(s,'wsHaulSend',garage('supply','self')),/需持有/);
 assertAct(s,'wsHaulExtend',garage('supply'));A.equal(j.until,due+DAY);A.equal(j.net,22400);
 A(action(s,'wsHaulExtend',garage('supply')));
 assertAct(s,'wsHaulSend',garage('supply','courier'));
 advance(s,j.end);advance(s,j.payAt);A.equal(H.haulOptions(s).next,'sample');
 assertAct(s,'wsHaulAccept',garage('sample'));
}
{
 const s=setup(),j=s.haul.contract;
 advance(s,j.until-150);
 const before=s.cash;
 A.match(action(s,'wsHaulSend',garage('supply','self')),/過交貨截止/);
 A.equal(s.cash,before);advance(s,j.until);A.equal(j.status,'missed');A.equal(H.haulOptions(s).next,'sample');
}
{
 const s=newState(),before=s.cash;A(action(s,'wsHaulAccept',garage('supply')));A.equal(s.cash,before);
}
console.log('PASS: delivery settlement timing, car sale interlock, cutoff equality, preferred vs trial routes, and single outcomes.');
