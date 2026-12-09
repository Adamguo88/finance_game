const {test}=require('node:test'),assert=require('node:assert/strict');
const R=require('../src/domain/risk.js').default;
const step=(s,...ids)=>ids.reduce((a,id)=>{
 const x=R.commit(a,id);assert.ok(x,'cannot do '+id+' in week '+(a.week+1)+' cash '+a.cash);return x;
},s);
const start=(seed=4)=>R.startCampaign('clear','steady',seed);
const campaign=(route,seed)=>step(start(seed),'career-'+route);
const plans={
 bulk:['season-full','season-protect','season-ship','season-close'],
 split:['split-local','split-verify','split-deliver','split-close'],
 day:['day-train','day-cover-trained','day-certified-handoff','day-close']
};

test('同一序章由第 1 週決定三條玩法，帳本不重開、不代選第二週',()=>{
 const a=start(), ids=R.decisions(a).map(x=>x.id);
 assert.deepEqual(ids,['career-bulk','career-split','career-day']);
 assert.deepEqual(R.scene(a).slice(0,2),['home','林姨的三張便條']);
 assert.deepEqual(ids.map(id=>R.simulate(a,id).cash),[26,28,30]);
 assert.equal(a.cash,28);assert.equal(a.contract,null);
 const branches=ids.map(id=>step(a,id));
 assert.deepEqual(branches.map(s=>s.cash),[26,28,30]);
 assert.deepEqual(branches.map(s=>s.contract),['big','small','day']);
 assert.equal(new Set(branches.map(s=>R.scene(s)[1])).size,3);
 for(const s of branches){
  assert.equal(s.week,1);assert.equal(s.history.length,1);assert.equal(s.ended,null);
  assert.equal(s.extension.openCash,s.cash);assert.equal(R.riskSeason(s).act,0);
  assert.equal(R.commit(s,ids[0]),null);
 }
});

test('整批要留備援才能用總回款折讓換早收，而且同一款不重複進帳',()=>{
 const a=step(campaign('bulk'),'season-full');
 const ready=step(a,'season-protect'),unready=step(a,'season-cash');
 assert.equal(R.simulate(unready,'bulk-staged').can,false);
 const x=R.simulate(ready,'bulk-staged').x, ordinary=R.simulate(ready,'season-ship').x;
 assert.ok(x.earn>0&&x.earn+x.receive.amount<ordinary.receive.amount);
 const delivery=step(ready,'bulk-staged');
 assert.equal(delivery.cash,R.simulate(ready,'bulk-staged').cash);
 const close=step(delivery,'season-close');
 assert.equal(close.week,5);assert.equal(close.receipts.length,0);
 assert.match(close.summaries.at(-1).result,/分兩次/);
});

test('查證使冒名費用可避開，照原單收款仍可行；未查不會把晚款冒充早帳',()=>{
 let seen=0;
 for(let seed=0;seed<50;seed++){
  const a=step(campaign('split',seed),'split-buyer');
  if(R.riskSeason(a).buyerReal)continue;
  seen++;
  const v=step(a,'split-verify'), u=step(a,'split-work');
  assert.equal(R.simulate(v,'split-extra').can,false);
  assert.equal(R.simulate(u,'split-extra').can,true);
  const honest=step(v,'split-deliver','split-close'), scam=step(u,'split-extra','split-close');
  assert.ok(honest.cash>scam.cash);
  assert.match(scam.summaries.at(-1).result,/打了水漂/);
 }
 assert.ok(seen>0);
 const b=step(campaign('split'),'split-local','split-verify','split-deliver');
 const missing={...b,cash:2};
 assert.ok(R.windowOf(missing).gap);
 assert.ok(R.levers(missing).some(x=>x.id==='campaign-factor'));
 const advance=R.lever(missing,'campaign-factor');
 assert.equal(advance.cash,missing.cash+Math.floor(b.receipts[0].amount*.8));
 assert.equal(advance.receipts.length,0);
 assert.equal(R.lever(advance,'campaign-factor'),null);
 const loan=R.lever(missing,'bridge'), next=step(loan,'split-close');
 assert.equal(next.debt,21);assert.equal(next.bills[0].week,b.week+2);
});

test('固定白班的時段排他、津貼延後，實際可跨章用一次人情',()=>{
 const a=campaign('day'), trained=step(a,'day-train'), overtime=step(a,'day-overtime');
 assert.equal(R.simulate(overtime,'day-cover-peer').can,false);
 assert.equal(R.simulate(trained,'day-cover-trained').can,true);
 const covered=step(trained,'day-cover-trained');
 assert.equal(covered.receipts[0].week,covered.week);
 const helped=step(covered,'day-certified-handoff','day-repay-help');
 assert.equal(helped.jobFavor,1);
 assert.match(helped.summaries[0].result,/人情/);
 const next=step(helped,'day-overtime','day-spend-favor');
 assert.equal(next.jobFavor,0);
 const settled=step(next,'day-certified-handoff','day-close');
 assert.equal(settled.jobFavor,0);assert.equal(settled.contract,'day');
});

test('三條路線從第 2 週起可跨過第 80 週，換章保留現金與相同職涯',()=>{
 for(const [route,plan] of Object.entries(plans)){
  let s=campaign(route);
  for(let i=0;i<20;i++){
   const pre=s;
   s=step(s,...plan);
   assert.equal(s.ended,null);assert.equal(s.contract,pre.contract);
   assert.equal(s.week,5+i*4);assert.equal(s.history.length,s.week);
   assert.equal(s.summaries.at(-1).cash,s.cash);
   assert.equal(s.extension.openCash,s.cash);
   assert.equal(R.riskSeason(s).level,Math.min(5,i+2));
  }
 }
});

test('小批與整批的首幕報價，使用各自規模的條款與最後實收',()=>{
 for(const size of ['small','full']){
  let s=campaign('bulk');
  const id='season-'+size;
  for(let l=1;l<=5;l++){
   const quote=R.simulate(s,id), {order}=quote.x;
   assert.equal(order.cost,size==='full'?12+3*l:4+l);
   assert.equal(order.fullPay,size==='full'?53+8*l:26+4*l);
   assert.equal(quote.cash,s.cash-quote.timing.need+quote.timing.income-order.cost);
   assert.equal(order.payWeek,s.week+3);
   const shipped=step(s,id,'season-protect','season-ship');
   const due=shipped.receipts.find(x=>x.week===order.payWeek);
   assert.equal(due.amount,order.fullPay);
   s=step(shipped,'season-close');
  }
 }
});

test('新手任務及訂單對照先於財務明細，試算同時標示未確認與款項週次',()=>{
 const View=require('../src/view/risk-ui.js').default;
 const intro=View.render(start(),{name:'林姨',portrait:''});
 assert.match(intro,/這週要做什麼/);
 assert.ok(intro.indexOf('本週選一項')<intro.indexOf('看本週帳務'));
 const s=campaign('bulk'),shown=View.render(s,{name:'宜君',portrait:''});
 assert.match(shown,/先試做小批[\s\S]+−5,000[\s\S]+29,000[\s\S]+30,000[\s\S]+第 5 週傍晚/);
 assert.match(shown,/接下整批[\s\S]+−15,000[\s\S]+19,000[\s\S]+61,000[\s\S]+第 5 週傍晚/);
 assert.ok(shown.indexOf('選這張單的規模')<shown.indexOf('看本週帳務'));
 const preview=View.render(s,{name:'宜君',portrait:'',pick:'season-full'});
 assert.match(preview,/訂單試算・尚未確認/);
 assert.match(preview,/確認接單/);
 assert.equal(s.cash,26);
});
