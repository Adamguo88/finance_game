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
async function setupOwned(p){
 const a=await start(p);
 for(let i=0;i<3;i++){
  if(i)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  await booking(p,'auto','rent');await payment(p);
 }
 for(let i=0;i<12&&await cash(p)<178000;i++){await wage(p);await growth(p);}
 const b=await stamp(p);A(b[2]>=178000);
 await dialog(p,cmd(p,'wsGrowBuild'));
 await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/));
 const stampAt=await stamp(p);A.match(await desk(p).textContent(),/驗收 3 批/);
 return {a,b,stampAt};
}
async function next(p){
 await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
}
const book=p=>p.locator('#mgr-book'),stat=p=>p.locator('#mgr-status'),caseBox=p=>p.locator('#mgr-action');
async function manager(p){
 await go(p,'garage');if(await book(p).count())return;
 await growth(p);await hit(p,'mgrOpen');
}
async function signup(p,k){
 await manager(p);
 const before=await stamp(p);await dialog(p,cmd(p,'mgrSign',k));A.deepEqual(await stamp(p),before);
 return before;
}
async function cross(p,re,done,n=6,allowDialog=false){
 await until(done,async()=>{
  const btn=named(p,re,stat);
  if(allowDialog)await dialog(p,btn);
  else await click(p,btn);
 },n);
}
const startTerm=p=>cross(p,/到店長試營開始/,async()=>!(await named(p,/到店長試營開始/,stat).count()));
const weekCount=async p=>(await stat(p).textContent()).match(/｜個案已付/g)?.length??0;
const weekAfter=(p,n)=>cross(p,/到試營下週/,async()=>await weekCount(p)>=n,8);
const getPhase=async p=>await caseBox(p).count()?await caseBox(p).getAttribute('data-phase'):null;
async function workCase(p){
 const c=await cash(p);
 await dialog(p,cmd(p,'mgrMake'));
 A(await cash(p)<c);A.equal(await getPhase(p),'ready');
 await hit(p,'mgrCheck');
 A(!(await caseBox(p).count()));
}
async function toReady(p){
 await cross(p,/等店長或工坊完工/,async()=>await getPhase(p)==='ready'||!(await caseBox(p).count()));
}
async function endTerm(p){
 await cross(p,/等三週試營結束/,async()=>(await stat(p).getAttribute('data-phase'))==='closed',7);
 await cross(p,/等店長簿入款/,async()=>!(await named(p,/等店長簿入款/,stat).count()),7);
}
async function decisions(p){
 const val=(await stat(p).textContent()),n=val.match(/管理操作 (\d+)/),s=val.match(/完成 (\d+) 批｜店長備料 (\d+) 批｜未接 (\d+)｜失約 (\d+)/),c=val.match(/已實付 ([\d,]+)｜已入帳 ([\d,]+)/);
 return {decisions:+n[1],done:+s[1],npc:+s[2],skips:+s[3],misses:+s[4],cost:+c[1].replaceAll(',',''),earned:+c[2].replaceAll(',','')};
}
async function season(p,k){
 const before=await signup(p,k);await startTerm(p);const w1=await stamp(p);
 // Exclusive scope: inspecting the ordinary workshop does not offer a second job.
 await hit(p,'mgrBack');A(await p.locator('#mgr-active-notice').count());A(!(await cmd(p,'wsGrowAccept').count()));
 await manager(p);
 if(k==='self')await workCase(p);
 else{
  A.equal(await getPhase(p),'making');await toReady(p);A(!(await caseBox(p).count()));
 }
 await weekAfter(p,2);const w2=await stamp(p);
 if(k==='wide'){
  A.equal(await getPhase(p),'making');await toReady(p);A(!(await caseBox(p).count()));
 }else{
  A.equal(await getPhase(p),k==='lean'?'approval':'self');await workCase(p);
 }
 await weekAfter(p,3);const w3=await stamp(p);
 if(k==='wide'){
  await toReady(p);
  A.equal(await getPhase(p),'ready');await menu(p,'plan');A.match(await panel(p).textContent(),/須本人驗收/);
  const t=await stamp(p);await name(p,/前往店長簿/);await book(p).waitFor();A.deepEqual(await stamp(p),t);
  await hit(p,'mgrCheck');A(!(await caseBox(p).count()));
 }else await workCase(p);
 await endTerm(p);const end=await stamp(p),summary=await decisions(p);
 A.equal(summary.done,3);A.equal(summary.misses,0);A.equal(summary.earned,214200);
 A.equal(summary.decisions,{self:7,lean:5,wide:2}[k]);
 await hit(p,'mgrBack');A(!(await p.locator('#mgr-active-notice').count()));
 return {before,w1,w2,w3,end,summary};
}
async function comp(p,k){
 const seed=await setupOwned(p),run=await season(p,k);
 console.log(JSON.stringify({route:k,seed,run}));
}
async function reserve(p){
 const seed=await setupOwned(p);await signup(p,'wide');
 await go(p,'low');await hit(p,'lot','low');await name(p,/開建 商務辦公室/);
 await manager(p);await startTerm(p);
 const before=await stamp(p);
 A.match(await caseBox(p).textContent(),/25,000 安全金/);A.equal((await decisions(p)).cost,0);
 await hit(p,'mgrDecline');await dialog(p,cmd(p,'mgrExit'));
 A.deepEqual(await stamp(p),before);
 await hit(p,'mgrBack');await next(p);await booking(p,'auto','self');await payment(p);
 console.log(JSON.stringify({route:'reserve refuses automatic charges, exits after declining, restores ordinary income',seed,before,after:await stamp(p)}));
}
async function mistake(p){
 const seed=await setupOwned(p);const sign=await signup(p,'wide');await startTerm(p);
 await weekAfter(p,2);await weekAfter(p,3);
 const before=await stamp(p);A.equal(await getPhase(p),'making');
 const b=named(p,/到目前委託期限/,stat);
 // Trying to jump before the ready notification still warns about loss.
 const confirmText=await dialog(p,b,false);A.match(confirmText,/36,800 不退/);A.deepEqual(await stamp(p),before);
 await until(async()=>!(await caseBox(p).count()),()=>dialog(p,b),6);
 const report=await decisions(p);A.equal(report.misses,1);A.equal(report.done,2);
 const lost=await stamp(p);await endTerm(p);await hit(p,'mgrBack');await next(p);await booking(p,'auto','self');await payment(p);
 console.log(JSON.stringify({route:'crossing the deadline before notification can be declined; missing owner really loses the spend',seed,sign,before,lost,report,recovered:await stamp(p)}));
}
async function parallel(p){
 const seed=await setupOwned(p);await signup(p,'wide');
 await go(p,'shop');await hit(p,'lease');
 await go(p,'market');await hit(p,'marketCategory','ingredients');await name(p,/買 12 份早餐食材/);
 await manager(p);await startTerm(p);A.equal(await getPhase(p),'making');
 const now=await stamp(p);
 await go(p,'shop');await name(p,/請員工開 早餐攤/);
 const shifted=await stamp(p);
 await menu(p,'plan');A.match(await panel(p).textContent(),/員工正在顧攤/);
 await manager(p);await toReady(p);
 const after=await stamp(p);
 await menu(p,'notices');await name(p,/早餐攤收攤/);A.match(await panel(p).textContent(),/實收/);
 console.log(JSON.stringify({route:'employee sells breakfast while manager runs the workshop',seed,now,shifted,after}));
}
async function quitPaid(p){
 const seed=await setupOwned(p);await signup(p,'wide');await startTerm(p);await toReady(p);
 const earning=await stamp(p);A.equal((await decisions(p)).earned,0);
 await dialog(p,cmd(p,'mgrExit'));A.equal(await stat(p).getAttribute('data-phase'),'closed');A.deepEqual(await stamp(p),earning);
 await endTerm(p);const finish=await stamp(p);
 A.equal(finish[2],earning[2]+64400);A.equal((await decisions(p)).earned,64400);
 await hit(p,'mgrBack');await next(p);A(await cmd(p,'wsGrowAccept').isEnabled());
 console.log(JSON.stringify({route:'quit, keep the earned receivable once and return to a new regular week',seed,earning,finish,next:await stamp(p)}));
}
async function long(p){
 const seed=await setupOwned(p);let n=0,dec=0,done=0,auto=0,last=null;
 while(await day(p)<567||await cash(p)<1060000){
  last=await season(p,'wide');n++;
  dec+=last.summary.decisions;done+=last.summary.done;auto+=last.summary.npc;
  if(n%5===0)console.log(JSON.stringify({n,dec,done,auto,end:last.end}));
  A(n<=28,n);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'long active manager runs',seed,n,majorActions:dec,paidCases:done,staffPrepped:auto,end,net:end[2]-60000,loans:0,arrears:0,last}));
}
module.exports={url,A,panel,where,cmd,named,click,hit,cash,day,stamp,menu,go,dialog,name,until,manager,signup,startTerm,weekCount,weekAfter,getPhase,workCase,toReady,endTerm,decisions,season,setupOwned,stat,caseBox,clock,book,growth,next,booking,payment,wage};
const cases={quit:[320,quitPaid],lean:[320,p=>comp(p,'lean')],wide:[390,p=>comp(p,'wide')],self:[1280,p=>comp(p,'self')],reserve:[390,reserve],mistake:[390,mistake],parallel:[390,parallel],long:[1280,long]};
if(require.main===module)(async()=>{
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
