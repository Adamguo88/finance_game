const {test}=require('node:test'), assert=require('node:assert/strict');
const Risk=require('../src/domain/risk.js').default;
const View=require('../src/view/risk-ui.js').default;
const {dialogueUnits,dialogueDuration}=require('../src/view/dialogue-playback.js');
const {playerReply,npcResponse}=require('../src/content/dialogue/campaign/index.js');
const s=Risk.startCampaign('wet','steady',7);
const html=(pick)=>View.render(s,{name:'林姨',portrait:'',compact:true,pick});

test('開場可直接回話，選擇先顯示玩家與 NPC 氣泡，再提供確認，並沒有修改狀態',()=>{
 assert.match(html(),/data-dialogue-line="0-first"/);
 assert.match(html(),/阿岑，三份工作我都問過了。/);
 assert.match(html(),/我去找宜君，試著接大單。/);
 assert.match(html(),/顯示全文/);
 const preview=html('career-bulk');
 assert.match(preview,/data-camp-player[\s\S]+我去找宜君，試著接大單。/);
 assert.match(preview,/data-dialogue-line="0-career-bulk"/);
 assert.match(preview,/那我把宜君的便條給你。/);
 assert.match(preview,/試算・錢還沒扣/);
 assert.ok(preview.indexOf('data-camp-player')<preview.indexOf('id="risk-commit"'));
 assert.equal(s.week,0);assert.equal(s.cash,28);assert.equal(s.contract,null);
});

test('逐字以使用者看見的字為單位，長台詞也不超過 640 毫秒',()=>{
 assert.deepEqual(dialogueUnits('阿岑！'),['阿','岑','！']);
 assert.equal(dialogueUnits('e\u0301').length,1);
 assert.equal(dialogueUnits('👨‍👩‍👧').length,1);
 assert.ok(dialogueDuration(60)<640);
 assert.equal(dialogueDuration(300),640);
});

test('角色回覆會說明訂單到帳時間，未確認真偽的加單不劇透',()=>{
 const a=Risk.commit(s,'career-bulk');
 const {x}=Risk.simulate(a,'season-full');
 assert.match(npcResponse(x,Risk.money),/15,000。照量交的款，要等第 5 週傍晚/);
 assert.match(playerReply(x),/^我接整批/);
 const offer={id:'split-extra',name:'加單',receive:{amount:17}};
 assert.equal(npcResponse(offer,Risk.money),npcResponse({...offer,receive:{amount:42}},Risk.money));
});
