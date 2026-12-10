'use strict';
let marketCategory=null, ingredientMode='am', bagTab='items';
const marketIcons={
 breakfast:'M4 10h16v2H4zM7 6h10v4H7zM10 4h4v2h-4z',
 lunch:'M4 6h16v11H4zM6 8v7h6V8zM14 8v3h4V8zM14 13v2h4v-2z',
 dinner:'M4 11h16v2h-2v4H6v-4H4zM9 4h2v5H9zM14 3h2v6h-2z',
 ingredients:'M4 8h16v10H4zM6 10v2h12v-2zM8 14v2h8v-2zM8 5h8v2H8z'
};
function pixelIcon(id){
 const i=E('span',{className:'marketIcon '+id});
 i.setAttribute('aria-hidden','true');
 i.innerHTML='<svg viewBox="0 0 24 22" width="25" height="22" shape-rendering="crispEdges"><path fill="currentColor" fill-rule="evenodd" d="'+marketIcons[id]+'"/></svg>';
 return i;
}
function toggleGroup(cls,aria){
 const g=E('div',{className:cls});
 g.setAttribute('role','group');g.setAttribute('aria-label',aria);
 return g;
}
function marketPanel(a){
 const current=SHOP_CATEGORIES.find(x=>x.id===marketCategory);
 if(!current){
  a.append(E('p',{textContent:'進貨做生意：可買做好的餐點，也可買食材回攤備餐。先選一類。'}));
  const cards=toggleGroup('marketGrid','商品種類');
  for(const x of SHOP_CATEGORIES){
   const b=E('button',{type:'button',className:'marketCard'}), info=E('span',{className:'marketInfo'});
   b.dataset.key='marketCategory';b.dataset.value=x.id;b.onclick=()=>perform('marketCategory',x.id);
   info.append(E('strong',{textContent:x.label}),E('small',{textContent:x.hint}));
   b.append(pixelIcon(x.id),info,E('span',{className:'marketArrow',textContent:'›',ariaHidden:'true'}));cards.append(b);
  }
  a.append(cards,E('p',{className:'marketNote',textContent:'可用現金 '+money(s.cash)+'　·　冰櫃 '+qty(s)+'／72 份（熟食與食材共用）'}));
  return [];
 }
 const crumb=E('div',{className:'marketCrumb'});
 crumb.append(btn(option('‹ 商品分類','','marketCategory','all')),E('strong',{textContent:current.label}));
 a.append(crumb);
 if(current.id!=='ingredients'){
  a.append(E('p',{textContent:'熟食是待售商品。進貨後保存 24 小時，到對應餐期開攤，賣出才會收錢。'}));
  a.append(E('p',{className:'state',textContent:'冰櫃 '+qty(s)+'／72 份（熟食和食材共用）｜進貨 '+PREPARED_BUY_MINUTES+' 分鐘'}));
  const table=weekBandsFor(s,Math.floor(s.t/DAY)),kind=Object.values(MEALS).find(x=>x.group===current.id)?.m;
  const ordinary=s.stock.filter(b=>b.m===kind&&b.exp>s.t&&!b.season&&!MEALS[b.id]?.contract);
  if(ordinary.length)a.append(E('p',{className:'marketNote',textContent:'這餐還有 '+ordinary.reduce((sum,b)=>sum+b.n,0)+' 份一般貨；最早 '+moment(Math.min(...ordinary.map(b=>b.exp)))+' 到期。補貨前先看還剩幾格。'}));
  crewMarket(a,kind,PREPARED_BUY_MINUTES);counterMarketLink(a,kind);seasonShopLink(a,kind);
  const projection=table.find(x=>x.key===kind);
  if(projection)a.append(E('p',{className:'marketNote',textContent:'今日'+projection.name+'整段預估 '+projection.low+'–'+projection.high+' 位，不等於一定賣得完。'}));
  return [...(current.id==='breakfast'?coopBreakfast(a):[]),...Object.entries(MEALS).filter(([,x])=>x.group===current.id&&!x.contract).flatMap(([id,x])=>storeBatches(s).map(n=>{
   const total=x.cost*n,w=modes[x.m];
   const why=!dutyAllowed(s,PREPARED_BUY_MINUTES)?'要先休息':qty(s)+n>72?'冰櫃空間不足':total>s.cash?'現金不足':'';
   return option('進 '+n+' 份 '+x.name+'｜'+money(total),'進價 '+money(x.cost)+'／份，售 '+money(x.price)+'／份；'+w.name+' '+hh(w.start)+'–'+hh(w.end)+'。'+(why?' '+why+'。':''),'buyMeal',{id,n},!why);
  }))];
 }
 const tabs=toggleGroup('helpTabs stockTabs','營業食材種類');
 for(const k of ['am','pm']){
  const b=btn(option(modes[k].name+'食材','','ingredientMode',k));
  b.setAttribute('aria-pressed',String(ingredientMode===k));tabs.append(b);
 }
 a.append(tabs);
 const k=ingredientMode;
 const blocked=!dutyAllowed(s,30);
 crewMarket(a,k,30);counterMarketLink(a,k);seasonShopLink(a,k);
 a.append(E('p',{className:'state',textContent:modes[k].name+'生食材 '+(qty(s,k)-qty(s,k,'ready'))+' 份（優選 '+qty(s,k,'premium')+'）｜冰櫃 '+qty(s)+'／72 份'+(blocked?' · 先休息再進貨。':'')}));
 if(eqCold(s))a.append(E('p',{className:'marketNote',textContent:'自用冰櫃供電中：本次生食材保存期由兩天延長到三天。這是遊戲規則。'}));
 const choices=[];
 for(const q of ['basic','premium'])for(const n of (q==='basic'?[12,24,36]:[12,24])){
   const prem=q==='premium', cost=(prem?premiumCost(k):modes[k].cost)*n;
   const why=blocked?'先休息':qty(s)+n>72?'冰櫃空間不足':cost>s.cash?'現金不足':'';
   choices.push(option('買 '+n+' 份'+modes[k].name+(prem?'優選':'')+'食材','支出 '+money(cost)+'，使用 30 分鐘。'+(prem?'可售 '+money(premiumPrice(k))+'／份，不是每位客人都會加價。':'')+(why?' '+why+'。':''),'stock',{m:k,n,q},!why));
 }
 return choices;
}
function infoCard(title,value,desc){
 const item=E('article',{className:'summaryBox infoCard'});
 item.append(E('span',{textContent:title}),E('b',{textContent:value}),E('small',{textContent:desc}));
 return item;
}
function infoSection(title,items,empty){
 const section=E('section',{className:'bagSection'});
 section.append(E('h3',{textContent:title}));
 if(items.length){const grid=E('div',{className:'bagGrid'});grid.append(...items);section.append(grid);}
 else section.append(E('p',{className:'bagEmpty',textContent:empty}));
 return section;
}
function hoursText(n){
 const h=Math.floor(n/60),m=n%60;
 return (h?h+' 小時':'')+(h&&m?' ':'')+(m?m+' 分鐘':'')+(!n?'0 小時':'');
}
function bagPanel(a){
 const tabs=toggleGroup('helpTabs bagTabs','背包與角色狀態');
 for(const [id,label] of [['items','道具欄'],['status','角色狀態']]){
  const b=btn(option(label,'','bagTab',id));b.setAttribute('aria-pressed',String(bagTab===id));tabs.append(b);
 }
 a.append(tabs);
 if(bagTab==='status'){
  const r=restStatus(s),w=getWorkState(s);
  const mode=w?'麵包坊上班中':selfBusy()?'本人顧攤中':r.required?'需先休息':'可自由行動';
  const detail=w?w.label+'｜下一站：'+nameOf(w.expectedSite):selfBusy()?modes[s.open.m].name+'營業，預計 '+moment(s.open.end)+' 收攤。':r.required?'最早可在 '+moment(r.restUntil)+' 再接工作。':'目前可探索、工作或經營。';
  const here=near();
  const status=[infoCard('目前行程',mode,detail),
    infoCard('位置與時間',here?nameOf(here):'溪谷街區',moment(s.t)+'｜步行不推進時鐘。'),
    infoCard('工作與休息',r.required?'需要休息':hoursText(r.used)+' 已結算','本輪已結算 '+hoursText(r.used)+'。'+(r.required?'暫時不能再接工作。':'以已結算工時算，上限還有 '+hoursText(r.capacityLeft)+'。')+(w?.worked?' 此班尚有 '+hoursText(w.worked)+' 已做、未結算。':'')),
    infoCard('攤位',s.open?(s.open.staff?'員工顧攤':'本人顧攤'):storeOpen(s)?'坡地正式店・未營業':s.shop.damage?'待修':s.shop.leased?'已租・未營業':'尚未租攤',s.open?modes[s.open.m].name+'｜售出 '+s.open.sold+' 份，已收 '+money(s.open.total)+'。':'營業備料可在物品分頁查看。')];
  a.append(infoSection('角色近況',status,''));
  return [];
 }
 return itemGridPanel(a);
}
