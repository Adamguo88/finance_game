'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/index.html')).href;
const panel=p=>p.locator('#action');
const at=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]').filter({visible:true}).first();
const cmd=(p,k,v)=>panel(p).locator('[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const pick=(p,re)=>panel(p).getByRole('button',{name:re});
const mode=(p,k,m)=>panel(p).locator('[data-key="'+k+'"][data-mode="'+m+'"]');
const read=async(p,id)=>p.locator('#'+id).textContent();
const cash=async p=>Number((await read(p,'balance')).replaceAll(',',''));
const stamp=async p=>[await read(p,'dateText'),await read(p,'clock'),await cash(p)];
const text=p=>panel(p).textContent();
async function open(p,k){
 if(await p.locator('#game').getAttribute('data-menu')!==k)await menu(p,k).click();
 await at(p,k).waitFor();
}
async function go(p,k){
 if(await at(p,k).isVisible())return;
 await open(p,'travel');await cmd(p,'travel',k).click();await at(p,k).waitFor();
}
async function until(p,looking,re,limit=26){
 for(let i=0;i<limit;i++){
  if(await looking())return i;
  const b=pick(p,re).first();
  A(await b.count(),await text(p));await b.click();
 }
 A(await looking(),'target not reached at '+String(await stamp(p)));
 return limit;
}
const term=(p,n)=>async()=>new RegExp('第 '+n+' 期').test(await text(p));
const waitTerm=(p,n)=>until(p,term(p,n),/等到下筆租金/);
async function accept(p,button,yes){
 const dialog=p.waitForEvent('dialog');const click=button.click();
 const d=await dialog;const t=d.message();await (yes?d.accept():d.dismiss());await click;return t;
}
async function wages(p){
 await go(p,'job');
 for(let i=0;i<4&&!await cmd(p,'work').count();i++)await pick(p,/等下一個排班/).click();
 await cmd(p,'work').click();const prev=await cash(p);
 for(const k of ['job','market','shop','job']){await at(p,k).waitFor();await cmd(p,'workTask',k).click();}
 A.equal(await cash(p),prev+9000);
}
async function start(p,width){
 await p.goto(url);
 A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (20|21|22|23|24|25|26|27|28)/);
 await open(p,'travel');await pick(p,/自動尋路：關/).click();
 for(let i=0;i<8;i++)await wages(p);
 await go(p,'high');await cmd(p,'lot','high').click();
 await pick(p,/開建 出租住宅/).click();await cmd(p,'build').click();
 await until(p,async()=>/出租住宅 Lv.1/.test(await text(p)),/等到完工/,5);
 await cmd(p,'rent','high').filter({hasText:'約點交'}).click();
 await panel(p).locator('[data-key=tenantCare][data-route=hired]').click();
 const before=await stamp(p);
 await mode(p,'tenantAuto','on').click();
 A.deepEqual(await stamp(p),before);
 A.match(await text(p),/每週 3,520/);
 A.match(await text(p),/固定租 2,880/);
 await open(p,'plan');
 A.equal(await panel(p).locator('[data-task="lease:high"]').count(),0);
 await go(p,'high');await waitTerm(p,2);
 A.match(await text(p),/已入住/);A.match(await text(p),/每週 2,880/);
 A.equal(await cmd(p,'tenantCare').count(),0);
 A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),String(width));
 return before;
}
async function notice(p,m){
 const n=await until(p,async()=>await mode(p,'tenantDeal',m).count()>0,/等到下次談條件|等到下筆租金/);
 A.match(await text(p),/這次不能自動續租/);
 await open(p,'plan');const row=panel(p).locator('[data-task="lease:high"]');
 A.match(await row.textContent(),/租客改新條件/);
 const before=await stamp(p);
 await row.locator('[data-key=planGo]').click();await at(p,'high').waitFor();
 A.deepEqual(await stamp(p),before);
 return n;
}
async function receipts(p,re){
 await open(p,'ledger');A.match(await text(p),re);await go(p,'high');
}
async function route(browser,branch,width){
 const p=await browser.newPage({viewport:{width,height:width<500?720:900},hasTouch:width<500,isMobile:width<500,reducedMotion:'reduce'});
 const issues=[];p.on('pageerror',e=>issues.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
 p.setDefaultTimeout(14000);
 const base=await start(p,width);
 const talkSkips=await notice(p,'defer');const atDecision=await stamp(p);
 if(branch.startsWith('tight-')){
  const strategy=branch.slice(6);
  // Real optional business diligence uses the same wallet: two separate car appraisals.
  for(const vehicle of ['a','b']){
   await go(p,'dealer');await cmd(p,'carFocus',vehicle).click();
   await go(p,'garage');
   for(const kind of ['body','mech'])await panel(p).locator('[data-key=carCheck][data-value="'+vehicle+'"][data-kind="'+kind+'"]').click();
  }
  A.equal(await cash(p),atDecision[2]-5600);
  await go(p,'high');
  await mode(p,'tenantDeal',strategy).click();
  await waitTerm(p,4);
  const day=async()=>Number((await read(p,'dateText')).match(/第 (\d+) 天/)[1]);
  const receiptDay=(await day())+14;
  await until(p,async()=>await day()>=receiptDay,/等到下筆租金/,7);
  await open(p,'ledger');
  const summary=await panel(p).locator('.state').filter({hasText:'待付週款'}).textContent();
  A.match(summary,strategy==='defer'?/未付 860｜待付週款 0/:/未付 0｜待付週款 0/);
  console.log(JSON.stringify({branch,width,decisionCash:atDecision[2],checks:5600,receivedAt:await stamp(p),summary}));
 }else if(branch==='ignore'){
  const choice=pick(p,/等這期自然到期/);
  A.match(await accept(p,choice,false),/將自然到期/);A.deepEqual(await stamp(p),atDecision);
  for(let i=0;i<4&&await choice.count();i++)await accept(p,choice,true);
  A.match(await text(p),/目前空置/);
  await pick(p,/等到可以重新招租/).click();
  await cmd(p,'rent','high').filter({hasText:'委託房仲代管'}).click();
  A.match(await text(p),/每週 2,560/);
  console.log(JSON.stringify({branch,width,base,atDecision,talkSkips,transition:'expired then agent'}));
 }else{
  if(branch==='defer'){
   A.match(await text(p),/第 1 週 0，第 2 週 5,760/);
   A.match(await text(p),/固定生活費/);
   await mode(p,'tenantDeal','defer').click();
   A.deepEqual(await stamp(p),atDecision);
   A.equal(await cmd(p,'tenantDeal').count(),0);
   await waitTerm(p,4);
   const before=await cash(p);
   await until(p,async()=>/延付 2,880.*還不是現金/.test(await text(p)),/等到下筆租金/,5);
   A.equal(await cash(p),before-8000);
   A(await cmd(p,'stopRent','high').isDisabled());
   await open(p,'plan');
   await p.locator('.planDates summary').click();
   A.match(await panel(p).locator('[data-task="lease-owed:high"]').textContent(),/延付租金 2,880/);
   await go(p,'high');
   const n=await cash(p);
   await until(p,async()=>await cmd(p,'stopRent','high').isEnabled(),/等到下筆租金/,5);
   A.equal(await cash(p),n+5760-8000);
   await receipts(p,/上週延付租金 2,880/);
  }else{
   A.match(await text(p),/三週預計收 7,488；第 1 週 2,496/);
   await mode(p,'tenantDeal','lower').click();A.deepEqual(await stamp(p),atDecision);
   await waitTerm(p,4);const before=await cash(p);
   // A storm can pause the wait before the displayed rent date.
   for(let i=0;i<4&&await cash(p)!==before+2496-8000;i++)await pick(p,/等到下筆租金/).click();
   A.equal(await cash(p),before+2496-8000);
   await receipts(p,/坡地空地租金 2,496/);
  }
  const upkeepSkips=await notice(p,'upkeep');
  const beforeUpkeep=await stamp(p);
  if(branch==='defer'){
   const hire=mode(p,'tenantDeal','upkeep');
   A.match(await accept(p,hire,false),/立刻扣款/);A.deepEqual(await stamp(p),beforeUpkeep);
   A.match(await accept(p,hire,true),/立刻扣款/);
   A.equal(await cash(p),beforeUpkeep[2]-2080);
   A(await cmd(p,'stopRent','high').isDisabled());
   await waitTerm(p,7);A.match(await text(p),/每週 3,520/);
  }else{
   await mode(p,'tenantDeal','basic').click();A.deepEqual(await stamp(p),beforeUpkeep);
   await waitTerm(p,7);A.match(await text(p),/每週 2,560/);
  }
  A.equal(await cmd(p,'tenantCare').count(),0);
  console.log(JSON.stringify({branch,width,base,atDecision,talkSkips,upkeepSkips,settled:await stamp(p),upfront:branch==='defer'?2080:0}));
 }
 A.deepEqual(issues,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 await p.close();
}

async function protect(browser){
 const p=await browser.newPage({viewport:{width:390,height:720},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 p.setDefaultTimeout(14000);
 await start(p,390);
 await go(p,'garage');await cmd(p,'wsOpen').click();
 await accept(p,cmd(p,'wsSign','broker'),true);
 await cmd(p,'wsAccept','referral').click();
 await go(p,'high');
 const n=await until(p,async()=>await pick(p,/先處理修車工單/).count()>0,/等到下次談條件/,4);
 const before=await stamp(p);
 await pick(p,/先處理修車工單/).click();
 await at(p,'garage').waitFor();A.deepEqual(await stamp(p),before);
 A(await cmd(p,'wsParts','referral').isEnabled());
 A(await cmd(p,'wsAccept','referral').count()===0);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({branch:'guard-repair',width:390,waits:n,at:before,jobIntact:true}));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const only=process.argv[2];
  if(only==='guard'){await protect(b);return;}
  const routes=[['defer',1280],['lower',390],['ignore',320],['tight-defer',1280],['tight-lower',390]].filter(r=>!only?!r[0].startsWith('tight-'):only==='tight'?r[0].startsWith('tight-'):r[0]===only);
  await Promise.all(routes.map(([branch,width])=>route(b,branch,width)));
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
