'use strict';
const {chromium}=require('playwright');
const {url,A,panel,where,cmd,click,hit,named,stamp,menu,go,dialog,name,until,season,clock,cash,day}=require('./manager-browser.cjs');
const {service,goals,choose,meal}=require('./goal-browser.cjs');
const pane=p=>p.locator('#pair-pane');
const book=(p,k)=>cmd(p,'pairBook',k);
const pick=(p,k)=>cmd(p,'pairPick',k);
const leg=(p,k)=>p.locator('[data-pair-leg='+k+']');
const state=p=>pane(p).getAttribute('data-state');
const shortcuts=(p,k)=>panel(p).locator('[data-task='+k+']').getByRole('button');
async function pair(p){
 await go(p,'market');if(!await pane(p).count())await hit(p,'pairOpen');await pane(p).waitFor();
}
async function unlocked(p){
 const first=await service(p,false,true),before=await stamp(p);
 await menu(p,'notices');await name(p,/市場新合作｜兩餐共用一車/);
 await name(p,/去共車簿/);await pane(p).waitFor();A.deepEqual(await stamp(p),before);
 A(await book(p,'day-bundle').isDisabled(),'rain loss must be fixed or backed up first');
 await name(p,/去目前攤位/);await where(p,'shop').waitFor();A.deepEqual(await stamp(p),before);
 await hit(p,'repair','shop');const after=await stamp(p);A.deepEqual(after,[86,"07:00",before[2]-24000+2560]);
 await goals(p);await choose(p,'reserve'); // A new plan must not erase the original earned eligibility.
 await pair(p);A(await book(p,'day-bundle').isEnabled());
 return {first:first.result.end,before,after};
}
async function sign(p,term,fee){
 const before=await stamp(p);
 A.match(await dialog(p,book(p,term),false),/不退/);A.deepEqual(await stamp(p),before);
 await dialog(p,book(p,term));A.equal(await state(p),'open');
 const after=await stamp(p);A.deepEqual(after,[before[0],before[1],before[2]-fee]);
 A.equal(await panel(p).locator('[data-key=pairBook]').count(),0);
 return after;
}
async function marketRoute(p){
 const before=await stamp(p);
 await menu(p,'plan');await click(p,shortcuts(p,'pair-pick'));
 await pane(p).waitFor();A.deepEqual(await stamp(p),before);
}
async function collect(p,k,label,amount){
 await marketRoute(p);
 await until(async()=>await pick(p,k).isEnabled(),()=>name(p,new RegExp('等到 '+label+'點收開始')),8);
 const before=await stamp(p);
 await hit(p,'pairPick',k);
 const after=await stamp(p);A.equal(after[0],before[0]);
 A.equal(after[2],before[2]-amount);
 A.equal(await leg(p,k).getAttribute('data-picked'),'true');
 A.equal(await pick(p,k).count(),0);
 return {before,after};
}
const titles={am:'早餐',noon:'午餐',dinner:'晚餐',pm:'宵夜'};
async function shift(p,k,from='pair',openOnly=false){
 const pre=await stamp(p);
 if(from==='pair'){await pane(p).waitFor();await name(p,/去目前攤位/);}
 else if(from==='normal'){await name(p,/去我的攤位/);}
 else{await menu(p,'plan');await click(p,shortcuts(p,'pair-stall'));}
 await where(p,'shop').waitFor();A.deepEqual(await stamp(p),pre);
 if(from==='pair'&&k==='dinner'&&!openOnly){
  await name(p,/回批發市場共車簿/);await pane(p).waitFor();A.deepEqual(await stamp(p),pre);
  await name(p,/去目前攤位/);await where(p,'shop').waitFor();A.deepEqual(await stamp(p),pre);
 }
 await until(async()=>await cmd(p,'hire',k).count()>0,()=>name(p,new RegExp('等到'+titles[k]+'備餐')),8);
 await hit(p,'hire',k);const start=await stamp(p);
 if(openOnly)return {start};
 await until(async()=>!(await p.locator('#objective').isVisible())||!(await p.locator('#objective').textContent()).includes('員工顧'+titles[k]),()=>clock(p,/等員工收攤/),9);
 const end=await stamp(p);return {start,end};
}
async function finish(p,result){
 await pair(p);
 await until(async()=>await state(p)!=='open',()=>name(p,/等到共車對帳/),8);
 A.equal(await state(p),result);
 const text=await panel(p).textContent(),time=await stamp(p);
 await menu(p,'notices');await name(p,result==='met'?/共車結算｜兩餐都售夠/:/共車結算｜沒有兩餐都售夠/);
 await name(p,/去共車簿/);await pane(p).waitFor();
 A.deepEqual(await stamp(p),time);
 return {time,text:text.match(/早餐實售[^。]*|晚餐實售[^。]*/)?.[0],detail:text.match(/共車實收[^。]*/)?.[0]};
}
async function dayBundle(p,silent=false){
 const setup=await unlocked(p),signed=await sign(p,'day-bundle',1000);
 const got=await collect(p,'am','早餐',9960);
 A.equal(await leg(p,'noon').getAttribute('data-picked'),'true');
 const breakfast=await shift(p,'am','planner');
 const lunch=await shift(p,'noon','planner');
 const result=await finish(p,'met');A.match(result.text,/早餐實售 12 份；午餐實售 12 份/);
 A(await book(p,'day-bundle').isDisabled());
 if(!silent)console.log(JSON.stringify({route:'book once, collect both, actually sell two meals',setup,signed,got,breakfast,lunch,result}));
 return result;
}
async function mixed(p,miss=false){
 const setup=await unlocked(p),signed=await sign(p,'night-split',1700);
 if(!miss&&process.env.PAIR_SHOT)await p.screenshot({path:process.env.PAIR_SHOT});
 const dinnerStock=await collect(p,'dinner','晚餐',6600),evening=await shift(p,'dinner','pair',!miss);
 await pair(p);
 let nightStock,night;
 if(miss){
  const pre=await stamp(p);
  const skip=panel(p).getByRole('button',{name:/等到共車對帳/});
  A.match(await dialog(p,skip,false),/跳過宵夜共車點收/);A.deepEqual(await stamp(p),pre);
  // Deliberately let pickup pass via the short clock control, not the whole day.
  await menu(p,'time');await dialog(p,named(p,/過 1 小時/));
  await pair(p);A(await pick(p,'pm').isDisabled());
  await hit(p,'pairBack');await hit(p,'marketCategory','ingredients');await hit(p,'ingredientMode','pm');
  await name(p,/買 12 份宵夜食材/);
  // Same night, ordinary purchases can still sell without satisfying this agreement.
  night=await shift(p,'pm','normal');
 }else{
  nightStock=await collect(p,'pm','宵夜',4680);A.equal(nightStock.before[1],'20:00');
  A.match(await p.locator('#objective').textContent(),/員工顧晚餐/);
  await clock(p,/等員工收攤/);await pair(p);night=await shift(p,'pm');
 }
 const result=await finish(p,miss?'missed':'met');
 A.match(result.text,miss?/晚餐實售 12 份；宵夜實售 0 份/:/晚餐實售 12 份；宵夜實售 12 份/);
 A.equal(await day(p),88,'night batch can sell past midnight');
 if(miss)A(await book(p,'night-split').isDisabled());
 console.log(JSON.stringify({route:miss?'skip second payment, still sell ordinary meals, no fictitious fulfilment':'split pickup with two real cash spends and overnight sales',setup,signed,dinnerStock,evening,nightStock,night,result}));
 return result;
}
async function cancel(p){
 const setup=await unlocked(p),signed=await sign(p,'night-bundle',1000);
 await dialog(p,cmd(p,'pairCancel'));const after=await stamp(p);
 A.deepEqual(after,signed);A.equal(await state(p),'cancelled');
 A(await book(p,'night-bundle').isDisabled());
 await hit(p,'pairBack');await hit(p,'marketCategory','dinner');
 A(await panel(p).getByRole('button',{name:/進 12 份 滷肉飯套餐/}).isEnabled());
 console.log(JSON.stringify({route:'early exit retains only fee, ordinary market still works',setup,signed,after}));
}
async function morningSplit(p){
 const setup=await unlocked(p),signed=await sign(p,'day-split',1700);
 const am=await collect(p,'am','早餐',3240);await shift(p,'am');
 const noon=await collect(p,'noon','午餐',6720);await shift(p,'noon');
 const result=await finish(p,'met');A.equal(result.time[2]-setup.after[2],7140);
 console.log(JSON.stringify({route:'same morning with two handoffs, compare bundle',setup,signed,am,noon,result}));
}
async function baseline(p){
 const setup=await unlocked(p);
 await clock(p,/到明早 05:00/);const before=await stamp(p);A.deepEqual(before,[87,'05:00',95000]);
 const am=await meal(p,0),noon=await meal(p,1);A.deepEqual([am.sold,noon.sold],[12,12]);
 const after=await stamp(p);A.equal(after[2]-before[2],5960);
 console.log(JSON.stringify({route:'same day ordinary market, same goods/shift types/24 actual sales',setup,before,am,noon,after,profit:after[2]-before[2]}));
}
async function rainTrade(p,term){
 const setup=await unlocked(p);
 await clock(p,/到明早 05:00/);await pair(p);
 A.match(await pane(p).textContent(),/預報 第 88 天 09:00 暴雨/);
 const bundle=term==='bundle',signed=await sign(p,'day-'+term,bundle?1000:1700);
 const stock=await collect(p,'am','早餐',bundle?9960:3240);await shift(p,'am','pair',true);
 await clock(p,/等員工收攤/);
 const cut=await stamp(p);A.deepEqual(cut.slice(0,2),[88,'09:00']);
 await go(p,'shop');A(await cmd(p,'repair','shop').isEnabled());A.equal(await cmd(p,'hire','noon').count(),0);
 if(!bundle){
  await marketRoute(p);await name(p,/等到 午餐點收開始/);
  A(await pick(p,'noon').isDisabled());A.match(await panel(p).textContent(),/目前沒有可用攤位/);
  A.match(await dialog(p,named(p,/等到共車對帳/)),/會跳過午餐共車點收/);
 }
 const result=await finish(p,'missed');A.match(result.text,/早餐實售 12 份；午餐實售 0 份/);
 A.equal(result.time[2]-setup.after[2],bundle?-2960:3060);
 console.log(JSON.stringify({route:'same storm, '+term+' does not force noon payment',setup,signed,stock,cut,result}));
}
async function locked(p){
 const out=await service(p,true,true);await go(p,'market');A.equal(await cmd(p,'pairOpen').count(),0);
 console.log(JSON.stringify({route:'rent and work plus one meal never unlock',result:out.result.end}));
}
async function long(p){
 const first=await dayBundle(p,true);
 await name(p,/去目前攤位/);await where(p,'shop').waitFor();await hit(p,'raise');
 const raised=await stamp(p);
 A.equal(raised[2],first.time[2]-4500);await pair(p);
 await until(async()=>!await named(p,/等到可再留位/).count(),()=>name(p,/等到可再留位/),7);
 A(await book(p,'night-bundle').isDisabled());const beforeRepair=await stamp(p);
 await name(p,/去目前攤位/);await where(p,'shop').waitFor();await hit(p,'repair','shop');
 const repaired=await stamp(p);A.equal(repaired[2],beforeRepair[2]-12000);
 await pair(p);A(await book(p,'night-bundle').isEnabled());

 const secondSigned=await sign(p,'night-bundle',1000);
 const got=await collect(p,'dinner','晚餐',11280);await shift(p,'dinner');await shift(p,'pm','planner');
 const second=await finish(p,'met');
 const seed=await season(p,'self');
 let rounds=0;
 while(await day(p)<567||await cash(p)<1060000){await season(p,'wide');rounds++;A(rounds<27);}
 const beforeFinal=await stamp(p);await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 await pair(p);A.deepEqual(await stamp(p),beforeFinal);
 if(await book(p,'day-bundle').isDisabled()){
  await name(p,/去目前攤位/);await where(p,'shop').waitFor();await hit(p,'repair','shop');await pair(p);
 }
 const end=await stamp(p);
 A(await book(p,'day-bundle').isEnabled());A(end[2]>=1060000);
 console.log(JSON.stringify({route:'two real supply terms then 80+ weeks, co-op remains optional',first,raised,beforeRepair,repaired,secondSigned,got,second,seed:seed.end,rounds,beforeFinal,end,net:end[2]-60000,loans:0,arrears:0}));
}
const cases={bundle:[390,dayBundle],split:[320,p=>mixed(p)],miss:[1280,p=>mixed(p,true)],cancel:[390,cancel],locked:[1280,locked],baseline:[1280,baseline],morning:[1280,morningSplit],rainbundle:[1280,p=>rainTrade(p,'bundle')],rainsplit:[390,p=>rainTrade(p,'split')],long:[1280,long]};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const jobs=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long')).map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(16000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,2900));throw e;}
   finally{await p.close();}
  }));
  for(const r of jobs)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
