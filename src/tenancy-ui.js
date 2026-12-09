'use strict';

function tenantSummary(a,label,lines){
 const card=E('section',{className:'summaryBox tenancyCard'});
 card.append(E('strong',{textContent:label}));
 for(const line of lines)card.append(E('small',{textContent:line}));
 a.append(card);
}
function tenantOptions(a,target,i){
 const v=tenancyView(s,target,i);
 if(!v)return null;
 const lease=v.lease,p=s.lots[target],client=v.client;
 const opts=[];
 if(!lease){
  if(v.vacant){
   tenantSummary(a,'目前空置',['重新刊登需等到 '+moment(v.vacant)+'。已有的持有費不會停。']);
   return [option('等到可以重新招租',moment(v.vacant),'wait',v.vacant)];
  }
  tenantSummary(a,'找房仲，還是自己找租客？',[
   '房仲代管 '+money(v.agent)+'／週：自動入帳，不用親自點交；屋況仍須維護。',
   '自主管理 '+money(v.direct)+'／週：租三週，三天內完成點交。',
   client.name+'：「'+client.reason+'」',
   '三週可收：代管 '+money(3*v.agent)+'；自管扣一次點交 '+money(3*v.direct-TENANCY_TRIP.hired.cost)+'（請師傅）／'+money(3*v.direct-TENANCY_TRIP.car.cost)+'（已整備自用車）。未扣持有費，未入帳不能花。',
   '每週持有費 '+money(v.hold)+'；若遇積水，修好前可能收不到。'
  ]);
  return [
   option('委託房仲代管｜'+money(v.agent)+'／週','第一筆要等一週；可提前結束。','rent',target,true,'primary'),
   option('和'+client.name+'約點交｜'+money(v.direct)+'／週','自己點交才有租金；到期可續租，也可自然退租。','rent',{target,mode:'direct'})
  ];
 }
 const nextRent=p.rentAt==null?'尚未排定':moment(p.rentAt);
 if(lease.mode==='agent'){
  tenantSummary(a,'房仲代管',['每週 '+money(lease.rate)+'｜下一次 '+nextRent+'，實收計入帳本。']);
 }else{
  tenantSummary(a,client.name+'的租約 · 第 '+lease.term+' 期',[
   (lease.careDone?'點交完成｜下筆租金 '+nextRent:'還沒點交｜請在 '+moment(lease.careAt)+' 前完成，沒完成會取消。'),
   '每週 '+money(lease.rate)+'｜本期到 '+moment(lease.end)+'。'+(lease.renewed?'已談好續一期。':'最後一週可談續租。')
  ]);
  if(!lease.careDone&&!i.damage){
   for(const [route,trip] of Object.entries(TENANCY_TRIP)){
    const carOK=route!=='car'||v.car.ok,onTime=s.t+trip.minutes<lease.careAt;
    const conflict=carOK&&onTime&&s.cash>=trip.cost&&dutyAllowed(s,trip.minutes)?haulAfterTask(s,trip.minutes,trip.cost):null;
    const edge=conflict?' ⚠ 點交後'+(conflict.labels.length?'只剩「'+conflict.labels.join('」或「')+'」能趕上工單。':'會無法按時交工單。'):'';
    const why=!carOK?v.car.why:!onTime?'會超過點交期限。':s.cash<trip.cost?'現金不足。':!dutyAllowed(s,trip.minutes)?'需先休息。':'預計 '+moment(s.t+trip.minutes)+' 做完。';
    opts.push(option(trip.label+'｜'+money(trip.cost),trip.minutes+' 分鐘。'+why+edge,'tenantCare',{target,route},carOK&&onTime&&s.cash>=trip.cost&&dutyAllowed(s,trip.minutes),carOK&&onTime&&dutyAllowed(s,trip.minutes)?'primary':''));
   }
   if(!v.car.ok&&s.carsTrial?.owned&&!s.carsTrial.owned.saleAt)opts.push(travel('garage'));
  }
  if(!lease.careDone&&!lease.extended)opts.push(option('改約多等一天','本期每週租金會降至 '+money(Math.floor(v.base*.95))+'，下期恢復原價。','tenantExtend',target));
  if(lease.careDone&&!lease.renewed&&!i.damage){
   const opens=lease.end-WEEK;
   if(s.t>=opens)opts.push(option('和'+client.name+'談續租','下一期仍三週，到時再點交；不先收款。','tenantRenew',target,true,'primary'));
   else opts.push(option('等到可以談續租',moment(opens)+'；不會替你簽約。','wait',opens));
  }
 }
 if(!i.damage&&(lease.mode==='agent'||lease.careDone))
  opts.push(option('等到下筆租金',nextRent+'；天災途中會先停。','wait',p.rentAt));
 opts.push(option('停止出租','取消尚未入帳租金，兩天內不能重招，不影響原有帳單。','stopRent',target));
 return opts;
}
function tenantClock(a){
 const jobs=leaseFindJobs(s);
 if(!jobs.length)return [];
 tenantSummary(a,'房東待辦',jobs.map(j=>nameOf(j.target)+'｜'+(j.kind==='care'?'點交請於 ':'租期到 ')+moment(j.at)+(j.kind==='end'?(s.t<j.opens?'（'+moment(j.opens)+' 開放續租）':'（現在可談續租）'):'')+'。'));
 return jobs.map(j=>option('處理 '+nameOf(j.target),'只帶路，不會自動點交或續租。','travel',j.target,true,'primary'));
}
