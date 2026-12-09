const test=require('node:test');
const assert=require('node:assert/strict');
const {startCycle,cycleQuote,cycleActions,cycleApply,cyclePreview,loanOffer,weekOf,cashCalendar,cycleHost,cycleMeet}=require('../src/domain/market-cycle.js');
const act=(s,at,id)=>{if(at==='home'){at=cycleHost(s);s=cycleMeet(s,at);}const n=cycleApply(s,at,id);assert.ok(n,`${at}/${id}/${s.round}`);return n;};
const close=s=>act(s,'home','close');
const ready=s=>s.nextCheckpoint?act(s,'home','continue'):s;

test('兩種情境共用帳本；先付舊債才領晚款，試算沒有副作用',()=>{
 const gap=startCycle('gap',{seed:7}),spiral=startCycle('spiral',{seed:7});
 assert.equal(cycleQuote(gap).short,4000);
 assert.equal(cycleQuote(spiral).short,4000);
 assert.deepEqual(cashCalendar(gap).map(x=>x.late),[5100,13000,0]);
 const f=close(gap);
 assert.equal(f.ended,'failed');
 assert.equal(f.cash,6000);
 const p=cyclePreview(gap,'market','borrow');
 assert.equal(p.cash,11500);assert.equal(gap.cash,6000);
 const l=loanOffer(gap);
 assert.equal(l.interest,1200);
 assert.equal(cycleApply(p,'market','borrow'),null);
 const q=close(p);
 assert.equal(q.cash,6600);
 assert.deepEqual(q.links.map(x=>[x.amount,x.interest]),[[4000,500]]);
 assert.equal(q.debts[0].due,3);
 assert.equal(q.financedInterest,500);
});

test('只靠新貸款會加息、越滾越大，最後出現利息超過本業的斷款',()=>{
 let s=startCycle('spiral',{seed:7});
 s=close(act(s,'market','borrow'));s=close(s);
 assert.equal(loanOffer(s).premium,250);
 assert.equal(loanOffer(s).interest,2350);
 s=close(act(s,'market','borrow'));
 s=close(act(s,'market','borrow'));
 assert.equal(loanOffer(s),null);
 s=close(s);
 assert.equal(s.ended,'failed');
 assert.equal(s.round,5);
 assert.equal(s.review.interest,2350);
 assert.ok(s.review.interest>s.review.operating);
 assert.ok(s.peakDebt>10000&&s.financedInterest>=1700);
});

test('兩種開局皆有恢復路線，清債後可跨季，不會在第 12 或 50 週硬停',()=>{
 for(const mode of ['gap','spiral']){
  let s=startCycle(mode,{seed:7});let checkpoints=0;
  if(mode==='spiral')s=act(s,'grocery','cut');
  s=close(act(s,'market','borrow'));
  while(s.round<=55){
   if(s.nextCheckpoint)checkpoints++;s=ready(s);
   s=mode==='spiral'&&s.round===3?act(s,'grocery','sell'):act(s,'bread','work');
   s=close(s);
   assert.equal(s.ended,null);
   assert.equal(s.cash,s.initialCash+s.net);
   assert.ok(s.cash>=0);
   assert.ok(s.debts.every(d=>d.amount>=d.interest));
  }
  assert.ok(s.recoveries>=1);assert.ok(checkpoints>=10);
  assert.equal(s.plan.tier,4);
 }
});

test('改期與折價入帳有明確代價；季末轉行與結束不會清掉舊欠',()=>{
 const s=startCycle('gap',{seed:7,cash:9700,profile:'coop'});
 assert.equal(weekOf(s),6);
 const n=act(s,'market','renegotiate');
 assert.equal(n.cash,7200);assert.equal(n.debts[0].amount,8400);
 assert.equal(n.debts[0].interest,900);assert.equal(n.debts[0].due,3);
 assert.equal(cycleApply(n,'market','factor'),null);
 const f=act(s,'market','factor');
 assert.equal(f.cash,9700+9620);assert.equal(f.invoices.length,0);
 const c={...n,nextCheckpoint:true};
 assert.equal(act(c,'home','retire').debts[0].amount,8400);
 const p=act(c,'home','pivot');
 assert.equal(p.debts[0].amount,8400);assert.equal(p.cash,4700);assert.equal(p.pivoted,true);
});

test('同種子不同簽約會改變後續事件；展延不會偷偷發生，拒絕正常收款',()=>{
 let a=startCycle('gap',{seed:7,cash:25000,profile:'coop'});
 for(let i=0;i<12&&!a.plan.agenda.includes('order');i++)a=ready(close(a));
 assert.ok(a.plan.agenda.includes('order'));
 const base=a, withOrder=act(a,'park','deposit');
 assert.ok(withOrder.lockUntil>=a.round+1);
 const locked=close(withOrder);
 assert.ok(cycleActions(locked,'bread').find(x=>x.id==='work')?.reason);
 let b=locked,d=close(base);
 const due=withOrder.invoices.find(x=>x.kind==='order').due;
 while(b.round<due){b=close(ready(b));d=close(ready(d));}
 b=ready(b);d=ready(d);
 assert.ok(b.plan.agenda.includes('delay'));
 assert.equal(d.plan.agenda.includes('delay'),false);
 const i=b.invoices.find(x=>x.kind==='order');
 const late=act(b,'park','delay');
 assert.equal(late.invoices.find(x=>x.id===i.id).due,i.due+2);
 assert.equal(late.invoices.find(x=>x.id===i.id).amount,i.amount+650);
 assert.equal(cycleQuote(b).evening-cycleQuote(late).evening,i.amount);
 assert.equal(close(b).invoices.some(x=>x.id===i.id),false);
});

test('後期合夥案先給現金，但跨週排分潤；壓力組合增加且有可負擔解',()=>{
 let s=startCycle('gap',{seed:7,cash:40000,profile:'coop'});
 while(s.round<17)s=close(ready(s));
 assert.equal(s.plan.tier,4);
 assert.ok(s.plan.pressures.length>=2);
 assert.equal(cycleQuote(s).short,0);
 const p=act(s,'park','partner');
 assert.equal(p.cash,s.cash+3100);
 assert.equal(cycleQuote(s).earned-cycleQuote(p).earned,950);
 assert.equal(p.debts.at(-1).due,s.round+2);
 assert.equal(p.debts.at(-1).amount,800);
 assert.equal(cycleApply(p,'park','partner'),null);
});

test('第一週不足時，主線先導航到真能補款的 NPC，補足後才導回本週的劇情人物',()=>{
 const {cycleGoal,cycleRescues}=require('../src/domain/market-cycle.js');
 for(const opening of ['gap','spiral']){
  const initial=startCycle(opening,{seed:7});
  assert.equal(cycleGoal(initial),'grocery');
  const s=cycleMeet(initial,'grocery');
  const before=JSON.stringify(s);
  const ways=cycleRescues(s);
  assert.equal(cycleGoal(s),'market');
  assert.equal(ways[0].id,opening==='gap'?'factor':'renegotiate');
  assert.equal(ways[0].short,0);
  assert.equal(ways.find(x=>x.id==='work').short,1800);
  assert.equal(JSON.stringify(s),before);
  const funded=act(s,ways[0].spot,ways[0].id);
  assert.equal(cycleGoal(funded),'grocery');
  assert.deepEqual(cycleRescues(funded),[]);
  assert.equal(close(funded).ended,null);
 }
 const givenUp=close(startCycle('gap',{seed:7}));
 assert.equal(givenUp.ended,'failed');
 assert.equal(cycleGoal(givenUp),null);
 assert.deepEqual(cycleRescues({...startCycle('spiral'),nextCheckpoint:true}),[]);
});

test('故事先走五位 NPC，不再每回合找同一人；核對出貨簿降低後續分潤',()=>{
 const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
 let s=startCycle('gap',{cash:22000,seed:7,profile:'coop'});
 const people=[];
 for(let r=1;r<=5;r++){
  const npc=cycleHost(s);
  people.push(cycleEpisode(s).name);
  assert.equal(cycleApply(s,npc,'close'),null);
  assert.equal(cycleApply(s,'home','close'),null);
  s=cycleMeet(s,npc);
  if(r===2){
   s=act(s,'bread','record');
   assert.equal(cycleApply(s,'bread','work'),null);
  }
  if(r===4){
   assert.match(cycleEpisode(s).lead,/宜君/);
   const earned=cycleQuote(s).earned;
   s=act(s,'park','partner');
   assert.equal(s.shareRate,750);
   assert.equal(earned-cycleQuote(s).earned,750);
  }
  s=close(s);
 }
 assert.deepEqual(people,['阿秀','宜君','阿哲','孟叔','美伶']);
 assert.equal(s.nextCheckpoint,true);
 s=ready(s);
 const later=new Set();
 for(let i=0;i<10;i++){later.add(cycleHost(s));s=ready(close(s));}
 assert.ok(later.size>=3);
});

test('第六週驗班表才生成後續談判，合併守位要先備貨與保留下一週時間',()=>{
 const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
 let s=startCycle('gap',{cash:40000,seed:7});
 while(s.round<6)s=close(s);s=ready(s);
 assert.match(cycleEpisode(s).title,/誰|哪一攤/);
 const above=cycleApply(s,'grocery','checkSlots');
 assert.equal(above.cash,s.cash);
 assert.equal(above.slotPending,7);
 assert.equal(cycleApply(above,'bread','work'),null);
 let noSurvey=close(s);
 assert.equal(cycleActions(noSurvey,'park').some(a=>a.id==='shareSlot'),false);
 const n=close(above);
 assert.equal(cycleHost(n),'park');
 assert.match(cycleEpisode(n).title,/搶時段/);
 const p=act(n,'park','shareSlot');
 assert.equal(p.cash,n.cash-1800);
 assert.equal(p.lockUntil,8);
 assert.equal(p.invoices.at(-1).amount,3600);
 assert.equal(p.invoices.at(-1).due,9);
 const r=close(p);assert.equal(cycleApply(r,'bread','work'),null);
 assert.match(cycleEpisode(r).title,/答應/);
 const r9=close(r);
 assert.ok(cycleQuote(r9).dueInvoices.some(x=>x.label==='聯合攤分款'));
});

test('讓出時段換錢，才會在後兩週少收入，兩條方案不能同時拿',()=>{
 const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
 let s=startCycle('gap',{cash:40000,seed:7});
 while(s.round<6)s=close(s);s=ready(s);
 s=close(act(s,'grocery','checkSlots'));
 const p=act(s,'park','sellSlot');
 assert.equal(p.cash,s.cash+3100);
 assert.equal(cycleQuote(p).earned,cycleQuote(s).earned);
 assert.equal(cycleApply(p,'park','shareSlot'),null);
 let n=close(p);
 assert.match(cycleEpisode(n).title,/讓出去/);
 assert.equal(cycleQuote({...n,slotConcedeUntil:0}).earned-cycleQuote(n).earned,900);
 n=close(n);
 assert.equal(cycleQuote({...n,slotConcedeUntil:0}).earned-cycleQuote(n).earned,900);
 n=close(n);
 assert.equal(cycleQuote({...n,slotConcedeUntil:0}).earned,cycleQuote(n).earned);
});

test('固定班承接與轉班都同一份交接；相同種子的兩種合理變局在備料就有線索',()=>{
 const {bakeryArc}=require('../src/domain/cycle-bakery.js');
 const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
 const cases=new Map();
 for(let seed=0;seed<50&&cases.size<2;seed++){
  const s=startCycle('gap',{seed,cash:25000,profile:'steady'});
  cases.set(bakeryArc(s).kind,seed);
 }
 assert.deepEqual([...cases.keys()].sort(),['oven','rush']);
 for(const [kind,seed] of cases){
  let s=startCycle('gap',{seed,cash:25000,profile:'steady'});
  assert.match(cycleEpisode(s).title,/班表/);
  assert.equal(bakeryArc(startCycle('gap',{seed,cash:25000,profile:'steady'})).kind,kind);
  s=close(act(s,'bread','takeLead'));
  assert.equal(cycleHost(s),'grocery');
  assert.match(cycleEpisode(s).lead,kind==='oven'?/爐溫/:/早班車/);
  const p=act(s,'grocery','prepBakery');
  assert.equal(p.cash,s.cash-800);
  assert.equal(cycleApply(p,'bread','work'),null);
  s=close(p);
  assert.equal(cycleHost(s),kind==='oven'?'shop':'market');
  assert.match(cycleEpisode(s).lead,/上一週預留/);
  assert.equal(cycleActions(s,cycleHost(s)).some(x=>x.id==='fixBakery'),false);
  s=close(s);
  assert.equal(cycleHost(s),'bread');
  const delivered=act(s,'bread','handBakery');
  assert.equal(delivered.cash,s.cash);
  assert.equal(delivered.invoices.at(-1).amount,4500);
  assert.equal(delivered.invoices.at(-1).due,s.round+1);
  s=close(delivered);
  assert.match(cycleEpisode(s).lead,/今晚/);
  s=close(s);
  assert.ok(s.nextCheckpoint);
  assert.match(cycleEpisode(s).lead,/已在最後一週入帳/);
  assert.equal(s.log.filter(x=>x.label==='傍晚｜帶班獎金').length,1);
  assert.equal(act(s,'home','retire').ended,'retired');
 }
});

test('縮量只拿部分獎金；不帶班薪水照常，沒有換不相關的擺攤路線',()=>{
 const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
 const initial=startCycle('gap',{seed:7,cash:25000,profile:'steady'});
 const lead=close(act(initial,'bread','takeLead'));
 const short=close(close(lead));
 assert.match(cycleEpisode(short).lead,/縮量/);
 const delivery=act(short,'bread','handBakery');
 assert.equal(delivery.invoices.at(-1).amount,2000);
 let stay=close(act(initial,'bread','stayStaff'));
 while(stay.round<5){assert.deepEqual(stay.plan.agenda,[]);stay=close(stay);}
 assert.equal(cycleApply(stay,'park','order'),null);
 assert.equal(cycleApply(stay,'grocery','checkSlots'),null);
 assert.equal(stay.invoices.some(x=>x.kind==='bakery'),false);
 assert.equal(cycleQuote(stay).earned,4650);
});

test('後續攤主壓力屬於當期同一主題，固定班轉職不抹到期款',()=>{
 const {marketThread}=require('../src/domain/cycle-threads.js');
 let s=startCycle('gap',{seed:7788,cash:42000,profile:'coop'});
 while(s.round<21){s=close(ready(s));}
 assert.ok(s.nextCheckpoint);
 const d={id:999,label:'仍須清的舊款',due:s.round+1,amount:3200,interest:0};
 const pivot=act({...s,debts:[d]},'home','pivot');
 assert.equal(cycleHost(pivot),'bread');
 assert.equal(pivot.debts[0].amount,3200);
 for(let i=0;i<5;i++){
  const market=ready(i===0?s:close(s));s=market;
  const thread=marketThread(s);
  assert.equal(thread.step,i+1);
  assert.ok(s.plan.pressures.every(p=>thread.pressures.includes(p.id)));
 }
});
