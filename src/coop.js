'use strict';
const COOP_FEE=2200,COOP_MEAL='commuter',COOP_BOX=12,COOP_UNIT=700,COOP_PRICE=1050;
const COOP_DEALS={
 market:{label:'市場｜通勤早餐窗口',site:'market',tail:8600,dialog:'黃美珠只把清晨取餐名單交給有攤的人。你負責進貨和開門，沒來得及賣出去的，攤商不回收。'},
 community:{label:'社區｜優先撥款維護約',site:'hall',tail:4000,dialog:'許雅婷能先撥急件的備用款，但停水不能拖。你本人提前兩天到場，過關才會在隔天收錢。'}
};
const coopTime=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
function coopOffer(s,h){
 const m=s.manager;
 return !s.week&&s.growth?.bay==='open'&&m?.state==='closed'&&m.done===3&&s.t>=m.end&&
  !s.coop?.pending&&(s.coop?.lastRound??0)<m.id&&s.t>=(s.coop?.switchAt??0);
}
const coopPending=s=>s.coop?.pending;
const coopCommunity=s=>!s.week&&s.coop?.branch==='community';
const coopCanStall=s=>!s.week&&s.coop?.branch==='market'&&s.shop.leased&&!s.shop.damage;
function coopBuyWhy(s,h){
 const base=Math.floor(s.t/h.DAY)*h.DAY;
 if(!coopCanStall(s))return '須有可營業的自租攤位與市場合作。';
 if(s.coop.stockDay===base)return '今日的合作批次已領取。';
 if(s.t-base<300||s.t-base>360)return '每日 05:00–06:00 才能開始取貨。';
 if(s.shifts.am===Math.floor(s.t/h.DAY)||s.open?.m==='am')return '先取合作貨再開早餐，不補發給已開的班。';
 if(s.agenda.some(e=>e.k==='crew-start'&&e.at<=s.t+15&&s.crew?.slots?.[e.slot]?.m==='am'))return '既有代班已快開門，這批無法在開攤前入庫。';
 if(!h.dutyAllowed(s,15))return '需休息或先完成當前工作。';
 if(h.qty(s)+COOP_BOX>72)return '冰櫃要留十二格容量。';
 if(s.cash<COOP_BOX*COOP_UNIT)return '現金不足。';
 return '';
}
function coopNotice(s,h,title,detail,site='garage',kind='news'){
 const x=s.coop;
 x.note=(x.note??0)+1;x.last={title,detail,at:s.t,site};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'coop:'+x.note,kind:'coop',read:false,data:x.last});
 s.receipts=s.receipts.slice(0,24);
}
function coopAction(s,k,v,h){
 if(!['coopChoose','coopClose','coopStock'].includes(k))return null;
 if(s.week)return '這是自由探索的合作。';
 if(k==='coopChoose'){
  if(v?.site!=='garage'||!coopOffer(s,h)||!Object.hasOwn(COOP_DEALS,v.branch)||v.branch===s.coop?.branch)return '這一輪只能選一個新合作，或照舊。';
  if(v.branch==='market'&&(!s.shop.leased||s.shop.damage))return '先租下可使用的攤位，才可談早餐合作。';
  if(s.due||!h.spend(s,COOP_FEE))return '先處理未付帳單，並留足登記費。';
  const x=s.coop??={};
  const day=(Math.floor(s.t/h.DAY)+1)*h.DAY,open=day+360,cut=day+660;
  const p=x.pending={branch:v.branch,open,cut,round:s.manager.id};
  x.lastRound=p.round;
  h.event(s,'coop-remind:'+p.round,open,'coop-remind',{round:p.round});
  h.event(s,'coop-expire:'+p.round,cut,'coop-expire',{round:p.round});
  coopNotice(s,h,'合作點交已預約','已付不可退登記費 '+COOP_FEE.toLocaleString('zh-TW')+'；'+coopTime(open,h.DAY)+' 開放，須在 '+coopTime(cut,h.DAY)+' 前完成 30 分鐘點交。',COOP_DEALS[p.branch].site,'bill');
  return '';
 }
 if(k==='coopClose'){
  const x=s.coop,p=x?.pending;
  if(!p||v?.round!==p.round||v?.site!==COOP_DEALS[p.branch].site)return '要到約定地點完成尚未到期的合作。';
  const a=COOP_DEALS[p.branch];
  if(s.t<p.open||s.t+30>p.cut||!h.dutyAllowed(s,30))return '不在點交時段，或沒有完整 30 分鐘。';
  if(p.branch==='market'&&(!s.shop.leased||s.shop.damage))return '先恢復可營業的攤位。';
  if(s.due||!h.spend(s,a.tail))return '剩餘款須用可用現金，不能借用應收。';
  const start=s.t;x.pending=null;
  s.agenda=s.agenda.filter(e=>!e.k.startsWith('coop-')||e.round!==p.round);
  h.advance(s,start+30);h.duty(s,start,s.t);x.branch=p.branch;x.switchAt=s.t+28*h.DAY;
  coopNotice(s,h,'合作開始｜'+a.label,p.branch==='market'?'清晨可到早餐分類購買合作批次；先進貨、再回攤開早餐，開晚了不補發。':'回店長簿選下一輪的社區急件、也可照原三案。未簽的才可修改。',p.branch==='market'?'market':'garage','good');
  return '';
 }
 if(v?.site!=='market')return '合作批次只能在批發市場點收。';
 const why=coopBuyWhy(s,h);if(why)return why;
 const base=Math.floor(s.t/h.DAY)*h.DAY;
 if(!h.spend(s,COOP_BOX*COOP_UNIT))return '現金不足。';
 s.coop.stockDay=base;
 const t=s.t; h.advance(s,t+15);h.duty(s,t,s.t);
 s.stock.push({m:'am',id:COOP_MEAL,n:COOP_BOX,q:'ready',unitCost:COOP_UNIT,exp:base+600});
 coopNotice(s,h,'合作早餐已點收','12 份進背包，06:30–08:00 通勤客限定；10:00 報廢。回攤開店才會收錢。','shop');
 return '';
}
function coopEvent(s,e,h){
 const p=coopPending(s);if(p?.round!==e.round)return;
 if(e.k==='coop-remind')coopNotice(s,h,'今天要去合作點交','最晚 10:30 開始；未辦只損失已付登記費，不扣尾款。',COOP_DEALS[p.branch].site);
 if(e.k==='coop-expire'){
  s.coop.pending=null;
  coopNotice(s,h,'合作預約已錯過','登記費 2,200 不退，沒有再扣款，原業務不變。下次完整履行新一輪試營後能再談。','garage','bad');
 }
}
function coopSellSize(s,o,h){
 if(o.m!=='am'||s.week||s.shop.damage)return 0;
 const clock=s.t%h.DAY,window=Math.floor((clock-390)/30);
 if(window<0||window>=3)return 0;
 const id=1<<window;
 if((o.coopSlots??0)&id)return 0;
 o.coopSlots=(o.coopSlots??0)|id;
 // This group also declines to collect during a heavy storm, even if the stall remains open.
 return s.weather>s.t?0:4;
}
if(typeof module!=='undefined')module.exports={COOP_DEALS,COOP_MEAL,COOP_BOX,COOP_UNIT,COOP_PRICE,COOP_FEE,coopOffer,coopPending,coopCommunity,coopCanStall,coopBuyWhy,coopAction,coopEvent,coopSellSize,coopNotice};
