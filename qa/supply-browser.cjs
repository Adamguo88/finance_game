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
const R=process.env.PROOF_DIR;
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
async function stockOrder(p,id='shared'){
 const proof=await stamp(p);
 await go(p,'market');A.deepEqual(await stamp(p),proof);
 await cmd(p,'supplyCheck').click();A.equal(await cash(p),21900);
 A.match(await panel(p).locator('#supply-board').textContent(),/共車會延到.*已過原先要趕的餐期/);
 const c=await cash(p);
 A.match(await confirm(p,cmd(p,'supplyReserve',id),false),id==='shared'?/先付 4,960.*9,920.*會延遲/:/先付 20,160.*備用車/);
 A.equal(await cash(p),c);await confirm(p,cmd(p,'supplyReserve',id));
 A.equal(await cash(p),id==='shared'?16940:1740);
 A.equal(await cmd(p,'supplyPick').count(),0);
 return proof;
}
async function pending(p){
 const before=await stamp(p);
 await open(p,'plan');const item=panel(p).locator('[data-task=supply]');
 A.match(await item.textContent(),/尚需 9,920.*未領不算庫存/);
 await item.locator('[data-key=planGo]').click();await at(p,'market').waitFor();A.deepEqual(await stamp(p),before);
}
async function delayed(p){
 await wait(p,/等到約定交貨/);
 A.match(await panel(p).locator('#supply-board').textContent(),/共車未按時到/);
 A.equal(await cmd(p,'supplyPick').count(),0);
}
async function marketReceipt(p,words,goBack=true){
 await open(p,'notices');
 await panel(p).locator('.receiptRow').filter({hasText:words}).first().click();
 const text=await panel(p).textContent();
 if(goBack){await cmd(p,'planGo').click();await at(p,'market').waitFor();}
 return text;
}
async function priority(p){
 await ownedSetup(p);
 const before=await stockOrder(p,'priority');
 await wait(p,/等到約定交貨/);
 A.equal(await cash(p),1740);A.match(await cmd(p,'supplyPick').textContent(),/付尾款並領貨｜0/);
 await hit(p,cmd(p,'supplyPick'));
 A.deepEqual(await clock(p),['10','16:15']);A.equal(await cash(p),1740);
 const out=await openDinner(p,false);
 A.match(out.result,/售出 24 份.*實收33,120.*已售貨成本20,160/);
 A.equal(out.cash,34860);
 console.log(JSON.stringify({route:'390px priority cash locked until dinner',before,after:await stamp(p),units:24,receiptCost:20160,net:12960,hired:false}));
}
async function swap(p){
 await ownedSetup(p);const before=await stockOrder(p);
 await pending(p);await delayed(p);
 const pre=await stamp(p);
 const report=await marketReceipt(p,/供應商延遲/);
 A.match(report,/全退、換 12 份現貨/);A.deepEqual(await stamp(p),pre);
 A.match(await confirm(p,cmd(p,'supplySwap')),/原貨不再保留/);
 A.equal(await cash(p),10980);A.equal(await cmd(p,'supplyReserve').count(),0);
 const out=await openDinner(p,true);
 A.match(out.result,/售出 12 份.*實收16,560.*已售貨成本10,920.*員工班費2,400/);
 A.equal(out.cash,25140);
 console.log(JSON.stringify({route:'320px swap when supplier delayed',before,after:await stamp(p),units:12,originalDeposit:4960,added:5960,net:3240,hired:true}));
}
async function waitAndCredit(p){
 await ownedSetup(p);const before=await stockOrder(p);
 await delayed(p);await wait(p,/等原批貨到/);await cmd(p,'supplyPick').click();
 A.deepEqual(await stamp(p),['10','20:30',7020]);
 await go(p,'shop');A.equal(await cmd(p,'open','dinner').count(),0);
 const out=await openDinner(p,true);
 A.match(out.result,/售出 24 份.*實收33,120.*已售貨成本14,880.*員工班費2,400/);A.equal(out.cash,37740);
 const nextDay=await stamp(p);
 await toPhase(p,'轉運通勤週');await go(p,'market');
 await cmd(p,'supplyCheck').click();await confirm(p,cmd(p,'supplyReserve','shared'));
 await wait(p,/等到約定交貨/);
 if(!await cmd(p,'supplyPick').count())await wait(p,/等原批貨到/);
 if(await cmd(p,'supplyPick').isEnabled())await cmd(p,'supplyPick').click();
 else throw Error('Credit fixture cannot finish second order');
 await toPhase(p,'河岸整修週');await go(p,'market');const hint=await cmd(p,'supplyReserve','priority').textContent();
 A.match(hint,/先付 4,240.*信用達標.*總額 12,720，領貨再付 8,480/);
 console.log(JSON.stringify({route:'wait to next service, then cooperative credit',before,nextDay,net:15840,later:await stamp(p),priorityDeposit:4240,priorityTail:8480}));
}
async function toPhase(p,title){
 await go(p,'hall');
 await until(async()=>new RegExp(title+'｜第').test(await p.locator('#pulse-board h3').textContent()),()=>wait(p,/等到本期商情結束|等到下個公所公告|等到商圈開始/),8);
}
async function cancel(p){
 await ownedSetup(p);const before=await stockOrder(p);
 await delayed(p);A.match(await confirm(p,cmd(p,'supplyCancel'),false),/全退/);
 A.equal(await cash(p),16940);await confirm(p,cmd(p,'supplyCancel'));A.equal(await cash(p),21900);
 A.equal(await cmd(p,'supplyCancel').count(),0);A.equal(await cmd(p,'supplyReserve').count(),0);
 const notice=await marketReceipt(p,/預留貨｜已取消/);
 A.match(notice,/退 4,960.*未扣你的信用/);A.equal(await cash(p),21900);
 console.log(JSON.stringify({route:'cancel on delay / refund only once',before,after:await stamp(p),refund:4960,net:0}));
}
async function shortage(p){
 await ownedSetup(p);const before=await stockOrder(p);
 await go(p,'dealer');await confirm(p,cmd(p,'carRent','market'));
 await go(p,'shop');await cmd(p,'raise').click();A.equal(await cash(p),8240);
 await go(p,'market');await delayed(p);await wait(p,/等原批貨到/);
 A(await cmd(p,'supplyPick').isDisabled());A.equal(await cash(p),8240);
 const freeze=await stamp(p);
 const begin=await text(p);A.match(begin,/尾款 9,920.*還差 1,680/);
 await open(p,'time');
 A.match(await confirm(p,cmd(p,'rest'),false),/跳過預留貨期限.*扣 1,200/);
 A.deepEqual(await stamp(p),freeze);
 await confirm(p,cmd(p,'rest'));
 await go(p,'market');A.equal(await cmd(p,'supplyPick').count(),0);
 A.equal(await cash(p),12000);
 const lost=await marketReceipt(p,/逾期結案/);
 A.match(lost,/扣保留費 1,200.*退 3,760/);A.equal(await cash(p),12000);
 await go(p,'dealer');await until(async()=>await cmd(p,'carRentReturn').count()>0,()=>wait(p,/等到還車日/));
 A.equal(await cash(p),12000);await cmd(p,'carRentReturn').click();A.equal(await cash(p),30400);
 console.log(JSON.stringify({route:'tail shortage vs later car income',before,freeze,tail:9920,short:1680,refund:3760,lost:1200,end:await stamp(p)}));
}
async function campaign(p){
 await shortage(p);
 // Continue through the same active calendar. No property, no financing.
 // High rain stops the clock at source; a new appointment isn't processed unless clicked.
 let works=4,cycles=1,services=0,slots={night:1,commute:0,works:0,ordinary:0},cook=0,supplyPurchases=0,waits=0,last=null;
 if(process.env.ONE_OF_EACH){
  await toPhase(p,'河岸整修週');await go(p,'dealer');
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
   const forecast=await p.locator('#forecast').textContent();
   const testReady=cmd(p,'supplyCheck');
   if(await testReady.count()&&await testReady.isEnabled()&&!forecast.includes('第 '+d+' 天')&&!forecast.includes('積水')){
    await testReady.click();
    const risk=(await panel(p).locator('#supply-board').textContent()).includes('共車會延到');
    const option=cmd(p,'supplyReserve',risk?'priority':'shared');
    if(await option.count()&&await option.isEnabled()){
     await confirm(p,option);
     await until(async()=>await cmd(p,'supplyPick').count()>0,()=>wait(p,/等到約定交貨/));
     A(await cmd(p,'supplyPick').isEnabled());
     await cmd(p,'supplyPick').click();supplyPurchases++;
     await openDinner(p,true);cook++;last=d;await go(p,'dealer');
     if(!await cmd(p,'carRent','market').count()||!await cmd(p,'carRent','market').isEnabled())continue;
    }else await go(p,'dealer');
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
  if(cycles%10===0)console.log(JSON.stringify({route:'long checkpoint',cycles,works,services,slots,cook,supplyPurchases,waits,stamp:await stamp(p)}));
 }
 const end=await stamp(p);A(end[2]>=1060000&&Number(end[0])>=minDay,{end,cycles,works});
 await open(p,'ledger');A.match(await text(p),/未付 0｜待付週款 0/);
 A(slots.night&&slots.commute&&slots.works,JSON.stringify(slots));
 console.log(JSON.stringify({route:'supplier actual long',end,cashNet:end[2]-60000,works,cycles,slots,cook,supplyPurchases,services,waits,unpaid:0,borrowing:0}));
}
const scenes={priority:[390,priority],swap:[320,swap],credit:[1280,waitAndCredit],cancel:[320,cancel],shortage:[1280,shortage],long:[1280,campaign]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const names=process.argv.length>2?process.argv.slice(2):Object.keys(scenes).filter(n=>n!=='long');
  const results=await Promise.allSettled(names.map(async id=>{
   const [width,fn]=scenes[id],p=await b.newPage({viewport:{width,height:width<500?704:920},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});p.setDefaultTimeout(16500);
   try{
    if(id==='long'&&process.env.FAST_E2E)await p.addInitScript(()=>{
     const wait=window.setTimeout.bind(window);window.setTimeout=(fn,ms,...params)=>wait(fn,ms===18?0:ms,...params);
    });
    await p.goto(url);A.match(await p.locator('.boxFoot').textContent(),/離線試玩 28/);
    await fn(p);A.deepEqual(errors,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(R)await p.screenshot({path:path.join(R,id+'.png')});
    console.log('PASS '+id);
   }finally{await p.close();}
  }));
  for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
