'use strict';
const path=require('node:path'),{chromium}=require('playwright');
const {url,A,panel,where,cmd,named,click,hit,cash,day,stamp,menu,go,dialog,name,until,manager,season,setupOwned,clock}=require('./manager-browser.cjs');
const plan=(p,id)=>panel(p).locator('[data-task="'+id+'"]');
const details=p=>p.locator('#relay-pane');
const note=(p,label)=>panel(p).getByRole('button',{name:label}).first();
const fee=24000;
async function prepare(p){
 const seed=await setupOwned(p),term=await season(p,'wide');
 A.deepEqual(await stamp(p),[71,'05:00',147500]);
 await go(p,'shop');await hit(p,'lease');
 await go(p,'high');await hit(p,'lot','high');await name(p,/開建 出租住宅/);await name(p,/付第二期並開工/);
 await until(async()=>await details(p).count()>0,()=>name(p,/等到完工/),7);
 const choice=await stamp(p);A.deepEqual(choice,[72,'07:00',87500]);
 return {seed,term,choice};
}
async function build(p){
 const before=await stamp(p);
 const cancel=await dialog(p,cmd(p,'relayFit'),false);A.match(cancel,/18,000.*不收租/);A.deepEqual(await stamp(p),before);
 await dialog(p,cmd(p,'relayFit'));const paid=await stamp(p);
 A.equal(paid[2],before[2]-18000);A.equal(await details(p).getAttribute('data-state'),'building');
 A.equal(await cmd(p,'rent','high').count(),0);A.equal(await cmd(p,'sell','high').count(),0);
 return {before,paid};
}
async function commissioned(p){
 await until(async()=>await details(p).getAttribute('data-state')==='ready',()=>name(p,/等坡地備援完工/),6);
 const at=await stamp(p);
 A(await p.locator('#world svg text').filter({hasText:'備援店'}).count());
 A.equal(await panel(p).locator('[data-key=relayHire]').count(),0);
 return at;
}
async function storm(p,d=74){
 await clock(p,new RegExp('下場雨：第 '+d+' 天'));const t=await stamp(p);
 A.equal(t[0],d);A.equal(t[1],'09:00');return t;
}
async function buyLunch(p){
 await go(p,'market');if(await cmd(p,'marketCategory','lunch').count())await hit(p,'marketCategory','lunch');
 const before=await stamp(p);await name(p,/進 12 份 滷雞腿便當/);
 A.equal(await cash(p),before[2]-8280);
 return {before,after:await stamp(p)};
}
async function lunch(p,hill=false){
 const match=hill?/請員工開坡地午餐/:/請員工開 午餐攤/;
 const start=await stamp(p);A.equal(start[1],'11:15');
 await name(p,match);const hired=await stamp(p);A.equal(hired[2],start[2]-1800);
 await menu(p,'plan');
 const card=plan(p,'food:noon');A.match(await card.textContent(),/員工正在顧攤/);
 const before=await stamp(p);await click(p,card.getByRole('button'));await where(p,hill?'high':'shop').waitFor();A.deepEqual(await stamp(p),before);
 A.match(await panel(p).textContent(),hill?/坡地備援店｜午餐營業中/:/午餐營業中/);
 await clock(p,/休息 6 小時/);const closed=await stamp(p);A.equal(closed[1],'17:15');
 await menu(p,'notices');
 await click(p,note(p,hill?/坡地午餐攤收攤/:/午餐攤收攤/));
 const sold=Number((await panel(p).textContent()).match(/售出 (\d+) 份/)[1]);
 A(sold>0);A.equal(closed[2]-hired[2],sold*1050);
 A.match(await panel(p).textContent(),/滷雞腿便當/);
 return {start,hired,closed,sold,revenue:closed[2]-hired[2]};
}
async function compareAt79(p){
 await until(async()=>await day(p)>=79,()=>clock(p,/到明早 05:00/),8);
 await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);
 const a=await stamp(p);A.deepEqual(a.slice(0,2),[79,'07:00']);return a;
}
async function backup(p){
 const seed=await prepare(p),install=await build(p),ready=await commissioned(p),rain=await storm(p);
 await menu(p,'notices');await name(p,/河岸積水，可去坡地營業/);const t=await stamp(p);
 await name(p,/去 坡地備援店/);await where(p,'high').waitFor();A.deepEqual(await stamp(p),t);
 const stock=await buyLunch(p);const before=await stamp(p);
 await name(p,/去坡地備援店/);await where(p,'high').waitFor();A.deepEqual(await stamp(p),before);
 await name(p,/等到坡地午餐備餐/);
 await menu(p,'plan');const readyRow=plan(p,'food:noon');A.match(await readyRow.textContent(),/河岸待修，去坡地/);
 const z=await stamp(p);await click(p,readyRow.getByRole('button'));await where(p,'high').waitFor();A.deepEqual(await stamp(p),z);
 const sold=await lunch(p,true);
 await go(p,'shop');A.match(await panel(p).textContent(),/積水待修：24,000/);A(await cmd(p,'repair','shop').isEnabled());
 // The branch may move the shift, not clear the original damage.
 const matched=await compareAt79(p);
 console.log(JSON.stringify({route:'backup serves the same rainy lunch without repairing first',seed,install,ready,rain,stock,sold,matched,outstandingRepair:fee}));
}
async function repair(p,should=true,raised=false){
 const seed=await prepare(p);await name(p,/委託房仲代管/);const rented=await stamp(p);
 if(raised){await go(p,'shop');await name(p,/加高收納/);A.equal(await cash(p),rented[2]-4500);}
 const cost=raised?12000:fee;
 const rain=await storm(p);const stock=await buyLunch(p);await go(p,'shop');
 A.equal(await cmd(p,'hire','noon').count(),0);A((await panel(p).textContent()).includes('積水待修：'+cost.toLocaleString('zh-TW')));
 if(should){
  const before=await stamp(p);await name(p,/修復攤位/);const repaired=await stamp(p);
  A.deepEqual(repaired,[rain[0],'11:15',before[2]-cost]);const sold=await lunch(p,false);const matched=await compareAt79(p);
  console.log(JSON.stringify({route:raised?'rain repair with storage raised before storm':'rent home and repair on the same rainy morning',seed,rented,rain,stock,repaired,sold,matched}));
 }else{
  await menu(p,'plan');A.match(await plan(p,'food:noon').textContent(),/攤位待修/);
  await clock(p,/休息 6 小時/);const after=await stamp(p);A.equal(after[2],stock.after[2]);
  await go(p,'high');await until(async()=>!(await named(p,/等到下筆租金/).count())||await day(p)>=79,()=>name(p,/等到下筆租金/),7);
  const rentPay=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/租金|收租/);
  console.log(JSON.stringify({route:'rent home and miss the rainy service, no automatic earnings',seed,rented,rain,stock,after,rentPay}));
 }
}
async function late(p){
 const seed=await prepare(p),rain=await storm(p);await go(p,'high');const install=await build(p);
 await go(p,'market');A.equal(await named(p,/去我的攤位/).count(),1);
 await go(p,'high');A.equal(await cmd(p,'relayHire','noon').count(),0);
 const ready=await commissioned(p);A.deepEqual(ready,[76,'10:00',install.paid[2]]);
 const pre=await stamp(p);await dialog(p,cmd(p,'relayStrike'));
 const closed=await stamp(p);A.deepEqual(closed,[76,'10:30',pre[2]]);
 await name(p,/委託房仲代管/);A.match(await panel(p).textContent(),/房仲代管/);
 console.log(JSON.stringify({route:'wait for late retrofit and strike it without refund, then rent',seed,rain,install,ready,closed}));
}
async function selfWork(p){
 const seed=await prepare(p);await build(p);await commissioned(p);await storm(p);
 await buyLunch(p);await go(p,'high');await name(p,/等到坡地午餐備餐/);const pre=await stamp(p);
 await hit(p,'relayOpen','noon');A.equal(await cash(p),pre[2]);
 await p.locator('#close').click();await p.locator('#interact').click();await where(p,'high').waitFor();
 A.match(await panel(p).textContent(),/坡地備援店｜午餐營業中/);
 await name(p,/提早收攤/);const close=await stamp(p);
 A.equal(await panel(p).locator('[data-key=relayOpen][data-value=noon]').count(),0);
 console.log(JSON.stringify({route:'self-run returns to actual site after closing overlay; same lunch is not replayable',seed,pre,close}));
}
async function four(p){
 const seed=await prepare(p);await build(p);await commissioned(p);await storm(p);await clock(p,/到明早 05:00/);
 const meals=[['am','早餐','ingredients',/買 12 份早餐食材/],['noon','午餐','lunch',/進 12 份 滷雞腿便當/],['dinner','晚餐','dinner',/進 12 份 滷肉飯套餐/],['pm','宵夜','ingredients',/買 12 份宵夜食材/]];
 const out=[];
 for(const [key,label,group,food] of meals){
  await go(p,'market');if(!await panel(p).getByRole('button',{name:food}).count())await hit(p,'marketCategory',group);
  if(key==='pm')await hit(p,'ingredientMode','pm');
  await name(p,food);
  const before=await stamp(p);
  await name(p,/去坡地備援店/);await where(p,'high').waitFor();A.deepEqual(await stamp(p),before);
  await until(async()=>await cmd(p,'relayHire',key).count()>0,()=>name(p,new RegExp('等到坡地'+label+'備餐')),5);
  await hit(p,'relayHire',key);const opened=await stamp(p);
  await until(async()=>!(await p.locator('#objective').isVisible())||!(await p.locator('#objective').textContent()).includes('（坡地）'),()=>clock(p,/過 1 小時/),8);
  const closed=await stamp(p);await menu(p,'notices');await name(p,new RegExp('坡地'+label+'攤收攤'));
  const sold=Number((await panel(p).textContent()).match(/售出 (\d+) 份/)[1]);A(sold>0);
  out.push({label,opened,closed,sold});
 }
 await go(p,'shop');A.match(await panel(p).textContent(),/積水待修/);
 console.log(JSON.stringify({route:'all four real services from the same relocated map point',seed,out}));
}
async function long(p){
 const seed=await prepare(p);await build(p);await commissioned(p);
 const rain1=await storm(p);await buyLunch(p);await go(p,'high');await name(p,/等到坡地午餐備餐/);const day1=await lunch(p,true);
 // Keep the alternate location through another actual workshop term and one upkeep cycle.
 const term=await season(p,'self');
 await go(p,'high');const endOfTerm=await stamp(p);A.match(await details(p).textContent(),/維護已付 4,500/);
 const actual=await stamp(p),match=await details(p).textContent();A.match(match,/備援累計實收/);
 await dialog(p,cmd(p,'relayStrike'));const retired=await stamp(p);
 await name(p,/委託房仲代管/);
 await go(p,'shop');await dialog(p,cmd(p,'release'));const owing=await stamp(p);
 await go(p,'hall');await hit(p,'pay');const paid=await stamp(p);
 A.equal(paid[2],owing[2]-24000);
 let n=0;
 while(await day(p)<567||(await cash(p))<1060000){
  await season(p,'wide');n++;
  if(n%5===0)console.log(JSON.stringify({n,status:await stamp(p)}));
  A(n<26);
 }
 const out=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'lifecycle in 80-week from regular income and flood to a tenant, no loans',seed,rain1,day1,term,endOfTerm,actual,retired,owing,paid,n,end:out,net:out[2]-60000,loans:0,arrears:0}));
}
const cases={backup:[320,backup],repair:[390,p=>repair(p)],rent:[1280,p=>repair(p,false)],late:[390,late],raised:[390,p=>repair(p,true,true)],four:[390,four],self:[1280,selfWork],long:[1280,long]};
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
