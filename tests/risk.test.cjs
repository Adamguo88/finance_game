const assert=require('node:assert/strict'),g=require('../src/domain/risk.js').default;
const play=(s,ids)=>ids.reduce((x,id)=>{const n=g.commit(x,id);assert.ok(n,id);return n;},s);
const bankrupt=play(g.start('wet','late'),['insurance','big']);
const timing=g.windowOf(bankrupt);assert.equal(timing.gap,3);assert.ok(timing.income>timing.gap);
assert.equal(g.simulate(bankrupt,'walk').can,false);
const dead=g.commit(bankrupt,'break');assert.equal(dead.ended,'late');assert.equal(dead.lateGap,3);
const rescue=g.lever(bankrupt,'bridge');assert.equal(rescue.debt,21);assert.equal(rescue.cash,bankrupt.cash+18);
assert.equal(g.windowOf(rescue).gap,0);assert.equal(g.lever(rescue,'bridge'),null);
const owed=play(rescue,['walk','skipspace']);assert.equal(g.windowOf(owed).bills.some(x=>x.amount===21),true);
const partial=play(g.start('clear','steady'),['cash','small']);
assert.ok(g.levers(partial).some(x=>x.id==='factor'));
assert.equal(g.lever(partial,'factor').cash,partial.cash+30);
assert.ok(g.lever(partial,'factor').receipts.every(x=>x.label!=='第二段確定款'));
const wet=play(g.start('wet','late'),['cash','small','walk','skipspace','delay','wages','steadyFestival','repairTools']);
assert.equal(wet.ended,null);assert.equal(wet.summaries[0].passed,true);assert.ok(wet.cash>=88&&wet.trust>=4&&wet.debt===0);
assert.equal(g.commit(wet,'help'),null);
let checked=0,wins=0,missed=0;
for(const weather of ['wet','clear'])for(const client of ['late','steady']){
 let routes=0,good=0;
 function scan(s){
  if(s.ended||s.summaries.length){routes++;if(s.summaries[0]?.passed)good++;if(s.ended==='late')missed++;return;}
  if(g.windowOf(s).gap)scan(g.commit(s,'break'));
  for(const x of g.decisions(s)){const n=g.commit(s,x.id);if(n)scan(n);}
 }
 scan(g.start(weather,client));
 assert.ok(good>0&&good/routes<.25,{weather,client,good,routes});
 checked+=routes;wins+=good;
}
console.log({checked,wins,missed});
