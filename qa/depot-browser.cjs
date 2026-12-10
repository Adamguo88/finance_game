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
const dpbook=p=>p.locator('#depot-book'),dpledger=p=>p.locator('#depot-ledger'),parcel=p=>p.locator('#depot-pending'),yard=p=>p.locator('#depot-site');
const dpRow=(p,k)=>p.locator('[data-depot-order="'+k+'"]');
const kitIcon=p=>panel(p).locator('[data-key=itemSlot][data-value=depot-stock]');
async function clock(p,re){
 await menu(p,'time');await name(p,re);
}
async function board(p){
 await go(p,'garage');
 if(!(await dpbook(p).count())){await growth(p);await hit(p,'dpOpen');}
}
async function shop(p){
 await go(p,'garage');
 if(await dpbook(p).count())await hit(p,'dpBack');else await growth(p);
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
async function buy(p,how,confirmFirst=false){
 await board(p);const first=await stamp(p);
 const b=dpRow(p,how).locator('[data-key=dpOrder]');
 const cost=how==='bulk'?38400:16500;
 if(confirmFirst){A.match(await dialog(p,b,false),/才到.*點收/);A.deepEqual(await stamp(p),first);}
 await dialog(p,b);const paid=await stamp(p);A.equal(paid[2],first[2]-cost);
 A.match(await parcel(p).textContent(),/備件在途/);
 return {first,paid};
}
async function eta(p){
 await menu(p,'time');
 await until(async()=>!(await named(p,/到備件抵達/).count()),()=>name(p,/到備件抵達/),8);
}
async function useKit(p,how='stock'){
 await shop(p);await next(p);
 if(await cmd(p,'wsGrowInspect').isDisabled()){await clock(p,/休息 6 小時/);await shop(p);}
 await hit(p,'wsGrowInspect');
 const risk=/試機時會被退回|無法通過點交|分批備料能過/.test(await offer(p).textContent());
 await hit(p,'wsGrowAccept');await hit(p,'wsGrowMaterial',risk?'matched':'basic');
 const be=await stamp(p);
 const b=q(p).locator('[data-key=wsGrowStart][data-by=self]');
 const value=async()=>Number((await b.textContent()).match(/做｜([0-9,]+)/)[1].replaceAll(',',''));
 const quote=await value();
 if(how==='stock'){
  A(!(await cmd(p,'wsGrowSource','stock').isDisabled()));
  await hit(p,'wsGrowSource','stock');A.deepEqual(await stamp(p),be);
 }else A(await cmd(p,'wsGrowSource','stock').isDisabled());
 const outgoing=await value();
 if(how==='stock')A(quote>outgoing);
 await click(p,b);
 const actual=await stamp(p);
 A.equal(be[2]-actual[2],outgoing);
 await ready(p);
 if(await named(p,/等客戶到驗收窗/,q).count())await until(async()=>!(await cmd(p,'wsGrowCheck').isDisabled()),()=>name(p,/等客戶到驗收窗/,q),5);
 await hit(p,'wsGrowCheck');await payment(p);
 return {be,quote,actual,outgoing,end:await stamp(p)};
}
async function small(p){
 const seed=await setupOwned(p),order=await buy(p,'small',true);
 await go(p,'market');A(await cmd(p,'dpPickup').isDisabled());
 await menu(p,'bag');A.equal(await kitIcon(p).count(),0);
 await eta(p);const before=await stamp(p);
 await menu(p,'plan');const todo=panel(p).locator('[data-task=depot-parcel]');A.match(await todo.textContent(),/到貨待點收/);
 await click(p,todo.locator('[data-key=planGo]'));await where(p,'market').waitFor();
 A.deepEqual(await stamp(p),before);
 await hit(p,'dpPickup');const picked=await stamp(p);A.equal(picked[2],before[2]);
 A.equal(await cmd(p,'dpPickup').count(),0);
 await menu(p,'bag');A(await kitIcon(p).count());await click(p,kitIcon(p));
 A.match(await panel(p).locator('.itemDetails').textContent(),/持有 1 箱/);
 await hit(p,'planGo');await where(p,'garage').waitFor();A(await dpbook(p).count());A.deepEqual(await stamp(p),picked);
 const job=await useKit(p);
 await menu(p,'bag');A.equal(await kitIcon(p).count(),0);
 await board(p);A.match(await dpledger(p).textContent(),/現存 0 箱｜已用 1 箱/);
 A.equal(await cash(p),job.end[2]);
 console.log(JSON.stringify({route:'single kit, pickup then exactly one use',seed,order,before,picked,job}));
}
async function late(p){
 const seed=await setupOwned(p),order=await buy(p,'small');
 await eta(p);await menu(p,'time');
 const expire=named(p,/到備件點收截止/),before=await stamp(p);
 A.match(await dialog(p,expire,false),/保留費 1,800/);A.deepEqual(await stamp(p),before);
 await dialog(p,expire);
 await board(p);A.equal(await parcel(p).count(),0);
 A.match(await dpledger(p).textContent(),/現存 0 箱.*現付料款扣退款後 1,800/);
 await menu(p,'notices');await name(p,/未點收到期/);
 A.match(await panel(p).textContent(),/退回 14,700/);
 console.log(JSON.stringify({route:'unclaimed order, one refund and 1,800 loss',seed,order,before,end:await stamp(p)}));
}
async function age(p){
 const seed=await setupOwned(p),order=await buy(p,'small');await eta(p);
 await go(p,'market');await hit(p,'dpPickup');const pick=await stamp(p);
 const dayEnd=pick[0]+11;
 await until(async()=>await day(p)>=dayEnd,()=>clock(p,/到明早 05:00/),16);
 await board(p);A.match(await dpledger(p).textContent(),/現存 0 箱｜已用 0 箱｜到期 1 箱.*16,500/);
 const after=await stamp(p);
 await menu(p,'notices');await name(p,/備件存放到期/);
 A.match(await panel(p).textContent(),/已付料款不會再扣/);
 console.log(JSON.stringify({route:'small stock not used, 16,500 not returned',seed,order,pick,after}));
}
async function readySite(p,k='high'){
 const seed=await setupOwned(p);
 for(let i=0;i<8&&await cash(p)<201000;i++){await next(p);await booking(p,'auto','self');await payment(p);}
 const before=await stamp(p);A(before[2]>=201000);
 await go(p,k);await hit(p,'lot',k);await name(p,/開建 出租住宅/);await hit(p,'build');await name(p,/等到完工/);
 await board(p);
 if(await panel(p).getByRole('button',{name:k==='low'?/用河岸空屋整建/:/用坡地空屋整建/}).isDisabled()){
  await go(p,k);await hit(p,'repair',k);await board(p);
 }
 return {seed,before,actual:await stamp(p)};
}
async function build(p,k='high'){
 const stage=await readySite(p,k);
 const can=panel(p).getByRole('button',{name:k==='low'?/用河岸空屋整建/:/用坡地空屋整建/});
 const actual=await stamp(p);await dialog(p,can);A.equal(await cash(p),actual[2]-42000);
 await menu(p,'time');await until(async()=>!(await named(p,/到備件倉完工/).count()),()=>name(p,/到備件倉完工/),5);
 if(k==='low'){
  await go(p,k);if(await cmd(p,'repair',k).count())await hit(p,'repair',k);
 }
 return {...stage,buildAt:actual,after:await stamp(p)};
}
async function carry(p,k='high'){
 const stage=await build(p,k),order=await buy(p,'bulk');await eta(p);
 await go(p,k);
 if(k==='low'&&await cmd(p,'repair',k).count())await hit(p,'repair',k);
 A(await yard(p).count());
 A.equal(await cmd(p,'sell').count(),0);
 const b=await stamp(p);await hit(p,'dpPickup');
 const pick=await stamp(p);A.equal(pick[2],b[2]);
 await board(p);A.match(await dpledger(p).textContent(),/現存 3 箱/);
 return {stage,order,b,pick};
}
async function all(p){
 const caseAt=await carry(p);
 const jobs=[];
 for(let i=0;i<3;i++)jobs.push(await useKit(p));
 const b=await stamp(p);
 await board(p);
 A.match(await dpledger(p).textContent(),/現存 0 箱｜已用 3 箱.*38,400.*42,000.*7,800/);
 await dialog(p,cmd(p,'dpClose'));
 A.deepEqual(await stamp(p),b);
 await go(p,'high');A(await cmd(p,'sell').count());A.equal(await yard(p).count(),0);
 console.log(JSON.stringify({route:'three bulk kits used and depot closed',...caseAt,jobs,final:await stamp(p)}));
}
async function rain(p){
 const caseAt=await carry(p,'low');
 await go(p,'cover');await hit(p,'cover','low');
 await clock(p,/下場雨：第/);
 await go(p,'cover');A.match(await cmd(p,'claim').textContent(),/12,000/);
 const original=await stamp(p);
 await hit(p,'claim');A.deepEqual(await stamp(p),original);
 A.match(await panel(p).textContent(),/待入帳 12,000/);
 const at=await stamp(p);await board(p);
 A.match(await dpledger(p).textContent(),/現存 2 箱｜已用 0 箱｜到期 0 箱｜雨損 1 箱/);
 await menu(p,'bag');await click(p,kitIcon(p));A.match(await panel(p).locator('.itemDetails').textContent(),/目前 0 箱可用/);
 await go(p,'low');A(await cmd(p,'repair','low').count());await hit(p,'repair','low');
 const after=await stamp(p);A.equal(after[2],at[2]-18000);
 await menu(p,'bag');await click(p,kitIcon(p));A.match(await panel(p).locator('.itemDetails').textContent(),/目前 2 箱可用/);
 await board(p);await dialog(p,cmd(p,'dpClose'));
 const a=await stamp(p);A.equal(a[2],after[2]);
 A.match(await dpledger(p).textContent(),/已排清倉 11,000/);
 await menu(p,'plan');await hit(p,'cwOpen');
 A.match(await p.locator('#cash-fixed').textContent(),/備件折價清倉款/);
 await clock(p,/等備件清倉款/);
 const b=await stamp(p);A.equal(b[2],a[2]+11000);
 await go(p,'low');A(await cmd(p,'sell').count());A.equal(await yard(p).count(),0);
 console.log(JSON.stringify({route:'one drowned kit, unusable warehouse then repair and liquidate',...caseAt,at,after,a,b}));
}
async function retailOnly(p){
 const seed=await readySite(p);
 await until(async()=>await day(p)===79,()=>clock(p,/到明早 05:00/),12);
 await clock(p,/休息 6 小時/);const startAt=await stamp(p);A.equal(startAt[0],79);
 const j=[];for(let i=0;i<3;i++)j.push(await useKit(p,'cash'));
 await board(p);A.match(await dpledger(p).textContent(),/已用 0 箱.*現付料款扣退款後 0｜已付整建 0｜已付維護 0/);
 console.log(JSON.stringify({route:'same property and three orders, retain old retail method',seed,startAt,j,final:await stamp(p)}));
}
async function earlyContract(p){
 const seed=await setupOwned(p);
 await growth(p);await hit(p,'capOpen');await dialog(p,cmd(p,'capSign','dealer'));
 await hit(p,'capBack');const order=await buy(p,'small');
 await eta(p);await go(p,'market');await hit(p,'dpPickup');
 await shop(p);await next(p);
 A.match(await offer(p).textContent(),/第一批交車整備台/);
 const job=await useKit(p);
 A.equal(job.quote-job.outgoing,24000);
 await board(p);A.match(await dpledger(p).textContent(),/現存 0 箱｜已用 1 箱/);
 await hit(p,'dpBack');await hit(p,'capOpen');
 A.match(await panel(p).textContent(),/履約 1／3；失約 0/);
 console.log(JSON.stringify({route:'single prepaid kit used for a fixed appointment',seed,order,job}));
}
async function long(p){
 const caseAt=await carry(p);
 const spend=[];
 for(let t=0;t<2;t++){
  if(t){
   await buy(p,'bulk');await eta(p);await go(p,'high');await hit(p,'dpPickup');
  }
  for(let i=0;i<3;i++)spend.push(await useKit(p));
 }
 await board(p);await dialog(p,cmd(p,'dpClose'));
 await go(p,'high');await dialog(p,cmd(p,'sell','high'));
 await until(async()=>!(await named(p,/等到整棟交割/).count()),()=>name(p,/等到整棟交割/),6);
 const sale=await stamp(p);
 await shop(p);let n=0;
 while(await day(p)<567||await cash(p)<1060000){
  await next(p);if(await cmd(p,'wsGrowInspect').isDisabled()){await clock(p,/休息 6 小時/);await shop(p);}
  await booking(p,'auto','self');await payment(p);n++;
  if(n%10===0)console.log(JSON.stringify({checkpoint:n,at:await stamp(p)}));A(n<85,n);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'six kits and real asset sale before long ordinary growth',caseAt,spend,sale,end,net:end[2]-60000,regular:n,used:6,borrowed:0,debt:0}));
}
const cases={small:[320,small],late:[390,late],age:[1280,age],bulk:[1280,all],retail:[1280,retailOnly],contract:[390,earlyContract],rain:[390,rain],long:[1280,long]};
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
