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
async function workshop(p){
 await go(p,'garage');
 if(await cmd(p,'wsOpen').count())await hit(p,'wsOpen');
 if(await cmd(p,'wsGrowBack').count())await hit(p,'wsGrowBack');
}
async function growth(p){
 await go(p,'garage');if(await desk(p).count())return;
 await workshop(p);await hit(p,'wsGrowOpen');
}
async function start(p){
 await menu(p,'travel');await name(p,/自動尋路：關/);
 await workshop(p);await dialog(p,cmd(p,'wsSign','broker'));
 await hit(p,'wsAccept','referral');await hit(p,'wsParts','referral');await hit(p,'wsWork','referral');
 await name(p,/等到完工：轉介社區代修/);await name(p,/等入帳：轉介社區代修/);
 await until(async()=>await cmd(p,'wsGrowOpen').count()>0,()=>name(p,/等到兩週回顧/));
 A.equal(await cash(p),52000);
 await growth(p);const before=await stamp(p);await hit(p,'wsGrowJoin');A.deepEqual(await stamp(p),before);return before;
}
async function wage(p){
 await go(p,'job');await until(async()=>await cmd(p,'work').count()>0,()=>name(p,/等下一個排班/));
 await hit(p,'work');for(const k of ['job','market','shop','job']){await where(p,k).waitFor();await hit(p,'workTask',k);}
}
async function choose(p,types='rent',material='matched'){
 await hit(p,'wsGrowMaterial',material);
 await click(p,q(p).locator('[data-key=wsGrowStart][data-by='+types+']'));
}
async function ready(p){
 await until(async()=>await cmd(p,'wsGrowCheck').count()>0,()=>name(p,/等這批完工/,q));
}
async function payment(p){
 await until(async()=>!(await p.locator('[data-growth-pay]').count()),()=>name(p,/等這筆款入帳/),9);
}
async function booking(p,material='matched',type='rent'){
 await hit(p,'wsGrowInspect');const risk=(await offer(p).textContent()).match(/試機時會被退回|無法通過點交|分批備料能過/);
 await hit(p,'wsGrowAccept');await choose(p,type,material==='auto'?(risk?'matched':'basic'):material);
 await ready(p);await hit(p,'wsGrowCheck');
}
const crew=p=>p.locator('#crew-board'),totals=p=>p.locator('#crew-totals');
const row=(p,k)=>p.locator('[data-crew='+k+']');
const slot=(p,k,c='crewBook')=>row(p,k).locator('[data-key='+c+']');
const wday=async p=>await name(p,/到明早 05:00/);
async function clk(p,re){await menu(p,'time');await name(p,re);}
async function gotoCrew(p){
 await go(p,'shop');
 if(!(await crew(p).count()))await hit(p,'crewOpen');
}
async function hireCrew(p){
 await gotoCrew(p);await dialog(p,cmd(p,'crewSign'));
}
async function lease(p){
 await go(p,'shop');if(await cmd(p,'lease').count())await hit(p,'lease');
}
async function meal(p,mode,id,n=12){
 await go(p,'market');if(await cmd(p,'marketCategory',mode).count())await hit(p,'marketCategory',mode);
 await click(p,panel(p).locator('[data-key=buyMeal][data-value='+id+'][data-qty="'+n+'"]'));
}
async function missing(p){
 await lease(p);
 await gotoCrew(p);
 const pre=await stamp(p);A.match(await dialog(p,cmd(p,'crewSign'),false),/3,900.*七天/);A.deepEqual(await stamp(p),pre);
 await dialog(p,cmd(p,'crewSign'));A.equal(await cash(p),44100);
 await click(p,slot(p,'noon'));await click(p,slot(p,'dinner'));
 A(await slot(p,'pm').isDisabled());A.match(await slot(p,'pm').textContent(),/撞到 晚餐/);
 A(await slot(p,'am').isDisabled());A.match(await slot(p,'am').textContent(),/最多先排兩/);
 await click(p,slot(p,'dinner','crewCancel'));A(!(await slot(p,'pm').isDisabled()));
 await menu(p,'plan');const id=panel(p).locator('[data-task="crew:noon"]');
 A.match(await id.textContent(),/需補貨/);
 const b=await stamp(p);await click(p,id.locator('[data-key=planGo]'));await where(p,'market').waitFor();
 A.match(await panel(p).textContent(),/滷雞腿便當/);A.deepEqual(await stamp(p),b);
 await clk(p,/到雅雯午餐攤排班時間/);
 A.deepEqual((await stamp(p)).slice(0,2),[1,'11:15']);A.equal(await cash(p),44100);
 await menu(p,'notices');await name(p,/午餐攤未開/);
 A.match(await panel(p).textContent(),/沒有可用存貨.*未扣 700/);
 const failure=await stamp(p);await hit(p,'planGo');await where(p,'market').waitFor();A.deepEqual(await stamp(p),failure);
 await go(p,'shop');await dialog(p,cmd(p,'release'));
 await clk(p,/到本期協作結束/);await menu(p,'notices');
 A.match(await panel(p).textContent(),/協作已到期/);A.equal(await cash(p),36100); // only the real life bill
 await gotoCrew(p);A.match(await crew(p).textContent(),/沒有扣新一期/);
 console.log(JSON.stringify({route:'missed then let contract end',opening:pre,afterFailed:failure,expired:await stamp(p)}));
}
async function staffed(p){
 await lease(p);await hireCrew(p);
 await menu(p,'time');await wday(p);
 const before=await stamp(p);A.deepEqual(before,[2,'05:00',44100]);
 await clk(p,/休息 6 小時/);await meal(p,'breakfast','riceball');await gotoCrew(p);
 A.match(await row(p,'am').textContent(),/第 3 天 05:00.*12 份/);
 await click(p,slot(p,'am'));
 await menu(p,'travel');if(await named(p,/自動尋路：關/).count())await name(p,/自動尋路：關/);
 await wage(p);const wages=await stamp(p);
 A.deepEqual(wages,[3,'08:30',55550]); // 44,100 - 6,240 - 1,150 + 9,840 + 9,000
 await clk(p,/等雅雯做完早餐攤/);await gotoCrew(p);
 A.match(await totals(p).textContent(),/代班 1 班.*已付保留與工費 5,050.*已售 12 份，實收 9,840，已售成本 6,240/);
 const ended=await stamp(p);A.equal(ended[2],55550);
 await menu(p,'notices');await name(p,/早餐攤收攤/);
 A.match(await panel(p).textContent(),/售出 12 份/);
 console.log(JSON.stringify({route:'one stall and one real wage',before,wages,ended}));
}
async function night(p){
 await lease(p);await hireCrew(p);
 await go(p,'market');await hit(p,'marketCategory','ingredients');await hit(p,'ingredientMode','pm');
 await click(p,panel(p).locator('[data-key=stock]').filter({hasText:/基本.*12|12 份/}).first());
 const stock=await stamp(p);await gotoCrew(p);await click(p,slot(p,'pm'));
 await clk(p,/到雅雯宵夜攤排班時間/);
 const start=await stamp(p);A.deepEqual(start,[1,'20:30',stock[2]-1450]);
 await clk(p,/等雅雯做完宵夜攤/);
 const end=await stamp(p);A.deepEqual(end.slice(0,2),[2,'02:00']);A(end[2]>start[2]);
 await gotoCrew(p);A.match(await totals(p).textContent(),/代班 1 班/);
 A.doesNotMatch(await panel(p).textContent(),/代班 2 班/);
 console.log(JSON.stringify({route:'overnight crosses one day, one fee',stock,start,end}));
}
async function dinner(p,late=false){
 await lease(p);await hireCrew(p);await click(p,slot(p,'dinner'));
 await clk(p,/休息 6 小時/);
 if(late)await clk(p,/休息 6 小時/);
 else for(let i=0;i<5;i++)await clk(p,/過 1 小時/);
 await menu(p,'notices');await name(p,/晚餐攤快到班，還沒備貨/);
 const before=await stamp(p);
 A.equal(before[1],late?'17:00':'16:00');
 await hit(p,'planGo');await where(p,'market').waitFor();
 A.deepEqual(await stamp(p),before);
 A.match(await panel(p).textContent(),late?/來不及給前面已排的代班/:/已排雅雯代班/);
 A(await cmd(p,'buyMeal','rice').count());
 await click(p,panel(p).locator('[data-key=buyMeal][data-value=rice][data-qty="6"]'));
 if(late){
  A.deepEqual(await stamp(p),[1,'17:15',40020]);
  await menu(p,'notices');await name(p,/晚餐攤未開/);
  A.match(await panel(p).textContent(),/沒有可用存貨.*未扣 1,050/);
  await go(p,'shop');A.match(await panel(p).textContent(),/晚餐 6 份/);
 }else{
  await clk(p,/到雅雯晚餐攤排班時間/);
  A.deepEqual(await stamp(p),[1,'17:15',38970]);
  await clk(p,/等雅雯做完晚餐攤/);
  A.deepEqual(await stamp(p),[1,'20:30',45330]);
  await gotoCrew(p);A.match(await totals(p).textContent(),/已售 6 份，實收 6,360/);
 }
 console.log(JSON.stringify({route:late?'arrival at exact start misses shift':'notify and buy actual dinner',before,after:await stamp(p)}));
}
async function rainLost(p){
 await lease(p);
 for(let i=0;i<6;i++)await clk(p,/到明早 05:00/);
 await clk(p,/休息 6 小時/);await clk(p,/過 1 小時/);
 await meal(p,'lunch','bento',6);await hireCrew(p);
 await click(p,slot(p,'noon'));const pre=await stamp(p);
 A.deepEqual(pre,[7,'12:15',39960]);A.match(await row(p,'noon').textContent(),/第 8 天 11:15.*6 份/);
 await menu(p,'plan');await hit(p,'cwOpen');
 A.match(await panel(p).textContent(),/有條件的款項.*代班能營業才扣班費.*700/);
 A.doesNotMatch(await p.locator('#cash-fixed').textContent(),/代班/);
 await clk(p,/到雅雯午餐攤排班時間/);
 A.deepEqual(await stamp(p),[8,'09:00',28960]);
 await clk(p,/到雅雯午餐攤排班時間/);
 A.deepEqual(await stamp(p),[8,'11:15',28960]);
 await menu(p,'notices');await name(p,/午餐攤未開/);
 A.match(await panel(p).textContent(),/攤位仍待修.*未扣 700/);
 const after=await stamp(p);await hit(p,'planGo');await where(p,'shop').waitFor();
 A(await crew(p).count());A.deepEqual(await stamp(p),after);
 A.match(await totals(p).textContent(),/代班 0 班（未開 1）.*3,900/);
 console.log(JSON.stringify({route:'storm closes a staffed shift with usable stock',pre,after}));
}
async function nextMint(p){
 await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer),5);
}
async function takeSafe(p,by){
 if(await cmd(p,'wsGrowInspect').isDisabled()){await clk(p,/休息 6 小時/);await growth(p);}
 await booking(p,'auto',by);await payment(p);
}
async function owned(p){
 await start(p);await takeSafe(p,'rent');await nextMint(p);await takeSafe(p,'rent');await nextMint(p);await takeSafe(p,'rent');
 for(let i=0;i<9&&await cash(p)<174000;i++)await wage(p);
 await growth(p);
 const finances=await stamp(p);
 await dialog(p,cmd(p,'wsGrowBuild'));await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/));
 // Pick a clear morning that still has time to sign the actual offer.
 let usable=false;
 for(let i=0;i<6;i++){
  await growth(p);await nextMint(p);
  await clk(p,/到明早 05:00/);const [d,clock]=await stamp(p);
  if(clock!=='05:00'||(await panel(p).textContent()).includes('暴雨預報：第 '+d+' 天'))continue;
  for(let h=0;h<5;h++)await clk(p,/過 1 小時/);
  await growth(p);
  usable=(await stamp(p))[1]==='10:00'&&await cmd(p,'wsGrowInspect').count()>0&&!(await cmd(p,'wsGrowInspect').isDisabled());
  if(usable)break;
 }
 A(usable,'No clear open-offer morning');
 await lease(p);await hireCrew(p);
 await meal(p,'lunch','bento',12);
 await gotoCrew(p);await click(p,slot(p,'noon'));
 const shared=await stamp(p);
 await growth(p);await hit(p,'wsGrowInspect');
 const risk=/試機時會被退回|無法通過點交|分批備料能過/.test(await offer(p).textContent());
 await hit(p,'wsGrowAccept');await hit(p,'wsGrowMaterial',risk?'matched':'basic');
 return {finances,shared};
}
const by=(p,k)=>q(p).locator('[data-key=wsGrowStart][data-by='+k+']');
async function conflict(p,useCrew,swap=false){
 const state=await owned(p),signed=await stamp(p);
 const b=by(p,'crew');
 A(await b.isDisabled());A.match(await b.textContent(),/撞到 午餐/);
 A(!(await by(p,'self').isDisabled()));A(!(await by(p,'helper').isDisabled()));
 if(useCrew){
  const before=await stamp(p);await gotoCrew(p);await click(p,slot(p,'noon','crewCancel'));A.deepEqual(await stamp(p),before);
  await growth(p);A(!(await by(p,'crew').isDisabled()));await click(p,by(p,'crew'));
  await gotoCrew(p);A.match(await crew(p).textContent(),/目前在做：工坊/);
  const meal=slot(p,'noon');A(await meal.isDisabled());A.match(await meal.textContent(),/撞到 工坊/);
  if(swap){
   await hit(p,'crewBack');await name(p,/等到午餐備餐/);await hit(p,'open','noon');
   await until(async()=>/午餐[： :]?0 份/.test(await panel(p).textContent())&&!(await cmd(p,'stop').count()),async()=>p.waitForTimeout(750),25);
   A.deepEqual((await stamp(p)).slice(0,2),[51,'14:00']); // interacted as owner, not a second hire
   await menu(p,'notices');await name(p,/午餐攤收攤/);A.match(await panel(p).textContent(),/售出 12 份/);
  }
 }else{
  await click(p,by(p,'self'));
 }
 await growth(p);await ready(p);
 const beforeCheck=await stamp(p);
 await hit(p,'wsGrowCheck');A.equal(await cash(p),beforeCheck[2]);
 A(await p.locator('[data-growth-pay]').count()>0);
 await payment(p);
 const afterPay=await stamp(p);
 await gotoCrew(p);
 A.match(await totals(p).textContent(),useCrew?/代班 0 班.*工坊 1 批.*7,400/:/代班 1 班.*工坊 0 批.*已付保留與工費 4,600.*已售 12 份，實收 12,600/);
 console.log(JSON.stringify({route:swap?'swap roles; owner in stall, aide in bench':useCrew?'cancel meal; give bench to aide':'staff lunch; personally do bench',...state,signed,beforeCheck,afterPay,cashNet:afterPay[2]-state.shared[2]}));
}
async function voyage(p){
 await start(p);
 let signed=0,wages=0,own=false,crews=0,served=0,staffedMeals=0,overlaps=0;
 for(let cycle=0;cycle<82;cycle++){
  if(cycle>0)await nextMint(p);
  if(!own&&await cash(p)>150000){await dialog(p,cmd(p,'wsGrowBuild'));own=true;}
  let mode=await cmd(p,'wsGrowExit').count()>0?'self':'rent';
  if(mode==='self'&&cycle%12===6){
   await lease(p);
   await hireCrew(p);
   await meal(p,'lunch','bento',6);
   await gotoCrew(p);
   if(!(await slot(p,'noon').isDisabled())){await click(p,slot(p,'noon'));served++;}
   // One week runs the shop while you handle the work. In later terms try both jobs
   // only if the calendar shows enough time and the chosen meal still fits.
   await growth(p);
   if(await cmd(p,'wsGrowInspect').count()&&!(await cmd(p,'wsGrowInspect').isDisabled())){
    await hit(p,'wsGrowInspect');const r=/試機時會被退回|無法通過點交|分批備料能過/.test(await offer(p).textContent());
    await hit(p,'wsGrowAccept');await hit(p,'wsGrowMaterial',r?'matched':'basic');
    if(!(await by(p,'crew').isDisabled())){await click(p,by(p,'crew'));crews++;}else{await click(p,by(p,'self'));overlaps++;}
    await ready(p);await hit(p,'wsGrowCheck');await payment(p);signed++;
   }else{
    await nextMint(p);await takeSafe(p,mode);signed++;
   }
   await gotoCrew(p);
   if(await totals(p).count()&&/代班 1 班/.test(await totals(p).textContent()))staffedMeals++;
   await hit(p,'crewBack');
   if(await cmd(p,'repair').count()&&!(await cmd(p,'repair').isDisabled()))await hit(p,'repair');
   await dialog(p,cmd(p,'release'));
   await growth(p);
  }else{
   await takeSafe(p,mode);signed++;
  }
  if(cycle<9&&await cash(p)<47000){await wage(p);wages++;await growth(p);}
  if(cycle%10===0)console.log(JSON.stringify({checkpoint:cycle,at:await stamp(p),crews,served,overlaps}));
 }
 await payment(p);
 const end=await stamp(p);A(end[0]>560&&end[2]-60000>1000000,end);A(crews>0);A(staffedMeals>0);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'long with staffing and no loans',end,net:end[2]-60000,signed,wages,crews,bookedMeals:served,staffedMeals,overlaps,debt:0,borrowed:0}));
}
const cases={missing:[320,missing],staffed:[390,staffed],night:[1280,night],dinner:[320,p=>dinner(p)],late:[390,p=>dinner(p,true)],rain:[390,rainLost],self:[1280,p=>conflict(p,false)],crew:[390,p=>conflict(p,true)],swap:[1280,p=>conflict(p,true,true)],long:[1280,voyage]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long')).map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(18000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),await panel(p).textContent());throw e;}
   finally{await p.close();}
  }));
  for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
