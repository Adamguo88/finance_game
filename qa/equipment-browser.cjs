'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
const panel=p=>p.locator('#action');
const at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const menu=(p,k)=>p.locator('button[data-menu="'+k+'"]');
const btn=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const pick=(p,name)=>panel(p).getByRole('button',{name});
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const clock=async p=>[await p.locator('#dateText').textContent(),await p.locator('#clock').textContent()].join(' ');
async function open(p,m){if(await p.locator('#game').getAttribute('data-menu')!==m)await menu(p,m).click();await at(p,m).waitFor();}
async function go(p,k){if(await at(p,k).isVisible())return;await open(p,'travel');await btn(p,'travel',k).click();await at(p,k).waitFor();}
async function accept(p,locator,answer=true){
 const alert=p.waitForEvent('dialog');
 const clicked=locator.click();
 const dialog=await alert;
 const content=dialog.message();
 if(answer)await dialog.accept();else await dialog.dismiss();
 await clicked;return content;
}
async function wages(p){
 await go(p,'job');
 for(let i=0;i<6&&!await btn(p,'work').count();i++)await pick(p,/等下一個排班/).click();
 await btn(p,'work').click();
 const c=await cash(p);
 for(const k of ['job','market','shop','job']){
  await at(p,k).waitFor();
  await btn(p,'workTask',k).click();
 }
 A.equal(await cash(p),c+9000);
}
function watch(p){
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url());});
 p.setDefaultTimeout(14000);
 return errors;
}
async function equipment(p){
 await go(p,'market');if(await btn(p,'eqOpen').count())await btn(p,'eqOpen').click();
 A.match(await panel(p).textContent(),/陳福生的二手冰櫃/);
}
async function facts(p){
 await btn(p,'eqProbe','stamp').click();await btn(p,'eqProbe','load').click();
 A.match(await panel(p).textContent(),/上個月故障的是溫控.*空機短試會冷/);
}
async function buy(p){
 await accept(p,btn(p,'eqDeal','buy'));await btn(p,'eqFix').click();
}
async function weekBoundary(p){
 for(let i=0;i<10;i++){
  const n=Number((await clock(p)).match(/\d+/)[0]);if(n>=8)return;
  await open(p,'time');await pick(p,/到明早/).click();
 }
 A.fail('week boundary not reached');
}
async function run(b,mode){
 const phone=mode==='consign'||mode==='blind';
 const p=await b.newPage({viewport:{width:phone?320:1280,height:phone?710:850},isMobile:phone,hasTouch:phone,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);const cashStart=await cash(p);A.equal(cashStart,60000);
 if(mode==='baseline'||mode==='mix'){
  await open(p,'travel');await pick(p,/自動尋路：關/).click();
  if(mode==='mix'){
   await equipment(p);await facts(p);await buy(p);
   A.equal(await cash(p),42100);
   await btn(p,'eqSend','slow').click();
   A.equal(await cash(p),42100);A.match(await panel(p).textContent(),/等帳期/);
   A(!await btn(p,'eqFollow').count());await btn(p,'eqBack').click();
  }
  const shifts=mode==='mix'?2:3;
  for(let i=0;i<shifts;i++)await wages(p);
  if(mode==='mix'){
   A.equal(await cash(p),60100);
   await equipment(p);await pick(p,/等民宿款入帳/).click();
   A.equal(await cash(p),93700);
  }
  await weekBoundary(p);
  A.equal(await cash(p),mode==='mix'?85700:79000);
  console.log(JSON.stringify({mode,at:await clock(p),cash:await cash(p),shifts}));
 }else if(mode==='consign'){
  await equipment(p);await btn(p,'eqDeal','consign').tap();
  A.equal(await cash(p),60000);A(await btn(p,'eqSend','slow').isDisabled());
  await facts(p);await btn(p,'eqFix').tap();
  A.equal(await cash(p),59100);A(await btn(p,'eqSend','slow').isDisabled());
  await pick(p,/等設備修好/).tap();await btn(p,'eqSend','slow').tap();
  A.equal(await cash(p),59100);
  await open(p,'ledger');A.match(await panel(p).textContent(),/民宿待收 8,400/);
  await equipment(p);await pick(p,/等民宿款入帳/).tap();A.equal(await cash(p),67500);
  await btn(p,'eqFollow').tap();A.equal(await cash(p),67500);
  await pick(p,/等估價費入帳/).tap();A.equal(await cash(p),64100);A.equal(await btn(p,'eqFollow').count(),0);
  console.log(JSON.stringify({mode,at:await clock(p),commission:8400,fee:4600,cash:await cash(p)}));
 }else if(mode==='blind'){
  await equipment(p);
  A(await btn(p,'eqDeal','buy').isEnabled());
  await accept(p,btn(p,'eqDeal','buy'));A.equal(await cash(p),43500);
  await btn(p,'eqSend','fast').tap();A.equal(await cash(p),57900);
  A.equal(await btn(p,'eqFollow').count(),0);
  console.log(JSON.stringify({mode,at:await clock(p),cash:await cash(p),loss:2100}));
 }else if(mode==='keep'){
  await equipment(p);await facts(p);await buy(p);
  await accept(p,btn(p,'eqHire'));A.equal(await cash(p),42100);
  A.equal(await btn(p,'eqSend').count(),0);
  await open(p,'time');A.match(await panel(p).textContent(),/設備保養費.*設備租金/);
  await pick(p,/去市場設備行/).click();await at(p,'market').waitFor();
  await pick(p,/等設備租金/).click();A.equal(await cash(p),39500);
  for(let i=0;i<3&&await pick(p,/等設備租金/).count();i++)await pick(p,/等設備租金/).click();
  A.equal(await cash(p),36900);A.match(await panel(p).textContent(),/已租滿兩週/);
  await btn(p,'eqSalvage').click();A.equal(await cash(p),36900);
  await pick(p,/等回收款/).click();A.equal(await cash(p),48500);
  A.equal(await btn(p,'eqSalvage').count(),0);
  console.log(JSON.stringify({mode,at:await clock(p),cash:await cash(p),operatingNet:4500}));
 }
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 A.deepEqual(errors,[]);
 await p.close();
}
async function cold(b,storm){
 const p=await b.newPage({viewport:{width:390,height:740},hasTouch:true,isMobile:true,reducedMotion:'reduce'});const errors=watch(p);
 await p.goto(url);await equipment(p);await facts(p);await buy(p);await btn(p,'eqBack').click();
 await go(p,'shop');await btn(p,'lease').click();await btn(p,'eqInstall').tap();
 A.equal(await cash(p),28100);A.match(await panel(p).textContent(),/供電中.*多存一天/);
 await open(p,'time');A.match(await panel(p).textContent(),/自用冰櫃電費/);
 if(storm)for(let d=1;d<6;d++){await open(p,'time');await pick(p,/到明早/).tap();}
 await go(p,'market');await btn(p,'marketCategory','ingredients').tap();
 await pick(p,/買 12 份早餐食材/).first().tap();
 const stamp=await clock(p);
 A.match(await panel(p).textContent(),/冰櫃 12／72 份/);
 for(let i=0;i<(storm?2:3);i++){await open(p,'time');await pick(p,/到明早/).tap();}
 if(storm)for(let i=0;i<3;i++){await open(p,'time');await pick(p,/過 1 小時/).tap();}
 await go(p,'shop');
 A.match(await panel(p).textContent(),/早餐 12 份/);
 if(storm){
  await open(p,'time');await pick(p,/下場雨/).tap();await open(p,'ledger');
  A.match(await panel(p).textContent(),/12 份未售完的食材到期/);
  await go(p,'shop');A.match(await panel(p).textContent(),/未提供額外保存期/);
 }else{
  const before=await clock(p);
  await accept(p,btn(p,'eqUninstall'),false);A.equal(await clock(p),before);
  await accept(p,btn(p,'eqUninstall'));A.match(await panel(p).textContent(),/早餐 0 份/);
  await open(p,'time');A.doesNotMatch(await panel(p).textContent(),/自用冰櫃電費/);
 }
 console.log(JSON.stringify({mode:storm?'cold-storm':'cold',stamp,at:await clock(p),cash:await cash(p)}));
 A.deepEqual(errors,[]);await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{for(const mode of process.argv.slice(2).length?process.argv.slice(2):['baseline','mix','consign','blind','keep','cold','cold-storm']){
  if(['cold','cold-storm'].includes(mode))await cold(b,mode==='cold-storm');else await run(b,mode);
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
