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
const board=p=>p.locator('#cap-board'), term=p=>p.locator('#cap-term');
const row=(p,i)=>p.locator('[data-cap-slot="'+i+'"]');
async function cp(p){
 await go(p,'garage');
 if(!(await board(p).count())){await growth(p);await hit(p,'capOpen');}
}
async function gp(p){
 await go(p,'garage');
 if(await board(p).count())await hit(p,'capBack');else await growth(p);
}
async function clk(p,re){await menu(p,'time');await name(p,re);}
async function owned(p){
 const intro=await start(p);
 for(let i=0;i<3;i++){
  if(i)await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  await booking(p,'auto','rent');await payment(p);
 }
 for(let i=0;i<12&&await cash(p)<178000;i++){await wage(p);await growth(p);}
 const cashAt=await stamp(p);A(cashAt[2]>=178000,cashAt);
 await dialog(p,cmd(p,'wsGrowBuild'));
 await until(async()=>await cmd(p,'wsGrowExit').count()>0,()=>name(p,/等工位完工/));
 A.match(await desk(p).textContent(),/驗收 3 批/);
 await cp(p);
 return {intro,cashAt,at:await stamp(p)};
}
async function join(p,key,prove=false){
 await cp(p);const b=await stamp(p),btn=cmd(p,'capSign',key);
 const deposit=key==='dealer'?18000:12000;
 A.match(await btn.textContent(),new RegExp(deposit.toLocaleString('en-US')));
 if(prove){A.match(await dialog(p,btn,false),/三個檔期.*保證款/);A.deepEqual(await stamp(p),b);}
 await dialog(p,btn);
 A.equal(await cash(p),b[2]-deposit);A.equal((await stamp(p))[1],b[1]);
 return {before:b,after:await stamp(p)};
}
async function next(p,i,second=false){
 await cp(p);const original=await row(p,i).textContent();
 await until(async()=>!(await named(p,/到這一約可以接案/).count()),()=>name(p,/到這一約可以接案/),6);
 await gp(p);A.match(await offer(p).textContent(),new RegExp(second?['地下室設備','自辦活動','年度保全'][i]:i===0?'第一批交車|第一棟公寓':i===1?'換車展|第二棟公寓':'月底盤點|最後一棟'));
 return original;
}
async function make(p,by='self'){
 if(await cmd(p,'wsGrowInspect').isDisabled()){await clk(p,/休息 6 小時/);await gp(p);}
 await hit(p,'wsGrowInspect');
 const risk=/試機時會被退回|無法通過點交|分批備料能過/.test(await offer(p).textContent());
 await hit(p,'wsGrowAccept');await choose(p,by,risk?'matched':'basic');await ready(p);
}
async function verify(p,hold=true){
 const check=cmd(p,'wsGrowCheck');
 if(await named(p,/等客戶到驗收窗/,q).count()){
  A(await check.isDisabled());A.match(await q(p).textContent(),/提早完工也必須等/);
  await until(async()=>!(await check.isDisabled()),()=>name(p,/等客戶到驗收窗/,q),5);
 }
 if(hold){
  const pre=await stamp(p);await menu(p,'plan');
  const task=panel(p).locator('[data-task="growth-job"]');
  A.match(await task.textContent(),/需要本人試機/);await click(p,task.locator('[data-key=planGo]'));await where(p,'garage').waitFor();
  A.deepEqual(await stamp(p),pre);
 }
 await hit(p,'wsGrowCheck');A(await p.locator('[data-growth-pay]').count()>0);
}
async function receive(p,expect){
 const pending=p.locator('[data-growth-pay]').filter({hasText:expect.toLocaleString('en-US')});
 A(await pending.count());
 await until(async()=>!(await pending.count()),()=>name(p,/等這筆款入帳/,()=>pending),5);
}
async function getBond(p){
 await cp(p);const before=await stamp(p);A.match(await term(p).textContent(),/保證款還沒退/);
 await until(async()=>!(await named(p,/等保證款實退/).count()),()=>name(p,/等保證款實退/),4);
 return [before,await stamp(p)];
}
async function dealer(p,move=false){
 const seed=await owned(p),joined=await join(p,'dealer',true),traces=[];
 for(let i=0;i<3;i++){
  const quote=await next(p,i);
  const paidBefore=await stamp(p);await make(p);
  let movedWindow=null;
  if(i===0&&move){
   A(await cmd(p,'wsGrowCheck').isDisabled());const b=await stamp(p);
   await cp(p);A.match(await dialog(p,cmd(p,'capMove'),false),/少 5,400/);A.deepEqual(await stamp(p),b);
   await dialog(p,cmd(p,'capMove'));A.deepEqual(await stamp(p),b);
   movedWindow=await row(p,i).textContent();A.match(movedWindow,/83,800/);A.doesNotMatch(quote,/83,800/);
   A.equal(await cmd(p,'capMove').count(),0);
   await gp(p);A.match(await q(p).textContent(),/83,800/);
  }
  await verify(p,i===0);
  const paidAfter=await stamp(p),expected=[move?83800:89200,92700,94100][i];
  await receive(p,expected);
  traces.push({slot:i+1,quote,paidBefore,paidAfter,receivedAt:await stamp(p),movedWindow});
 }
 await gp(p);await cp(p);
 // The last wait-for-customer may have passed the earlier refund already.
 if(await named(p,/等保證款實退/).count())await getBond(p);
 A.match(await term(p).textContent(),/實退 18,000.*履約 3／3；失約 0/);
 A.match(await panel(p).textContent(),/車行信任 3｜本次報價需留 13,500/);
 A.match(await panel(p).textContent(),/第 2 期.*外縣市車隊的隔日整備/);
 A.match(await cmd(p,'capSign','dealer').textContent(),/兩輪自由排程/);
 console.log(JSON.stringify({route:move?'dealer completes after one day reschedule':'dealer complete on tight times',seed,joined,traces,final:await stamp(p)}));
}
async function skipGuess(p,t,accept){
 const messages=[];
 const hear=async d=>{messages.push(d.message());await (accept?d.accept():d.dismiss());};
 p.on('dialog',hear);
 try{await click(p,t);return messages;}finally{p.off('dialog',hear);}
}
async function loss(p){
 const seed=await owned(p),joined=await join(p,'dealer');const stages=[];
 for(let i=0;i<2;i++){
  await next(p,i);await cp(p);
  let shown=false;
  for(let a=0;a<5&&!(await row(p,i).textContent()).includes('失約');a++){
   const b=await stamp(p),t=named(p,/到這一約驗收截止/);
   if(i===0&&!shown){
    const list=await skipGuess(p,t,false);
    if(list.length){A.match(list[0],/扣最多 6,000/);shown=true;A.deepEqual(await stamp(p),b);}
    if(!list.length)continue; // stopped at a storm first
   }
   const list=await skipGuess(p,t,true);if(list.length){A.match(list[0],/扣最多 6,000/);shown=true;}
  }
  A.match(await row(p,i).textContent(),/失約.*已扣 6,000/);A(shown);
  stages.push(await stamp(p));
 }
 A.match(await term(p).textContent(),/履約 0／3；失約 2/);
 A.match(await row(p,2).textContent(),/已取消/);
 const [b,paid]=await getBond(p);A.equal(paid[2],b[2]+6000);
 A.match(await panel(p).textContent(),/車行信任 -2｜本次報價需留 21,000/);
 await gp(p);if(await cmd(p,'wsGrowAccept').count()===0)await name(p,/看下週的工坊報價/,offer);
 A(await cmd(p,'wsGrowAccept').count());A.doesNotMatch(await offer(p).textContent(),/陳建宏｜月底盤點前交還設備/);
 const ordinaryAfter=await stamp(p);
 await booking(p,'auto','self');await payment(p);const recovered=await stamp(p);
 A(recovered[2]>ordinaryAfter[2]);
 console.log(JSON.stringify({route:'missed twice with no accepted case',seed,joined,stages,b,paid,ordinaryAfter,recovered}));
}
async function community(p,bench='self'){
 const seed=await owned(p),joined=await join(p,'community'),traces=[];
 for(let i=0;i<3;i++){
  const quote=await next(p,i);const before=await stamp(p);
  await make(p,bench);await verify(p,i===0);
  const after=await stamp(p),expected=[79900,77600,83500][i];
  const due=await p.locator('[data-growth-pay]').filter({hasText:expected.toLocaleString('en-US')}).getAttribute('data-growth-pay');
  A.equal(Number(due),((after[0]-1)+5)*1440+Number(after[1].split(':')[0])*60+Number(after[1].split(':')[1]));
  traces.push({i,quote,before,after,due});
 }
 await payment(p);await cp(p);if(await named(p,/等保證款實退/).count())await getBond(p);
 A.match(await term(p).textContent(),/實退 12,000.*履約 3／3/);A.match(await panel(p).textContent(),/社區信任 3｜本次報價需留 7,500/);
 console.log(JSON.stringify({route:'community completes with five-day receivables',seed,joined,traces,final:await stamp(p)}));
}
async function standard(p){
 const seed=await owned(p),b=await stamp(p);await hit(p,'capJump','community');A.deepEqual(await stamp(p),b);await hit(p,'capBack');
 A.deepEqual(await stamp(p),b);A.equal(await term(p).count(),0);
 if(!(await cmd(p,'wsGrowAccept').count()))await name(p,/看下週的工坊報價/,offer);
 await booking(p,'auto','self');await payment(p);
 await cp(p);A.equal(await term(p).count(),0);
 console.log(JSON.stringify({route:'view offers yet stay independent',seed,b,final:await stamp(p)}));
}
async function quit(p){
 const seed=await owned(p);await join(p,'community');
 const b=await stamp(p);await dialog(p,cmd(p,'capExit'));
 A.equal(await cash(p),b[2]);A.match(await term(p).textContent(),/現仍留在外面 8,000｜已扣失約 4,000/);
 const [before,end]=await getBond(p);
 A.equal(end[2],before[2]); // next day's weekly living charge 8,000 absorbs the 8,000 refund
 A.match(await term(p).textContent(),/實退 8,000/);
 A.match(await panel(p).textContent(),/社區信任 -1/);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/保證款不是所得.*生活費 8,000/);
 console.log(JSON.stringify({route:'quit early, no cash until next day',seed,b,before,end}));
}
async function capacityVsBreakfast(p,hired){
 const seed=await owned(p),joined=await join(p,'dealer');
 for(let i=0;i<2;i++){await next(p,i);await make(p);await verify(p,false);await receive(p,[89200,92700][i]);}
 await next(p,2);await make(p);
 await clk(p,/到明早 05:00/);A.equal(await day(p),65);
 await go(p,'shop');await hit(p,'lease');
 await go(p,'market');await hit(p,'marketCategory','ingredients');
 await click(p,panel(p).locator('[data-key=stock]').filter({hasText:/12 份/}).first());
 await gp(p);A.match(await q(p).textContent(),/自己顧早餐到 10:00.*45 分鐘/);
 await clk(p,/到明早 05:00/);await go(p,'shop');
 if(!(await cmd(p,'hire','am').count()))await name(p,/等到早餐備餐/);
 const b=await stamp(p);A.deepEqual(b.slice(0,2),[66,'05:00']);
 if(hired){
  await hit(p,'hire','am');A.equal(await cash(p),b[2]-2800);
  await gp(p);await verify(p,false);A.deepEqual((await stamp(p)).slice(0,2),[66,'09:15']);
 }else{
  await hit(p,'open','am');
  await until(async()=>!(await cmd(p,'stop').count()),()=>p.waitForTimeout(750),22);
  A.deepEqual((await stamp(p)).slice(0,2),[66,'10:00']);
  await gp(p);A(await cmd(p,'wsGrowCheck').isDisabled());
  await cp(p);await dialog(p,cmd(p,'capMove'));A.match(await row(p,2).textContent(),/88,700.*|已改期/);
  await gp(p);await verify(p,false);A.deepEqual((await stamp(p)).slice(0,2),[67,'09:15']);
 }
 const check=await stamp(p);
 await receive(p,hired?94100:88700);
 console.log(JSON.stringify({route:hired?'hire at breakfast to keep a firm appointment':'work breakfast personally, miss the short remaining window and renegotiate',seed,joined,b,check,end:await stamp(p)}));
}
async function sharedReferral(p){
 const seed=await owned(p);
 await go(p,'high');await hit(p,'lot','high');await name(p,/開建 出租住宅/);await hit(p,'build');await name(p,/等到完工/);
 async function district(){
  await go(p,'hall');
  if(!(await p.locator('#street-brief').count()))await hit(p,'stOpen');
 }
 await district();await hit(p,'stRead');
 await dialog(p,panel(p).locator('[data-street-deal=space]').getByRole('button',{name:/坡地/}));
 await until(async()=>!(await named(p,/到戲院街開工/).count()),()=>name(p,/到戲院街開工/),4);
 await go(p,'high');await hit(p,'stCheck');await district();
 await until(async()=>!(await named(p,/到戲院街首週結算/).count()),()=>name(p,/到戲院街首週結算/),4);
 await go(p,'high');await hit(p,'stCheck');await district();
 await until(async()=>!(await named(p,/等到街區款實際入帳/).count()),()=>name(p,/等到街區款實際入帳/),5);
 await cp(p);A.match(await panel(p).textContent(),/社區信任 0｜本次報價需留 12,000/);
 await district();await until(async()=>!(await named(p,/到戲院街兩週結束/).count()),()=>name(p,/到戲院街兩週結束/),4);
 await until(async()=>!(await named(p,/等到街區款實際入帳/).count()),()=>name(p,/等到街區款實際入帳/),5);
 const end=await stamp(p);await cp(p);
 A.match(await panel(p).textContent(),/社區信任 0｜本次報價需留 10,500（計入戲院街合作減 1,500）/);
 const b=await stamp(p);await dialog(p,cmd(p,'capSign','community'));A.equal(await cash(p),b[2]-10500);
 console.log(JSON.stringify({route:'earned a real street referral for community collateral',seed,end,after:await stamp(p)}));
}
async function long(p){
 await community(p);
 await gp(p);
 let count=0,reserved=3;
 while(await day(p)<570||await cash(p)<1060000){
  if(!(await cmd(p,'wsGrowAccept').count()))await until(async()=>await cmd(p,'wsGrowAccept').count()>0,()=>name(p,/看下週的工坊報價/,offer));
  if(await cmd(p,'wsGrowInspect').isDisabled()){await clk(p,/休息 6 小時/);await gp(p);}
  await booking(p,'auto','self');await payment(p);count++;
  if(count===5){
   await cp(p);const b=await stamp(p);A.match(await cmd(p,'capSign','community').textContent(),/7,500/);
   A(!(await cmd(p,'capSign','community').isDisabled()));
   await dialog(p,cmd(p,'capSign','community'));A.equal(await cash(p),b[2]-7500);
   const stages=[];
   for(let i=0;i<3;i++){const quote=await next(p,i,true);await make(p);await verify(p,false);stages.push({i,quote,after:await stamp(p)});reserved++;}
   await payment(p);await cp(p);
   if(await named(p,/等保證款實退/).count())await getBond(p);
   A.match(await term(p).textContent(),/第 2 期.*實退 7,500.*履約 3／3/);
   console.log(JSON.stringify({route:'returning community with different jobs and less collateral',b,stages,end:await stamp(p)}));
   await gp(p);
  }
  if(count%10===0)console.log(JSON.stringify({checkpoint:count,at:await stamp(p)}));A(count<85,count);
 }
 const end=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A.equal(reserved,6);
 console.log(JSON.stringify({route:'long with two real capacity seasons before ordinary jobs',end,net:end[2]-60000,regular:count,reserved,borrowed:0,debt:0}));
}
const cases={dealer:[1280,dealer],move:[390,p=>dealer(p,true)],community:[320,community],loss:[390,loss],standard:[1280,standard],quit:[320,quit],referral:[390,sharedReferral],split:[1280,p=>capacityVsBreakfast(p,true)],collision:[390,p=>capacityVsBreakfast(p,false)],long:[1280,long]};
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
