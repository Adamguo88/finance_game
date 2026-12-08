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
 assert.equal(n.ending,'complete');
 assert.equal(n.cash,19000);
});

test('真邀約也會造成資金時點敗局；可改用不付押金的現場小單',()=>{
 const s=act(offer('staged','real'),'market','verify');
 const fail=finish(act(s,'park','deposit'));
 assert.equal(fail.gap,1500);
 assert.equal(fail.income,3000);
 assert.equal(fail.ending,'failed');
 const okay=finish(act(s,'park','small'));
 assert.equal(okay.ending,'complete');assert.equal(okay.cash,23000);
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
