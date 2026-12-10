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
const proj=p=>p.locator('#street-project'),sales=p=>p.locator('#street-sales');
const prop=p=>p.locator('#street-property');
function choice(p,k){return panel(p).locator('[data-street-deal='+k+']');}
async function clock(p,re){await menu(p,'time');await name(p,re);}
async function waitDay(p,d){
 await until(async()=>await day(p)===d,()=>clock(p,/到明早 05:00/),d+8);
 A.equal(await day(p),d);
}
async function wages(p,n=8){
 await menu(p,'travel');if(await named(p,/自動尋路：關/).count())await name(p,/自動尋路：關/);
 for(let i=0;i<n;i++)await wage(p);
}
async function hall(p){
 await go(p,'hall');if(!(await panel(p).locator('#street-brief').count()))await hit(p,'stOpen');
}
async function setup(p,what='shop'){
 await wages(p);
 const k=what==='mixed'?'high':what;
 if(k!=='shop'){
  if(k==='low')await waitDay(p,27); // build after the earlier known river storm
  await go(p,k);await hit(p,'lot',k);await name(p,/開建 出租住宅/);await hit(p,'build');
  await name(p,/等到完工/);A.match(await panel(p).textContent(),/已完工/);
 }
 await waitDay(p,28);
 if(what==='shop'||what==='mixed'){await go(p,'shop');await hit(p,'lease');}
 await menu(p,'plan');const invite=panel(p).locator('[data-task="street-invite"]'),before=await stamp(p);
 A.match(await invite.textContent(),/新的施工案/);await click(p,invite.locator('[data-key=planGo]'));await where(p,'hall').waitFor();
 A.deepEqual(await stamp(p),before);
 await hall(p);const b=await stamp(p);await hit(p,'stRead');
 A.deepEqual(await stamp(p),b);
 A.match(await proj(p).textContent(),/第 30 天 06:00.*第 37 天 06:00.*第 44 天 06:00/);
 return b;
}
async function sign(p,k,mode='午餐',prove=false){
 const b=await stamp(p);
 const ctl=choice(p,k).getByRole('button',{name:new RegExp(mode)}).first();
 if(prove){A.match(await dialog(p,ctl,false),/立即付/);A.deepEqual(await stamp(p),b);}
 await dialog(p,ctl);
 const n={own:8200,shared:3200,space:4800}[k];A.equal(await cash(p),b[2]-n);
}
async function phaseStart(p){
 await clock(p,/到戲院街開工/);
 A.deepEqual((await stamp(p)).slice(0,2),[30,'06:00']);
}
async function serve(p,n){
 await go(p,'market');if(await cmd(p,'marketCategory','lunch').count())await hit(p,'marketCategory','lunch');
 await click(p,panel(p).locator('[data-key=buyMeal][data-value=bento][data-qty="'+n+'"]'));
 await go(p,'shop');
 if(!(await cmd(p,'hire','noon').count()))await name(p,/等到午餐備餐/);
 const before=await stamp(p);
 await hit(p,'hire','noon');
 await clock(p,/休息 6 小時/);
 const after=await stamp(p);
 return {before,after};
}
async function earlyResult(p){
 await menu(p,'notices');await name(p,/午餐攤收攤/);
 A.match(await panel(p).textContent(),/原價合計.*已扣聯營分成/);
 return await panel(p).textContent();
}
async function ending(p){
 await until(async()=>!(await p.getByRole('button',{name:/等到街區款實際入帳/}).count()),()=>name(p,/等到街區款實際入帳/),7);
}
async function shared(p){
 const entry=await setup(p);await sign(p,'shared','午餐',true);await phaseStart(p);
 const a=await serve(p,6);A.equal(a.after[2]-a.before[2],3240); // 6,300-1,260-1,800
 A.match(await earlyResult(p),/6,300.*1,260/);
 await clock(p,/到明早 05:00/);const b=await serve(p,6);A.equal(b.after[2]-b.before[2],3240);
 await clock(p,/到戲院街首週結算/);await hall(p);
 A.match(await sales(p).textContent(),/第 1 週｜已完成 2 班，售 12 份；原價合計 12,600，抽成 2,520，實收 10,080/);
 const m=await stamp(p);
 await dialog(p,cmd(p,'stBacker'));A.equal(await cash(p),m[2]-2400);
 await serve(p,6);await hall(p);await until(async()=>!(await named(p,/到戲院街兩週結束/).count()),()=>name(p,/到戲院街兩週結束/),4);
 A.match(await proj(p).textContent(),/已收專案款 0｜已核定還未收 17,000/);
 const before=await stamp(p);await ending(p);
 A.equal(await cash(p),before[2]+17000);A.match(await proj(p).textContent(),/已收專案款 17,000｜已核定還未收 0/);
 console.log(JSON.stringify({route:'shared first and second, paid exactly once',entry,a,b,mid:m,before,final:await stamp(p)}));
}
async function lostSecond(p){
 const entry=await setup(p);await sign(p,'shared');await phaseStart(p);
 await serve(p,6);await clock(p,/到明早 05:00/);await serve(p,6);
 await clock(p,/到戲院街首週結算/);await hall(p);await dialog(p,cmd(p,'stBacker'));
 const signed=await stamp(p);
 await clock(p,/到戲院街兩週結束/);A.equal(await day(p),43); // crossing the storm stops time first
 await menu(p,'time');const target=named(p,/到戲院街兩週結束/);
 const at=await stamp(p);A.match(await dialog(p,target,false),/0 班、0 份.*已付費用不退/);A.deepEqual(await stamp(p),at);
 await dialog(p,target);await hall(p);
 A.match(await proj(p).textContent(),/已付專案費 5,600｜已收專案款 0｜已核定還未收 0/);
 A.equal(await cash(p),at[2]);
 console.log(JSON.stringify({route:'second term paid but no orders',entry,signed,at,final:await stamp(p)}));
}
async function switchLane(p){
 const entry=await setup(p,'mixed');await sign(p,'shared');await phaseStart(p);
 await serve(p,6);await clock(p,/到明早 05:00/);await serve(p,6);
 await clock(p,/到戲院街首週結算/);await hall(p);
 const mid=await stamp(p);
 const sw=panel(p).locator('#street-switch');
 A.match(await sw.textContent(),/現付 3,200.*15,600/);
 await dialog(p,sw.getByRole('button',{name:/改用坡地/}));A.equal(await cash(p),mid[2]-3200);
 A.equal(await cmd(p,'stBacker').count(),0);
 await menu(p,'plan');const task=panel(p).locator('[data-task=street]');
 A.match(await task.textContent(),/需要本人到場/);
 await click(p,task.locator('[data-key=planGo]'));await where(p,'high').waitFor();
 await hit(p,'stCheck');const check=await stamp(p);A.deepEqual(check.slice(0,2),[37,'06:45']);
 await hall(p);await until(async()=>!(await named(p,/到戲院街兩週結束/).count()),()=>name(p,/到戲院街兩週結束/),5);
 A.match(await sales(p).textContent(),/第 2 週｜已完成 0 班，售 0 份/);
 A.match(await proj(p).textContent(),/已收專案款 0｜已核定還未收 15,600/);
 const settlement=await stamp(p);await ending(p);A.equal(await cash(p),settlement[2]+15600);
 await go(p,'high');A(await cmd(p,'sell').count()>0);A.equal(await prop(p).count(),0);
 console.log(JSON.stringify({route:'first week food, second week property, no additional sales',entry,mid,check,settlement,final:await stamp(p)}));
}
async function ownBlunt(p){
 const entry=await setup(p);await sign(p,'own');
 await phaseStart(p);const a=await serve(p,6);A.equal(a.after[2]-a.before[2],4500);
 await clock(p,/到明早 05:00/);const b=await serve(p,6);
 await menu(p,'time');const c=await stamp(p),week=named(p,/到戲院街首週結算/);
 A.match(await dialog(p,week,false),/2 班、12 份/);A.deepEqual(await stamp(p),c);
 await dialog(p,week);
 await hall(p);A.equal(await cmd(p,'stBacker').count(),0);
 A.match(await sales(p).textContent(),/售 12 份；原價合計 12,600，抽成 0，實收 12,600/);
 A.match(await proj(p).textContent(),/已收專案款 0/);
 console.log(JSON.stringify({route:'same stock but no extension under own',entry,a,b,mid:await stamp(p)}));
}
async function ownStrong(p){
 const entry=await setup(p);await sign(p,'own');
 await phaseStart(p);await serve(p,12);
 await clock(p,/到明早 05:00/);await serve(p,6);
 await clock(p,/到戲院街首週結算/);await hall(p);
 A.match(await sales(p).textContent(),/第 1 週｜已完成 2 班，售 18 份/);
 await dialog(p,cmd(p,'stBacker'));
 await serve(p,6);await hall(p);await until(async()=>!(await named(p,/到戲院街兩週結束/).count()),()=>name(p,/到戲院街兩週結束/));
 A.match(await proj(p).textContent(),/已收專案款 0｜已核定還未收 22,000/);const b=await stamp(p);
 await ending(p);A.equal(await cash(p),b[2]+22000);
 console.log(JSON.stringify({route:'own hits higher sales, no share',entry,b,final:await stamp(p)}));
}
async function space(p,k='high',flood=false){
 const entry=await setup(p,k);await sign(p,'space',k==='low'?'河岸':'坡地');
 await phaseStart(p);
 await menu(p,'plan');const task=panel(p).locator('[data-task=street]');const before=await stamp(p);
 A.match(await task.textContent(),/需要本人到場/);await click(p,task.locator('[data-key=planGo]'));await where(p,k).waitFor();
 A.deepEqual(await stamp(p),before);A(await prop(p).count());A.equal(await cmd(p,'sell').count(),0);
 await hit(p,'stCheck');A.deepEqual((await stamp(p)).slice(0,2),[30,'06:45']);
 await clock(p,/到戲院街首週結算/);await hall(p);
 A.match(await proj(p).textContent(),/已收專案款 0｜已核定還未收 9,200/);
 await go(p,k);await hit(p,'stCheck');
 A.deepEqual((await stamp(p)).slice(0,2),[37,'06:45']);
 await hall(p);const q=await stamp(p);await ending(p);
 A.equal(await cash(p),q[2]+9200);const paidFirst=await stamp(p);
 await until(async()=>!(await named(p,/到戲院街兩週結束/).count()),()=>name(p,/到戲院街兩週結束/),4);
 if(flood){
  A.match(await proj(p).textContent(),/已收專案款 9,200｜已核定還未收 0/);
  A.equal(await named(p,/等到街區款實際入帳/).count(),0);
  await menu(p,'notices');await name(p,/第二週未核定/);
  await go(p,k);A.match(await panel(p).textContent(),/待修/);A.equal(await prop(p).count(),0);
 }else{
  A.match(await proj(p).textContent(),/已收專案款 9,200｜已核定還未收 13,800/);
  const prior=await stamp(p);await ending(p);A.equal(await cash(p),prior[2]+13800);
  // Returning the room frees the actual property, rather than extending the rental.
  await go(p,k);A(await cmd(p,'sell').count()>0);A.equal(await prop(p).count(),0);
 }
 console.log(JSON.stringify({route:flood?'real flood breaks final payment':'space twice verified, no stall',entry,first:paidFirst,end:await stamp(p)}));
}
async function decline(p){
 const entry=await setup(p);await hit(p,'stDecline');
 A.deepEqual(await stamp(p),entry);A.match(await proj(p).textContent(),/原營運繼續/);A.equal(await cmd(p,'stRead').count(),0);
 await serve(p,6);await menu(p,'notices');await name(p,/午餐攤收攤/);
 A.doesNotMatch(await panel(p).textContent(),/已扣聯營分成/);
 console.log(JSON.stringify({route:'opt out; original business stays open',entry,final:await stamp(p)}));
}
async function setupWork(p){
 await workshop(p);await dialog(p,cmd(p,'wsSign','broker'));
 await hit(p,'wsAccept','referral');await hit(p,'wsParts','referral');await hit(p,'wsWork','referral');
 await name(p,/等到完工：轉介社區代修/);await name(p,/等入帳：轉介社區代修/);
 await until(async()=>await cmd(p,'wsGrowOpen').count()>0,()=>name(p,/等到兩週回顧/));
 await growth(p);await hit(p,'wsGrowJoin');
}
async function long(p){
 await space(p);
 await dialog(p,cmd(p,'sell','high'));
 await until(async()=>!(await named(p,/等到整棟交割/).count()),()=>name(p,/等到整棟交割/),4);
 const closing=await stamp(p);await setupWork(p);
 let done=0,own=false;
 while(await day(p)<565||await cash(p)<1060000){
  if(done)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  if(!own&&await cash(p)>145000){await dialog(p,cmd(p,'wsGrowBuild'));own=true;}
  if(await cmd(p,'wsGrowInspect').isDisabled()){await clock(p,/休息 6 小時/);await growth(p);}
  await booking(p,'auto',await cmd(p,'wsGrowExit').count()>0?'self':'rent');await payment(p);done++;
  if(done%10===0)console.log(JSON.stringify({checkpoint:done,now:await stamp(p)}));
  A(done<85,done);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 console.log(JSON.stringify({route:'long after space handback, real sale and workshops',closing,end,net:end[2]-60000,done,borrowed:0,debt:0}));
}
const cases={shared:[320,shared],ownFail:[1280,ownBlunt],own:[390,ownStrong],loss:[320,lostSecond],space:[1280,space],rain:[390,p=>space(p,'low',true)],mixed:[390,switchLane],decline:[320,decline],long:[1280,long]};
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
