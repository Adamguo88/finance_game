'use strict';
const storeH=()=>({DAY,WEEK,dutyAllowed});
const storeFrontText={day:'清晨與午餐是主力。平日客流額外較多。',night:'晚餐與宵夜是主力。週五到週日客流額外較多。'};
const storeLocationLabel=()=>storeMain(s)==='high'?'去坡地正式店':relaySite(s)==='high'?'去坡地備援店':'去我的攤位';
function storeOptions(a){
 const x=s.store,lock=storeLocked(s,'high');
 if(s.week||!s.storeInvite&&!lock)return null;
 const opts=[];
 if(!lock){
  const why=storeWhy(s,storeH()),rent=tenancyView(s,'high',estateInfo(s,'high'))?.agent??0;
  const box=workShopCard(a,'坡地正式店｜留下租金，還是自己營業？',[
   '吳秀芬：「河岸攤生意已經做出成績。坡地房能收固定租金，也能拿來做一間天天能開的店。」',
   '整裝 28,000，需本人一小時，之後等三天；完工每週維護 4,500。這間店使用中，不會再收這棟的房租。'+(rent?'目前同屋代管每週 '+money(rent)+'。':''),
   '主打餐的尖峰有較多人願意坐下，每筆加 230 室內服務費；非主打仍能賣一般餐。臨時員工每班比河岸多 900。'
  ]);
  box.id='store-offer';
  for(const [k,p] of Object.entries(STORE_CONCEPT))opts.push(option('正式開店｜'+p.label,storeFrontText[k]+(why?' '+why:''),'storeFit',{site:'high',concept:k},!why));
  return {lock,opts};
 }
 const nextFee=s.agenda.find(e=>e.k==='store-fee'&&e.serial===x.id);
 const p=STORE_CONCEPT[x.concept],prep=workShopCard(a,'坡地正式店｜'+p.label,[
  x.state==='building'?'整裝中，'+moment(x.at)+' 才能開。原攤、存貨和其他工作都不重置。':storeFrontText[x.concept]+' 不會自動售賣。',
  '累計實收 '+money(x.sales)+'｜售出 '+x.units+' 份（室內服務 '+x.seats+' 份）｜售出成本 '+money(x.cogs)+'｜工讀已付 '+money(x.labor)+'｜店維護已付 '+money(x.paid)+'。'
 ]);
 prep.id='store-pane';prep.dataset.state=x.state;prep.dataset.concept=x.concept;
 prep.dataset.shifts=String(x.shifts);prep.dataset.units=String(x.units);
 if(x.state==='building')opts.push(option('等正式店完工',moment(x.at)+'；照常處理生活費及原攤租。','wait',x.at));
 if(storeOpen(s)){
  if(nextFee)prep.append(E('small',{textContent:'下次固定維護 '+money(STORE_UPKEEP)+'｜'+moment(nextFee.at)+'（即使沒開店也會扣）。'}));
  workshopJobActions(prep,[seasonMarket('去市場看限定菜'),shortcutTask('回批發市場進貨','market'),option('看七天現金','含已排固定維護，不先算未賣出的餐。','cwOpen')]);
  const seas=seasonView(s,seasonUIH());
  if(seas&&seas.pick?.state!=='picked')prep.append(E('small',{textContent:'市場下檔限定菜：'+moment(seas.cut)+'｜'+modes[seas.m].name+'・'+seas.pattern.name}));
  if(seas?.pick?.state==='picked')prep.append(E('small',{textContent:'有 '+seas.meal.name+'：'+moment(seas.cut)+' '+modes[seas.m].name+'班才可賣。'}));
  const C=E('details',{className:'summaryBox',open:!!Object.keys(COUNTER_DISHES).find(k=>counterLive(s,k,counterWindow(s,k,counterH())?.cycle))});
  C.append(E('summary',{textContent:'日常配菜｜四餐照自己的份量補貨'}));
  for(const k of Object.keys(COUNTER_DISHES)){
   const w=counterWindow(s,k,counterH()),c=counterLive(s,k,w?.cycle);
   if(c)C.append(E('p',{className:'state',textContent:modes[k].name+'｜已排平價 '+c.targets[0]+'／招牌 '+c.targets[1]+' 份；開賣時可用 '+counterQty(s,c,w.first)+' 份。'}));
   workshopJobActions(C,[counterLink('配 '+modes[k].name,k),...(c?[option('撤下'+modes[k].name+'配菜','仍可用普通流程。','counterDrop',{site:'high',m:k,cycle:c.cycle})]:[])]);
  }
  a.append(C);
  const goods=E('details',{className:'summaryBox'});
  goods.append(E('summary',{textContent:'指定餐期進貨'}));
  workshopJobActions(goods,Object.keys(PLAN_FOOD).map(k=>shortcutTask('補 '+modes[k].name,'market',{market:PLAN_FOOD[k].market,ingredient:PLAN_FOOD[k].raw})));
  a.append(goods);
  if(s.open?.site==='high'){
   a.append(saleBlock());opts.push(option('提早打烊','只收已售的餐；剩貨按原期限處理。','stop'));
  }else if(!s.open){
   for(const [k,m] of Object.entries(modes)){
    const c=counterLive(s,k,counterWindow(s,k,counterH())?.cycle),w=fit(s,k,c?15:undefined),available=w&&w.cycle!==s.shifts[k];
    const n=c?counterQty(s,c,w?.first??s.t)+s.stock.reduce((n,b)=>n+(seasonLot(s,b,k,w?.cycle,w?.first??s.t)?b.n:0),0):seasonStoreQty(s,k,w?.first??s.t,w?.cycle);
    const booked=available&&crewRows(s).some(q=>q.cycle===w.cycle&&q.m===k);
    const main=p.meals.includes(k),fee=m.staff+STORE_STAFF;
    const seat=storeSaleClock[k].map(hh).join('–');
    const hint=(booked?'河岸排班簿已排；先取消那一班。':n?'可用 '+n+' 份。':'先準備可用餐貨。')+(c?' 已選配菜。':'')+' '+(main?'室內 '+seat+' 每筆加 '+money(STORE_COVER)+'。':'非主打，不加服務費。');
    if(available){
     opts.push(option('自己開店｜'+m.name,hint,'storeOpen',{site:'high',m:k},!booked&&n>0&&dutyAllowed(s,w.end-s.t)));
     opts.push(option('員工開店｜'+m.name+'｜'+money(fee),hint,'storeHire',{site:'high',m:k},!booked&&n>0&&s.cash>=fee,'primary'));
    }else opts.push(toward(m.start-(c?15:shiftPrep(s,k)),'等正式店'+m.name+'備餐'));
   }
  }else{
   opts.push(shortcutTask('去看正在營業的河岸班','shop'));
  }
  if(x.change)opts.push(option('等新菜單生效',moment(x.change.at)+'。已開班照舊。','wait',x.change.at));
  else{
   const next=x.concept==='day'?'night':'day';
   const available=!s.open?.storeConcept&&!s.due&&s.cash>=STORE_FLIP&&s.t>=x.lastSwitch+7*DAY&&dutyAllowed(s,45);
   if(s.t<x.lastSwitch+7*DAY)opts.push(option('等到可改定位',moment(x.lastSwitch+7*DAY)+'。不自動付錢或改店。','wait',x.lastSwitch+7*DAY));
   opts.push(option('申請改定位｜'+STORE_CONCEPT[next].label,'需先收店、距開店或上次改定位至少七天，申請付 '+money(STORE_FLIP)+'、本人 45 分鐘，隔日生效。','storeFlip',{site:'high',concept:next},available));
  }
 }
 opts.push(shortcutTask('去河岸看原攤','shop'),option('撤出正式店','30 分鐘，整裝不退。停未來店維護，但原攤欠款和舊帳保留。','storeExit',{site:'high'},s.open?.site!=='high'&&dutyAllowed(s,30),'destructive'));
 return {lock,opts};
}
