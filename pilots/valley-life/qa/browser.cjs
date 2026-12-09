'use strict';
const {chromium}=require('playwright');
const A=require('assert/strict');
const path=require('path');
const {pathToFileURL}=require('url');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
const logs=[];
const menu=async(p,id)=>{if(await p.locator('#game').getAttribute('data-menu')!==id)await p.locator('[data-menu="'+id+'"]').click();await p.locator('#overlay').waitFor({state:'visible'});};
const go=async(p,id)=>{await menu(p,'travel');await p.locator('#action [data-key=travel][data-value="'+id+'"]').click();await p.locator('#action[data-at="'+id+'"]').waitFor({state:'visible'});};
const press=async(p,key,v)=>{
 const s='#action button[data-key="'+key+'"]'+(v?'[data-value="'+v+'"]':'');
 await p.locator(s).first().click();
};
const text=(p,id)=>p.locator('#'+id).textContent();
const rain=async p=>{await menu(p,'time');await p.getByRole('button',{name:/下場雨：第 8 天/}).click();A.equal(await text(p,'clock'),'09:00');};
async function play(b,mode){
 const p=await b.newPage({viewport:mode==='morning'?{width:1320,height:910}:mode==='night'?{width:390,height:750}:{width:320,height:650},hasTouch:mode==='night',isMobile:mode==='night',reducedMotion:'reduce'});
 p.on('pageerror',e=>logs.push(String(e)));p.on('request',r=>{if(/^https?:/.test(r.url()))logs.push(r.url());});
 await p.goto(url);A.equal(await text(p,'balance'),'60,000');A.equal(await text(p,'clock'),'05:00');
 const geometry=await p.evaluate(()=>{const r=document.getElementById('world').getBoundingClientRect();return [r.width,r.height,innerWidth,innerHeight]});
 A.deepEqual(geometry.slice(0,2),geometry.slice(2));
 if(mode==='job'){
  await p.screenshot({path:path.join(__dirname,'rpg-desktop.png'),fullPage:true});
  await p.keyboard.press('ArrowLeft');A.equal(await text(p,'clock'),'05:00');
  await go(p,'job');await p.getByRole('button',{name:/等下一個排班/}).click();
  A.equal(await text(p,'balance'),'60,000');
  await press(p,'work');A.equal(await text(p,'balance'),'60,000');
  await menu(p,'time');A((await text(p,'action')).includes('不能快轉'));
  await go(p,'job');await press(p,'workTask','job');A.equal(await text(p,'balance'),'60,000');
  await go(p,'market');await press(p,'workTask','market');
  await go(p,'shop');await press(p,'workTask','shop');A.equal(await text(p,'balance'),'60,000');
  await go(p,'job');await press(p,'workTask','job');
  A.equal(await text(p,'clock'),'08:30');A.equal(await text(p,'balance'),'69,000');
  A.equal(await p.locator('#action [data-key=work]').count(),0);
  await p.getByRole('button',{name:/等下一個排班/}).click();
  A.equal(await text(p,'balance'),'69,000');
  await rain(p);A.equal(await text(p,'balance'),'61,000');
 }else if(['morning','night'].includes(mode)){
  const pm=mode==='night';
  await go(p,'shop');await press(p,'lease');
  await go(p,'market');await p.locator('[data-key=marketCategory][data-value=ingredients]').click();if(pm)await p.locator('[data-key=ingredientMode][data-value=pm]').click();await p.getByRole('button',{name:pm?/買 24 份宵夜食材/:/買 24 份早餐食材/}).click();
  await go(p,'shop');if(pm)await p.getByRole('button',{name:/等到宵夜備餐/}).click();
  await press(p,'open',pm?'pm':'am');
  await p.locator('#action .saleBox strong').filter({hasText:'營業中'}).waitFor({state:'visible'});
  await p.locator('#patrons .patron').first().waitFor({state:'visible'});
  await p.screenshot({path:path.join(__dirname,mode+'.png'),fullPage:true});
  await p.locator('#noticeCount').waitFor({state:'visible'});
  await menu(p,'notices');await press(p,'noticeRead');
  if(pm){A.equal(await text(p,'clock'),'02:00');await go(p,'job');A.equal(await p.locator('#action [data-key=work]').count(),0);}
  if(!pm){await go(p,'cover');await press(p,'cover','shop');await rain(p);await go(p,'shop');A((await text(p,'action')).includes('修復攤位｜24,000'));await go(p,'cover');await press(p,'claim');A((await text(p,'action')).includes('待入帳 18,000'));A((await text(p,'action')).includes('第 15 天'));}
 }else{
  await go(p,'low');await press(p,'lot','low');await p.getByRole('button',{name:/開建 出租住宅/}).click();await p.locator('#action [data-key=build]').click();
  await p.getByRole('button',{name:/等到完工/}).click();
  A((await text(p,'action')).includes('已完工'));A((await p.locator('[data-pin=low]').textContent()).includes('河岸屋'));
  await press(p,'rent','low');await rain(p);await go(p,'low');A((await text(p,'action')).includes('待修 18,000'));
  A(await p.locator('#action button[data-key=repair]').isDisabled());
  await go(p,'hall');await press(p,'aid');await go(p,'low');await press(p,'repair','low');
  A.equal(await text(p,'balance'),'0');
 }
 const view=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);
 A(view[0]<=view[1]+1,view);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
try{await Promise.all(['job','morning','night','house'].map(m=>play(b,m)));A.deepEqual(logs,[]);console.log('PASS: full viewport desktop/mobile; job route and no pay until checkout/no pay from skipping/repeat; actual HTML morning claims, late-night rest and land/recovery; no requests or JS errors.');}
finally{await b.close();}})().catch(x=>{console.error(x);process.exit(1)});
