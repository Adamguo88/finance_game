'use strict';
const A=require('node:assert/strict'),e=require('../src/engine.js'),m=require('../src/recovery.js');
const h={DAY:e.DAY,WEEK:e.WEEK,dutyAllowed:e.dutyAllowed};
function initial(){
 const s=e.newState();s.cash=112000;
 s.shop.leased=true;s.shop.policy={from:0,until:20*e.DAY};
 s.lots.low={stage:'ready',kind:'house',level:1,damage:0,tenant:true,policy:{from:0,until:20*e.DAY},lease:{id:1,mode:'agent',rate:3520},rentAt:e.WEEK+1020};
 s.agenda.push({id:'rent',at:e.WEEK+1020,k:'tenant',target:'low',token:0,leaseID:1});
 A.equal(e.action(s,'recJoin',{site:'hall'}),'');
 e.advance(s,e.WEEK+540);
 A.equal(m.recActive(s).lodgeAt,e.WEEK+1200);
 A.equal(m.recActive(s).jobs.low.cover,12000);
 A.equal(m.recActive(s).jobs.shop.cover,18000);
 return s;
}
const go=(s,k)=>e.action(s,'recBook',{site:'hall',i:1,k});
{
 const s=initial(),q=m.recQuote(s,'low',h);A.equal(q.fin,e.WEEK+960);
 A.equal(e.action(s,'repair','low'),'這次是共修案件，到公所安排同一位師傅，不能重複用舊修復。');
 A.equal(go(s,'low'),'');A(go(s,'shop'));A(s.lots.low.damage);
 e.advance(s,q.fin);A(!s.lots.low.damage);A(s.shop.damage);
 e.advance(s,e.WEEK+1020);A.equal(s.cash,112000-8000-18000+3520);
 e.advance(s,e.WEEK+1200);A.equal(s.recovery.case.lodge,'avoided');A.equal(s.recovery.lodge,0);
 A.equal(go(s,'shop'),'');e.advance(s,8*e.DAY+960);A.equal(s.shop.damage,0);A.equal(s.recovery.completed,1);
}
{
 const s=initial();A.equal(go(s,'shop'),'');e.advance(s,e.WEEK+960);A.equal(s.shop.damage,0);A.equal(s.lots.low.damage,18000);
 e.advance(s,e.WEEK+1200);A.equal(s.recovery.lodge,4200);A.equal(s.cash,112000-8000-24000-4200);
 for(const d of s.damage)A.equal(e.action(s,'claim',d.id),'');
 e.advance(s,s.claims[0].at);A.equal(s.lots.low.damage,18000);A.equal(s.recovery.lodge,4200);A.equal(s.cash,112000-16000-24000-4200+30000);
 A.equal(s.claims.length,0);
}
console.log('共修：同雨雙損、原修理攔截、師傅不能重疊、晚間費、租與理賠分開通過。');
