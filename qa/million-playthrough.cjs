'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]');
const btn=(p,k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'')).first();
const box=(p,id)=>p.locator('#action[data-at="'+id+'"]');
const funds=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const date=async p=>[await p.locator('#dateText').textContent(),await p.locator('#clock').textContent()].join(' ');
const waitButton=async(p,label)=>await p.getByRole('button',{name:label}).first().click();
async function go(p,k){
 if(await box(p,k).isVisible())return;
 if(await p.locator('#game').getAttribute('data-menu')!=='travel')await menu(p,'travel').click();
 await btn(p,'travel',k).click();
 await box(p,k).waitFor();
}
async function work(p){
 await go(p,'job');
 for(let i=0;i<5&&!await btn(p,'work').count();i++)await waitButton(p,/等下一個排班/);
 A(await btn(p,'work').isVisible(),'No bakery slot was reached');
 await btn(p,'work').click();
 const opening=await funds(p);
 for(const id of ['job','market','shop','job']){
  await box(p,id).waitFor();
  await btn(p,'workTask',id).click();
 }
 A.equal(await funds(p),opening+9000);
}
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await browser.newPage({viewport:{width:1280,height:900},reducedMotion:'reduce'});
  p.setDefaultTimeout(12000);const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
  await p.goto(url);
  const start=await funds(p);A.equal(start,60000);
  // Same real session: walk to dealer, examine A, trade, then continue the town.
  await go(p,'dealer');
  await btn(p,'carRecords','a').click();
  await p.locator('#action [data-key=carInspect][data-value=a][data-part=tires]').click();
  await btn(p,'carNegotiate','a').click();
  p.once('dialog',d=>d.accept());await btn(p,'carBuy','a').click();
  A.equal(await funds(p),12300);
  A.equal(await p.locator('[data-owned-car]').count(),1);
  await go(p,'garage');await p.locator('#action [data-key=carRepair][data-kind=tires]').click();
  A.equal(await funds(p),8700);
  await go(p,'dealer');await btn(p,'carQuote').click();
  p.once('dialog',d=>d.accept());await btn(p,'carSale').click();
  A.equal(await funds(p),8700);
  await waitButton(p,/等到轉售交車/);A.equal(await funds(p),62200);
  A.equal(await p.locator('[data-owned-car]').count(),0);
  console.log(JSON.stringify({milestone:'car settlement',date:await date(p),cash:await funds(p),net:await funds(p)-start}));
  await menu(p,'travel').click();await p.getByRole('button',{name:/自動尋路：關/}).click();
  let shifts=0;
  while(await funds(p)<235000&&shifts<33){
   await work(p);shifts++;
   if(shifts%8===0)console.log(JSON.stringify({milestone:'wages',shifts,date:await date(p),cash:await funds(p)}));
  }
  A(await funds(p)>=235000);
  const preTower=await funds(p);await go(p,'high');await btn(p,'lot','high').click();
  await waitButton(p,/開建 出租公寓大樓/);await btn(p,'build').click();
  for(let i=0;i<4&&await p.getByRole('button',{name:/等到完工/}).count();i++)await waitButton(p,/等到完工/);
  A.match(await p.locator('#action').textContent(),/出租公寓大樓 Lv.1/);
  await btn(p,'upgrade','high').click();
  for(let i=0;i<4&&await p.getByRole('button',{name:/等到升級完成/}).count();i++)await waitButton(p,/等到升級完成/);
  A.match(await p.locator('#action').textContent(),/複合住宅大樓 Lv.2/);
  await btn(p,'rent','high').click();
  console.log(JSON.stringify({milestone:'let L2 hillside tower',date:await date(p),cash:await funds(p),shifts,preTower}));
  let waits=0;
  while(await funds(p)-start<1000000&&waits<330){
   await waitButton(p,/等到下筆租金/);waits++;
   if(waits%25===0)console.log(JSON.stringify({milestone:'rent',waits,date:await date(p),cash:await funds(p)}));
  }
  const end=await funds(p);A(end-start>=1000000,'Net cash threshold missed');
  await menu(p,'ledger').click();
  const ledger=await p.locator('#action .state').filter({hasText:'待付週款'}).textContent();
  A.match(ledger,/未付 0｜待付週款 0/);
  A.deepEqual(errors,[]);
  console.log(JSON.stringify({milestone:'real HTML finish',date:await date(p),cash:end,net:end-start,paidShifts:shifts,rentWaits:waits,ledger}));
  await p.screenshot({path:'qa/million-cash.png'});
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
