'use strict';
const A=require('node:assert/strict'),E=require('../src/engine.js'),B=require('../src/baylet.js');
const G=require('../src/growth.js'),{cashWeek}=require('../src/cashwave.js');
const {newState,DAY,WEEK,action,advance}=E;
function seed(){
 const s=newState();
 s.t=72*DAY+300;s.cash=100000;s.agenda=[];s.shop.leased=true;
 s.growth={origin:s.t-WEEK*4,bay:'open',done:3,paid:0,cost:0,unpaid:0,missed:0,job:null,ar:{},used:-1,inspected:-1,notice:0};
 Object.assign(s.lots.high,{stage:'ready',tenant:true,lease:{mode:'agent'}});
 return s;
}
const sign=(s,plan)=>action(s,'bayletSign',{plan,site:'garage'});
const back=(s,n)=>action(s,'bayletBack',{n:n??s.baylet.n,site:'garage'});
{
 const s=seed();s.lots.high.tenant=false;
 A.notEqual(sign(s,'early'),'');s.lots.high.tenant=true;s.manager={state:'active'};
 A.notEqual(sign(s,'early'),'');s.manager=null;
 A.equal(sign(s,'early'),'');const y=s.baylet;
 A.equal(s.cash,118000);A.equal(y.received,24000);A.notEqual(sign(s,'later'),'');A.notEqual(back(s),'');
 A.notEqual(action(s,'mgrSign',{site:'garage',plan:'wide'}),'');A.notEqual(action(s,'capSign',{site:'garage',key:'dealer'}),'');
 A.notEqual(action(s,'wsGrowExit',{site:'garage'}),'');
 const h={DAY,WEEK,dutyAllowed:()=>true},o=G.growthOffer(s,h);
 A.match(G.growthRun(s,o,'self','matched',h).why,/暫讓/);
 const ext=G.growthRun(s,o,'rent','matched',h);A.equal(ext.cost,o.kit+o.extra+o.partner);A.notEqual(ext.why,'自己工位已暫讓，本案可借外部工位。');
 const x=s.t+100;
 s.agenda.push({id:'gh',at:x,k:'growth-hold'});
 const preview=cashWeek(s,h,0,30);
 A.deepEqual(preview.rows.filter(r=>r.n==='第二工位維護').map(r=>r.when),[x+3*WEEK,x+4*WEEK]);
 advance(s,y.due);A.equal(y.state,'return');A.equal(s.cash,118000);A.equal(y.covered,10800);
 A.notEqual(back(s,999),'');A.equal(back(s),'');A.equal(s.cash,118000);A.equal(y.state,'closed');
 A.notEqual(back(s),'');A.notEqual(sign(s,'early'),'');
 advance(s,y.again);A.notEqual(sign(s,'early'),'');
 s.growth.done++;A.equal(sign(s,'early'),'');
}
{
 const s=seed();A.equal(sign(s,'later'),'');const y=s.baylet;
 A.equal(s.cash,94000);
 advance(s,y.due-1);const w=cashWeek(s,{DAY,WEEK});
 A(!w.rows.some(x=>x.val===30000));A(w.weak.some(x=>x.val===30000));
 advance(s,y.cut-60);A.equal(back(s),'','exact 60-minute handover succeeds');
 A.equal(s.cash,124000);A.equal(y.state,'closed');A.equal(y.late,false);
}
{
 const s=seed();A.equal(sign(s,'later'),'');const y=s.baylet;
 advance(s,y.cut);A.equal(y.state,'closed');A.equal(y.late,true);
 A.equal(s.cash,119200);A.equal(y.received,25200);A.notEqual(back(s),'');
}
{
 const s=seed();A.equal(sign(s,'early'),'');const y=s.baylet;
 s.cash=1000;advance(s,y.cut);A.equal(s.cash,0);A.equal(s.due,3800);A.equal(y.unpaid,3800);
 A.equal(y.state,'closed');
}
console.log('PASS bay letting: eligibility, one fee/income, ordinary external capacity, own-operation lock, true upkeep relief, conditional receipt, exact hand-back, late costs, and cooldown.');
