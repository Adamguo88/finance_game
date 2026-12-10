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
async function clock(p,re){
 await menu(p,'time');await name(p,re);
}
async function next(p){
 await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
}
const book=p=>p.locator('#auction-board'),phase=p=>p.locator('#auction-status'),site=p=>p.locator('#auction-site');
async function board(p){
 await go(p,'hall');
 if(!await book(p).count())await hit(p,'aucOpen');
}
async function seed(p){
 const from=await start(p);
 for(let i=0;i<4;i++){
  if(i)await next(p);
  await booking(p,'auto','rent');await payment(p);
 }
 while(await day(p)<49||await cash(p)<140000){await wage(p);await growth(p);}
 const now=await stamp(p);A(now[0]>=49&&now[2]>=140000);
 await board(p);return {from,now};
}
async function read(p){
 await hit(p,'aucRead');
 await phase(p).locator('[data-key=wait]').first().waitFor();
}
async function inspect(p,k){
 const row=p.locator('[data-auction-lot='+k+']');
 const t=await stamp(p);
 await click(p,row.locator('[data-key=planGo]'));await where(p,k).waitFor();
 A.deepEqual(await stamp(p),t,'walking does not pay or pass time');
 await hit(p,'aucLook');const looked=await stamp(p);
 A.equal(looked[2],t[2]);A.notEqual(looked[1],t[1]);
 await name(p,/回公所看標書/);await book(p).waitFor();
}
async function bid(p,k,amount){
 await read(p);await inspect(p,k);
 const before=await stamp(p);A.match(await dialog(p,cmd(p,'aucBid',String(amount))),/不能撤回/);
 const after=await stamp(p);A.equal(after[2],before[2]-amount/5);
 A(!(await cmd(p,'aucPay').count()));
 await until(async()=>(await phase(p).getAttribute('data-phase'))!=='bid',()=>name(p,/等到店面開標/,phase),6);
 return {before,after,result:await stamp(p)};
}
async function settle(p,k,amount){
 const b=await bid(p,k,amount);A.equal(await phase(p).getAttribute('data-phase'),'won');
 await menu(p,'plan');A.match(await panel(p).textContent(),/繳尾款|不會自動借款/);
 if(process.env.PROOF_DIR&&p.viewportSize().width<500)await p.screenshot({path:path.join(process.env.PROOF_DIR,'pay-shortcut.png')});
 await name(p,/前往標售公所/);await book(p).waitFor();
 const cashBefore=await cash(p);await dialog(p,cmd(p,'aucPay'));
 A.equal(await cash(p),cashBefore-amount*.8);
 const paid=await stamp(p);await go(p,k);
 A.equal(await site(p).getAttribute('data-phase'),'settled');
 A(await cmd(p,'aucKeys').isDisabled());A(!(await cmd(p,'lot',k).count()));
 await until(async()=>!(await cmd(p,'aucKeys').isDisabled()),()=>name(p,/到商辦可點交日/),6);
 const atKeys=await stamp(p);
 await hit(p,'aucKeys');return {bid:b,paid,atKeys,possessed:await stamp(p)};
}
async function getBuyer(p,k,fast=false){
 const pre=await seed(p),amount=k==='low'?48000:90000,deal=await settle(p,k,amount);
 if(k==='low'){
  A.equal(await site(p).getAttribute('data-phase'),'vacant');A(!(await cmd(p,'rent').count()));
  const before=await cash(p);const plan=fast?'fast':'standard';
  await dialog(p,cmd(p,'aucFit',plan));A.equal(await cash(p),before-(fast?36500:26000));
  await until(async()=>!(await site(p).count()),()=>name(p,/等商辦整備完工/),6);
 }
 A.match(await panel(p).textContent(),/商務辦公室 Lv.1.*已完工/s);
 A(await cmd(p,'sell',k).isDisabled());
 A.match(await panel(p).textContent(),/標售持有條件/);
 const usable=await stamp(p);
 return {pre,deal,usable,k,baseCost:amount+(k==='low'?(fast?36500:26000):0)};
}
async function keys(p,k,fast=false){
 const r=await getBuyer(p,k,fast);
 if(k==='low'){
  await go(p,'cover');await hit(p,'cover','low');A.equal(await cash(p),r.usable[2]-2800);
  await go(p,k);
 }
 const preLease=await stamp(p);
 await name(p,/委託房仲代管/);
 A.deepEqual(await stamp(p),preLease,'no rent on signing');
 let rentWeeks=0,received=0,repairedAt=null,pending=0;
 for(let i=0;i<42&&await day(p)<75;i++){
  await go(p,k);
  if(k==='low'&&await cmd(p,'repair',k).count()){
   const c=await cash(p);await hit(p,'repair',k);A.equal(await cash(p),c-28000);
   repairedAt=await stamp(p);
   await go(p,'cover');await name(p,/提出 20,000 理賠/);pending=20000;A.equal(await cash(p),repairedAt[2]);
   await go(p,k);
  }
  const before=await stamp(p);
  const rent=named(p,/等到下筆租金/);
  if(await rent.count()&&Number((await rent.textContent()).match(/第 (\d+) 天/)?.[1])<75){
   await click(p,rent);
   const after=await stamp(p);
   if(after[2]>before[2]){rentWeeks++;received+=8800;}
  }else await clock(p,/到明早 05:00/);
 }
 A.equal(await day(p),75);
 A(repairedAt!==null||k==='high');
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 const ledger=await panel(p).textContent();
 rentWeeks=(ledger.match(/租金 8,800/g)||[]).length;received=8800*rentWeeks;
 if(k==='low')A.equal(rentWeeks,fast?2:1);else A.equal(rentWeeks,3);
 console.log(JSON.stringify({route:k+(fast?' fast':' standard')+' with real rent, equal cutoff',...r,rentWeeks,received,repairedAt,pending,final:await stamp(p)}));
}
async function loss(p){
 const seedAt=await seed(p),d=await bid(p,'low',44000);A.equal(await phase(p).getAttribute('data-phase'),'outbid');
 A.match(await phase(p).textContent(),/對方 44,000/);
 const old=await cash(p);await until(async()=>(await phase(p).getAttribute('data-phase'))==='returned',()=>name(p,/等標售退保證款/,phase),5);
 A.equal(await cash(p),old+8800);
 await menu(p,'notices');await name(p,/標售保證款已實退/);
 A.match(await panel(p).textContent(),/自己的錢，不是收入/);
 console.log(JSON.stringify({route:'same bid loses, exactly one refund',seedAt,d,final:await stamp(p)}));
}
async function noPay(p){
 const pre=await seed(p),d=await bid(p,'high',90000);A.equal(await phase(p).getAttribute('data-phase'),'won');
 await go(p,'low');await hit(p,'lot','low');await name(p,/開建 出租公寓大樓/);await hit(p,'build');
 await board(p);const before=await stamp(p);A(before[2]<72000);A(await cmd(p,'aucPay').isDisabled());
 const b=named(p,/等到標售尾款截止/,phase);A.match(await dialog(p,b,false),/18,000.*沒收/);A.deepEqual(await stamp(p),before);
 await dialog(p,b);
 if(await phase(p).getAttribute('data-phase')==='won')await dialog(p,b);
 A.equal(await phase(p).getAttribute('data-phase'),'missed');
 A.match(await phase(p).textContent(),/沒有交屋，也不再欠尾款/);
 await menu(p,'notices');await name(p,/標售尾款剩一天/);A.match(await panel(p).textContent(),/不繳將沒收保證款/);
 const missed=await stamp(p);await go(p,'high');A(await cmd(p,'lot','high').isEnabled());
 await growth(p);await next(p);await booking(p,'auto','rent');await payment(p);
 console.log(JSON.stringify({route:'spent elsewhere, missed closing, recovered with a job',pre,d,before,missed,recovered:await stamp(p)}));
}
async function skip(p){
 const pre=await seed(p);await read(p);const before=await stamp(p);await hit(p,'aucSkip');
 A.equal(await phase(p).getAttribute('data-phase'),'skipped');A.deepEqual(await stamp(p),before);
 A(!await cmd(p,'aucPay').count());await go(p,'low');A(await cmd(p,'lot','low').isEnabled());
 console.log(JSON.stringify({route:'skip keeps cash and normal lot choice',pre,before,last:await stamp(p)}));
}
async function reopen(p){
 const pre=await seed(p);await read(p);const b=await stamp(p);
 await until(async()=>(await phase(p).getAttribute('data-phase'))==='over',()=>name(p,/等到店面開標/,phase),6);
 A.equal(await cash(p),b[2]);
 await until(async()=>await cmd(p,'aucRead').count()>0,()=>name(p,/到下一輪標售/,phase),7);
 const before=await stamp(p),next=await bid(p,'high',90000);
 A.match(await phase(p).textContent(),/第 2 輪/);
 A.equal(await phase(p).getAttribute('data-phase'),'outbid');A.match(await phase(p).textContent(),/對方 90,000/);
 await until(async()=>(await phase(p).getAttribute('data-phase'))==='returned',()=>name(p,/等標售退保證款/,phase),6);
 console.log(JSON.stringify({route:'expired unsubmitted first round, second round changes actual rival',pre,b,before,next,returned:await stamp(p)}));
}
async function long(p){
 const bought=await getBuyer(p,'high');
 await growth(p);let n=0,bayAt=null;
 while(await day(p)<567||await cash(p)<1060000){
  if(!bayAt&&await cash(p)>=158000){
   await dialog(p,cmd(p,'wsGrowBuild'));
   await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/),6);
   bayAt=await stamp(p);
  }
  await next(p);if(await cmd(p,'wsGrowInspect').isDisabled()){await clock(p,/休息 6 小時/);await growth(p);}
  await booking(p,'auto',bayAt?'self':'rent');await payment(p);n++;
  if(n%10===0)console.log(JSON.stringify({n,at:await stamp(p),bayAt}));A(n<86,n);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'municipal sale to long-run',bought,bayAt,end,net:end[2]-60000,ordinary:n,borrowed:0,debt:0}));
}
const cases={reopen:[390,reopen],loss:[320,loss],default:[390,noPay],skip:[390,skip],low:[1280,p=>keys(p,'low')],fast:[390,p=>keys(p,'low',true)],high:[1280,p=>keys(p,'high')],long:[1280,long]};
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
