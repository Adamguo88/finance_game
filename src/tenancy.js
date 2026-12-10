'use strict';

// Fictional town agreements, in game minutes and currency; not actual lease or vehicle rules.
const tenantMoney=n=>Math.round(n).toLocaleString('zh-TW');
const TENANCY_TERMS={
 agent:{label:'房仲代管',ratio:80},
 direct:{label:'自主管理',ratio:110}
};
const TENANCY_CLIENTS={
 house:{name:'吳佳蓉',reason:'她要在搬家前試過熱水與門鎖，才把舊住處退租。',timing:'我剛換班，這個月領薪日往後挪。如果你得先繳帳單，我也可以改成每週付，但只能負擔低一點。',condition:'住久了門鎖有點卡，廚房也該整理了。你願意先處理，我就照你原先自管的價續。'},
 office:{name:'林柏宏',reason:'他要先搬進設備並確認小會議室，才敢讓同事換辦公地點。',timing:'客戶的款要再一週才到。我能把兩週租金一起補給你；若得先付，我只能用辦公費的備用額度。',condition:'再過幾週要帶客戶來。如果先整理接待區，我能向公司請原價的預算；不整理就只能續便宜方案。'},
 tower:{name:'許雅婷',reason:'她代表這批住戶；入住前要確認共用空間和消防指示。',timing:'新搬來的幾戶月底才能領到津貼。我可以下週替他們一起匯；若這週就要匯，只能先按較低的額度。',condition:'幾戶住戶還想留下，但樓梯燈和大門該換了。你先安排整理，他們就願意按原價續住。'}
};
const TENANCY_TRIP={
 hired:{minutes:90,cost:3100,label:'請師傅帶料上門'},
 car:{minutes:45,cost:1200,label:'開自己的車載料並驗收'}
};
function tenancyRate(base,mode){return Math.floor(base*TENANCY_TERMS[mode].ratio/100);}
// Stable terms do not ask the existing tenant to move in again. Every third term
// introduces a disclosed negotiation; never choose a changed term for the player.
const TENANCY_STABLE_RATE=90;
const tenancyQuote=(base,pct)=>Math.floor(base*pct/100);
function tenancyReview(v){
 if(!v?.automatic||v.term%3!==0)return null;
 return (v.term/3)%2===1?'timing':'condition';
}
function tenancyChoices(base,review){
 if(review==='timing')return {
  defer:{label:'原租金，首週延到次週',rate:tenancyQuote(base,TENANCY_STABLE_RATE),cost:0,defer:true},
  lower:{label:'租金打折，每週按時收',rate:tenancyQuote(base,78),cost:0}
 };
 if(review==='condition')return {
  upkeep:{label:'先做例行整理，爭取高租金',rate:tenancyQuote(base,110),cost:tenancyQuote(base,65)},
  basic:{label:'不先墊整理費，保留低租金',rate:tenancyQuote(base,80),cost:0}
 };
 return {};
}
function tenancyNextTalk(v,week){
 if(!v?.automatic||!v.end)return null;
 const stableTerms=(3-v.term%3)%3;
 return v.end+stableTerms*3*week-week;
}
function tenancyView(s,target,info){
 const p=s.lots[target],v=p.lease??null;
 if(s.week||!info.rent)return null;
 return {lease:v,client:TENANCY_CLIENTS[info.kind],vacant:p.vacantUntil>s.t?p.vacantUntil:null,
  agent:tenancyRate(info.rent,'agent'),direct:tenancyRate(info.rent,'direct'),base:info.rent,
  car:tenancyCar(s),hold:info.hold,stable:tenancyQuote(info.rent,TENANCY_STABLE_RATE)};
}
function tenancyCar(s){
 if(s.fleet?.active)return {ok:false,why:'自用車商用短租中。先請師傅或等完成還車驗收。'};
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
  else if(v.automatic){
   const reason=tenancyReview(v);
   if(reason&&!v.renewPlan)choices.push({target,at:v.end,kind:'talk',opens:v.end-7*1440,reason});
   else if(!reason&&p.damage&&!v.renewPlan)choices.push({target,at:v.end,kind:'block',opens:s.t});
  }else if(!v.renewed)choices.push({target,at:v.end,kind:'end',opens:v.end-7*1440});
  if(v.owed>0&&p.rentAt>s.t)choices.push({target,at:p.rentAt,kind:'owed',amount:v.owed});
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
 if(!['rent','stopRent','tenantCare','tenantExtend','tenantRenew','tenantAuto','tenantDeal'].includes(key))return null;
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
  if(v.prepaid)return '本期已提前入袋，先完成本期待驗，不可取消退款責任。';
  if(v.owed>0)return '還有延付租金，等它到期後再提前結束。';
  if(v.renewPlan?.cost)return '已付整理費、簽好下期，請等新一期開始再提前退租。';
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
 if(key==='tenantAuto'){
  if(!v.careDone||v.renewed||v.renewPlan||p.damage||s.t>=v.end)return '完成點交、屋況正常且未鎖定下期，才可更改續租方式。';
  if(v.automatic&&v.owed>0)return '延付租金尚未入帳，這期仍照原約。';
  const enable=arg?.mode==='on';
  if(!['on','off'].includes(arg?.mode)||!!v.automatic===enable)return '租約續期方式沒有改變。';
  v.automatic=enable;
  h.say(s,enable?'已同意條件不變就照原屋況續期，從下期起用固定租金；現在不扣款、不收租。':'已關閉固定續期，本期已約定的租金仍照原方式。','news');return '';
 }
 if(key==='tenantDeal'){
  const review=tenancyReview(v),choices=tenancyChoices(info.rent,review);
  if(!review||v.renewPlan||!v.careDone||p.damage||s.t<v.end-h.WEEK||s.t>=v.end)return '只能在最後一週、屋況正常且還未談妥時確認新條件。';
  if(!Object.hasOwn(choices,arg?.mode))return '找不到這個租約條件。';
  const plan=choices[arg.mode];
  if(plan.cost&&!h.spend(s,plan.cost))return '現金不足，不能先付整理費。合約還未成立。';
  v.renewPlan={...plan,code:arg.mode};
  h.say(s,'談妥下期：'+plan.label+'。'+(plan.cost?'已支付 '+tenantMoney(plan.cost)+'。':'現在沒有入帳。'),'news');return '';
 }
 if(key==='tenantRenew'){
  if(v.automatic)return '固定續期已啟用；有新條件時請用租客的提案。';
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
function tenancyCashAPI(){return typeof module!=='undefined'&&module.exports?require('./cashwave.js'):{cashPrepaidSettlement};}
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
 if(v.owed>0){
  // The earlier unpaid (but earned) rent is independent of fresh storm damage.
  const collected=v.owed;v.owed=0;
  h.income(s,collected);
  h.say(s,'收到 '+place+'上週延付租金 '+tenantMoney(collected)+'。','good');
 }
 if(tenancyCashAPI().cashPrepaidSettlement(s,p,v,e.target,e,h)){/* paid before due, or refunded once if unusable */}
 else if(p.damage)h.say(s,place+'積水未修，本週沒有收到當期租金。','bad');
 else if(v.mode==='agent'||v.careDone){
  const credit=v.improvementCredit??0,payment=Math.max(0,v.rate-credit);v.improvementCredit=0;
  if(credit)h.say(s,place+'本次租金扣一次施工折讓 '+tenantMoney(credit)+'。','bill');
  if(v.deferFirst&&e.at===v.end-2*h.WEEK){
   v.owed=payment;h.say(s,place+'首週租金 '+tenantMoney(payment)+' 按約延到下週，現在未入帳。','bill');
  }else{
   h.income(s,payment);h.say(s,'收到 '+place+'租金 '+tenantMoney(payment)+'（'+TENANCY_TERMS[v.mode].label+'）。','good');
  }
 }
 if(v.mode==='direct'&&e.at===v.end){
  const review=tenancyReview(v),plan=v.renewPlan;
  const smooth=v.automatic&&(plan||(!review&&!p.damage));
  if(!smooth&&!v.renewed){
   tenancyEnd(s,e.target,h,2*h.DAY);
   const reason=review?'新條件未談成；':p.damage&&v.automatic?'屋況未修復；':'';
   h.say(s,place+reason+'租約自然到期；尾期已結算，空置兩天可再找人。','news');return true;
  }
  Object.assign(v,{term:v.term+1,rate:plan?.rate??tenancyQuote(info.rent,smooth?TENANCY_STABLE_RATE:110),careAt:smooth?null:e.at+3*h.DAY,
   careDone:!!smooth,extended:false,end:e.at+3*h.WEEK,renewed:false,deferFirst:!!plan?.defer,renewPlan:null});
  if(smooth){
   const next=tenancyReview(v);
   h.say(s,place+(plan?'依談妥的新條件續租，不會再點交。':'已按固定條件續租，租客不搬家、不用重做點交。')+(next?' 這期最後一週有新條件要談。':''),'news');
  }else{
   tenancyQueue(s,e.target,v.careAt,'tenant-care',h);
   h.say(s,place+'續期開始，新一期點交需三天內處理。','news');
  }
 }
 p.rentAt=e.at+h.WEEK;tenancyQueue(s,e.target,p.rentAt,'tenant',h);
 return true;
}
if(typeof module!=='undefined')module.exports={TENANCY_TRIP,tenancyView,tenancyCar,tenancyRate,tenancyReview,tenancyChoices,tenancyNextTalk,leaseFindJobs,tenancyAction,tenancyEvent};
