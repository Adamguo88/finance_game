'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action'),at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]').filter({visible:true}).first();
const cmd=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
const pick=(p,re)=>panel(p).getByRole('button',{name:re}).first();
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const state=async p=>[await p.locator('#dateText').textContent(),await p.locator('#clock').textContent(),await cash(p)];
const text=p=>panel(p).textContent();
async function open(p,k){
 const active=await p.locator('#game').getAttribute('data-menu');
 if(active!==k){if(active!=='map')await p.locator('#close').click();await menu(p,k).click();}
 await at(p,k).waitFor();
}
async function go(p,k){
 if(await at(p,k).isVisible())return;
 await open(p,'travel');await cmd(p,'travel',k).click();await at(p,k).waitFor();
}
async function confirm(p,loc,approve=true){
 const expect=p.waitForEvent('dialog'),click=loc.click();const d=await expect,m=d.message();
 await(approve?d.accept():d.dismiss());await click;return m;
}
async function bound(ok,step,cap=8){
 for(let i=0;i<cap;i++){if(await ok())return i;await step();}
 A(await ok(),'target after '+cap+' steps');return cap;
}
async function wages(p){
 await go(p,'job');
 await bound(async()=>await cmd(p,'work').count()>0,()=>pick(p,/等下一個排班/).click());
 const before=await cash(p);
 await cmd(p,'work').click();
 for(const k of ['job','market','shop','job']){await at(p,k).waitFor();await cmd(p,'workTask',k).click();}
 A.equal(await cash(p),before+9000);
}
async function car(p){
 const before=await cash(p);
 await go(p,'dealer');await cmd(p,'carRecords','a').click();await panel(p).locator('[data-key=carInspect][data-value=a][data-part=tires]').click();
 await cmd(p,'carNegotiate','a').click();await confirm(p,cmd(p,'carBuy','a'));
 await go(p,'garage');if(await cmd(p,'wsBack').count())await cmd(p,'wsBack').click();
 await panel(p).locator('[data-key=carCheck][data-value=a][data-kind=body]').click();
 await panel(p).locator('[data-key=carRepair][data-kind=tires]').click();await go(p,'dealer');
 A.match(await text(p),/補齊車身結構與底盤機件報告/);
 A.equal(await cmd(p,'carRent','local').count(),0);
 await go(p,'garage');await panel(p).locator('[data-key=carCheck][data-value=a][data-kind=mech]').click();
 await go(p,'dealer');A.equal(await cash(p),before-54100);
}
async function routeTask(p,id){
 const before=await state(p);
 await open(p,'plan');const card=panel(p).locator('[data-task="'+id+'"]');
 const t=await card.textContent();
 if(await card.locator('xpath=ancestor::details').count())await p.locator('.planDates>summary').click();
 await card.locator('[data-key=planGo]').click();await at(p,'dealer').waitFor();
 A.deepEqual(await state(p),before);return t;
}
async function snapshot(p,f){
 if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,f+'.png')});
}
const receive=p=>cmd(p,'carRentReturn');
async function checkFit(p,width){
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 A(await p.evaluate(()=>Array.from(document.querySelectorAll('.fleetPanel button')).every(b=>b.getBoundingClientRect().right<=innerWidth+1)));
}
async function short(p,width){
 await car(p);const from=await state(p);
 A.match(await confirm(p,cmd(p,'carRent','local'),false),/現在先付 1,600/);A.deepEqual(await state(p),from);
 await confirm(p,cmd(p,'carRent','local'));
 A.equal(await cash(p),4300);A.equal(await cmd(p,'carQuote').count(),0);A.equal(await p.locator('[data-owned-car]').count(),0);
 A.match(await routeTask(p,'fleet-return'),/驗車.*才收款/);A.match(await routeTask(p,'fleet-agent'),/扣 5,800/);
 await checkFit(p,width);await snapshot(p,'fleet-mobile-booked');
 await pick(p,/等到還車日/).tap();A.equal(await cash(p),4300);
 await p.locator('#receiptToast').waitFor();
 A.match(await p.locator('#receiptHeadline').textContent(),/短租車可以驗收/);
 const beforeNotice=await state(p);
 await open(p,'notices');await cmd(p,'noticeRead','vehicle-due:1').tap();
 await cmd(p,'planGo').tap();await at(p,'dealer').waitFor();A.deepEqual(await state(p),beforeNotice);
 await receive(p).tap();A.equal(await cash(p),13100);A.match(await text(p),/商用信用 1／5/);
 A.equal(await receive(p).count(),0);A.equal(await p.locator('[data-owned-car]').count(),1);
 await open(p,'notices');await cmd(p,'noticeRead','vehicle-paid:1').tap();
 A.match(await text(p),/實際入帳8,800.*交車預付1,600.*本單淨額7,200/);
 A.equal(await cash(p),13100);await go(p,'dealer');
 await cmd(p,'carQuote').tap();A.match(await text(p),/寄售報價 52,300/);
 await go(p,'garage');await cmd(p,'carRentService').tap();A.equal(await cash(p),9200);
 await go(p,'dealer');await cmd(p,'carQuote').tap();A.match(await text(p),/寄售報價 53,500/);
 console.log(JSON.stringify({route:'320px short/return/maintain',from,to:await state(p),earned:8800,netBeforeService:7200,netAfterService:3300}));
}
async function waitAgent(p){
 let warnings=[];
 const accept=async d=>{warnings.push(d.message());await d.accept();};
 p.on('dialog',accept);
 try{await bound(async()=>await pick(p,/等車行代收/).count()===0,()=>pick(p,/等車行代收/).click());}
 finally{p.off('dialog',accept);}
 return warnings;
}
async function tight(p,variant){
 await car(p);await open(p,'time');await pick(p,/到明早/).click();await go(p,'dealer');
 const all=panel(p).locator('.fleetOffer').filter({hasText:'商行外勤'});
 A.match(await all.textContent(),/驗車前現金估計還差 6,900/);
 const start=await state(p);
 const warning=await confirm(p,cmd(p,'carRent','trade'));A.match(warning,/還差 6,900/);
 A.equal(await cash(p),1100);await pick(p,/等到還車日/).click();A.equal(await cash(p),0);
 if(variant==='agent'){
  const warnings=await waitAgent(p);A(warnings.some(x=>x.includes('跳過還車免逾期費期限')));
  A.equal(await cash(p),13800);A.match(await text(p),/商用信用 0／5/);A.match(await text(p),/短租淨收 \+9,000/);
 }else{
  const warnings=[];
  const agree=async d=>{warnings.push(d.message());await d.accept();};
  p.on('dialog',agree);
  try{await bound(async()=>/實收 17,600/.test(await receive(p).textContent()),async()=>{await open(p,'time');await pick(p,/到明早/).click();await go(p,'dealer');},3);}
  finally{p.off('dialog',agree);}
  A(warnings.some(x=>x.includes('免逾期費期限')));
  await receive(p).click();A.equal(await cash(p),17600);A.match(await text(p),/短租淨收 \+12,800/);
 }
 await open(p,'ledger');A.match(await text(p),/未付 6,900/);
 const before=await state(p);await go(p,'hall');await pick(p,/補付|補繳/).click();
 A.equal(await cash(p),before[2]-6900);
 console.log(JSON.stringify({route:variant,from:start,beforeBackfill:before,afterBackfill:await state(p),unpaid:6900}));
}
async function conflict(p){
 for(let i=0;i<8;i++)await wages(p);
 await car(p);await buildReady(p);await panel(p).locator('[data-key=rent][data-value=high]').filter({hasText:'約點交'}).click();
 const reRoute=route=>panel(p).locator('[data-key=tenantCare][data-route="'+route+'"]');
 A(await reRoute('car').isEnabled());
 await go(p,'dealer');const hint=await confirm(p,cmd(p,'carRent','local'));
 A.match(hint,/坡地屋點交.*先排師傅/);
 await go(p,'high');A(await reRoute('car').isDisabled());
 A.match(await reRoute('car').textContent(),/商用短租中/);
 const before=await cash(p);await reRoute('hired').tap();A.equal(await cash(p),before-3100);
 await go(p,'dealer');await bound(async()=>await receive(p).count()>0,()=>pick(p,/等到還車日/).click());
 const ready=await cash(p);await receive(p).tap();A.equal(await cash(p),ready+8800);
 console.log(JSON.stringify({route:'390px rental + tenant handover',cost:3100,additionalAgainstOwnCar:1900,return:8800,netWithExtraCost:5300,end:await state(p)}));
}
async function buildReady(p){
 await go(p,'high');await cmd(p,'lot','high').click();await pick(p,/開建 出租住宅/).click();await cmd(p,'build').click();
 await bound(async()=>/出租住宅 Lv.1/.test(await text(p)),()=>pick(p,/等到完工/).click());
}
async function yardConflict(p){
 // First perform a first-phase repair and receive payment in real controls.
 await go(p,'garage');await cmd(p,'wsOpen').click();await confirm(p,cmd(p,'wsSign','broker'));
 await cmd(p,'wsAccept','referral').click();await cmd(p,'wsParts','referral').click();await cmd(p,'wsWork','referral').click();
 await pick(p,/等到完工：轉介社區代修/).click();A.equal(await cash(p),52000);
 await pick(p,/等入帳：轉介社區代修/).click();A.equal(await cash(p),68000);
 for(let i=0;i<6;i++)await wages(p);
 await car(p);
 async function ws(){await go(p,'garage');if(await cmd(p,'wsOpen').count())await cmd(p,'wsOpen').tap();}
 await ws();
 await bound(async()=>await cmd(p,'wsHaulAccept','supply').count()>0,()=>pick(p,/等到兩週回顧/).click());
 await cmd(p,'wsHaulAccept','supply').tap();
 const by=k=>panel(p).locator('[data-key=wsHaulSend][data-by='+k+']');
 A(await by('self').isEnabled());await go(p,'dealer');
 const msg=await confirm(p,cmd(p,'carRent','local'));A.match(msg,/社區工單.*外車運費 6,800/);
 await ws();A(await by('self').isDisabled());A(await by('driver').isDisabled());
 A.match(await by('self').textContent(),/商用短租中/);
 const begin=await cash(p);await by('courier').tap();A.equal(await cash(p),begin-14800);
 await pick(p,/等司機回報交貨/).tap();
 await go(p,'dealer');await bound(async()=>await receive(p).count()>0,()=>pick(p,/等到還車日/).click());
 const before=await cash(p);await receive(p).tap();A.equal(await cash(p),before+8800);
 await open(p,'ledger');A.match(await text(p),/實際入帳 24,800/);
 console.log(JSON.stringify({route:'390px rental + repair shop supply',externalCost:14800,parts:8000,haulReceived:24800,rentalNetBeforeCare:7200,incrementalVsOwn:5400,end:await state(p)}));
}
async function staff(p){
 await wages(p);await wages(p);await car(p);
 await go(p,'market');await cmd(p,'marketCategory','lunch').click();await cmd(p,'buyMeal','bento').click();
 await go(p,'shop');await cmd(p,'lease').click();
 if(!await cmd(p,'hire','noon').count())await pick(p,/等到午餐備餐/).click();
 const before=await state(p);
 await cmd(p,'hire','noon').tap();A.equal(await cash(p),before[2]-1800);
 await go(p,'dealer');await confirm(p,cmd(p,'carRent','local'));
 const collectedDuringHandover=(await cash(p))-before[2]+1800+1600;
 await pick(p,/等到還車日/).click();
 const sales=(await cash(p))-before[2]+1800+1600;A(sales>0&&sales%1050===0,JSON.stringify({before,at:await state(p),sales}));
 await open(p,'notices');A.equal(await cmd(p,'noticeRead','vehicle-due:1').count(),1);
 A.match(await text(p),/午餐攤收攤/);A.match(await text(p),/短租車可以驗收/);
 const stall=panel(p).locator('.receiptRow').filter({hasText:'午餐攤收攤'});await stall.tap();
 A.match(await text(p),new RegExp('實收'+sales.toLocaleString('zh-TW')+'.*已付員工班費1,800'));
 await go(p,'dealer');const projected=await cash(p);await receive(p).tap();A.equal(await cash(p),projected+8800);
 console.log(JSON.stringify({route:'390px staff lunch + rental same day',before,ended:await state(p),staffCost:1800,sales,collectedDuringHandover,vehicleRental:8800}));
}
async function longRun(p){
 await car(p);
 // No estate, no loans: wages during the hire and scheduled inspection after each term.
 let works=0,cycles=0,services=0,trade=0,local=0,civic=0,waits=0,lastBlocked=0;
 const targetDay=Number(process.env.MIN_DAY??0);
 for(let i=0;i<140&&(await cash(p)<1060000||Number((await state(p))[0].match(/\d+/)[0])<targetDay);i++){
  await go(p,'dealer');
  let b=cmd(p,'carRent',cycles<2?'local':cycles%3===0?'trade':'civic');
  if(!await b.count())b=cmd(p,'carRent','local');
  if(await pick(p,/等車行通知/).count()){
   if(await cmd(p,'carRentService').count())throw new Error('Dealer should not offer mechanical service');
   await wages(p);works++;await go(p,'dealer');
   if(await pick(p,/等車行通知/).count()){await pick(p,/等車行通知/).click();waits++;}
  }
  b=cmd(p,'carRent',cycles<2?'local':cycles%3===0?'trade':'civic');
  if(!await b.count())b=cmd(p,'carRent','local');
  if(await b.isDisabled()){
   if(/保養門檻/.test(await b.textContent())){
    await go(p,'garage');await cmd(p,'carRentService').click();services++;await go(p,'dealer');
   }else if(/休息/.test(await b.textContent())){
    await open(p,'time');await pick(p,/休息 6 小時/).click();await go(p,'dealer');
   }
  }
  if(await b.isDisabled()){
   await wages(p);works++;lastBlocked++;continue;
  }
  const which=await b.getAttribute('data-value');
  await confirm(p,b);cycles++;if(which==='local')local++;else if(which==='trade')trade++;else civic++;
  // Job's calendar button is safe only until the return grace window; if the next
  // shift is farther away, accept the shorter direct wait instead.
  const matched=(await text(p)).match(/可驗車 第 (\d+) 天/);const returnDay=Number(matched?.[1]);
  await go(p,'job');
  const next=(await text(p)).match(/等下一個排班：第 (\d+) 天/);
  if(await cmd(p,'work').count()||(next&&Number(next[1])<returnDay)){await wages(p);works++;}
  await go(p,'dealer');
  waits+=await bound(async()=>await receive(p).count()>0,()=>pick(p,/等到還車日/).click());
  await receive(p).click();
  if(cycles%10===0)console.log(JSON.stringify({route:'long checkpoint',cycles,works,services,stamp:await state(p)}));
 }
 const end=await state(p);
 A(Number(end[0].match(/\d+/)[0])>=targetDay);
 await go(p,'dealer');const dealerText=await text(p);const rentalNet=dealerText.match(/短租淨收 ([+\d,]+)/)?.[1];
 A(end[2]>=1060000,JSON.stringify({end,works,cycles,trade,local,civic,waits,lastBlocked}));
 await open(p,'ledger');A.match(await text(p),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'no property cash million',start:60000,end,net:end[2]-60000,works,cycles,trade,local,civic,services,waits,lastBlocked,rentalNet,unpaid:0,loan:0}));
}
const modes={short:[320,short],agent:[390,p=>tight(p,'agent')],late:[1280,p=>tight(p,'late')],conflict:[390,conflict],yard:[390,yardConflict],staff:[390,staff],long:[1280,longRun]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const args=process.argv.slice(2),which=args.length?args:['short','agent','late','conflict'];
  const checks=await Promise.allSettled(which.map(async key=>{
   const [width,fn]=modes[key],p=await b.newPage({viewport:{width,height:width===320?690:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   p.setDefaultTimeout(15000);const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
   try{
    await p.goto(url);A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (21|22|23|24|25|26|27|28)/);A.equal(await cash(p),60000);
    // The default movement behavior is tested by all navigation to business sites.
    if(['long','conflict','yard','staff'].includes(key)){await open(p,'travel');await pick(p,/自動尋路：關/).click();}
    await fn(p,width);A.deepEqual(errors,[]);console.log('PASS '+key);
   }finally{await p.close();}
  }));
  for(const t of checks)if(t.status==='rejected'){console.error(t.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
