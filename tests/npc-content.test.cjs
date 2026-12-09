const assert=require('node:assert/strict');
const {test}=require('node:test');
const {npcs, playerName, spotTitle}=require('../src/content/npcs/index.js');
const Town=require('../src/domain/model.js').default;
const Risk=require('../src/domain/risk.js').default;
const Art=require('../src/view/art.js').default;
const {looks}=require('../src/view/character-looks.js');
const {tales}=require('../src/content/quests/story-side.js');
const {vendorLines}=require('../src/content/dialogue/story/merchants.js');
const {vendorAt}=require('../src/domain/shops.js');
const {storyLine,storyQuestions}=require('../src/content/dialogue/story/main.js');
const {cycleEpisode}=require('../src/content/dialogue/market/cycle.js');
const {startCycle,cycleHost,cycleMeet,cycleApply}=require('../src/domain/market-cycle.js');

test('八位人物的固定 ID、站位、稱號與立繪都由同一份名冊對應',()=>{
 assert.deepEqual(Object.fromEntries(Object.entries(npcs).map(([id,n])=>[id,[n.x,n.y,n.title]])),{
  home:[5,10,'房東・林姨'],shop:[12,7,'修車師傅・阿哲'],bread:[25,7,'店長・宜君'],
  market:[7,14,'攤主・小岑'],park:[25,13,'河堤志工・孟叔'],grocery:[3,14,'店主・阿秀'],
  dealer:[21,7,'車行老闆・大維'],office:[14,15,'地政員・美伶'],
 });
 assert.equal(Town.npcs,npcs);
 assert.equal(new Set(Object.values(npcs).map(n=>n.name)).size,8);
 assert.deepEqual(Object.keys(looks).sort(),['player',...Object.keys(npcs)].sort());
 assert.notEqual(npcs.market.name,playerName);
 for(const [id,n] of Object.entries(npcs)){
  assert.equal(n.id,id);
  assert.equal(spotTitle(n),n.title);
  assert.ok(n.about&&n.place&&Town.path(Town.spawn,n)?.length);
  assert.ok(Art.portrait(id).includes('aria-label="'+n.name+'的立繪"'));
 }
 assert.match(Art.portrait('player'),/阿岑的立繪/);
});

test('故事的主線、支線及三家商店都連到有效站點與正確角色',()=>{
 const spots=new Set([...Object.keys(npcs),...Town.landmarks.map(n=>n.id)]);
 for(const [step,[spot]] of Object.entries(Town.quest)){
  if(step==='finish'){assert.equal(spot,null);continue;}
  assert.ok(spots.has(spot),step);
  assert.ok(storyLine({...Town.start('wet'),step}),step);
  assert.ok(storyQuestions[step],step);
 }
 for(const tale of Object.values(tales))for(const stop of tale.stops){
  assert.ok(spots.has(stop.spot),tale.name);
  assert.ok(stop.line,tale.name);
 }
 assert.deepEqual(Object.keys(vendorAt).sort(),Object.keys(vendorLines).sort());
 for(const id of Object.keys(vendorAt))assert.ok(npcs[id]);
 assert.equal(vendorAt.grocery,'market');
});

test('舊八週及統一戰役所有種子場景都指向名冊存在的角色',()=>{
 for(const [id,title,line] of Risk.cfg)assert.ok(npcs[id]&&title&&line);
 for(const route of ['career-bulk','career-split','career-day']){
  for(const seed of [0,7,13,33]){
   const initial=Risk.startCampaign('wet','steady',seed);
   assert.equal(Risk.scene(initial)[0],'home');
   const first=Risk.commit(initial,route);
   for(let week=1;week<=20;week++){
    const [id,title,line]=Risk.scene({...first,week});
    assert.ok(npcs[id]&&title&&line,route+' week '+week);
   }
  }
 }
});

test('續季、檢查點及固定班對白，與實際可操作的人物一致',()=>{
 for(const opening of ['gap','spiral'])for(const profile of ['independent','steady']){
  let s=startCycle(opening,{seed:7,profile,cash:120000});
  let checkpoints=0;
  while(s.round<=14||s.nextCheckpoint){
   const e=cycleEpisode(s);
   assert.equal(e.npc,cycleHost(s));
   assert.equal(e.name,npcs[e.npc].name);
   if(s.nextCheckpoint){
    s=cycleApply(s,e.npc,'continue');
    checkpoints++;
   }else s=cycleApply(cycleMeet(s,e.npc),e.npc,'close');
   assert.ok(s&&!s.ended);
  }
  assert.ok(checkpoints);
 }
});
