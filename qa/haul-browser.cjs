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
  await go(p,k);await at(p,k).waitFor();
  await btn(p,'workTask',k).click();
 }
 A.equal(await cash(p),c+9000);
}
async function building(p,label,upgrade=false){
 await go(p,'high');await btn(p,'lot','high').click();
 await pick(p,new RegExp('開建 '+label)).click();await btn(p,'build').click();
 for(let i=0;i<5&&await pick(p,/等到完工/).count();i++)await pick(p,/等到完工/).click();
 A.match(await panel(p).textContent(),new RegExp(label+' Lv.1'));
 if(upgrade){
  await btn(p,'upgrade','high').click();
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
const take=(p,x)=>panel(p).locator('[data-key=tenantCare][data-route='+x+']');
const haul=(p,x)=>panel(p).locator('[data-key=wsHaulSend][data-by='+x+']');
async function ws(p){await go(p,'garage');if(await btn(p,'wsOpen').count())await btn(p,'wsOpen').click();}
const dnum=t=>Number(t.match(/\d+/)[0]);
async function toClock(p,label){await open(p,'time');await pick(p,label).click();}
async function morning(p){
 const from=dnum(await clock(p));
 for(let i=0;i<4&&!(dnum(await clock(p))>from&&(await clock(p)).endsWith('05:00'));i++)await toClock(p,/到明早/);
 A(dnum(await clock(p))>from);A.match(await clock(p),/05:00$/);
}
async function hours(p,n){for(let i=0;i<n;i++)await toClock(p,/過 1 小時/);}
async function run(b,variant){
 const extended=variant==='extend';
 const p=await b.newPage({viewport:{width:extended?320:1280,height:extended?700:900},hasTouch:extended,isMobile:extended,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);
 await apprentice(p);
 await open(p,'travel');await pick(p,/自動尋路：關/).click();
 for(let i=0;await cash(p)<137000&&i<28;i++)await wages(p);
 A(await cash(p)>=137000);
 await retained(p);
 await go(p,'dealer');await btn(p,'carQuote').click();
 await building(p,'出租住宅');
 await ws(p);
 for(let i=0;i<5&&await pick(p,/等到兩週回顧/).count();i++)await pick(p,/等到兩週回顧/).click();
 A(await btn(p,'wsHaulAccept','supply').isEnabled());
 // Rental 09:00, workshop 09:15. Leave just enough time to dispatch but not enough
 // to do both with one car yourself. All advances are normal game controls.
 await morning(p);await hours(p,4);
 await go(p,'high');await btn(p,'rent','high').filter({hasText:'約點交'}).click();
 await toClock(p,/過 15 分鐘/);
 await morning(p);await morning(p);await hours(p,4);
 await toClock(p,/過 15 分鐘/);A.match(await clock(p),/09:15$/);
 await ws(p);await btn(p,'wsHaulAccept','supply').click();
 await morning(p);await hours(p,1);A.match(await clock(p),/06:00$/);
 await ws(p);
 A.match(await haul(p,'driver').textContent(),/點交.+09:00/);
 const before=await cash(p),stamp=await clock(p);
 await go(p,'high');
 A.match(await take(p,'car').textContent(),/只剩「請車行用自己的車」/);
 A.match(await take(p,'hired').textContent(),/會無法按時交工單/);
 A.match(await accept(p,take(p,'hired'),false),/無法按照原期限/);
 A.equal(await cash(p),before);
 await ws(p);
 // Both scenarios use a normal confirm dialog, never any injected balances or times.
 if(extended){
  await accept(p,btn(p,'wsHaulExtend','supply'));
  A.match(await panel(p).textContent(),/合約收入 22,400/);
  await go(p,'high');await take(p,'car').tap();
  A.equal(await cash(p),before-1200);A.match(await panel(p).textContent(),/點交完成/);
  await ws(p);await haul(p,'self').tap();A.equal(await cash(p),before-1200-9400);
  A.match(await panel(p).textContent(),/簽收，尚未入帳/);
 }else{
  A.match(await accept(p,haul(p,'driver'),false),/確定派車/);
  A.equal(await cash(p),before);A.equal(await clock(p),stamp);
  await accept(p,haul(p,'driver'));
  A.equal(await cash(p),before-11200);
  await go(p,'dealer');A(await btn(p,'carSale').isDisabled());
  await go(p,'high');A(await take(p,'car').isDisabled());A.match(await take(p,'car').textContent(),/正在送修繕料/);
  await take(p,'hired').click();A.equal(await cash(p),before-11200-3100);
  A.match(await panel(p).textContent(),/點交完成/);
  await ws(p);await pick(p,/等司機回報交貨/).click();
  await go(p,'dealer');A(await btn(p,'carSale').isEnabled());
  await ws(p);A.match(await panel(p).textContent(),/簽收，尚未入帳/);
 }
 const prePay=await cash(p);await open(p,'ledger');
 A.match(await panel(p).textContent(),new RegExp('待收 '+(extended?'22,400':'24,800')));
 await ws(p);const expected=extended?22400:24800;
 for(let i=0;i<4&&await pick(p,/等社區款入帳/).count();i++)await pick(p,/等社區款入帳/).click();
 A.match(await panel(p).textContent(),/已入帳/);
 const next=extended?'sample':'fleet';
 A(await btn(p,'wsHaulAccept',next).isEnabled());
 A.equal(await btn(p,'wsHaulAccept',extended?'fleet':'sample').count(),0);
 await btn(p,'wsHaulAccept',next).click();
 A.match(await panel(p).textContent(),extended?/試送一箱備品.*材料 3,500/:/年度保養首批交貨.*材料 12,500/);
 A.deepEqual(errors,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 console.log(JSON.stringify({variant,stamp,before,prePay,arrival:await clock(p),after:await cash(p),expected,next,viewport:extended?320:1280}));
 await p.close();
}
async function noCar(b,missed){
 const p=await b.newPage({viewport:{width:390,height:760},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);await apprentice(p);
 for(let i=0;i<5&&await pick(p,/等到兩週回顧/).count();i++)await pick(p,/等到兩週回顧/).click();
 await btn(p,'wsHaulAccept','supply').tap();
 A(await haul(p,'driver').isDisabled());A(await haul(p,'self').isDisabled());
 A(await haul(p,'courier').isEnabled());
 const before=await cash(p);
 if(missed){
  await open(p,'time');
  const stamp=await clock(p);
  A.match(await accept(p,pick(p,/到明早/),false),/錯過社區工單/);
  A.equal(await clock(p),stamp);
  await accept(p,pick(p,/到明早/));
  await ws(p);
  A.match(await panel(p).textContent(),/錯過交期/);A.equal(await cash(p),before);
  A(await btn(p,'wsHaulAccept','sample').isEnabled());A.equal(await btn(p,'wsHaulAccept','fleet').count(),0);
 }else{
  await haul(p,'courier').tap();A.equal(await cash(p),before-14800);
  A.match(await panel(p).textContent(),/送貨中/);
  await pick(p,/等司機回報交貨/).tap();A.equal(await cash(p),before-14800);
  await pick(p,/等社區款入帳/).tap();A.equal(await cash(p),before-14800+24800);
  A(await btn(p,'wsHaulAccept','fleet').isEnabled());
 }
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({variant:missed?'missed':'no car',at:await clock(p),before,after:await cash(p)}));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  for(const r of process.argv.slice(2).length?process.argv.slice(2):['dispatch','extend','courier','missed']){
   if(r==='courier'||r==='missed')await noCar(b,r==='missed');else await run(b,r);
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
