// Optional deep audit: replay seeded routes, inspect accounting and enumerate the old market state graph.
const assert=require('node:assert/strict');
const dir='../src/domain/';
const R=require(dir+'risk.js').default,T=require(dir+'model.js').default;
const Side=require(dir+'side.js').default, Shops=require(dir+'shops.js').default;
const MC=require(dir+'market-cycle.js'), M=require(dir+'market.js');
const RN=require(dir+'night-market.js');
const V=require('../src/view/risk-ui.js').default;
let riskSteps=0; const tactics={
 bulk:[['season-full','season-protect','season-ship','season-close'],['season-small','season-protect','bulk-staged','season-support'],['season-small','season-cash','season-scale','season-close']],
 split:[['split-local','split-verify','split-deliver','split-close'],['split-buyer','split-verify','split-extra','split-close'],['split-buyer','split-work','split-extra','split-close']],
 day:[['day-train','day-cover-trained','day-certified-handoff','day-close'],['day-regular','day-cover-peer','day-certified-handoff','day-repay-help'],['day-overtime','day-refuse-extra','day-urgent-work','day-close']]
};
const sum=(a,key)=>a.reduce((n,x)=>n+x[key],0);
function checked(s,id){
 const snap=JSON.stringify(s);
 const p=R.simulate(s,id); assert.equal(JSON.stringify(s),snap);
 assert.equal(p.can,true,JSON.stringify({w:s.week,id,cash:s.cash}));
 const n=R.commit(s,id); assert.equal(JSON.stringify(s),snap);
 assert.equal(n.cash,s.cash-p.timing.need+p.timing.income-p.x.out+(p.x.earn||0));
 assert.equal(n.week,s.week+1); assert.equal(n.history.length,s.history.length+1);
 assert.ok(n.cash>=0);
 assert.equal(n.debt,sum(n.bills.filter(x=>x.owed),'amount'));
 assert.ok(n.bills.every(b=>b.week>=n.week)); assert.ok(n.receipts.every(b=>b.week>=n.week));
 if(n.extension&&R.riskSeason(n).act===0)assert.equal(n.extension.openCash,n.cash);
 riskSteps++;return n;
}
const verifiedSeeds=new Map(), topics=Object.fromEntries(Object.keys(tactics).map(x=>[x,new Set()]));
let good=0,lost=0,reached=0;
for(let seed=0;seed<48;seed++){
 for(const [route,plans] of Object.entries(tactics)){
  for(let k=0;k<plans.length;k++){
   let s=checked(R.startCampaign(seed%2?'wet':'clear',seed%2?'late':'steady',seed),'career-'+route);
   let last=null;
   for(let chapter=0;chapter<26;chapter++){
    const c=R.riskSeason(s);
    topics[route].add(c.name);assert.notEqual(c.name,last); last=c.name;
    assert.equal(c.act,0);assert.equal(c.level,Math.min(5,chapter+1));
    for(let id of plans[k]){
     if(id==='split-extra'&&!R.simulate(s,id)?.can)id='split-deliver';
     if(id==='day-repay-help'&&!R.simulate(s,id)?.can)id='day-close';
     if(R.windowOf(s).gap){
      const funding=R.levers(s).find(x=>R.windowOf(R.lever(s,x.id)).gap===0);
      if(funding){s=R.lever(s,funding.id); assert.equal(R.lever(s,funding.id),null);}
      else{const failed=R.commit(s,'break');assert.equal(failed.cash,s.cash);assert.equal(failed.history.length,s.history.length);assert.equal(failed.ended,'late');lost++;break;}
     }
     if(!R.simulate(s,id)?.can){
      const next=R.decisions(s).find(a=>R.simulate(s,a.id).can);assert.ok(next,JSON.stringify({s,id}));id=next.id;
     }
     if(id==='split-extra'&&s.extension.buyerChecked===false||id==='split-extra'&&!s.extension.buyerChecked){
       const stateKey=JSON.stringify([s.week,s.cash,s.weather,s.client,c.name,c.twist,c.level,s.extension]);
       const html=V.render(s,{name:'',portrait:'',pick:id});
       const prev=verifiedSeeds.get(stateKey);
       if(prev&&prev.truth!==c.buyerReal){
        assert.equal(html,prev.html); verifiedSeeds.set(stateKey,{html,truth:c.buyerReal,crosscheck:true});
       } else if(!prev) verifiedSeeds.set(stateKey,{html,truth:c.buyerReal});
     }
     s=checked(s,id);
    }
    if(s.week!==5+chapter*4)break;
    const summary=s.summaries.at(-1);
    assert.equal(summary.endWeek,s.week);assert.equal(summary.cash,s.cash);
    assert.ok(s.jobFavor===0||s.jobFavor===1);
    if(summary.passed)good++;
   }
   if(s.week>=105)reached++;
  }
 }
}
assert.ok([...verifiedSeeds.values()].some(e=>e.crosscheck));
for(const s of Object.values(topics))assert.equal(s.size,3);
console.log({campaignRuns:48*9,reachedWeek106:reached,lost,riskSteps,good,matchingUnverifiedHtml:[...verifiedSeeds.values()].filter(x=>x.crosscheck).length});
let legacy=0;
for(const weather of ['clear','wet']) for(const client of ['steady','late']){
 let s=R.start(weather,client,77);
 for(const id of ['cash','small','walk','skipspace','delay','wages','steadyFestival','repairTools'])s=checked(s,id);
 for(let w=0;w<25;w++)for(const id of ['season-full','season-protect','season-ship','season-close'])s=checked(s,id);
 assert.equal(s.week,108);assert.equal(s.summaries.length,26);legacy++;
}
const reachedSides=new Set();
for(const id of Object.keys(Side.tales)){
 const t=Side.tales[id];
 const group=Object.keys(Side.tales).filter(i=>Side.tales[i].phase===t.phase);
 const s=Shops.newAssets(Side.newSide(T.start('wet','detour'),()=>0,group.filter(x=>x!==id)));
 assert.ok(s.side.offers.includes(id),id);
 assert.equal(Side.visible(s,t.phase).filter(q=>q.id===id).length,1);
 for(const reward of t.stops.at(-1).choices){
   let n=s;
   for(const step of t.stops){
     const a=step===t.stops.at(-1)?reward:step.choices[0];
     const q=Side.quote(n,id,a.id,step.spot,t.phase);assert.ok(q?.can);
     assert.equal(Side.apply(n,id,a.id,'__bogus__',t.phase),null);
     n=Side.apply(n,id,a.id,step.spot,t.phase);
   }
   assert.ok(Side.done(n).includes(id));assert.equal(Side.apply(n,id,reward.id,t.stops.at(-1).spot,t.phase),null);
   assert.equal(n.cash,s.cash+reward.income-reward.cost);if(reward.flag)assert.ok(n.flags[reward.flag]);
 }
 reachedSides.add(id);
}
const b=Shops.newAssets(Side.newSide({...T.start(),cash:64000}));
let buys=0;
for(const [shop,ids] of [['market',['lamp','trolley']],['dealer',['pickup']],['office',['title','prefab']]]){
 for(const id of ids){
  const n=Shops.buy(b,id,shop);assert.ok(n);assert.equal(Shops.buy(n,id,shop),null); buys++;
  if(id==='title')for(const house of ['timber','tile']){assert.ok(Shops.buy(n,house,shop)); assert.equal(Shops.buy(b,house,shop),null);buys++;}
 }
}
console.log({legacyHardOver108Weeks:legacy,allSTYSideRewards:reachedSides.size*2,STYGoodsTouched:buys});
const sites=['home','market','bread','grocery','park'], count={};let mkt=0;
for(const buyer of ['real','fake'])for(const wx of ['rain','clear']){
 const seen=new Set();
 function visit(s){
  const key=JSON.stringify(s);if(seen.has(key))return;seen.add(key);
  assert.equal(s.cash,18000+s.income-s.expense);assert.equal(s.cash,18000+sum(s.history,'delta'));assert.ok(s.cash>=0);
  if(s.ending){count[s.ending]=(count[s.ending]||0)+1;return;}
  if(s.week===2&&!s.offered)visit(M.seeOffer(s,'park'));
  for(const at of sites)for(const a of M.marketActions(s,at)){
   if(a.disabled){assert.equal(M.marketApply(s,at,a.id),null);continue;}
   const snap=JSON.stringify(s);
   const p=M.marketPreview(s,at,a.id);assert.equal(JSON.stringify(s),snap);
   const n=M.marketApply(s,at,a.id);assert.ok(n);assert.equal(JSON.stringify(s),snap);if(p)assert.deepEqual(p,n);
   if(['verify','advance','work','inspect','honorShift'].includes(a.id)){
    for(const loc of sites)assert.ok(M.marketActions(n,loc).every(r=>!['verify','advance','work','inspect','honorShift'].includes(r.id)));
   }
   if(a.id==='settle'&&M.expected(s).gap){assert.equal(n.ending,'failed');assert.deepEqual(n.history,s.history);}
   if(a.id==='nightSettle'&&RN.nightProjection(s).gap){assert.equal(n.ending,'failed');assert.deepEqual(n.history,s.history);}
   visit(n);
  }
 }
 visit(M.startMarket(buyer,wx));mkt+=seen.size;
}
assert.ok(count.clear&&count.survived&&count.failed);
console.log({mktStates:mkt,endings:count});
const meetClose=s=>{const h=MC.cycleHost(s);return MC.cycleApply(MC.cycleMeet(s,h),h,'close');};
let cycleRuns=0,cycleRounds=0;const relevant=new Set();
function apply(s,at,id){const n=MC.cycleApply(s,at,id);assert.ok(n,JSON.stringify({s,at,id}));return n;}
for(const seed of [0,1,2,7,99])for(const opening of ['gap','spiral'])for(const profile of ['independent','coop','steady']){
 let s=MC.startCycle(opening,{seed,profile});
 if(profile!=='steady'&&opening==='spiral')s=apply(s,'grocery','cut');
 const funding=opening==='spiral'?'borrow':'factor';
 if(funding==='factor'||profile!=='steady')s=apply(s,'market',funding);
 else{
  s=apply(s,'market','borrow');
 }
 for(let r=1;r<=105;r++){
  assert.equal(s.round,r);
  if(s.nextCheckpoint)s=apply(s,MC.cycleHost(s),'continue');
  for(const at of [...new Set([...sites,'shop','office'])])for(const a of MC.cycleActions(s,at))relevant.add(a.id);
  if(r===3&&opening==='spiral'&&profile!=='steady')s=apply(s,'grocery','sell');
  else if(profile==='steady'&&['takeLead','prepBakery','handBakery'].some(id=>MC.cycleActions(s,MC.cycleHost(s)).some(a=>a.id===id&&!a.reason))){
    const a=MC.cycleActions(s,MC.cycleHost(s)).find(x=>['takeLead','prepBakery','handBakery'].includes(x.id)&&!x.reason);
    // Reserve enough cash for the next repayment on small starting balances.
    if(s.cash>15000)s=apply(s,MC.cycleHost(s),a.id);
  }
  if(!s.business&&MC.cycleActions(s,'bread').some(a=>a.id==='work'&&!a.reason))s=apply(s,'bread','work');
  const q=MC.cycleQuote(s),n=meetClose(s); assert.ok(n,JSON.stringify(s));
  if(q.short){assert.equal(n.ended,'failed');assert.equal(n.cash,s.cash);break;}
  assert.equal(n.cash,s.cash-q.need+q.evening);assert.equal(n.cash,n.initialCash+n.net);
  assert.ok(n.debts.every(d=>d.due>=n.round));assert.ok(n.invoices.every(d=>d.due>=n.round));assert.equal(n.funding,null);assert.equal(n.business,null);
  s=n;cycleRounds++;
 }
 if(s.round===106)cycleRuns++;
}
assert.equal(cycleRuns,30);
console.log({cycleRunsReached106:cycleRuns,cycleRounds,exposedActionIds:[...relevant].sort()});
