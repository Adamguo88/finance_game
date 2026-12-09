'use strict';
let deliverySavedTown=null,deliveryTrip=false,deliveryDisplay=null;
const deliveryLabels={school:'學校便當單',night:'夜市便當單'};
const tierLabels={rebuild:'補信任小單',standard:'一般合作',priority:'優先合作'};
const deliveryStatus={offered:'可接',accepted:'進行中',fulfilled:'已交齊',missed:'已失約',cancelled:'已取消',unclaimed:'未接'};
const trustLabel=n=>n>=2?'優先合作':n===1?'試單合作':'需重新證明';
function beginDelivery(){
 if(s.orders&&!confirm('重跑會清除這輪的訂單與收支，但不影響原本的遊戲。確定重跑？'))return;
 if(!s.orders)deliverySavedTown={state:s,tile:p.slice(),dir:faceDir,active,auto,lessonId,guideTab,seen:[...guideSeen],firstGuideHint};
 weekResetControl();
 s=newOrderTrial();p=mapSpawn.slice();faceDir='down';rx=mx(p[0]);ry=my(p[1]);active=null;auto=false;
 lessonId=null;guideTab='lesson';guideSeen.clear();firstGuideHint=false;
 redraw();openMenu('delivery');
}
function exitDelivery(){
 if(!s.orders||!deliverySavedTown)return;
 if(!confirm('離開會放棄本輪跑單，但會恢復你原本的進度。確定返回？'))return;
 const old=deliverySavedTown;weekResetControl();
 s=old.state;p=old.tile;faceDir=old.dir;rx=mx(p[0]);ry=my(p[1]);active=old.active;auto=old.auto;
 lessonId=old.lessonId;guideTab=old.guideTab;guideSeen=new Set(old.seen);firstGuideHint=old.firstGuideHint;
 deliverySavedTown=null;redraw();saleMotion();
}
function deliveryArrival(id,chosen,beforeCash,beforeTime){
 const info=s.orders?.items.find(o=>o.id===id);
 if(!info)return;
 const dest=mapSlots[info.site],south=chosen==='detour',y=south?16:9;
 const routePoints=[[17,y],[20,y],[dest.x,dest.y]];
 let last=p,path=[];
 for(const n of routePoints){const sub=route(last,n);if(last.join()!==n.join()&&!sub.length){arrive(info.site);return;}path=path.concat(sub);last=n;}
 closeBox(false);toast('');stopWalk();deliveryTrip=true;walkTo=info.site;
 const delta=s.cash-beforeCash;
 deliveryDisplay={cash:beforeCash,time:beforeTime,route:south?'南橋繞行':'北橋捷徑',
  arrival:'貨已送達｜'+(delta>0?'本趟期間入帳 '+money(delta):'尾款未到，請看委託紀錄')};
 stat();hop(path,info.site);
}
function deliveryCard(order,trust,all=false){
 const conf=ORDER_CLIENTS[order.client];
 const tile=E('article',{className:'deliveryCard'});
 tile.dataset.order=order.id;tile.dataset.state=order.status;
 const state=deliveryStatus[order.status]||order.status;
 tile.append(E('span',{className:'weekEyebrow',textContent:conf.name+' · '+(order.tier?tierLabels[order.tier]:trustLabel(trust))}),
  E('h3',{textContent:deliveryLabels[order.client]+'｜'+state}),
  E('p',{textContent:order.quantity+' 份 × '+money(order.price)+'｜截止 '+moment(order.deadline)}));
 const terms=order.client==='school'?'到貨現結，沒有訂金。':'訂金 '+money(order.deposit)+'，各批驗收後七天付該批尾款。';
 if(all||['offered','accepted'].includes(order.status))tile.append(E('p',{textContent:terms}));
 if(order.status!=='offered'){
  tile.append(E('p',{textContent:'已交 '+order.delivered+'／'+order.quantity+'｜累計收款 '+money(order.paid+order.depositReceived)+(order.depositHeld?'（含須退的訂金 '+money(order.depositHeld)+'）':'')}));
  if(order.receivable)tile.append(E('p',{textContent:'尾款待收 '+money(order.receivable)+'，最早 '+moment(order.receivableAt)+'，不是現金。'}));
  if(order.refund)tile.append(E('p',{textContent:'未交訂金應退 '+money(order.refund)+'。'}));
 }
 return tile;
}
function deliveryOutcome(a,r){
 a.append(E('p',{className:'state',textContent:'三天紀錄已結算｜現金 '+money(r.cash)+'｜未付 '+money(r.due)+'。還可以接回訪單或等待尾款。'}));
 const sum=E('div',{className:'deliveryGrid'});
 for(const o of r.orders){
  const n=r.trust[o.client];sum.append(deliveryCard(o,n,false));
 }
 a.append(sum);
}
function deliveryPanel(a){
 const title='兩單撞期、三天善後';
 if(!s.orders){
  a.append(E('p',{className:'state',textContent:'分開試玩｜起始 28,000・不動原本的進度。'}));
  a.append(E('p',{textContent:'同一天學校與夜市都等便當。紅線不是賺不賺，而是送不送得到、尾款能不能等。第 4 天早上兩位客戶會帶著前三天的結果再來。'}));
  return {title,subtitle:'溪谷小鎮・跑單試玩',opts:[option('開始跑單試玩','先到客戶那邊接單，再回批發市場採買和出貨。','deliveryStart',null,true,'primary')]};
 }
 const p=ordersMark(s);
 if(p.day4)deliveryOutcome(a,p.day4);
 else{
  a.append(E('p',{className:'state',textContent:'第 '+day(s.t)+' 天｜第 4 天 05:00 整理結果。'}));
  a.append(E('p',{className:'deliveryBridge',textContent:'貨運公告：第一天北橋 '+hh(p.closure.from)+'–'+hh(p.closure.until)+' 封閉。徒步拜訪不計時；市場出貨才會走貨運時間。'}));
 }
 const due=p.orders.reduce((n,o)=>n+o.receivable,0),out=E('div',{className:'deliveryGrid'});
 for(const o of p.orders.filter(item=>p.day4?item.tier:!item.tier))out.append(deliveryCard(o,p.trust[o.client],true));
 a.append(out);
 a.append(E('p',{className:'deliveryNote',textContent:'實際可用 '+money(s.cash)+'｜待收尾款 '+money(due)+'｜普通便當 '+deliveryReadyQty()+' 份。'+(p.day4?'新的委託條件依兩位客戶的履約信任調整。':'未接單不扣信任；失約會變成下次的小量試單。')}));
 return {title:p.day4?'三天結算與下次邀約':title,subtitle:'溪谷供貨簿',opts:[
  travel('hall'),travel('shop'),travel('market'),
  option('回地圖繼續這局','不用重跑。','deliveryContinue',null,true,'primary'),
  option('用相同起點重跑','重置這輪訂單與現金。','deliveryStart',null),
  option('返回原本的遊戲','恢復起跑前的自由探索或營運週。','deliveryExit',null)
 ]};
}
function deliveryReadyQty(){
 return s.stock.filter(b=>b.id==='bento'&&b.q==='ready'&&b.exp>s.t).reduce((a,b)=>a+b.n,0);
}
function deliveryPlace(a,site){
 if(!s.orders||!['hall','shop','market'].includes(site))return [];
 const w=ordersMark(s),out=[],offers=ordersInvites(s);
 const intro=E('p',{className:'deliveryPlaceTip',textContent:site==='market'?'貨運台｜交付只使用現有雞腿便當。先看期限、走法和到貨時效。':'供貨委託｜對方本人可以接單、改約或取消。送貨從市場發車。'});
 a.append(intro);
 if(site==='market'){
  const box=E('p',{className:'state',textContent:'可用的雞腿便當 '+deliveryReadyQty()+' 份・現金 '+money(s.cash)+'。市場買貨先扣款，驗收才算完成。'});
  a.append(box);
  for(const n of [6,12]){
   const cost=MEALS.bento.cost*n;
   out.push(option('跑單備貨：進 '+n+' 份雞腿便當','支出 '+money(cost)+'，占用 15 分鐘。','buyMeal',{id:'bento',n},s.cash>=cost&&qty(s)+n<=72&&dutyAllowed(s,15)));
  }
  for(const o of offers.filter(x=>x.status==='accepted')){
   const left=o.quantity-o.delivered-o.inTransit;
   if(left<=0)continue;
   const qtyList=left>6?[left,6]:[left];
   for(const routeId of ['bridge','detour'])for(const n of qtyList){
    const details=ordersQuote(s,o.id,routeId,n);
    const ok=details.ok&&dutyAllowed(s,details.minutes);
    out.push(option('送'+deliveryLabels[o.client].replace('便當單','')+' '+n+' 份｜'+(routeId==='bridge'?'北橋捷徑':'南橋繞行'),
      moment(details.eta)+' 到貨｜'+(details.reason||(!ok?'先完成工作或休息。':o.client==='school'?'到貨現收 '+money(details.gross)+'。':'尾款七天後入帳。')),
      'orderShip',{id:o.id,site,route:routeId,n},ok,ok?'primary':''));
   }
  }
  if(w.orders.some(o=>['missed','cancelled'].includes(o.status))){
    for(const n of [6,12])out.push(option('市場收購 '+n+' 份剩貨｜'+money(490*n),'折價給散客店，20 分鐘，不能挽回該單信任。每日只收一次。','orderSalvage',{site,n},s.orders.salvageDay!==Math.floor(s.t/DAY)&&deliveryReadyQty()>=n&&dutyAllowed(s,20)));
  }
  return out;
 }
 const relevant=w.orders.filter(o=>o.site===site).slice(-2);
 for(const order of relevant){
  a.append(deliveryCard(order,w.trust[order.client]));
  if(order.status==='offered'&&s.t<=order.deadline)out.push(option('接受'+deliveryLabels[order.client],'確認 '+order.quantity+' 份，期限 '+moment(order.deadline)+'。','orderAccept',{id:order.id,site},true,'primary'));
  if(order.status==='accepted'&&s.t<=order.deadline){
   if(!order.negotiated&&!order.delivered&&s.t<order.originalDeadline)out.push(option('和客戶談改到 19:00','每份少收 140，改約後準時交齊也不加信任。','orderNegotiate',{id:order.id,site}));
   if(s.t<order.deadline)out.push(option('取消'+deliveryLabels[order.client],'會減信任；退未履約的訂金，庫存仍在。','orderCancel',{id:order.id,site},true,'destructive'));
   out.push(travel('market'));
  }
 }
 return out;
}
