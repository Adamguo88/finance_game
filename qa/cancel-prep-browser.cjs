'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const p=await b.newPage({viewport:{width:390,height:780},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
  const err=[];p.on('pageerror',x=>err.push(x.message));
  await p.goto(url);
  const cmd=(k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
  const balance=()=>p.locator('#balance').textContent();
  await p.locator('[data-menu=travel]').tap();await cmd('travel','low').tap();
  await p.locator('#action[data-at=low]').waitFor();await cmd('lot','low').tap();
  const office=p.getByRole('button',{name:/開建 商務辦公室/});
  A.match(await office.textContent(),/總工程款 58,500.*現金不足以一次備齊兩期/);
  await office.tap();A.equal(await balance(),'15,500');
  A(await cmd('build').isDisabled());
  A(await cmd('cancelPrep','low').isEnabled());
  p.once('dialog',d=>d.dismiss());await cmd('cancelPrep','low').tap();
  A.equal(await balance(),'15,500');A.equal(await cmd('cancelPrep','low').count(),1);
  p.once('dialog',d=>d.accept());await cmd('cancelPrep','low').tap();
  A.equal(await balance(),'24,500');A.equal(await cmd('cancelPrep','low').count(),0);
  A(await cmd('sell','low').isVisible());A.match(await p.locator('#action').textContent(),/我的空地/);
  A.deepEqual(err,[]);
  console.log('PASS 390px: upfront cost warning, unaffordable phase 2, canceled confirmation, exact 9,000 refund, land retained, no repeat.');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
