'use strict';
const WEEK_OPEN_CASH=32000, WEEK_FINAL_AT=7*1440+300, WEEK_MID_BILL=6400, WEEK_MID_AT=3*1440+720;
const WEEK_SESSIONS=['am','noon','dinner','pm'];
const WEEK_NEWS={
 normal:{label:'小鎮如常',summary:'依上班與用餐尖峰，沒有特別活動。',shift:[0,0,0,0]},
 workers:{label:'通勤人潮多',summary:'早餐與午餐多上班客，晚上照常。',shift:[1,1,0,0]},
 lunchDetour:{label:'午間施工改道',summary:'市場側路施工，午餐來客偏少。',shift:[0,-2,0,0]},
 wet:{label:'午後有雨',summary:'下雨減少晚餐與宵夜人潮；這不是資產受損的暴雨。',shift:[0,0,-2,-2]},
 allRain:{label:'雨天・外出意願低',summary:'全天減少步行客，沒有資產雨損。',shift:[-2,-2,-2,-2]},
 bazaar:{label:'夜市活動',summary:'晚上與宵夜人潮增加。',shift:[0,0,2,2]},
 family:{label:'家庭市集',summary:'午餐與傍晚人多，宵夜較冷清。',shift:[0,2,1,-1]},
 lostRoute:{label:'晨間公車改線',summary:'早班通勤客減少，午餐與夜晚不受影響。',shift:[-2,0,0,0]}
};
const WEEK_SCENARIOS={
 weekday:{name:'通勤街區',hint:'早午餐較有利，週中有施工。適合先抓熟出貨量。',seed:42,days:['workers','normal','lunchDetour','workers','wet','family','normal']},
 night:{name:'晚市小鎮',hint:'白天人潮較不穩，週末夜市給晚間攤位機會。',seed:71,days:['lostRoute','normal','family','wet','bazaar','bazaar','family']},
 rain:{name:'雨季週',hint:'下雨和改線會壓低客流，庫存與現金更容易卡住。',seed:103,days:['allRain','lostRoute','wet','allRain','lunchDetour','family','wet']}
};
const weekActive=s=>!!s.week&&!s.week.report;
function weekState(s,key){
 if(!Object.hasOwn(WEEK_SCENARIOS,key))throw new RangeError('Invalid week scenario');
 s.cash=WEEK_OPEN_CASH;
 s.week={id:key,start:WEEK_OPEN_CASH,at:WEEK_FINAL_AT,stats:{sales:0,stock:0,cogs:0,staff:0,lease:0,expired:0,waste:0,sold:0,shifts:0},report:null};
 s.agenda.push({id:'week:household',k:'weekHousehold',at:WEEK_MID_AT},{id:'week:close',k:'weekClose',at:WEEK_FINAL_AT});
 return s;
}
function weekRecord(s,k,n){
 if(weekActive(s)&&Object.hasOwn(s.week.stats,k))s.week.stats[k]+=n;
}
function weekNews(s,cycle=Math.floor(s.t/1440)){
 if(!weekActive(s))return null;
 return WEEK_NEWS[WEEK_SCENARIOS[s.week.id].days[cycle]]||null;
}
function weekSlot(s,m,mode,cycle,at){
 const news=weekNews(s,cycle);
 if(!news)return null;
 const base=(mode.peak(at%1440)?3:1)+news.shift[WEEK_SESSIONS.indexOf(m)];
 // Stable for a scenario, calendar day, meal window and half-hour; restarting the same scenario does not reroll.
 const seed=WEEK_SCENARIOS[s.week.id].seed;
 let mix=Math.imul(seed+cycle,0x9e3779b1)^Math.imul(Math.floor(at/30)+1,0x85ebca6b)^Math.imul(WEEK_SESSIONS.indexOf(m)+1,0x27d4eb2f);
 mix=Math.imul(mix^(mix>>>16),0x45d9f3b);
 const offset=((mix^(mix>>>16))>>>0)%3-1;
 return {low:Math.max(0,base-1),high:Math.max(0,base+1),actual:Math.max(0,base+offset)};
}
function weekBand(s,m,mode,cycle,first,end){
 if(!weekNews(s,cycle))return null;
 let low=0,high=0;
 for(let at=first;;at=Math.min(end,at+30)){
  const slot=weekSlot(s,m,mode,cycle,at);
  low+=slot.low;high+=slot.high;
  if(at>=end)break;
 }
 return {low,high};
}
function weekReport(s,stockValue){
 if(!weekActive(s))return null;
 const x=s.week.stats,stall=x.sales-x.stock-x.staff-x.lease;
 const tag=s.due?'有帳單逾期':s.cash<12000?'現金緩衝偏低':!x.shifts?'未開攤・保留現金':stall>0?'攤位帶來正現金流':'攤位尚未回收投入';
 const report={...x,cash:s.cash,delta:s.cash-s.week.start,stall,due:s.due,futureLoan:s.loan?s.loan.left*3500:0,
 wages:s.payroll,stockValue,expense:s.paid,netIn:s.earn,asOf:s.t,tag};
 s.week.report=report;
 return report;
}
if(typeof module!=='undefined')module.exports={WEEK_SCENARIOS,WEEK_OPEN_CASH,WEEK_FINAL_AT,WEEK_MID_AT,WEEK_MID_BILL,WEEK_SESSIONS,weekState,weekRecord,weekActive,weekNews,weekSlot,weekBand,weekReport};
