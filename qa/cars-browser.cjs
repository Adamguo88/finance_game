'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
const funds=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const pick=(p,k,v,kind)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'')+(kind?'[data-kind="'+kind+'"]':'')).first();
const close=async p=>p.locator('#close').click();
async function run(browser,mobile){
 const p=await browser.newPage({viewport:mobile?{width:320,height:650}:{width:1280,height:850},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const hit=async l=>mobile?l.tap():l.click();
 const go=async id=>{await hit(p.locator('[data-menu=travel]'));await hit(pick(p,'travel',id));await p.locator('#action[data-at='+id+']').waitFor();};
 const panel=()=>p.locator('#action').textContent();
 await p.goto(url);await go('dealer');
 if(mobile)await hit(pick(p,'carCase','commute'));
 await hit(pick(p,'carFocus','b'));
 A.match(await panel(),/白溪 1.5/);
 A.doesNotMatch(await panel(),/量測有結構尺寸不符|量測落在檢查範圍內/);
 A.equal(await p.locator('.garageHotspots button').count(),4);
 await hit(p.locator('#action [data-key=carInspect][data-value=b][data-part=tires]'));
 A.match(await panel(),/磨耗不均/);
 await hit(pick(p,'carDrive','b'));A.match(await panel(),/只能確認症狀/);
 await go('garage');
 await hit(pick(p,'carCheck','b','body'));
 A.equal(await funds(p),58400);
 A(await pick(p,'carCheck','b','body').isDisabled());
 if(!mobile){
  A.match(await panel(),/本次量測有結構尺寸不符/);
  await p.screenshot({path:'qa/car11-structure.png'});
  await go('dealer');p.once('dialog',x=>x.accept());await hit(pick(p,'carAbort'));
  A.equal(await funds(p),58400);A.match(await panel(),/這輪未買車/);
  A.equal(await p.locator('[data-owned-car]').count(),0);
 }else{
  A.match(await panel(),/落在檢查範圍內/);
  await hit(pick(p,'carCheck','b','mech'));A.equal(await funds(p),57200);
  A.match(await panel(),/磨耗件與定位偏差/);
  await go('dealer');A.equal(await pick(p,'carCase','rain').count(),0);
  await hit(pick(p,'carNegotiate','b'));p.once('dialog',x=>x.accept());await hit(pick(p,'carBuy','b'));
  A.equal(await funds(p),22200);A.equal(await p.locator('[data-owned-car]').count(),1);
  await go('garage');await hit(pick(p,'carRepair',null,'alignment'));A.equal(await funds(p),20400);
  await go('dealer');await hit(pick(p,'carQuote'));A.match(await panel(),/寄售報價 43,000/);
  p.once('dialog',x=>x.accept());await hit(pick(p,'carSale'));
  A.equal(await funds(p),20400);
  await hit(p.getByRole('button',{name:/等到轉售交車/}));A.equal(await funds(p),63400);
  A.match(await panel(),/交易淨額 \+3,400/);
  A.equal(await pick(p,'carSale').count(),0);
  await p.screenshot({path:'qa/car11-resale-mobile.png'});
 }
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));A.deepEqual(errors,[]);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{await Promise.all([run(b,false),run(b,true)]);console.log('PASS desktop abandon after evidence; 320px alternate hypothesis, paid checks, deal, optional repair, delayed resale and net profit, map and cash controls.');}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
