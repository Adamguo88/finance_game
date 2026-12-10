'use strict';

let growthOpen=false,growthMaterial='basic',growthSource='cash';
const growthOpts=(label,sub,key,data={},ok=true,style='')=>wsOpt(label,sub,key,data,ok,style);
const growthUIHelpers=()=>({DAY,WEEK,dutyAllowed});
const growthStatus={signed:'待備料排工',working:'加工中',ready:'等你親自驗收',rework:'不合格，還能補救'};
function growthPanel(a){
 const g=s.growth,back=option('回志偉修車廠','','wsGrowBack');
 if(!g){
  workShopCard(a,'從代修接到固定客戶',[
   '周老闆把鎮上需要整備的人介紹給你。可以花現金開第二工位，或先付費借用別人的設備。週週有不同客戶、規格、交付日和回款節奏。',
   '接單、完工都不是收錢。先確認規格，照期限驗收，客戶才會付款。出資不會自動接案。'
  ]);
  return [growthOpts('登記工坊長期合作','不收費，不快轉，不替你簽新案。','wsGrowJoin',{},growthEligible(s),'primary'),back];
 }
 const h=growthUIHelpers(),o=growthOffer(s,h),j=g.job;
 const deposit=Object.values(g.ar).reduce((x,y)=>x+y.gross,0);
 const done=workShopCard(a,'工坊帳本',['驗收 '+g.done+' 批｜失約 '+g.missed+' 批｜補料重作 '+g.rework+' 批。','實收 '+money(g.paid)+'｜實付 '+money(g.cost)+'｜尚未收款 '+money(deposit)+'。待收不可用。']);
 done.id='growth-ledger';
 const box=workShopCard(a,'工位與資金',[
  ({none:'使用按案付費的協力工位。',building:'施工中｜'+(g.bayAt?moment(g.bayAt):'')+' 可用。',open:'自家工位已開；每週維護 '+money(GROW_HOLD)+'，沒有案子也會扣。',selling:'待交割｜'+(g.bayAt?moment(g.bayAt):'')+' 才實收 '+money(GROW_EXIT)+'。',sold:'已交割並停扣維護。本局改回協力工位。'})[g.bay]
 ]);
 const opts=[];
 if(bayletCan(s)||s.baylet)workshopJobActions(box,[bayletEntry()]);
 if(crewIn(s,'garage'))workshopJobActions(box,[crewEntry()]);
 if(mgrCanOffer(s)||s.manager)workshopJobActions(box,[mgrEntry()]);
 if(capAvailable(s)&&!mgrLock(s)&&!bayletLive(s))workshopJobActions(box,[capEntry()]);
 if(depotIn(s))workshopJobActions(box,[depotEntry()]);
 if(g.bay==='none')workshopJobActions(box,[growthOpts('建第二工位｜'+money(GROW_BAY),
  '兩天完工。自做每案付 2,600 使用費並占用本人時間；外借本案工費 '+money(o.partner)+'。每週至少檢查是否真有案要做。','wsGrowBuild',{},s.cash>=GROW_BAY&&s.due===0)]);
 if(g.bay==='building'||g.bay==='selling')workshopJobActions(box,[option(g.bay==='building'?'等工位完工':'等工位交割','鎮上的其他帳單照原時間處理。','wait',g.bayAt)]);
 if(g.bay==='open')workshopJobActions(box,[growthOpts('安排工位交割｜'+money(GROW_EXIT),'兩天後才入帳。結清手上工作後可出場；客戶應收款照原日期。','wsGrowExit',{},!j&&!capLive(s)&&!mgrLock(s)&&!bayletLive(s),'destructive')]);
 const upkeep=growthEventPlan(s).find(e=>e.k==='growth-hold'&&!bayletHold(s,e.at,true));
 if(bayletLive(s))box.append(E('small',{textContent:'自有工位暫讓。你仍可簽普通報價，但這批需借外部工位。'}));
 if(upkeep)box.append(E('small',{textContent:'下筆工位維護：'+moment(upkeep.at)+(s.cash<GROW_HOLD?'。照現在現金少 '+money(GROW_HOLD-s.cash)+'。':'。')}));
 if(mgrRunning(s)&&!j){
  const c=workShopCard(a,'本週由試營客戶使用工位',['試營在同一條街，這週不再多領一般報價。到店長簿看誰可以自動驗收。']);
  c.id='mgr-active-notice';workshopJobActions(c,[mgrEntry()]);return [...opts,back];
 }
 if(!j){
  const card=workShopCard(a,o.taken?'這週的合作已結束':o.name,[
   o.taken?'這週不會重新發同一張合約。':o.pitch,
   o.taken?'下週會換客戶、驗收期限與實際設備。':'報價 '+money(o.gross)+'｜'+moment(o.offerEnd)+' 前可簽；'+moment(o.deadline)+' 前本人驗收。',
   o.taken?'現有收款照原排程。':'驗收後 '+o.lag+' 天才入帳；標準料 '+money(o.kit)+'，規格料另加 '+money(o.extra)+'。',
   ...(!o.taken&&o.windowOpen!=null?['本人須在 '+moment(o.windowOpen)+' 到 '+moment(o.deadline)+' 到場。完工不能提早交。']:[]),
   ...(o.looked&&!o.taken?[o.risky?o.high:o.low]:[]),
   ...(g.missed&&!o.taken?['先前失約使本次報價少 '+money(Math.min(4200,g.missed*1400))+'。']:[ ])
  ]);
  card.id='growth-offer';a.prepend(card);
  if(!o.taken&&s.t<o.offerEnd)workshopJobActions(card,[
   ...(!o.looked?[growthOpts('先看設備｜35 分鐘','不收費，會告訴你本週需要哪種料。','wsGrowInspect',{},dutyAllowed(s,GROW_INSPECT)&&s.t+GROW_INSPECT<o.offerEnd)]:[]),
   growthOpts('簽這批整備','備料及工費另付，未驗收沒有應收。','wsGrowAccept',{i:o.i},true,'primary')]);
  if(o.taken||s.t>=o.offerEnd)workshopJobActions(card,[option('看下週的工坊報價','會快轉；生活、租金及應收照常結算。不會自動接案。','wait',g.origin+(o.i+1)*WEEK)]);
 }else{
  const card=workShopCard(a,j.name+'｜'+growthStatus[j.status],[
   '驗收 '+moment(j.deadline)+' 截止，需要本人 '+GROW_CHECK+' 分鐘。過期：沒有收入，已付的料、工費不退。',
   (j.run?.prepaid?'本案實付（含用掉的庫存） ':'實付 ')+money(j.spent)+'；只有通過試機，才會在 '+j.lag+' 天後實收 '+money(j.gross)+'。',
   ...(j.windowOpen!=null?['客戶到場 '+moment(j.windowOpen)+'；提早完工也必須等。',...capConflictLines(s,j)]:[]),
   ...(j.looked?[j.risky?j.high:j.low]:['簽前沒有現勘。可多付備規格料；買標準料有重作風險。']),
   ...(j.status==='working'?['預計 '+moment(j.ends)+' 完工，目前不用在店等。']:[ ])
  ]);
  card.id='growth-order';a.prepend(card);
  if(j.status==='signed'){
   if(depotIn(s)){
    const kit=depotKit(s);
    workshopJobActions(card,[
     option('本次直接買料','標準料現在付 '+money(j.kit)+'，不用等運送。','wsGrowSource','cash',true,growthSource==='cash'?'primary':''),
     option('領已點收的備件箱',kit?'用一箱，先前已付 '+money(kit.unit)+'，這次不再付標準料。':'沒有可用的箱；注意到貨、點收與屋況。','wsGrowSource','stock',!!kit,growthSource==='stock'?'primary':'')
    ]);
   }
   workshopJobActions(card,['basic','matched'].map(k=>option((k==='basic'?'標準件':'規格件')+(growthMaterial===k?' ✓':'')+'｜'+money(j.kit+(k==='matched'?j.extra:0)),'只選方案，尚不付錢。','wsGrowMaterial',k,true,growthMaterial===k?'primary':'')));
   workshopJobActions(card,(g.bay==='open'&&!bayletLive(s)?['rent','self','helper',...(crewActive(s)?['crew']:[])]:['rent']).map(by=>{
    const r=growthRun(s,j,by,growthMaterial,h,growthSource),names={rent:'借協力工位',self:'在自家工位親自做',helper:'交給合作師傅',crew:'排雅雯做工坊'};
    return growthOpts(names[by]+'｜'+money(r.cost),r.why||'預計 '+moment(r.end)+' 完工；本人現在用 '+r.prep+' 分鐘，預留驗收。','wsGrowStart',{i:j.i,by,parts:growthMaterial,source:growthSource},!r.why,by==='self'?'primary':'');
   }));
  }else if(j.status==='working')workshopJobActions(card,[option('等這批完工','不會替你驗收。其他工作照常。','wait',j.ends)]);
  else{
   if(j.status==='ready'&&j.windowOpen>s.t)workshopJobActions(card,[option('等客戶到驗收窗','不會代你驗收。','wait',j.windowOpen)]);
   if(j.status==='ready')workshopJobActions(card,[growthOpts('親自試機驗收｜45 分鐘','過關後才寫入應收，沒有現金立刻進帳。','wsGrowCheck',{i:j.i},s.t>=(j.windowOpen??0)&&s.t+GROW_CHECK<=j.deadline&&dutyAllowed(s,GROW_CHECK),'primary')]);
   else workshopJobActions(card,[growthOpts('加急重作｜'+money(j.extra+5000),'先扣這次加急費，再用 95 分鐘；做完仍要留 45 分鐘驗收。','wsGrowRework',{i:j.i},s.cash>=j.extra+5000&&s.t+95+GROW_CHECK<=j.deadline&&dutyAllowed(s,95),'primary')]);
   if(s.t<j.deadline)workshopJobActions(card,[option('等到驗收期限','未完成會失約，確定前還會再提醒一次。','wait',j.deadline)]);
  }
 }
 for(const x of Object.values(g.ar).sort((x,y)=>x.at-y.at)){
  const card=workShopCard(a,x.name+'｜等帳期',['待收 '+money(x.gross)+'｜'+moment(x.at)+' 自動入袋，現在不能花。']);
  card.dataset.growthPay=String(x.at);
  workshopJobActions(card,[option('等這筆款入帳','途中碰到暴雨會先停；已到期的其他帳單照算。','wait',x.at)]);
 }
 if(s.pledge||pledgeEligible(s))opts.unshift(option('看客戶預約簿','比較公寓與車行的見證、準備費與回款時間。','wsPledgeOpen',null,true,'primary'));
 return [...opts,back];
}
function growthLedger(a){
 const g=s.growth;if(!g)return;
 const ar=Object.values(g.ar).reduce((n,o)=>n+o.gross,0);
 workShopCard(a,'第二工位／工坊合作',['手頭不含待收 '+money(ar)+'。已實收 '+money(g.paid)+'｜已實付 '+money(g.cost)+'｜到期未付過 '+money(g.unpaid)+'。']);
}
