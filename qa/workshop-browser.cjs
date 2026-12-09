'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
const panel=p=>p.locator('#action');
const cmd=(p,key,id)=>panel(p).locator('[data-key="'+key+'"]'+(id?'[data-value="'+id+'"]':''));
const where=(p,k)=>p.locator('#action[data-at="'+k+'"]');
const named=(p,n)=>panel(p).getByRole('button',{name:n});
const funds=async p=>Number((await p.locator('#balance').textContent()).replaceAll(',',''));
const time=async p=>(await p.locator('#dateText').textContent())+' '+(await p.locator('#clock').textContent());
async function menu(p,n){if(await p.locator('#game').getAttribute('data-menu')!==n)await p.locator('button[data-menu="'+n+'"]').click();await where(p,n).waitFor();}
async function go(p,n){
 if(await where(p,n).isVisible())return;
 await menu(p,'travel');await cmd(p,'travel',n).click();await where(p,n).waitFor();
}
async function garage(p){
 await go(p,'garage');
 if(await cmd(p,'wsOpen').count())await cmd(p,'wsOpen').click();
 assert.equal(await p.locator('#boxTitle').textContent(),'志偉修車廠');
}
async function accept(p,n,answer=true){
 const pending=p.waitForEvent('dialog');
 const click=n.click();const dialog=await pending;const text=dialog.message();
 if(answer)await dialog.accept();else await dialog.dismiss();
 await click;return text;
}
async function create(b,width){
 const p=await b.newPage({viewport:{width,height:width===320?670:850},isMobile:width===320,hasTouch:width===320,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',x=>errors.push(String(x)));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 p.setDefaultTimeout(13000);
 await p.goto(url);assert.equal(await funds(p),60000);
 return {p,errors};
}
async function parts(p,id,terms){await go(p,'dealer');await panel(p).locator('[data-key=wsParts][data-value='+id+'][data-terms='+terms+']').click();}
async function salary(p){
 await go(p,'job');
 for(let i=0;i<5&&!await cmd(p,'work').count();i++)await named(p,/等下一個排班/).click();
 await cmd(p,'work').click();
 const c=await funds(p);
 for(const k of ['job','market','shop','job']){await go(p,k);await cmd(p,'workTask',k).click();}
 // No workshop receipt due during this particular walk and shift.
 assert.equal(await funds(p),c+9000);
}
async function broker(b){
 const {p,errors}=await create(b,320);await garage(p);
 await accept(p,cmd(p,'wsSign','broker'));
 await cmd(p,'wsAccept','referral').tap();
 await menu(p,'time');assert.match(await panel(p).textContent(),/工坊日程.*工單截止/);
 await named(p,/去修車廠處理/).tap();await where(p,'garage').waitFor();
 assert(await cmd(p,'wsWork','referral').count()===0);
 assert.match(await cmd(p,'wsParts','referral').textContent(),/預付外包｜8,000/);
 await p.screenshot({path:'qa/repair-broker-phone.png'});
 const layout=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
 assert(layout[0]<=layout[1]+1);
 await cmd(p,'wsParts','referral').tap();assert.equal(await funds(p),52000);
 await cmd(p,'wsWork','referral').tap();assert.equal(await funds(p),52000);
 await named(p,/等到完工：轉介社區代修/).tap();
 assert.equal(await funds(p),52000);
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/待收 16,000/);
 await garage(p);await named(p,/等入帳：轉介社區代修/).tap();assert.equal(await funds(p),68000);
 for(let i=0;i<3&&await named(p,/等到兩週回顧/).count();i++)await named(p,/等到兩週回顧/).tap();
 assert.match(await panel(p).textContent(),/兩週營運快照.*實收 16,000.*實付 8,000/);
 assert.equal(await funds(p),52000);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({path:'broker',at:await time(p),cash:await funds(p),operatingNet:8000,ui:'320px touch'}));
 await p.close();
}
async function sole(b){
 const {p,errors}=await create(b,1280);await garage(p);
 await cmd(p,'wsProbe','ledger').click();await accept(p,cmd(p,'wsSign','sole'));
 assert.equal(await funds(p),2000);
 await cmd(p,'wsAccept','local').click();await go(p,'dealer');
 assert.match(await panel(p).locator('[data-key=wsParts][data-value=local][data-terms=cash]').textContent(),/6,000/);
 assert(await panel(p).locator('[data-key=wsParts][data-value=local][data-terms=cash]').isDisabled());
 await parts(p,'local','credit');
 assert.equal(await funds(p),2000);
 await garage(p);await named(p,/等到下筆零件帳/).click();assert.equal(await funds(p),0);
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/未付 5,000/);
 await garage(p);await cmd(p,'wsAccept','fleet').click();
 await go(p,'dealer');assert(await panel(p).locator('[data-key=wsParts][data-value=fleet][data-terms=credit]').isDisabled());
 await garage(p);await accept(p,cmd(p,'wsExit'));
 assert.equal(await funds(p),0);
 await named(p,/等到交割/).click();assert.equal(await funds(p),16000);
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/未付 5,000/);
 await go(p,'hall');await cmd(p,'pay').click();assert.equal(await funds(p),11000);
 await garage(p);assert.equal(await cmd(p,'wsSign').count(),0);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({path:'sole',at:await time(p),invoice:7000,unpaidBeforeExit:5000,exitProceeds:16000,cash:await funds(p)}));
 await p.close();
}
async function soleWithBuffer(b){
 const {p,errors}=await create(b,1280);await garage(p);
 await cmd(p,'wsProbe','ledger').click();await cmd(p,'wsProbe','lift').click();
 await cmd(p,'wsNegotiate').click();
 assert.match(await cmd(p,'wsSign','sole').textContent(),/54,000/);
 await salary(p);assert.equal(await funds(p),69000);
 await garage(p);await accept(p,cmd(p,'wsSign','sole'));assert.equal(await funds(p),15000);
 await cmd(p,'wsAccept','local').click();await parts(p,'local','cash');await garage(p);
 await panel(p).locator('[data-key=wsWork][data-value=local][data-by=self]').click();
 assert.equal(await funds(p),22000);
 assert(await cmd(p,'wsAccept','repeat').isEnabled());
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/未付 0/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({path:'sole with buffer',at:await time(p),wage:9000,purchase:54000,local:13000,parts:6000,cash:await funds(p)}));
 await p.close();
}
async function partner(b){
 const {p,errors}=await create(b,1280);await garage(p);
 assert(await cmd(p,'wsSign','partner').isDisabled());
 await cmd(p,'wsProbe','ledger').click();await cmd(p,'wsProbe','staff').click();
 await accept(p,cmd(p,'wsSign','partner'));assert.equal(await funds(p),30000);
 await cmd(p,'wsRetain').click();await cmd(p,'wsFix').click();
 await cmd(p,'wsAccept','fleet').click();assert(await cmd(p,'wsDelay','fleet').isDisabled());
 await cmd(p,'wsAccept','local').click();await parts(p,'local','cash');
 await garage(p);
 assert.equal(await funds(p),10500);
 await panel(p).locator('[data-key=wsWork][data-value=local][data-by=staff]').click();assert.equal(await funds(p),10500);
 await named(p,/等到完工：里長的小保養/).click();assert.equal(await funds(p),20250);
 assert(await cmd(p,'wsAccept','repeat').isEnabled());
 await accept(p,cmd(p,'wsDelay','fleet'));assert.match(await panel(p).textContent(),/委託收入 18,600/);
 await parts(p,'fleet','credit');await garage(p);
 await panel(p).locator('[data-key=wsWork][data-value=fleet][data-by=staff]').click();
 // Allow the workshop job to finish while the player pursues the bakery shift in the same town.
 await salary(p);assert.equal(await funds(p),29250);
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/待收 18,600｜未到期零件款 13,500/);
 await garage(p);await named(p,/等到下筆零件帳/).click();assert.equal(await funds(p),15750);
 for(let i=0;i<4&&await named(p,/等入帳：陳經理的車隊保養/).count();i++)await named(p,/等入帳：陳經理的車隊保養/).click();
 assert.equal(await funds(p),22850);
 await menu(p,'ledger');assert.match(await panel(p).textContent(),/未付 0/);
 assert.deepEqual(errors,[]);
 console.log(JSON.stringify({path:'partner',at:await time(p),local:9750,partsDue:13500,fleetReceived:18600,wage:9000,cash:await funds(p)}));
 await p.close();
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{await broker(b);await sole(b);await partner(b);await soleWithBuffer(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
