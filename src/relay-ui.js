'use strict';
const relayH=()=>({DAY,WEEK});
function relayOptions(a){
 const x=s.relay,lock=relayLock(s,'high');
 if(!lock&&!relayBuildOK(s,relayH()))return null;
 const i=estateInfo(s,'high'),r=tenancyView(s,'high',i),warning=forecast(s);
 const opts=[],box=workShopCard(a,'坡地屋｜租金還是雨天備援？',[
  '吳秀芬：「坡地屋平時可以收租。但河岸淹了，你可以把準備好的貨拿到這裡賣，不用當天先湊齊一整筆修繕。」',
  '整裝 '+money(RELAY_SETUP)+'，完工要兩天，每週維護 '+money(RELAY_HOLD)+'。這棟屋在備援期間不收租或兼作其他用途。',
  '對照：同棟代管每週 '+money(r?.agent??0)+'，河岸下次進水的修繕示例 '+money(s.shop.raised?12000:24000)+'。備援不是替河岸付修繕。',
  ...(s.shop.damage&&!lock?['現在已進水，此時裝來不及救今天這一班。']:warning&&!lock?['預報 '+moment(warning.at)+'；現在申請仍須依實際完工日。']:[]),
  '同一餐只有一次，不會補回下雨前已開過的班。通勤飯糰與戲院街客人依原地點，不能當成坡地生意。'
 ]);box.id='relay-pane';box.dataset.state=lock?x.state:'offer';
 if(!lock){opts.push(option('整裝坡地備援店｜'+money(RELAY_SETUP),'現付，留本人 1 小時辦工；完工前不能開店。','relayFit',{site:'high'},!s.due&&s.cash>=RELAY_SETUP&&dutyAllowed(s,RELAY_FIT)));return {lock,opts};}
 if(x.state==='building'){
  opts.push(option('等坡地備援完工',moment(x.at)+'；仍要自己備餐、開攤。','wait',x.at));
 }else{
  box.append(E('p',{className:'state',textContent:'備援累計實收 '+money(x.sales)+'｜維護已付 '+money(x.holdPaid)+'。'+(relayCanServe(s)?'河岸待修，可在這裡開。':'只有原河岸攤待修才啟用；平時在原攤營業。')}));
  if(relayCanServe(s)){
   box.append(E('p',{textContent:'河岸修繕 '+money(s.shop.damage)+' 尚未處理，不會因移到這裡而免除。坡地人流較少、同用普通存貨。'}));
   for(const [k,m] of Object.entries(modes)){
    const w=fit(s,k),need=w&&w.cycle!==s.shifts[k],count=relayQty(s,k,w?.first??s.t);
    const booked=need&&crewRows(s).some(q=>q.cycle===w.cycle&&q.m===k);
    const why=s.open?'已有店在營業。':booked?'已預排河岸的班，先從原排班簿取消。':count?'目前可售 '+count+' 份。':'沒有可用的一般存貨。';
    if(need){
     opts.push(option('自己開坡地'+m.name,why,'relayOpen',{site:'high',m:k},!s.open&&!booked&&count>0&&dutyAllowed(s,w.end-s.t),'primary'));
     opts.push(option('請員工開坡地'+m.name+'｜'+money(m.staff),why+' 原成本照收。','relayHire',{site:'high',m:k},!s.open&&!booked&&count>0&&s.cash>=m.staff));
    }else opts.push(toward(m.start-shiftPrep(s,k),'等到坡地'+m.name+'備餐'));
   }
   opts.push(shortcutTask('去批發市場補貨','market'));
  }
 }
 opts.push(shortcutTask('去河岸看原攤','shop'),option('撤出備援店','花 30 分鐘恢復原有用途。整裝費不退、停止後續備援維護。','relayStrike',{site:'high'},s.open?.site!=='high'&&dutyAllowed(s,RELAY_STRIKE),'destructive'));
 return {lock,opts};
}
