'use strict';

// Fictional shop-to-shop vehicle hire. Costs are paid at handover; hire revenue
// exists only at inspection/settlement. A single car can never serve both jobs.
const FLEET_DEALS=Object.freeze({
 local:{title:'洗衣店代步・3 天',npc:'張月華',pitch:'洗衣店要一台臨時代步車，我每天都先排好路線；三天就能還車。',days:3,fee:1600,gross:8800,wear:2},
 trade:{title:'商行外勤・6 天',npc:'王俊傑',pitch:'得跑幾趟外地看貨，租金高，但車不在鎮內，也會跑比較多里程。',days:6,fee:4800,gross:19600,wear:4},
 civic:{title:'社區巡檢・4 天',npc:'許雅婷',pitch:'兩次準時交車我都有看到。這次給你社區巡檢案，不過我們還車當天就要對帳。',days:4,fee:3200,gross:17400,wear:3}
});
const FLEET_RETURN=45,FLEET_PREP=20,FLEET_LATE_FEE=2000,FLEET_AGENT_FEE=5800,FLEET_SERVICE_FEE=3900,FLEET_LIMIT=6;
const fleetNum=n=>n.toLocaleString('zh-TW');
const fleetCar=s=>s.carsTrial?.owned;
const fleetBusy=s=>s.fleet?.active??null;
const fleetWear=s=>s.fleet?.wear??0;
const fleetDeduction=s=>600*fleetWear(s);
const fleetPrep=s=>{
 const owners=s.carsTrial,o=fleetCar(s);
 if(!o||o.sold||o.saleAt)return '須持有未寄售的自用車。';
 if(o.repaired==='body')return '商業短租不收結構修復車；可自留或如實揭露後寄售。';
 if(!['alignment','tires'].includes(o.repaired))return '先完成車況耗損整備。';
 if(!['body','mech'].every(k=>owners.records[o.id].checks.includes(k)))return '先到獨立檢測所補齊車身結構與底盤機件報告。';
 return '';
};
const fleetPulse=()=>typeof module!=='undefined'&&module.exports?require('./pulse.js'):{pulseVehicle};
function fleetOffers(s,h){
 if(s.week||!fleetCar(s)||fleetCar(s).sold||fleetCar(s).saleAt||fleetBusy(s))return [];
 const f=s.fleet,prep=fleetPrep(s),soon=(f?.nextAt??0)>s.t;
 const pulse=fleetPulse().pulseVehicle(s,h);
 const deals=Object.entries(FLEET_DEALS).filter(([id])=>id!=='civic'||!s.marketPulse&&(f?.trust??0)>=2);
 if(pulse)deals.push(['market',pulse]);
 return deals.map(([id,d])=>{
  const due=s.t+FLEET_PREP+d.days*h.DAY,grace=due+h.DAY,autoAt=due+3*h.DAY;
  let reason=prep;
  if(!reason&&s.haul?.carUntil>s.t)reason='這台車正在配送修繕料，須等領回。';
  if(!reason&&soon&&id!=='market')reason='先等車行排下一個客戶。';
  if(!reason&&fleetWear(s)+d.wear>FLEET_LIMIT)reason='加上這趟會超過租用方的保養門檻，先做例行保養。';
  if(!reason&&s.cash<d.fee)reason='現金不足以預付交車整備費。';
  if(!reason&&!h.dutyAllowed(s,FLEET_PREP))reason='先休息，或完成現在的班次。';
  const j=s.haul?.contract;
  const affected=Object.entries(s.lots).filter(([,p])=>p.lease?.mode==='direct'&&!p.lease.careDone&&p.lease.careAt> s.t&&p.lease.careAt<due+90);
  // Only booked and unpaid obligations count; scheduled income is not a cash buffer.
  const bills=s.agenda.filter(e=>e.at<due+FLEET_RETURN&&['living','lease','loan'].includes(e.k));
  let out=0;
  for(const [k,n] of [['living',8000],['lease',3000],['loan',3500]]){
   const first=bills.filter(e=>e.k===k).map(e=>e.at).sort((a,b)=>a-b)[0];
   if(first==null)continue;
   const count=1+Math.floor((due+FLEET_RETURN-first-1)/h.WEEK);
   out+=n*(k==='loan'?Math.min(s.loan?.left??0,count):count);
  }
  return {...d,id,due,grace,autoAt,reason,net:d.gross-d.fee,
   leaseRisk:affected.map(([target,p])=>({target,at:p.lease.careAt,hired:s.cash-d.fee>=3100&&s.t+FLEET_PREP+90<p.lease.careAt})),
   jobRisk:j?.status==='accepted'&&j.until<due+155?{at:j.until,canHire:s.cash-d.fee>=j.parts+6800&&s.t+FLEET_PREP+110<j.until}:null,
   gap:Math.max(0,out-(s.cash-d.fee))};
 });
}
function fleetNotice(s,id,kind,data){
 s.receipts.unshift({id,kind,read:false,data});s.receipts=s.receipts.slice(0,24);
}
function fleetFinish(s,h,by,at){
 const f=s.fleet,r=f?.active;
 if(!r||s.t!==at||s.t<r.due)return false;
 const late=by==='agent'||at>r.grace,fee=by==='agent'?FLEET_AGENT_FEE:late?FLEET_LATE_FEE:0;
 const received=r.gross-fee;
 f.active=null;f.nextAt=at+2*h.DAY;f.wear+=r.wear;
 f.trust=Math.max(0,Math.min(5,f.trust+(late?-1:1)));
 f.received+=received;f.completed++;
 f.last={id:r.id,title:r.title,at,gross:r.gross,fee,received,upfront:r.fee,net:received-r.fee,by};
 const o=fleetCar(s);o.saleQuote=null;
 s.agenda=s.agenda.filter(e=>e.id!=='fleet:auto:'+r.serial&&e.id!=='fleet:return:'+r.serial);
 h.income(s,received);
 fleetNotice(s,'vehicle-paid:'+r.serial,'vehicle-paid',f.last);
 h.say(s,'短租車已領回，實收 '+fleetNum(received)+(fee?'（已扣 '+fleetNum(fee)+(by==='agent'?' 車行代收驗車費':' 逾期費')+'）':'')+'。這單扣交車費實得 '+fleetNum(f.last.net)+'。','good');
 return true;
}
function fleetAction(s,key,v,h){
 if(!['carRent','carRentReturn','carRentService'].includes(key))return null;
 if(s.week||v?.site!==(key==='carRentService'?'garage':'dealer'))return '請在自由探索到對應的車行或檢測所。';
 const f=s.fleet,r=fleetBusy(s);
 if(key==='carRentReturn'){
  if(!r||s.t<r.due)return '租期尚未到，或已領回。';
  if(s.t+FLEET_RETURN>=r.autoAt)return '已來不及親自驗車，請等車行代收。';
  if(!h.dutyAllowed(s,FLEET_RETURN))return '先休息；來不及可以由車行代收。';
  const start=s.t;h.advance(s,start+FLEET_RETURN);h.duty(s,start,s.t);
  fleetFinish(s,h,'self',s.t);return '';
 }
 if(key==='carRentService'){
  const o=fleetCar(s);
  if(!f||!f.wear||!o||o.saleAt||o.sold||r||s.haul?.carUntil>s.t)return '有里程且車已領回，未寄售，才可安排這項保養。';
  if(!h.dutyAllowed(s,75)||!h.spend(s,FLEET_SERVICE_FEE))return '現金不足或需先休息。';
  f.spent+=FLEET_SERVICE_FEE;f.wear=0;o.saleQuote=null;
  const start=s.t;h.advance(s,start+75);h.duty(s,start,s.t);
  h.say(s,'已付 '+fleetNum(FLEET_SERVICE_FEE)+' 並完成例行保養，短租里程負荷歸零。','bill');return '';
 }
 const d=fleetOffers(s,h).find(x=>x.id===v.id);
 if(!d||d.reason)return d?.reason||'這台車沒有可簽的短租，或已有合約。';
 if(!h.spend(s,d.fee))return '未收交車費，沒成立合約。';
 const state=s.fleet??(s.fleet={serial:0,trust:0,wear:0,nextAt:0,completed:0,spent:0,received:0,last:null,active:null});
 state.spent+=d.fee;
 if(d.id==='market')s.marketPulse.booked=d.pulseIndex;
 const serial=++state.serial;
 state.active={serial,id:d.id,title:d.title,fee:d.fee,gross:d.gross,wear:d.wear,due:d.due,grace:d.grace,autoAt:d.autoAt};
 fleetCar(s).saleQuote=null;
 h.event(s,'fleet:return:'+serial,d.due,'fleet-return',{serial});
 h.event(s,'fleet:auto:'+serial,d.autoAt,'fleet-auto',{serial});
 const start=s.t;h.advance(s,start+FLEET_PREP);h.duty(s,start,s.t);
 h.say(s,'已付 '+fleetNum(d.fee)+' 交車費。這台車出借中；驗車前沒有任何租金入帳。','bill');
 return '';
}
function fleetEvent(s,e,h){
 if(e.k!=='fleet-return'&&e.k!=='fleet-auto')return false;
 const r=fleetBusy(s);
 if(!r||r.serial!==e.serial)return true;
 if(e.k==='fleet-return'&&e.id==='fleet:return:'+r.serial&&e.at===r.due){
  fleetNotice(s,'vehicle-due:'+r.serial,'vehicle-due',{at:r.due,title:r.title,grace:r.grace,autoAt:r.autoAt,serial:r.serial});
  h.say(s,'短租車交還日到了。到中古車行驗車才入帳；超過一天會有逾期費。','news');
 }
 if(e.k==='fleet-auto'&&e.id==='fleet:auto:'+r.serial&&e.at===r.autoAt)fleetFinish(s,h,'agent',e.at);
 return true;
}
if(typeof module!=='undefined')module.exports={FLEET_DEALS,FLEET_RETURN,FLEET_PREP,FLEET_LATE_FEE,FLEET_AGENT_FEE,FLEET_SERVICE_FEE,FLEET_LIMIT,fleetOffers,fleetBusy,fleetWear,fleetDeduction,fleetPrep,fleetAction,fleetEvent};
