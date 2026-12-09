'use strict';

// Fictional town agreements, in game minutes and currency; not actual lease or vehicle rules.
const tenantMoney=n=>Math.round(n).toLocaleString('zh-TW');
const TENANCY_TERMS={
 agent:{label:'房仲代管',ratio:80},
 direct:{label:'自主管理',ratio:110}
};
const TENANCY_CLIENTS={
 house:{name:'吳佳蓉',reason:'她要在搬家前試過熱水與門鎖，才把舊住處退租。'},
 office:{name:'林柏宏',reason:'他要先搬進設備並確認小會議室，才敢讓同事換辦公地點。'},
 tower:{name:'許雅婷',reason:'她代表這批住戶；入住前要確認共用空間和消防指示。'}
};
const TENANCY_TRIP={
 hired:{minutes:90,cost:3100,label:'請師傅帶料上門'},
 car:{minutes:45,cost:1200,label:'開自己的車載料並驗收'}
};
function tenancyRate(base,mode){return Math.floor(base*TENANCY_TERMS[mode].ratio/100);}
function tenancyView(s,target,info){
 const p=s.lots[target],v=p.lease??null;
 if(s.week||s.orders||!info.rent)return null;
 return {lease:v,client:TENANCY_CLIENTS[info.kind],vacant:p.vacantUntil>s.t?p.vacantUntil:null,
  agent:tenancyRate(info.rent,'agent'),direct:tenancyRate(info.rent,'direct'),base:info.rent,
  car:tenancyCar(s),hold:info.hold};
}
function tenancyCar(s){
 if(s.haul?.carUntil>s.t)return {ok:false,why:'自用車正在送修繕料。可找師傅，或等車回來。'};
 // Eligibility is based on facts confirmed or work already completed, never a hidden clue.
 const state=s.carsTrial,o=state?.owned;
 if(!o||o.sold||o.saleAt)return {ok:false,why:'須持有未寄售的車。'};
 if(o.repaired==='tires'||o.repaired==='alignment')return {ok:true,why:'已完成適用整備。'};
 if(o.repaired==='body')return {ok:false,why:'這張委託只收耗損整備車，不採用有結構修復紀錄的車。'};
 return {ok:false,why:'先去獨立檢測所完成適用的耗損整備。'};
}
function leaseFindJobs(s){
 return Object.entries(s.lots).flatMap(([target,p])=>{
  const v=p.lease;
  if(v?.mode!=='direct')return [];
  const choices=[];
  if(!v.careDone)choices.push({target,at:v.careAt,kind:'care'});
  else if(!v.renewed)choices.push({target,at:v.end,kind:'end',opens:v.end-7*1440});
  return choices;
 }).sort((a,b)=>a.at-b.at);
}
function tenancyQueue(s,target,at,k,h){
 const p=s.lots[target],id=p.lease.id;
 h.event(s,k+':'+target+':'+id+':'+at,at,k,{target,token:p.revision??0,leaseID:id});
}
function tenancyEnd(s,target,h,delay){
 const p=s.lots[target];
 p.tenant=false;p.rentAt=null;p.lease=null;p.vacantUntil=s.t+delay;
 s.agenda=s.agenda.filter(e=>!(e.target===target&&['tenant','tenant-care'].includes(e.k)));
}
function tenancyAction(s,key,arg,h,info){
 if(!['rent','stopRent','tenantCare','tenantExtend','tenantRenew'].includes(key))return null;
 const target=arg?.target??arg,p=s.lots[target],v=p.lease;
 if(key==='rent'){
  if(p.stage!=='ready'||p.tenant||p.damage||p.upgrade||!info.rent)return '先等可出租物件完工、修繕，且沒有租客。';
  if(p.vacantUntil>s.t)return '重新刊登與帶看還在排程中，先等空置期過去。';
  const mode=arg?.mode??'agent';
  if(!Object.hasOwn(TENANCY_TERMS,mode))return '找不到這個出租方案。';
  const id=s.nextTenancy=(s.nextTenancy??0)+1;
  p.tenant=true;p.rentAt=s.t+h.WEEK;
  p.lease={id,mode,rate:tenancyRate(info.rent,mode),careAt:mode==='direct'?s.t+3*h.DAY:null,
   careDone:false,extended:false,end:mode==='direct'?s.t+3*h.WEEK:null,renewed:false,term:1};
  tenancyQueue(s,target,p.rentAt,'tenant',h);
  if(mode==='direct')tenancyQueue(s,target,p.lease.careAt,'tenant-care',h);
  h.say(s,mode==='agent'?'代管開始，租金在一週後入帳。':'已約好入住點交。三天內完成，入住後第一筆在簽約一週後入帳。','news');return '';
 }
 if(!v||!p.tenant)return '目前沒有這種出租安排。';
 if(key==='stopRent'){
  tenancyEnd(s,target,h,2*h.DAY);
  h.say(s,'已停止出租，尚未入帳租金取消；重新招租需等兩天。','bill');return '';
 }
 if(v.mode!=='direct')return '這筆由代管處理，不用親自安排。';
 if(key==='tenantExtend'){
  if(v.careDone||v.extended||v.careAt<=s.t)return '只可於本期未點交前改約一次。';
  v.extended=true;v.careAt+=h.DAY;v.rate=Math.floor(info.rent*0.95);
  s.agenda=s.agenda.filter(e=>!(e.k==='tenant-care'&&e.target===target&&e.leaseID===v.id));
  tenancyQueue(s,target,v.careAt,'tenant-care',h);
  h.say(s,'對方願多等一天，但本期每週租金降至 '+tenantMoney(v.rate)+'。','bill');return '';
 }
 if(key==='tenantRenew'){
  if(!v.careDone||v.renewed||s.t<v.end-h.WEEK||s.t>=v.end||p.damage)return '只能在到期前一週、點交完成且屋況正常時談下一期。';
  v.renewed=true;
  h.say(s,'已和同一位租客續一期；房務約在下一期開始時排入，這次不先收錢。','news');return '';
 }
 if(v.careDone||p.damage)return '已點交，或屋況待修。';
 const route=arg?.route;
 if(!Object.hasOwn(TENANCY_TRIP,route))return '找不到這個點交方式。';
 const trip=TENANCY_TRIP[route];
 const vehicle=tenancyCar(s);
 if(route==='car'&&!vehicle.ok)return vehicle.why;
 if(s.t+trip.minutes>=v.careAt)return '這趟會來不及；可改約（本期只限一次）。';
 if(!h.dutyAllowed(s,trip.minutes)||!h.spend(s,trip.cost))return '現金或工作時間不足，還未排入點交。';
 const start=s.t;h.advance(s,start+trip.minutes);h.duty(s,start,s.t);
 if(p.damage){
  h.say(s,'趕到時遇到新積水，已花的材料與車程不退；還沒完成點交。','bad');return '';
 }
 v.careDone=true;
 s.agenda=s.agenda.filter(e=>!(e.k==='tenant-care'&&e.target===target&&e.leaseID===v.id));
 h.say(s,'點交完成，支出 '+tenantMoney(trip.cost)+'；收租仍要等本週到期。','good');return '';
}
function tenancyEvent(s,e,h,info){
 if(!['tenant','tenant-care'].includes(e.k)||!e.leaseID)return false;
 const p=s.lots[e.target],v=p.lease,place=e.target==='low'?'河岸空地':'坡地空地';
 if(!v||!p.tenant||v.id!==e.leaseID)return true;
 if(e.k==='tenant-care'){
  if(v.careAt!==e.at||v.careDone)return true;
  tenancyEnd(s,e.target,h,2*h.DAY);
  h.say(s,place+'未能按時點交，租客取消，沒有租金；空置兩天才能再招租。','bad');return true;
 }
 if(p.rentAt!==e.at)return true;
 if(p.damage)h.say(s,place+'積水未修，本週沒有收到租金。','bad');
 else if(v.mode==='agent'||v.careDone){h.income(s,v.rate);h.say(s,'收到 '+place+'租金 '+tenantMoney(v.rate)+'（'+TENANCY_TERMS[v.mode].label+'）。','good');}
 if(v.mode==='direct'&&e.at===v.end){
  if(!v.renewed){
   tenancyEnd(s,e.target,h,2*h.DAY);
   h.say(s,place+'租約自然到期；尾期已結算，空置兩天可再找人。','news');return true;
  }
  Object.assign(v,{term:v.term+1,rate:tenancyRate(info.rent,'direct'),careAt:e.at+3*h.DAY,
   careDone:false,extended:false,end:e.at+3*h.WEEK,renewed:false});
  tenancyQueue(s,e.target,v.careAt,'tenant-care',h);
  h.say(s,place+'續期開始，新一期點交需三天內處理。','news');
 }
 p.rentAt=e.at+h.WEEK;tenancyQueue(s,e.target,p.rentAt,'tenant',h);
 return true;
}
if(typeof module!=='undefined')module.exports={TENANCY_TRIP,tenancyView,tenancyRate,leaseFindJobs,tenancyAction,tenancyEvent};
