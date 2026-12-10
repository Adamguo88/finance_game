'use strict';
function haulPlan(a){
 const {contract:j,next,own}=haulOptions(s);
 if(!j&&!next)return;
 if(next){
  const n=HAUL_CONTRACTS[next],net=Math.floor(n.gross*(s.workshop.mode==='partner'?.75:1));
  const pitch={
   supply:'許雅婷：「公寓前一批師傅臨時說沒料，我需要一批水電備品。你在鎮上有履約紀錄，我先問你。」',
   fleet:'許雅婷：「上次沒讓住戶多等，這次我能把年度合約首批交給你。量翻了，但管理委員會四天後才撥款。」',
   sample:'許雅婷：「住戶上次沒能按原時程安排。我先讓你試送一箱，大單已由別家接走。」'
  };
  const c=workShopCard(a,next==='supply'?'第二期・社區來電':'下一張合約',[
   pitch[next],
   n.name+'｜材料 '+money(n.parts)+' 另加運費；簽後 '+n.window+' 天內交貨，簽收 '+n.delay+' 天後收 '+money(net)+'。沒有預付。'
  ]);
  workshopJobActions(c,[wsOpt('接：'+n.name,'先看時鐘有沒有點交或其他承諾。','wsHaulAccept',{id:next},true,'primary')]);
 }
 if(!j)return;
 const status={accepted:'等你出貨',shipping:'送貨中',receivable:'簽收，尚未入帳',paid:'已入帳',missed:'錯過交期'}[j.status];
 const c=workShopCard(a,j.name,[
  status+'｜'+(j.status==='accepted'?'截止 '+moment(j.until):j.status==='shipping'?'到貨 '+moment(j.end):j.payAt?'回款 '+moment(j.payAt):'沒有收入')+'。',
  '材料 '+money(j.parts)+(j.cost?'｜已付含運 '+money(j.cost):'；運費另計')+'｜合約收入 '+money(j.net)+'。',
  ...(s.fleet?.active?['自用車已短租，可在 '+moment(s.fleet.active.due)+' 親自驗車，或最晚 '+moment(own)+' 代收。']:own?['自用車已出發，'+moment(own)+' 前不能點交或寄售。']:[]),
  ...(j.delayed?['本單已改期，買方保留試送，不保留大單。']:[])
 ]);
 const actions=[];
 if(j.status==='accepted'){
  for(const id of Object.keys(HAUL_ROUTES)){
   const r=haulRoute(s,j,id,dutyAllowed);
   const hint=r.reason||((r.prep===r.minutes?'全程本人 '+r.prep+' 分鐘。':'派工 '+r.prep+' 分鐘，背景交貨。')+
    ' 預計 '+moment(r.end)+' 到貨。'+(r.car?' 佔用自用車。':' 不借你的車。')+
    r.leasing.map(risk=>' ⚠ '+nameOf(risk.target)+'點交 '+moment(risk.at)+
     (risk.carLost&&risk.hiredLost?'，時間或剩餘現金不夠這樣兼顧。':risk.carLost?'，可考慮請師傅。':'，請師傅不及或預算不足，可先自己處理。')).join(''));
   actions.push(wsOpt(r.label+'｜'+money(r.cost),hint,'wsHaulSend',{id:j.id,by:id},!r.reason,id==='courier'?'':'primary'));
  }
  if(j.id==='supply'&&!j.delayed&&s.workshop.client>=1)actions.push(wsOpt('商量延後一天','實收少 '+money(s.workshop.mode==='partner'?1800:2400)+'，下一張降為小額試送。','wsHaulExtend',{id:j.id}));
 }
 if(j.status==='shipping')actions.push(option('等司機回報交貨','時間照走，不會提前收錢。','wait',j.end));
 if(j.status==='receivable')actions.push(option('等社區款入帳','生活費與房務仍照原時鐘結算。','wait',j.payAt));
 workshopJobActions(c,actions);
}
function haulClock(a){
 const {contract:j,next,own}=haulOptions(s);
 if(!next&&(!j||!['accepted','shipping','receivable'].includes(j.status)))return [];
 workShopCard(a,'第二期工單',[
  next?'有新委託，尚未承諾。':j.name+'｜'+(j.status==='accepted'?'交貨截止 '+moment(j.until):j.status==='shipping'?'簽收預計 '+moment(j.end):'待收於 '+moment(j.payAt))+'。',
  ...(s.fleet?.active?['短租車 '+moment(s.fleet.active.due)+' 可驗車，完成後才可派車。']:own?['自用車 '+moment(own)+' 回來，可改請師傅點交。']:[])
 ]);
 return [option('看第二期工單','只帶路，不會派工。','wsGo')];
}
