'use strict';

function fleetClash(d){
 return [
  ...d.leaseRisk.map(j=>nameOf(j.target)+'點交在 '+moment(j.at)+'；'+(j.hired?'若租車，先排師傅 3,100 或重談。':'這份預算或時程不足以請師傅，先處理點交再簽。')),
  ...(d.jobRisk?['社區工單在 '+moment(d.jobRisk.at)+' 截止；'+(d.jobRisk.canHire?'可預留外車運費 6,800。':'外車預算或交期不夠，先辦工單再簽。')]:[]),
  ...(d.gap?['按已排的生活費、攤租、週款，驗車前現金估計還差 '+money(d.gap)+'（未計新增收入與其他開支）。']:[])
 ];
}
function fleetClock(a){
 const r=fleetBusy(s);
 if(!r)return [];
 a.append(E('p',{className:'state',textContent:'短租車｜'+(s.t>=r.due?'已可驗車':'可驗車 '+moment(r.due))+'，不會自動進帳。'}));
 return [shortcutTask('去車行看還車時程','dealer')];
}
function fleetPanel(a,site){
 const o=fleetCar(s),r=fleetBusy(s),f=s.fleet,ops=[];
 if(!o||o.saleAt||o.sold)return ops;
 const wrap=E('section',{className:'fleetPanel'});
 wrap.append(E('h3',{textContent:'商用短租｜留一台車怎麼用？'}));
 const note=(t)=>wrap.append(E('p',{className:'state',textContent:t}));
 const opts=E('div',{className:'commands'}),append=x=>opts.append(btn(x));
 if(f?.completed)note('累計驗車 '+f.completed+' 次｜商用信用 '+f.trust+'／5｜里程負荷 '+f.wear+'／'+FLEET_LIMIT+'｜短租淨收 '+garageNet(f.received-f.spent)+'（不含買車、首次整備）。');
 if(r){
  append(option('看今日待辦','查看驗收、帳款和其他工作的時間。','planOpen',null));
  note(r.title+'｜這台車不在手邊；返還驗車前，不能自用、送修繕料、保養或寄售。');
  note('可驗車 '+moment(r.due)+'｜'+moment(r.grace)+' 前完成免逾期費｜'+moment(r.autoAt)+' 車行可代收。');
  const fee=s.t+FLEET_RETURN>r.grace?FLEET_LATE_FEE:0;
  if(site==='garage')append(travel('dealer'));
  else{
   if(s.t<r.due)append(option('等到還車日','可先去工作或開攤。等時間本身沒有租金，也不會自動驗車。','wait',r.due));
   else if(s.t+FLEET_RETURN<r.autoAt)append(option('驗車領回｜實收 '+money(r.gross-fee),'本人花 45 分鐘；'+(fee?'已含逾期扣 '+money(fee)+'。':'這次仍可免逾期費。'),'carRentReturn',{site},dutyAllowed(s,FLEET_RETURN),'primary'));
   const agent=option('等車行代收｜實收 '+money(r.gross-FLEET_AGENT_FEE),'三天後代驗、直接扣 '+money(FLEET_AGENT_FEE)+'，商用信用下降；仍會處理其他帳單。','wait',r.autoAt);
   append(agent);
  }
 }else if(site==='garage'){
  if(!f?.wear)return ops;
  note('短租的里程會影響可接的下一單與寄售價。例行保養不會消除已記載的事故車或修理紀錄。');
  append(option('短租例行保養｜'+money(FLEET_SERVICE_FEE),'先付費，再花 75 分鐘將商用里程負荷歸零。','carRentService',{site},!s.shift&&!(s.haul?.carUntil>s.t)&&s.cash>=FLEET_SERVICE_FEE&&dutyAllowed(s,75),'primary'));
 }else{
  const reason=fleetPrep(s);
  if(reason){
   note(reason+' 看車本身不會被自動出租。');
   append(travel('garage'));
  }else{
   if(f?.nextAt>s.t){
    note('下一組一般客戶 '+moment(f.nextAt)+' 才排到。仍可自用、寄售，或問公所這期有沒有案子。');
    append(option('等車行通知','可以先做其他事；時間前進不會替你簽下一張。','wait',f.nextAt));
   }
   note('合約沒有訂金收入，交車先付整備費。自己驗車 45 分鐘，完成後才可用租金；超過一天扣 '+money(FLEET_LATE_FEE)+'，逾三天由車行代收扣 '+money(FLEET_AGENT_FEE)+'。');
   for(const d of fleetOffers(s,{DAY,WEEK,dutyAllowed})){
    const card=E('article',{className:'garageProof fleetOffer'});
    const lines=[
      d.npc+'：「'+d.pitch+'」',
      '先付 '+money(d.fee)+'｜還車驗收收 '+money(d.gross)+'｜本單淨收 '+money(d.net)+'（準時，未計未來保養）。',
      '可驗收 '+moment(d.due)+'｜里程負荷 +'+d.wear+'（上限 '+FLEET_LIMIT+'）。',
      ...(d.cutoff?['本期只收一台， '+moment(d.cutoff)+' 截止；簽後不重定價。']:[]),
      ...fleetClash(d)
    ];
    card.append(E('strong',{textContent:d.title}));
    for(const line of lines)card.append(E('p',{textContent:line}));
    card.append(btn(option('簽租車：'+d.title,d.reason||'沒簽前可先跑其他行程；簽後這台車先交給對方。','carRent',{site,id:d.id},!d.reason,'primary')));
    wrap.append(card);
   }
   if(f?.wear)append(travel('garage'));
  }
 }
 wrap.append(opts);a.append(wrap);
 return ops;
}
