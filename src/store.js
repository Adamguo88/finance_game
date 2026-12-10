'use strict';
const STORE_FIT=28000,STORE_UPKEEP=4500,STORE_STAFF=900,STORE_FLIP=6500,STORE_COVER=230;
const STORE_CONCEPT={day:{label:'日間食堂',meals:['am','noon']},night:{label:'夜市小館',meals:['dinner','pm']}};
const storeMsg=n=>n.toLocaleString('zh-TW');
const storeLocked=(s,k)=>!s.week&&k==='high'&&['building','ready'].includes(s.store?.state);
const storeOpen=s=>storeLocked(s,'high')&&s.store.state==='ready'&&s.lots.high.stage==='ready'&&!s.lots.high.damage;
const storeMain=s=>storeOpen(s)?'high':null;
const storeBatches=s=>storeOpen(s)?[6,12,24,36]:[6,12];
const storeSaleClock={am:[360,510],noon:[720,810],dinner:[1080,1200],pm:[1290,1410]};
function storeRecord(s,o,h){
 if(s.week)return;
 if(o.site==='high'&&o.storeConcept&&s.store){
  const x=s.store;x.shifts++;x.units+=o.sold;x.sales+=o.total;x.cogs+=o.cogs;x.labor+=o.fee;x.seats+=o.storeCovers??0;
  return;
 }
 if(o.site==='high'||o.total-o.cogs-o.fee<=0)return;
 const p=s.stallSkill??={am:0,noon:0,dinner:0,pm:0};p[o.m]++;
 if(!s.store&&!s.storeInvite&&Object.values(p).reduce((a,b)=>a+b,0)>=4&&Object.values(p).filter(Boolean).length>=2){
  s.storeInvite=true;storeNote(s,h,'坡地開店資格','有四班實際售出毛差為正，並跨兩餐。若有完工且空置的坡地屋，可選開正式店或留著出租。');
 }
}
const storeTraffic=(o,at,D)=>{
 if(!o.storeConcept)return 0;
 const clock=at%D,d=Math.floor(at/D)%7,match=STORE_CONCEPT[o.storeConcept].meals.includes(o.m),[a,b]=storeSaleClock[o.m];
 if(!match)return 0;
 const weekday=o.storeConcept==='day'?d<5:d>=4;
 return (clock>=a&&clock<b?4:1)+(weekday?1:0);
};
const storeCover=(o,at,D)=>{
 if(!o.storeConcept||!STORE_CONCEPT[o.storeConcept].meals.includes(o.m))return 0;
 const clock=at%D,[a,b]=storeSaleClock[o.m];
 return clock>=a&&clock<b?STORE_COVER:0;
};
function storeNoticeBase(s){return s.store?.note??(s.storeInvite?1:0);}
function storeNote(s,h,title,detail,kind='news'){
 const n=s.store?s.store.note=storeNoticeBase(s)+1:1;
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'store:'+n,kind:'store',read:false,data:{title,detail,at:s.t}});
 s.receipts=s.receipts.slice(0,24);
}
function storeWhy(s,h){
 const p=s.lots.high;
 if(s.week||!s.storeInvite)return '需在自由探索的河岸攤完成 4 班售出毛差為正，跨至少 2 種餐期。';
 if(storeLocked(s,'high'))return '坡地已經是正式店。';
 if(p.stage!=='ready'||!['house','office'].includes(p.kind??'house')||p.tenant||p.lease||p.listing||p.upgrade||p.damage||p.corp||
  p.district&&p.district.phase!=='closed'||s.depot?.where==='high'&&['building','open'].includes(s.depot.state)||
  (typeof module!=='undefined'&&module.exports?require('./street.js').streetLock:streetLock)(s,'high')||
  ['building','ready'].includes(s.relay?.state))return '需有空置可用且完工的坡地住宅或商辦；出租、備援、備件或戲院街不能重疊。';
 if(s.goal?.state==='active'&&s.goal.site==='high')return '坡地正用於兩週翻修出租目標，請先完成或撤下該輪。';
 if(s.due||s.cash<STORE_FIT||!h.dutyAllowed(s,60))return '先清未付、備 28,000 並留本人一小時。';
 return '';
}
function storeAction(s,k,v,h){
 if(!['storeFit','storeExit','storeFlip'].includes(k))return null;
 if(s.week||v?.site!=='high')return '到自有坡地現場處理。';
 if(k==='storeFit'){
  const why=storeWhy(s,h);if(why)return why;
  if(!Object.hasOwn(STORE_CONCEPT,v.concept)||!h.spend(s,STORE_FIT))return '先選營業型態並準備整裝款。';
  const t=s.t,id=(s.store?.id??0)+1,note=storeNoticeBase(s);
  s.store={id,note,state:'building',concept:v.concept,at:t+60+3*h.DAY,lastSwitch:0,change:null,shifts:0,units:0,sales:0,cogs:0,labor:0,seats:0,paid:0};
  h.event(s,'store:ready:'+id,s.store.at,'store-ready',{serial:id});
  h.advance(s,t+60);h.duty(s,t,s.t);
  storeNote(s,h,'坡地正式店開始整裝','先付 28,000；一小時辦完後再等三天，不可同時出租。舊河岸照舊，還沒開店。','bill');
  return '';
 }
 const x=s.store;
 if(k==='storeFlip'){
  if(!storeOpen(s)||!Object.hasOwn(STORE_CONCEPT,v.concept)||x.concept===v.concept||x.change||s.t<x.lastSwitch+7*h.DAY||s.open?.site==='high')
   return '需先收店；距上次開業或換型至少 7 天，且沒有未生效的改造。';
  if(s.due||!h.dutyAllowed(s,45)||!h.spend(s,STORE_FLIP))return '先清未付、備現金，留本人 45 分鐘。';
  const t=s.t;x.change={concept:v.concept,at:t+45+h.DAY};
  h.event(s,'store:flip:'+x.id+':'+t,x.change.at,'store-flip',{serial:x.id});
  h.advance(s,t+45);h.duty(s,t,s.t);
  storeNote(s,h,'新菜單已登記','付 6,500，隔天改定位。先前開的班按原先定位；不會替你買貨或開店。','bill');
  return '';
 }
 if(!storeLocked(s,'high')||s.open?.site==='high'||!h.dutyAllowed(s,30))return '先讓坡地收店，再留本人 30 分鐘撤出。';
 const t=s.t;x.state='closed';x.change=null;
 s.agenda=s.agenda.filter(e=>!e.k.startsWith('store-')||e.serial!==x.id);
 h.advance(s,t+30);h.duty(s,t,s.t);
 storeNote(s,h,'坡地恢復一般屋況','整裝不退，往後不扣正式店維護。屋可出租或掛售；原攤工資、舊維護、庫存都保留。');
 return '';
}
function storeEvent(s,e,h){
 const x=s.store;if(!x||e.serial!==x.id)return;
 if(e.k==='store-ready'&&x.state==='building'&&e.at===x.at){
  x.state='ready';x.lastSwitch=e.at;
  h.event(s,'store:fee:'+x.id+':'+s.t,s.t+h.WEEK,'store-fee',{serial:x.id});
  storeNote(s,h,'坡地正式店完工','可即時開四餐；主打時段才加室內座位與服務收入。原河岸可獨立退租。正式店可去市場看之後的限定菜檔期。','good');
 }else if(e.k==='store-fee'&&x.state==='ready'){
  const n=h.settle(s,STORE_UPKEEP);x.paid+=n;
  h.say(s,'坡地正式店維護 '+storeMsg(STORE_UPKEEP)+'｜實付 '+storeMsg(n)+(n<STORE_UPKEEP?'，差額列未付。':'。'),'bill');
  h.event(s,'store:fee:'+x.id+':'+s.t,s.t+h.WEEK,'store-fee',{serial:x.id});
 }else if(e.k==='store-flip'&&x.state==='ready'&&x.change?.at===e.at){
  x.concept=x.change.concept;x.lastSwitch=s.t;x.change=null;
  storeNote(s,h,'坡地店換了主打',STORE_CONCEPT[x.concept].label+'即刻生效。已開的班不改價；下個班用新定位。');
 }
}
if(typeof module!=='undefined')module.exports={STORE_CONCEPT,STORE_FIT,STORE_UPKEEP,STORE_STAFF,STORE_FLIP,STORE_COVER,storeLocked,storeOpen,storeMain,storeBatches,storeRecord,storeTraffic,storeCover,storeWhy,storeAction,storeEvent};
