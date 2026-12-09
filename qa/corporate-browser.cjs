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
async function building(p,label,upgrade=false,site='high'){
 await go(p,site);await btn(p,'lot',site).click();
 await pick(p,new RegExp('開建 '+label)).click();await btn(p,'build').click();
 for(let i=0;i<5&&await pick(p,/等到完工/).count();i++)await pick(p,/等到完工/).click();
 A.match(await panel(p).textContent(),new RegExp(label+' Lv.1'));
 if(upgrade){
  await btn(p,'upgrade',site).click();
  for(let i=0;i<5&&await pick(p,/等到升級完成/).count();i++)await pick(p,/等到升級完成/).click();
  A.match(await panel(p).textContent(),/複合住宅大樓 Lv.2/);
 }
}
const waitRent=p=>pick(p,/等到下筆租金/).click();
function watch(p){
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url());});
 p.setDefaultTimeout(14000);
 return errors;
}
async function retained(p){
 const before=await cash(p);
 await go(p,'dealer');await btn(p,'carRecords','a').click();
 await panel(p).locator('[data-key=carInspect][data-value=a][data-part=tires]').click();
 await btn(p,'carNegotiate','a').click();await accept(p,btn(p,'carBuy','a'));
 A.equal(await cash(p),before-47700);
 await go(p,'garage');
 if(await btn(p,'wsBack').count())await btn(p,'wsBack').click();
 await panel(p).locator('[data-key=carRepair][data-kind=tires]').click();
 A.equal(await cash(p),before-51300);A.equal(await p.locator('[data-owned-car]').count(),1);
}
async function apprentice(p){
 await go(p,'garage');await btn(p,'wsOpen').click();
 await accept(p,btn(p,'wsSign','broker'));
 await btn(p,'wsAccept','referral').click();await btn(p,'wsParts','referral').click();
 await btn(p,'wsWork','referral').click();await pick(p,/等到完工：轉介社區代修/).click();
 A.equal(await cash(p),52000);
 await pick(p,/等入帳：轉介社區代修/).click();A.equal(await cash(p),68000);
 console.log(JSON.stringify({milestone:'repair case funds next asset in same town',at:await clock(p),cash:await cash(p),repairProfit:8000}));
}
const corp=(p,key,mode)=>panel(p).locator('[data-key="'+key+'"]'+(mode?'[data-mode="'+mode+'"]':''));
const weekCash=async p=>{
 await open(p,'ledger');return (await panel(p).textContent()).match(/可用 ([\d,]+)｜未付 ([\d,]+)｜待付週款 ([\d,]+)/).slice(1).map(x=>+x.replaceAll(',',''));
};
async function readyBuilding(p,site='high'){
 await open(p,'travel');await pick(p,/自動尋路：關/).click();
 let shifts=0;
 for(;await cash(p)<225000&&shifts<39;shifts++)await wages(p);
 await building(p,'出租公寓大樓',true,site);
 while(await cash(p)<28000&&shifts<39){await wages(p);shifts++;}
 await go(p,site);
 A.match(await panel(p).textContent(),/複合住宅大樓 Lv.2/);
 A.equal(await corp(p,'corpFocus','split').count(),0);
 return {shifts,c:await cash(p),t:await clock(p)};
}
async function launch(b,variant){
 const quick=variant==='quick',missed=variant==='missed';
 const p=await b.newPage({viewport:{width:quick?320:1280,height:quick?680:850},hasTouch:quick,isMobile:quick,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);A.equal(await cash(p),60000);
 const start=await readyBuilding(p);console.log(JSON.stringify({variant,atBuilding:start}));
 A(start.c>=28000);
 const mode=quick?'quick':'premium';
 await corp(p,'corpFocus',mode).click();
 A.match(await panel(p).textContent(),quick?/三週總收 73,920/:/三週總收 110,880/);
 if(!quick)A.match(await panel(p).textContent(),/有可能付不出/);
 await panel(p).locator('details.corpFlow summary').click();
 A(await panel(p).locator('details.corpFlow').evaluate(d=>d.open));
 A.match(await panel(p).locator('details.corpFlow').textContent(),/本棟持有費|生活費/);
 const opened=await accept(p,corp(p,'corpSign',mode));
 A.match(opened,quick?/3,000/:/28,000/);
 A.equal(await cash(p),start.c-(quick?3000:28000));
 A.equal(await btn(p,'rent').count(),0);A.equal(await btn(p,'sell').count(),0);
 if(missed){
  await open(p,'time');
  for(let i=0;i<2;i++)await pick(p,/到明早/).click();
  const t=await clock(p),c=await cash(p);
  await accept(p,pick(p,/到明早/),false);A.equal(await clock(p),t);A.equal(await cash(p),c);
  A.match(await accept(p,pick(p,/到明早/)),/錯過.*企業驗收/);
  await go(p,'high');A.match(await panel(p).textContent(),/未在約定日驗收.*實收 0｜裝修與處理實付 28,000/);
  A.match(await panel(p).textContent(),/目前空置/);
  console.log(JSON.stringify({variant,at:await clock(p),rent:0,nonRefundable:28000}));
 }else{
  if(!quick){
   await panel(p).locator('[data-key=corpFit][data-by=self]').click();
   A.match(await panel(p).textContent(),/已入住/);
   A.match(await panel(p).textContent(),/已實收 0/);
  }
  let maxDue=0;
  for(let i=0;i<10&&await pick(p,/等到下筆企業租金/).count();i++){
   await pick(p,/等到下筆企業租金/).click();
   const ls=await weekCash(p);
   maxDue=Math.max(maxDue,ls[1]);
   await go(p,'high');
  }
  for(let i=0;i<5&&await pick(p,/等到企業租期結束/).count();i++)await pick(p,/等到企業租期結束/).click();
  A.equal(await pick(p,/等到企業租期結束/).count(),0);
  A.match(await panel(p).textContent(),quick?/實收 73,920｜裝修與處理實付 3,000/:/實收 110,880｜裝修與處理實付 28,000/);
  if(quick)A.equal(maxDue,0);else A(maxDue>0);
  const cashWithDue=await cash(p);
  let afterPay=cashWithDue;
  if(!quick){
   await go(p,'hall');await btn(p,'pay').click();
   afterPay=await cash(p);A.equal(afterPay,cashWithDue-maxDue);
   A.equal((await weekCash(p))[1],0);
  }
  console.log(JSON.stringify({variant,at:await clock(p),cash:cashWithDue,maxDue,afterPay}));
 }
 A.deepEqual(errors,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.close();
}
async function flood(b){
 const p=await b.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);const start=await readyBuilding(p,'low');
 await corp(p,'corpFocus','premium').click();A.match(await panel(p).textContent(),/三週總收 110,880/);
 await accept(p,corp(p,'corpSign','premium'));await panel(p).locator('[data-key=corpFit][data-by=self]').click();
 A.match(await panel(p).textContent(),/已入住/);
 for(let i=0;i<8&&await pick(p,/等到下筆企業租金/).count();i++)await pick(p,/等到下筆企業租金/).click();
 A.match(await panel(p).textContent(),/待修 60,000/);
 A.match(await panel(p).textContent(),/實收 36,960｜裝修與處理實付 28,000｜停用扣減 73,920/);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({variant:'flood',start,at:await clock(p),rent:36960,occupancyDiscount:73920,damage:60000}));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const r of process.argv.slice(2).length?process.argv.slice(2):['quick','premium','missed','flood']){
   if(r==='flood')await flood(b);else await launch(b,r);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
