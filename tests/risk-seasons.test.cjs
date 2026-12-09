const {test}=require('node:test'), assert=require('node:assert/strict');
const R=require('../src/domain/risk.js').default;
const run=(s,...ids)=>ids.reduce((n,id)=>{
 const next=R.commit(n,id);assert.ok(next,id);return next;
},s);
const reach=(seed=7)=>run(R.start('wet','late',seed),'cash','small','walk','skipspace','delay','wages','steadyFestival','repairTools');
const safe=['season-full','season-protect','season-ship','season-close'];

test('第八週的確認只結算一次，直接進下一週且保留原條件與後續帳款',()=>{
 const ids=['cash','small','walk','skipspace','delay','wages','steadyFestival'];
 const prev=run(R.start('wet','late',7),...ids);
 const pending={...prev,bills:[...prev.bills,{label:'次週既有帳款',week:8,amount:3}],receipts:[...prev.receipts,{label:'次週既有應收',week:8,amount:7}]};
 const q=R.simulate(pending,'repairTools'), a=run(pending,'repairTools');
 assert.equal(prev.summaries.length,0);
 assert.equal(a.ended,null);assert.equal(a.week,8);assert.equal(a.cash,q.cash);assert.equal(a.seed,prev.seed);
 assert.equal(a.trust,prev.trust);assert.equal(a.contract,prev.contract);assert.equal(a.history.length,8);
 assert.equal(a.summaries.length,1);assert.equal(a.summaries[0].passed,true);
 assert.deepEqual(R.riskSeason(a),R.riskSeason(reach()));
 assert.ok(R.windowOf(a).bills.some(x=>x.amount===3));assert.ok(R.windowOf(a).late.some(x=>x.amount===7));
 assert.equal(R.simulate(a,'repairTools'),null);
 const short=run({...prev,trust:1},'repairTools');
 assert.equal(short.summaries[0].passed,false);assert.equal(short.week,8);assert.equal(short.ended,null);
 const failure=R.commit({...prev,cash:0},'break');
 assert.equal(failure.ended,'late');assert.equal(failure.week,7);assert.equal(failure.summaries.length,0);
});

test('難度由付款集中與季末淨增目標上升，已備援策略能超過 80 週',()=>{
 let s=reach(),targets=[],names=[],level=[],bills=[];
 for(let i=0;i<20;i++){
  const c=R.riskSeason(s);targets.push(c.target);names.push(c.name);level.push(c.level);
  assert.equal(c.act,0);assert.equal(c.season,i+1);
  const opened=run(s,...safe.slice(0,2));
  assert.ok(R.scene(opened)[2].includes(c.twist));
  bills.push(R.windowOf(opened).need);
  s=run(opened,...safe.slice(2));
  assert.equal(s.ended,null);assert.equal(s.week,12+i*4);assert.ok(s.summaries.at(-1).passed);
  assert.equal(s.summaries.length,i+2);
  assert.equal(s.bills.length+s.receipts.length,0);
 }
 assert.deepEqual(level.slice(0,6),[1,2,3,4,5,5]);
 assert.ok(targets[4]>targets[0] && bills[4]>bills[0]);
 assert.equal(new Set(names.slice(0,3)).size,3);
});

test('同一筆委託可用縮量收尾；不準備的高壓整批即使有現金也可不達標',()=>{
 let pen=reach();
 for(let i=0;i<4;i++)pen=run(pen,...safe);
 const a=run(pen,...safe),b=run(pen,'season-full','season-cash','season-ship','season-close');
 assert.ok(a.summaries.at(-1).passed); assert.equal(b.summaries.at(-1).passed,false);
 const c=run(pen,'season-small','season-cash','season-scale','season-close');
 assert.equal(c.summaries.at(-1).original,false);assert.ok(c.cash>0);assert.equal(c.ended,null);assert.equal(R.riskSeason(c).act,0);
});

test('不同變局實際改變結算；可以看線索、預覽不扣款，晚款不抵早上缺口',()=>{
 let seen=[false,false];
 for(let seed=0;seed<24;seed++){
  let s=reach(seed);
  for(let i=0;i<2;i++)s=run(s,...safe);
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
  const failure=R.commit({...s,cash:0},'break');
  assert.equal(failure.ended,'late');assert.equal(failure.summaries.length,3);
 }
 assert.deepEqual(seen,[true,true]);
});
