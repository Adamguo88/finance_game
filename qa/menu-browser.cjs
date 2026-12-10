'use strict';
const {chromium}=require('playwright'),path=require('node:path');
const {url,A,where,panel,cmd,named,hit,stamp,cash,day,menu,name,go,dialog,until,clock}=require('./manager-browser.cjs');
const {prepare,build,stock,runShift,runPair,pane}=require('./store-browser.cjs');
const board=p=>p.locator('#season-board'),pickPlan=p=>p.locator('[data-task=season-pick]'),sellPlan=p=>p.locator('[data-task=season-sell]');
const slot=(p,k)=>panel(p).locator('.filledSlot[data-value="meal:'+k+'"]');
const D=1440,minute=t=>Number(t.split(':')[0])*60+Number(t.split(':')[1]),T={am:'早餐',noon:'午餐',dinner:'晚餐',pm:'宵夜'};
const bid={am:'seasonRice',noon:'seasonLunch',dinner:'seasonFish',pm:'seasonSoup'};
async function form(p,via='store'){
 if(await board(p).isVisible())return;
 if(via==='store'){
  await go(p,'high');const start=await stamp(p);
  await name(p,/去市場看限定菜/);await board(p).waitFor();A.deepEqual(await stamp(p),start);
 }else{await go(p,'market');await hit(p,'menuOpen');await board(p).waitFor();}
}
async function setup(p,warm=0,concept='day'){
 const ready=await prepare(p),store=await build(p,concept);
 for(let i=0;i<warm;i++)await runPair(p,concept);
 return {ready,store,warm};
}
async function atRotation(p,index,startCycle){
 const desired=startCycle+14*index;
 for(let i=0;i<35;i++){
  await form(p);
  const v=Number(await board(p).getAttribute('data-cycle'));
  A(v<=desired,'should not skip past the requested round');
  if(v===desired)return;
  await clock(p,/到明早 05:00/);
 }
 throw Error('cannot reach season '+index);
}
async function cycle(p){return Number(await board(p).getAttribute('data-cycle'));}
async function view(p){
 const n=async k=>Number(await board(p).getAttribute('data-'+k));
 return {d:(await n('cycle'))+1,m:await board(p).getAttribute('data-meal'),pattern:await n('pattern'),state:await board(p).getAttribute('data-state'),paid:await n('paid'),sold:await n('sold'),revenue:await n('revenue')};
}
async function startBook(p){
 const re=/等到開放預付/;
 await until(async()=>await cmd(p,'menuBook').isEnabled(),()=>name(p,re),5);
}
async function toPickup(p,choice,n){
 const re=/等到市場出貨/;
 await until(async()=>choice==='box'?await cmd(p,'menuPick').isEnabled()&&await cmd(p,'menuPick').isVisible():await named(p,new RegExp('^現買 '+n+' 份')).isEnabled(),()=>name(p,re),6);
}
async function doDeal(p,mode='box',n=12,checks=false){
 await form(p);const o=await view(p);
 let paidFrom,paidAfter,quoted,read;
 if(mode==='box'){
  await startBook(p);paidFrom=await stamp(p);const b=cmd(p,'menuBook');
  quoted=Number((await b.textContent()).match(/36 份｜([\d,]+)/)[1].replaceAll(',',''));
  if(checks){const warning=await dialog(p,b,false);A.match(warning,/逾時不退/);A.deepEqual(await stamp(p),paidFrom);}
  await dialog(p,b);paidAfter=await stamp(p);A.equal(paidAfter[2],paidFrom[2]-quoted);
  if(checks){
   await menu(p,'bag');A.equal(await slot(p,bid[o.m]).count(),0,'prepaid is not on hand');
   await menu(p,'plan');A(await pickPlan(p).isVisible());const nav=await stamp(p);
   await name(p,/去限定菜櫃台/,()=>pickPlan(p));await board(p).waitFor();A.deepEqual(await stamp(p),nav);
  }
 }
 await toPickup(p,mode,n);
 const before=await stamp(p);
 if(mode==='box')await hit(p,'menuPick');else await name(p,new RegExp('^現買 '+n+' 份'));
 const after=await stamp(p);
 if(mode==='box')A.equal(after[2],before[2]);else A(after[2]<before[2]);
 const pre=await view(p);
 A.equal(pre.state,'picked');
 if(checks){
  if(process.env.PROOF_DIR){
   await p.screenshot({path:path.join(process.env.PROOF_DIR,'panel-'+p.viewportSize().width+'.png')});
   await panel(p).evaluate(el=>{el.scrollTop=0;});
   await p.screenshot({path:path.join(process.env.PROOF_DIR,'top-'+p.viewportSize().width+'.png')});
  }
  A.equal(await cmd(p,'menuBook').count(),0);
  const nav=await stamp(p);await menu(p,'bag');A(await slot(p,bid[o.m]).isVisible());await hit(p,'itemSlot','meal:'+bid[o.m]);A.match(await panel(p).textContent(),/打烊報廢/);
  await menu(p,'plan');A(await sellPlan(p).isVisible());await name(p,/前往 坡地/,()=>sellPlan(p));await pane(p).waitFor();A.deepEqual(await stamp(p),nav);
 }else{
  await name(p,/去坡地正式店｜開對應餐班/);await pane(p).waitFor();A.deepEqual(await stamp(p),after);
 }
 const shift=await runShift(p,o.m);
 const testTime=await stamp(p);
 if(testTime[1]!=='02:00'&&testTime[1]!=='10:00'&&testTime[1]!=='14:00'&&testTime[1]!=='20:30')A(testTime[0]>=o.d);
 await menu(p,'notices');await name(p,/限定菜結算/);
 const data=(await panel(p).textContent()).match(/進 (\d+) 份，實售 (\d+) 份、報廢 (\d+) 份。實收 ([\d,]+) 減整批貨款 ([\d,]+) ＝ (-?[\d,]+)/);
 A(data,'real settlement is visible at notification');
 const [,bought,sold,waste,revenue,paid,margin]=data.map((x,i)=>i?Number(x.replaceAll(',','')):x);
 read={bought,sold,waste,revenue,paid,margin};A.equal(bought,sold+waste);A.equal(margin,revenue-paid);A.equal(bought,mode==='box'?36:n);
 if(checks){
  await menu(p,'bag');A.equal(await slot(p,bid[o.m]).count(),0);
  await form(p);
  if((await view(p)).d===o.d)A.equal(await cmd(p,'menuPick').count(),0);
  await hit(p,'menuBack');A(await cmd(p,'marketCategory','breakfast').count());A(await cmd(p,'menuOpen').isVisible());
 }
 return {o,mode,paidFrom,paidAfter,before,after,shift,read};
}
async function strong(p,mode){
 const base=await setup(p,2);await form(p);
 const sale=await doDeal(p,mode,24,true);A.equal(sale.o.pattern,0);A.equal(sale.o.m,'am');A(sale.read.margin>0);
 console.log(JSON.stringify({route:'first festival '+mode,base,sale}));
}
async function quiet(p,mode){
 const base=await setup(p,5);await form(p);const first=await cycle(p);
 await atRotation(p,1,first);
 const sale=await doDeal(p,mode,12,true);A.equal(sale.o.pattern,1);A.equal(sale.o.m,'noon');
 A(mode==='box'?sale.read.margin<0:sale.read.margin>0);
 console.log(JSON.stringify({route:'quiet market '+mode,base,sale}));
}
async function missed(p){
 const base=await setup(p,3);await form(p);await startBook(p);const start=await stamp(p);
 await dialog(p,cmd(p,'menuBook'));const paid=await stamp(p);await toPickup(p,'box');
 await clock(p,/過 1 小時/);await clock(p,/過 15 分鐘/);
 const before=await stamp(p);A.equal(before[1],'05:15');await menu(p,'time');
 const b=named(p,/過 1 小時/),warning=await dialog(p,b,false);A.match(warning,/最後可開始取貨/);A.deepEqual(await stamp(p),before);
 await dialog(p,b);const after=await stamp(p);A.equal(after[2],before[2]);
 await form(p,'market');A.equal((await view(p)).state,'missed');A.equal(await cmd(p,'menuPick').count(),0);
 await menu(p,'bag');A.equal(await slot(p,'seasonRice').count(),0);
 await menu(p,'notices');await name(p,/整箱預付未能取貨/);A.match(await panel(p).textContent(),/沒有入庫或再次扣款/);
 console.log(JSON.stringify({route:'preview, cancel skip, then abandon paid pickup without double charge',base,start,paid,before,after,warning}));
}
async function expiry(p){
 const base=await setup(p,3);await form(p);await toPickup(p,'spot',12);await name(p,/^現買 12 份/);const stocked=await stamp(p);
 await name(p,/去坡地正式店｜開對應餐班/);await pane(p).waitFor();
 await until(async()=>await day(p)>stocked[0],()=>clock(p,/到明早 05:00/),4);const after=await stamp(p);A(after[2]<=stocked[2]);await menu(p,'bag');A.equal(await slot(p,'seasonRice').count(),0);
 await menu(p,'notices');await name(p,/限定菜未售報廢/);A.match(await panel(p).textContent(),/已在進貨時付過/);
 console.log(JSON.stringify({route:'all spot stock perishes if player chooses not to serve',base,stocked,after}));
}
async function sunset(p,which='dinner'){
 const base=await setup(p,8,'night');await form(p);const first=(base.store.ready[0]-1)+8;
 await atRotation(p,which==='pm'?3:2,first);
 const sale=await doDeal(p,which==='pm'?'box':'spot',12,true);
 A.equal(sale.o.m,which);
 if(which==='pm')A.equal(sale.shift.closed[0],sale.o.d+1);
 if(which==='dinner')A.equal(sale.o.pattern,2);
 console.log(JSON.stringify({route:which==='pm'?'late snack can sell across midnight':'dinner demand only after the audience leaves',base,sale}));
}
async function long(p){
 const base=await setup(p,3);
 let rounds=0,used=0,idle=0,topups=0,firstMillion=null,lastExam=null,dayMenu='day',changed=false,indoor=0;
 const choices=[],ordinaryStart=await stamp(p);
 while(await day(p)<575||await cash(p)<1080000){
  A(++rounds<230);
  let now=await stamp(p);const today=now[0],balance=now[2];
  await form(p);
  const o=await view(p),next=o.d-today,already=choices.some(v=>v.date===o.d);
  if(today>=282&&!changed&&next>=2&&!already){
   await go(p,'high');
   if(await cmd(p,'storeFlip','night').isEnabled()){
    await dialog(p,cmd(p,'storeFlip','night'));
    await until(async()=>await pane(p).getAttribute('data-concept')==='night',()=>name(p,/等新菜單生效/),5);
    changed=true;dayMenu='night';continue;
   }
  }
  const staff=time=>time<=15*60;
  const morning=minute(now[1])<({am:225,noon:585,dinner:945,pm:1145})[o.m];
  if(!already&&balance>42500&&(next>=1||next===0&&morning)&&(next<=3||balance>=1230000)){
   if(dayMenu==='night'&&o.pattern===0&&o.m==='noon')A.match(await board(p).textContent(),/不是夜市小館主打/);
   const mode=o.pattern===0&&next>=1&&(next!==1||staff(minute(now[1])))?'box':'spot';
   const n=o.pattern===0?24:12;
   const sale=await doDeal(p,mode,n,false);
   const event={date:o.d,pattern:o.pattern,meal:o.m,mode,...sale.read,game:sale.shift.closed};
   choices.push(event);console.log(JSON.stringify({type:'campaign',...event}));
  }else if(balance<1230000||today>=568){
   lastExam=await runPair(p,dayMenu,{flex:true});used++;if(Math.min(lastExam.stockA.size,lastExam.stockB.size)<36&&balance>=67000)topups++;
  }else{
   await clock(p,already||next<1?/到明早 05:00/:/等一週同一時刻/);idle++;
  }
  now=await stamp(p);if(now[2]>=1000000)firstMillion??=now;
 }
 const end=await stamp(p);
 await go(p,'high');const sh=Number(await pane(p).getAttribute('data-shifts')),units=Number(await pane(p).getAttribute('data-units'));
 indoor=(await pane(p).textContent()).match(/累計實收[^。]*/)?.[0];
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A(changed);A(choices.length>=16);A.equal(new Set(choices.map(v=>v.meal)).size,4);A(choices.some(v=>v.mode==='box')&&choices.some(v=>v.mode==='spot'));
 console.log(JSON.stringify({route:'long actual rotating menus without external tools or credit',base,ordinaryStart,firstMillion,lastExam,changed,rounds,used,idle,topups,choices,sh,units,indoor,end,net:end[2]-60000,loans:0,rent:0,workshop:0,arrears:0}));
}
async function capacityExit(p){
 const base=await setup(p,3);await form(p);await startBook(p);
 await dialog(p,cmd(p,'menuBook'));await toPickup(p,'box');
 await hit(p,'menuBack');await stock(p,'noon',36);await stock(p,'noon',6);
 await hit(p,'marketCategory','all');await hit(p,'marketCategory','breakfast');
 await name(p,/看這餐限定菜/);await board(p).waitFor();
 const before=await stamp(p);
 A(await cmd(p,'menuPick').isDisabled());A.match(await cmd(p,'menuPick').textContent(),/冰櫃空間不足/);
 await name(p,/去坡地正式店｜開對應餐班/);await pane(p).waitFor();A.deepEqual(await stamp(p),before);
 const warning=await dialog(p,cmd(p,'storeExit'));A.match(warning,/限定菜不退/);
 const after=await stamp(p);A.equal(after[2],before[2]);
 await menu(p,'notices');await name(p,/整箱預付未能取貨/);A.match(await panel(p).textContent(),/正式店已撤出/);
 await menu(p,'bag');A.equal(await slot(p,'seasonRice').count(),0);A(await slot(p,'bento').isVisible());
 console.log(JSON.stringify({route:'normal inventory crowds paid box; closing restaurant forfeits only that box',base,before,after}));
}
const cases={capacity:[430,capacityExit],long:[1280,long],strongBox:[390,p=>strong(p,'box')],strongSpot:[1280,p=>strong(p,'spot')],quietBox:[1280,p=>quiet(p,'box')],quietSpot:[320,p=>quiet(p,'spot')],missed:[320,missed],expiry:[1280,expiry],sunset:[390,sunset],midnight:[1280,p=>sunset(p,'pm')]};
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const requests=process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long');
  const results=await Promise.allSettled(requests.map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(15000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,1500));throw e;}
   finally{await p.close();}
  }));
  for(const r of results)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
module.exports={form,setup,atRotation,startBook,toPickup,doDeal,view};
