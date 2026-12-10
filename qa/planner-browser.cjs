'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const cmd=(p,k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]');
const read=p=>Promise.all(['#dateText','#clock','#balance'].map(id=>p.locator(id).textContent()));
const item=(p,id)=>p.locator('#action [data-task="'+id+'"]');
const board=p=>p.locator('#action[data-at=plan]');
const place=(p,k)=>p.locator('#action[data-at="'+k+'"]');
async function open(p,k){
 if(await p.locator('#game').getAttribute('data-menu')!==k)await menu(p,k).click();
}
async function reach(p,k){
 await open(p,'travel');await cmd(p,'travel',k).click();await place(p,k).waitFor();
}
async function locate(p,id,dest){
 const before=await read(p);
 await item(p,id).locator('[data-key=planGo]').click();
 await place(p,dest).waitFor();
 A.deepEqual(await read(p),before);
}
async function setFood(p,k){
 await open(p,'plan');
 if(!await p.locator('details.planMealToggles').evaluate(x=>x.open))await p.locator('details.planMealToggles summary').click();
 if(await cmd(p,'planTrack',k).getAttribute('aria-pressed')!=='true')await cmd(p,'planTrack',k).click();
}
function watch(p){
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 p.setDefaultTimeout(17000);return errors;
}
const labels={am:['早餐',/買 12 份早餐食材/],noon:['午餐',/進 12 份 滷雞腿便當/],dinner:['晚餐',/進 12 份 滷肉飯套餐/],pm:['宵夜',/買 12 份宵夜食材/]};
async function meals(b,k,width){
 const p=await b.newPage({viewport:{width,height:width<500?670:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);await setFood(p,k);await board(p).waitFor();
 const id='food:'+k,[meal,buy]=labels[k];
 A.match(await item(p,id).textContent(),new RegExp(meal+'.*先看攤位'));
 A.doesNotMatch(await board(p).textContent(),/NaN/);
 await locate(p,id,'shop');await cmd(p,'lease').click();
 await open(p,'plan');A.match(await item(p,id).textContent(),new RegExp(meal+'.*先補貨'));
 await locate(p,id,'market');
 A(await place(p,'market').getByRole('button',{name:buy}).first().isEnabled());
 const c0=await read(p);
 await place(p,'market').getByRole('button',{name:buy}).first().click();
 const c1=await read(p);
 A.notEqual(c0[2],c1[2]);
 await place(p,'market').getByRole('button',{name:/去我的攤位/}).click();
 await place(p,'shop').waitFor();A.deepEqual(await read(p),c1);
 await place(p,'shop').getByRole('button',{name:/回批發市場/}).click();
 await place(p,'market').waitFor();A.deepEqual(await read(p),c1);
 await open(p,'plan');
 if(!((await item(p,id).textContent()).includes('可以準備開攤'))){
  await locate(p,id,'shop');await place(p,'shop').getByRole('button',{name:new RegExp('等到'+meal+'備餐')}).click();
  await open(p,'plan');
 }
 A.match(await item(p,id).textContent(),/可以準備開攤/);
 await locate(p,id,'shop');await cmd(p,'hire',k).click();
 await open(p,'plan');A.match(await item(p,id).textContent(),/員工正在顧攤/);
 await open(p,'time');await cmd(p,'rest').click();
 await open(p,'plan');A.doesNotMatch(await item(p,id).textContent(),/可以準備開攤|員工正在/);
 if(!await p.locator('details.planMealToggles').evaluate(x=>x.open))await p.locator('details.planMealToggles summary').click();
 const c2=await read(p);await cmd(p,'planTrack',k).click();A.deepEqual(await read(p),c2);
 A.equal(await item(p,id).count(),0);
 await open(p,'notices');
 A(await cmd(p,'noticeRead').count()>0);
 await cmd(p,'planOpen').click();await board(p).waitFor();
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));A.deepEqual(errors,[]);
 console.log(JSON.stringify({meal,width,afterStock:c1,afterShift:c2,quickTripsBothWays:true,receiptPreserved:true}));
 await p.close();
}
async function workAndFinance(b){
 const p=await b.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);
 await open(p,'plan');A.match(await item(p,'job-next').textContent(),/05:30/);
 await locate(p,'job-next','job');await place(p,'job').getByRole('button',{name:/等下一個排班/}).click();
 await cmd(p,'work').click();
 for(const k of ['job','market','shop','job']){
  await open(p,'plan');
  A(await item(p,'job').locator('[data-key=planGo]').isEnabled());
  if(k!=='shop')A(await board(p).getByRole('button',{name:'去我的攤位'}).isDisabled());
  await locate(p,'job',k);await cmd(p,'workTask',k).click();
 }
 A.equal((await read(p))[2],'69,000');
 await reach(p,'hall');await cmd(p,'loan').click();
 await open(p,'plan');await p.locator('.planDates summary').click();
 A.match(await item(p,'bill:loan').textContent(),/週款 3,500/);
 A.match(await item(p,'bill:living').textContent(),/生活費 8,000/);
 await locate(p,'bill:loan','hall');
 A.equal((await read(p))[2],'87,000');
 await reach(p,'garage');await cmd(p,'wsOpen').click();
 p.once('dialog',d=>d.accept());await cmd(p,'wsSign','broker').click();await cmd(p,'wsAccept','referral').click();
 await open(p,'plan');A.match(await item(p,'workshop:referral').textContent(),/先備料/);
 await locate(p,'workshop:referral','garage');await cmd(p,'wsParts','referral').click();await cmd(p,'wsWork','referral').click();
 await open(p,'plan');await p.locator('.planDates summary').click();
 A.match(await board(p).textContent(),/修車廠｜預計完工/);
 A.deepEqual(errors,[]);console.log('PASS real planner: four bakery steps, existing debt schedule, garage materials and scheduled external repair.');
 await p.close();
}
async function urgentDebt(b){
 const p=await b.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);
 await reach(p,'garage');await cmd(p,'wsOpen').click();
 p.once('dialog',d=>d.accept());await cmd(p,'wsSign','sole').click();
 A.equal((await read(p))[2],'2,000');
 for(let i=0;i<6;i++){await open(p,'time');await place(p,'time').getByRole('button',{name:/到明早/}).click();}
 await open(p,'plan');
 A.match(await item(p,'bill:living').textContent(),/還差 6,000/);
 A.equal((await read(p))[2],'2,000');
 await locate(p,'bill:living','hall');
 await open(p,'time');await place(p,'time').getByRole('button',{name:/到明早/}).click();
 await open(p,'plan');A.match(await item(p,'overdue').textContent(),/未付 12,000/);
 await locate(p,'overdue','hall');A.equal((await read(p))[2],'0');
 A(await cmd(p,'pay').isDisabled());A(await cmd(p,'aid').isEnabled());
 A.deepEqual(errors,[]);console.log('PASS real planner: warns of 6,000 shortfall before due, then routes 12,000 overdue to the town hall without autopay.');
 await p.close();
}
async function propertyAndClaim(b){
 const p=await b.newPage({viewport:{width:390,height:760},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);
 await reach(p,'low');await cmd(p,'lot','low').tap();
 await place(p,'low').getByRole('button',{name:/開建 出租住宅/}).tap();
 await open(p,'plan');A.match(await item(p,'prop-prep:low').textContent(),/第二期尚未/);
 await locate(p,'prop-prep:low','low');await cmd(p,'build').tap();
 await open(p,'plan');A.match(await item(p,'prop-build:low').textContent(),/施工完工/);
 await locate(p,'prop-build:low','low');await place(p,'low').getByRole('button',{name:/等到完工/}).tap();
 await reach(p,'cover');await cmd(p,'cover','low').tap();
 await open(p,'time');await place(p,'time').getByRole('button',{name:/下場雨：第 8 天/}).tap();
 await open(p,'plan');
 A.match(await item(p,'prop-fix:low').textContent(),/待修 18,000/);
 const claimID=await board(p).locator('[data-task^="claim:"]').getAttribute('data-task');
 await locate(p,claimID,'cover');
 const before=await read(p);await cmd(p,'claim').tap();A.deepEqual(await read(p),before);
 await open(p,'plan');
 A.equal(await board(p).locator('[data-task^="claim:"]').count(),0);
 await p.locator('.planDates summary').tap();
 A.match(await board(p).locator('[data-task^="pending:"]').textContent(),/待收 12,000.*第 15 天/);
 A.equal((await read(p))[2],'9,200');
 A.deepEqual(errors,[]);console.log('PASS real planner: 390px construction stages, rainfall repair, explicit claim and pending 12,000 not posted.');
 await p.close();
}
async function compactHud(b){
 for(const width of [320,390,430,480]){
  const p=await b.newPage({viewport:{width,height:750},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
  const errors=watch(p);await p.goto(url);
  const clear=async()=>{
   const h=await p.locator('.hud').boundingBox(),n=await p.locator('.topMenu').boundingBox();
   A(h.x+h.width<=n.x||h.y+h.height<=n.y,'HUD overlaps nav '+width);
  };
  await clear();
  for(const k of ['am','noon','dinner','pm'])await setFood(p,k);
  A.match(await p.locator('#planBtn').getAttribute('aria-label'),/有 4 件/);A.doesNotMatch(await board(p).textContent(),/NaN/);await clear();
  await open(p,'week');await cmd(p,'weekStart','weekday').tap();await clear();
  await cmd(p,'weekContinue').tap();await open(p,'time');
  await place(p,'time').getByRole('button',{name:/等到七天結算/}).tap();await clear();
  await cmd(p,'weekReturn').tap();await clear();
  A.match(await p.locator('#planBtn').getAttribute('aria-label'),/有 4 件/);
  A.deepEqual(errors,[]);await p.close();
 }
 console.log('PASS mobile HUD: 320/390/430/480 widths, four active reminders, week round trip, no overlap.');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  if(!process.argv.includes('--edges')){
   for(const k of ['am','noon','dinner','pm'])await meals(b,k,k==='am'||k==='dinner'?320:1280);
   await workAndFinance(b);
  }
  await urgentDebt(b);await propertyAndClaim(b);await compactHud(b);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
