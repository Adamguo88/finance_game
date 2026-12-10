'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action'),where=(p,k)=>p.locator('#action[data-at="'+k+'"]'),desk=p=>p.locator('#growth-ledger'),q=p=>p.locator('#growth-order'),offer=p=>p.locator('#growth-offer');
const cmd=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
const named=(p,re,from)=>((from?from(p):panel(p)).getByRole('button',{name:re})).first();
const click=(p,b)=>p.viewportSize().width<500?b.tap():b.click();
const hit=(p,k,v)=>click(p,cmd(p,k,v));
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const day=async p=>Number((await p.locator('#dateText').textContent()).match(/\d+/)[0]);
const stamp=async p=>[await day(p),await p.locator('#clock').textContent(),await cash(p)];
async function menu(p,k){
 const current=await p.locator('#game').getAttribute('data-menu');
 if(current!==k){if(current!=='map')await p.locator('#close').click();await p.locator('button[data-menu="'+k+'"]').click();}
 await where(p,k).waitFor();
}
async function go(p,k){
 if(await where(p,k).isVisible())return;
 await menu(p,'travel');await hit(p,'travel',k);await where(p,k).waitFor();
}
async function dialog(p,b,answer=true){
 const wait=p.waitForEvent('dialog'),promise=click(p,b);const d=await wait;
 const str=d.message();await(answer?d.accept():d.dismiss());await promise;return str;
}
async function name(p,re,from){await click(p,named(p,re,from));}
async function until(ok,step,n=4){
 for(let i=0;i<n;i++){if(await ok())return;await step();}
 A(await ok(),'Did not reach expected UI');
}
const cal=p=>p.locator('#recovery-case');
const target=(p,k)=>panel(p).locator('[data-repair-target='+k+']');
async function salary(p){
 await go(p,'job');
 await until(async()=>await cmd(p,'work').count()>0,()=>name(p,/等下一個排班/),6);
 const c=await cash(p);await hit(p,'work');
 for(const [i,k] of ['job','market','shop','job'].entries()){
  await where(p,k).waitFor();await hit(p,'workTask',k);
 }
 A.equal(await cash(p),c+9000);
}
async function clockHour(p){await menu(p,'time');await name(p,/過 1 小時/);}
async function morning(p){await menu(p,'time');await name(p,/到明早 05:00/);}
async function rain(p){await menu(p,'time');await name(p,/下場雨：第/);}
async function area(p){
 await go(p,'hall');if(await cmd(p,'recBack').count())return;await hit(p,'recOpen');
}
async function buildHouse(p){
 await go(p,'low');await hit(p,'lot','low');await name(p,/開建 出租住宅/);await hit(p,'build');
 await name(p,/等到完工/);A.match(await panel(p).textContent(),/出租住宅 Lv.1.*已完工/);
}
async function boot(p,insured=true){
 await menu(p,'travel');await name(p,/自動尋路：關/);
 for(let i=0;i<8;i++)await salary(p);
 A.deepEqual(await stamp(p),[17,'08:30',116000]);
 await buildHouse(p);await go(p,'shop');await hit(p,'lease');
 if(insured){await go(p,'cover');await hit(p,'cover','low');await hit(p,'cover','shop');}
 await morning(p);for(let i=0;i<12;i++)await clockHour(p);
 A.deepEqual((await stamp(p)).slice(0,2),[19,'17:00']);
 await go(p,'low');await name(p,/委託房仲代管/);A.match(await panel(p).textContent(),/第 26 天 17:00/);
 await area(p);
 const ready=await stamp(p);A.match(await dialog(p,cmd(p,'recJoin'),false),/20:00.*4,200/);A.deepEqual(await stamp(p),ready);
 await dialog(p,cmd(p,'recJoin'));
 await rain(p);
 const before=await stamp(p);A.deepEqual(before,[26,'09:00',insured?47400:53000]);
 return before;
}
async function plan(p,k){
 await menu(p,'plan');const row=panel(p).locator('[data-task="rec:'+k+'"]');
 const b=await stamp(p);await click(p,row.locator('[data-key=planGo]'));
 await where(p,'hall').waitFor();A(await cal(p).count());A.deepEqual(await stamp(p),b);
}
async function book(p,k){
 await area(p);await click(p,target(p,k).locator('[data-key=recBook]'));
}
async function finish(p,k){
 await until(async()=>/本場工程已完成/.test(await target(p,k).textContent()),()=>name(p,/等到.*完工/,()=>target(p,k)));
}
async function firstHome(p){
 const start=await boot(p);await plan(p,'low');
 await book(p,'low');A(await target(p,'shop').locator('[data-key=recBook]').isDisabled());
 await go(p,'shop');A(!await cmd(p,'repair').count());
 await area(p);await finish(p,'low');
 const home=await stamp(p);A.deepEqual(home,[26,'16:00',29400]);
 await book(p,'shop');A.match(await target(p,'shop').textContent(),/第 27 天 16:00/);
 await morning(p);const a=await stamp(p);A.deepEqual(a,[27,'05:00',8920]);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/臨住費實付 0.*收到 河岸空地租金 3,520/);
 await area(p);await finish(p,'shop');
 A.deepEqual(await stamp(p),[27,'16:00',8920]);console.log(JSON.stringify({route:'house first',start,home,a,end:await stamp(p)}));
}
async function firstShop(p){
 const start=await boot(p);await plan(p,'shop');
 await book(p,'shop');A(await target(p,'low').locator('[data-key=recBook]').isDisabled());
 await finish(p,'shop');A.deepEqual(await stamp(p),[26,'16:00',23400]);
 await go(p,'market');await hit(p,'marketCategory','dinner');
 await click(p,panel(p).locator('[data-key=buyMeal][data-value=fish][data-qty="12"]'));
 await go(p,'shop');
 await until(async()=>await cmd(p,'open','dinner').count()>0,()=>name(p,/等到晚餐備餐/));
 await hit(p,'open','dinner');
 await p.waitForFunction(()=>document.querySelector('#receiptHeadline').textContent.includes('晚餐攤已收攤'));
 await menu(p,'notices');const row=panel(p).locator('.receiptRow').filter({hasText:'晚餐攤收攤'}).first();await click(p,row);
 const meal=await panel(p).textContent();A.match(meal,/售出 [1-9].*份/);
 const afterDinner=await stamp(p);
 await area(p);A.match(await cal(p).textContent(),/已付 4,200/);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/積水未修，本週沒有收到當期租金/);
 await area(p);const rowLow=target(p,'low').locator('[data-key=recBook]');
 if(await rowLow.isEnabled()){
  await book(p,'low');await finish(p,'low');
 }else{
  A.match(await rowLow.textContent(),/現金差/);
 }
 console.log(JSON.stringify({route:'stall first',start,meal,afterDinner,end:await stamp(p)}));
}
async function onlyClaim(p){
 const start=await boot(p);await go(p,'cover');
 A.match(await panel(p).textContent(),/提出 18,000 理賠.*提出 12,000 理賠/);
 for(const k of ['shop','low'])await hit(p,'claim','storm:2:'+k);
 A.deepEqual(await stamp(p),start);
 await area(p);
 await until(async()=>!(await named(p,/等最近一筆理賠/).count()),()=>name(p,/等最近一筆理賠/));
 const a=await stamp(p);A.deepEqual(a,[33,'09:00',62200]);
 A.match(await cal(p).textContent(),/已付 4,200/);
 A.match(await target(p,'shop').textContent(),/尚未排工/);A.match(await target(p,'low').textContent(),/尚未排工/);
 await menu(p,'ledger');{const t=await panel(p).textContent();A.match(t,/理賠真正入帳 \+12,000/);A.match(t,/理賠真正入帳 \+18,000/);}
 await area(p);await book(p,'low');await finish(p,'low');await book(p,'shop');await finish(p,'shop');
 console.log(JSON.stringify({route:'claim alone not repair',start,received:a,end:await stamp(p)}));
}
async function noPolicy(p){
 const start=await boot(p,false);
 await go(p,'cover');A.equal(await cmd(p,'claim').count(),0);
 await area(p);A.match(await target(p,'shop').textContent(),/直接損失可理賠 0/);
 A.match(await target(p,'low').textContent(),/直接損失可理賠 0/);
 await go(p,'shop');const b=await stamp(p);
 A.equal(await cmd(p,'repair').count(),0);A.equal(await cmd(p,'release').count(),0);
 await name(p,/到公所排攤位修繕/);await where(p,'hall').waitFor();A.deepEqual(await stamp(p),b);
 A.equal(await p.locator('#receiptToast').evaluate(x=>getComputedStyle(x).visibility),'hidden');
 await book(p,'shop');await finish(p,'shop');
 await morning(p);await area(p);A.match(await cal(p).textContent(),/已付 4,200/);
 const end=await stamp(p);
 await go(p,'cover');await hit(p,'cover','low');A.equal(await cash(p),end[2]-2800);
 A.match(await panel(p).textContent(),/尚未生效/);
 A.equal(await cmd(p,'claim','storm:2:low').count(),0);
 console.log(JSON.stringify({route:'no policy; mid-claim insurance not retroactive',start,end,paidLater:await stamp(p)}));
}
async function file(p,serial){
 await go(p,'cover');
 for(const k of ['shop','low']){const a=cmd(p,'claim','storm:'+serial+':'+k);if(await a.count())await click(p,a);}
}
async function insurance(p){
 await go(p,'cover');
 for(const k of ['low','shop'])if(await cmd(p,'cover',k).count())await hit(p,'cover',k);
}
async function repairBothWithShopFirst(p){
 await area(p);
 await book(p,'shop');await finish(p,'shop');
 const mid=await stamp(p);
 await book(p,'low');await finish(p,'low');
 A.match(await cal(p).textContent(),/已付 4,200/);
 return mid;
}
async function workshop(p){
 await go(p,'garage');if(await cmd(p,'wsOpen').count())await hit(p,'wsOpen');
 if(await cmd(p,'wsGrowBack').count())await hit(p,'wsGrowBack');
}
async function growth(p){
 await go(p,'garage');if(await desk(p).count())return;
 await workshop(p);await hit(p,'wsGrowOpen');
}
async function setupWorkshop(p){
 await workshop(p);await dialog(p,cmd(p,'wsSign','broker'));
 await hit(p,'wsAccept','referral');await hit(p,'wsParts','referral');await hit(p,'wsWork','referral');
 await name(p,/等到完工：轉介社區代修/);await name(p,/等入帳：轉介社區代修/);
 await until(async()=>await cmd(p,'wsGrowOpen').count()>0,()=>name(p,/等到兩週回顧/));
 await growth(p);await hit(p,'wsGrowJoin');
}
async function doJob(p,by){
 if(await cmd(p,'wsGrowInspect').isDisabled()){await menu(p,'time');await hit(p,'rest');await growth(p);}
 await hit(p,'wsGrowInspect');
 const risk=(await offer(p).textContent()).match(/試機時會被退回|無法通過點交|分批備料能過/);
 await hit(p,'wsGrowAccept');await hit(p,'wsGrowMaterial',risk?'matched':'basic');
 await click(p,q(p).locator('[data-key=wsGrowStart][data-by='+by+']'));
 await until(async()=>await cmd(p,'wsGrowCheck').count()>0,()=>name(p,/等這批完工/,q));
 await hit(p,'wsGrowCheck');
 await until(async()=>!(await p.locator('[data-growth-pay]').count()),()=>name(p,/等這筆款入帳/),7);
}
async function long(p){
 await firstHome(p);
 await file(p,2);
 await salary(p);await salary(p);
 await area(p);await until(async()=>!await named(p,/等最近一筆理賠/).count(),()=>name(p,/等最近一筆理賠/),6);
 await go(p,'shop');await hit(p,'raise');
 await insurance(p);
 for(let i=0;i<3;i++)await salary(p);
 await rain(p);await area(p);const storm=await stamp(p);A.equal(storm[0],43);
 A.match(await target(p,'shop').textContent(),/修繕 12,000/);
 const second=await repairBothWithShopFirst(p);
 await file(p,3);await area(p);
 await until(async()=>!await named(p,/等最近一筆理賠/).count(),()=>name(p,/等最近一筆理賠/),6);
 await hit(p,'recOff');
 // Exit the business after the second repair: do not treat appraised values as cash.
 await go(p,'shop');await dialog(p,cmd(p,'release'));
 await go(p,'low');await dialog(p,cmd(p,'stopRent','low'));await dialog(p,cmd(p,'sell','low'));
 await until(async()=>!(await named(p,/等到整棟交割/).count()),()=>name(p,/等到整棟交割/));
 const exiting=await stamp(p);console.log(JSON.stringify({route:'two recoveries then exit',storm,second,exiting}));
 await setupWorkshop(p);let works=13,n=0,own=false;
 while(await day(p)<563||await cash(p)<1060000){
  A(n<90,n);if(n>0)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  if(!own&&await cash(p)>145000){await dialog(p,cmd(p,'wsGrowBuild'));own=true;}
  if(await cash(p)<38000){await salary(p);works++;await growth(p);}
  await doJob(p,await cmd(p,'wsGrowExit').count()>0?'self':'rent');n++;
  if(n%10===0)console.log(JSON.stringify({checkpoint:n,at:await stamp(p),works}));
 }
 const end=await stamp(p);await menu(p,'ledger');
 A.match(await panel(p).textContent(),/共修實付 72,000.*臨住費實付 4,200.*未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'cash long',end,net:end[2]-60000,recoveries:2,ordinary:n,works,debt:0,vehicleHire:0}));
}
async function night(p){
 const start=await boot(p);
 await book(p,'shop');await finish(p,'shop');
 await go(p,'market');await hit(p,'marketCategory','ingredients');await hit(p,'ingredientMode','pm');
 await name(p,/買 24 份宵夜食材/);
 await go(p,'shop');await until(async()=>await cmd(p,'open','pm').count()>0,()=>name(p,/等到宵夜備餐/));
 await hit(p,'open','pm');await p.waitForFunction(()=>document.querySelector('#receiptHeadline').textContent.includes('宵夜攤已收攤'));
 await menu(p,'notices');await click(p,panel(p).locator('.receiptRow').filter({hasText:'宵夜攤收攤'}).first());
 const receipt=await panel(p).textContent();A.match(receipt,/實收/);const after=await stamp(p);
 await menu(p,'time');await hit(p,'rest');await area(p);await book(p,'low');await finish(p,'low');
 console.log(JSON.stringify({route:'stall and late night',start,receipt,after,end:await stamp(p)}));
}
const cases={home:[320,firstHome],stall:[390,firstShop],claim:[1280,onlyClaim],noPolicy:[390,noPolicy],night:[390,night],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const list=process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long');
  const out=await Promise.allSettled(list.map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(17000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const t=window.setTimeout.bind(window);window.setTimeout=(f,d,...a)=>t(f,d===18?0:d,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),await panel(p).textContent());throw e;}
   finally{await p.close();}
  }));
  for(const r of out)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
