const assert=require('node:assert/strict');
const g=require('../src/domain/model.js').default;
const spawn=g.spawn;
for(const n of Object.values(g.npcs)){
 const path=g.path(spawn,n);assert.ok(path?.length);
 assert.deepEqual(path.at(-1),{x:n.x,y:n.y});
 assert.ok(!path.some(p=>g.blocked(p.x,p.y)));
}
assert.ok(g.blocked(18,10));
assert.ok(g.blocked(11,5));
const start=g.apply(g.start('clear'),'accept');
const tentative=g.quote(start,'credit');
assert.equal(tentative.debt,13000);
assert.equal(start.debt,0);
const full=g.apply(start,'full'), split=g.apply(start,'credit'), walk=g.apply(start,'walk');
assert.equal(g.quest[full.step][0],'bread');
assert.equal(g.quest[walk.step][0],'market');
assert.equal(g.quest[g.apply(split,'shift').step][0],'shop');
assert.equal(g.quest[g.apply(full,'shift').step][0],'home');
assert.equal(g.quote(split,'shift').expense,19000);
assert.equal(g.apply(g.apply(split,'shift'),'payone').debt,6500);
const fullPath=['full','shift','reserve','stall','large','settle','homebuffer'];
const creditPath=['credit','shift','payone','join','watch','settle','homebuffer'];
const walkPath=['walk','marketday','rain','stall','shared','settle','homegift'];
const play=(st,ids)=>ids.reduce((s,id)=>{const n=g.apply(s,id);assert.ok(n,id);return n;},st);
for(const plan of [fullPath,creditPath,walkPath]){
 const end=play(start,plan);assert.equal(end.step,'finish');assert.equal(end.debt,0);assert.ok(end.cash>=g.target);assert.equal(end.journal.length,3);
}
const dry=play(start,fullPath), wet=play({...start,weather:'wet'},fullPath);
assert.equal(dry.cash-wet.cash,38000);
let endings=0,count=0;
for(const weather of ['clear','wet']){
 function walk(s){
  if(s.step==='finish'){endings++;if(s.cash>=g.target)count++;return;}
  const ns=g.options(s).map(x=>g.apply(s,x.id)).filter(Boolean);
  assert.ok(ns.length,s.step);
  ns.forEach(walk);
 }
 walk(g.start(weather));
}
console.log({endings,count,paths:'collision, earnings, installment, altered festivals and all chapters verified'});
assert.equal(g.W*g.H,682);
for(const n of g.landmarks)assert.ok(g.path(g.spawn,n));
const east=g.path(g.spawn,g.npcs.bread);
assert.ok(east.some(p=>g.terrain(p.x,p.y)==='bridge'));
assert.ok(east.every(p=>!g.blocked(p.x,p.y)));
const Side=require('../src/domain/side.js').default;
const seeded=Side.newSide(g.start('clear','rush'),()=>0);
assert.equal(seeded.side.offers.length,4);
assert.equal(Side.visible(seeded,0).length,2);
assert.equal(Side.visible(seeded,1).length,4);
assert.equal(Side.apply(seeded,'toolbox','carry','shop',0),null);
const sideAccepted=Side.apply(seeded,'toolbox','carry','orchard',0);
const sideDone=Side.apply(sideAccepted,'toolbox','bulbs','shop',0);
assert.equal(sideDone.flags.bulbs,true);
assert.deepEqual(Side.done(sideDone),['toolbox']);
assert.equal(Side.apply(sideDone,'toolbox','tip','shop',0),null);
const next=Side.newSide(g.start('clear','rush'),()=>0,seeded.side.offers);
assert.equal(next.side.offers.filter(id=>seeded.side.offers.includes(id)).length,0);
const beforeIncident=['accept','credit','shift','payone','join','watch'];
for(const [incident,pick,flag,optName] of [['lamps','smallLights','bulbs',4000],['rush','trueOrder','pledge',10000],['detour','carryTogether','cart',3000]]){
 const at=play(g.start('wet',incident),beforeIncident);
 assert.equal(at.step,incident);
 const base=g.apply(at,pick), boosted=g.apply({...at,flags:{[flag]:true}},pick);
 assert.equal(base.step,'light');
 assert.equal(g.options(boosted)[0].earn-g.options(base)[0].earn,optName);
 assert.equal(play(boosted,['settle','homebuffer']).step,'finish');
}
console.log('Branch progression, side rewards, and all three incident carryovers verified.');
const Shops=require('../src/domain/shops.js').default;
const economy=Shops.newAssets(Side.newSide(g.start('wet','detour'),()=>0));
assert.ok(g.driveable(Shops.bay.x,Shops.bay.y));
assert.ok(g.path(Shops.bay,{x:15,y:8},g.driveable).some(p=>g.terrain(p.x,p.y)==='bridge'));
assert.equal(g.driveable(21,10),false);
assert.equal(Shops.buy(economy,'timber','office'),null);
const own=Shops.buy(Shops.buy(economy,'title','office'),'timber','office');
assert.deepEqual(Shops.names(own),['河畔宅地','溪邊木屋']);assert.equal(own.cash,9000);
const car=Shops.buy(economy,'pickup','dealer');assert.equal(car.cash,9000);assert.ok(car.estate.car&&car.flags.cart);
assert.equal(Shops.buy(car,'title','office'),null);
assert.ok(Shops.buy(economy,'lamp','market').flags.bulbs);
assert.equal(g.apply({...economy,cash:8000,step:'repay',debt:13000},'payall'),null);
console.log('Construction, shop budgets, supplies, and vehicle-only traversability verified.');
