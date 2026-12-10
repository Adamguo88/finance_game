'use strict';
let auctionDesk=false;
const aucH=()=>({DAY,WEEK,dutyAllowed});
const aucOpt=(title,hint,key,site,extra={},ok=true,style='')=>option(title,hint,key,{site,id:s.auction?.id,...extra},ok,style);
const aucEntry=()=>option('看看小鎮店面標售','先看可用日期與費用，再決定要不要領標書。','aucOpen',null,true,'primary');
function aucDesk(a){
 const t=s.auction;
 const c=workShopCard(a,'兩間商辦，只能送一張標書',[
  '吳佩珊：「先問自己哪天真的用得到，不是只看哪間便宜。送標書先扣兩成，中標不繳尾款就拿不回來。」',
  '同一輪只能選一間與一個價格；高於市場對手才得標，同價給先登記的對手。只能棄權或等待結果，送件後不能撤回。',
  '低價未必省：保證款可抵價，但河岸還要等待清空、準備整備費；兩地的屋到手後都要每週付 2,100。'
 ]);c.id='auction-board';
 if(t){
  const phases={open:'收件中',bid:'已出價｜等開標',outbid:'未得標｜等退款',won:'得標｜尚需尾款',settled:'已全付｜等點交',vacant:'已點交｜尚待整備',fitting:'施工中',owned:'房已可使用',missed:'逾期解約',skipped:'本輪不投標',over:'本輪已結束',returned:'保證款已退款'};
  const w=workShopCard(a,'第 '+t.id+' 輪：'+phases[t.state],[
   ...(t.amount?[AUCTION_SITES[t.lot].label+'｜總價 '+money(t.amount)+'｜保證款 '+money(t.dep)+(t.other!=null?'｜對方 '+money(t.other):'')+'。']:[]),
   ...(t.state==='open'||t.state==='bid'?['開標 '+moment(t.result)+'；未送件的可直接放棄。']:[]),
   ...(t.state==='outbid'?['保證款 '+money(t.dep)+' 會在 '+moment(t.refundAt)+' 實退；目前尚不可用。']:[]),
   ...(t.state==='won'?['到 '+moment(t.due)+' 前付尾款 '+money(t.tail)+'。現在手上 '+money(s.cash)+'；若不夠仍可準備，但不會自動借錢。']:[]),
   ...(['settled','vacant','fitting'].includes(t.state)?['已付全額但尚無租金；請查物件狀態。']:[]),
   ...(t.state==='missed'?['失去已付 '+money(t.dep)+'，沒有交屋，也不再欠尾款。']:[]),
   ...(t.last?[t.last.detail]:[])
  ]);w.id='auction-status';w.dataset.phase=t.state;
  if(t.state==='won'){
   const b=cashWeek(s,cashWeekH());
   if(b.rows.length)w.append(E('small',{textContent:'七天現金表也已列上尾款條件，可先確認原有帳單。'}));
   workshopJobActions(w,[aucOpt('一次繳清尾款｜'+money(t.tail),'現付、不是只預約。保證款不再扣一次。','aucPay','hall',{lot:t.lot},s.cash>=t.tail,'primary'),option('看七天現金表','尾款不會自動繳；先確認週租、生活費及其他支出。','cwOpen')]);
  }
  if(['settled','vacant','fitting','owned'].includes(t.state))workshopJobActions(w,[shortcutTask('到'+AUCTION_SITES[t.lot].label,t.lot)]);
  workshopJobActions(w,aucClock());
 }
 if(aucReadOK(s,aucH())){
  workshopJobActions(c,[aucOpt(t?'領新一輪標書':'先領標書','不扣款；兩天後 11:00 開標。看場費用是本人的 30 分鐘。','aucRead','hall',{},true,'primary')]);
 }else if(!t||s.t<t.next&&['owned','missed','skipped','over','returned'].includes(t.state)){
  c.append(E('p',{textContent:!['low','high'].some(k=>s.lots[k].stage==='empty')?'兩塊地目前都有用途；這輪不能支配同一塊地兩次。':t?'最快 '+moment(t.next)+' 可再看一輪。':'目前未開放。'}));
 }
 if(t?.state==='open'){
  for(const [k,v] of Object.entries(AUCTION_SITES)){
   if(!t.read[k]||s.lots[k].stage!=='empty')continue;
   const d=workShopCard(a,v.label,[
    '底價 '+money(v.floor)+'；本輪可能對手約 '+money(v.rival-2000)+'–'+money(v.rival+2000)+'。真正出價開標才公布。',
    v.move,
    k==='low'?'整備另計 26,000（3 天）或 36,500（1 天），日後同樣有河岸水損。':'全付後仍需本人到場點交 30 分鐘；較不受河岸大雨影響。',
    t.looked[k]?'你已走訪現場。出價前先看尾款和裝修後口袋還剩多少。':'未親自看場，出價不能送件。'
   ]);d.dataset.auctionLot=k;
   if(!t.looked[k])workshopJobActions(d,[shortcutTask('去看'+v.label,k)]);
   else workshopJobActions(d,aucChoices(k).map(amount=>aucOpt('出價 '+money(amount),
    '先扣 '+money(aucDeposit(amount))+'，中標另需 '+money(amount-aucDeposit(amount))+'。'+(s.cash<amount?' 目前缺 '+money(amount-s.cash)+' 尾款。':' 全額扣完理論剩 '+money(s.cash-amount)+'，未算近期帳單。'),
    'aucBid','hall',{lot:k,amount},aucBidOK(s,k,amount))));
  }
  return [aucOpt('這輪不出價','標書沒有費用；保留時間與現金。','aucSkip','hall'),option('回公所','','aucBack')];
 }
 return [option('回公所','','aucBack')];
}
function aucAtLot(a,k){
 const t=s.auction,v=AUCTION_SITES[k];
 if(!t||!v)return null;
 const back=shortcutTask('回公所看標書','hall',{arrival:'auction'});
 if(t.state==='open'&&t.read[k]&&s.lots[k].stage==='empty'){
  const c=workShopCard(a,v.label+'｜標售場勘',[
   k==='low'?'吳佩珊：「原使用人搬走才拿得到鑰匙；裡面配電和排水不合新用途。這不是可馬上收租的房。」':'吳佩珊：「這間鑰匙可以早拿，但押的現金比較多。先確認週帳單是不是也在前兩天。」',
   v.move,t.looked[k]?'已完成這間的看場。':'需留 30 分鐘；無金錢支出，也不會自動競價。'
  ]);c.id='auction-inspect';
  if(!t.looked[k])workshopJobActions(c,[aucOpt('查看屋況｜30 分鐘','記到標書上。','aucLook',k,{lot:k},s.t+30<t.result&&dutyAllowed(s,30),'primary')]);
  workshopJobActions(c,[back]);return null;
 }
 if(!aucReserve(s,k))return null;
 const info=workShopCard(a,v.label+'｜標售點交',[
  t.state==='bid'?'已付保證款，開標前仍不是你的。':
  t.state==='won'?'得標仍不是可用產權；去公所付款。':
  t.state==='settled'?'已付全額；'+moment(t.keyAt)+' 之後才可親自點交。':
  t.state==='vacant'?'鑰匙到手。找師傅整理配電和排水，完工前不能出租，也不能當作已完工估價。':
  '已開工，'+moment(t.complete)+' 完工。未完工不入租、不收錢。',
  '先前備貨、員工與貸款時鐘照常運作。'
 ]);info.id='auction-site';info.dataset.phase=t.state;
 const opts=[back];
 if(t.state==='settled')opts.unshift(aucOpt('拿鑰匙並點交｜30 分鐘','不重扣房款。','aucKeys',k,{lot:k},s.t>=t.keyAt&&dutyAllowed(s,30),'primary'));
 if(t.state==='vacant')opts.unshift(...Object.entries(AUCTION_FIT).map(([plan,q])=>aucOpt(q.label+'｜'+money(q.cash),q.days+' 天後可用；現在確認才支付。','aucFit',k,{lot:k,plan},s.cash>=q.cash&&dutyAllowed(s,60),'primary')));
 opts.push(...aucClock());
 return opts;
}
function aucClock(){
 const t=s.auction;if(!t)return [];
 const rows={open:[t.result,'等到店面開標'],bid:[t.result,'等到店面開標'],outbid:[t.refundAt,'等標售退保證款'],
  won:[t.due,'等到標售尾款截止'],settled:[t.keyAt,'到商辦可點交日'],fitting:[t.complete,'等商辦整備完工'],
  skipped:[t.next,'到下一輪標售'],over:[t.next,'到下一輪標售'],returned:[t.next,'到下一輪標售'],missed:[t.next,'到下一輪標售']};
 const w=rows[t.state];return w&&w[0]>s.t?[option(w[1],moment(w[0])+'；原來的支出仍照常。','wait',w[0])]:[];
}
