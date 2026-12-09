'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv.find(a=>a.endsWith('.html'))??path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html'))).href;
const text=(p,s)=>p.locator(s).first().textContent();
const cash=async p=>Number((await text(p,'#balance')).replace(/,/g,''));
const clk=p=>text(p,'#clock');
const pane=(p,id)=>p.locator('#action[data-at="'+id+'"]');
const cmd=(p,k,v,route,n)=>p.locator('#action [data-key="'+k+'"]'+(v!=null?'[data-value="'+v+'"]':'')+(route?'[data-route="'+route+'"]':'')+(n?'[data-qty="'+n+'"]':'')).first();
const isPhone=p=>p.viewportSize().width<500;
const hit=(p,l)=>isPhone(p)?l.tap():l.click();
const act=(p,k,v,route,n)=>hit(p,cmd(p,k,v,route,n));
const wait=(p,re)=>hit(p,p.getByRole('button',{name:re}).first());
async function nav(p,key){
 const i=p.locator('[data-menu="'+key+'"]').first();
 if(await p.locator('#game').getAttribute('data-menu')!==key)await hit(p,i);
 await pane(p,key).waitFor();
}
async function go(p,id){
 await nav(p,'travel');await act(p,'travel',id);await pane(p,id).waitFor();
}
const buy=(p,n=12)=>act(p,'buyMeal','bento',null,n);
const accept=(p,id)=>act(p,'orderAccept',id);
const caseOf=(p,id)=>p.locator('#action [data-order="'+id+'"]').first();
async function client(b,width,errors){
 const mobile=width<500,p=await b.newPage({viewport:{width,height:mobile?650:900},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 p.setDefaultTimeout(10000);p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);assert.equal(await cash(p),60000);
 if(mobile){
  const menus=await p.locator('.topMenu button').evaluateAll(bs=>bs.map(b=>{
   const r=b.getBoundingClientRect(),target=document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2);
   const hud=document.querySelector('.hud').getBoundingClientRect();
   return {id:b.dataset.menu,hit:b.contains(target),inViewport:r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight,
     overlaps:r.left<hud.right&&r.right>hud.left&&r.top<hud.bottom&&r.bottom>hud.top};
  }));
  assert.ok(menus.length===4&&menus.every(x=>x.hit&&x.inViewport&&!x.overlaps),JSON.stringify(menus));
 }
 return p;
}
async function start(p){
 const l=p.locator('#deliveryBtn');await l.waitFor();
 const r=await l.boundingBox();
 assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=p.viewportSize().width&&r.y+r.height<=p.viewportSize().height,JSON.stringify(r));
 await hit(p,l);await act(p,'deliveryStart');assert.equal(await cash(p),28000);assert.equal(await clk(p),'05:00');await act(p,'deliveryContinue');
}
async function both(p){
 await go(p,'hall');await accept(p,'school');assert.equal(await cash(p),28000);
 await go(p,'shop');await accept(p,'night');assert.equal(await cash(p),31600);
}
const states={school:'hall',night:'shop'};
async function shipping(p,id,way='bridge',n=12,instrument=false){
 const cmdButton=cmd(p,'orderShip',id,way,n);assert.ok(!(await cmdButton.isDisabled()));
 const before=instrument?[await cash(p),await clk(p)]:null;
 if(instrument)await p.evaluate(()=>{
  window.sceneMoves=[];
  window.traceObserver?.disconnect();
  window.traceObserver=new MutationObserver(()=>window.sceneMoves.push(document.querySelector('#world').dataset.pos));
  window.traceObserver.observe(document.querySelector('#world'),{attributes:true,attributeFilter:['data-pos']});
  document.addEventListener('click',e=>{
   if(e.target.closest('[data-key=orderShip]'))
    window.onDispatch={
     tile:document.querySelector('#world').dataset.pos,
     cash:Number(document.querySelector('#balance').textContent.replace(/,/g,'')),
     clock:document.querySelector('#clock').textContent,
     toast:document.querySelector('#toast').hidden?'':document.querySelector('#toast').textContent,
     objective:document.querySelector('#objective').textContent,menu:document.querySelector('#game').dataset.menu,
     locked:document.querySelectorAll('.pad button:disabled').length
    };
  },{once:true});
 });
 await hit(p,cmdButton);await pane(p,states[id.split('-')[0]]).waitFor();
 const arrival=await caseOf(p,id).getAttribute('data-state');
 if(instrument){
  const travel=await p.evaluate(()=>({path:sceneMoves,dispatch:onDispatch}));
  const y=way==='bridge'?9:16;
  assert.ok(travel.path.includes('18,'+y)&&travel.path.includes('19,'+y),JSON.stringify(travel.path));
  const d=travel.dispatch;
  assert.equal(travel.path.at(-1),id.startsWith('school')?'25,13':'25,7');
  assert.notEqual(d.tile,travel.path.at(-1));assert.deepEqual([d.cash,d.clock],before);
  assert.doesNotMatch(d.toast,/貨已送達/);assert.match(d.objective,/配送中.*到貨/);
  assert.equal(d.menu,'map');assert.equal(d.locked,4);assert.match(await text(p,'#toast'),/貨已送達/);
  console.log('route trace',way,'click snapshot',d,'final tile',travel.path.at(-1));
 }
 return arrival;
}
async function report(p){
 await nav(p,'time');await wait(p,/等到第三天結算/);
 await pane(p,'delivery').waitFor();
 assert.match(await text(p,'#boxTitle'),/三天結算/);assert.match(await text(p,'#dateText'),/第 4 天/);assert.equal(await clk(p),'05:00');
}
async function viewport(p){
 const s=await p.evaluate(()=>{const d=document.getElementById('overlay').getBoundingClientRect(),a=document.getElementById('world').getBoundingClientRect();
  return [d.x,d.right,d.y,d.bottom,a.width,a.height,innerWidth,innerHeight,document.documentElement.scrollWidth];});
 assert.ok(s[0]>=0&&s[1]<=s[6]&&s[2]>=0&&s[3]<=s[7]&&s[4]===s[6]&&s[5]===s[7]&&s[8]<=s[6],JSON.stringify(s));
}
async function ontime(b,errors){
 const p=await client(b,1320,errors);
 // Put a real prior purchase in the separate free-play run.
 await go(p,'market');await act(p,'marketCategory','lunch');await buy(p,6);assert.equal(await cash(p),55860);
 await start(p);await both(p);
 await go(p,'market');await buy(p);await buy(p);assert.equal(await cash(p),15040);assert.equal(await clk(p),'05:30');
 assert.equal(await shipping(p,'school','bridge',12,true),'fulfilled');assert.equal(await cash(p),28000);assert.equal(await clk(p),'06:15');
 await go(p,'market');assert.equal(await shipping(p,'night','bridge',12,true),'fulfilled');
 assert.equal(await cash(p),28000);assert.equal(await clk(p),'07:00');
 assert.match(await caseOf(p,'night').textContent(),/尾款待收 11,280.*不是現金/);
 await report(p);
 assert.match(await caseOf(p,'school-repeat').textContent(),/優先合作.*12 份 × 1,260/);
 assert.match(await caseOf(p,'night-repeat').textContent(),/優先合作.*12 份 × 1,420.*訂金 4,800/);
 await go(p,'hall');await accept(p,'school-repeat');
 await go(p,'market');await buy(p);assert.equal(await shipping(p,'school-repeat'),'fulfilled');assert.equal(await cash(p),34840);
 // Tail settles exactly once through normal clock UI across the scheduled storm pause.
 await nav(p,'time');await wait(p,/下場雨：第 8 天/);
 assert.equal(await clk(p),'09:00');assert.equal(await cash(p),38120); // living -8,000 and tail +11,280
 await wait(p,/過 1 小時/);assert.equal(await cash(p),38120);
 await nav(p,'delivery');p.once('dialog',d=>d.dismiss());await act(p,'deliveryExit');
 assert.equal(await cash(p),38120);
 p.once('dialog',d=>d.accept());await act(p,'deliveryExit');assert.equal(await cash(p),55860);assert.equal(await clk(p),'05:15');
 await nav(p,'bag');assert.match(await cmd(p,'itemSlot','meal:bento').getAttribute('aria-label'),/持有 6 份/);await viewport(p);
 await p.close();console.log('PASS desktop: both on-time, +12,960 immediate only, +11,280 one-week tail only once, repeat, separate state restored.');
}
async function collision(b,errors){
 const p=await client(b,390,errors);await start(p);await both(p);
 await go(p,'job');await wait(p,/等下一個排班/);assert.equal(await clk(p),'05:30');
 await act(p,'work');const payBase=await cash(p);
 for(const id of ['job','market','shop','job']){
   if(!await pane(p,id).isVisible())await go(p,id);await act(p,'workTask',id);
   if(id!=='job'||await clk(p)==='06:00')assert.equal(await cash(p),payBase);
 }
 assert.equal(await clk(p),'08:30');assert.equal(await cash(p),40600);
 await go(p,'market');await buy(p);await buy(p);assert.equal(await clk(p),'09:00');
 assert.ok(await cmd(p,'orderShip','school','bridge',12).isDisabled());assert.match(await cmd(p,'orderShip','school','bridge',12).textContent(),/與封橋重疊/);
 assert.equal(await shipping(p,'school','detour',12,true),'fulfilled');assert.equal(await clk(p),'10:20');assert.equal(await cash(p),37000);
 await go(p,'market');
 assert.ok(await cmd(p,'orderShip','night','detour',12).isDisabled());assert.match(await cmd(p,'orderShip','night','detour',12).textContent(),/到不了約定期限/);
 await go(p,'shop');await act(p,'orderNegotiate','night');assert.equal(await cmd(p,'orderNegotiate','night').count(),0);
 assert.match(await caseOf(p,'night').textContent(),/12 份 × 1,100.*19:00/);
 await go(p,'market');assert.equal(await shipping(p,'night','detour'),'fulfilled');assert.equal(await clk(p),'11:40');assert.equal(await cash(p),37000);
 assert.match(await caseOf(p,'night').textContent(),/尾款待收 9,600/);
 await report(p);assert.match(await caseOf(p,'school-repeat').textContent(),/優先合作/);
 assert.match(await caseOf(p,'night-repeat').textContent(),/一般合作/);await viewport(p);
 await p.close();console.log('PASS 390px: payroll, disabled bridge, real south path, disabled late option, one negotiation, immediate-school/deferred-night totals.');
}
async function miss(b,errors){
 const p=await client(b,320,errors);await start(p);await both(p);
 await go(p,'market');await buy(p);assert.equal(await cash(p),23320);
 assert.equal(await shipping(p,'night','bridge',6),'accepted');assert.equal(await cash(p),23320);
 assert.match(await caseOf(p,'night').textContent(),/已交 6／12.*含須退的訂金 1,800/);
 p.once('dialog',d=>d.dismiss());await act(p,'orderCancel','night');assert.equal(await cash(p),23320);
 p.once('dialog',d=>d.accept());await act(p,'orderCancel','night');
 assert.equal(await cash(p),21520);assert.equal(await caseOf(p,'night').getAttribute('data-state'),'cancelled');
 assert.match(await caseOf(p,'night').textContent(),/未交訂金應退 1,800/);
 await go(p,'market');await act(p,'orderSalvage',null,null,6);assert.equal(await cash(p),24460);
 assert.ok(await cmd(p,'orderSalvage',null,null,6).isDisabled());
 await report(p);assert.equal(await caseOf(p,'school').getAttribute('data-state'),'missed');
 assert.match(await caseOf(p,'school-repeat').textContent(),/補信任小單.*6 份/);
 assert.match(await caseOf(p,'night-repeat').textContent(),/補信任小單.*6 份.*訂金 1,200/);
 p.once('dialog',d=>d.dismiss());await act(p,'deliveryStart');assert.equal(await cash(p),24460);
 p.once('dialog',d=>d.accept());await act(p,'deliveryStart');assert.equal(await cash(p),28000);assert.equal(await clk(p),'05:00');
 assert.ok(!(await caseOf(p,'school-repeat').count()));await viewport(p);
 await p.close();console.log('PASS 320px: part accepted, cancel confirmation, partial refund, salvage once, other order missed, both reduced repeat offers, reset no leakage.');
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[],tests={ontime,collision,miss},names=process.argv.slice(2).filter(k=>Object.hasOwn(tests,k));
 try{for(const t of names.length?names:Object.keys(tests))await tests[t](b,errors);assert.deepEqual(errors,[]);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
