'use strict';
const A=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const filename=path.join(__dirname,'../dist/index.html');
const url=pathToFileURL(filename).href;
const cmd=(p,k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const menu=(p,k)=>p.locator('[data-menu="'+k+'"]');
const read=p=>Promise.all(['#dateText','#clock','#balance'].map(id=>p.locator(id).textContent()));
async function run(b,phone){
 const p=await b.newPage({viewport:{width:phone?320:1280,height:phone?660:850},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const act=x=>phone?x.tap():x.click();
 const pane=p.locator('#action');
 async function open(n){if(await p.locator('#game').getAttribute('data-menu')!==n)await act(menu(p,n));}
 async function visit(n){
   await open('travel');await act(cmd(p,'travel',n));await p.locator('#action[data-at="'+n+'"]').waitFor();
 }
 async function absence(){
  A.equal(await p.locator('#deliveryBtn,[data-menu=delivery],[data-key=deliveryStart]').count(),0);
  A.doesNotMatch(await pane.textContent(),/學校收貨|夜市收貨|等到第三天結算|開始跑單試玩/);
  A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 await p.goto(url);A.deepEqual((await read(p)).slice(1),['05:00','60,000']);
 await absence();
 await open('travel');
 A.match(await pane.textContent(),/小鎮公所/);await absence();
 await visit('market');await act(cmd(p,'eqOpen'));
 A.match(await pane.textContent(),/陳福生的二手冰櫃/);
 await act(cmd(p,'eqProbe','load'));A.deepEqual((await read(p)).slice(1),['05:35','59,100']);
 const start=await read(p);
 await open('week');A.equal(await cmd(p,'weekStart').count(),3);
 await act(cmd(p,'weekStart','weekday'));
 A.deepEqual((await read(p)).slice(1),['05:00','32,000']);await absence();
 await open('time');await absence();
 await act(pane.getByRole('button',{name:/等到七天結算/}));
 A.match(await p.locator('#boxTitle').textContent(),/七天營運週結算/);
 await act(cmd(p,'weekReturn'));A.deepEqual(await read(p),start);
 await visit('market');
 if(await cmd(p,'eqOpen').count())await act(cmd(p,'eqOpen'));
 A.match(await pane.textContent(),/負載測試.*控制會停/);
 A.equal(await cmd(p,'eqProbe','load').count(),0);
 await visit('job');A(await cmd(p,'work').isEnabled());
 await act(cmd(p,'work'));
 for(const k of ['job','market','shop','job']){await visit(k);await act(cmd(p,'workTask',k));}
 A.deepEqual((await read(p)).slice(1),['08:35','68,100']);
 await visit('garage');await act(cmd(p,'wsOpen'));
 A.match(await pane.textContent(),/志偉修車廠/);
 A(await cmd(p,'wsSign','broker').isEnabled());await absence();
 A.match(await p.locator('.boxFoot').textContent(),/離線試玩 (20|21|22|23|24|25|26|27|28)/);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({width:phone?320:1280,retiredEntryAbsent:true,weekRestoredCash:59100,workCash:68100,workshopIntact:true}));
 await p.close();
}
async function pendingSettlement(b){
 const p=await b.newPage({viewport:{width:390,height:760},hasTouch:true,isMobile:true,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const a=p.locator('#action');
 await p.goto(url);
 await menu(p,'travel').tap();await cmd(p,'travel','market').tap();
 await cmd(p,'eqOpen').tap();await cmd(p,'eqProbe','stamp').tap();await cmd(p,'eqProbe','load').tap();
 p.once('dialog',d=>d.accept());await cmd(p,'eqDeal','buy').tap();
 await cmd(p,'eqFix').tap();await cmd(p,'eqSend','slow').tap();
 const saved=await read(p);A.deepEqual(saved.slice(1),['08:45','42,100']);
 A.match(await a.textContent(),/等帳期/);
 await menu(p,'week').tap();await cmd(p,'weekStart','weekday').tap();
 A.deepEqual((await read(p)).slice(1),['05:00','32,000']);
 await menu(p,'time').tap();await a.getByRole('button',{name:/等到七天結算/}).tap();
 await cmd(p,'weekReturn').tap();A.deepEqual(await read(p),saved);
 await menu(p,'ledger').tap();
 A.match(await a.textContent(),/民宿待收 33,600/);
 await menu(p,'travel').tap();await cmd(p,'travel','market').tap();
 if(await cmd(p,'eqOpen').count())await cmd(p,'eqOpen').tap();
 await a.getByRole('button',{name:/等民宿款入帳/}).tap();
 A.deepEqual(await read(p),['第 5 天 · 週五','08:45','75,700']);
 A.match(await a.textContent(),/實收 33,600/);
 A.equal(await a.getByRole('button',{name:/等民宿款入帳/}).count(),0);
 A.deepEqual(errors,[]);
 console.log(JSON.stringify({width:390,modeSwitchRestoredPending:33600,cashAfter:75700,duplicateReceipt:false}));
 await p.close();
}
(async()=>{
 const content=fs.readFileSync(filename,'utf8');
 A.doesNotMatch(content,/newOrderTrial|deliveryTrip|orderReport|id="deliveryBtn"|data-menu="delivery"|function startOrders/);
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{await run(b,false);await run(b,true);await pendingSettlement(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
