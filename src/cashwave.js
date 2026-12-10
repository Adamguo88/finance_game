'use strict';

// A conservative seven-day scenario. Projects already booked bills and earned
// payments at their own dates. It never moves money or assumes a new sale.
const cwBaylet=()=>typeof module!=='undefined'&&module.exports?require('./baylet.js'):{bayletHold,bayletLive,BAYLET_TERMS,BAYLET_LATE};
const cwStore=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{STORE_UPKEEP,STORE_FIT,STORE_FLIP,STORE_STAFF};
const cwRelay=()=>typeof module!=='undefined'&&module.exports?require('./relay.js').RELAY_HOLD:RELAY_HOLD;
const cwCoop=()=>typeof module!=='undefined'&&module.exports?require('./coop.js'):{COOP_DEALS,COOP_FEE,COOP_UNIT,COOP_BOX};
const cashWeekN=n=>n.toLocaleString('zh-TW');
function cashAdvanceQuote(s,k,h){
 const p=s.lots[k],v=p?.lease,base=v?.rate??0,now=s.t;
 const when=p?.rentAt??0,credit=Math.floor(base*.8);
 if(!p||!v||v.mode!=='agent'||!p.tenant||p.stage!=='ready'||p.damage||p.listing||p.upgrade||p.corp||
  (p.district&&p.district.phase!=='closed')||v.prepaid||v.owed||v.improvementCredit||v.deferFirst||
  now<(v.advanceAgain??0)||when-now<h.DAY||when-now>h.WEEK||!credit)return null;
 return {base,credit,discount:base-credit,when,k};
}
function cashAdvanceAction(s,key,v,h){
 if(key!=='cwAdvance')return null;
 if(s.week||!v||v.k!==v.site)return '到該出租物件談一次租金提前。';
 const t=cashAdvanceQuote(s,v.k,h);
 if(!t||t.when!==v.when)return '屋況、租期或上次提前入帳有變，請重看合約。';
 if(!h.dutyAllowed(s,25))return '要本人留 25 分鐘談。';
 const p=s.lots[v.k],lease=p.lease,id=lease.id,start=s.t;
 h.advance(s,s.t+25);h.duty(s,start,s.t);
 if(p.damage||!p.tenant||p.lease?.id!==id||p.rentAt!==t.when)return '洽談中出租條件有變，這筆沒有入帳。';
 lease.prepaid={at:t.when,amount:t.credit,base:t.base};lease.advanceAgain=t.when+3*h.WEEK;
 h.income(s,t.credit);
 cashWeekNotice(s,h,'租金已提前入袋','實收 '+cashWeekN(t.credit)+'，比原租金少 '+cashWeekN(t.discount)+'。原到期日不能再收；若屆時房屋受損無法使用，須退還實收。');
 return '';
}
function cashWeekNotice(s,h,title,detail){
 h.say(s,detail,title.includes('退')?'bill':'good');
 const i=s.cashweekNotice=(s.cashweekNotice??0)+1;
 s.receipts.unshift({id:'cashweek:'+i,kind:'cashweek',read:false,data:{at:s.t,title,detail}});
 s.receipts=s.receipts.slice(0,24);
}
function cashPrepaidSettlement(s,p,v,target,e,h){
 const owed=v.prepaid;
 if(!owed||owed.at!==e.at)return false;
 delete v.prepaid;
 if(p.damage){
  const paid=h.settle(s,owed.amount);
  cashWeekNotice(s,h,'提前租金需退','屋況仍不能用，提前收到的租金 '+cashWeekN(owed.amount)+' 應退；實退 '+cashWeekN(paid)+(paid<owed.amount?'，未退 '+cashWeekN(owed.amount-paid)+' 列未付。':'。'));
 }else{
  cashWeekNotice(s,h,'本期已提早結清','本期租金已折價提前入袋，現在不再收第二次。');
 }
 return true;
}
function cashWeek(s,h,upfront=0,days=7){
 const rows=[],weak=[],at=s.t,end=at+days*h.DAY;
 const add=(key,when,val,n,kind)=>{if(Number.isFinite(when)&&when>=at&&when<=end&&val)rows.push({key,when,val,n,kind});};
 const maybe=(key,when,val,n)=>{if(Number.isFinite(when)&&when>=at&&when<=end)weak.push({key,when,val,n});};
 const bay=cwBaylet(),x=s.baylet;
 if(bay.bayletLive(s)){
  const term=bay.BAYLET_TERMS[x.plan];
  if(!term.first){
   const handback=Math.max(at,x.due)+60;
   if(handback<=x.cut)maybe('baylet-receivable',handback,term.gross,'工位暫讓款：按時點交才入全額，不先算現金');
   else maybe('baylet-receivable',x.cut,term.gross-bay.BAYLET_LATE,'已不能留足一小時：等待代辦扣費後才收');
  }
  else maybe('baylet-late',x.cut,-bay.BAYLET_LATE,'若錯過工位點交：代辦費');
 }
 for(const e of s.agenda){
  if(e.at<at||e.at>end)continue;
  let amount=0,label='',conditional=false;
  if(e.k==='living'){amount=-8000;label='每週生活費';}
  if(e.k==='lease'&&s.shop.leased){amount=-3000;label='攤位週租';}
  if(e.k==='loan'&&s.loan?.left>0){amount=-3500;label='貸款週款';}
  if(e.k==='bridge-due'&&s.bridge?.state==='active'&&s.bridge.serial===e.serial){amount=-s.bridge.amount;label='短期借據應還';}
  if(e.k==='estateHold'){amount=-(h.estateInfo?.(s,e.target)?.hold??0);label='物件持有費';}
  if(e.k==='rec-lodge'&&s.recovery?.case?.i===e.i&&s.recovery.case.lodge==='pending'){amount=-4200;label='若出租屋未修：臨住房費';conditional=true;}
  if(e.k==='growth-hold'&&['open','selling'].includes(s.growth?.bay)){
   if(s.growth.bay==='open'||s.growth.bayAt>=e.at){
    // Expand recent scheduled dates even if the next one is covered by the
    // temporary occupant; future post-return bills do not disappear.
    for(let when=e.at;when<=end;when+=h.WEEK){
     if(s.growth.bay==='selling'&&s.growth.bayAt<when)break;
     if(when!==e.at&&s.agenda.some(x=>x.k==='growth-hold'&&x.at===when))continue;
     if(!cwBaylet().bayletHold(s,when,true))add(e.id+':workbay:'+when,when,-3600,'第二工位維護','bill');
    }
   }
  }
  if(e.k==='ws-invoice'&&s.workshop?.invoice[e.job]&&!s.workshop.invoice[e.job].paid){amount=-s.workshop.invoice[e.job].amount;label='修車廠零件入帳期';}
  if(e.k==='ws-hold'&&s.workshop?.mode&&!s.workshop.closed&&!(s.workshop.exitAt<e.at&&s.workshop.exitAt!=null)){
   amount=-(s.workshop.mode==='sole'?6000:s.workshop.mode==='partner'?3500:0);label='原有修車廠工位費';
  }
  if(e.k==='crew-start'&&s.crew?.id===e.term&&s.crew.slots[e.slot])maybe(e.id,e.at,-s.crew.slots[e.slot].fee,'代班能營業才扣班費｜無預計銷售收入');
  if(e.k==='manager-pay'&&s.manager?.sales[e.sale]?.at===e.at){amount=s.manager.sales[e.sale].gross;label='店長簿已驗收待入帳';}
  if(e.k==='manager-start'&&s.manager?.state==='active'&&s.manager.id===e.round&&s.manager.plan!=='self')maybe(e.id,e.at,0,'店長試營：上限與保留現金許可才付款');
  if(e.k==='coop-expire'&&s.coop?.pending?.round===e.round)maybe(e.id,Math.max(at,s.coop.pending.open),-cwCoop().COOP_DEALS[s.coop.pending.branch].tail,'若完成小鎮合作：到場付尾款，非自動扣');
  if(e.k==='auction-due'&&s.auction?.state==='won'&&e.round===s.auction.id)maybe(e.id,e.at,-s.auction.tail,'若打算完成標售：尾款不自動支付');
  if(e.k==='auction-refund'&&s.auction?.state==='outbid'&&e.round===s.auction.id){amount=s.auction.dep;label='標售保證款退回（非所得）';}
  if(e.k==='store-fee'&&s.store?.state==='ready'&&s.store.id===e.serial){amount=-cwStore().STORE_UPKEEP;label='坡地正式店維護';}
  if(e.k==='relay-hold'&&s.relay?.state==='ready'&&s.relay.serial===e.n){amount=-cwRelay();label='坡地備援維護';}
  if(e.k==='depot-hold'&&s.depot?.state==='open'){amount=-3900;label='備件倉週維護';}
  if(e.k==='depot-clear'&&s.depot?.salvage?.at===e.at){amount=s.depot.salvage.total;label='備件折價清倉款';}
  if(e.k==='depot-unclaimed'&&s.depot?.pending?.id===e.parcel)maybe(e.id,e.at,s.depot.pending.cost-s.depot.pending.fee,'若未點收：物流扣費後退貨款');
  if(e.k==='capacity-release'&&s.capacity?.term?.state==='returning'&&s.capacity.term.serial===e.serial){amount=s.capacity.term.escrow;label='保證款排程退回（非所得）';}
  if(e.k==='street-pay'&&s.street?.ar[e.key]?.at===e.at){amount=e.amount;label='已核定的戲院街款';}
  if(e.k==='claim'){amount=e.amount;label='已核定排程的理賠';}
  if(e.k==='growth-pay'&&s.growth?.ar[e.i]){amount=s.growth.ar[e.i].gross;label=s.growth.ar[e.i].name+'｜已驗收待收';}
  if(e.k==='pledge-pay'&&s.pledge?.ar[e.code]){amount=s.pledge.ar[e.code].gross;label=s.pledge.ar[e.code].name+'｜已驗收待收';}
  if(e.k==='ws-receipt'&&s.workshop?.orders[e.job]?.status==='receivable'){
   amount=s.workshop.orders[e.job].net;label='原修車廠工單已驗收待收';
  }
  if(e.k==='haul-paid'&&s.haul?.contract?.id===e.contract&&s.haul.contract.status==='receivable'){amount=s.haul.contract.net;label='社區交貨已簽收待收';}
  if(e.k==='fleet-auto'&&s.fleet?.active?.serial===e.serial){maybe(e.id,e.at,0,'車行待代收／驗車，金額視退還方式');}
  if(e.k==='estateSale'){maybe(e.id,e.at,0,'地產可能交割：實收仍受屋況及交易條件影響');}
  if(e.k==='tenant'){
   const p=s.lots[e.target],v=p?.lease;
   if(p?.tenant&&p.rentAt===e.at){
    if(v?.prepaid?.at===e.at)maybe(e.id,e.at,-v.prepaid.amount,'本期租金已付；若房屋受損需退款');
    else maybe(e.id,e.at,v?.rate??0,'預排租金可能因屋況、交割或租約變動');
   }
  }
  if(conditional)maybe(e.id,e.at,amount,label);
  else add(e.id,e.at,amount,label,amount>0?'in':'bill');
  // The engine queues the next weekly bill at collection. Populate its known
  // recurrences in the longer what-if preview without minting new payments.
  if(amount<0&&['living','lease','loan','estateHold','depot-hold','relay-hold','store-fee'].includes(e.k)){
   for(let i=1;e.at+i*h.WEEK<=end;i++){
    if(e.k==='loan'&&i>=s.loan.left)break;
    if(s.agenda.some(x=>x.k===e.k&&x.target===e.target&&x.at===e.at+i*h.WEEK))continue;
    add(e.id+':future:'+i,e.at+i*h.WEEK,amount,label,'bill');
   }
  }
 }
 rows.sort((a,b)=>a.when-b.when||a.key.localeCompare(b.key));
 weak.sort((a,b)=>a.when-b.when||a.key.localeCompare(b.key));
 let book=0,pocket=Math.max(0,s.cash-upfront),newDue=0,first=null,min=0;
 for(const row of rows){
  book+=row.val;min=Math.min(min,book);row.before=pocket;
  if(row.val>=0)pocket+=row.val;
  else{
   const gap=Math.max(0,-row.val-pocket);
   if(gap){newDue+=gap;if(!first)first={...row,gap};}
   pocket=Math.max(0,pocket+row.val);
  }
  row.balance=pocket;row.newDue=newDue;
 }
 return {rows,weak,first,need:-min,nextDue:newDue,pocket,available:s.cash,end};
}
function cashActionCost(s,k,v,h){
 if(k==='wsGrowBuild'&&s.growth?.bay==='none')return 92000;
 if(k==='lot')return h.floors[v]?.price??0;
 if(k==='build'){
  const p=s.lots[v?.target],x=h.estateKinds[v?.kind??p?.kind??'house'];
  return p?.stage==='land'?x?.prep??0:p?.stage==='prep'?x?.build??0:0;
 }
 if(s.store?.state==='ready'&&k==='buyMeal'){const x=typeof module!=='undefined'&&module.exports?require('./shop.js').MEALS:MEALS;return (x[v.id]?.cost??0)*(v.n??0);}
 if(s.store?.state==='ready'&&k==='stock')return (v.q==='premium'?(v.m==='am'?520:720):h.modes?.[v.m]?.cost??0)*(v.n??0);
 if(k==='storeFit')return cwStore().STORE_FIT;
 if(k==='storeFlip')return cwStore().STORE_FLIP;
 if(k==='storeHire')return (h.modes?.[v.m]?.staff??0)+cwStore().STORE_STAFF;
 if(k==='relayFit')return typeof module!=='undefined'&&module.exports?require('./relay.js').RELAY_SETUP:RELAY_SETUP;
 if(k==='coopChoose')return cwCoop().COOP_FEE;
 if(k==='coopClose')return cwCoop().COOP_DEALS[s.coop?.pending?.branch]?.tail??0;
 if(k==='coopStock')return cwCoop().COOP_BOX*cwCoop().COOP_UNIT;
 if(k==='mgrMake')return (s.manager?.current?.kit??0)+2600;
 if(k==='aucBid')return (v?.amount??0)/5;
 if(k==='aucPay')return s.auction?.tail??0;
 if(k==='aucFit')return v?.plan==='fast'?36500:26000;
 if(k==='dpBuild')return 42000;
 if(k==='dpOrder')return (typeof module!=='undefined'&&module.exports?require('./depot.js').DEPOT_ORDERS:DEPOT_ORDERS)[v?.mode]?.unit*(v?.mode==='bulk'?3:1)||0;
 if(k==='capSign')return (typeof module!=='undefined'&&module.exports?require('./capacity.js').capQuote:capQuote)(s,v.key,h)?.amount??0;
 if(k==='stSign')return (typeof module!=='undefined'&&module.exports?require('./street.js').STREET_OFFERS:STREET_OFFERS)[v?.way]?.fee??0;
 if(k==='stBacker')return 2400;
 if(k==='stSwitch')return 3200;
 if(k==='crewSign')return typeof module!=='undefined'&&module.exports?require('./crew.js').CREW_BASE:CREW_BASE;
 if(k==='raise')return 4500;
 if(k==='lease')return 12000;
 if(k==='recBook')return s.recovery?.case?.jobs[v?.k]?.cost??0;
 if(k==='cover')return 2800;
 return 0;
}
if(typeof module!=='undefined')module.exports={cashWeek,cashAdvanceQuote,cashAdvanceAction,cashPrepaidSettlement,cashActionCost};
