'use strict';
const path=require('node:path'),{chromium}=require('playwright');
const {url,A,panel,cmd,named,click,hit,cash,day,stamp,menu,go,dialog,name,until,manager,signup,startTerm,weekAfter,getPhase,toReady,endTerm,decisions,season,setupOwned,stat,clock,book}=require('./manager-browser.cjs');
const coop=p=>p.locator('#coop-book'),meet=p=>p.locator('#coop-handshake');
const locs={market:'market',community:'hall'};
async function eligible(p,stall=true) {
 const seed=await setupOwned(p);const term=await season(p,'wide');
 if(stall){await go(p,'shop');await hit(p,'lease');}
 await manager(p);await coop(p).waitFor();
 A.equal(await cmd(p,'coopChoose','community').isEnabled(),true);
 A.equal(await cmd(p,'coopChoose','market').isEnabled(),stall);
 return {seed,term,at:await stamp(p)};
}
async function choose(p,b){
 await manager(p);const before=await stamp(p);
 const cancel=await dialog(p,cmd(p,'coopChoose',b),false);
 A.match(cancel,/2,200 不退/);A.deepEqual(await stamp(p),before);
 await dialog(p,cmd(p,'coopChoose',b));const after=await stamp(p);
 A.deepEqual(after,[before[0],before[1],before[2]-2200]);A.equal(await coop(p).getAttribute('data-pending'),b);
 A.equal(await panel(p).locator('[data-key=coopChoose]').count(),0,'both leads must be closed once one is committed');
 return {before,after};
}
async function openMeet(p,b,useNotice){
 const t=await stamp(p);
 if(useNotice){
  await menu(p,'notices');await name(p,/合作點交已預約/);await name(p,/前往 /);
 }else{
  await menu(p,'plan');A.match(await panel(p).textContent(),/合作｜親自點交/);
  const status=panel(p).getByText('合作｜親自點交',{exact:true});
  await status.waitFor();await click(p,status.locator('..').getByRole('button')); // takes the same normal routing tool as the player
 }
 await p.locator('#action[data-at='+locs[b]+']').waitFor();await meet(p).waitFor();
 A.deepEqual(await stamp(p),t);
}
async function finalize(p,b,useNotice=true){
 await openMeet(p,b,useNotice);
 await until(async()=>await cmd(p,'coopClose').count()>0,()=>name(p,/等合作點交開放/),5);
 const before=await stamp(p);A.equal(before[1],'06:00');
 await dialog(p,cmd(p,'coopClose'));const after=await stamp(p);
 A.deepEqual(after,[before[0],'06:30',before[2]-(b==='market'?8600:4000)]);
 await manager(p);A.equal(await coop(p).getAttribute('data-branch'),b);A.equal(await coop(p).getAttribute('data-pending'),'');
 return {before,after};
}
async function buy(p,ready=true){
 await go(p,'market');if(!(await p.locator('#coop-breakfast').count()))await hit(p,'marketCategory','breakfast');
 if(ready)await until(async()=>await cmd(p,'coopStock').isEnabled(),()=>name(p,/等下次合作進貨/),6);
 const pre=await stamp(p);A.equal(pre[1],'05:00');
 await hit(p,'coopStock');const post=await stamp(p);
 A.deepEqual(post,[pre[0],'05:15',pre[2]-8400]);A.equal(await cmd(p,'coopStock').isEnabled(),false);
 const log=await stamp(p);
 await menu(p,'bag');await hit(p,'itemSlot','meal:commuter');A.match(await panel(p).textContent(),/通勤飯糰/);A.match(await panel(p).textContent(),/06:30–08:00/);A.deepEqual(await stamp(p),log);
 await menu(p,'plan');A.match(await panel(p).textContent(),/早餐合作｜回攤開門/);
 return {pre,post};
}
async function sell(p,after,want=12){
 const before=await stamp(p);await menu(p,'plan');
 const status=panel(p).getByText('早餐合作｜回攤開門',{exact:true});
 if(await status.count())await click(p,status.locator('..').getByRole('button'));else await go(p,'shop');
 const shop=p.locator('#action[data-at=shop]');await shop.waitFor();
 A.deepEqual(await stamp(p),before);
 await name(p,/請員工開 早餐攤/);
 const hired=await stamp(p);
 A.equal(hired[2],before[2]-2800);
 await clock(p,/休息 6 小時/);
 const closed=await stamp(p);
 await menu(p,'notices');
 const notice=named(p,/早餐攤收攤/);
 await click(p,notice);const body=await panel(p).textContent();
 A.match(body,new RegExp('售出 '+want+' 份'));A.match(body,want?/通勤飯糰 12 份/:/實收\s*0/);
 A.equal(closed[2],hired[2]+want*1050);
 return {hired,closed,profit:closed[2]-after.pre[2]};
}
async function mk(p,late=false){
 const e=await eligible(p),pick=await choose(p,'market'),done=await finalize(p,'market');
 const b=await buy(p);
 if(late){
  await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);
  A.equal((await stamp(p))[1],'08:15');
 }
 const sold=await sell(p,b,late?0:12);
 if(late){await menu(p,'bag');A.equal(await cmd(p,'itemSlot','meal:commuter').count(),0);await menu(p,'notices');await name(p,/通勤批次未售報廢/);A.match(await panel(p).textContent(),/8,400.*不是再扣一次/);}
 console.log(JSON.stringify({route:late?'market misses commuter window; food expires':'market runs reserved pickups alongside regular game',e,pick,done,b,sold}));
}
async function communityCase(p,miss=false) {
 const before=await signup(p,'wide-community');await startTerm(p);await weekAfter(p,2);const at=await stamp(p);
 const body=await p.locator('#mgr-action').textContent();
 A.match(body,/急件備用泵/);A.match(body,/09:30/);A.match(body,/80,200/);A.equal(await getPhase(p),'making');
 await toReady(p);A.equal(await getPhase(p),'ready');const ready=await stamp(p);
 if(miss){
  const b=named(p,/到目前委託期限/,stat);
  const cancel=await dialog(p,b,false);A.match(cancel,/47,400 不退/);A.deepEqual(await stamp(p),ready);
  await until(async()=>await getPhase(p)===null,()=>dialog(p,b),7);
  A.equal((await decisions(p)).misses,1);
  A.equal((await stamp(p))[2],ready[2]);
 }else{
  await menu(p,'plan');A.match(await panel(p).textContent(),/急件備用泵/);A.match(await panel(p).textContent(),/須本人驗收/);
  await name(p,/前往店長簿/);await book(p).waitFor();A.deepEqual(await stamp(p),ready);
  await hit(p,'mgrCheck');const checked=await stamp(p);A.equal(checked[2],ready[2]);A.equal(await getPhase(p),null);
  const paid0=(await decisions(p)).earned;
  await until(async()=>((await decisions(p)).earned===paid0+80200),()=>name(p,/等店長簿入款/,stat),6);
  const received=await stamp(p);A.equal(received[0],checked[0]+1);A.equal(received[2],checked[2]+80200);
  return {before,at,ready,checked,received};
 }
 return {before,at,ready,lost:await stamp(p)};
}
async function closeCommunity(p){
 await weekAfter(p,3);await toReady(p);await hit(p,'mgrCheck');await endTerm(p);
}
async function cm(p,miss=false) {
 const e=await eligible(p),pick=await choose(p,'community'),done=await finalize(p,'community');
 const c=await communityCase(p,miss);await closeCommunity(p);
 const end=await stamp(p),r=await decisions(p);
 A.equal(r.earned,miss?135600:215800);A.equal(r.cost,117200);
 await manager(p);A(await cmd(p,'mgrSign','wide').isEnabled());
 console.log(JSON.stringify({route:miss?'owner misses community deadline, then recovers through car acceptance':'community payment measured, not granted at signature',e,pick,done,c,end,r}));
}
async function none(p){
 const e=await eligible(p),pick=await choose(p,'community');
 const time=await stamp(p);
 await clock(p,/休息 6 小時/);
 await clock(p,/到明早 05:00/);
 await clock(p,/過 1 小時/);
 const start=await stamp(p);
 A.equal(start[1],'06:00');
 await menu(p,'time');const loss=await dialog(p,named(p,/休息 6 小時/),false);
 A.match(loss,/2,200 不退/);A.deepEqual(await stamp(p),start);
 await dialog(p,named(p,/休息 6 小時/));
 const fail=await stamp(p);A.equal(fail[2],time[2]);
 await manager(p);A.equal(await coop(p).getAttribute('data-branch'),'');A.equal(await coop(p).getAttribute('data-pending'),'');
 A.equal(await panel(p).locator('[data-key=coopChoose]').count(),0);
 const recovered=await season(p,'wide');A.equal(recovered.summary.done,3);
 await manager(p);A(await cmd(p,'coopChoose','community').isEnabled(),'new full term allows retry');
 console.log(JSON.stringify({route:'missed handshake, 2,200 lost, ordinary work and renewed invitation',e,pick,start,fail,recovered}));
}
async function baseline(p){
 const e=await eligible(p);
 A.equal(await panel(p).locator('[data-key=mgrSign][data-value=wide-community]').count(),0);
 const ordinary=await signup(p,'wide');await startTerm(p);await weekAfter(p,2);
 await toReady(p);const auto=await stamp(p),paid0=(await decisions(p)).earned;
 A.equal(await getPhase(p),null);
 await until(async()=>((await decisions(p)).earned===paid0+78600),()=>name(p,/等店長簿入款/,stat),6);
 const received=await stamp(p);A.equal(received[0],auto[0]+5);A.equal(received[2],auto[2]+78600-3600,'the original workbay maintenance is paid during the 5-day interval');
 await closeCommunity(p);
 console.log(JSON.stringify({route:'continue without paying for either partnership',e,ordinary,auto,received,end:await stamp(p),r:await decisions(p)}));
}
async function expansion(p,early){
 const e=await eligible(p);
 let c;
 if(early){
  await choose(p,'community');await finalize(p,'community');c=await communityCase(p);
 }else{
  await signup(p,'wide');await startTerm(p);await weekAfter(p,2);await toReady(p);
  await clock(p,/到明早 05:00/);
  for(let i=0;i<4;i++)await clock(p,/過 1 小時/);
 }
 await go(p,'high');const sameDay=await stamp(p);A.equal(sameDay[0],87);
 await hit(p,'lot','high');await name(p,/開建 出租公寓大樓/);
 const pre=await stamp(p),tail=named(p,/付第二期並開工/);
 A.equal(await tail.isEnabled(),early);
 if(early){await click(p,tail);A.match(await panel(p).textContent(),/等到完工/);}
 else {A.equal(pre[2],22500);A.match(await panel(p).textContent(),/68,000/);}
 console.log(JSON.stringify({route:early?'early money actually commissions a tower':'ordinary receivable cannot pay the tower on day 87',sameDay,pre,end:await stamp(p)}));
}
async function long(p){
 const e=await eligible(p);
 await choose(p,'market');await finalize(p,'market');
 const breakfast=[];
 for(let i=0;i<2;i++){
  const b=await buy(p);breakfast.push(await sell(p,b));
 }
 await go(p,'shop');A.match(await panel(p).textContent(),/積水待修：24,000/);
 const beforeExit=await stamp(p);
 await dialog(p,cmd(p,'release'));A.deepEqual(await stamp(p),beforeExit);
 await go(p,'hall');A(await cmd(p,'pay').isEnabled(),'retiring damaged stalls cannot erase their arrears');await hit(p,'pay');
 const settled=await stamp(p);A.equal(settled[2],beforeExit[2]-24000);
 // One gated clean term before switching; active authorization remains valid for the 28-day minimum.
 await manager(p);
 const early=await season(p,'wide');await manager(p);
 A.equal(await cmd(p,'coopChoose','community').count(),0);
 const allowed=await season(p,'wide');await manager(p);
 A(await cmd(p,'coopChoose','community').isEnabled());
 await choose(p,'community');await finalize(p,'community');
 await go(p,'market');if(await cmd(p,'marketCategory','breakfast').count())await hit(p,'marketCategory','breakfast');
 A.equal(await p.locator('#coop-breakfast').count(),0);
 const part=await communityCase(p);await closeCommunity(p);
 const pivot=await stamp(p);
 let n=0;
 while(await day(p)<567||await cash(p)<1060000){
  const r=await season(p,'wide');n++;
  if(n%5===0)console.log(JSON.stringify({remainingOrdinaryTerms:n,end:r.end}));
  A(n<32);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'long run through two partnerships and 80 weeks',e,breakfast,beforeExit,settled,early,allowed,part,pivot,remainingOrdinaryTerms:n,end,net:end[2]-60000,loans:0,arrears:0}));
}
const cases={market:[320,p=>mk(p)],late:[390,p=>mk(p,true)],community:[390,p=>cm(p)],miss:[1280,p=>cm(p,true)],none:[390,none],base:[1280,baseline],grow:[390,p=>expansion(p,true)],blocked:[390,p=>expansion(p,false)],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long')).map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(16000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),await panel(p).textContent());throw e;}
   finally{await p.close();}
  }));
  for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
