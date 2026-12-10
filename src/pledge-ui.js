'use strict';
let pledgeOpen=false;
const pledgeH=()=>({DAY,WEEK,dutyAllowed});
const pledgeOpt=(txt,h,k,v={},ok=true,style='')=>wsOpt(txt,h,k,v,ok,style);
const pledgeStatus={offer:'還沒簽',signed:'等待本人驗收',expired:'這輪未簽・已截止',checking:'驗收中',receivable:'已驗收・還未收到',paid:'已收款',missed:'失約'};
function pledgePanel(a){
 const h=pledgeH(),v=pledgeView(s,h),back=option('回第二工位','只關閉這個畫面。','wsPledgeBack');
 if(!v){
  workShopCard(a,'兩位客戶只等一小時',[
   '做過兩批的工坊收到公寓和車行的長期邀約。兩場都要你親自驗收，同一個小時放不進兩場 45 分鐘。',
   '可以只挑其中一邊、趁簽約前和熟客談。不登記、不簽案都不影響原來的工坊生意。']);
  return [pledgeOpt('開啟客戶預約簿','不收費，不會替你簽下兩案。','wsPledgeJoin',{},pledgeEligible(s),'primary'),back];
 }
 const hasSigned=v.jobs.filter(o=>o.status==='signed'),offers=v.jobs.filter(o=>o.status==='offer');
 const cards=workShopCard(a,'這輪見證驗收',[
  v.terms+' '+moment(v.signBy)+' 前可簽。只挑一案沒有失約。',
  ...(pledgeClash(...v.jobs)?['兩邊都簽就必有一邊來不及；外包可以備料，不能代替你本人驗收。']:['已把公寓排到較早的一場，現在兩場可以分開完成。']),
  '公寓信用 '+v.p.trust+'｜'+(v.p.trust>0?'可在簽前問備用時間。':'目前不能改期；先依原約完成一案恢復信用。')
 ]);
 cards.id='pledge-comparison';
 if(offers.length&&v.p.asked!==v.i)workshopJobActions(cards,[pledgeOpt('先問許雅婷｜25 分鐘','問清見證人能否提早；不花錢。','wsPledgeAsk',{i:v.i},dutyAllowed(s,PLEDGE_TALK)&&s.t+PLEDGE_TALK<v.signBy)]);
 if(v.p.asked===v.i&&v.jobs[0].status==='offer'&&!v.jobs[0].early)workshopJobActions(cards,[
  pledgeOpt('公寓提前 90 分鐘｜少收 6,000',!v.canMove?'這次沒有提前場，就算客戶信任你也不能挪。':v.p.trust<=0?'依原時段履約，下一輪才有機會恢復協商。':'先談妥才能簽；備料照付，最多改一次。','wsPledgeMove',{i:v.i},v.p.trust>0&&v.canMove)]);
 for(const o of v.jobs){
  const j=workShopCard(a,o.name+'｜'+pledgeStatus[o.status],[
   o.pitch,'見證 '+moment(o.at)+'～'+hh(o.deadline)+'｜本人 '+PLEDGE_MINS+' 分鐘。',
   '準備費 '+money(o.cost)+'｜報價 '+money(o.gross)+'｜驗收 '+o.lag+' 天後才入帳。',
   ...(o.loss?['先前未履約，本輪原報價少 '+money(o.loss)+'。']:[]),
   ...(o.status==='missed'?['已付準備費不退，未驗收所以沒有應收。']:[])
  ]);
  j.dataset.pledge=o.id;
  const opts=[];
  if(o.status==='offer')opts.push(pledgeOpt('承諾'+o.short+'｜先付 '+money(o.cost),s.cash<o.cost?'目前還差 '+money(o.cost-s.cash)+'，待收不能先花。':'接了不能退款；未接案不扣信用。','wsPledgeSign',{i:v.i,id:o.id},s.cash>=o.cost));
  if(o.status==='signed'){
   if(s.t<o.at)opts.push(option('等到'+o.short+'見證開始','只推進時間，仍需本人再點驗收。','wait',o.at));
   else opts.push(pledgeOpt('親自驗收'+o.short+'｜45 分鐘',s.t+PLEDGE_MINS>o.deadline?'只剩 '+Math.max(0,o.deadline-s.t)+' 分鐘，這場已來不及。':!dutyAllowed(s,PLEDGE_MINS)?'先前的工作讓你需要休息；要留足時間。':'需要完整時段，簽收不等於已收款。','wsPledgeCheck',{i:v.i,id:o.id},s.t+PLEDGE_MINS<=o.deadline&&dutyAllowed(s,PLEDGE_MINS),'primary'));
   opts.push(option('等到'+o.short+'見證結束','沒有驗收就失約。跳過前會得到提示。','wait',o.deadline));
  }
  const owed=v.p.ar[o.i+':'+o.id];
  if(owed)opts.push(option('等'+o.short+'款入帳',moment(owed.at)+' 才會過帳。固定費照原週期。','wait',owed.at));
  workshopJobActions(j,opts);
 }
 const sum=Object.values(v.p.ar).reduce((a,b)=>a+b.gross,0);
 const b=workShopCard(a,'客戶預約簿帳本',[
  '實付 '+money(v.p.cashOut)+'｜實收 '+money(v.p.cashIn)+'｜尚未收款 '+money(sum)+'。',
  '履約 '+v.p.passed+'｜失約 '+v.p.failed+'；舊款只照原排程，不能先花。'
 ]);
 b.id='pledge-ledger';
 return [option('看下一輪客戶預約','每五週一輪。最多前進 28 天，帳單照常，不會替你簽約或驗收。','wait',Math.min(v.next,s.t+28*DAY),!hasSigned.length),back];
}
function pledgeLedger(a){
 if(!s.pledge)return;
 const p=s.pledge,ar=Object.values(p.ar).reduce((a,b)=>a+b.gross,0);
 workShopCard(a,'客戶預約簿',['準備實付 '+money(p.cashOut)+'，履約實收 '+money(p.cashIn)+'，另有應收 '+money(ar)+' 不在手頭。']);
}
