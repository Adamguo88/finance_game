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
const reserved=(p,id)=>panel(p).locator('[data-pledge='+id+']');
const pl=(p,k,id)=>reserved(p,id).locator('[data-key=wsPledge'+k+']').first();
const ledger=p=>panel(p).locator('#pledge-ledger');
const compare=p=>panel(p).locator('#pledge-comparison');
async function pledge(p){
 await go(p,'garage');
 if(await cmd(p,'wsPledgeBack').count())return;
 await growth(p);await hit(p,'wsPledgeOpen');
}
async function boot(p){
 await start(p);await booking(p,'auto');await payment(p);
 await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
 await booking(p,'auto');await payment(p);
 await pledge(p);
 const at=await stamp(p);await hit(p,'wsPledgeJoin');A.deepEqual(await stamp(p),at);
 A.match(await compare(p).textContent(),/一邊來不及/);
 return at;
}
async function restore(p,id){
 await menu(p,'plan');
 const task=panel(p).locator('[data-task="pledge:'+id+'"]');
 const before=await stamp(p);
 await click(p,task.locator('[data-key="planGo"]'));await where(p,'garage').waitFor();
 A(await ledger(p).count());A.deepEqual(await stamp(p),before);
}
async function waiting(p,id,stage){
 const words={start:id==='neighbor'?/等到公寓見證開始/:/等到車行見證開始/,
  pay:id==='neighbor'?/等公寓款入帳/:/等車行款入帳/}[stage];
 await until(async()=>!(await named(p,words,()=>reserved(p,id)).count()),()=>name(p,words,()=>reserved(p,id)),8);
}
async function signed(p,id){await click(p,pl(p,'Sign',id));}
async function checked(p,id){await click(p,pl(p,'Check',id));}
async function bookBoth(p){
 await hit(p,'wsPledgeAsk');A.match(await panel(p).textContent(),/提早 90 分鐘/);
 await hit(p,'wsPledgeMove');
 A.match(await reserved(p,'neighbor').textContent(),/29,000/);
 A.match(await compare(p).textContent(),/現在兩場可以分開/);
 await signed(p,'neighbor');await signed(p,'fleet');
}
async function next(p){
 await until(async()=>await pl(p,'Sign','neighbor').count()>0,()=>name(p,/看下一輪客戶預約/),10);
}
async function mainRoute(p,id){
 const before=await boot(p),fee=id==='neighbor'?11000:26000;
 await signed(p,id);const post=await stamp(p);A.equal(post[2],before[2]-fee);
 await restore(p,id);
 await waiting(p,id,'start');
 const pre=await stamp(p);
 await checked(p,id);A.equal((await stamp(p))[2],pre[2]);
 await menu(p,'ledger');A.match(await panel(p).textContent(),new RegExp('另有應收 '+(id==='neighbor'?'35,000':'61,000')));
 await pledge(p);await waiting(p,id,'pay');
 A.match(await ledger(p).textContent(),id==='neighbor'?/實付 11,000.*實收 35,000.*失約 0/:/實付 26,000.*實收 61,000.*失約 0/);
 console.log(JSON.stringify({route:id,before,post,pre,paid:await stamp(p)}));
}
async function both(p){
 const before=await boot(p);
 await bookBoth(p);A.equal(await cash(p),before[2]-37000);
 await waiting(p,'neighbor','start');
 await menu(p,'notices');const message=panel(p).locator('.receiptRow').filter({hasText:'驗收時段開始'}).first();
 await click(p,message);A.match(await panel(p).textContent(),/公寓更新.*可/);
 const t=await stamp(p);await hit(p,'planGo');await where(p,'garage').waitFor();A.deepEqual(await stamp(p),t);
 await checked(p,'neighbor');await waiting(p,'fleet','start');await checked(p,'fleet');
 const when=await stamp(p);A.equal(when[2],t[2]);A.match(await ledger(p).textContent(),/尚未收款 90,000/);
 await waiting(p,'neighbor','pay');const first=await stamp(p);A.match(await ledger(p).textContent(),/實收 29,000.*尚未收款 61,000/);
 await waiting(p,'fleet','pay');
 A.match(await ledger(p).textContent(),/實付 37,000.*實收 90,000.*履約 2｜失約 0/);
 console.log(JSON.stringify({route:'negotiate',before,when,first,paid:await stamp(p),projectNet:53000}));
}
async function clash(p){
 const before=await boot(p);await signed(p,'neighbor');
 const b=await stamp(p);A.match(await dialog(p,pl(p,'Sign','fleet'),false),/同一小時必有一場/);A.deepEqual(await stamp(p),b);
 await dialog(p,pl(p,'Sign','fleet'));await waiting(p,'fleet','start');
 await checked(p,'fleet');A(await pl(p,'Check','neighbor').isDisabled());
 const c=await stamp(p);A.match(await dialog(p,named(p,/等到公寓見證結束/,()=>reserved(p,'neighbor')),false),/快轉會錯過公寓/);
 A.deepEqual(await stamp(p),c);await dialog(p,named(p,/等到公寓見證結束/,()=>reserved(p,'neighbor')));
 A.match(await reserved(p,'neighbor').textContent(),/失約.*沒有應收/);
 await waiting(p,'fleet','pay');const paid=await stamp(p);
 A.match(await ledger(p).textContent(),/實付 37,000.*實收 61,000.*失約 1/);
 await next(p);await hit(p,'wsPledgeAsk');A(await cmd(p,'wsPledgeMove').isDisabled());
 A.match(await reserved(p,'neighbor').textContent(),/34,400.*少 2,400/);
 await signed(p,'neighbor');await waiting(p,'neighbor','start');await checked(p,'neighbor');await waiting(p,'neighbor','pay');
 await next(p);await hit(p,'wsPledgeAsk');A(await cmd(p,'wsPledgeMove').isEnabled());
 A.match(await reserved(p,'neighbor').textContent(),/35,000/);
 console.log(JSON.stringify({route:'clash then recover',before,paid,c,restored:await stamp(p),sunk:11000,projectNet:24000}));
}
async function noEarly(p){
 await both(p);await next(p);const at=await stamp(p);
 A.match(await compare(p).textContent(),/公寓信用 2/);A.match(await compare(p).textContent(),/沒有提前場/);
 await hit(p,'wsPledgeAsk');
 A(await cmd(p,'wsPledgeMove').isDisabled());A.equal(await cash(p),at[2]);
 A.match(await panel(p).textContent(),/即使信用夠也只能挑一邊/);
 await signed(p,'neighbor');A.match(await dialog(p,pl(p,'Sign','fleet'),false),/同一小時必有一場/);
 await waiting(p,'neighbor','start');await checked(p,'neighbor');await waiting(p,'neighbor','pay');
 console.log(JSON.stringify({route:'alternate week no early despite trust',slot:at,after:await stamp(p)}));
}
async function shortCash(p){
 const before=await boot(p);await hit(p,'wsPledgeBack');
 await dialog(p,cmd(p,'wsGrowBuild'));const b=await stamp(p);A.equal(b[2],before[2]-92000);
 await pledge(p);
 A(await pl(p,'Sign','fleet').isDisabled(),'fleet must be unaffordable');
 const txt=await reserved(p,'fleet').textContent();A.match(txt,/先付 26,000/);
 A(await pl(p,'Sign','neighbor').isEnabled(),'small early-payer still fits');
 A.equal(await p.locator('#receiptToast').evaluate(x=>getComputedStyle(x).visibility),'hidden');
 A.equal(await p.locator('#noticeCount').getAttribute('hidden'),null);
 A.deepEqual(await stamp(p),b);
 console.log(JSON.stringify({route:'capex and liquidity',before,b,urgentNeeds:26000}));
}
async function long(p){
 const before=await boot(p);let low=0,high=0,both=0,regular=2,works=0;
 for(let i=0;i<17;i++){
  if(i>0){await pledge(p);await next(p);}
  if(i%4===0){await bookBoth(p);await waiting(p,'neighbor','start');await checked(p,'neighbor');await waiting(p,'fleet','start');await checked(p,'fleet');both++;}
  else if(i%2){await signed(p,'fleet');await waiting(p,'fleet','start');await checked(p,'fleet');high++;}
  else{await signed(p,'neighbor');await waiting(p,'neighbor','start');await checked(p,'neighbor');low++;}
  await pledge(p);
  if(i%4===0)await waiting(p,'neighbor','pay');
  await waiting(p,i%4===0||i%2?'fleet':'neighbor','pay');
  const cash0=await cash(p);
  // Play operating weeks between larger five-week quotes, not a passive cash injection.
  if(i<16){
   await hit(p,'wsPledgeBack');
   if(cash0>=145000&&!await cmd(p,'wsGrowExit').count()&&!await named(p,/等工位完工/).count())await dialog(p,cmd(p,'wsGrowBuild'));
   for(let j=0;j<3;j++){
    if(!await cmd(p,'wsGrowAccept').count())await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer),7);
    if(await cmd(p,'wsGrowInspect').isDisabled()){await menu(p,'time');await hit(p,'rest');await growth(p);}
    await booking(p,'auto',await cmd(p,'wsGrowExit').count()>0?'self':'rent');
    regular++;await payment(p);
    if(await cash(p)<23000){await wage(p);works++;await growth(p);}
   }
  }
  if(i%2===0)console.log(JSON.stringify({checkpoint:i,at:await stamp(p),regular,low,high,both,works}));
 }
 const after=await stamp(p);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A(after[0]>=562&&after[2]-60000>=1000000,{after,regular});
 console.log(JSON.stringify({route:'actual complete',before,after,net:after[2]-60000,low,high,both,regular,works,property:0,vehicleRental:0,debt:0}));
}
const cases={neighbor:[320,p=>mainRoute(p,'neighbor')],fleet:[1280,p=>mainRoute(p,'fleet')],both:[390,both],clash:[1280,clash],shortCash:[390,shortCash],noEarly:[390,noEarly],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):['neighbor','fleet','both','clash','shortCash','noEarly']).map(async id=>{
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
