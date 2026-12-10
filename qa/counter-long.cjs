'use strict';
const {chromium}=require('playwright');
const {url,A,panel,cmd,stamp,cash,day,menu,name,go,dialog,until,clock,hit}=require('./manager-browser.cjs');
const {runShift,nextMorning,pane}=require('./store-browser.cjs');
const {choose,read,advanceBuy,apply,lead,saleReceipt,base}=require('./counter-browser.cjs');
async function sell(p,k,wealth,y){
 const d=await day(p),weekend=(d-1)%7>=5;
 const big=wealth>=65000;
 let preset=weekend?3:1;
 if(k==='noon'&&weekend&&d%3===0)preset=2;
 await choose(p,k,preset,(d%3===1?'whole':'early'));
 if(big&&k!=='noon'){
  await hit(p,'counterStep',weekend?'1:1':'0:1');
  if(k==='pm'||k==='am')await hit(p,'counterStep',weekend?'0:1':'1:1');
 }
 let q=await read(p),downs=0;
 while((q.free<q.buy||q.pay>wealth-5100)&&downs<5){
  const want=q.a.add>=q.b.add?['0:-1','1:-1']:['1:-1','0:-1'];
  let done=false;
  for(const key of want)if(await cmd(p,'counterStep',key).isEnabled()){await hit(p,'counterStep',key);done=true;break;}
  if(!done)break;
  q=await read(p);downs++;
 }
 await advanceBuy(p);
 const t=await apply(p);await lead(p);
 const sale=await runShift(p,k);const receipt=await saleReceipt(p,k);
 A(receipt.quick+receipt.sig>0);
 A.equal(receipt.buy,t.q.pay);
 const data={day:sale.closed[0],m:k,preset,down:downs,pay:t.q.pay,qty:t.q.buy,first:t.before,close:sale.closed,...receipt};
 y.push(data);
 return data;
}
async function main(p){
 const start=await base(p),series=[];
 let loops=0,waits=0,nowDay=true,first,shift,flipped,old=0;
 while(await day(p)<575||await cash(p)<1080000){
  A(++loops<250);
  const d=await day(p),c=await cash(p);
  if(nowDay&&d>=285){
   await go(p,'high');
   if(await cmd(p,'storeFlip','night').isEnabled()){
    await dialog(p,cmd(p,'storeFlip','night'));
    await until(async()=>await pane(p).getAttribute('data-concept')==='night',()=>name(p,/等新菜單生效/),5);
    flipped=await stamp(p);nowDay=false;continue;
   }
  }
  if(c>=1260000&&d<575){await clock(p,/等一週同一時刻/);waits++;continue;}
  await nextMorning(p);
  const meals=nowDay?['am','noon']:['dinner','pm'];
  for(const k of meals){
   shift=await sell(p,k,await cash(p),series);
   if(shift.at[2]>=1000000)first??=shift.at;
   if(shift.down)old++;
  }
  if(series.length%10===0)console.log(JSON.stringify({step:series.length,at:shift.at,m:shift.m,trim:old}));
 }
 const end=await stamp(p);
 await go(p,'high');
 const stats={units:Number(await pane(p).getAttribute('data-units')),shifts:Number(await pane(p).getAttribute('data-shifts')),store:(await pane(p).textContent()).match(/累計實收[^。]*/)?.[0]};
 A.equal(stats.shifts,series.length);
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 A(end[0]>=575&&end[2]>1080000&&first&&flipped);
 A.equal(new Set(series.map(x=>x.m)).size,4);
 A(await p.evaluate(()=>!s.loan&&!s.bridge&&!s.workshop&&s.due===0&&!s.lots.low.tenant&&!s.lots.high.tenant));
 console.log(JSON.stringify({route:'counter menus 80+ weeks with real browser, no loans or rent',start,first,flipped,stats,loops,waits,old,end,net:end[2]-60000,loans:0,arrears:0,series}));
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 const p=await b.newPage({viewport:{width:1280,height:850},reducedMotion:'reduce'});
 const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(15000);
 if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
 try{await p.goto(url);await main(p);A.deepEqual(err,[]);console.log('PASS long');}
 catch(e){console.error(await stamp(p),(await panel(p).textContent()).slice(0,3200),err);throw e;}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
