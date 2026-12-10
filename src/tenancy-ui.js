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
 const review=tenancyReview(lease),talk=tenancyNextTalk(lease,WEEK);
 if(lease.mode==='agent'){
  tenantSummary(a,'房仲代管',['每週 '+money(lease.rate)+'｜下一次 '+nextRent+'，實收計入帳本。']);
 }else{
  tenantSummary(a,client.name+'的租約 · 第 '+lease.term+' 期',[
   (lease.careDone?(lease.term===1?'點交完成':'已入住')+'｜下筆租金 '+nextRent:'還沒點交｜請在 '+moment(lease.careAt)+' 前完成，沒完成會取消。'),
   '每週 '+money(lease.rate)+'｜本期到 '+moment(lease.end)+'。'+(lease.renewed?'已談好續一期。':lease.automatic?'固定續期已開。':'最後一週可談續租。'),
   ...(lease.automatic?['下期一般固定租 '+money(v.stable)+'／週；屋況正常、條件沒變才續，不會重新點交。',
    lease.renewPlan?'已談妥：'+lease.renewPlan.label+'。':review?'這期'+(review==='timing'?'租客需要延付，或改用折扣價按週付。':'租客要求整理，否則只願以低價留下。'):'下次有條件要談：'+moment(talk)+'。']:[]),
   ...(lease.owed?['延付 '+money(lease.owed)+'｜預計 '+nextRent+' 收到，還不是現金。']:[])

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
   if(lease.automatic){
    if(!lease.renewPlan&&!lease.owed)opts.push(option('關閉固定續期','保留這期原約；回到每期自己談。','tenantAuto',{target,mode:'off'}));
    if(!lease.renewPlan&&review&&s.t>=opens){
     const detail=review==='timing'?'兩份報價總額不同；先看下週有哪些帳單。':'整理費現在付，可能要靠後面三週租金才賺回；不代替暴雨修繕。';
     const livingAt=s.agenda.find(e=>e.k==='living')?.at;
     const bySecondRent=lease.end+2*WEEK;
     const livingDue=Number.isFinite(livingAt)&&livingAt<=bySecondRent?(1+Math.floor((bySecondRent-livingAt)/WEEK))*8000:0;
     const floor=review==='timing'?['手頭現金 '+money(s.cash)+'；截至第二週租金當天，光固定生活費就約 '+money(livingDue)+'。這還未計其他收入、欠款或支出。']:[];
     tenantSummary(a,'這次不能自動續租',[client.name+'：「'+client[review]+'」','請在 '+moment(lease.end)+' 之前確認。'+detail,...floor]);
     for(const [mode,plan] of Object.entries(tenancyChoices(v.base,review))){
      const first=plan.defer?0:plan.rate,second=plan.rate*(plan.defer?2:1);
      const amount='三週預計收 '+money(plan.rate*3)+'；第 1 週 '+money(first)+'，第 2 週 '+money(second)+'。';
      const hint=(plan.cost?'立即支出 '+money(plan.cost)+'，':'這次不先收付。')+amount+(plan.cost?'現金足夠才可簽。':'');
      opts.push(option(plan.label,hint,'tenantDeal',{target,mode},s.cash>=plan.cost,mode==='defer'||mode==='upkeep'?'primary':''));
     }
     opts.push(option('等這期自然到期','不續租；已排尾款照租約結算，兩天後可再找人。','wait',lease.end));
    }else if(!lease.renewPlan&&talk>s.t){
     // The common clock allows a 31-day jump at most. Also stop before
     // another promised job or handover instead of skipping it accidentally.
     const deadline=leaseWaitGuard(talk);
     const checkpoint=Math.min(talk,s.t+31*DAY,deadline?deadline.at-15:Infinity);
     if(checkpoint>s.t){
      const limit=deadline&&checkpoint===deadline.at-15?'；先停在'+deadline.label+'前 15 分鐘。':checkpoint<talk?'；本次最多前進 31 天。':'；途中照常收付，遇暴雨會停。';
      opts.push(option('等到下次談條件'+(checkpoint<talk?'（先前進一段）':''),moment(checkpoint)+limit,'wait',checkpoint));
     }else if(deadline){
      opts.push(shortcutTask('先處理'+deadline.label,deadline.target,deadline.extra??{}));
     }
    }
   }else{
    opts.push(option('開啟固定續期｜'+money(v.stable)+'／週','下期才生效，條件相同不必重新點交；每三期若要改條件，仍由你決定。','tenantAuto',{target,mode:'on'}));
    if(s.t>=opens)opts.push(option('和'+client.name+'談續租','下一期仍三週，到時再點交；不先收款。','tenantRenew',target,true,'primary'));
    else opts.push(option('等到可以談續租',moment(opens)+'；不會替你簽約。','wait',opens));
   }
  }
 }
 if(!i.damage&&(lease.mode==='agent'||lease.careDone))
  opts.push(option('等到下筆租金',nextRent+'；天災途中會先停。','wait',p.rentAt));
 const protectedRent=lease.owed>0||lease.renewPlan?.cost>0;
 opts.push(option('停止出租',lease.owed>0?'延付租金尚未入帳，等到期後再提前結束。':lease.renewPlan?.cost?'已付整理費並簽下一期，待下期開始可提前結束。':'取消尚未入帳租金，兩天內不能重招，不影響原有帳單。','stopRent',target,!protectedRent));
 return opts;
}
function leaseWaitGuard(talk){
 const items=leaseFindJobs(s).filter(j=>j.kind!=='owed').map(j=>({target:j.target,at:j.at,label:j.kind==='care'?'點交':'房東待辦'}));
 for(const j of wsUpcoming(s).filter(j=>j.k==='ws-deadline'))items.push({target:'garage',at:j.at,label:'修車工單',extra:{arrival:'workshop'}});
 for(const j of corpAgenda(s).filter(j=>j.kind==='fit'&&s.lots[j.target]?.corp?.status==='setup'))items.push({target:j.target,at:j.at,label:'企業驗收'});
 const haul=haulDeadline(s);
 if(haul!=null)items.push({target:'garage',at:haul,label:'社區交貨',extra:{arrival:'workshop'}});
 return items.filter(j=>j.at>s.t&&j.at<=talk).sort((a,b)=>a.at-b.at)[0];
}
function tenantClock(a){
 const jobs=leaseFindJobs(s).filter(j=>j.kind!=='owed');
 if(!jobs.length)return [];
 const labels={care:'點交請於 ',end:'租期到 ',talk:'新條件回覆期限 ',block:'未修將不續期 '};
 tenantSummary(a,'房東待辦',jobs.map(j=>nameOf(j.target)+'｜'+labels[j.kind]+moment(j.at)+(j.opens&&s.t<j.opens?'（'+moment(j.opens)+' 可談）':'')+'。'));
 return jobs.map(j=>option('處理 '+nameOf(j.target),'只帶路，不會自動點交或續租。','travel',j.target,true,'primary'));
}
