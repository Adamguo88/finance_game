'use strict';
const {chromium}=require('playwright');
const A=require('node:assert/strict');
const path=require('node:path');
const {pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
async function click(p,selector){await p.locator(selector).click();}
async function lesson(b,id){
 const p=await b.newPage({viewport:id==='job'?{width:1320,height:900}:{width:360,height:620},reducedMotion:'reduce'});
 p.setDefaultTimeout(7000);
 const issues=[];p.on('pageerror',e=>issues.push(String(e)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))issues.push(r.url());});
 await p.goto(url);await click(p,'#guideBtn');
 await click(p,'[data-key=pickGuide][data-value='+id+']');
 await click(p,'#action [data-key=guideGo]');
 A.equal(await p.locator('#balance').textContent(),'60,000');
 A.equal(await p.locator('#clock').textContent(),'05:00');
 if(id==='job'){
   await p.locator('#action[data-at=job]').waitFor();await click(p,'#action [data-key=wait]');
   await click(p,'#action [data-key=work]');await click(p,'#action [data-key=workTask]');
   A.equal(await p.locator('#balance').textContent(),'60,000');
   for(const k of ['market','shop','job']){
     await click(p,'#lessonNext');await p.locator('#action[data-at='+k+']').waitFor();
     await click(p,'#action [data-key=workTask]');
   }
   A.equal(await p.locator('#balance').textContent(),'69,000');
 }else{
   await p.locator('#action[data-at=shop]').waitFor();await click(p,'#action [data-key=lease]');
   await click(p,'#close');await click(p,'#lessonNext');await p.locator('#action[data-at=market]').waitFor();
   await p.locator('[data-key=marketCategory][data-value=ingredients]').click();
   await p.getByRole('button',{name:/買 12 份早餐食材/}).click();
   await click(p,'#close');await click(p,'#lessonNext');await p.locator('#action[data-at=shop]').waitFor();
   await click(p,'#action [data-key=open][data-value=am]');
   await p.locator('#noticeCount').waitFor();
   await click(p,'#noticeBtn');await click(p,'#action [data-key=noticeRead]');
   A((await p.locator('#action').textContent()).includes('12 份'));
 }
 A.equal(await p.locator('#lessonTag').textContent(),'教學完成');
 await click(p,'#dockGuide');await click(p,'[data-tab=brief]');
 A((await p.locator('#action').textContent()).includes('下一筆到期'));
 A((await p.locator('#action').textContent()).includes('現有未付'));
 await click(p,'[data-key=compareLand]');
 A((await p.locator('#action').textContent()).includes('河岸空地 22,000'));
 A((await p.locator('#action').textContent()).includes('坡地 30,000'));
 A.deepEqual(issues,[]);
 const v=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
 A(v[0]<=v[1]+1);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{await Promise.all(['job','am'].map(id=>lesson(b,id)));console.log('PASS actual file:// guided pay and morning sales, contrast-independent navigation, books and land comparison');}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1)});
