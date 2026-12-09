'use strict';
const {chromium}=require('playwright'), A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
const cmd=(p,k,v)=>p.locator('#action button[data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const menu=(p,id)=>p.locator('button[data-menu="'+id+'"]');
const ledger=async p=>Promise.all(['#clock','#balance'].map(x=>p.locator(x).textContent()));
const view=async p=>p.locator('#action').textContent();
async function go(p,where){await menu(p,'travel').click();await cmd(p,'travel',where).click();await p.locator('#action[data-at="'+where+'"]').waitFor();}
function luminance(c){return c.match(/[\d.]+/g).slice(0,3).map(Number).map(x=>{x/=255;return x<.04045?x/12.92:((x+.055)/1.055)**2.4;}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0);}
async function checkContrast(btn){
 const [fg,bg]=await btn.evaluate(x=>{const s=getComputedStyle(x);return [s.color,s.backgroundColor];});
 const [l,d]=[luminance(fg),luminance(bg)].sort((a,b)=>b-a);
 A((l+.05)/(d+.05)>=4.5,fg+' vs '+bg);
}
async function run(b,v,mobile,screens){
 const p=await b.newPage({viewport:v,isMobile:mobile,hasTouch:mobile,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 await p.goto(url);
 const hud=await p.locator('.hud').boundingBox(),nav=await p.locator('.topMenu').boundingBox();
 A(hud.x+hud.width<=nav.x||hud.y+hud.height<=nav.y,'HUD overlaps nav '+JSON.stringify(v));
 await menu(p,'bag').click();
 A.match(await view(p),/背包目前是空的/);
 await cmd(p,'bagTab','status').click();A.match(await view(p),/可自由行動/);
 A.deepEqual(await ledger(p),['05:00','60,000']);
 await go(p,'market');
 A.equal(await cmd(p,'stock').count(),0);A.equal(await cmd(p,'buyMeal').count(),0);
 A.deepEqual(await cmd(p,'marketCategory').evaluateAll(els=>els.map(e=>e.dataset.value)),['breakfast','lunch','dinner','ingredients']);
 if(screens)await p.screenshot({path:'qa/shop-mobile.png'});
 for(const [id,name] of [['breakfast','紫米飯糰'],['lunch','滷雞腿便當'],['dinner','虱目魚湯套餐']]){
   const btn=cmd(p,'marketCategory',id);
   if(!mobile){await btn.hover();await checkContrast(btn);}
   await btn.click();
   A.match(await view(p),new RegExp(name));A.equal(await cmd(p,'buyMeal').count(),4);
   if(id==='lunch'){
     await cmd(p,'buyMeal','bento').filter({hasText:'進 6 份'}).click();
     A.deepEqual(await ledger(p),['05:15','55,860']);
     A.match(await view(p),/已進貨/);
   }
   await cmd(p,'marketCategory','all').click();
 }
 await cmd(p,'marketCategory','ingredients').click();
 await cmd(p,'ingredientMode','pm').click();
 A.match(await view(p),/買 12 份宵夜優選食材/);
 A(!/買 12 份早餐食材/.test(await view(p)));
 await cmd(p,'ingredientMode','am').click();
 await p.getByRole('button',{name:/買 12 份早餐優選食材/}).click();
 A.deepEqual(await ledger(p),['05:45','49,620']);
 await p.locator('#close').click();
 // The field label in the user's screenshot is a nearby map pin, not a dialog button.
 if(!mobile){
   const pin=p.locator('.pin.nearby[data-pin="market"]');
   A(await pin.isVisible()); await pin.hover(); await checkContrast(pin);
   await p.mouse.move(2,2);await pin.focus(); await p.keyboard.press('Shift');await checkContrast(pin);
 }
 await menu(p,'bag').click();
 const bagItem=(key)=>cmd(p,'itemSlot',key);
 A.equal(await p.locator('#action .itemSlot').count(),12);
 A.match(await bagItem('meal:bento').getAttribute('aria-label'),/滷雞腿便當/);
 A.match(await bagItem('stock:am:premium').getAttribute('aria-label'),/早餐優選食材/);
 await bagItem('stock:am:premium').click();
 A.match(await view(p),/第 3 天 05:45/);
 await bagItem('meal:bento').click();
 if(screens)await p.screenshot({path:'qa/bag-mobile.png'});
 A.equal(await cmd(p,'eatMeal').count(),0);
 A.deepEqual(await ledger(p),['05:45','49,620']);
 await cmd(p,'bagTab','status').click();A.match(await view(p),/可自由行動/);
 await go(p,'job');await cmd(p,'work').click();await cmd(p,'workTask','job').click();await menu(p,'bag').click();
 await bagItem('work').click();A.match(await view(p),/麵包托盤/);
 await cmd(p,'bagTab','status').click();A.match(await view(p),/麵包坊上班中/);
 const clip=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
 A(clip[0]<=clip[1]+1);A.deepEqual(errors,[]);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});try{
 await Promise.all([run(b,{width:1320,height:900},false,false),run(b,{width:320,height:600},true,true),run(b,{width:390,height:844},true,false)]);
 console.log('PASS: shop category flows, meal/ingredients inventory, expiration display + valid sale inventory, on-shift status, nearby-pin contrast and phone layout, HTML stays offline.');
}finally{await b.close();}})().catch(e=>{console.error(e);process.exit(1);});
