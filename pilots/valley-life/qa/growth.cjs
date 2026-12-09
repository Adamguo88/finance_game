'use strict';
const {chromium}=require('playwright');
const A=require('node:assert/strict');
const path=require('node:path');const {pathToFileURL}=require('node:url');
const file=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
async function press(p,k,v){const sel='#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':'');await p.locator(sel).first().click();}
async function nav(p,id){if(await p.locator('#game').getAttribute('data-menu')!==id)await p.locator('[data-menu='+id+']').click();await p.locator('#overlay').waitFor();}
async function go(p,id){await nav(p,'travel');await press(p,'travel',id);await p.locator('#action[data-at='+id+']').waitFor();}
const n=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
async function bakery(p){await go(p,'job');if(!await p.locator('#action [data-key=work]').count())await press(p,'wait');await press(p,'work');await press(p,'workTask','job');for(const k of ['market','shop','job']){await go(p,k);await press(p,'workTask',k);}}
async function run(b,kind){
 const p=await b.newPage({viewport:kind==='staff'?{width:1320,height:900}:{width:390,height:710},reducedMotion:kind==='staff'?'no-preference':'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(String(e)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 p.setDefaultTimeout(12000);await p.goto(file);
 if(kind==='staff'){
   const walker=p.locator('[data-town-life] [data-walker]').first();
   await walker.waitFor({state:'attached'});
   const old=await walker.getAttribute('transform');await p.waitForFunction(x=>document.querySelector('[data-town-life] [data-walker]')?.getAttribute('transform')!==x,old);
   A.equal(await p.locator('#clock').textContent(),'05:00');
   await go(p,'shop');await press(p,'lease');
   await go(p,'market');
   await p.locator('[data-key=marketCategory][data-value=ingredients]').click();
   await p.getByRole('button',{name:/買 12 份早餐食材/}).click();
   await p.getByRole('button',{name:/買 12 份早餐優選食材/}).click();
   await go(p,'shop');await press(p,'hire','am');
   const before=await n(p);await bakery(p);
   A(await n(p)>before+9000,'staff has earned while player was on payroll');
   await nav(p,'time');await press(p,'rest');
   A.equal(await p.locator('#clock').textContent(),'15:00');
   await nav(p,'notices');await press(p,'noticeRead');A.match(await p.locator('#action').textContent(),/優選 [1-9]/);
   await nav(p,'ledger');const ledger=await p.locator('#action').textContent();
   A.match(ledger,/工讀費/);A.match(ledger,/當班工資 \+9,000/);
   await p.screenshot({path:'qa/parallel-desktop.png',fullPage:true});
 }else if(kind==='sale'){
   await go(p,'hall');await press(p,'loan');await bakery(p);
   await go(p,'low');await press(p,'lot','low');
   await p.getByRole('button',{name:/開建 商務辦公室/}).click();
   await press(p,'build');await p.getByRole('button',{name:/等到完工/}).click();
   A.match(await p.locator('#action').textContent(),/商務辦公室 Lv.1/);
   const before=await n(p);
   p.once('dialog',d=>d.accept());await press(p,'sell','low');
   A.equal(await n(p),before);
   A.match(await p.locator('#action').textContent(),/尚未收到現金/);
   await p.getByRole('button',{name:/等到整棟交割/}).click();
   A(await n(p)>before+50000);
   A.match(await p.locator('#action').textContent(),/待售/);
 }else{
   await go(p,'low');await press(p,'lot','low');await p.getByRole('button',{name:/開建 出租住宅/}).click();await press(p,'build');
   await p.getByRole('button',{name:/等到完工/}).click();await press(p,'upgrade','low');
   A.match(await p.locator('#action').textContent(),/正在升級/);
   await p.getByRole('button',{name:/等到升級完成/}).click();
   A.match(await p.locator('#action').textContent(),/翻修住宅 Lv.2/);
   await p.screenshot({path:'qa/growth-phone.png',fullPage:true});
 }
 A.deepEqual(errors,[]);
 const d=await p.evaluate(()=>({w:innerWidth,h:innerHeight,vw:document.getElementById('world').clientWidth,vh:document.getElementById('world').clientHeight}));
 A.equal(d.w,d.vw);A.equal(d.h,d.vh);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{await Promise.all(['staff','sale','upgrade'].map(k=>run(b,k)));console.log('PASS: animated townspeople; premium staff sales overlap payroll/rest; mobile office sale after transfer only; mobile housing upgrade and full-screen navigation.');}finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1)});
