'use strict';
const A=require('node:assert/strict'),e=require('../src/engine.js'),mod=require('../src/pledge.js');
const h={DAY:e.DAY,WEEK:e.WEEK},act=(s,k,v={})=>e.action(s,'wsPledge'+k,{site:'garage',...v});
const test=()=>{
 const s=e.newState();s.growth={done:2};A.equal(act(s,'Join'),'');A(act(s,'Join'));return s;
};
{
 const s=test(),v=mod.pledgeView(s,h),[a,b]=v.jobs;
 A(mod.pledgeClash(a,b));A.equal(act(s,'Ask',{i:0}),'');A.equal(act(s,'Move',{i:0}),'');
 const [x,y]=mod.pledgeView(s,h).jobs;A(!mod.pledgeClash(x,y));A.equal(x.gross,29000);
 for(const id of ['neighbor','fleet'])A.equal(act(s,'Sign',{i:0,id}),'');
 A.equal(s.cash,23000);A(act(s,'Check',{i:0,id:'neighbor'}));
 // Check at the exact last possible start (and finish at deadline).
 e.advance(s,x.deadline-45);A.equal(act(s,'Check',{i:0,id:'neighbor'}),'');
 e.advance(s,y.at);A.equal(act(s,'Check',{i:0,id:'fleet'}),'');
 A.equal(s.cash,23000);A.equal(s.pledge.passed,2);A.equal(s.pledge.failed,0);
 const ts=Object.values(s.pledge.ar).map(a=>a.at).sort((a,b)=>a-b);
 e.advance(s,ts[1]);const before=s.cash;A.equal(s.pledge.cashIn,90000);
 e.advance(s,ts[1]);A.equal(s.cash,before);
}
{
 const s=test(),v=mod.pledgeView(s,h);
 for(const id of ['neighbor','fleet'])A.equal(act(s,'Sign',{i:0,id}),'');
 e.advance(s,v.hand);A.equal(act(s,'Check',{i:0,id:'fleet'}),'');
 A(act(s,'Check',{i:0,id:'neighbor'}));e.advance(s,v.hand+60);
 A.equal(s.pledge.failed,1);A.equal(s.pledge.trust,0);
 e.advance(s,v.next);const w=mod.pledgeView(s,h);
 A.equal(w.jobs[0].gross,34400);
 A.equal(act(s,'Ask',{i:1}),'');A(act(s,'Move',{i:1}));
 A.equal(act(s,'Sign',{i:1,id:'neighbor'}),'');
 e.advance(s,w.hand);A.equal(act(s,'Check',{i:1,id:'neighbor'}),'');A.equal(s.pledge.trust,1);A.equal(s.pledge.bad.neighbor,0);
}
console.log('預約簿：真時窗、提前簽約、付款只算一次、錯過失信與復原通過。');
