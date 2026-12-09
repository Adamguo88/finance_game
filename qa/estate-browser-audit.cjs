'use strict';
const assert=require('node:assert/strict'),{chromium}=require('playwright'),path=require('node:path'),{pathToFileURL}=require('node:url');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-市場設備行-離線試玩.html')).href;
const cmd=(p,k,v)=>p.locator('#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
const go=async(p,k)=>{if(await p.locator('#game').getAttribute('data-menu')!=='travel')await p.locator('[data-menu=travel]').click();
 await cmd(p,'travel',k).click();await p.locator('#action[data-at="'+k+'"]').waitFor();};
const cash=async p=>+(await p.locator('#balance').textContent()).replaceAll(',','');
async function earnings(p,goal){
 let shifts=0;
 while(await cash(p)<goal&&shifts<30){
  await go(p,'job');
  for(let j=0;j<4&&!await cmd(p,'work').count();j++)await p.getByRole('button',{name:/等下一個排班/}).click();
  assert.equal(await cmd(p,'work').count(),1);
  await cmd(p,'work').click();const before=await cash(p);
  await cmd(p,'workTask','job').click();
  for(const k of ['market','shop','job']){await go(p,k);await cmd(p,'workTask',k).click();}
  assert.equal(await cash(p),before+9000);shifts++;
 }
 assert(await cash(p)>=goal);
 return shifts;
}
async function project(b,kind,label,goal,rentable){
 const p=await b.newPage({viewport:rentable?{width:1320,height:900}:{width:390,height:810},reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 p.setDefaultTimeout(10000);
 await p.goto(url);
 const wages=await earnings(p,goal);
 await go(p,'high');await cmd(p,'lot','high').click();
 await p.getByRole('button',{name:new RegExp('開建 '+label)}).click();await cmd(p,'build').click();
 for(let i=0;i<3&&await p.getByRole('button',{name:/等到完工/}).count();i++)await p.getByRole('button',{name:/等到完工/}).click();
 assert.match(await p.locator('#action').textContent(),new RegExp(label+' Lv.1'));
 if(rentable){
  await cmd(p,'rent','high').filter({hasText:'委託房仲代管'}).click();
  const before=await cash(p);
  for(let i=0;i<3;i++){
   const wait=p.getByRole('button',{name:/等到下筆租金/});if(!await wait.count())break;
   await wait.click();if(await cash(p)>before)break;
  }
  assert(await cash(p)>before);
  p.once('dialog',d=>d.accept());await cmd(p,'stopRent','high').click();
 }else assert.equal(await cmd(p,'rent','high').count(),0);
 const before=await cash(p);
 p.once('dialog',d=>d.accept());await cmd(p,'sell','high').click();
 assert.equal(await cash(p),before);
 const listed=p.getByRole('button',{name:/等到整棟交割/});
 for(let i=0;i<4&&await listed.count();i++)await listed.click();
 assert(await cash(p)>before+goal*.7);
 assert.match(await p.locator('#action').textContent(),/待售/);
 assert.deepEqual(errors,[]);
 console.log('browser property',kind,'all UI gates:',wages,'paid bakery shifts, real acquisition, two stages, completion, '+(rentable?'rent + termination, ':'no rent, ')+'listed and sale at transfer.');
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
 try{await Promise.all([project(b,'tower','出租公寓大樓',153000,true),project(b,'development','建商住宅案',183000,false)]);}
 finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
