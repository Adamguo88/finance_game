'use strict';

function supplyCard(a,site){
 if(s.week||!s.marketPulse)return;
 const h=pulseUIHelpers(),o=supplyOrder(s),q=supplyQuote(s,h),last=s.supplier?.last;
 if(!o&&!q&&!last)return;
 const box=E('section',{className:'fleetPanel',id:'supply-board'});
 const note=t=>box.append(E('p',{className:'state',textContent:t}));
 const tools=E('div',{className:'commands'});
 const add=(label,hint,key,id,enabled=true,style='')=>tools.append(btn(option(label,hint,key,key==='wait'?id:{site,id},enabled,style)));
 box.append(E('h3',{textContent:'阿貞的冷藏廚房｜預留一批貨'}));
 if(site!=='market'){
  if(!o)return;
  note('已先付 '+money(o.deposit)+'、尾款 '+money(o.balance)+'。這批'+(o.status==='ready'?'已可領取。':'還不是庫存。'));
  tools.append(btn(shortcutTask('去市場處理預訂','market')));
 }else if(o){
  const state={pending:'等待約定到貨',delayed:'共車未按時到',ready:'市場可取貨'}[o.status];
  note(state+'｜'+o.name+' '+o.n+' 份｜先付 '+money(o.deposit)+'，尾款 '+money(o.balance)+'。');
  note(o.status==='pending'?'約定 '+moment(o.promise)+'；到貨前不算存貨。':'到貨 '+moment(o.ready)+'｜保留至 '+moment(o.keep)+'，逾時扣 '+money(SUPPLY_LOSS)+' 並結案。');
  if(o.status==='pending')add('等到約定交貨','看供應商的實際回報，時間照樣跑。','wait',o.promise);
  if(o.status==='delayed'){
   const cost=MEALS[o.meal].cost*12,tail=cost-o.deposit;
   note('舊車還沒到：可全額退訂金，或現在換同款 12 份。已付貨款可抵，不重付。');
   add('換同款 12 份現貨','總價 '+money(cost)+(tail>0?'｜補 '+money(tail):'｜退差額 '+money(-tail))+'｜15 分鐘領到。','supplySwap',null,s.cash>=tail&&qty(s)+12<=72&&dutyAllowed(s,15),'primary');
   add('等原批貨到','若已過今天餐期，可比較隔天需求再拿。','wait',o.ready);
  }
  if(o.status==='ready'){
   const blocked=s.cash<o.balance?'手上現金還差 '+money(o.balance-s.cash)+'。待入帳的錢尚不能用。':
    qty(s)+o.n>72?'冷藏空間不夠，先售出、換小量或取消。':
    s.t+15>=o.keep?'來不及花 15 分鐘驗收；可取消或等原約結案。':
    !dutyAllowed(s,15)?'現在需要先休息或完成手邊工作。':'';
   add('付尾款並領貨｜'+money(o.balance),blocked||'占 15 分鐘、領回後保存一天；記得留開攤費。','supplyPick',null,!blocked,'primary');
  }
  const full=o.vendorDelay&&o.status!=='pending',ref=o.deposit-(full?0:Math.min(SUPPLY_LOSS,o.deposit));
  add('取消保留｜退 '+money(ref),full?'對方延遲，全額退、不降信用。':'未發生供應商異動，扣保留費。','supplyCancel',null,true);
  tools.append(btn(shortcutTask('回我的攤位','shop')));
 }else if(q){
  note('這輪可預留 '+q.name+' '+q.n+' 份；合作信用 '+q.trust+'／5。先看貨車再決定，也能去原貨架買小量、完全不下單。');
  if(!q.checked)add('免費查出貨單','10 分鐘，先知道共車是否卡在驗貨；不會訂貨。','supplyCheck',null,dutyAllowed(s,10), 'primary');
  else note(q.risky?'出貨單：共車會延到 '+moment(q.late)+'，已過原先要趕的餐期；備用車仍可按原時間到。':'出貨單：共車派送可依原時程。');
  for(const d of supplyOptions(s,h)){
   const staff=modes[d.mode].staff,remain=s.cash-d.gross;
   const claim=d.id==='shared'?'省貨款，但共車可能延遲。':d.trust>=2?'信用達標，保留優先車只先付三分之一。':'保留優先車準時到，合作信用不足需先付全額。';
   add(d.id==='shared'?'共車鎖價｜先付 '+money(d.deposit):'優先車｜先付 '+money(d.deposit),
    claim+' 約 '+moment(d.promised)+'。總額 '+money(d.gross)+'，領貨再付 '+money(d.balance)+
    (remain<0?'；照目前現金，付完整單還差 '+money(-remain)+'。':remain<staff?'；照目前現金，買齊後離員工班費差 '+money(staff-remain)+'。':'。'),
    'supplyReserve',d.id,!d.reason,d.id==='priority'?'primary':'');
  }
 }else if(last&&site==='market'){
  note('上一批：'+last.kind+'｜合作信用 '+(s.supplier?.trust??0)+'／5。公所本期批次可能已用，原貨架仍可進貨。');
 }
 box.append(tools);a.append(box);
}
