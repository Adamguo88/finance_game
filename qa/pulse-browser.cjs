'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright'),url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action'),at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const pick=(p,re)=>panel(p).getByRole('button',{name:re}).first();
const cmd=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
const menu=(p,k)=>p.locator('button[data-menu="'+k+'"]').first();
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const clock=async p=>[(await p.locator('#dateText').textContent()).match(/\d+/)[0],await p.locator('#clock').textContent()];
const stamp=async p=>[...await clock(p),await cash(p)];
const text=p=>panel(p).textContent();
const hit=(p,b)=>p.viewportSize().width<500?b.tap():b.click();
async function open(p,k){
 const name=await p.locator('#game').getAttribute('data-menu');
 if(name!==k){if(name!=='map')await p.locator('#close').click();await menu(p,k).click();}
 await at(p,k).waitFor();
}
async function go(p,k){
 if(await at(p,k).isVisible())return;
 await open(p,'travel');await cmd(p,'travel',k).click();await at(p,k).waitFor();
}
async function until(ok,step,n=8){
 for(let i=0;i<n;i++){if(await ok())return i;await step();}
 A(await ok(),'Target not reached in '+n+' moves');
}
async function confirm(p,b,yes=true){
 const exp=p.waitForEvent('dialog'),clicked=b.click();const d=await exp;
 const t=d.message();await(yes?d.accept():d.dismiss());await clicked;return t;
}
async function wait(p,re){await pick(p,re).click();}
async function wage(p){
 await go(p,'job');await until(async()=>await cmd(p,'work').count()>0,()=>wait(p,/等下一個排班/));
 const before=await cash(p);await cmd(p,'work').click();
 for(const loc of ['job','market','shop','job']){await at(p,loc).waitFor();await cmd(p,'workTask',loc).click();}
 A.equal(await cash(p),before+9000);
}
async function vehicle(p){
 await go(p,'dealer');await cmd(p,'carRecords','a').click();await panel(p).locator('[data-key=carInspect][data-value=a][data-part=tires]').click();
 await cmd(p,'carNegotiate','a').click();await confirm(p,cmd(p,'carBuy','a'));
 await go(p,'garage');
 for(const kind of ['body','mech'])await panel(p).locator('[data-key=carCheck][data-value=a][data-kind='+kind+']').click();
 await panel(p).locator('[data-key=carRepair][data-kind=tires]').click();
}
async function begin(p){
 const before=await stamp(p);
 await go(p,'hall');await cmd(p,'pulseJoin').click();A.deepEqual(await stamp(p),before);
 A.match(await text(p),/下期 河岸夜市週/);
 await open(p,'plan');const task=panel(p).locator('[data-task=market-pulse]');
 await task.locator('[data-key=planGo]').click();await at(p,'hall').waitFor();A.deepEqual(await stamp(p),before);
 await until(async()=>/河岸夜市週｜第/.test(await p.locator('#pulse-board h3').textContent()),()=>wait(p,/等到商圈開始/));
}
async function ownedSetup(p){
 await open(p,'travel');await wait(p,/自動尋路：關/);
 for(let i=0;i<4;i++)await wage(p);
 await vehicle(p);await go(p,'shop');await cmd(p,'lease').click();
 A.equal(await cash(p),21900);await begin(p);
 A.deepEqual(await stamp(p),['10','05:00',21900]);return stamp(p);
}
async function receipt(p,pattern){
 await open(p,'notices');
 const entry=panel(p).locator('.receiptRow').filter({hasText:pattern}).first();
 await entry.click();
 const out=await text(p);return out;
}
async function openDinner(p,hired){
 await go(p,'shop');await until(async()=>await cmd(p,'open','dinner').count()>0,()=>wait(p,/等到晚餐備餐/));
 const before=await cash(p);
 if(hired){await cmd(p,'hire','dinner').click();A.equal(await cash(p),before-2400);await open(p,'time');await cmd(p,'rest').click();}
 else{
  A(await cmd(p,'hire','dinner').isDisabled());
  await cmd(p,'open','dinner').click();
  await p.locator('#receiptToast').waitFor({state:'visible',timeout:24000});
  await p.waitForFunction(()=>document.querySelector('#receiptHeadline').textContent.includes('晚餐攤'));
 }
 const result=await receipt(p,/晚餐攤收攤/);return {result,cash:await cash(p)};
}
async function self(p){
 const before=await ownedSetup(p);
 const hint=panel(p).getByRole('button',{name:/去市場看對應備貨/}).first();
 await hint.tap();await at(p,'market').waitFor();A.deepEqual(await stamp(p),before);
 const b=cmd(p,'pulseBuy','self');
 A.match(await confirm(p,b,false),/付 13,320/);A.deepEqual(await stamp(p),before);
 A.match(await confirm(p,b),/18 份/);A.equal(await cash(p),8580);A.deepEqual(await clock(p),['10','05:45']);
 A(await cmd(p,'pulseBuy','vendor').isDisabled());A.match(await cmd(p,'pulseBuy','vendor').textContent(),/今天的商圈保留批已領過/);
 await panel(p).getByRole('button',{name:/回我的攤位/}).first().tap();await at(p,'shop').waitFor();
 const out=await openDinner(p,true);
 A.match(out.result,/售出 18 份.*實收24,840.*已售貨成本13,320.*已付員工班費2,400/);
 A.equal(out.cash,31020);
 await go(p,'dealer');A(await cmd(p,'carRent','market').isEnabled());
 console.log(JSON.stringify({route:'320px own vehicle + hire dinner staff',before,after:await stamp(p),stock:13320,staff:2400,sales:24840,extraCash:9120}));
}
async function rent(p){
 const before=await ownedSetup(p);
 await hit(p,panel(p).getByRole('button',{name:/去車行比較留車或出租/}).first());await at(p,'dealer').waitFor();A.deepEqual(await stamp(p),before);
 await confirm(p,cmd(p,'carRent','market'));A.equal(await cash(p),17700);A.deepEqual(await clock(p),['10','05:20']);
 await go(p,'market');A(await cmd(p,'pulseBuy','self').isDisabled());A.match(await cmd(p,'pulseBuy','self').textContent(),/正被租走/);
 await confirm(p,cmd(p,'pulseBuy','vendor'));A.equal(await cash(p),1860);
 const out=await openDinner(p,false);
 A.match(out.result,/售出 18 份.*實收24,840.*已售貨成本15,840/);A.equal(out.cash,26700);
 await go(p,'dealer');await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/));
 A.equal(await cash(p),26700);await hit(p,cmd(p,'carRentReturn'));
 A.equal(await cash(p),45100);A.equal(await cmd(p,'carRent','market').count(),0);
 const paid=await receipt(p,/短租車款已入帳/);
 A.match(paid,/約定租金18,400.*實際入帳18,400.*交車預付4,200/);
 console.log(JSON.stringify({route:'390px venue rental + vendor + personally staff dinner',before,after:await stamp(p),stock:15840,rentCost:4200,sales:24840,rental:18400,extraCash:23200}));
}
async function nextPulse(p,title){
 await go(p,'hall');
 await until(async()=>new RegExp(title+'｜第').test(await p.locator('#pulse-board h3').textContent()),()=>wait(p,/等到本期商情結束|等到下個公所公告|等到商圈開始/),8);
}
async function rotations(p){
 await ownedSetup(p);await open(p,'time');await wait(p,/到明早/);await wait(p,/到明早/);
 await go(p,'dealer');await confirm(p,cmd(p,'carRent','market'));
 await go(p,'hall');await wait(p,/等到本期商情結束/);
 A.match(await text(p),/目前按平常客流營業/);
 await go(p,'dealer');await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/));
 const beforeReturn=await cash(p);await cmd(p,'carRentReturn').click();A.equal(await cash(p),beforeReturn+18400);
 await nextPulse(p,'轉運通勤週');
 await go(p,'market');
 A.match(await panel(p).locator('#pulse-board').textContent(),/早餐 \+2、午餐 \+3、宵夜 -2.*滷雞腿便當/);
 await go(p,'dealer');A.match(await cmd(p,'carRent','market').textContent(),/轉運站短程代步・1 天/);
 await confirm(p,cmd(p,'carRent','market'));await wait(p,/等到還車日/);await cmd(p,'carRentReturn').click();A.equal(await cmd(p,'carRent','market').count(),0);
 await nextPulse(p,'河岸整修週');
 await go(p,'market');A.match(await panel(p).locator('#pulse-board').textContent(),/午餐 -2、晚餐 -2.*麻醬乾麵/);
 A.match(await cmd(p,'pulseBuy','vendor').textContent(),/10,260/);
 await go(p,'dealer');A.match(await cmd(p,'carRent','market').textContent(),/巡檢代步・2 天/);
 await confirm(p,cmd(p,'carRent','market'));
 await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/));
 const beforeWorks=await cash(p);await cmd(p,'carRentReturn').click();A.equal(await cash(p),beforeWorks+7000);
 await nextPulse(p,'河岸夜市週');
 const s=await stamp(p);A.equal(s[0],'31');
 console.log(JSON.stringify({route:'1280px cross-cycle',signals:['夜市','通勤','整修','夜市'],end:s,initialSignedSettlementPreserved:true}));
}
async function sameDemand(p,seasonal){
 await go(p,'shop');await cmd(p,'lease').click();
 if(seasonal)await begin(p);
 else{await open(p,'time');await wait(p,/到明早/);await wait(p,/到明早/);}
 A.deepEqual(await clock(p),['3','05:00']);
 await go(p,'market');await cmd(p,'marketCategory','dinner').click();
 for(let i=0;i<3;i++)await panel(p).locator('[data-key=buyMeal][data-value=fish][data-qty="12"]').click();
 await go(p,'shop');await wait(p,/等到晚餐備餐/);await cmd(p,'hire','dinner').click();
 await open(p,'time');await cmd(p,'rest').click();
 const r=await receipt(p,/晚餐攤收攤/);
 const sell=+r.match(/售出 (\d+) 份/)[1],cashValue=await cash(p);
 A.equal(sell,seasonal?36:26);
 console.log(JSON.stringify({route:seasonal?'night fair demand same inventory':'baseline demand same inventory',sell,bought:36,gross:sell*1380,cash:cashValue,at:await stamp(p)}));
}
async function lean(p,units){
 await open(p,'travel');await wait(p,/自動尋路：關/);
 await go(p,'shop');await cmd(p,'lease').click();await begin(p);
 for(let i=0;i<4;i++)await wage(p);
 await nextPulse(p,'河岸整修週');
 await go(p,'shop');
 if(await cmd(p,'repair','shop').count())await cmd(p,'repair','shop').click();
 const before=await stamp(p);
 await go(p,'market');await cmd(p,'marketCategory','lunch').click();
 for(let i=0;i<units/12;i++)await panel(p).locator('[data-key=buyMeal][data-value=noodles][data-qty="12"]').click();
 await open(p,'plan');A.match(await panel(p).locator('[data-task=food-expiry]').textContent(),new RegExp(units+' 份將在 24 小時內'));
 const afterBuy=await stamp(p);
 await panel(p).locator('[data-task=food-expiry] [data-key=planGo]').click();await at(p,'shop').waitFor();
 A.deepEqual(await stamp(p),afterBuy);
 await go(p,'shop');await wait(p,/等到午餐備餐/);await cmd(p,'hire','noon').click();
 await open(p,'time');await cmd(p,'rest').click();
 const after=await stamp(p),r=await receipt(p,/午餐攤收攤/);
 A.match(r,/售出 10 份.*實收7,800.*已付員工班費1,800/);
 A.equal(after[2]-before[2],7800-units*490-1800);
 await open(p,'time');await wait(p,/到明早/);await cmd(p,'rest').click();
 const afterExpiry=await cash(p);A.equal(afterExpiry,after[2]);
 const report=await receipt(p,/未售熟食已報廢/);
 A.match(report,new RegExp((units-10)+' 份熟食已報廢.*'+((units-10)*490).toLocaleString('zh-TW')+'.*不會再扣第二次'));
 A.equal(await cash(p),afterExpiry);
 await open(p,'ledger');A.match(await text(p),new RegExp((units-10)+' 份熟食到期報廢'));
 console.log(JSON.stringify({route:units===12?'works lean':'works overstock',before,after,units,sold:10,expired:units-10,net:after[2]-before[2]}));
}
async function campaign(p){
 await rent(p);
 // Continue through the same active calendar. No property, no financing.
 // High rain stops the clock at source; a new appointment isn't processed unless clicked.
 let works=4,cycles=1,services=0,slots={night:1,commute:0,works:0,ordinary:0},cook=1,waits=0,last=null;
 if(process.env.ONE_OF_EACH){
  await nextPulse(p,'河岸整修週');await go(p,'dealer');
  const project=cmd(p,'carRent','market');
  A.match(await project.textContent(),/巡檢代步・2 天/);
  await confirm(p,project);cycles++;slots.works++;
  waits+=(await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/)))||0;
  await cmd(p,'carRentReturn').click();
 }
 const minDay=Number(process.env.MIN_DAY??0);
 for(let i=0;i<360&&(await cash(p)<1060000||Number((await clock(p))[0])<minDay);i++){
  await go(p,'dealer');
  const ids=['market','trade','local'];
  let choose=null;
  for(const id of ids){const k=cmd(p,'carRent',id);if(await k.count()&&await k.isEnabled()){choose=id;break;}}
  if(!choose){
   const disabled=[];
   for(const id of ids){const k=cmd(p,'carRent',id);if(await k.count())disabled.push(await k.textContent());}
   if(disabled.some(v=>v.includes('保養門檻'))&&!disabled.every(v=>v.includes('下一個客戶'))&&await cash(p)>=3900){
    await go(p,'garage');if(await cmd(p,'carRentService').isEnabled()){await cmd(p,'carRentService').click();services++;continue;}
   }
   await wage(p);works++;continue;
  }
  // A funded seller can choose curbside supply and a staff dinner on a subsequent
  // night-fair day. A fresh batch is bought only when a normal service is ahead.
  const [d,hh]=await clock(p);
  if(choose==='market'&&new RegExp('文創展備用車').test(await cmd(p,'carRent','market').textContent())&&
    Number(hh.slice(0,2))<14&&await cash(p)>64000&&last!==d&&cycles%5===0){
   await go(p,'shop');
   if(await cmd(p,'repair','shop').count()&&await cmd(p,'repair','shop').isEnabled())await cmd(p,'repair','shop').click();
   await go(p,'market');
   const cargo=cmd(p,'pulseBuy','self');
   if(await cargo.count()&&await cargo.isEnabled()){
    await confirm(p,cargo);await openDinner(p,true);cook++;last=d;await go(p,'dealer');
    if(!await cmd(p,'carRent','market').count()||!await cmd(p,'carRent','market').isEnabled())continue;
   }else await go(p,'dealer');
  }
  const label=await cmd(p,'carRent',choose).textContent();
  const part=choose==='market'?label.includes('文創')?'night':label.includes('轉運')?'commute':'works':'ordinary';
  await confirm(p,cmd(p,'carRent',choose));cycles++;slots[part]++;
  const ready=+(await text(p)).match(/可驗車 第 (\d+) 天/)[1];
  await go(p,'job');
  const next=(await text(p)).match(/等下一個排班：第 (\d+) 天/);
  if(await cmd(p,'work').count()||(next&&Number(next[1])<ready)){await wage(p);works++;}
  await go(p,'dealer');
  waits+=(await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/)))||0;
  if(await cmd(p,'carRentReturn').isDisabled()){await open(p,'time');await cmd(p,'rest').click();await go(p,'dealer');}
  await cmd(p,'carRentReturn').click();
  if(cycles%10===0)console.log(JSON.stringify({route:'long checkpoint',cycles,works,services,slots,cook,waits,stamp:await stamp(p)}));
 }
 const end=await stamp(p);A(end[2]>=1060000&&Number(end[0])>=minDay,{end,cycles,works});
 await open(p,'ledger');A.match(await text(p),/未付 0｜待付週款 0/);
 A(slots.night&&slots.commute&&slots.works,JSON.stringify(slots));
 console.log(JSON.stringify({route:'seasonal actual long',end,cashNet:end[2]-60000,works,cycles,slots,cook,services,waits,unpaid:0,borrowing:0}));
}
const cases={self:[320,self],rent:[390,rent],rot:[1280,rotations],normal:[1280,p=>sameDemand(p,false)],demand:[390,p=>sameDemand(p,true)],lean:[390,p=>lean(p,12)],over:[1280,p=>lean(p,36)],long:[1280,campaign]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const selected=process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long');
  const results=await Promise.allSettled(selected.map(async id=>{
   const [width,run]=cases[id],p=await b.newPage({viewport:{width,height:width<500?704:920},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
   p.setDefaultTimeout(18000);
   try{
    if(id==='long'&&process.env.FAST_E2E)await p.addInitScript(()=>{
     // Only skip the wall-clock pause between map hops (it never adds game
     // minutes). All DOM interactions, game clocks, prices and saves are real.
     const prior=window.setTimeout.bind(window);
     window.setTimeout=(fn,ms,...args)=>prior(fn,ms===18?0:ms,...args);
    });
    await p.goto(url);A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (22|23|24|25|26|27|28)/);A.equal(await cash(p),60000);
    await run(p);A.deepEqual(errors,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);
   }finally{await p.close();}
  }));
  for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
