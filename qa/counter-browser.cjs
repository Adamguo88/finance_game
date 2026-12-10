'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const {url,A,where,panel,cmd,named,hit,stamp,cash,day,menu,name,go,dialog,until,clock,wage}=require('./manager-browser.cjs');
const {prepare,build,stock,runShift,runPair,nextMorning,pane}=require('./store-browser.cjs');
const season=require('./menu-browser.cjs');
const desk=p=>p.locator('#counter-desk');
const T={am:'早餐',noon:'午餐',dinner:'晚餐',pm:'宵夜'};
const boardText=p=>desk(p).textContent();
const count=(t)=>Number(t.replaceAll(',',''));
const time=x=>{const [h,m]=x.split(':').map(Number);return 60*h+m;};
const slot=(p,id)=>panel(p).locator('[data-key="itemSlot"][data-value="meal:'+id+'"]');
const longSteps={am:['riceball','omelet'],noon:['noodles','bento'],dinner:['rice','fish'],pm:['deskRice','deskSoup']};
const newStockMinutes=(from,to)=>(to[0]-from[0])*1440+time(to[1])-time(from[1]);
async function fromStore(p,m){
 await go(p,'high');
 const before=await stamp(p);
 const summary=panel(p).locator('summary').filter({hasText:/日常配菜/});
 A.equal(await summary.count(),1);
 if(!await summary.evaluate(el=>el.parentElement.open))await summary.click();
 await name(p,new RegExp('^配 '+T[m]));
 await desk(p).waitFor();A.deepEqual(await stamp(p),before);
 A.equal(await desk(p).getAttribute('data-meal'),m);return before;
}
async function choose(p,m,preset=1,fresh='early'){
 if(!await desk(p).isVisible()){
  await go(p,'market');await named(p,/^看這餐怎麼配/).waitFor();await name(p,/^看這餐怎麼配/);await desk(p).waitFor();
 }
 if(await desk(p).getAttribute('data-meal')!==m)await hit(p,'counterMeal',m);
 await hit(p,'counterPreset',String(preset));await hit(p,'counterFresh',fresh);
}
const line=async(p,i)=>{
 const b=desk(p).locator('[data-line="'+i+'"]');
 const o={};for(const k of ['before','early','whole','add'])o[k]=Number(await b.getAttribute('data-'+k));
 return o;
};
const read=async p=>{
 const a=desk(p),o={};for(const k of ['cycle','pay','buy','free'])o[k]=Number(await a.getAttribute('data-'+k));
 return {...o,fresh:await a.getAttribute('data-fresh'),active:await a.getAttribute('data-active'),a:await line(p,0),b:await line(p,1)};
};
async function advanceBuy(p){
 for(let i=0;i<8;i++){
  const b=cmd(p,'counterApply');if(await b.isEnabled())return;
  if(await named(p,/等到補貨能保鮮/).count()){await name(p,/等到補貨能保鮮/);continue;}
  if(await named(p,/等最早那批過期/).count()){await name(p,/等最早那批過期/);continue;}
  throw Error('purchase blocked: '+await boardText(p));
 }
 throw Error('failed to find valid counter time');
}
async function apply(p,decline=false){
 const q=await read(p),before=await stamp(p),b=cmd(p,'counterApply');
 A(await b.isEnabled(),await boardText(p));
 if(q.pay){
  if(decline){
   const d=await dialog(p,b,false);A.match(d,/確定補/);A.deepEqual(await stamp(p),before);
   A.equal(await desk(p).getAttribute('data-active'),'false');
  }
  await dialog(p,b);
 }else await hit(p,'counterApply');
 const end=await stamp(p);
 A.equal(newStockMinutes(before,end),q.pay?15:0);
 A.equal(end[2],before[2]-q.pay);
 A.equal(await desk(p).getAttribute('data-active'),'true');
 return {q,before,end};
}
async function lead(p){
 const a=await stamp(p);await name(p,/帶路回坡地/);await pane(p).waitFor();A.deepEqual(await stamp(p),a);
}
async function saleReceipt(p,k){
 const a=await stamp(p);
 await menu(p,'notices');await name(p,new RegExp('正式店｜'+T[k]+'攤收攤'));
 const text=await panel(p).textContent();
 const row=text.match(/配菜：平價售 (\d+) 份（其中 (\d+) 份是客人改點），招牌售 (\d+) 份，(\d+) 位沒買。為本班配菜簿另付貨款 ([\d,]+)/);
 A(row,text);
 const [,quick,swapped,sig,missed,buy]=row.map((v,i)=>i?count(v):v);
 const take=count(text.match(/實收([\d,]+)/)[1]),fee=count(text.match(/已付員工班費([\d,]+)/)?.[1]??'0');
 A.deepEqual(await stamp(p),a);
 return {quick,swapped,sig,missed,buy,take,fee,at:a};
}
async function base(p,kind='day',warm=0){
 const setup=await prepare(p),built=await build(p,kind);
 for(let i=0;i<warm;i++)await runPair(p,kind);
 await nextMorning(p);
 return {setup,built,at:await stamp(p)};
}
async function lunch(p,preset){
 const start=await base(p);await fromStore(p,'noon');await hit(p,'counterPreset',String(preset));
 const step=await apply(p,true);
 await lead(p);await menu(p,'plan');A.match(await panel(p).textContent(),/午餐.*已備/);
 const shift=await runShift(p,'noon');const r=await saleReceipt(p,'noon');
 A.equal(r.buy,step.q.pay);
 A(r.quick+r.sig>0);A(r.missed>0||preset===1);
 if(preset===4)A.equal(r.quick,0);else A(r.quick>0&&r.sig>0);
 if(process.env.PROOF_DIR&&p.viewportSize().width<500)await p.screenshot({path:path.join(process.env.PROOF_DIR,'summary-'+p.viewportSize().width+'.png')});
 console.log(JSON.stringify({route:preset===4?'same weekday all signature':'same weekday 24 affordably priced and 12 signature',start,step,shift,r,operating:r.take-r.fee-r.buy}));
}
async function shelf(p,wait=false){
 const start=await base(p,'day',1);
 // Fresh all morning; next day these six do not survive until lunch but still take room at 05:00.
 await stock(p,'am',36);await stock(p,'noon',6);await nextMorning(p);
 await fromStore(p,'noon');await hit(p,'counterPreset','1');
 let q=await read(p);A.equal(q.free,30);A.equal(q.b.before,6);A.equal(q.buy,36);
 A(await cmd(p,'counterApply').isDisabled());
 const blocked=await stamp(p);
 if(process.env.PROOF_DIR&&p.viewportSize().width<500){
  await panel(p).evaluate(el=>{el.scrollTop=el.scrollHeight;});
  const btnBox=await panel(p).locator('.counterCheckout').boundingBox();
  const viewBox=await panel(p).boundingBox();
  A(btnBox.y>=viewBox.y-1&&btnBox.y+btnBox.height<=viewBox.y+viewBox.height+1,'amount and confirmation stay fixed while scrolling');
  await p.screenshot({path:path.join(process.env.PROOF_DIR,'capacity-'+p.viewportSize().width+'.png')});
 }
 if(wait){
  await name(p,/等最早那批過期/);A.equal((await read(p)).free,36);A.equal((await read(p)).b.before,0);A.equal((await stamp(p))[2],blocked[2]);
 }else{
  await hit(p,'counterStep','0:-1');A.equal((await read(p)).buy,30);A.deepEqual(await stamp(p),blocked);
 }
 const buy=await apply(p);
 A.equal(buy.q.buy,wait?36:30);await lead(p);
 const shift=await runShift(p,'noon'),r=await saleReceipt(p,'noon');
 console.log(JSON.stringify({route:wait?'wait for actual expiry to free 6 slots':'reduce purchase to 30 under a real cold storage cap',start,q,blocked,buy,shift,r,operating:r.take-r.fee-r.buy}));
}
async function perish(p,strat){
 const start=await base(p);await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);
 await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);await clock(p,/過 1 小時/);
 await stock(p,'noon',12);await nextMorning(p);
 await fromStore(p,'noon');
 await hit(p,'counterFresh',strat);
 const q=await read(p);A.equal(q.b.early,12);A.equal(q.b.whole,0);
 A.equal(q.b.add,strat==='whole'?12:0);
 const bought=await apply(p),before=await stamp(p);
 if(process.env.PROOF_DIR){
  await panel(p).evaluate(el=>{el.scrollTop=0;});
  await p.screenshot({path:path.join(process.env.PROOF_DIR,'counter-'+p.viewportSize().width+'.png')});
 }
 await lead(p);
 const shift=await runShift(p,'noon'),r=await saleReceipt(p,'noon');
 const a=await stamp(p);
 console.log(JSON.stringify({route:'12 expiring at 12:15 | '+strat,start,q,bought,before,shift,r,end:a,operating:r.take-r.fee-r.buy}));
}
async function night(p){
 const start=await base(p,'night');await fromStore(p,'pm');
 await hit(p,'counterPreset','3');
 const b=await apply(p);A.equal(b.q.buy,36);
 await menu(p,'bag');A(await slot(p,'deskRice').isVisible());A(await slot(p,'deskSoup').isVisible());
 await go(p,'high');const sold=await runShift(p,'pm');
 A.equal(sold.closed[0],sold.opened[0]+1);A.equal(sold.closed[1],'02:00');
 const r=await saleReceipt(p,'pm');A(r.quick+r.sig>=18);
 console.log(JSON.stringify({route:'prepared late meal sells through midnight exactly once',start,b,sold,r}));
}
async function wages(p){
 const start=await base(p);await fromStore(p,'am');await hit(p,'counterPreset','1');
 const before=await apply(p);await lead(p);
 A(await cmd(p,'storeHire','am').isEnabled());await hit(p,'storeHire','am');
 const opened=await stamp(p);await wage(p);const overlap=await stamp(p);
 A.equal(overlap[0],opened[0]);A(overlap[2]>opened[2]+9000);
 await clock(p,/等員工收攤/);const r=await saleReceipt(p,'am');
 A.equal(r.at[0],opened[0]);A(r.quick+r.sig>0);
 A.equal(r.at[2],opened[2]+9000+r.take);
 console.log(JSON.stringify({route:'wages and planned breakfast staff in the same clock',start,before,opened,overlap,r}));
}
async function mixedSeason(p){
 const start=await base(p,'day',2);await season.form(p);
 await season.toPickup(p,'spot',6);await name(p,/^現買 6 份/);
 const special=await stamp(p);await hit(p,'menuBack');
 await choose(p,'am',1);const ordered=await apply(p);await lead(p);
 const initial=Number(await pane(p).getAttribute('data-units'));const shift=await runShift(p,'am');const r=await saleReceipt(p,'am');
 A.match(await panel(p).textContent(),/限定菜：進 6 份，實售 6/);
 A.equal(shift.total-initial,r.quick+r.sig+6);
 console.log(JSON.stringify({route:'ordinary planned dishes and real seasonal item share actual shift',start,special,ordered,shift,r}));
}
async function drop(p){
 const start=await base(p);await fromStore(p,'noon');await hit(p,'counterPreset','4');const bought=await apply(p);
 A.equal(await cmd(p,'counterApply').count(),0);
 await lead(p);const a=await stamp(p);await hit(p,'counterDrop');A.deepEqual(await stamp(p),a);
 await menu(p,'bag');A(await slot(p,'bento').isVisible());
 await fromStore(p,'noon');
 const free=await apply(p);A.equal(free.q.pay,0);A.deepEqual(free.before,free.end);
 await hit(p,'counterDrop');A.deepEqual(await stamp(p),a);
 await go(p,'high');const shift=await runShift(p,'noon');await menu(p,'notices');await name(p,/正式店｜午餐攤收攤/);
 A.doesNotMatch(await panel(p).textContent(),/配菜：/);A(shift.total>0);
 console.log(JSON.stringify({route:'no-pay plan and both drop paths keep bought stock',start,bought,free,shift}));
}
const cases={mix:[390,p=>lunch(p,1)],signature:[1280,p=>lunch(p,4)],fit:[320,p=>shelf(p,false)],wait:[1280,p=>shelf(p,true)],early:[320,p=>perish(p,'early')],whole:[1280,p=>perish(p,'whole')],night:[390,night],work:[1280,wages],season:[1280,mixedSeason],drop:[430,drop]};
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const requests=process.argv.length>2?process.argv.slice(2):Object.keys(cases);
  const out=await Promise.allSettled(requests.map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(18000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,2000));throw e;}
   finally{await p.close();}
  }));
  for(const r of out)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={fromStore,choose,read,advanceBuy,apply,lead,saleReceipt,base};
