'use strict';

// Fictional existing-use offers. A second floor uses former non-rentable space,
// not a second payment for the space already in the main lease.
const DISTRICT_SITES={
 office:{work:38000,days:8,who:'林柏宏',space:'閒置檔案層',newUse:'小型工作室'},
 tower:{work:62000,days:8,who:'許雅婷',space:'空置管理層',newUse:'分租工作室'}
};
const DISTRICT_VISIT=35;
const districtCash=n=>Math.round(n).toLocaleString('zh-TW');
function districtEligible(s,p,i){
 return !s.week&&!p.corp&&p.stage==='ready'&&i.level===2&&Object.hasOwn(DISTRICT_SITES,i.kind)&&!p.upgrade;
}
function districtView(s,target,i,h){
 const p=s.lots[target],v=p.lease,d=p.district??null;
 if(!districtEligible(s,p,i))return null;
 const config=DISTRICT_SITES[i.kind];
 if(d)return {config,current:d};
 if(p.listing||!v||v.mode!=='direct'||!v.careDone||v.renewed||v.renewPlan||v.owed>0||v.term<3||!p.tenant)return null;
 const visit=p.districtSurvey?.leaseID===v.id?p.districtSurvey:null;
 if(visit?.skipTerm>v.term)return null;
 const ready=s.t>=v.end-h.WEEK,by=v.end-3*h.DAY;
 if(s.t>=by)return null;
 return {config,ready,by,opens:v.end-h.WEEK,seen:!!visit?.done,condition:!p.damage,reference:i.saleValue,
  sale:Math.floor(i.saleValue*.94),cost:config.work,rebate:Math.floor(v.rate*.25),
  extra:Math.floor(i.rent*.4),hold:Math.floor(i.rent*.15)};
}
function districtHold(p){
 return p.district?.phase==='active'?p.district.hold:0;
}
function districtQueue(s,target,at,k,h){
 const token=s.lots[target].revision??0;
 h.event(s,k+':'+target+':'+token+':'+at,at,k,{target,token});
}
function districtAction(s,key,target,h,i){
 if(!key.startsWith('district'))return null;
 const p=s.lots[target],v=p.lease,d=p.district;
 if(!districtEligible(s,p,i)||p.listing)return '目前沒有可談的新用途。';
 if(key==='districtRecheck'){
  if(d?.phase!=='paused'||p.damage||!h.dutyAllowed(s,30))return '需先確認屋況已修好並有時間複驗。';
  const start=s.t;h.advance(s,start+30);h.duty(s,start,s.t);
  if(p.damage){h.say(s,'複驗途中又積水，先不要安排重驗日期。','bad');return '';}
  d.phase='works';d.at=s.t+2*h.DAY;districtQueue(s,target,d.at,'district-fit',h);
  h.say(s,'已排工班復驗。兩天後交場，沒有再扣工程費。','news');return '';
 }
 if(key==='districtClose'){
  if(d?.phase!=='active')return '只有已開放的新區可停止分租。';
  d.phase='closed';d.at=null;d.rentAt=null;
  s.agenda=s.agenda.filter(e=>!(e.k==='district-rent'&&e.target===target));
  h.say(s,'已停止新區的按週分租，未到期租金與額外維護停止；舊租約不變，工程費不退。','news');return '';
 }
 const x=districtView(s,target,i,h);
 if(!x||!x.ready||!x.condition)return '只能在屋況正常、租期最後一週且離到期超過三天時提出。';
 if(key==='districtSurvey'){
  if(x.seen||s.t+DISTRICT_VISIT>=x.by||!h.dutyAllowed(s,DISTRICT_VISIT))return '已看過資料，或現在來不及查完。';
  const start=s.t;h.advance(s,start+DISTRICT_VISIT);h.duty(s,start,s.t);
  if(p.damage){h.say(s,'查核途中積水，數字不能當成現在的屋況。','bad');return '';}
  p.districtSurvey={leaseID:v.id,done:true,skipTerm:0};
  h.say(s,'已與'+x.config.who+'確認仍有效的租期、獨立出入口與買方接手條件。','news');return '';
 }
 if(!x.seen)return '先花 35 分鐘核對租約與空間，未簽前不花現金。';
 if(key==='districtKeep'){
  p.districtSurvey.skipTerm=v.term+3;
  h.say(s,'保留現狀。原租約照已簽條件，三期內不再催你選新用途。','news');return '';
 }
 if(key==='districtSale'){
  const at=s.t+3*h.DAY;
  p.listing={at,price:x.sale,damage:p.damage,withTenant:true,leaseID:v.id};
  districtQueue(s,target,at,'estateSale',h);
  h.say(s,'已同意帶租約出售。三天後才交割；舊租客留下，交割後租金改由買方收。','news');return '';
 }
 if(key==='districtSplit'){
  if(!h.spend(s,x.cost))return '現金不足，不先墊款就不開工。';
  p.district={phase:'works',at:s.t+x.config.days*h.DAY,rentAt:null,rate:x.extra,hold:x.hold,cost:x.cost,oldCredit:x.rebate,settlements:0,receipts:0};
  v.improvementCredit=x.rebate;
  districtQueue(s,target,p.district.at,'district-fit',h);
  h.say(s,'已付分區工程 '+districtCash(x.cost)+'；舊租約保留，首筆正常收租給一次 '+districtCash(x.rebate)+' 的施工折讓。','bill');return '';
 }
 return '找不到這個用途。';
}
function districtEvent(s,e,h){
 if(!['district-fit','district-rent'].includes(e.k))return false;
 const p=s.lots[e.target],d=p?.district;
 if(!d||(p.revision??0)!==e.token)return true;
 if(e.k==='district-fit'&&d.phase==='works'&&d.at===e.at){
  if(p.damage){
   d.phase='paused';d.at=null;
   h.say(s,'新區遇水未驗收；先修好建築再安排複驗，現在沒有新區租金及額外維護。','bad');return true;
  }
  d.phase='active';d.at=null;d.rentAt=e.at+h.WEEK;s.builds++;
  districtQueue(s,e.target,d.rentAt,'district-rent',h);
  h.say(s,'分區交場完成。舊租約仍獨立，新區一週後才收租；額外維護跟原帳單一起扣。','good');return true;
 }
 if(e.k==='district-rent'&&d.phase==='active'&&d.rentAt===e.at){
  if(p.damage)h.say(s,'屋況未修，新區這週沒有租金。','bad');
  else{h.income(s,d.rate);d.settlements++;d.receipts+=d.rate;h.say(s,'新區租金實收 '+districtCash(d.rate)+'。','good');}
  d.rentAt=e.at+h.WEEK;districtQueue(s,e.target,d.rentAt,'district-rent',h);
 }
 return true;
}
if(typeof module!=='undefined')module.exports={districtView,districtHold,districtAction,districtEvent};
