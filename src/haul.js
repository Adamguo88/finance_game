'use strict';

// Workshop contract clock; none of the dispatch fees or receivables are cash until booked.
const HAUL_ROUTES={
 self:{label:'自己開車送零件',cash:1400,prep:150,minutes:150,car:true},
 driver:{label:'請阿哲開我的車',cash:3200,prep:15,minutes:180,car:true},
 courier:{label:'請車行用自己的車',cash:6800,prep:20,minutes:110,car:false}
};
const HAUL_CONTRACTS={
 supply:{name:'許雅婷的公寓修繕料',parts:8000,gross:24800,delay:2,window:1},
 fleet:{name:'社區年度保養首批交貨',parts:12500,gross:36000,delay:4,window:2},
 sample:{name:'社區試送一箱備品',parts:3500,gross:11000,delay:1,window:2}
};
const haulFmt=n=>n.toLocaleString('zh-TW');
const haulReady=s=>Math.max(s.haul?.carUntil??0,s.fleet?.active?.autoAt??0);
const haulCanReady=(s,t)=>Math.max(t,s.haul?.carUntil??0,s.fleet?.active?Math.min(s.fleet.active.autoAt,Math.max(t,s.fleet.active.due)+45):0);
const haulInitial=s=>!!s.workshop?.report&&s.workshop.report.client>=1;
const haulOwned=s=>{
 const o=s.carsTrial?.owned;
 return !!o&&!o.sold&&!o.saleAt&&['alignment','tires'].includes(o.repaired);
};
function haulFocus(s){
 return s.haul?.contract??null;
}
function haulNext(s){
 if(s.workshop?.closed||s.workshop?.exitAt)return null;
 const j=haulFocus(s);
 if(!j)return haulInitial(s)?'supply':null;
 if(j.id!=='supply'||!['paid','missed'].includes(j.status))return null;
 return j.status==='paid'&&!j.delayed?'fleet':'sample';
}
function haulDeadline(s){
 const j=haulFocus(s);
 return j?.status==='accepted'?j.until:null;
}
function haulOptions(s){
 const contract=haulFocus(s),next=haulNext(s);
 const own=haulReady(s)>s.t?haulReady(s):0;
 return {contract,next,own,eligible:haulOwned(s)};
}
const haulLimit=s=>Object.entries(s.lots).filter(([,p])=>p.lease?.mode==='direct'&&!p.lease.careDone)
 .map(([target,p])=>({target,at:p.lease.careAt})).sort((a,b)=>a.at-b.at);
function haulAfterTask(s,minutes,cost){
 const j=haulFocus(s);
 if(j?.status!=='accepted')return null;
 const hasCar=haulOwned(s);
 const fits=(t,cash)=>Object.values(HAUL_ROUTES).filter(r=>{
  if(r.car&&!hasCar)return false;
  const start=r.car?haulCanReady(s,t):t;
  return start+r.minutes<j.until&&cash>=j.parts+r.cash;
 });
 const before=fits(s.t,s.cash),after=fits(s.t+minutes,s.cash-cost);
 return before.length>after.length?{until:j.until,labels:after.map(r=>r.label)}:null;
}
function haulRoute(s,j,id,allowed){
 if(!j||j.status!=='accepted'||!Object.hasOwn(HAUL_ROUTES,id))return null;
 const d=HAUL_ROUTES[id],cost=j.parts+d.cash,end=s.t+d.minutes;
 const hasCar=haulOwned(s),ready=haulCanReady(s,s.t),budget=s.cash-cost;
 const trips=typeof module!=='undefined'&&module.exports?require('./tenancy.js').TENANCY_TRIP:TENANCY_TRIP;
 const leasing=haulLimit(s).map(p=>{
  const beforeCar=hasCar&&ready+trips.car.minutes<p.at&&s.cash>=trips.car.cost;
  const beforeHired=s.t+trips.hired.minutes<p.at&&s.cash>=trips.hired.cost;
  const carLost=!hasCar||Math.max(s.t+d.prep,d.car?end:haulCanReady(s,s.t+d.prep))+trips.car.minutes>=p.at||budget<trips.car.cost;
  const hiredLost=s.t+d.prep+trips.hired.minutes>=p.at||budget<trips.hired.cost;
  return {...p,carLost,hiredLost,changed:beforeCar&&carLost||beforeHired&&hiredLost};
 }).filter(p=>p.changed);
 let reason='';
 if(d.car&&!haulOwned(s))reason='需持有已整備、未寄售的自用車。';
 else if(d.car&&haulReady(s)>s.t)reason=s.fleet?.active?'自用車商用短租中，先用車行的車或等還車驗收。':'自用車尚未回來。';
 else if(end>=j.until)reason='此方案會過交貨截止。';
 else if(!allowed(s,d.prep))reason='本人工作時間不足，請先休息。';
 else if(s.cash<cost)reason='現金不足，備料與運費須先付。';
 return {...d,cost,end,leasing,reason};
}
function haulQueue(s,h,key,j,at){
 h.event(s,'haul:'+key+':'+j.id+':'+at,at,'haul-'+key,{contract:j.id});
}
function haulSay(s,h,msg,t='news'){
 s.haul.note=msg;h.say(s,msg,t);
}
function haulAction(s,key,v,h){
 if(!['wsHaulAccept','wsHaulExtend','wsHaulSend'].includes(key))return null;
 if(s.week||v?.site!=='garage')return '只在自由探索的志偉修車廠辦理。';
 const w=s.workshop;
 if(!haulInitial(s)||!w||w.closed||w.exitAt)return '前兩週結算時須準時件數多於失約件數；關店後不開新單。';
 const hs=s.haul??(s.haul={contract:null,history:[],carUntil:0,spent:0,received:0}),j=hs.contract;
 if(key==='wsHaulAccept'){
  const id=haulNext(s);
  if(!id||v.id!==id)return '無新合約可接，同一張只簽一次。';
  const deal=HAUL_CONTRACTS[id];
  if(j)hs.history.push({...j});
  const net=Math.floor(deal.gross*(w.mode==='partner'?.75:1));
  const o=hs.contract={id,...deal,net,status:'accepted',until:s.t+deal.window*h.DAY,delayed:false};
  haulQueue(s,h,'deadline',o,o.until);
  haulSay(s,h,'已簽「'+o.name+'」。沒有訂金；出發時先付材料與運費。');
  return '';
 }
 if(!j||j.status!=='accepted'||j.id!==v.id||s.t>=j.until)return '沒有這筆待送貨的合約。';
 if(key==='wsHaulExtend'){
  if(j.id!=='supply'||j.delayed||w.client<1)return '許雅婷只接受履約過的合作方改期一次。';
  j.delayed=true;j.until+=h.DAY;j.net-=w.mode==='partner'?1800:2400;
  s.agenda=s.agenda.filter(e=>!(e.k==='haul-deadline'&&e.contract===j.id));
  haulQueue(s,h,'deadline',j,j.until);
  haulSay(s,h,'許雅婷多等一天，但只會讓你接下一張試送，不再保留車隊首批大單。','bill');
  return '';
 }
 const route=haulRoute(s,j,v.by,h.dutyAllowed);
 if(!route||route.reason)return route?.reason||'沒有這種交貨方式。';
 if(!h.spend(s,route.cost))return '現金不足，尚未備料。';
 hs.spent+=route.cost;j.status='shipping';j.end=route.end;j.route=v.by;j.cost=route.cost;
 if(route.car)hs.carUntil=route.end;
 haulQueue(s,h,'delivered',j,route.end);
 haulSay(s,h,'已付 '+haulFmt(route.cost)+' 並出發。驗收之後才開始算帳期。','bill');
 const start=s.t;h.advance(s,s.t+route.prep);h.duty(s,start,s.t);
 return '';
}
function haulEvent(s,e,h){
 if(!e.k.startsWith('haul-'))return false;
 const hs=s.haul,j=hs?.contract;
 if(!j||j.id!==e.contract)return true;
 if(e.k==='haul-deadline'&&j.status==='accepted'&&e.at===j.until){
  j.status='missed';
  haulSay(s,h,'錯過「'+j.name+'」的交期。沒有入帳；只能再爭取小額試送。','bad');
 }else if(e.k==='haul-delivered'&&j.status==='shipping'&&e.at===j.end){
  if(hs.carUntil===e.at)hs.carUntil=0;
  j.status='receivable';j.payAt=s.t+j.delay*h.DAY;
  haulQueue(s,h,'paid',j,j.payAt);
  haulSay(s,h,'「'+j.name+'」已簽收，待收 '+haulFmt(j.net)+'，非手上現金。','good');
 }else if(e.k==='haul-paid'&&j.status==='receivable'&&e.at===j.payAt){
  h.income(s,j.net);hs.received+=j.net;j.status='paid';
  haulSay(s,h,'「'+j.name+'」實際入帳 '+haulFmt(j.net)+'。','good');
 }
 return true;
}
if(typeof module!=='undefined')module.exports={HAUL_CONTRACTS,HAUL_ROUTES,haulOptions,haulFocus,haulDeadline,haulAfterTask,haulRoute,haulAction,haulEvent};
