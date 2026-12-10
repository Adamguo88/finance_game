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
async function best(p){
 const before=await start(p);
 await hit(p,'wsGrowInspect');A.match(await offer(p).textContent(),/不同規格.*會被退回/);
 await hit(p,'wsGrowAccept');await choose(p);A.equal(await cash(p),16900);
 await ready(p);await menu(p,'notices');
 await panel(p).locator('.receiptRow').filter({hasText:'可以驗收'}).first().tap();
 const clock=await stamp(p);await hit(p,'planGo');await where(p,'garage').waitFor();
 A.deepEqual(await stamp(p),clock);A(await desk(p).count());
 await hit(p,'wsGrowCheck');A.equal(await cash(p),16900);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/手頭不含待收 65,200/);
 await growth(p);await payment(p);A.equal(await cash(p),82100);
 await menu(p,'plan');A.equal(await panel(p).locator('[data-task=growth-job]').count(),0);
 console.log('正確規格 / 320 touch',before,await stamp(p));
}
async function rework(p){
 const before=await start(p);await hit(p,'wsGrowAccept');await choose(p,'rent','basic');A.equal(await cash(p),22100);
 await ready(p);await hit(p,'wsGrowCheck');A.match(await q(p).textContent(),/還能補救/);
 const at=await stamp(p);await menu(p,'plan');const note=panel(p).locator('[data-task=growth-job]');
 A.match(await note.textContent(),/重作才可交付/);await click(p,note.locator('[data-key=planGo]'));
 await where(p,'garage').waitFor();A.deepEqual(await stamp(p),at);
 await hit(p,'wsGrowRework');A.equal(await cash(p),11900);await hit(p,'wsGrowCheck');
 await payment(p);A.equal(await cash(p),77100);
 console.log('盲備、重作 / 390 touch',before,await stamp(p));
}
async function miss(p){
 const before=await start(p);await hit(p,'wsGrowAccept');await choose(p,'rent','basic');await ready(p);
 const checkpoint=await stamp(p),b=named(p,/等到驗收期限/,q);
 A.match(await dialog(p,b,false),/驗收.*已付不退/);A.deepEqual(await stamp(p),checkpoint);
 await dialog(p,b);A.equal(await cash(p),22100);
 A.match(await desk(p).textContent(),/失約 1.*尚未收款 0/);
 await until(async()=>/許雅婷/.test(await offer(p).textContent()),()=>name(p,/看下週的工坊報價/,offer));
 A.match(await offer(p).textContent(),/78,000.*少 1,400/);
 console.log('漏驗收 / 1280',before,await stamp(p));
}
async function parallel(p){
 const before=await start(p);await hit(p,'wsGrowInspect');
 await hit(p,'wsGrowAccept');await choose(p,'rent','matched');
 A.match(await q(p).textContent(),/加工中/);A.equal(await cash(p),16900);
 await wage(p);A.equal(await cash(p),25900);
 await growth(p);A.match(await q(p).textContent(),/加工中/);
 await ready(p);await hit(p,'wsGrowCheck');A.equal(await cash(p),25900);
 await payment(p);A.equal(await cash(p),91100);
 console.log('加工同時完成薪班',before,await stamp(p));
}
async function ownerShort(p){
 await start(p);await booking(p);await payment(p);
 for(let i=0;i<5;i++)await wage(p);
 await growth(p);A.equal(await cash(p),111100);
 await dialog(p,cmd(p,'wsGrowBuild'));
 await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/));
 if(!(await cmd(p,'wsGrowAccept').count()))await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
 await hit(p,'wsGrowInspect');await hit(p,'wsGrowAccept');await hit(p,'wsGrowMaterial','matched');
 const before=await stamp(p),b=q(p).locator('[data-key=wsGrowStart][data-by=self]');
 A.equal(before[2],19100);A(await b.isDisabled());A.match(await b.textContent(),/33,500.*現金不足/);
 A.match(await q(p).textContent(),/實付 0/);A.deepEqual(await stamp(p),before);
 console.log('買得起設備但缺週轉',before,'required=33500 gap=14400');
}
async function owner(p){
 await start(p);await booking(p);await payment(p);
 for(let i=0;i<9;i++)await wage(p);
 await growth(p);const b=await cash(p);
 A(b>=92000,b);await dialog(p,cmd(p,'wsGrowBuild'));A.equal(await cash(p),b-92000);
 await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/));
 if(!(await cmd(p,'wsGrowAccept').count()))await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
 if(await cmd(p,'wsGrowInspect').isDisabled()){await menu(p,'time');await hit(p,'rest');await growth(p);}
 await booking(p,'auto','self');const cap=await cash(p);
 A(await p.locator('[data-growth-pay]').count());await dialog(p,cmd(p,'wsGrowExit'));
 await until(async()=>/已交割並停扣/.test(await panel(p).textContent()),()=>name(p,/等工位交割/));
 const post=await cash(p);A(post>=cap+32000,[cap,post]);A.equal(await cmd(p,'wsGrowBuild').count(),0);
 await payment(p);A.match(await desk(p).textContent(),/驗收 2 批/);console.log('自有工位與退出',b,cap,post,await stamp(p));
}
async function long(p){
 await start(p);
 let signed=0,works=0,owned=false,helpers=0;
 for(let cycle=0;cycle<82;cycle++){
  if(cycle>0)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  if(!owned&&await cash(p)>139000){
   await dialog(p,cmd(p,'wsGrowBuild'));owned=true;
  }
  let method=await cmd(p,'wsGrowExit').count()>0?cycle%3===0&&signed>=2?'helper':'self':'rent';
  if(await cmd(p,'wsGrowInspect').isDisabled()){await menu(p,'time');await hit(p,'rest');await growth(p);}
  await booking(p,'auto',method);signed++;if(method==='helper')helpers++;
  if(cycle<7&&await cash(p)<47000){await wage(p);works++;await growth(p);}
  if(cycle%10===0)console.log('checkpoint',cycle,await stamp(p),signed,works,helpers);
 }
 await payment(p);const fin=await stamp(p);A(fin[0]>=562&&fin[2]>=1060000,fin);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({start:60000,final:fin,net:fin[2]-60000,signed,works,helpers,property:0,shortRent:0,debt:0}));
}
const cases={best:[320,best],rework:[390,rework],miss:[1280,miss],owner:[1280,owner],ownerShort:[390,ownerShort],parallel:[390,parallel],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):['best','rework','miss','owner','ownerShort','parallel']).map(async id=>{
   const [width,fn]=cases[id],p=await b.newPage({viewport:{width,height:width<500?704:900},isMobile:width<500,hasTouch:width<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(14000);
   if(process.env.FAST_E2E&&id==='long')await p.addInitScript(()=>{const t=window.setTimeout.bind(window);window.setTimeout=(f,d,...a)=>t(f,d===18?0:d,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),await panel(p).textContent());throw e;}
   finally{await p.close();}
  }));
  for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
