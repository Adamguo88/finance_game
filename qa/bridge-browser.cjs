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
async function boot(p,insured=true,prepay=false){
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
 if(prepay){await go(p,'low');await dialog(p,cmd(p,'cwAdvance'));}
 await rain(p);
 const before=await stamp(p);A.deepEqual(before,[26,'09:00',(insured?47400:53000)+(prepay?2816:0)]);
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
const forecastPane=p=>panel(p).locator('#cash-week-main');
const current=p=>panel(p).locator('#cash-fixed');
async function openCash(p,from='ledger'){
 await menu(p,from);
 await hit(p,'cwOpen');await where(p,'cashWeek').waitFor();
}
const loan=p=>panel(p).locator('#bridge-card');
const renew=p=>panel(p).locator('#bridge-renew');
async function baseline(p,claim){
 await boot(p);await plan(p,'low');await book(p,'low');await finish(p,'low');await book(p,'shop');await finish(p,'shop');
 const pre=await stamp(p);A.deepEqual(pre,[27,'16:00',8920]);
 // Keep actual property exposure, but do not enroll a second shared incident.
 await hit(p,'recOff');await hit(p,'recBack');
 if(claim){await go(p,'cover');for(const k of ['shop','low'])await hit(p,'claim','storm:2:'+k);}
 A.deepEqual(await stamp(p),pre);return pre;
}
async function town(p){
 await go(p,'hall');if(await cmd(p,'recBack').count())await hit(p,'recBack');
}
async function take(p,ask=false){
 await town(p);
 A.match(await loan(p).textContent(),/第一個缺口 2,080.*現在拿 4,000.*應還 4,480/);
 const at=await stamp(p);
 if(ask){A.match(await dialog(p,cmd(p,'brTake'),false),/4,000.*4,480.*不算收入/);A.deepEqual(await stamp(p),at);}
 await dialog(p,cmd(p,'brTake'));
 A.equal(await cash(p),at[2]+4000);A(await cmd(p,'loan').isDisabled());A.equal(await cmd(p,'brTake').count(),0);
}
async function turnsTo(p,d){for(let i=0;i<28&&await day(p)<d;i++)await morning(p);A.equal(await day(p),d);}
async function insured(p){
 const baselineAt=await baseline(p,true);
 await menu(p,'plan');await hit(p,'cwOpen');await name(p,/去公所比較短借條件/);await where(p,'hall').waitFor();A.deepEqual(await stamp(p),baselineAt);
 A.match(await loan(p).textContent(),/暫未看到這段時間有缺口/);
 if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,'bridge-before.png')});
 await take(p,true);
 await turnsTo(p,32);for(let i=0;i<6;i++)await clockHour(p);
 const beforeRefund=await stamp(p);A.deepEqual(beforeRefund,[32,'11:00',1920]);
 await turnsTo(p,34);for(let i=0;i<11;i++)await clockHour(p);
 const paid=await stamp(p);A.deepEqual(paid,[34,'16:00',35440]);
 await town(p);await dialog(p,cmd(p,'brPay'));A.equal(await cash(p),30960);
 await turnsTo(p,36);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 await menu(p,'notices');A.match(await panel(p).textContent(),/週轉已清償.*實際付 4,480/);
 console.log(JSON.stringify({route:'scheduled claim repays',baselineAt,beforeRefund,paid,finishedCash:30960,calendar:await stamp(p)}));
}
async function roll(p,n,cost){
 await town(p);const before=await stamp(p);
 A.match(await renew(p).textContent(),new RegExp('新總額 '+n));
 A.match(await dialog(p,cmd(p,'brRenew'),false),new RegExp('口袋只多 2,000.*'+cost));
 A.deepEqual(await stamp(p),before);await dialog(p,cmd(p,'brRenew'));
 A.equal(await cash(p),before[2]+2000);
 return [before,await stamp(p)];
}
async function structural(p){
 const baselineAt=await baseline(p,false);await town(p);
 A.match(await loan(p).textContent(),/會差/);
 await take(p);
 await turnsTo(p,34);
 const first=await roll(p,'7,452','972');
 await turnsTo(p,41);
 const second=await roll(p,'11,154','1,702');
 A.equal(await cmd(p,'brRenew').count(),0);
 A.match(await loan(p).textContent(),/累積費用 3,154/);
 await until(async()=>!await named(p,/等到短借到期/).count(),()=>name(p,/等到短借到期/),6);
 const at=await stamp(p);A.deepEqual(at,[49,'16:00',0]);
 A.match(await loan(p).textContent(),/應還 11,154.*實際付 0.*轉入帳本未付/);
 await menu(p,'ledger');const t=await panel(p).textContent();A.match(t,/未付 20,194｜待付週款 0/);
 await town(p);A(await cmd(p,'loan').isDisabled());A.equal(await cmd(p,'brTake').count(),0);
 for(let i=0;i<4;i++)await salary(p);
 await town(p);await hit(p,'pay');await menu(p,'ledger');
 A.match(await panel(p).textContent(),/未付 3,194｜待付週款 0/);
 await salary(p);await town(p);await hit(p,'pay');
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'roll and recover',baselineAt,first,second,at,unpaid:20194,loanLandedInDue:11154,fees:3154,restored:await stamp(p)}));
}
async function noRoll(p){
 const base=await baseline(p,false);await take(p);
 await until(async()=>!await named(p,/等到短借到期/).count(),()=>name(p,/等到短借到期/),6);
 const paid=await stamp(p);A.deepEqual(paid,[35,'16:00',960]);
 await morning(p);const after=await stamp(p);A.deepEqual(after,[36,'05:00',0]);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 7,040｜待付週款 0/);
 console.log(JSON.stringify({route:'no renewal but fixed outgoings persist',base,paid,after,unpaid:7040}));
}
async function avoid(p){
 const start=await baseline(p,false);
 await go(p,'shop');await dialog(p,cmd(p,'release'));A.deepEqual(await stamp(p),start);
 await town(p);A.equal(await cmd(p,'brTake').count(),0);
 await turnsTo(p,32);for(let i=0;i<6;i++)await clockHour(p);
 const safe=await stamp(p);A.deepEqual(safe,[32,'11:00',920]);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A.doesNotMatch(await panel(p).textContent(),/短期週轉.*拿到/);
 console.log(JSON.stringify({route:'avoid borrowing by shrinking rent',start,safe}));
}
async function early(p){
 const baselineAt=await baseline(p,true);await take(p);
 await salary(p);const before=await stamp(p);
 await town(p);A.match(await dialog(p,cmd(p,'brPay'),false),/繳清 4,480/);
 A.deepEqual(await stamp(p),before);await dialog(p,cmd(p,'brPay'));
 A.equal(await cash(p),before[2]-4480);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 await town(p);A.equal(await cmd(p,'brRenew').count(),0);
 A.match(await loan(p).textContent(),/沒有重複扣款/);
 console.log(JSON.stringify({route:'optional early payoff with wages',baselineAt,before,after:await stamp(p)}));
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
 await insured(p);
 await go(p,'shop');await dialog(p,cmd(p,'release'));
 await go(p,'low');await dialog(p,cmd(p,'stopRent','low'));await dialog(p,cmd(p,'sell','low'));
 await until(async()=>!(await named(p,/等到整棟交割/).count()),()=>name(p,/等到整棟交割/));
 const sale=await stamp(p);console.log(JSON.stringify({phase:'after loan payoff and real sale',sale}));
 await setupWorkshop(p);let complete=0,own=false;
 while(await day(p)<563||await cash(p)<1060000){
  A(complete<95,complete);
  if(complete>0)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  if(!own&&await cash(p)>145000){await dialog(p,cmd(p,'wsGrowBuild'));own=true;}
  await doJob(p,await cmd(p,'wsGrowExit').count()>0?'self':'rent');complete++;
  if(complete%10===0)console.log(JSON.stringify({checkpoint:complete,at:await stamp(p)}));
 }
 const end=await stamp(p);await menu(p,'ledger');
 A.match(await panel(p).textContent(),/曾轉未付 0.*未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'bridge paid long',end,net:end[2]-60000,complete,sale,workShifts:8,borrowing:4000,repayed:4480,debt:0,vehicleHire:0}));
}
const cases={claim:[320,insured],roll:[1280,structural],avoid:[390,avoid],early:[390,early],noRoll:[390,noRoll],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const list=process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long');
  const out=await Promise.allSettled(list.map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(16000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const t=window.setTimeout.bind(window);window.setTimeout=(f,d,...a)=>t(f,d===18?0:d,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),await panel(p).textContent());throw e;}
   finally{await p.close();}
  }));
  for(const r of out)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
