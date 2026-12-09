'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const root=path.resolve(__dirname,'..'),workspace=path.dirname(root);
const playwright=()=>{for(const mod of ['playwright','playwright-core',path.join(workspace,'finance-game-integration/node_modules/playwright-core')]){try{return require(mod);}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}}throw Error('Install Playwright or playwright-core to run browser QA.');};
const {chromium}=playwright(),target=process.argv[2]??path.join(root,'dist','溪谷小鎮-市場設備行-離線試玩.html'),url=pathToFileURL(path.resolve(target)).href;
assert.ok(fs.existsSync(target),'Build the current offline HTML before running QA');
const intersects=(a,b)=>a&&b&&a.x<b.x+b.width&&a.x+a.width>b.x&&a.y<b.y+b.height&&a.y+a.height>b.y;
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
  for(const [width,height,mobile,expanded] of [[1320,910,false,true],[390,844,true,false],[320,600,true,false],[844,390,true,false]]){
   const page=await b.newPage({viewport:{width,height},isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
   const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
   await page.goto(url);
   const toggle=page.locator('.mini-toggle'),body=page.locator('#minimap-body'),clock=page.locator('#clock'),cash=page.locator('#balance');
   const before=[await clock.textContent(),await cash.textContent()];
   assert.equal(await toggle.getAttribute('aria-expanded'),String(expanded));assert.equal(await body.isVisible(),expanded);
   if(!expanded)await toggle.click();
   assert.equal(await body.isVisible(),true);
   assert.equal(await body.locator('[data-mini-slot]').count(),9);
   assert.equal(await body.locator('[data-mini-slot=dealer], [data-mini-slot=garage]').count(),2);
   assert.equal(await body.locator('svg').getAttribute('viewBox'),'0 0 31 22');
   for(const selector of ['.topMenu','#lessonBar','#guideBtn','.hud','.pad','#interact'])assert.ok(!intersects(await page.locator('#minimap').boundingBox(),await page.locator(selector).boundingBox()),'Mini-map overlaps '+selector+' @ '+width+'x'+height);
   const readPosition=()=>body.locator('.mini-player').getAttribute('transform');
   const first=await readPosition();
   await page.keyboard.press('ArrowRight');
   await page.waitForFunction(value=>document.querySelector('.mini-player').getAttribute('transform')!==value,first);
   assert.notEqual(await readPosition(),first);
   assert.deepEqual([await clock.textContent(),await cash.textContent()],before);
   await page.locator('.topMenu [data-menu=travel]').click();
   assert.equal(await toggle.isVisible(),false);
   await page.locator('#action [data-key=travel][data-value=hall]').click();
   await body.locator('[data-mini-slot=hall][data-target]').waitFor();
   assert.match(await body.locator('.mini-destination').textContent(),/小鎮公所/);
   await page.locator('#action[data-at=hall]').waitFor();assert.equal(await toggle.isVisible(),false);
   await page.locator('#close').click();
   assert.equal(await body.locator('[data-target]').count(),0);
   assert.deepEqual([await clock.textContent(),await cash.textContent()],before);
   await toggle.focus(); await page.keyboard.press('Enter');assert.equal(await body.isVisible(),false);
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('minimap: desktop + three mobile layouts, markers, player/route, panels, focus, offline time/cash neutrality passed');
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
