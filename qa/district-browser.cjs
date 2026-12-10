'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action'),at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]').filter({visible:true}).first();
const cmd=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const pick=(p,re)=>panel(p).getByRole('button',{name:re});
const txt=p=>panel(p).textContent();
const cash=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const stamp=async p=>[await p.locator('#dateText').textContent(),await p.locator('#clock').textContent(),await cash(p)];
async function open(p,k){
 if(await p.locator('#game').getAttribute('data-menu')!==k)await menu(p,k).click();
 await at(p,k).waitFor();
}
async function go(p,k){
 if(await at(p,k).isVisible())return;
 await open(p,'travel');await cmd(p,'travel',k).click();await at(p,k).waitFor();
}
async function until(p,target,re,max=24){
 for(let i=0;i<max;i++){
  if(await target())return i;
  const x=pick(p,re).first();A(await x.count(),await txt(p));await x.click();
 }
 A(await target(),String(await stamp(p)));
 return max;
}
async function confirm(p,x,yes){
 const reply=p.waitForEvent('dialog'),pressed=x.click();const d=await reply,m=d.message();
 await (yes?d.accept():d.dismiss());await pressed;return m;
}
async function wages(p){
 await go(p,'job');
 await until(p,async()=>await cmd(p,'work').count()>0,/等下一個排班/,6);
 await cmd(p,'work').click();
 const c=await cash(p);
 for(const k of ['job','market','shop','job']){await at(p,k).waitFor();await cmd(p,'workTask',k).click();}
 A.equal(await cash(p),c+9000);
}
async function checklist(p,which,site='high'){
 await open(p,'plan');
 const goal=panel(p).locator('[data-task="'+which+'"]');
 if(await goal.locator('xpath=ancestor::details').count()>0)await p.locator('details.planDates summary').click();
 const text=await goal.textContent();A(text);
 const prev=await stamp(p);
 await goal.locator('[data-key=planGo]').click();await at(p,site).waitFor();
 A.deepEqual(await stamp(p),prev);
 return text;
}
async function startup(p,site='high',threshold=182000){
 await p.goto(url);A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (20|21|22|23|24|25|26|27|28)/);A.equal(await cash(p),60000);
 await open(p,'travel');await pick(p,/自動尋路：關/).click();
 let shifts=0;
 for(;shifts<70&&await cash(p)<threshold;shifts++)await wages(p);
 A(await cash(p)>=threshold);
 await go(p,site);await cmd(p,'lot',site).click();await pick(p,/開建 商務辦公室/).click();
 await cmd(p,'build').click();
 await until(p,async()=>/商務辦公室 Lv.1/.test(await txt(p)),/等到完工/,6);
 if(await cmd(p,'repair',site).count())await cmd(p,'repair',site).click();
 await cmd(p,'upgrade',site).click();
 await until(p,async()=>/複合商辦 Lv.2/.test(await txt(p)),/等到升級完成/,7);
 if(await cmd(p,'repair',site).count())await cmd(p,'repair',site).click();
 await cmd(p,'rent',site).filter({hasText:'約點交'}).click();
 await panel(p).locator('[data-key=tenantCare][data-route=hired]').click();
 await panel(p).locator('[data-key=tenantAuto][data-mode=on]').click();
 A.equal(await cmd(p,'districtSurvey').count(),0);
 if(site==='high'){
  await until(p,async()=>await cmd(p,'districtSurvey').count()>0,/等到下次談條件|等到下筆租金/,14);
 }else{
  for(let n=0;n<28&&!await cmd(p,'districtSurvey').count();n++){
   if(await cmd(p,'repair',site).count()){
    await cmd(p,'repair',site).click();
   }else{
    const next=pick(p,/等到下次談條件|等到下筆租金/).first();
    A(await next.count(),await txt(p));await next.click();
   }
  }
 }
 A(await cmd(p,'districtSurvey').count()>0,await txt(p));
 const before=await stamp(p);
 await cmd(p,'districtSurvey').click();A.equal(await cash(p),before[2]);
 A.notDeepEqual(await stamp(p),before);
 A.match(await txt(p),/房子不只用來等租金/);
 return {shifts,before};
}
async function ledger(p,re,site='high'){
 await open(p,'ledger');const log=await txt(p);A.match(log,re);await go(p,site);return log;
}
async function play(b,route,width){
 const p=await b.newPage({viewport:{width,height:width<500?720:900},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
 const issues=[];p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});p.setDefaultTimeout(16000);
 const {shifts}=await startup(p);
 A.match(await checklist(p,'district:high'),/新用途回覆/);
 const before=await stamp(p);
 if(route==='keep'){
  await cmd(p,'districtKeep').tap();A.deepEqual(await stamp(p),before);
  A.equal(await cmd(p,'districtSale').count(),0);
  await panel(p).locator('[data-key=tenantDeal][data-mode=lower]').click();
  await until(p,async()=>/第 4 期/.test(await txt(p)),/等到下筆租金/,5);
  A.match(await txt(p),/每週 12,792/);
  const beforeRent=await cash(p);
  await until(p,async()=>await cash(p)>=beforeRent+1692,/等到下筆租金/,5);
  await ledger(p,/坡地空地租金 12,792/);
 }else if(route==='sale'){
  const sale=cmd(p,'districtSale','high');A.match(await confirm(p,sale,false),/三天後交割/);A.deepEqual(await stamp(p),before);
  A.match(await confirm(p,sale,true),/租客屆時由買方接手/);A.deepEqual(await stamp(p),before);
  A.match(await txt(p),/預估入帳 123,140；尚未收到現金/);
  A.match(await checklist(p,'prop-sale:high'),/帶租約交割/);
  await until(p,async()=>/買方持有/.test(await txt(p)),/等到整棟交割/,5);
  A.equal(await cmd(p,'lot','high').count(),0);
  A.equal(await p.locator('[data-estate=high][data-stage=transferred][data-kind=office][data-level="2"]').count(),1);
  A.equal(await p.locator('[data-estate=high] [data-estate-sign]').textContent(),'已轉手');
  await ledger(p,/帶租約整棟交割，實收 123,140。租客由買方接手/);
  await open(p,'plan');
  A.equal(await panel(p).locator('[data-task="prop-rent:high"]').count(),0);
  A.equal(await panel(p).locator('[data-task="prop-sale:high"]').count(),0);
  const liquidated=await stamp(p);
  await go(p,'low');await cmd(p,'lot','low').click();
  await pick(p,/開建 出租公寓大樓/).click();await cmd(p,'build').click();
  A.equal(await cash(p),liquidated[2]-128000);
  A.match(await txt(p),/施工中/);
  console.log(JSON.stringify({flow:'sales proceeds started another property',liquidated,afterNewBuild:await stamp(p)}));
 }else{
  const work=cmd(p,'districtSplit','high');A.match(await confirm(p,work,false),/工程款現在/);A.deepEqual(await stamp(p),before);
  await confirm(p,work,true);A.equal(await cash(p),before[2]-38000);
  A.equal(await work.count(),0);
  A.match(await txt(p),/折讓 3,690/);
  A.match(await checklist(p,'district:high'),/分區交場/);
  await panel(p).locator('[data-key=tenantDeal][data-mode=lower]').click();
  await until(p,async()=>/分區已開/.test(await txt(p)),/等分區工程完工/,6);
  A.match(await txt(p),/新區累計已收 0/);A.match(await txt(p),/新區每週 6,560，額外維護 2,460/);
  A.match(await checklist(p,'prop-hold:high'),/持有費 5,560（含新區維護 2,460）/);
  await ledger(p,/本次租金扣一次施工折讓 3,690/);
  await until(p,async()=>/新區累計已收 6,560/.test(await txt(p)),/等新區下筆租金/,5);
  await ledger(p,/新區租金實收 6,560/);
  A.match(await txt(p),/第 4 期/);
  await confirm(p,cmd(p,'districtClose','high'),true);
  A.match(await txt(p),/新區已停止分租/);
  A.match(await txt(p),/第 4 期/);A.equal(await cmd(p,'districtSplit').count(),0);
  await open(p,'plan');A.equal(await panel(p).locator('[data-task="district:high"]').count(),0);
 }
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));A.deepEqual(issues,[]);
 console.log(JSON.stringify({route,width,shifts,before,after:await stamp(p)}));await p.close();
}
async function stormBranch(b,insured=false){
 const p=await b.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(17000);
 const {shifts}=await startup(p,'low',410000);
 const before=await stamp(p);
 await confirm(p,cmd(p,'districtSplit','low'),true);A.equal(await cash(p),before[2]-38000);
 await panel(p).locator('[data-key=tenantDeal][data-mode=lower]').click();
 if(insured){
  const pending=await cash(p);await go(p,'cover');await cmd(p,'cover','low').click();
  A.equal(await cash(p),pending-2800);await go(p,'low');
 }
 await until(p,async()=>/驗收暫停/.test(await txt(p)),/等分區工程完工/,7);
 const damage=await stamp(p);
 A.match(await txt(p),/待修 38,000/);A.equal(await cmd(p,'districtRecheck','low').count(),0);
 A.match(await checklist(p,'district:low','low'),/新區待複驗/);
 if(insured){
  await go(p,'cover');
  await cmd(p,'claim').click();A.equal(await cash(p),damage[2]);A.match(await txt(p),/待入帳 20,000/);
  await go(p,'low');
 }
 await cmd(p,'repair','low').click();A.equal(await cash(p),damage[2]-38000);
 const fixed=await stamp(p);await cmd(p,'districtRecheck','low').click();A.equal(await cash(p),fixed[2]);
 await until(p,async()=>/分區已開/.test(await txt(p)),/等分區工程完工/,4);
 A.match(await txt(p),/新區累計已收 0/);
 await until(p,async()=>/新區累計已收 6,560/.test(await txt(p)),/等新區下筆租金/,5);
 const history=await ledger(p,/新區租金實收 6,560/,'low');
 if(insured)A.match(history,/理賠真正入帳 \+20,000/);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({route:'storm-repair-resume',insured,width:390,shifts,before,damage,after:await stamp(p)}));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{const only=process.argv[2];if(only==='storm'||only==='insured'){await stormBranch(b,only==='insured');return;}const cases=[['split',1280],['sale',390],['keep',320]].filter(x=>!only||x[0]===only);await Promise.all(cases.map(([r,w])=>play(b,r,w)));}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
