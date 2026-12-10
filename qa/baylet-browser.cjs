'use strict';
const path=require('node:path'),{chromium}=require('playwright');
const {url,A,panel,where,cmd,named,click,hit,cash,day,stamp,menu,go,dialog,name,until,manager,season,setupOwned,clock,growth,next,booking,payment,wage}=require('./manager-browser.cjs');
const pane=p=>p.locator('#baylet-pane');
const caseCard=p=>p.locator('#growth-order');
const plan=(p,id)=>panel(p).locator('[data-task="'+id+'"]');
const receive=p=>pane(p).textContent();
async function prepared(p){
 const seeded=await setupOwned(p),term=await season(p,'wide');
 await go(p,'shop');await hit(p,'lease');
 await go(p,'high');await hit(p,'lot','high');await name(p,/開建 出租住宅/);await name(p,/付第二期並開工/);
 await until(async()=>await cmd(p,'rent','high').count()>0,()=>name(p,/等到完工/),7);
 await name(p,/委託房仲代管/);
 await go(p,'market');await hit(p,'marketCategory','lunch');await name(p,/進 12 份 滷雞腿便當/);
 const base=await stamp(p);A.deepEqual(base,[72,'07:15',79220]);
 return {seeded,term,base};
}
async function bay(p){
 await go(p,'garage');if(await pane(p).count())return;
 if(await cmd(p,'mgrBack').count())await hit(p,'mgrBack');
 await growth(p);await hit(p,'bayletOpen');
}
async function sign(p,k){
 await bay(p);const before=await stamp(p);
 A(await cmd(p,'bayletSign',k).isEnabled());
 const m=await dialog(p,cmd(p,'bayletSign',k),false);A.match(m,/現付 6,000/);A.deepEqual(await stamp(p),before);
 await dialog(p,cmd(p,'bayletSign',k));const after=await stamp(p);
 A.deepEqual(after,[before[0],'08:00',before[2]+(k==='early'?18000:-6000)]);
 A.equal(await pane(p).getAttribute('data-state'),'occupied');
 A.equal(await panel(p).locator('[data-key=bayletSign]').count(),0);
 return {before,after};
}
async function openReturn(p){
 await bay(p);
 await until(async()=>(await pane(p).getAttribute('data-state'))==='return',()=>name(p,/等到工位可點交/),12);
 return stamp(p);
}
async function close(p,k,late=false){
 const start=await openReturn(p);
 if(late){
  const b=named(p,/等到交接截止/);
  const w=await dialog(p,b,false);A.match(w,/4,800/);A.deepEqual(await stamp(p),start);
  await until(async()=>(await pane(p).getAttribute('data-state'))==='closed',()=>dialog(p,b),10);
  A.match(await receive(p),/恢復|交回/);
 }else{
  const before=await stamp(p);await menu(p,'plan');A.match(await plan(p,'baylet-back').textContent(),/本人點交/);
  await click(p,plan(p,'baylet-back').getByRole('button'));await pane(p).waitFor();A.deepEqual(await stamp(p),before);
  await hit(p,'bayletBack');
  A.equal(await pane(p).getAttribute('data-state'),'closed');
  A.match(await receive(p),k==='early'?/實收 24,000/:/實收 30,000/);
 }
 const end=await stamp(p);if(!late)A.equal(end[2],start[2]+(k==='later'?30000:0));
 return {start,end};
}
async function finish(p,d=95){
 await until(async()=>await day(p)>=d,()=>clock(p,/到明早 05:00/),26);
 const e=await stamp(p);A.deepEqual(e.slice(0,2),[d,'05:00']);return e;
}
async function pair(p,k){
 const seed=await prepared(p),signed=await sign(p,k);
 await hit(p,'bayletLeave');A.equal(await cmd(p,'wsGrowExit').isEnabled(),false);
 await manager(p);A.equal(await cmd(p,'mgrSign','wide').count(),0);
 const restore=await close(p,k);
 const end=await finish(p);
 await bay(p);const ledger=await receive(p);A.match(ledger,k==='early'?/維護 10,800/:/維護 7,200/);
 console.log(JSON.stringify({route:k+' complete versus hold calendar',seed,signed,restore,end,ledger:ledger.match(/已付 [\d,]+｜實收 [\d,]+｜已由對方負擔維護 [\d,]+/)[0]}));
}
async function missed(p,k){
 const seed=await prepared(p),signed=await sign(p,k),restore=await close(p,k,true);
 const reg=await receive(p);A.match(reg,k==='early'?/已付 10,800｜實收 24,000/:/已付 6,000｜實收 25,200/);
 await hit(p,'bayletLeave');await growth(p);A(await cmd(p,'wsGrowExit').isEnabled());
 console.log(JSON.stringify({route:k+' firm late and restored without a replay',seed,signed,restore,reg:reg.match(/已付 [\d,]+｜實收 [\d,]+｜已由對方負擔維護 [\d,]+/)[0]}));
}
async function invest(p,k){
 const seed=await prepared(p);const signed=k==='early'?await sign(p,k):k==='later'?await sign(p,k):null;
 await go(p,'low');await hit(p,'lot','low');await name(p,/開建 商務辦公室/);const now=await stamp(p);
 const b=named(p,/付第二期並開工/);A.equal(await b.isEnabled(),k==='early');
 if(k==='early'){await click(p,b);A.match(await panel(p).textContent(),/等到完工/);}
 else A.match(await panel(p).textContent(),/36,000/);
 const finish=await stamp(p);let repair=null;
 if(k==='early'){
  await clock(p,/下場雨：第 74 天/);await go(p,'shop');repair=await stamp(p);
  A.match(await panel(p).textContent(),/積水待修：24,000/);
  A.equal(await cmd(p,'repair','shop').isEnabled(),false);
 }
 console.log(JSON.stringify({route:k+' construction decision at day 72',seed,signed,now,finish,repair}));
}
async function outside(p,letIt=true){
 const seed=await prepared(p);
 if(letIt){await sign(p,'early');await hit(p,'bayletLeave');}else await growth(p);
 await next(p);
 await hit(p,'wsGrowInspect');
 const before=await stamp(p);await hit(p,'wsGrowAccept');
 if(await cmd(p,'wsGrowMaterial','matched').count())await hit(p,'wsGrowMaterial','matched');
 A.equal(await caseCard(p).locator('[data-key=wsGrowStart][data-by=self]').count(),letIt?0:1);
 const opt=caseCard(p).locator('[data-key=wsGrowStart][data-by='+(letIt?'rent':'self')+']'),label=await opt.textContent();
 await click(p,opt);const paid=await stamp(p);A(paid[2]<before[2]);
 await until(async()=>await cmd(p,'wsGrowCheck').count()>0,()=>name(p,/等這批完工/),7);
 await hit(p,'wsGrowCheck');await payment(p);
 console.log(JSON.stringify({route:letIt?'ordinary external workshop still earns while primary workbay is rented':'same stock workshop can use own resources when kept',seed,before,paid,received:await stamp(p),label:label.split('預計')[0]}));
}
async function baseline(p){
 const seed=await prepared(p);const end=await finish(p);await growth(p);
 A(await cmd(p,'wsGrowExit').isEnabled());
 console.log(JSON.stringify({route:'keep without signing, leave options open',seed,end}));
}
async function long(p){
 const seed=await prepared(p);const signed=await sign(p,'early');
 // Cash is still shared with the other live businesses; a letting is not a new wallet.
 await name(p,/去我的攤位/);await where(p,'shop').waitFor();A.deepEqual(await stamp(p),signed.after);
 await name(p,/等到午餐備餐/);await name(p,/請員工開 午餐攤/);const staff=await stamp(p);
 await clock(p,/休息 6 小時/);await menu(p,'notices');await name(p,/午餐攤收攤/);A.match(await panel(p).textContent(),/售出 12 份/);
 const lunch=await stamp(p);
 const returned=await close(p,'early');
 await go(p,'shop');await dialog(p,cmd(p,'release'));
 const owing=await stamp(p);await go(p,'hall');await hit(p,'pay');
 const paid=await stamp(p);A.equal(paid[2],owing[2]-24000);
 const recovered=await season(p,'self');
 let n=0,r;
 while(await day(p)<567||await cash(p)<1060000){
  r=await season(p,'wide');n++;
  if(n%5===0)console.log(JSON.stringify({n,end:r.end}));
  A(n<25);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'long real let-back, staffed lunch, self-recovery and repeat through 80 weeks',seed,signed,staff,lunch,returned,owing,paid,recovered,n,end,net:end[2]-60000,loans:0,arrears:0}));
}
const cases={early:[320,p=>pair(p,'early')],later:[390,p=>pair(p,'later')],late:[390,p=>missed(p,'later')],lateEarly:[1280,p=>missed(p,'early')],outside:[390,outside],inside:[1280,p=>outside(p,false)],build1:[1280,p=>invest(p,'early')],build2:[390,p=>invest(p,'later')],unchanged:[1280,p=>invest(p,'keep')],base:[1280,baseline],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long')).map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(19000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,2000));throw e;}
   finally{await p.close();}
  }));
  for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
