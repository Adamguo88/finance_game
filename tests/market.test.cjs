const test=require('node:test');
const assert=require('node:assert/strict');
const {startMarket,seeOffer,marketApply,marketActions,expected,destination}=require('../src/domain/market.js');
const act=(s,at,id)=>{const n=marketApply(s,at,id);assert.ok(n,at+': '+id);return n;};
const offer=(route='full',buyer='fake')=>seeOffer(act(startMarket(buyer),'market',route),'park');
const finish=(s)=>act(act(s,'park','next'),'home','settle');

test('付款先於傍晚入帳：倒在 NT$2,000 缺口；原訂單仍未入帳',()=>{
 const s=offer();
 assert.equal(s.cash,6000);
 assert.equal(expected(s).base,32000);
 assert.equal(expected(s).gap,2000);
 const n=finish(act(s,'park','decline'));
 assert.equal(n.ending,'failed');
 assert.equal(n.gap,2000);
 assert.equal(n.income,0);
 assert.equal(n.cash,6000);
 assert.equal(destination(n),null);
 assert.equal(marketApply(n,'home','settle'),null);
});

test('假邀約有可查證的線索，但相信它仍可能賠掉保證金並敗局',()=>{
 const s=offer();const real=offer('full','real');
 assert.deepEqual(marketActions(s,'park'),marketActions(real,'park'));
 assert.deepEqual(expected(s),expected(real));
 const after=act(s,'park','deposit');
 assert.equal(after.cash,0);
 assert.equal(marketApply(after,'park','deposit'),null);
 const seen=act(after,'market','verify');
 assert.match(expected(seen).side,/假邀約/);
 const n=finish(seen);
 assert.equal(n.ending,'failed');
 assert.equal(n.gap,8000);
 assert.equal(n.income,0);
 assert.match(n.facts.join(' '),/保證金沒有回來/);
});

test('查證有代價；查到冒名後不能付錢，短班和談預付同時不可用',()=>{
 let s=act(startMarket('fake'),'market','staged');
 assert.equal(marketApply(s,'market','verify'),null);
 assert.equal(destination(s),'park');
 s=act(seeOffer(s,'park'),'market','verify');
 assert.equal(s.cash,12500);
 assert.equal(marketApply(s,'bread','work'),null);
 assert.equal(marketApply(s,'market','advance'),null);
 assert.equal(marketApply(s,'park','deposit'),null);
 assert.equal(marketApply(s,'park','small'),null);
 const n=finish(act(s,'park','decline'));
 assert.equal(n.week,4);assert.equal(n.ending,null);
 assert.equal(n.cash,19000);
});

test('真邀約也會造成資金時點敗局；可改用不付押金的現場小單',()=>{
 const s=act(offer('staged','real'),'market','verify');
 const fail=finish(act(s,'park','deposit'));
 assert.equal(fail.gap,1500);
 assert.equal(fail.income,3000);
 assert.equal(fail.ending,'failed');
 const okay=finish(act(s,'park','small'));
 assert.equal(okay.week,4);assert.equal(okay.ending,null);assert.equal(okay.cash,23000);
 assert.deepEqual(okay.history.slice(-3).map(x=>x.delta),[-8000,14500,4000]);
});

test('三條主線都有可行解；現領、預付、押金退款及假小單結算各自獨立',()=>{
 const full=act(offer('full','fake'),'market','advance');
 assert.equal(full.cash,10000);
 assert.equal(expected(full).base,27500);
 assert.equal(finish(act(full,'park','decline')).cash,29500);
 const staged=act(offer('staged','fake'),'bread','work');
 assert.equal(finish(act(staged,'park','small')).cash,22000);
 assert.equal(finish(act(staged,'park','deposit')).cash,16000);
 const shift=act(offer('shift','real'),'market','verify');
 assert.equal(finish(act(shift,'park','deposit')).cash,30500);
 assert.equal(marketApply(offer('shift','real'),'market','advance'),null);
 assert.equal(marketApply(shift,'park','next'),null);
});

const {nightProjection,nextConditions}=require('../src/domain/night-market.js');
const {marketPreview}=require('../src/domain/market.js');
const afterRent=(route,weather,afternoon=null)=>{
 let s=seeOffer(act(startMarket('fake',weather),'market',route),'park');
 if(afternoon)s=act(s,afternoon==='work'?'bread':'market',afternoon);
 return finish(act(s,'park','decline'));
};
const nightEnd=(s)=>act(act(s,'park','nextNight'),'park','nightSettle');

test('試算攤費背後的早上付款，不會提前修改現金或帳本',()=>{
 const s=afterRent('staged','rain');
 const quote=marketPreview(s,'park','premium');
 assert.equal(s.cash,19000);
 assert.equal(s.booth,null);
 assert.equal(quote.cash,9500);
 assert.notEqual(quote.history,s.history);
 assert.deepEqual(nightProjection(quote).bills,[['前季貨款',5000],['合約設備費',4500],['雨天緊急搬運',5500]]);
 assert.equal(nightProjection(quote).gap,5500);
 const n=nightEnd(act(s,'park','premium'));
 assert.equal(n.week,5);
 assert.equal(n.ending,'failed');
 assert.equal(n.gap,5500);
 assert.equal(n.cash,9500);
 assert.equal(n.history.some(x=>x.label==='傍晚｜夜市結算款'),false);
});

test('晴雨切換會翻轉預約車的取捨；積極線並非自動勝利',()=>{
 const rainy=act(afterRent('full','rain','work'),'park','premium');
 const covered=act(rainy,'grocery','cover');
 const rainyFailRisk=nightEnd(rainy),rainyGood=nightEnd(covered);
 assert.equal(marketApply(covered,'grocery','advanceNight'),null);
 assert.equal(rainyFailRisk.cash,22000);
 assert.equal(rainyFailRisk.ending,'survived');
 assert.equal(rainyGood.cash,32600);
 assert.equal(rainyGood.ending,'clear');
 const sunny=act(afterRent('full','clear','work'),'park','premium');
 assert.equal(nightEnd(sunny).cash,41000);
 assert.equal(nightEnd(act(sunny,'grocery','cover')).cash,38600);
});

test('早收 NT$3,500 但少收 NT$4,000；簽下預付不能再退攤',()=>{
 const s=act(afterRent('staged','rain'),'park','shared');
 const n=act(s,'grocery','advanceNight');
 assert.equal(n.cash-s.cash,3500);
 assert.equal(nightProjection(s).invoice-nightProjection(n).invoice,4000);
 assert.equal(marketApply(n,'grocery','cover'),null);
 assert.equal(marketApply(act(n,'park','nextNight'),'park','exitStall'),null);
});

test('短借只在不足時可用，實拿不等於本金，傍晚扣還款',()=>{
 const s=act(act(afterRent('staged','rain'),'park','premium'),'park','nextNight');
 const n=act(s,'market','bridge');
 assert.deepEqual(n.history.slice(-2).map(x=>x.delta),[6000,-500]);
 assert.equal(n.cash,15000);
 assert.equal(marketApply(n,'market','bridge'),null);
 assert.equal(marketApply(n,'park','exitStall'),null);
 const end=act(n,'park','nightSettle');
 assert.equal(end.bridge,false);
 assert.equal(end.cash,6300);
 assert.equal(end.ending,'survived');
 assert.deepEqual(end.history.slice(-2).map(x=>x.delta),[13500,-7200]);
 assert.equal(marketApply(act(act(afterRent('shift','clear'),'park','helper'),'park','nextNight'),'market','bridge'),null);
});

test('退攤不是退費，止損後仍付前季貨款；換條件能循環四組',()=>{
 const s=act(act(afterRent('staged','rain'),'park','premium'),'park','nextNight');
 const n=act(s,'park','exitStall');
 assert.equal(n.cash,7000);
 assert.equal(nightProjection(n).need,5000);
 assert.equal(marketApply(n,'park','exitStall'),null);
 assert.equal(act(n,'park','nightSettle').cash,6200);
 let scenario=['real','rain'];const all=new Set();
 for(let i=0;i<4;i++){all.add(scenario.join());scenario=nextConditions(...scenario);}
 assert.equal(all.size,4);
 assert.deepEqual(scenario,['real','rain']);
});

test('所有可達決策都無負現金及重複結算，四種條件都可贏或輸',()=>{
 const at=['market','park','home','bread','grocery'];
 for(const buyer of ['real','fake'])for(const weather of ['rain','clear']){
  const stack=[startMarket(buyer,weather)],seen=new Set(),outcomes=new Set();
  let paths=0;
  while(stack.length){
   const s=stack.pop(); const key=JSON.stringify(s);
   if(seen.has(key))continue;seen.add(key);
   assert.ok(s.cash>=0);
   assert.equal(s.cash,18000+s.income-s.expense);
   if(s.ending){outcomes.add(s.ending);paths++;assert.ok(at.every(id=>!marketActions(s,id).length));continue;}
   const open=seeOffer(s,'park');if(open!==s)stack.push(open);
   for(const npc of at)for(const a of marketActions(s,npc))if(!a.disabled)stack.push(act(s,npc,a.id));
  }
  assert.ok(paths>80);
  assert.deepEqual([...outcomes].sort(),['clear','failed','survived']);
 }
});

const has=(s,at,id)=>marketActions(s,at).some(a=>a.id===id&&!a.disabled);
const booked=(route='shift',buyer='fake',weather='rain')=>{
 const s=act(startMarket(buyer,weather),'bread','bookShift');
 assert.equal(s.cash,18000);
 assert.equal(has(s,'bread','bookShift'),false);
 return seeOffer(act(s,'market',route),'park');
};

test('照約盤點卡住下午，但讓白班主線走到麵包坊固定班',()=>{
 const n=act(booked(),'bread','honorShift');
 assert.equal(n.cash,22000);
 assert.equal(has(n,'market','verify'),false);
 assert.equal(has(n,'bread','honorShift'),false);
 const w4=finish(act(n,'park','decline'));
 const steady=act(w4,'bread','steady');
 assert.equal(destination(steady),'bread');
 const w5=act(steady,'bread','nextNight');
 assert.equal(marketApply(w5,'park','nightSettle'),null);
 const end=act(w5,'bread','nightSettle');
 assert.equal(end.booth,'steady');
 assert.equal(end.cash,33000);
 assert.equal(end.ending,'clear');
 assert.equal(end.history.at(-1).label,'傍晚｜麵包坊固定班工錢');
});

test('先改期保留時段，第四週履約才拿得到固定班；爽約則失去邀約',()=>{
 const n=act(booked(),'bread','moveShift');
 assert.equal(n.cash,18000);
 assert.equal(n.afternoon,null);
 assert.equal(has(n,'bread','work'),false);
 const verified=act(n,'market','verify');
 const w4=finish(act(verified,'park','decline'));
 assert.equal(has(w4,'bread','steady'),false);
 const completed=act(w4,'bread','completeShift');
 assert.equal(completed.cash,w4.cash+3000);
 assert.equal(has(completed,'bread','steady'),true);
 assert.equal(has(completed,'bread','completeShift'),false);
 const missed=finish(act(booked(),'park','decline'));
 assert.equal(missed.shiftPlan,'missed');
 assert.equal(has(missed,'bread','steady'),false);
 assert.match(missed.facts.join(' '),/固定班留給了別人/);
 const missedAgain=act(act(w4,'park','helper'),'park','nextNight');
 assert.equal(missedAgain.shiftPlan,'missed');
});

test('驗貨與查證共用時段，聯合攤位是另一個站點與結局路線',()=>{
 const n=act(booked('staged','real'),'market','inspect');
 assert.equal(has(n,'market','verify'),false);
 assert.equal(has(n,'bread','honorShift'),false);
 const w4=finish(act(n,'park','small'));
 assert.equal(w4.cash,23000);
 assert.equal(has(w4,'grocery','coop'),true);
 assert.equal(has(w4,'park','coop'),false);
 const coop=act(w4,'grocery','coop');
 assert.equal(destination(coop),'grocery');
 assert.equal(nightProjection(coop).need,7000);
 assert.equal(has(coop,'grocery','cover'),false);
 const w5=act(coop,'grocery','nextNight');
 assert.equal(destination(w5),'grocery');
 const end=act(w5,'grocery','nightSettle');
 assert.equal(end.booth,'coop');
 assert.equal(end.cash,32000);
 assert.equal(end.ending,'clear');
 assert.equal(has(afterRent('staged','rain'),'grocery','coop'),false);
});
