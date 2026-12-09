'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const base=process.argv.find(x=>x.endsWith('.html'))??path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html');
const url=pathToFileURL(path.resolve(base)).href;
const text=async(p,id)=>p.locator(id).textContent();
const date=p=>text(p,'#dateText'),clock=p=>text(p,'#clock');
const cash=async p=>Number((await text(p,'#balance')).replace(/,/g,''));
const action=(p,key,v)=>p.locator('#action [data-key="'+key+'"]'+(v==null?'':'[data-value="'+v+'"]')).first();
const waitLabel=(p,label)=>p.getByRole('button',{name:label}).first();
const place=(p,id)=>p.locator('#action[data-at="'+id+'"]');
const mod=(p,k)=>p.locator('[data-menu="'+k+'"]');
const phone=(p)=>(p.viewportSize()?.width??1000)<600;
const click=(p,b)=>phone(p)?b.tap():b.click();
const act=(p,k,v)=>click(p,action(p,k,v));
const menu=async(p,id)=>{
 if(await p.locator('#game').getAttribute('data-menu')!==id)await click(p,mod(p,id));
 await place(p,id).waitFor();
};
const go=async(p,k)=>{await menu(p,'travel');await act(p,'travel',k);await place(p,k).waitFor();};
const wait=async(p,label)=>click(p,waitLabel(p,label));
const close=p=>click(p,p.locator('#close'));
const sale=p=>p.locator('.saleBox strong');
const report=p=>p.locator('.weekTotals');
const count=s=>Number(s.match(/售出 (\d+) 份/)?.[1]??NaN);
const parsed=s=>Object.fromEntries([...s.matchAll(/(可用|未付|待付週款|待理賠) ([\d,]+)/g)].map(m=>[m[1],Number(m[2].replace(/,/g,''))]));
async function client(b,width,errors){
 const mobile=width<600,p=await b.newPage({viewport:{width,height:mobile?640:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 p.setDefaultTimeout(8000);p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 p.on('dialog',d=>d.accept());
 await p.goto(url);assert.equal(await cash(p),60000);return p;
}
async function market(p,kind,label,ingredient='am'){
 await go(p,'market');await act(p,'marketCategory',kind);
 if(kind==='ingredients'&&ingredient==='pm')await act(p,'ingredientMode','pm');
 await wait(p,label);
}
async function weekStart(p,scenario){
 await menu(p,'week');await act(p,'weekStart',scenario);assert.equal(await cash(p),32000);
 const ranges=p.locator('[data-week-band]');
 assert.equal(await ranges.count(),8);
 const forecasts=await p.locator('.weekForecast h3').allTextContents();
 await act(p,'weekContinue');return forecasts;
}
async function getReport(p){
 await menu(p,'time');await wait(p,/等到七天結算/);await report(p).waitFor();
 assert.match(await date(p),/第 8 天/);assert.equal(await clock(p),'05:00');
 const out=await text(p,'#action');assert.match(out,/固定在 第 8 天 05:00 的快照/);
 return out;
}
async function waitForClosure(p,label){
 const updated=await p.locator('#noticeBtn').count();
 if(!updated){
  await sale(p).filter({hasText:'上一班'}).waitFor();
  const str=await sale(p).textContent();assert.ok(count(str)>0,label+' produced no sales: '+str);
  return str;
 }
 await p.locator('#noticeCount').waitFor();
 assert.equal(await sale(p).count(),0,'A finished shift should no longer be pinned to the shop');
 const fixedCash=await cash(p), fixedClock=await clock(p);
 await menu(p,'notices');const list=await p.locator('#action .receiptRow').count();
 assert.ok(list>0);await act(p,'noticeRead');
 await p.locator('.receiptTotals').waitFor();
 const str=await p.locator('#action .state').textContent();assert.ok(count(str)>0,label+' produced no sales: '+str);
 assert.match(await p.locator('#boxTitle').textContent(),/攤收攤明細/);
 assert.equal(await cash(p),fixedCash);assert.equal(await clock(p),fixedClock);
 assert.ok(!await p.locator('#noticeCount').isVisible());
 await act(p,'noticeBack');assert.equal(await p.locator('#action .receiptRow').count(),list);
 await act(p,'noticeRead');assert.equal(await cash(p),fixedCash);
 await go(p,'shop');return str;
}
async function weekday(b,errors){
 const p=await client(b,1320,errors);
 // Preserve a real inventory/cash change in the sandbox before switching.
 await market(p,'lunch',/進 6 份 滷雞腿便當/);assert.equal(await cash(p),55860);
 const forecasts=await weekStart(p,'weekday');assert.ok(forecasts[0].includes('通勤'));
 await market(p,'ingredients',/買 12 份早餐食材/);
 await go(p,'shop');await act(p,'lease');
 const cashAfterCost=await cash(p);assert.equal(cashAfterCost,15440);
 await act(p,'open','am');await sale(p).filter({hasText:'營業中'}).waitFor();
 assert.equal(await p.locator('.pad button:disabled').count(),4);
 const breakfast=await waitForClosure(p,'breakfast');
 assert.equal(await cash(p),cashAfterCost+900*count(breakfast));
 assert.equal(await action(p,'open','am').count(),0,'Cannot reopen the same breakfast window');
 await market(p,'lunch',/進 6 份 滷雞腿便當/);
 assert.equal(await cash(p),cashAfterCost+900*count(breakfast)-4140);
 await go(p,'shop');await wait(p,/等到午餐備餐/);
 const funded=await cash(p);await act(p,'hire','noon');assert.equal(await cash(p),funded-1800);
 await menu(p,'time');await act(p,'rest');await go(p,'shop');
 const lunch=await waitForClosure(p,'lunch');assert.equal(await cash(p),funded-1800+1050*count(lunch));
 const final=await getReport(p);assert.match(final,/開攤 2 班/);
 const originalGrouping=await report(p).textContent();await act(p,'weekContinue');
 await menu(p,'time');await wait(p,/過 1 小時/);assert.equal(await clock(p),'06:00');
 await menu(p,'week');assert.equal(await report(p).textContent(),originalGrouping);
 await act(p,'weekReturn');assert.equal(await cash(p),55860);assert.equal(await clock(p),'05:15');
 await menu(p,'bag');assert.match(await action(p,'itemSlot','meal:bento').getAttribute('aria-label'),/持有 6 份/);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.close();console.log('weekday: real breakfast and lunch, cash exact, staff fee, report frozen after continuing, sandbox restored',breakfast,lunch);
}
async function night(b,errors){
 const p=await client(b,320,errors);
 const ranges=await weekStart(p,'night');assert.ok(ranges[0].includes('公車'));
 await market(p,'ingredients',/買 36 份宵夜食材/,'pm');assert.equal(await cash(p),13280);
 await go(p,'shop');await act(p,'lease');assert.equal(await cash(p),1280);
 await wait(p,/等到宵夜備餐/);assert.equal(await clock(p),'20:30');
 await act(p,'open','pm');
 const late=await waitForClosure(p,'midnight shift');
 assert.equal(await clock(p),'02:00');assert.match(await date(p),/第 2 天/);
 assert.equal(await cash(p),1280+1150*count(late));assert.equal(await action(p,'open','pm').count(),0);
 await menu(p,'time');const guard=await text(p,'#action');assert.match(guard,/最早恢復：第 2 天 08:00/);
 const frozen=await cash(p);await act(p,'rest');assert.equal(await clock(p),'08:00');assert.equal(await cash(p),frozen);
 assert.doesNotMatch(await text(p,'#action'),/最早恢復/);
 const final=await getReport(p);assert.match(final,/開攤 1 班/);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.close();console.log('night: 320px actual midnight shift, next-day 02:00, 6h rest block, one salable shift',late);
}
async function rainy(b,errors){
 const p=await client(b,390,errors);
 const ranges=await weekStart(p,'rain');assert.ok(ranges[0].includes('雨天'));
 await go(p,'hall');await act(p,'loan');assert.equal(await cash(p),50000);assert.ok(await action(p,'loan').isDisabled());
 await market(p,'dinner',/進 6 份 滷肉飯套餐/);assert.equal(await cash(p),45920);
 await go(p,'shop');await act(p,'lease');assert.equal(await cash(p),33920);
 await wait(p,/等到晚餐備餐/);
 await act(p,'hire','dinner');assert.equal(await cash(p),31520);
 await menu(p,'time');await act(p,'rest');await go(p,'shop');
 const dinner=await waitForClosure(p,'rain dinner');assert.equal(await cash(p),31520+1060*count(dinner));
 await go(p,'high');await act(p,'lot','high');
 const final=await getReport(p);assert.match(final,/未到期貸款另有 17,500/);assert.match(final,/開攤 1 班/);
 await act(p,'weekContinue');await menu(p,'ledger');
 const pre=parsed(await text(p,'#action'));
 assert.equal(pre['可用'],0);assert.ok(pre['未付']>0&&pre['待付週款']>=17500,JSON.stringify(pre));
 await go(p,'hall');assert.ok(await action(p,'loan').isDisabled());assert.ok(await action(p,'pay').isDisabled());
 await act(p,'aid');assert.equal(await cash(p),6000);assert.ok(await action(p,'aid').isDisabled());assert.ok(!(await action(p,'pay').isDisabled()));
 await act(p,'pay');await menu(p,'ledger');
 const post=parsed(await text(p,'#action'));
 assert.equal(post['未付'],Math.max(0,pre['未付']-6000));assert.equal(post['可用'],Math.max(0,6000-pre['未付']));
 assert.ok(post['待付週款']<=pre['待付週款']&&post['待付週款']>=17500);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.close();console.log('rain: 390px real staffed dinner, two borrower denials + installment due + bridge pay',dinner,pre,post);
}
async function credit(b,errors){
 const p=await client(b,1320,errors);
 await go(p,'hall');await act(p,'loan');assert.equal(await cash(p),78000);
 await menu(p,'ledger');
 assert.deepEqual(parsed(await text(p,'#action')),{'可用':78000,'未付':0,'待付週款':21000,'待理賠':0});
 await menu(p,'time');
 // The official time button is repeatedly pressed, with no state injections or code hooks.
 const tomorrow=waitLabel(p,/到明早 05:00/);
 for(let i=0;i<55&&!/^第 43 天/.test(await date(p));i++)await tomorrow.evaluate(e=>e.click());
 assert.match(await date(p),/^第 43 天/);assert.equal(await clock(p),'05:00');
 await menu(p,'ledger');
 assert.deepEqual(parsed(await text(p,'#action')),{'可用':9000,'未付':0,'待付週款':0,'待理賠':0});
 await go(p,'hall');assert.ok(!(await action(p,'loan').isDisabled()));await act(p,'loan');assert.equal(await cash(p),27000);
 // An unfinished-run leave must be cancellable and leave both sandboxes untouched.
 await weekStart(p,'night');await market(p,'lunch',/進 6 份 麻醬乾麵/);
 assert.equal(await cash(p),29060);
 await menu(p,'week');
 p.removeAllListeners('dialog');
 p.once('dialog',d=>d.dismiss());
 await act(p,'weekReturn');assert.equal(await cash(p),29060);assert.equal(await clock(p),'05:15');
 p.once('dialog',d=>d.accept());
 await act(p,'weekReturn');assert.equal(await cash(p),27000);assert.match(await date(p),/^第 43 天/);
 await p.close();
 console.log('credit: six installments accounted with no arrears, next loan available, canceled switch and confirmed restore cleanly preserve both runs');
}
(async()=>{
 const errors=[],test={weekday,night,rainy,credit};
 const names=process.argv.slice(2).filter(x=>Object.hasOwn(test,x));
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
   for(const k of names.length?names:Object.keys(test))await test[k](b,errors);
   assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
