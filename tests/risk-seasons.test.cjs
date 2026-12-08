const {test}=require('node:test'), assert=require('node:assert/strict');
const R=require('../src/domain/risk.js').default;
const run=(s,...ids)=>ids.reduce((n,id)=>{
 const next=R.commit(n,id);assert.ok(next,id);return next;
},s);
const reach=(seed=7)=>run(R.start('wet','late',seed),'cash','small','walk','skipspace','delay','wages','steadyFestival','repairTools');
const safe=['season-full','season-protect','season-ship','season-close'];

test('第八週仍先獨立結算，續約保留資產、已做選擇與相同條件',()=>{
 const end=reach(),a=R.continueContract(end),b=R.continueContract(reach());
 assert.equal(end.ended,'win');
 assert.equal(a.week,8);assert.equal(a.cash,end.cash);assert.equal(a.trust,end.trust);
 assert.equal(a.contract,end.contract);assert.equal(a.history,end.history);
 assert.deepEqual(R.riskSeason(a),R.riskSeason(b));
 assert.equal(R.continueContract({...end,ended:'short'}).cash,end.cash);
 assert.equal(R.continueContract({...end,ended:'late'}),null);
 assert.equal(R.continueContract({...end,bills:[{week:8,amount:3}]}),null);
});

test('難度由付款集中與季末淨增目標上升，已備援策略能超過 80 週',()=>{
 let s=R.continueContract(reach()),targets=[],names=[],level=[],bills=[];
 for(let i=0;i<20;i++){
  const c=R.riskSeason(s);targets.push(c.target);names.push(c.name);level.push(c.level);
  assert.equal(c.act,0);assert.equal(c.season,i+1);
  const opened=run(s,...safe.slice(0,2));
  assert.ok(R.scene(opened)[2].includes(c.twist));
  bills.push(R.windowOf(opened).need);
  s=run(opened,...safe.slice(2));
  assert.equal(s.ended,'season');assert.equal(s.week,12+i*4);assert.ok(s.lastSeason.passed);
  assert.equal(s.bills.length+s.receipts.length,0);
  s=R.continueContract(s);
 }
 assert.deepEqual(level.slice(0,6),[1,2,3,4,5,5]);
 assert.ok(targets[4]>targets[0] && bills[4]>bills[0]);
 assert.equal(new Set(names.slice(0,3)).size,3);
});

test('同一筆委託可用縮量收尾；不準備的高壓整批即使有現金也可不達標',()=>{
 let pen=R.continueContract(reach());
 for(let i=0;i<4;i++)pen=R.continueContract(run(pen,...safe));
 const a=run(pen,...safe),b=run(pen,'season-full','season-cash','season-ship','season-close');
 assert.ok(a.lastSeason.passed); assert.equal(b.lastSeason.passed,false);
 const c=run(pen,'season-small','season-cash','season-scale','season-close');
 assert.equal(c.lastSeason.original,false);assert.ok(c.cash>0);assert.ok(R.continueContract(c));
});

test('不同變局實際改變結算；可以看線索、預覽不扣款，晚款不抵早上缺口',()=>{
 let seen=[false,false];
 for(let seed=0;seed<24;seed++){
  let s=R.continueContract(reach(seed));
  for(let i=0;i<2;i++)s=R.continueContract(run(s,...safe));
  const c=R.riskSeason(s);
  seen[Number(c.needsSupply)]=true;
  assert.ok(R.outline(s).some(line=>line.includes(c.twist)));
  s=run(s,'season-full','season-cash');
  const p=R.simulate(s,'season-ship');
  assert.equal(p.x.out,12+3*(c.needsSupply?3:2));
  assert.equal(s.receipts.length,0);
  s=run(s,'season-ship');
  const w=R.windowOf({...s,cash:0});
  assert.ok(w.income>w.need);
  assert.ok(w.bills.some(b=>b.amount===(c.needsSupply?8:11)));
  assert.equal(R.simulate({...s,cash:0},'season-close').can,false);
  assert.equal(R.commit({...s,cash:0},'break').ended,'late');
 }
 assert.deepEqual(seen,[true,true]);
});
