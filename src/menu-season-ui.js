'use strict';
let seasonDesk=false;
const seasonUIH=()=>({DAY,modes,MEALS,qty,dutyAllowed});
const seasonMarket=label=>shortcutTask(label,'market',{arrival:'season'});
function seasonOpenPanel(a){
 const h=seasonUIH(),o=seasonView(s,h);
 if(!o)return [];
 const p=o.pick,quiet=o.pref===1,base=modes[o.m],cap=quiet?2*(1+Math.ceil((base.end-base.start)/30)):o.pref===2?32:null,ready=s.t>=o.from&&s.t<o.cut+1;
 const demand=quiet?'每半小時最多 2 位點限定菜。':o.pref===2?'最後 90 分鐘才有客人點限定菜。':'很多人願意點限定菜，開得早才有機會售完一箱。';
 const card=workShopCard(a,o.meal.name+'｜限定菜',[
  moment(o.cut)+'・'+base.name+'班，只能在坡地正式店賣。',
  o.pattern.name+'：'+demand+(cap?'全班最多約 '+cap+' 份。':''),
  '每份標價 '+money(o.meal.price)+'。預付 '+money(o.meal.cost)+'／份；現買 '+money(o.meal.cost+o.pattern.add)+'／份。'
 ]);
 card.id='season-board';card.classList.add('seasonBoard');card.dataset.cycle=String(o.cycle);card.dataset.meal=o.m;card.dataset.pattern=String(o.pref);
 card.dataset.state=p?.state??(s.t<o.announce?'forecast':ready?'pickup':s.t<o.base?'offered':'day');
 card.dataset.sold=String(p?.sold??0);card.dataset.paid=String(p?.cash??0);card.dataset.revenue=String(p?.revenue??0);
 const shop=s.store,kind=shop.change?.at<=o.cut?shop.change.concept:shop.concept;
 const host=STORE_CONCEPT[kind];
 if(!host.meals.includes(o.m))card.append(E('p',{className:'state',textContent:'這餐不是'+host.label+'主打。即使是旺場，也少了主打客流和座位加價。'}));
 const pay=(key,n)=>seasonQuote(s,key,{site:'market',cycle:o.cycle,n},h);
 const options=[];const wait=(txt,t)=>option(txt,'只走遊戲時間，現金依原有帳款照算，不代點收、不代開店。','wait',t);
 if(!p){
  const q=pay('menuBook',SEASON_CASE),threshold=Math.ceil(q.cost/o.meal.price);
  options.push(option('預付整箱 36 份｜'+money(q.cost),'至少賣 '+threshold+' 份才回得了整箱貨款（未計座位費、班費或維護）。'+(q.why?' '+q.why:''),'menuBook',{site:'market',cycle:o.cycle},!q.why,'primary'));
  if(s.t<o.announce)options.push(wait('等到開放預付',o.announce));
 }
 if(p?.state==='waiting'){
  const q=pay('menuPick',SEASON_CASE);
  card.append(E('p',{className:'state',textContent:'已付 '+money(p.cash)+'，尚未入庫。'+hh(o.cut)+' 前完成取貨，需冰櫃 36 格。'}));
  options.push(option('領已付整箱｜不再扣款','到手才上背包。'+(q.why?' '+q.why:''),'menuPick',{site:'market',cycle:o.cycle},!q.why,'primary'));
 }
 if(!p||p.mode==='spot'&&p.state==='picked'){
  const remaining=o.pattern.spot-(p?.bought??0);
  if(remaining>0)card.append(E('p',{className:'marketNote',textContent:'現貨最多還能買 '+remaining+' 份，'+hh(o.spotCut)+' 前完成。可分量。'}));
  for(const n of SEASON_STEPS.filter(x=>x<=remaining)){
   const q=pay('menuSpot',n);
   options.push(option('現買 '+n+' 份｜'+money(q.cost),'現在付現。'+(q.why?' '+q.why:''),'menuSpot',{site:'market',cycle:o.cycle,n},!q.why));
  }
 }
 if((!p||p.state==='waiting')&&s.t<o.from)options.push(wait('等到市場出貨',o.from));
 if(p&&p.state!=='waiting')card.append(E('p',{className:'state',textContent:
  p.state==='picked'?'已領 '+p.bought+' 份，已付 '+money(p.cash)+'。去坡地本餐期開班。':
  p.state==='missed'?'已錯過，先前付 '+money(p.cash)+' 沒收，沒有第二次扣款。':
  '本檔已結算：實售 '+p.sold+' 份，實收 '+money(p.revenue)+'，總貨款 '+money(p.cash)+'。'}));
 const goStore=shortcutTask('去坡地正式店｜開對應餐班','high');
 if(p?.state==='picked')goStore.style='primary';
 workshopJobActions(card,[...(p?.state==='picked'?[goStore,...options]:[...options,goStore]),option('‹ 回批發市場分類','','menuBack')]);
 const detail=E('details',{className:'summaryBox'});
 detail.append(E('summary',{textContent:'看客流、截止時間與報廢規則'}),E('p',{textContent:'黃美珠：「'+o.pattern.reason+'」'}));
 detail.append(E('p',{textContent:'預付要在 '+moment(o.base)+' 前完成。點收從 '+hh(o.from)+' 起，預付最晚 '+hh(o.cut)+'，現買最晚 '+hh(o.spotCut)+'。每次本人 15 分鐘。'}),
 E('p',{textContent:'只選一種進法。未領整箱不退、剩貨收攤報廢，沒開班則在餐期結束後報廢。店型、天氣與開班時間會影響實際人數。買限定與普通貨會共用客流、冰櫃與同一餐班；想吃限定菜的先拿限定菜，其餘買普通餐。'}));
 a.append(detail);
 return [];
}
function seasonShopLink(a,m){
 const o=seasonView(s,seasonUIH());
 if(!o||o.m!==m||s.t<o.announce||s.t>o.spotCut)return;
 const status=o.pick?.state==='waiting'?'整箱已付，還未取貨':o.meal.name+'｜'+o.pattern.name;
 const box=workShopCard(a,'這餐有市場限定菜',[status+'。普通商品照常。']);
 workshopJobActions(box,[option('看這餐限定菜','到同一個市場櫃台比較進貨方案，不會付錢。','menuOpen')]);
}
