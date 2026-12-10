'use strict';
const A=require('node:assert/strict'),e=require('../src/engine'),c=require('../src/capacity'),g=require('../src/growth'),{cashWeek}=require('../src/cashwave');
const h={DAY:e.DAY,WEEK:e.WEEK,dutyAllowed:e.dutyAllowed};
const a=(s,k,v)=>A.equal(e.action(s,k,{site:'garage',...v}),'',k);
function base(){
 const s=e.newState();
 s.agenda=[];s.cash=200000;
 s.workshop={report:{client:2},closed:false};
 a(s,'wsGrowJoin',{});Object.assign(s.growth,{bay:'open',done:2});
 return s;
}
function sign(s,key){
 const q=c.capQuote(s,key,h);A(!q.why);a(s,'capSign',{key,i:q.slots[0].i});
 return c.capCurrent(s);
}
function run(s,o,by='self'){
 a(s,'wsGrowAccept',{i:o.i});a(s,'wsGrowStart',{i:o.i,by,parts:'matched'});
 e.advance(s,s.growth.job.ends);
 return s.growth.job;
}
{
 const s=base(),t=sign(s,'dealer');
 A.equal(s.cash,182000);A.equal(s.earn,0);
 A.notEqual(e.action(s,'wsGrowExit',{site:'garage'}),'');
 A.notEqual(e.action(s,'capSign',{site:'garage',key:'community',i:1}),'');
 for(const q of t.slots){
  e.advance(s,q.open);const o=g.growthOffer(s,h);A.equal(o.windowOpen,q.from);A.equal(o.type,q.type);
  run(s,o);
  A.match(e.action(s,'wsGrowCheck',{site:'garage',i:o.i}),/客戶尚未到場/);
  e.advance(s,q.to-45);
  a(s,'wsGrowCheck',{i:o.i}); // actual check ends exactly at closing time
  A.equal(q.result,'done');A.equal(t.missed,0);
 }
 A.equal(t.state,'returning');A.equal(s.capacity.standing.dealer,3);
 A(cashWeek(s,h).rows.some(x=>x.val===18000&&x.n.includes('保證款')));
 const before=s.earn;
 e.advance(s,t.refundAt);A.equal(t.returned,18000);A.equal(s.earn,before);
 A.equal(c.capQuote(s,'dealer',h).amount,13500);
 A.match(c.capQuote(s,'dealer',h).why,/兩輪自由/);
 e.advance(s,s.growth.origin+t.nextAt*h.WEEK);
 A.equal(c.capQuote(s,'dealer',h).why,'');
 A.match(c.capQuote(s,'dealer',h).slots[0].title,/外縣市車隊/);
 const second=sign(s,'dealer');A.equal(second.round,2);
 e.advance(s,second.slots[0].open);A.equal(g.growthOffer(s,h).risky,false);
 const jb=run(s,g.growthOffer(s,h));e.advance(s,jb.windowOpen);a(s,'wsGrowCheck',{i:jb.i});A.equal(second.done,1);
}
{
 const s=base(),t=sign(s,'dealer'),q=t.slots[0];
 e.advance(s,q.open);
 const o=g.growthOffer(s,h),job=run(s,o);
 e.advance(s,q.from-40);const old=[q.to,job.gross,s.cash,s.t];
 a(s,'capMove',{i:o.i});
 A.deepEqual([q.to,job.gross,s.cash,s.t],[old[0]+h.DAY,old[1]-5400,old[2],old[3]]);
 A.notEqual(e.action(s,'capMove',{site:'garage',i:o.i}),'');
 A.equal(s.agenda.filter(x=>x.k==='growth-deadline'&&x.i===o.i).length,1);
 e.advance(s,old[0]);A.equal(q.result,null);
 e.advance(s,q.from);a(s,'wsGrowCheck',{i:o.i});A.equal(q.result,'done');
}
{
 const s=base(),t=sign(s,'community');
 e.advance(s,t.slots[0].to);A.equal(t.escrow,8000);
 e.advance(s,t.slots[1].to);A.equal(t.state,'returning');A.equal(t.escrow,4000);
 A.equal(t.slots[2].result,'cancelled');A.equal(s.capacity.standing.community,-2);
 e.advance(s,t.refundAt);A.equal(s.cash,192000);A.equal(s.earn,0);A.equal(s.paid,8000);
 A.equal(c.capQuote(s,'community',h).amount,15000);A.equal(c.capQuote(s,'dealer',h).amount,18000);
}
{
 const s=base(),t=sign(s,'dealer'),x=g.growthOffer(s,h);A.equal(x.capSerial,undefined);
 a(s,'capExit',{});A.equal(t.escrow,12000);
 e.advance(s,t.refundAt);A.equal(s.cash,194000);
 s.street={paid:15600};A.equal(c.capQuote(s,'community',h).amount,10500);
 s.street={paid:9200};A.equal(c.capQuote(s,'community',h).amount,12000);
}
console.log('PASS 客戶驗收窗、同刻結案、改期、押金退款、失約記錄與往來價格。');
