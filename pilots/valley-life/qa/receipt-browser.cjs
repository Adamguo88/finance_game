'use strict';
const A=require('node:assert/strict'),path=require('node:path'),{pathToFileURL}=require('node:url');
const {chromium}=require('playwright');
const url=pathToFileURL(path.join(__dirname,'../dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html')).href;
const loc=(p,q)=>p.locator(q);
const key=(p,k,v)=>loc(p,'#action [data-key="'+k+'"]'+(v?'[data-value="'+v+'"]':''));
async function run(b,phone){
 const p=await b.newPage({viewport:phone?{width:320,height:650}:{width:1320,height:900},hasTouch:phone,isMobile:phone,reducedMotion:'reduce'});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url());});
 const hit=async x=>phone?x.tap():x.click();
 const menu=async id=>{if(await loc(p,'#game').getAttribute('data-menu')!==id)await hit(loc(p,'[data-menu="'+id+'"]'));};
 const go=async id=>{await menu('travel');await hit(key(p,'travel',id));await loc(p,'#action[data-at='+id+']').waitFor();};
 const funds=()=>loc(p,'#balance').textContent();
 await p.goto(url);
 await menu('notices');A.match(await loc(p,'#action').textContent(),/還沒有收攤通知/);
 await go('market');await hit(key(p,'marketCategory','lunch'));await hit(key(p,'buyMeal','bento').first());
 await go('shop');await hit(key(p,'lease'));await hit(p.getByRole('button',{name:/等到午餐備餐/}));
 const before=await funds();
 await hit(key(p,phone?'hire':'open','noon'));
 if(phone){
  await menu('time');await hit(key(p,'rest'));
 }
 await loc(p,'#receiptToast').waitFor();A.match(await loc(p,'#receiptHeadline').textContent(),/午餐攤已收攤/);
 A.match(await loc(p,'#receiptPreview').textContent(),/售出 6 份.*6,300/);
 A.equal(await loc(p,'#noticeCount').textContent(),'1');
 const cash=await funds();
 A.equal(+cash.replaceAll(',','')- +before.replaceAll(',',''),phone?4500:6300);
 await p.screenshot({path:phone?'qa/receipt-toast-mobile.png':'qa/receipt-toast-desktop.png'});
 if(phone){await hit(loc(p,'#receiptDismiss'));A.equal(await loc(p,'#receiptToast').isVisible(),false);await menu('notices');await hit(key(p,'noticeRead'));}
 else await hit(loc(p,'#receiptOpen'));
 A.equal(await loc(p,'#noticeCount').isVisible(),false);
 A.match(await loc(p,'#action').textContent(),/實收6,300.*已售貨成本4,140.*已售毛利2,160.*滷雞腿便當 6 份/);
 if(phone)A.match(await loc(p,'#action').textContent(),/已付員工班費1,800/);
 A.equal(await funds(),cash);A.equal(await loc(p,'#receiptToast').isVisible(),false);
 await p.screenshot({path:phone?'qa/receipt-detail-mobile.png':'qa/receipt-detail-desktop.png'});
 await hit(key(p,'noticeBack'));A.equal(await key(p,'noticeRead').count(),1);
 A(!await key(p,'noticeRead').evaluate(x=>x.classList.contains('unread')));
 await go('shop');
 A(!((await loc(p,'#action').textContent()).includes('已售貨成本')),'Inline receipt was still on the shop panel');
 await menu('notices');A.equal(await key(p,'noticeRead').count(),1);
 A.equal(await funds(),cash);A.deepEqual(errors,[]);
 await p.close();
}
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROMIUM||undefined,args:['--no-sandbox','--disable-dev-shm-usage']});
try{await Promise.all([run(b,false),run(b,true)]);console.log('PASS desktop self-run/mobile staff; actionable banner, persistent badge, receipt archive, exact accounting, no inline old receipt.');}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
