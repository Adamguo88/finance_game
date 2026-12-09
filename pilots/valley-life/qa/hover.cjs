'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const workspace=path.resolve(__dirname,'../..');
const playwright=()=>{for(const mod of ['playwright','playwright-core',path.join(workspace,'finance-game-integration/node_modules/playwright-core')]){try{return require(mod);}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}}throw Error('Install Playwright or playwright-core to run browser QA.');};
const {chromium}=playwright();
const binary=process.env.CHROMIUM?null:require(path.join(workspace,'policy-complex/deps/node_modules/@sparticuz/chromium/build/index.js')).default;
const baseline=process.argv.includes('--baseline');
const explicit=process.argv.slice(2).find(x=>!x.startsWith('--'));
const target=explicit??path.join(__dirname,'../dist',fs.readdirSync(path.join(__dirname,'../dist')).filter(n=>n.endsWith('.html')).sort((a,b)=>+b.includes('指南')-+a.includes('指南'))[0]);
const url=pathToFileURL(path.resolve(target)).href;
const color=v=>{
 const rgb=v.match(/[\d.]+/g).map(Number);
 assert.ok(rgb.length>=3&&!(rgb.length===4&&rgb[3]!==1),'Expected opaque color: '+v);
 return rgb.slice(0,3).map(x=>(x/=255)<=.04045?x/12.92:((x+.055)/1.055)**2.4)
  .reduce((l,x,i)=>l+x*[.2126,.7152,.0722][i],0);
};
const ratio=(first,second)=>{const v=[color(first),color(second)].sort((a,b)=>b-a);return(v[0]+.05)/(v[1]+.05);};
const measure=async(button)=>button.evaluate(e=>{
 const s=getComputedStyle(e),hint=e.querySelector('small');
 return {background:s.backgroundColor,body:s.color,hint:hint?getComputedStyle(hint).color:s.color,
  focus:e.matches(':focus-visible'),hover:e.matches(':hover'),outline:s.outlineStyle,outlineWidth:parseFloat(s.outlineWidth)};
});
const desktop=async(browser)=>{
 const p=await browser.newPage({viewport:{width:1320,height:910},reducedMotion:'reduce'});
 const errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('remote request '+r.url());});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);
 await p.locator('[data-menu="travel"]').click();
 await p.locator('#action [data-key="travel"][data-value="job"]').click();
 await p.locator('#action[data-at="job"]').waitFor();
 const primary=p.locator('#action button[data-key="travel"][data-value="hall"]');
 const secondary=p.locator('#action .commands button[data-key="wait"]:enabled').first();
 const sample=async(button)=>{const s=await measure(button);return {...s,bodyRatio:ratio(s.background,s.body),hintRatio:ratio(s.background,s.hint)};};
 for(const [name,btn] of [['primary',primary],['secondary',secondary]]){
  await p.mouse.move(3,3);
  const normal=await sample(btn);
  await btn.hover();
  const hover=await sample(btn);
  assert.ok(hover.hover);
  await p.mouse.move(3,3);
  await p.locator('#close').focus();
  for(let i=0;i<18&&!await btn.evaluate(e=>e.matches(':focus-visible'));i++)await p.keyboard.press('Tab');
  const focus=await sample(btn);assert.ok(focus.focus&&!focus.hover&&focus.outline!=='none'&&focus.outlineWidth>=2,'Expected visible keyboard focus, without mouse hover');
  const report=[normal,hover,focus];
  console.log(name,report.map((x,i)=>[ ['normal','hover','focus'][i],x.background,x.body,x.hint,x.bodyRatio.toFixed(2),x.hintRatio.toFixed(2)]));
  for(const [idx,x] of report.entries()){
   if(baseline&&name==='primary'&&idx===1)assert.ok(x.bodyRatio<1.5&&x.hintRatio<1.5,'Baseline should show cream on cream');
   else assert.ok(x.bodyRatio>=4.5&&x.hintRatio>=4.5,name+' '+idx+' insufficient text contrast');
  }
 }
 await primary.click();
 await p.locator('#action[data-at="hall"]').waitFor({state:'visible'});
 assert.deepEqual(errors,[]);
 await p.close();
};
const mobile=async(browser)=>{
 const p=await browser.newPage({viewport:{width:320,height:600},isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('remote request '+r.url());});
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(url);
 const geometry=await p.locator('#world').evaluate(e=>{const r=e.getBoundingClientRect();return [r.x,r.y,r.width,r.height,innerWidth,innerHeight];});
 assert.deepEqual(geometry,[0,0,320,600,320,600]);
 const menuHit=await p.locator('.topMenu button').evaluateAll(buttons=>buttons.map(b=>{
  const r=b.getBoundingClientRect(),e=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
  return [b.dataset.menu,r.x,r.right,b.contains(e)];
 }));
 for(const [name,x,right,hit] of menuHit)assert.ok(x>=0&&right<=320&&hit,'Unreachable mobile menu '+name);

 await p.locator('[data-menu="travel"]').tap();
 await p.locator('#action [data-key="travel"][data-value="job"]').tap();
 const d=p.locator('#overlay');
 await d.waitFor();await p.locator('#action[data-at="job"]').waitFor();
 const r=await d.boundingBox();
 assert.ok(r.x>=0&&r.y>=0&&r.x+r.width<=320&&r.y+r.height<=600,JSON.stringify(r));
 await p.locator('#action button[data-value="hall"]').tap();
 await p.locator('#action[data-at="hall"]').waitFor();
 await p.locator('#close').tap();assert.ok(!await d.isVisible());
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 const guide=p.locator('#guideBtn');
 if(await guide.count()){
  const pos=await guide.boundingBox();
  assert.ok(pos.x>=0&&pos.y>=0&&pos.x+pos.width<=320&&pos.y+pos.height<=600);
  const beforeCash=await p.locator('#balance').textContent(),beforeClock=await p.locator('#clock').textContent();
  await guide.tap();
  await p.locator('[data-tab="brief"]').tap();
  assert.match(await p.locator('#boxTitle').textContent(),/理財懶人包/);
  assert.ok(await p.locator('#action .summaryBox').count()>=3);
  await p.locator('[data-tab="lesson"]').tap();
  await p.locator('#action [data-key="pickGuide"][data-value="job"]').tap();
  assert.match(await p.locator('#lessonTag').textContent(),/新手教學/);
  await p.locator('#action [data-key="guideGo"][data-value="job"]').tap();
  await p.locator('#action[data-at="job"]').waitFor();
  assert.equal(await p.locator('#balance').textContent(),beforeCash);
  assert.equal(await p.locator('#clock').textContent(),beforeClock);
  await p.locator('#close').tap();
  await p.locator('#lessonNext').tap();
  await p.locator('#action[data-at="job"]').waitFor();
  assert.equal(await p.locator('#balance').textContent(),beforeCash);
  await p.locator('#close').tap();
  console.log('PASS: 320×600 guide and tracker touch; tabs, lesson selection and navigation; no auto spend/time');
 }
 console.log('PASS: 320×600 full map, reachable bakery and hall dialogs through touch');
 assert.deepEqual(errors,[]);
 await p.close();
};
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM??await binary.executablePath(),args:binary?.args??['--no-sandbox','--disable-dev-shm-usage']});
 try{await desktop(b);await mobile(b);}finally{await b.close();}
})().catch(e=>{console.error(e);process.exit(1);});
