'use strict';
let recoveryOpen=false;
const recH=()=>({DAY,WEEK,dutyAllowed});
const recOpt=(title,subtitle,k,data={},ok=true,style='')=>option(title,subtitle,k,{site:'hall',...data},ok,style);
function recoveryEntry(a){
 if(s.week||(!s.recovery?.on&&!recEligible(s)))return [];
 const c=recActive(s);
 if(c)workShopCard(a,'兩處同場淹水',[c.busy?'師傅在處理'+REC_LABEL[c.busy]+'，另一處沒有可重疊的時段。':'今天只有一位師傅，先選要保護哪戶的現金流。']);
 return [option(c?'打開暴雨共修':'看暴雨共修','比較維修排程、原租約與保單；打開不扣錢。','recOpen',null,true,c?'primary':'')];
}
function recoveryPanel(a){
 const r=s.recovery,c=r?.case,back=option('回小鎮公所','只離開這張單。','recBack');
 if(!r?.on){
  workShopCard(a,'同一場暴雨，只排一個地方',[
   '當一場雨同時打到你出租中的河岸屋和攤位，才會啟動共修，不改其他事件。',
   '張師傅一天只能在 13:00–16:00 完成一個點。先付之前已評估的修繕費，當下要 25 分鐘交代，完工才可以用。',
   '當晚 20:00 河岸屋沒修復，原約需負擔臨住 4,200。保單只補原本直接淹水的部分；不補臨住或錯過營業。'
  ]);
  return [recOpt('登記暴雨共修','免費。先看清條件，也可都照原玩法。','recJoin',{},recEligible(s),'primary'),back];
 }
 if(c){
  const box=workShopCard(a,'這場暴雨｜'+(recActive(s)?'共修進行中':'已結束'),[
   '同一位張師傅每日 13:00–16:00 只做一處，需要先準備現金。',
   '出租屋 '+moment(c.lodgeAt)+' 前未修復，臨住 '+money(REC_LODGE)+'。'+(c.lodge==='avoided'?'已免這筆。':c.lodge==='charged'?'已付 '+money(c.roomPay)+'，未付 '+money(c.roomDue)+'。':'目前尚未確認／扣款。')
  ]);box.id='recovery-case';
  for(const k of ['low','shop']){
   const j=c.jobs[k],quote=recQuote(s,k,recH());
   const box=workShopCard(a,REC_LABEL[k]+'｜'+({waiting:'尚未排工',booked:'已付・等完工',done:'本場工程已完成',withdrawn:'已退租／交割'})[j.phase],[
    '修繕 '+money(j.cost)+'｜該事故直接損失可理賠 '+money(j.cover)+'，不會即時入帳。',
    k==='low'?(s.lots.low.rentAt?'原租金 '+money(s.lots.low.lease?.rate??0)+'，'+moment(s.lots.low.rentAt)+' 到期；還沒修好就停本期。':'目前沒有預排租金。'):'完工後仍須按原餐期備料開攤。',
    ...(quote?['若現在預約，最早 '+moment(quote.fin)+' 完工。']:j.fin?['原完工時間 '+moment(j.fin)+'。']:[])
   ]);box.dataset.repairTarget=k;
   const actions=[];
   if(quote)actions.push(recOpt('先修'+REC_LABEL[k]+'｜'+money(j.cost),quote.why||'先付全額。25 分鐘交代後你可離開，工程不會重疊。','recBook',{i:c.i,k},!quote.why,'primary'));
   if(j.phase==='booked')actions.push(option('等到'+REC_LABEL[k]+'完工','等待不領薪；帳單和理賠照原排程。','wait',j.fin));
   if(j.phase==='done')actions.push(shortcutTask('去'+REC_LABEL[k],k));
   workshopJobActions(box,actions);
  }
  if(c.jobs.shop.cover||c.jobs.low.cover)workshopJobActions(box,[shortcutTask('去互助保險所查理賠','cover')]);
  if(s.claims.length){
   const at=Math.min(...s.claims.map(o=>o.at));
   workshopJobActions(box,[option('等最近一筆理賠','入帳前不能花，等錢不會施工。途中生活費與租金照常。','wait',at)]);
  }
 }else workShopCard(a,'目前沒有兩處同場淹水',['已登記。天氣仍照原排程；單一地點受損不受共修限制。']);
 return [...(!recActive(s)?[recOpt('停用共修','未來仍可用原本的維修方式；帳款不追溯。','recOff')]:[]),back];
}
function recoveryLedger(a){
 const r=s.recovery;if(!r)return;
 workShopCard(a,'暴雨共修',['共修實付 '+money(r.spend)+'｜臨住費實付 '+money(r.lodge)+'｜原臨住轉未付 '+money(r.lodgeDue)+'。','理賠獨立照收到的金額記帳，不會倒填維修費。']);
}
