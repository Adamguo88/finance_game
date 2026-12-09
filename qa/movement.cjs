'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {passable}=require('../src/map.js');
const {chromium}=require('playwright');
const url=pathToFileURL(path.resolve(process.argv[2]??path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html'))).href;
const pos=p=>p.locator('#world').getAttribute('data-pos');
const stable=async(p,ms=185)=>{const a=await pos(p);await p.waitForTimeout(ms);assert.equal(await pos(p),a);};
const opts=p=>p.locator('#action');
const clock=p=>p.locator('#clock').textContent();
const go=async(p,id)=>{
 await p.locator('[data-menu=travel]').click();
 await p.locator('#action [data-key=travel][data-value="'+id+'"]').click();
 await p.locator('#action[data-at="'+id+'"]').waitFor();
};
const watch=(errors,p)=>{
 p.on('pageerror',e=>errors.push(e.message));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
};
async function keyboard(browser,errors){
 const p=await browser.newPage({viewport:{width:1320,height:910},reducedMotion:'no-preference'});
 watch(errors,p);await p.goto(url);
 assert.equal(await pos(p),'8,9');
 await p.evaluate(()=>{
  let before;
  window.movementTrace=[];
  document.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))before=document.querySelector('#world').dataset.pos;},true);
  document.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow'))window.movementTrace.push([e.key,e.repeat,before,document.querySelector('#world').dataset.pos,performance.now()]);});
 });
 await p.keyboard.press('ArrowRight');
 await p.evaluate(()=>{window.initialRightSprite=document.querySelector('#player').firstElementChild;});
 await p.keyboard.press('ArrowRight');
 assert.equal(await pos(p),'10,9');
 assert.ok(await p.evaluate(()=>window.initialRightSprite===document.querySelector('#player').firstElementChild),'same direction should reuse sprite node');
 let trace=await p.evaluate(()=>movementTrace);
 assert.deepEqual(trace.map(x=>x.slice(2,4)),[['8,9','9,9'],['9,9','10,9']]); // Both changes happen in their own keydown event.
 await p.waitForFunction(()=>document.querySelector('#player').getAttribute('transform')==='translate('+mx(10)+' '+my(9)+')');
 assert.equal(await clock(p),'05:00');
 await p.keyboard.down('ArrowRight');
 // Playwright does not generate OS repeat automatically; the game must continue without it.
 await p.waitForFunction(()=>Number(document.querySelector('#world').dataset.pos.split(',')[0])>=13,{},{timeout:500});
 trace=await p.evaluate(()=>movementTrace);
 assert.deepEqual(trace[2].slice(2,4),['10,9','11,9']);
 await p.keyboard.down('ArrowRight');
 trace=await p.evaluate(()=>movementTrace);
 const repeated=trace.at(-1);
 assert.equal(repeated[1],true);assert.equal(repeated[2],repeated[3]);
 await p.keyboard.up('ArrowRight');await stable(p);
 await p.keyboard.down('ArrowLeft');
 await p.locator('[data-menu=time]').click();
 assert.equal(await opts(p).getAttribute('data-at'),'time');
 const open=await pos(p);await p.keyboard.press('ArrowLeft');assert.equal(await pos(p),open);
 await p.keyboard.press('Escape');await stable(p);
 await p.keyboard.up('ArrowLeft');
 await p.locator('[data-menu=travel]').click();
 await p.locator('#action [data-key=auto]').click();await p.locator('#close').click();
 assert.equal(await p.locator('.pad button:disabled').count(),4);
 const auto=await pos(p);await p.keyboard.press('ArrowLeft');await stable(p);assert.equal(await pos(p),auto);
 await p.locator('[data-menu=travel]').click();
 await p.locator('#action [data-key=auto]').click();await p.locator('#close').click();
 await p.keyboard.down('ArrowLeft');await p.evaluate(()=>window.dispatchEvent(new Event('blur')));await stable(p);
 await p.keyboard.up('ArrowLeft');assert.equal(await clock(p),'05:00');
 await p.close();
 console.log('PASS keyboard: immediate distinct taps, hold repeat <=500ms without OS, sprite reuse, menu/auto/blur locks and no clock drift.');
}
async function touch(browser,errors){
 const p=await browser.newPage({viewport:{width:320,height:610},isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 watch(errors,p);await p.goto(url);
 const right=p.locator('.pad [data-dir=r]');
 await right.tap();assert.equal(await pos(p),'9,9');await stable(p);
 const cdp=await p.context().newCDPSession(p),r=await right.boundingBox(),x=r.x+r.width/2,y=r.y+r.height/2;
 await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
 await p.waitForFunction(()=>Number(document.querySelector('#world').dataset.pos.split(',')[0])>=12,{},{timeout:500});
 await cdp.send('Input.dispatchTouchEvent',{type:'touchCancel',touchPoints:[]});
 await stable(p);const [before,py]=(await pos(p)).split(',').map(Number);
 await p.locator('.pad [data-dir=l]').tap();assert.equal(await pos(p),[before-1,py].join(','));
 assert.equal(await clock(p),'05:00');
 await p.locator('.pad [data-dir=r]').press('Enter');assert.equal(await pos(p),[before,py].join(','));
 await p.close();console.log('PASS 320px touch: single tap, steady hold, pointer cancel stops, semantic Enter travels one tile.');
}
async function stalls(browser,errors,staff){
 const p=await browser.newPage({viewport:{width:1320,height:910},reducedMotion:'reduce'});
 watch(errors,p);await p.goto(url);
 await go(p,'shop');await p.locator('#action [data-key=lease]').click();
 await go(p,'market');await p.locator('[data-key=marketCategory][data-value=ingredients]').click();await p.getByRole('button',{name:/買 24 份早餐食材/}).click();
 await go(p,'shop');await p.locator('#action [data-key="'+(staff?'hire':'open')+'"][data-value=am]').click();
 assert.match(await p.locator('#action .saleBox strong').innerText(),/營業中/);
 await p.locator('#close').click();
 const old=await pos(p),[x,y]=old.split(',').map(Number);
 const [key,dx,dy]=[['ArrowUp',0,-1],['ArrowDown',0,1],['ArrowLeft',-1,0],['ArrowRight',1,0]].find(([,dx,dy])=>passable(x+dx,y+dy));
 // Sample the same trusted key event, not the gap between remote calls: a self-run stall has its own ticking sales clock.
 await p.evaluate(()=>{
  const read=()=>[document.querySelector('#world').dataset.pos,document.querySelector('#clock').textContent];
  const trace=[];
  document.addEventListener('keydown',()=>trace.push(read()),{capture:true,once:true});
  document.addEventListener('keydown',()=>trace.push(read()),{once:true});
  window.stallKeyTrace=trace;
 });
 await p.keyboard.press(key);
 const [before,after]=await p.evaluate(()=>window.stallKeyTrace);
 assert.equal(after[0],staff?[x+dx,y+dy].join(','):old);
 assert.equal(after[1],before[1]);
 await p.close();
 console.log('PASS stall movement '+(staff?'allowed when staffed':'blocked when self-run'));
}
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 const errors=[];try{
  await keyboard(b,errors);await touch(b,errors);await stalls(b,errors,true);await stalls(b,errors,false);
  assert.deepEqual(errors,[]);
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
