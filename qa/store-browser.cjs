'use strict';
const {chromium}=require('playwright');
const {url,A,panel,where,cmd,named,hit,stamp,cash,day,menu,name,go,dialog,until,clock,wage}=require('./manager-browser.cjs');
const {meal}=require('./goal-browser.cjs');
const pane=p=>p.locator('#store-pane'),offer=p=>p.locator('#store-offer'),main=(p,q)=>cmd(p,'storeFit',q);
const timeButton=(p,q)=>named(p,q);
const T={am:'早餐',noon:'午餐',dinner:'晚餐',pm:'宵夜'};
const menuKeys={am:['ingredients',/買 (12|36) 份早餐食材/],noon:['lunch',/進 (12|36) 份 滷雞腿便當/],dinner:['dinner',/進 (12|36) 份 滷肉飯套餐/],pm:['ingredients',/買 (12|36) 份宵夜食材/]};
async function prepare(p){
 await menu(p,"travel");await name(p,/自動尋路：關/);
 await go(p,'high');A.equal(await offer(p).count(),0,'cannot start without real sales');
 await go(p,'shop');await hit(p,'lease');
 const sales=[];
 for(let k=0;k<4;k++)sales.push(await meal(p,k));
 A(sales.every(r=>r.sold>=4));
 await go(p,'shop');if(await cmd(p,'raise').count())await hit(p,'raise');
 let count=0;
 while(await cash(p)<130000){
  await wage(p);A(++count<=21);
 }
 await go(p,'high');await hit(p,'lot','high');await name(p,/開建 出租住宅/);await name(p,/付第二期並開工/);
 await until(async()=>await cmd(p,'rent','high').count()>0,()=>name(p,/等到完工/),8);
 A(await main(p,'day').isEnabled());
 return {base:await stamp(p),sales,count};
}
async function build(p,concept,retire=true){
 const before=await stamp(p);
 const warning=await dialog(p,main(p,concept),false);A.match(warning,/28,000/);
 A.deepEqual(await stamp(p),before);await dialog(p,main(p,concept));
 A.equal(await pane(p).getAttribute('data-state'),'building');
 A.equal(await cmd(p,'rent','high').count(),0);A.equal(await cmd(p,'storeHire','am').count(),0);
 const paid=await stamp(p);
 A.equal(paid[2],before[2]-28000);
 await until(async()=>await pane(p).getAttribute('data-state')==='ready',()=>name(p,/等正式店完工/),7);
 const ready=await stamp(p);
 A(await p.locator('#world svg text').filter({hasText:'正式店'}).count());
 A.equal(await pane(p).getAttribute('data-concept'),concept);
 const result={paid,ready};
 if(retire){
  await name(p,/去河岸看原攤/);await where(p,'shop').waitFor();A.deepEqual(await stamp(p),ready);
  const hasDamage=(await panel(p).textContent()).includes('積水待修');
  await dialog(p,cmd(p,'release'));
  const released=await stamp(p);A.deepEqual(released,ready);
  A(await cmd(p,'lease').count()>0);
  if(hasDamage){
   await go(p,'hall');A(await cmd(p,'pay').isEnabled());await hit(p,'pay');
  }
  result.after=await stamp(p);
 }
 return result;
}
async function stock(p,k,n=36,opt={}){
 await go(p,'market');
 const [cat,base]=menuKeys[k],pattern=n=>new RegExp(base.source.replace('(12|36)',String(n)));
 if(k==='pm'||!await named(p,pattern(n)).count()){
  if(!await cmd(p,'marketCategory',cat).count())await hit(p,'marketCategory','all');
  await hit(p,'marketCategory',cat);
 }
 if(k==='pm')await hit(p,'ingredientMode','pm');
 const before=await stamp(p);
 let size=n;
 if(opt.flex){
  for(const value of [36,24,12,6].filter(v=>v<=n)){
   const b=named(p,pattern(value));
   if(await b.count()&&await b.isEnabled()){size=value;break;}
  }
 }
 await name(p,pattern(size));const after=await stamp(p);
 A(after[2]<before[2]);
 return {before,after,...(opt.flex?{size}: {})};
}
async function goStoreFromMarket(p){
 const before=await stamp(p);
 if(await where(p,'market').isVisible()){await name(p,/去坡地正式店/);await pane(p).waitFor();}
 else await go(p,'high');
 A.deepEqual(await stamp(p),before);
}
async function runShift(p,k,staff=true){
 if(!await pane(p).isVisible())await go(p,'high');
 const key=staff?'storeHire':'storeOpen';
 await until(async()=>await cmd(p,key,k).count()>0,()=>name(p,new RegExp('等正式店'+T[k]+'備餐')),7);
 const initial=await stamp(p);A(await cmd(p,key,k).isEnabled());
 await hit(p,key,k);const opened=await stamp(p);
 if(staff){
  for(let i=0;i<4;i++){
   if(!(await p.locator('#objective').isVisible())||!(await p.locator('#objective').textContent()).includes('員工顧'+T[k]))break;
   await clock(p,/等員工收攤/);
  }
 }else{
  await p.waitForFunction(k=>{
   const el=document.querySelector('#objective');
   return el.hidden||!el.textContent.includes('你的'+k+'攤');
  },T[k],{timeout:12000});
 }
 const closed=await stamp(p);
 await go(p,'high');
 const total=Number(await pane(p).getAttribute('data-units'));
 return {initial,opened,closed,total};
}
async function nextMorning(p){
 if((await stamp(p))[1]==='05:00')return;
 await until(async()=>((await stamp(p))[1]==='05:00'),()=>clock(p,/到明早 05:00/),5);
}
async function runPair(p,q,opt={}){
 await nextMorning(p);
 const mods=q==='day'?['am','noon']:['dinner','pm'];
 const budget=await cash(p),n=budget>=67000?36:budget>=46000?24:12;
 const stockA=await stock(p,mods[0],n,opt),stockB=await stock(p,mods[1],n,opt);
 await goStoreFromMarket(p);
 const a=await runShift(p,mods[0]),b=await runShift(p,mods[1]);
 A(b.total>a.total);A(b.closed[2]>b.opened[2]);
 return {q,stockA,stockB,a,b};
}
async function openDay(p){
 const setup=await prepare(p),shop=await build(p,'day');const two=await runPair(p,'day');
 A(two.b.total>=24);
 await menu(p,'notices');await name(p,/正式店｜午餐攤收攤/);
 A.match(await panel(p).textContent(),/售出|進帳/);
 console.log(JSON.stringify({route:'day restaurant, two real meal services after river lease terminates',setup,shop,two}));
}
async function night(p){
 const setup=await prepare(p),shop=await build(p,'night');
 const run=await runPair(p,'night');A.equal(run.b.closed[0],run.b.opened[0]+1);
 const nav=await stamp(p);
 for(const k of ['am','noon','dinner','pm']){
  await go(p,'high');await panel(p).locator('summary').filter({hasText:'指定餐期進貨'}).click();await name(p,new RegExp('^補 '+T[k]));
  await where(p,'market').waitFor();A.deepEqual(await stamp(p),nav);
  A(await named(p,new RegExp(menuKeys[k][1].source.replace('(12|36)','12'))).isVisible());await goStoreFromMarket(p);
 }
 await hit(p,'cwOpen');A.match(await panel(p).textContent(),/坡地正式店維護/);A.deepEqual(await stamp(p),nav);
 await go(p,'high');if(process.env.STORE_SHOT)await p.screenshot({path:process.env.STORE_SHOT});const before=await stamp(p);await name(p,/回批發市場進貨/);await where(p,'market').waitFor();A.deepEqual(await stamp(p),before);
 await goStoreFromMarket(p);
 console.log(JSON.stringify({route:'night restaurant, overnight tills and both market shortcuts',setup,shop,run}));
}
async function exitRoute(p){
 const setup=await prepare(p),shop=await build(p,'day',false);
 const before=await stamp(p);await dialog(p,cmd(p,'storeExit'));const end=await stamp(p);
 A.equal(end[2],before[2]);A.equal(await pane(p).count(),0);
 A(await cmd(p,'rent','high').isEnabled());await name(p,/委託房仲代管/);
 A.match(await panel(p).textContent(),/代管/);
 console.log(JSON.stringify({route:'voluntary exit restores lease without refund',setup,shop,before,end}));
}
async function solo(p){
 const setup=await prepare(p),shop=await build(p,'day');
 await nextMorning(p);const food=await stock(p,'am',12);await goStoreFromMarket(p);
 const result=await runShift(p,'am',false);
 A.equal(result.opened[2],result.initial[2]);A(result.total>=12);A(result.closed[2]>result.opened[2]);
 console.log(JSON.stringify({route:'owner cooks without employee fee; real clock and income',setup,shop,food,result}));
}
async function passive(p){
 const setup=await prepare(p);
 const before=await stamp(p);await name(p,/委託房仲代管/);
 A(await main(p,'day').isDisabled());
 A.deepEqual(await stamp(p),before);
 console.log(JSON.stringify({route:'keep rent and distant storefront, no double use',setup,before}));
}
async function change(p){
 const setup=await prepare(p),shop=await build(p,'night'),first=await runPair(p,'night');
 await go(p,'high');A(await cmd(p,'storeFlip','day').isDisabled());
 let working=0;
 while(await cash(p)<83000){await runPair(p,'night');A(++working<=8);}
 await go(p,'high');
 await until(async()=>await cmd(p,'storeFlip','day').isEnabled(),()=>name(p,/等到可改定位/),7);
 const before=await stamp(p);await dialog(p,cmd(p,'storeFlip','day'));const paid=await stamp(p);
 A.equal(paid[2],before[2]-6500);A.equal(await pane(p).getAttribute('data-concept'),'night');
 A.equal(await cmd(p,'storeFlip','day').count(),0);
 await until(async()=>await pane(p).getAttribute('data-concept')==='day',()=>name(p,/等新菜單生效/),5);
 const active=await stamp(p);const next=await runPair(p,'day');
 console.log(JSON.stringify({route:'change specialty after a real fee and full delay',setup,shop,first,working,before,paid,active,next}));
}
async function overstock(p){
 const setup=await prepare(p),shop=await build(p,'day');
 let seedCount=0;
 while(await cash(p)<62000){await runPair(p,'day');A(++seedCount<8);}
 await nextMorning(p);
 const buy1=await stock(p,'dinner'),buy2=await stock(p,'dinner');
 await goStoreFromMarket(p);
 await until(async()=>await cmd(p,'storeHire','dinner').count()>0,()=>name(p,/等正式店晚餐備餐/),8);
 await clock(p,/過 1 小時/);await clock(p,/過 15 分鐘/);
 await go(p,'high');
 const already=Number(await pane(p).getAttribute('data-units'));
 const real=await runShift(p,'dinner'),sold=real.total-already;A(sold<36);
 const after=await stamp(p);
 A(after[2]<buy1.before[2]-18000,'paying for unsold perishable inventory can erase much more than a shift earns');
 await nextMorning(p);await clock(p,/過 1 小時/);
 await menu(p,'bag');A.equal(await panel(p).locator('[data-value="meal:rice"].filledSlot').count(),0);
 A((await cash(p))<=after[2]);
 console.log(JSON.stringify({route:'late off-menu 72-unit batch destroys cash; no automatic buyback',setup,shop,seedCount,buy1,buy2,sold,real,after,expired:await stamp(p)}));
}
async function long(p){
 const setup=await prepare(p),shop=await build(p,'night');
 let count=0,walks=0,q='night',flipped=false,first,last,firstMillion;
 while(await day(p)<575||await cash(p)<1060000){
  const d=await day(p),c=await cash(p);
  if(d>=280&&!flipped){
   await go(p,'high');
   if(await cmd(p,'storeFlip','day').isEnabled()){
    await dialog(p,cmd(p,'storeFlip','day'));
    await until(async()=>await pane(p).getAttribute('data-concept')==='day',()=>name(p,/等新菜單生效/),8);
    q='day';flipped=true;
   }
  }
  if(c<1150000||d>=560&&c<1080000||d>=575){
   last=await runPair(p,q);first??=last;
   if(last.b.closed[2]>=1000000)firstMillion??=last.b.closed;
   if(++count%12===0)console.log(JSON.stringify({step:count,game:last.b.closed,concept:q}));
   A(count<120);
  }else{await clock(p,/等一週同一時刻/);A(++walks<160);}
 }
 await go(p,'high');
 const store={units:Number(await pane(p).getAttribute('data-units')),shifts:Number(await pane(p).getAttribute('data-shifts')),text:(await pane(p).textContent()).match(/累計實收[^。]*/)?.[0]};
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A(flipped);A(store.shifts>=80);
 console.log(JSON.stringify({route:'long restaurant only after startup wages; real shifts, no garage/workshop/loan/rent',setup,shop,first,firstMillion,last,count,walks,flipped,store,end,net:end[2]-60000,loans:0,arrears:0,workshop:0}));
}
const cases={day:[390,openDay],night:[320,night],exit:[1280,exitRoute],solo:[390,solo],passive:[1280,passive],change:[1280,change],overstock:[1280,overstock],long:[1280,long]};
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const requests=process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long');
  const jobs=await Promise.allSettled(requests.map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(18000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,2600));throw e;}
   finally{await p.close();}
  }));
  for(const r of jobs)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});

module.exports={prepare,build,stock,goStoreFromMarket,runShift,runPair,nextMorning,pane};
