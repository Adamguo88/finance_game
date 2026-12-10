'use strict';

// In-world market calendar. Effects apply to new transactions/pedestrian demand
// only; no past receipt or signed vehicle contract is ever re-priced.
const PULSE_PHASES=Object.freeze([
 {id:'night',title:'河岸夜市週',voice:'市場理事何秀蓮',pitch:'晚餐人潮會往河岸走，開晚一點也有人。文創展先問我們有沒有備用車。',
  slots:{am:-1,noon:0,dinner:3,pm:2},meal:'fish',n:18,unit:740,
  deal:{title:'文創展備用車・3 天',npc:'何秀蓮',pitch:'表演、布置都在河岸。我們只找一輛車備用，收攤後到車行驗收。',days:3,fee:4200,gross:18400,wear:3}},
 {id:'commute',title:'轉運通勤週',voice:'站務員林佳蓉',pitch:'轉運站加開上午班。午休時間短，便當先準備好；晚點就沒那麼多人。',
  slots:{am:2,noon:3,dinner:0,pm:-2},meal:'bento',n:18,unit:550,
  deal:{title:'轉運站短程代步・1 天',npc:'林佳蓉',pitch:'人員一早得在兩處報到，就借一天；車先交過來，下班後才知道能不能驗車。',days:1,fee:1800,gross:9800,wear:2}},
 {id:'works',title:'河岸整修週',voice:'里幹事陳彥廷',pitch:'整修把午間人流移走，去攤位和市場的連通道仍可走。可減少存貨，也能先做別的生意。',
  slots:{am:-1,noon:-2,dinner:-2,pm:0},meal:'noodles',n:18,unit:430,
  deal:{title:'巡檢代步・2 天',npc:'陳彥廷',pitch:'工程期間只要小車看幾個點，費用不高。若你要自用，就不用為了這單把車交出去。',days:2,fee:1500,gross:7000,wear:1}}
]);
const PULSE_ACTIVE_DAYS=4,PULSE_PERIOD=7,PULSE_NOTICE_DAYS=2,PULSE_CARRIER=140;
const pulseNum=n=>n.toLocaleString('zh-TW');
function pulseView(s,h){
 const a=s.marketPulse;if(s.week||!a)return null;
 const block=Math.floor((s.t-a.base)/(PULSE_PERIOD*h.DAY));
 const i=Math.max(0,block),start=a.base+i*PULSE_PERIOD*h.DAY,end=start+PULSE_ACTIVE_DAYS*h.DAY;
 const active=s.t>=start&&s.t<end,nextIndex=s.t<start?i:i+1;
 const when=a.base+nextIndex*PULSE_PERIOD*h.DAY;
 return {i,start,end,active,def:PULSE_PHASES[i%PULSE_PHASES.length],
   nextAt:when,nextDef:PULSE_PHASES[nextIndex%PULSE_PHASES.length],
   announce:when-PULSE_NOTICE_DAYS*h.DAY,visible:s.t<a.base||when-s.t<=PULSE_NOTICE_DAYS*h.DAY};
}
function pulseTraffic(s,key,h){
 const p=pulseView(s,h);return p?.active?p.def.slots[key]||0:0;
}
function pulseVehicle(s,h){
 const p=pulseView(s,h);
 // Each round has one opening. Must leave time for the car handover before
 // the posted cutoff; the paid amount is protected once it is signed.
 if(!p?.active||s.marketPulse.booked===p.i||s.t+20>=p.end)return null;
 return {...p.def.deal,pulseIndex:p.i,cutoff:p.end};
}
function pulseSources(s,h){
 const p=pulseView(s,h);if(!p?.active||!s.shop.leased||s.shop.damage)return [];
 const meal=h.MEALS[p.def.meal],batchDay=Math.floor(s.t/h.DAY);
 const ready=s.carsTrial?.owned,owned=ready&&!ready.sold&&!ready.saleAt&&['alignment','tires'].includes(ready.repaired);
 const last=s.marketPulse.stocked===batchDay;
 return ['self','vendor'].map(id=>{
  const time=id==='self'?45:20,unit=p.def.unit+(id==='vendor'?PULSE_CARRIER:0);
  const cost=unit*p.def.n;
  let reason='';
  if(last)reason='今天的商圈保留批已領過。一般商品仍可買。';
  else if(s.t+time>=Math.min(p.end,(batchDay+1)*h.DAY))reason='快到批次截止；今天已來不及。';
  else if(id==='self'&&(!owned||s.fleet?.active||s.haul?.carUntil>s.t))
   reason=s.fleet?.active?'自用車正被租走。可選配貨或改做別的。':'需要已整備、未寄售且現在可動用的自用車。';
  else if(h.qty(s)+p.def.n>72)reason='冰櫃最多共用 72 份。';
  else if(s.cash<cost)reason='手上現金不足，不會先欠供應商。';
  else if(!h.dutyAllowed(s,time))reason='要先休息，或完成手邊的班。';
  return {id,time,unit,cost,n:p.def.n,reason,meal:meal.name,slot:meal.m,idMeal:p.def.meal,day:batchDay,expiry:s.t+time+h.DAY};
 });
}
function pulseNotify(s,id,kind,p,at){
 s.receipts.unshift({id,kind:'market-bulletin',read:false,data:{kind,title:p.title,pitch:p.pitch,at:s.t,starts:at}});
 s.receipts=s.receipts.slice(0,24);
}
function pulseEvent(s,e,h){
 if(!['pulse-start','pulse-end','pulse-preview'].includes(e.k))return false;
 const p=s.marketPulse;
 if(!p||!Number.isInteger(e.index)||e.index<0)return true;
 const start=p.base+e.index*PULSE_PERIOD*h.DAY,end=start+PULSE_ACTIVE_DAYS*h.DAY;
 const q=PULSE_PHASES[e.index%PULSE_PHASES.length];
 if(e.k==='pulse-start'&&e.at===start){
  h.say(s,q.title+'開始，人流與新案依公所公告調整。已簽約照原條件。','news');
  pulseNotify(s,'market-start:'+e.index,'開始',q,start);
  h.event(s,'pulse:end:'+e.index,end,'pulse-end',{index:e.index});
  h.event(s,'pulse:preview:'+(e.index+1),start+(PULSE_PERIOD-PULSE_NOTICE_DAYS)*h.DAY,'pulse-preview',{index:e.index+1});
  h.event(s,'pulse:start:'+(e.index+1),start+PULSE_PERIOD*h.DAY,'pulse-start',{index:e.index+1});
 }
 if(e.k==='pulse-end'&&e.at===end)h.say(s,q.title+'結束，這些攤位人流回到平常。已簽車約仍照原本驗收日期。','news');
 if(e.k==='pulse-preview'&&e.at===start-PULSE_NOTICE_DAYS*h.DAY){
  pulseNotify(s,'market-preview:'+e.index,'預告',q,start);
  h.say(s,'公所預告：'+q.title+'。可提前換營業時段、保留自用車或先留現金。','news');
 }
 return true;
}
function pulseAction(s,key,v,h){
 if(!['pulseJoin','pulseBuy'].includes(key))return null;
 if(s.week||v?.site!==(key==='pulseJoin'?'hall':'market'))return '營運週不使用商圈情境。到對應場所處理。';
 if(key==='pulseJoin'){
  if(s.marketPulse)return '公所已發送公告，不用再登記。';
  const start=(Math.floor(s.t/h.DAY)+2)*h.DAY+300;
  s.marketPulse={base:start,stocked:-1,booked:-1};
  h.event(s,'pulse:start:0',start,'pulse-start',{index:0});
  pulseNotify(s,'market-preview:0','預告',PULSE_PHASES[0],start);
  h.say(s,'已免費登記公所的週期公告。兩天後起可能影響客流和新租車案，並不替你付錢或換店。','news');
  return '';
 }
 const o=pulseSources(s,h).find(x=>x.id===v.id);
 if(!o||o.reason)return o?.reason||'沒有可交付的保留批。先檢查商情與自己的攤位。';
 if(!h.spend(s,o.cost))return '沒有付款，不會先收貨。';
 s.marketPulse.stocked=o.day;
 const at=s.t;h.advance(s,at+o.time);h.duty(s,at,s.t);
 s.stock.push({m:o.slot,q:'ready',id:o.idMeal,n:o.n,unitCost:o.unit,exp:o.expiry});
 h.say(s,'商圈配貨：'+o.meal+' '+o.n+' 份到貨。實付 '+pulseNum(o.cost)+'；一日內未賣出會過期。','bill');return '';
}
if(typeof module!=='undefined')module.exports={PULSE_PHASES,PULSE_ACTIVE_DAYS,PULSE_PERIOD,PULSE_NOTICE_DAYS,pulseView,pulseTraffic,pulseVehicle,pulseSources,pulseEvent,pulseAction};
