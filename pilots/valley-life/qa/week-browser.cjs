'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
const cmd=(p,k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]');
const read=async p=>Promise.all(['#dateText','#clock','#balance'].map(id=>p.locator(id).textContent()));
async function go(p,k,tap){
 await tap(menu(p,'travel'));await tap(cmd(p,'travel',k));await p.locator('#action[data-at="'+k+'"]').waitFor();
}
async function run(b,phone){
 const p=await b.newPage({viewport:phone?{width:320,height:640}:{width:1320,height:900},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const tap=async x=>phone?x.tap():x.click();
 await p.goto(url);A.deepEqual((await read(p)).slice(1),['05:00','60,000']);
 if(!phone){
  await go(p,'market',tap);await tap(cmd(p,'marketCategory','lunch'));
  await tap(p.getByRole('button',{name:/進 6 份 滷雞腿便當/}));
  A.deepEqual((await read(p)).slice(1),['05:15','55,860']);
 }
 await tap(menu(p,'week'));
 A.equal(await cmd(p,'weekStart').count(),3);await tap(cmd(p,'weekStart',phone?'weekday':'rain'));
 A.deepEqual((await read(p)).slice(1),['05:00','32,000']);
 A.match(await p.locator('#boxTitle').textContent(),/七天營運週/);
 A.equal(await p.locator('[data-week-band]').count(),8);
 A.match(await p.locator('#action').textContent(),/今天.*明天/);
 await p.screenshot({path:phone?'qa/week-forecast-mobile.png':'qa/week-forecast-desktop.png'});
 await tap(cmd(p,'weekContinue'));
 if(phone){
  await go(p,'market',tap);await tap(cmd(p,'marketCategory','ingredients'));
  await tap(p.getByRole('button',{name:/買 12 份早餐食材/}));
  await go(p,'shop',tap);await tap(cmd(p,'lease'));
  A.match(await cmd(p,'open','am').textContent(),/剩餘時段預估/);
  await tap(cmd(p,'hire','am'));
  await tap(menu(p,'time'));await tap(cmd(p,'rest'));
  await tap(p.locator('#noticeBtn'));await tap(cmd(p,'noticeRead'));
  A.match(await p.locator('#action').textContent(),/售出 12 份/);
 }
 await tap(menu(p,'time'));await tap(p.getByRole('button',{name:/等到七天結算/}));
 A.match(await p.locator('#boxTitle').textContent(),/七天營運週結算/);
 A.deepEqual(await read(p),['第 8 天 · 週一','05:00',phone?'6,040':'17,600']);
 const summary=await p.locator('.weekTotals').textContent();
 A.match(summary,phone?/6,040.*開攤的現金收支-11,560/:/17,600.*開攤的現金收支0/);
 await p.screenshot({path:phone?'qa/week-report-mobile.png':'qa/week-report-desktop.png'});
 await tap(cmd(p,'weekContinue'));
 await tap(menu(p,'time'));await tap(p.getByRole('button',{name:/過 1 小時/}));
 A.deepEqual((await read(p)).slice(1),['06:00',phone?'6,040':'17,600']);
 await tap(menu(p,'week'));
 A.equal(await p.locator('.weekTotals').textContent(),summary);
 if(!phone){
  await tap(cmd(p,'weekStart','rain'));A.deepEqual((await read(p)).slice(1),['05:00','32,000']);
  await tap(menu(p,'time'));await tap(p.getByRole('button',{name:/等到七天結算/}));
  A.match(await p.locator('#action').textContent(),/同一情境上次：現金 17,600（這次 0）/);
  await tap(cmd(p,'weekReturn'));A.deepEqual((await read(p)).slice(1),['05:15','55,860']);
  await tap(menu(p,'bag'));A.match(await cmd(p,'itemSlot','meal:bento').getAttribute('aria-label'),/持有 6 份/);
 }
 A.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));A.deepEqual(errors,[]);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});try{
 await Promise.all([run(b,false),run(b,true)]);console.log('PASS: actual offline desktop and 320px touch; three briefs, seeded forecasts, staffed sales, day-eight snapshot, continue, replay comparison, exact separate sandbox restore.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exitCode=1;});
