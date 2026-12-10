'use strict';
const path=require('node:path'),{chromium}=require('playwright');
const {url,A,panel,where,cmd,named,click,hit,cash,day,stamp,menu,go,dialog,name,until,manager,season,setupOwned,clock,growth,next,booking,payment,wage}=require('./manager-browser.cjs');
const pane=p=>p.locator('#goals-pane'),progress=p=>p.locator('#goal-progress');
const rows=p=>p.locator('[data-goal-row]');
const plan=(p,k)=>panel(p).locator('[data-task="'+k+'"]');
const cashDelta=(p,n)=>p.locator('[data-goal-row='+n+']');
async function prepared(p,rent=true){
 const seeded=await setupOwned(p),term=await season(p,'wide');
 await go(p,'shop');await hit(p,'lease');
 await go(p,'high');await hit(p,'lot','high');await name(p,/開建 出租住宅/);await name(p,/付第二期並開工/);
 await until(async()=>await cmd(p,'rent','high').count()>0,()=>name(p,/等到完工/),7);
 if(rent)await name(p,/委託房仲代管/);
 const base=await stamp(p);A.deepEqual(base,[72,'07:00',87500]);
 return {seeded,term,base};
}
async function goals(p){
 await go(p,'hall');if(await pane(p).count())return;
 await hit(p,'goalsOpen');await pane(p).waitFor();
}
async function choose(p,k,site){
 await goals(p);const pre=await stamp(p);
 const button=site?panel(p).locator('[data-key=goalsStart][data-value='+k+'][data-property='+site+']'):cmd(p,'goalsStart',k);
 A(await button.isEnabled());await click(p,button);await progress(p).waitFor();
 A.equal(await pane(p).getAttribute('data-state'),'active');
 A.deepEqual(await stamp(p),pre);
 A.equal(await panel(p).locator('[data-key=goalsStart]').count(),0);
 return pre;
}
async function follow(p){
 const t=await stamp(p);await menu(p,'plan');A.match(await plan(p,'goals-now').textContent(),/兩週目標/);
 await click(p,plan(p,'goals-now').getByRole('button'));await pane(p).waitFor();A.deepEqual(await stamp(p),t);
}
async function finish(p){
 await goals(p);
 await until(async()=>['won','missed'].includes(await pane(p).getAttribute('data-state')),()=>name(p,/等到本輪結算/),9);
 const status=await pane(p).getAttribute('data-state'),end=await stamp(p),after=await rows(p).evaluateAll(xs=>xs.map(x=>({id:x.dataset.goalRow,yes:x.dataset.met,text:x.textContent})));
 A.deepEqual(end.slice(0,2),[86,'05:00']);
 return {status,end,after};
}
async function verifyReceipt(p,status){
 const t=await stamp(p);await menu(p,'notices');
 await name(p,status==='won'?/兩週目標達成/:/兩週目標沒完成/);
 A.match(await panel(p).textContent(),status==='won'?/仍可繼續/:/不停遊戲/);
 await name(p,/去兩週目標簿/);await pane(p).waitFor();A.deepEqual(await stamp(p),t);
}
async function reserve(p){
 const s=await prepared(p),start=await choose(p,'reserve');
 await follow(p);
 let n=0;
 while(await day(p)<84&&n<6){await wage(p);n++;}
 const out=await finish(p);A.equal(out.status,'won');
 A(out.end[2]-start[2]>=8000);A(out.after.every(x=>x.yes==='true'));
 await verifyReceipt(p,'won');A(await cmd(p,'goalsStart','service').isEnabled());
 console.log(JSON.stringify({route:'reserve from paid wages and rent, no workshop',s,start,n,out}));
}
const MEAL=[
 ['am','早餐','ingredients',/買 12 份早餐食材/],
 ['noon','午餐','lunch',/進 12 份 滷雞腿便當/],
 ['dinner','晚餐','dinner',/進 12 份 滷肉飯套餐/],
 ['pm','宵夜','ingredients',/買 12 份宵夜食材/]
];
async function meal(p,idx){
 const [k,label,v,food]=MEAL[idx];
 await go(p,'market');if(!await panel(p).getByRole('button',{name:food}).count())await hit(p,'marketCategory',v);
 if(k==='pm')await hit(p,'ingredientMode','pm');
 await name(p,food);
 const stock=await stamp(p);await name(p,/去我的攤位/);await where(p,'shop').waitFor();A.deepEqual(await stamp(p),stock);
 await until(async()=>await cmd(p,'hire',k).count()>0,()=>name(p,new RegExp('等到'+label+'備餐')),5);
 await hit(p,'hire',k);
 const start=await stamp(p);
 await menu(p,'plan');A.match(await plan(p,'food:'+k).textContent(),/員工正在顧攤/);
 await until(async()=>!(await p.locator('#objective').isVisible())||!(await p.locator('#objective').textContent()).includes('員工顧'+label),()=>clock(p,/過 1 小時/),8);
 const end=await stamp(p);await menu(p,'notices');await name(p,new RegExp(label+'攤收攤'));
 const sold=Number((await panel(p).textContent()).match(/售出 (\d+) 份/)[1]);A(sold>=4);
 return {label,stock,start,end,sold};
}
async function job(p){
 await growth(p);await next(p);
 const pre=await stamp(p);await booking(p,'auto','self');const signed=await stamp(p);
 await payment(p);return {pre,signed,paid:await stamp(p)};
}
async function service(p,onlyOne=false,silent=false){
 const seed=await prepared(p),start=await choose(p,'service');
 await follow(p);
 const shifts=[];
 for(let i=0;i<(onlyOne?1:4);i++)shifts.push(await meal(p,i));
 const j=await job(p);
 const result=await finish(p);
 A.equal(result.status,onlyOne?'missed':'won');
 if(onlyOne){A(result.end[2]>start[2],'more money alone is not sufficient');A.deepEqual(result.after.filter(x=>x.yes==='false').map(x=>x.id),['noon','dinner','pm']);}
 else A(result.after.every(x=>x.yes==='true'));
 await verifyReceipt(p,result.status);
 const log={route:onlyOne?'cash grows but one meal type does not qualify':'four meals and two other real revenues',seed,start,shifts,j,result};
 if(!silent)console.log(JSON.stringify(log));return log;
}
async function asset(p){
 const seed=await prepared(p,false),start=await choose(p,'upgrade','high');
 await name(p,/看這間屋與租約/);await where(p,'high').waitFor();A.deepEqual(await stamp(p),start);
 await name(p,/升級 出租住宅/);const paid=await stamp(p);A.equal(paid[2],start[2]-16000);
 await menu(p,'plan');await click(p,plan(p,'goals-now').getByRole('button'));await pane(p).waitFor();
 A.equal(await cashDelta(p,'build').getAttribute('data-met'),'false');
 const food=[await meal(p,0),await meal(p,1)];
 await go(p,'high');
 await until(async()=>await cmd(p,'rent','high').count()>0,()=>name(p,/等到升級完成/),8);
 const complete=await stamp(p);await name(p,/委託房仲代管/);
 const signed=await stamp(p);A.deepEqual(signed,complete);
 await goals(p);
 A.equal(await cashDelta(p,'build').getAttribute('data-met'),'true');
 A.equal(await cashDelta(p,'rent').getAttribute('data-met'),'false');
 const result=await finish(p);A.equal(result.status,'won');A(result.after.every(x=>x.yes==='true'));
 await verifyReceipt(p,'won');
 console.log(JSON.stringify({route:'improve the chosen house, collect its actual rent and keep two margin-positive shifts',seed,start,paid,food,complete,signed,result}));
}
async function withdraw(p){
 const seed=await prepared(p),start=await choose(p,'service');
 const before=await stamp(p);await dialog(p,cmd(p,'goalsDrop'),false);A.deepEqual(await stamp(p),before);
 await dialog(p,cmd(p,'goalsDrop'));A.deepEqual(await stamp(p),before);A.equal(await pane(p).getAttribute('data-state'),'cancelled');
 A(await cmd(p,'goalsStart','reserve').isDisabled());
 await clock(p,/休息 6 小時/);await clock(p,/休息 6 小時/);await clock(p,/休息 6 小時/);await clock(p,/休息 6 小時/);
 await goals(p);A(await cmd(p,'goalsStart','reserve').isEnabled());
 await hit(p,'goalsStart','reserve');A.equal(await pane(p).getAttribute('data-state'),'active');
 const fresh=await stamp(p);A.deepEqual(fresh,[73,'07:00',87500]);
 await until(async()=>['won','missed'].includes(await pane(p).getAttribute('data-state')),()=>name(p,/等到本輪結算/),10);
 const end=await stamp(p);A.deepEqual(end.slice(0,2),[87,'05:00']);
 A.equal(await pane(p).getAttribute('data-state'),'missed');
 console.log(JSON.stringify({route:'cancel does not reset assets or let old timer close the new plan',seed,start,fresh,end}));
}
async function fellBelow(p){
 const seed=await prepared(p),start=await choose(p,'reserve');
 await go(p,'low');await hit(p,'lot','low');await name(p,/開建 商務辦公室/);
 const invested=await stamp(p);A.equal(invested[2],43000);
 await clock(p,/到明早 05:00/);await goals(p);
 const breach=await stamp(p);A.deepEqual(breach,[73,'05:00',43000]);
 A.match(await progress(p).textContent(),/首次低於備金：第 73 天 05:00/);
 await go(p,'low');await dialog(p,cmd(p,'cancelPrep'));
 await wage(p);await wage(p);await wage(p);
 await goals(p);A(await cash(p)>63000);
 A.match(await progress(p).textContent(),/首次低於備金：第 73 天 05:00/);
 const result=await finish(p);A.equal(result.status,'missed');A.equal(result.after.find(x=>x.id==='floor').yes,'false');
 console.log(JSON.stringify({route:'recover cash after drawing it down, but daily low-water breach persists',seed,start,invested,breach,result}));
}
async function noIncome(p){
 const seed=await prepared(p),start=await choose(p,'service'),result=await finish(p);
 A.equal(result.status,'missed');A.deepEqual(result.after.filter(x=>x.yes==='false').map(x=>x.id),['am','noon','dinner','pm','work']);
 console.log(JSON.stringify({route:'passing time with passive rent cannot meet an active goal',seed,start,result}));
}
async function long(p){
 const first=await service(p,false,true);
 const c=await stamp(p);await go(p,'shop');await dialog(p,cmd(p,'release'));const held=await stamp(p);
 await go(p,'hall');await hit(p,'pay');const paid=await stamp(p);A.equal(paid[2],held[2]-24000);
 let n=0;
 const s=await season(p,'self');
 while(await day(p)<567||await cash(p)<1060000){const r=await season(p,'wide');n++;if(n%5===0)console.log(JSON.stringify({n,end:r.end}));A(n<27);}
 const end=await stamp(p);await goals(p);A.equal(await pane(p).getAttribute('data-state'),'won');
 await menu(p,'ledger');A.match(await panel(p).textContent(),/未付 0｜待付週款 0/);
 await goals(p);await hit(p,'goalsStart','reserve');A.equal(await pane(p).getAttribute('data-state'),'active');A.deepEqual(await stamp(p),end);
 console.log(JSON.stringify({route:'cross-business objective in free sandbox then play through 80 weeks',first,c,paid,s,n,end,net:end[2]-60000,loans:0,arrears:0}));
}
const cases={reserve:[320,reserve],service:[390,p=>service(p)],partial:[1280,p=>service(p,true)],asset:[390,asset],cancel:[320,withdraw],breach:[390,fellBelow],wait:[1280,noIncome],long:[1280,long]};
module.exports={prepared,goals,choose,service,meal,job};
if(require.main===module)(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM||'/tmp/chromium',args:['--no-sandbox','--disable-dev-shm-usage']});
 try{
  const result=await Promise.allSettled((process.argv.length>2?process.argv.slice(2):Object.keys(cases).filter(k=>k!=='long')).map(async id=>{
   const [w,fn]=cases[id],p=await b.newPage({viewport:{width:w,height:w<500?704:900},isMobile:w<500,hasTouch:w<500,reducedMotion:'reduce'});
   const err=[];p.on('pageerror',e=>err.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))err.push(r.url());});p.setDefaultTimeout(18000);
   if(process.env.FAST_E2E)await p.addInitScript(()=>{const f=window.setTimeout.bind(window);window.setTimeout=(cb,t,...a)=>f(cb,t===18?0:t,...a);});
   try{await p.goto(url);await fn(p);if(process.env.PROOF_DIR)await p.screenshot({path:path.join(process.env.PROOF_DIR,id+'.png')});A.deepEqual(err,[]);A(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));console.log('PASS '+id);}
   catch(e){console.error(id,err,await stamp(p),(await panel(p).textContent()).slice(0,2200));throw e;}
   finally{await p.close();}
  }));
  for(const r of result)if(r.status==='rejected'){console.error(r.reason);process.exitCode=1;}
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
