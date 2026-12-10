'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action');
const at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const menu=(p,k)=>p.locator('button[data-menu="'+k+'"]');
const btn=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const pick=(p,name)=>panel(p).getByRole('button',{name});
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const clock=async p=>[await p.locator('#dateText').textContent(),await p.locator('#clock').textContent()].join(' ');
async function open(p,m){if(await p.locator('#game').getAttribute('data-menu')!==m)await menu(p,m).click();await at(p,m).waitFor();}
async function go(p,k){if(await at(p,k).isVisible())return;await open(p,'travel');await btn(p,'travel',k).click();await at(p,k).waitFor();}
const usePlanner=process.argv.includes('--with-planner');
async function planHop(p,selector,destination,passive=false){
 const before=[await clock(p),await cash(p)];await open(p,'plan');
 if(passive&&!await p.locator('.planDates').evaluate(e=>e.open))await p.locator('.planDates summary').click();
 const row=typeof selector==='string'?panel(p).locator('[data-task="'+selector+'"]'):panel(p).locator('.planCard').filter({hasText:selector});
 await row.locator('[data-key=planGo]').click();await at(p,destination).waitFor();
 A.deepEqual([await clock(p),await cash(p)],before);
 console.log(JSON.stringify({milestone:'plan hop zero clock/cash',choice:String(selector),destination,at:before[0],cash:before[1]}));
}
async function accept(p,locator,answer=true){
 const alert=p.waitForEvent('dialog');
 const clicked=locator.click();
 const dialog=await alert;
 const content=dialog.message();
 if(answer)await dialog.accept();else await dialog.dismiss();
 await clicked;return content;
}
async function wages(p){
 await go(p,'job');
 for(let i=0;i<6&&!await btn(p,'work').count();i++)await pick(p,/等下一個排班/).click();
 await btn(p,'work').click();
 const c=await cash(p);
 for(const k of ['job','market','shop','job']){
  await at(p,k).waitFor();
  await btn(p,'workTask',k).click();
 }
 A.equal(await cash(p),c+9000);
}
async function building(p,label,upgrade=false){
 await go(p,'high');await btn(p,'lot','high').click();
 await pick(p,new RegExp('開建 '+label)).click();if(usePlanner&&upgrade)await planHop(p,'prop-prep:high','high');await btn(p,'build').click();
 for(let i=0;i<5&&await pick(p,/等到完工/).count();i++)await pick(p,/等到完工/).click();
 A.match(await panel(p).textContent(),new RegExp(label+' Lv.1'));
 if(upgrade){
  await btn(p,'upgrade','high').click();
  for(let i=0;i<5&&await pick(p,/等到升級完成/).count();i++)await pick(p,/等到升級完成/).click();
  A.match(await panel(p).textContent(),/複合住宅大樓 Lv.2/);
 }
}
const waitRent=p=>pick(p,/等到下筆租金/).click();
async function mobile(b,late){
 const p=await b.newPage({viewport:{width:320,height:700},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=watch(p);
 await p.goto(url);await building(p,'出租住宅');
 A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (20|21|22|23|24|25|26|27|28)/);
 await btn(p,'rent','high').filter({hasText:'約點交'}).tap();
 A(await panel(p).locator('[data-route=car]').isDisabled());
 A.equal(await cash(p),12000);
 A.match(await panel(p).textContent(),/每週 3,520/);
 if(!late)await p.screenshot({path:'qa/tenancy-phone-check.png'});
 const fit=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth,document.getElementById('action').scrollHeight]);
 A(fit[0]<=fit[1]+1);
 await open(p,'time');A.match(await panel(p).textContent(),/房東待辦.*第 5 天 07:00/);
 await pick(p,/處理 坡地屋/).tap();await at(p,'high').waitFor();
 if(late){
  await open(p,'time');
  for(let i=0;i<3;i++)await pick(p,/到明早/).tap();
  const atBefore=await clock(p);
  A.equal(await menu(p,'time').getAttribute('data-due'),'true');
  A.match(await accept(p,pick(p,/到明早/),false),/點交.*租客將取消/);
  A.equal(await clock(p),atBefore);
  A.match(await accept(p,pick(p,/到明早/)),/租客將取消/);
  A.equal(await menu(p,'time').getAttribute('data-due'),'false');
  await go(p,'high');A.match(await panel(p).textContent(),/目前空置/);A.equal(await btn(p,'rent','high').count(),0);
  await pick(p,/等到可以重新招租/).tap();
  A.equal(await cash(p),12000);
  await btn(p,'rent','high').filter({hasText:'委託房仲代管'}).tap();
  for(let i=0;i<4;i++){
   await waitRent(p);
   await open(p,'ledger');
   const found=(await panel(p).textContent()).includes('租金 2,560');
   await go(p,'high');if(found)break;
  }
  await open(p,'ledger');A.match(await panel(p).textContent(),/收到 坡地空地租金 2,560/);
  console.log(JSON.stringify({scenario:'320-wide missed handover then managed',at:await clock(p),cash:await cash(p),managedRent:2560,errors}));
 }else{
  A.match(await accept(p,btn(p,'tenantExtend','high')),/改約/);
  A.match(await panel(p).textContent(),/每週 3,040/);A.equal(await btn(p,'tenantExtend').count(),0);
  const c=await cash(p),t=await clock(p);
  await panel(p).locator('[data-key=tenantCare][data-route=hired]').tap();
  A.equal(await cash(p),c-3100);
  A.match(await panel(p).textContent(),/點交完成/);
  console.log(JSON.stringify({scenario:'320-wide reschedule and hire',atBefore:t,at:await clock(p),cash:await cash(p),cost:3100,rentPerWeek:3040,errors}));
 }
 A.deepEqual(errors,[]);await p.close();
}
function watch(p){
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('network '+r.url());});
 p.setDefaultTimeout(14000);
 return errors;
}
async function retained(p){
 const before=await cash(p);
 await go(p,'dealer');await btn(p,'carRecords','a').click();
 await panel(p).locator('[data-key=carInspect][data-value=a][data-part=tires]').click();
 await btn(p,'carNegotiate','a').click();await accept(p,btn(p,'carBuy','a'));
 A.equal(await cash(p),before-47700);
 await go(p,'garage');
 if(await btn(p,'wsBack').count())await btn(p,'wsBack').click();
 await panel(p).locator('[data-key=carRepair][data-kind=tires]').click();
 A.equal(await cash(p),before-51300);A.equal(await p.locator('[data-owned-car]').count(),1);
}
async function apprentice(p){
 await go(p,'garage');await btn(p,'wsOpen').click();
 await accept(p,btn(p,'wsSign','broker'));
 await btn(p,'wsAccept','referral').click();await btn(p,'wsParts','referral').click();
 await btn(p,'wsWork','referral').click();await pick(p,/等到完工：轉介社區代修/).click();
 A.equal(await cash(p),52000);
 await pick(p,/等入帳：轉介社區代修/).click();A.equal(await cash(p),68000);
 console.log(JSON.stringify({milestone:'repair case funds next asset in same town',at:await clock(p),cash:await cash(p),repairProfit:8000}));
}
async function repeatWorkshop(p){
 await go(p,'garage');
 if(await btn(p,'wsOpen').count())await btn(p,'wsOpen').click();
 A(await btn(p,'wsHaulAccept','supply').isEnabled());
 for(const [id,owed,cost] of [['supply',24800,9400],['fleet',36000,13900]]){
  const c=await cash(p);
  await btn(p,'wsHaulAccept',id).click();
  if(usePlanner)await planHop(p,'haul','garage');
  await panel(p).locator('[data-key=wsHaulSend][data-by=self]').click();
  A.equal(await cash(p),c-cost);
  A.match(await panel(p).textContent(),/簽收，尚未入帳/);
  for(let i=0;i<4&&await pick(p,/等社區款入帳/).count();i++)await pick(p,/等社區款入帳/).click();
  A.match(await panel(p).textContent(),/已入帳/);
  console.log(JSON.stringify({milestone:id,cost,paid:owed,after:await cash(p),at:await clock(p)}));
 }
}
async function stageLease(p){
 const pre=await cash(p);
 const target=mode=>panel(p).locator('[data-key=corpFocus][data-mode='+mode+']');
 const take=mode=>panel(p).locator('[data-key=corpSign][data-mode='+mode+']');
 A(await target('split').isEnabled());
 await target('split').click();A.match(await panel(p).textContent(),/財務|總額要少 4,800/);
 A.match(await panel(p).textContent(),/三週總收 106,080/);
 await accept(p,take('split'));A.equal(await cash(p),pre-28000);
 const stamp=await clock(p);
 if(usePlanner)await planHop(p,'corp:high','high');
 await panel(p).locator('[data-key=corpFit][data-by=crew]').click();
 A.equal(await cash(p),pre-32000);A.match(await panel(p).textContent(),/安排施工中/);
 for(let i=0;i<4&&await pick(p,/等工班回報/).count();i++)await pick(p,/等工班回報/).click();
 A.match(await panel(p).textContent(),/已實收 0/);
 for(let i=0;i<4&&!((await panel(p).textContent()).includes('已實收 15,000'));i++)await pick(p,/等到下筆企業租金/).click();
 A.match(await panel(p).textContent(),/已實收 15,000/);
 console.log(JSON.stringify({milestone:'split earned by workshop service',stamp,payment:15000,after:await cash(p),at:await clock(p)}));
 for(let i=0;i<6&&await pick(p,/等到企業租期結束/).count();i++)await pick(p,/等到企業租期結束/).click();
 A.match(await panel(p).textContent(),/實收 106,080｜裝修與處理實付 32,000/);
 for(let i=0;i<5&&await pick(p,/等到可以重新招租/).count();i++)await pick(p,/等到可以重新招租/).click();
 A(await btn(p,'rent','high').filter({hasText:'約點交'}).isEnabled());
}
async function earlyEquipment(p){
 await go(p,'market');
 await btn(p,'eqOpen').click();
 await btn(p,'eqProbe','stamp').click();await btn(p,'eqProbe','load').click();
 await accept(p,btn(p,'eqDeal','buy'));await btn(p,'eqFix').click();
 const beforeSale=await cash(p);
 await btn(p,'eqSend','slow').click();A.equal(await cash(p),beforeSale);
 if(usePlanner)await planHop(p,/民宿付款/,'market',true);
 for(let i=0;i<5&&await pick(p,/等民宿款入帳/).count();i++)await pick(p,/等民宿款入帳/).click();
 A.match(await panel(p).textContent(),/實收 33,600/);
 A.equal(await cash(p),75700);
 console.log(JSON.stringify({milestone:'equipment funded the next asset',beforeSale,after:await cash(p),at:await clock(p)}));
 await btn(p,'eqBack').click();
}
async function full(b){
 const p=await b.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
 const errors=watch(p);await p.goto(url);
 const start=await cash(p);A.equal(start,60000);
 if(['--with-workshop','--with-haul','--with-corp','--with-gear','--with-planner'].some(x=>process.argv.includes(x)))await apprentice(p);
 if(process.argv.includes('--with-gear')||usePlanner)await earlyEquipment(p);
 await retained(p);
 await open(p,'travel');await pick(p,/自動尋路：關/).click();
 let shifts=0;
 while(await cash(p)<238000&&shifts<45){await wages(p);shifts++;if(shifts%10===0)console.log(JSON.stringify({milestone:'wages',at:await clock(p),shifts,cash:await cash(p)}));}
 A(await cash(p)>=238000);
 if(['--with-haul','--with-corp','--with-gear','--with-planner'].some(x=>process.argv.includes(x)))await repeatWorkshop(p);
 await building(p,'出租公寓大樓',true);
 if(process.argv.includes('--with-corp')||process.argv.includes('--with-gear')||usePlanner)await stageLease(p);
 await btn(p,'rent','high').filter({hasText:'約點交'}).click();
 A.match(await panel(p).textContent(),/每週 30,800/);
 const initial=await clock(p),c=await cash(p);
 // One morning as landlord and shop owner, not two fresh sessions.
 await go(p,'shop');await btn(p,'lease').click();
 await go(p,'market');await btn(p,'marketCategory','ingredients').click();
 await pick(p,/買 12 份早餐食材/).first().click();
 await go(p,'shop');
 if(!await btn(p,'hire','am').count())await pick(p,/等到早餐備餐/).click();
 // Rain pauses a wait. Use the presented next window only, never change the clock directly.
 if(!await btn(p,'hire','am').count())await pick(p,/等到早餐備餐/).click();
 await btn(p,'hire','am').click();
 if(usePlanner)await planHop(p,'lease:high','high');else await go(p,'high');const beforeCare=await cash(p),atCare=await clock(p);
 const own=panel(p).locator('[data-key=tenantCare][data-route=car]');
 await own.click();
 A.match(await panel(p).textContent(),/點交完成/);
 const received=await cash(p)-beforeCare+1200;
 A(received>0,'staff sales should be posted during landlord visit');
 console.log(JSON.stringify({milestone:'same character drives while shop sells',leaseStart:initial,cashAtLease:c,beforeCare:atCare,afterCare:await clock(p),visit:1200,backgroundSales:received}));
 // Close and keep the farm simulation clean; income was booked by staff before close.
 await go(p,'shop');await btn(p,'stop').click();
 await accept(p,btn(p,'release'));
 await go(p,'high');
 const automatic=process.argv.includes('--fixed-lease');
 const district=process.argv.includes('--district');
 if(district)A(automatic,'the district scenario needs the continuing lease');
 if(automatic){
  const before=[await cash(p),await clock(p)];
  await panel(p).locator('[data-key=tenantAuto][data-mode=on]').click();
  A.deepEqual([await cash(p),await clock(p)],before);
 }
 let visits=1,renewals=0,waits=0,changedTerms=0,remodel=null;
 while(await cash(p)-start<1000000&&waits<240){
  const care=panel(p).locator('[data-key=tenantCare][data-route=car]');
  if(await care.count()){
   const pre=await cash(p);await care.click();A.equal(await cash(p),pre-1200);
   A.match(await panel(p).textContent(),/點交完成|已入住/);visits++;
  }
  if(await btn(p,'tenantRenew','high').count()){await btn(p,'tenantRenew','high').click();renewals++;}
  if(district&&!remodel&&await btn(p,'districtSurvey','high').count()){
   const start=await cash(p);
   await btn(p,'districtSurvey','high').click();
   A.equal(await cash(p),start);
   const decision=[await clock(p),start];
   await accept(p,btn(p,'districtSplit','high'));
   A.equal(await cash(p),start-62000);
   remodel={decision,after:await cash(p)};
   if(usePlanner)await planHop(p,'district:high','high');
   console.log(JSON.stringify({milestone:'additional space renovated, old tenant remains',remodel}));
  }
  if(automatic&&await btn(p,'tenantDeal','high').count()){
   const defer=panel(p).locator('[data-key=tenantDeal][data-mode=defer]');
   const upkeep=panel(p).locator('[data-key=tenantDeal][data-mode=upkeep]');
   if(await defer.count())await defer.click();
   else if(await upkeep.isEnabled())await accept(p,upkeep);
   else await panel(p).locator('[data-key=tenantDeal][data-mode=basic]').click();
   changedTerms++;
  }
  const skip=pick(p,/等到下次談條件/);
  if(automatic&&await skip.count())await skip.click();else await waitRent(p);
  waits++;
  if(waits%25===0)console.log(JSON.stringify({milestone:'leasing',at:await clock(p),waits,visits,renewals,cash:await cash(p)}));
 }
 const end=await cash(p);
 if(district){A(remodel);A.match(await panel(p).textContent(),/新區累計已收 [1-9]/);}
 A(end-start>=1000000);
 await open(p,'ledger');const ledger=await panel(p).locator('.state').filter({hasText:'待付週款'}).textContent();
 A.match(ledger,/未付 0｜待付週款 0｜待理賠 0/);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({milestone:'one continuous live HTML run',at:await clock(p),start,end,net:end-start,shifts,visits,renewals,changedTerms,waits,remodel,ledger,errors}));
 await p.screenshot({path:'qa/synergy-browser-cash.png'});await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  if(process.argv.includes('--full'))await full(b);
  else {await mobile(b,false);await mobile(b,true);}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
