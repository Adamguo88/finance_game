'use strict';

const RELAY_SETUP=18000,RELAY_HOLD=1500,RELAY_FIT=60,RELAY_STRIKE=30;
const relayLock=(s,site)=>site==='high'&&['building','ready'].includes(s.relay?.state);
const relayReady=s=>!s.week&&s.relay?.state==='ready'&&s.lots.high.stage==='ready'&&!s.lots.high.damage;
const relayCanServe=s=>relayReady(s)&&s.shop.leased&&s.shop.damage>0;
const relayStore=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{storeMain,storeLocked};
const relaySite=s=>s.open?(s.open.site??'shop'):(relayStore().storeMain(s)??(relayCanServe(s)?'high':'shop'));
const relayQty=(s,k,at=s.t)=>s.stock.reduce((n,x)=>n+(x.m===k&&x.exp>at&&x.id!=='commuter'&&!x.season?x.n:0),0);
function relayBuildOK(s,h){
 const p=s.lots.high;
 const depot=s.depot?.where==='high'&&['building','open'].includes(s.depot.state);
 const st=typeof module!=='undefined'&&module.exports?require('./street.js').streetLock:streetLock;
 return !s.week&&s.t>=42*h.DAY&&s.shop.leased&&p.stage==='ready'&&['house','office'].includes(p.kind??'house')&&
  !p.damage&&!p.tenant&&!p.lease&&!p.listing&&!p.upgrade&&!p.corp&&(!p.district||p.district.phase==='closed')&&
  !depot&&!st(s,'high')&&!relayLock(s,'high')&&!relayStore().storeLocked(s,'high');
}
const relayMoney=n=>n.toLocaleString('zh-TW');
function relayNotice(s,h,title,detail,kind='news',site='high'){
 const x=s.relay;
 x.note=(x.note??0)+1;x.last={title,detail,site,at:s.t};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'relay:'+x.note,kind:'relay',data:x.last,read:false});
 s.receipts=s.receipts.slice(0,24);
}
function relayAction(s,k,v,h){
 if(!['relayFit','relayStrike'].includes(k))return null;
 if(v?.site!=='high'||s.week)return '到坡地屋現場辦理。';
 if(k==='relayFit'){
  if(!relayBuildOK(s,h))return '需第 43 天起、有河岸攤位、坡地住宅或商辦完工空置，且未被其他計畫占用。';
  if(s.due||!h.dutyAllowed(s,RELAY_FIT)||!h.spend(s,RELAY_SETUP))return '需清完未付、支付整裝費，並留本人一小時。';
  const n=(s.relay?.serial??0)+1,t=s.t;
  const x=s.relay={serial:n,state:'building',at:t+RELAY_FIT+2*h.DAY,note:s.relay?.note??0,holdPaid:0,hours:0,sales:0,units:0};
  h.event(s,'relay:build:'+n,x.at,'relay-build',{n});
  h.advance(s,t+RELAY_FIT);h.duty(s,t,s.t);
  relayNotice(s,h,'坡地備援點開始整裝','已付 '+relayMoney(RELAY_SETUP)+'，需要兩天完工；期間不能出租、掛售或作其他用途。','bill');
  return '';
 }
 const x=s.relay;
 if(!relayLock(s,'high')||s.open?.site==='high'||!h.dutyAllowed(s,RELAY_STRIKE))return '要先完成坡地營業，再留本人 30 分鐘解除用途。';
 const t=s.t;x.state='closed';x.closedAt=t;
 s.agenda=s.agenda.filter(e=>!e.k.startsWith('relay-')||e.n!==x.serial);
 h.advance(s,t+RELAY_STRIKE);h.duty(s,t,s.t);
 relayNotice(s,h,'坡地備援點已撤出','原屋回復出租或出售資格，不再排新維護費。整裝已付不退，舊攤損傷及其他未付都不變。');
 return '';
}
function relayEvent(s,e,h){
 const x=s.relay;if(x?.serial!==e.n)return;
 if(e.k==='relay-build'&&x.state==='building'&&s.t===x.at){
  x.state='ready';
  h.event(s,'relay:hold:'+e.n+':'+s.t,s.t+h.WEEK,'relay-hold',{n:e.n});
  relayNotice(s,h,'坡地備援點已完工','原屋保留自用；河岸攤積水待修時，四餐能到坡地另開一次實際營業。平時不會代開。');
 }else if(e.k==='relay-hold'&&x.state==='ready'){
  const paid=h.settle(s,RELAY_HOLD);x.holdPaid+=paid;
  h.say(s,'坡地備援點維護 '+relayMoney(RELAY_HOLD)+'，實付 '+relayMoney(paid)+(paid<RELAY_HOLD?'，餘額列未付。':'。'),'bill');
  h.event(s,'relay:hold:'+e.n+':'+s.t,s.t+h.WEEK,'relay-hold',{n:e.n});
 }
}
function relayFlood(s,h){
 if(relayCanServe(s))relayNotice(s,h,'河岸積水，可去坡地營業','房屋作備援，不替你自動買貨、開攤或修好河岸。回市場備貨，再按四餐的時段前往。','news');
}
function relayCloseSale(s,o){
 const x=s.relay;if(o.site!=='high'||!x)return;
 x.sales+=o.total;x.units+=o.sold;x.hours+=s.t-o.begin;
}
if(typeof module!=='undefined')module.exports={RELAY_SETUP,RELAY_HOLD,RELAY_FIT,RELAY_STRIKE,relayLock,relayReady,relayCanServe,relaySite,relayQty,relayBuildOK,relayAction,relayEvent,relayFlood,relayCloseSale};
