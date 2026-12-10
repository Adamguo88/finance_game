'use strict';
let garageFocus='a';
const carTrailNames={inspection:'檢測費',purchase:'買車與過戶',repair:'修繕費',sale:'轉售入帳',abort:'放棄買車'};
const carScenes={a:{paint:'#599a8f',edge:'#2b6964',highlight:'#87b6a9'},b:{paint:'#d2ab72',edge:'#9a6e47',highlight:'#ecd1a1'}};
function sideCar(id){
 const c=carScenes[id]||carScenes.a,b=id==='b';
 return '<svg viewBox="0 0 300 128" aria-hidden="true" class="carArt" shape-rendering="crispEdges">'+
  '<path d="M14 108h275v6H14zm45 9h203v3H59z" fill="#222e28" opacity=".6"/>'+
  '<path d="'+(b?'M25 91V63h19l20-25h125l32 22h31l29 13v27H18V92z':'M28 86V62h18l25-24h86l32 10 20 17h43l23 12v26H21V90z')+'" fill="'+c.edge+'"/>'+
  '<path d="'+(b?'M30 88V68h19l21-24h116l33 22h35l22 11v15H28z':'M33 85V67h17l27-25h79l29 11 19 19h47l18 9v11H31z')+'" fill="'+c.paint+'"/>'+
  '<path d="'+(b?'M66 49h52v18H54zm60 0h58l29 18h-87z':'M76 48h39v19H57zm46 0h36l25 10 10 9h-71z')+'" fill="#273e45"/>'+
  '<path d="M66 57h27v3H66zm71 0h19v3h-19z" fill="#557477"/>'+
  '<path d="M36 75h224v4H36zm77-4h10v3h-10zm45 0h10v3h-10z" fill="'+c.highlight+'"/>'+
  '<path d="M35 87h226v5H35z" fill="'+c.edge+'"/><path d="M24 77h10v10H24" fill="#ad5346"/><path d="M259 75h14v7h-14" fill="#fff0a2"/>'+
  '<path d="M52 102V89l7-7h18l8 8v15l-8 8H61zM218 102V89l7-7h18l8 8v15l-8 8h-16z" fill="#263235"/>'+
  '<path d="M60 93h17v12H60zm166 0h17v12h-17z" fill="#91a2a0"/><path d="M65 96h7v6h-7zm166 0h7v6h-7z" fill="#4f6767"/>'+
  '<path d="M23 94h24v4H23zm231 0h14v4h-14z" fill="#b5b8a4"/>'+
  '</svg>';
}
function mapCarMarker(s){
 if(!s.carsTrial?.owned||s.carsTrial.owned.sold||s.fleet?.active)return '';
 const x=mx(22)+6,y=my(5)+5;
 return '<g data-owned-car="true" transform="translate('+x+' '+y+')"><path d="M-4 9h39v4H-4z" fill="#4c52404f"/><path d="M0 0h22l7 6h6v8H0z" fill="#3b5754"/><path d="M3 3h18l7 5H3z" fill="#8eafa9"/><path d="M4 12h6v4H4zm22 0h6v4h-6z" fill="#303a36"/></g>';
}
function carLabel(id){return (CAR_POINTS.find(x=>x.id===id)?.label)||id;}
function carLast(view,kind){return view.history.filter(x=>x.kind===kind).at(-1);}
function carCosts(view){return view.history.filter(x=>['inspection','purchase','repair'].includes(x.kind)).reduce((n,x)=>n+x.amount,0);}
function garageFeedback(key,was,now){
 const recent=s.log[0]?.s;
 if(key==='carFocus'||key==='carCase')return;
 if(key==='carRecords')msg='保養紀錄已放到線索欄。';
 else if(key==='carDrive')msg='試駕觀察已放到線索欄。症狀不等於診斷。';
 else if(key==='carInspect')msg='已記下現場觀察。';
 else if(key.startsWith('carRent'))msg=recent||'已更新租車安排。';
 else if(key==='carNegotiate'||key==='carBuy'||key==='carCheck'||key==='carRepair'||key==='carSale'||key==='carQuote'||key==='carAbort')msg=recent||'已更新這筆交易。';
}
function garageNote(tag,story){
 const x=E('article',{className:'garageProof'});
 x.append(E('strong',{textContent:tag}),E('p',{textContent:story}));
 return x;
}
function evidenceList(a,c){
 const data=E('div',{className:'garageEvidence'});
 data.append(garageNote('賣家說法（不是鑑定）',c.ad));
 for(const pt of CAR_POINTS){
  if(c.points[pt.id])data.append(garageNote('現場・'+pt.label,c.points[pt.id]));
 }
 if(c.records)data.append(garageNote('保養紀錄',c.records));
 if(c.drive)data.append(garageNote('試駕觀察',c.drive));
 for(const x of Object.values(c.checks))if(x.result)data.append(garageNote('第三方・'+x.label,x.result));
 a.append(data);
}
function carCard(c,active){
 const b=E('button',{type:'button',className:'garageChoice'});
 b.setAttribute('aria-pressed',String(c.id===active));b.dataset.key='carFocus';b.dataset.value=c.id;
 const mini=E('span',{className:'garageChoiceSprite'});mini.innerHTML=sideCar(c.id);
 const text=E('span');text.append(E('strong',{textContent:c.name}),E('small',{textContent:c.mileage+'｜'+money(c.offer)}));
 b.append(mini,text);b.onclick=()=>perform('carFocus',c.id);return b;
}
function garageFacts(c){
 const box=E('section',{className:'garageStage'});
 const pic=E('div',{className:'garageBackdrop '+c.id});pic.innerHTML=sideCar(c.id);
 pic.append(E('span',{className:'garageSign',textContent:'溪谷車庫 · '+c.name}),E('span',{className:'garagePrice',textContent:'車價 '+money(c.offer)}));
 const marks=E('div',{className:'garageHotspots'});
 marks.setAttribute('role','group');marks.setAttribute('aria-label','目視檢查部位');
 for(const {id,label} of CAR_POINTS){
  const known=!!c.points[id];
  const b=btn(option(label,known?'已查看':'10 分鐘','carInspect',{site:'dealer',id:c.id,part:id},!known));
  b.setAttribute('aria-pressed',String(known));
  const dot=E('span',{textContent:known?'✓':'＋',className:'garageSpot'});dot.setAttribute('aria-hidden','true');b.prepend(dot);
  marks.append(b);
 }
 box.append(pic,marks);return box;
}
function carLedger(a){
 const v=s.carsTrial?carView(s):null;
 if(!v)return;
 const note=E('p',{className:'state'});
 const sale=carLast(v,'sale');
 if(v.owned)note.textContent='持有 '+v.owned.name+'｜車輛成本合計 '+money(carCosts(v))+'。'+(v.owned.saleAt?'待交車 '+moment(v.owned.saleAt)+'，寄售估價不是現金。':'車輛不是現金。');
 else if(sale)note.textContent='車輛已售｜實收 '+money(sale.amount)+'｜交易淨額 '+garageNet(sale.amount-carCosts(v))+'（含檢測、過戶及修繕）。';
 else if(v.closed)note.textContent='這輪未買車｜已花檢測費 '+money(carCosts(v))+'，沒有車款支出。';
 else return;
 a.append(note);
}
const garageNet=n=>(n>0?'+':'')+money(n);
function carPlace(a,site){
 if(s.week){
  a.append(E('p',{className:'state',textContent:'中古車試玩在自由探索開放。先返回原本的小鎮，避免影響營運週或供貨試玩的起點。'}));
  return [];
 }
 const v=carView(s),c=v.cars.find(x=>x.id===garageFocus)||v.cars[0],owned=v.owned;
 if(v.closed){
  const sale=carLast(v,'sale');
  carLedger(a);
  a.append(E('p',{textContent:sale?'交易已結案，可繼續小鎮生活。寄售報價不是保證每次套利。':'不買也是一個結果。你保留了本金，不需要買車才能做其他事。'}));
  return [];
 }
 if(owned){
  if(owned.id!==garageFocus)garageFocus=owned.id;
  const away=s.haul?.carUntil>s.t,awayNote=away?'自用車正在送貨，'+moment(s.haul.carUntil)+' 才回來。':'';
  const buyer=v.cars.find(x=>x.id===owned.id);
  carLedger(a);
  const art=E('div',{className:'garageBackdrop '+owned.id});art.innerHTML=sideCar(owned.id);
  art.append(E('span',{className:'garageSign',textContent:'已過戶・'+owned.name}));a.append(art);
  if(owned.saleAt){
   a.append(E('p',{className:'state',textContent:'已接受寄售 '+money(owned.saleQuote)+'，預計 '+moment(owned.saleAt)+' 交車入帳。'}));
   return owned.saleAt>s.t?[option('等到轉售交車','時鐘推進；有暴雨等事件會先停。','wait',owned.saleAt,true,'primary')]:[];
  }
  fleetPanel(a,site);
  if(fleetBusy(s))return [];
  if(away)a.append(E('p',{className:'state',textContent:awayNote}));
  if(site==='garage'){
   a.append(E('p',{textContent:'先檢測再決定要不要修。這輪車況不是只看一個分數。完成適用耗損整備後，自主管理的房東可以自己載料點交。'}));
   const what=(owned.repairOptions||[]).map(x=>option(x.label+'｜'+money(x.fee),'使用 '+x.minutes+' 分鐘；修繕有紀錄，不會抹掉原車狀態。','carRepair',{site,kind:x.id},!away&&s.cash>=x.fee&&dutyAllowed(s,x.minutes),'primary'));
   for(const [kind,cost] of Object.entries(buyer.checks)){
    if(!cost.result)what.push(option(cost.label+'｜'+money(cost.fee),'費用 '+money(cost.fee)+'，使用 '+cost.minutes+' 分鐘。','carCheck',{site,id:buyer.id,kind},!away&&s.cash>=cost.fee&&dutyAllowed(s,cost.minutes)));
   }
   evidenceList(a,buyer);return [...what,travel('dealer')];
  }
  a.append(E('p',{textContent:'寄售將揭露目前已知的狀況。可以保留自用、去檢測／整備，或取得買方估價。自用車整備後可為房東點交省時間和費用；不用買車也能請師傅做。'}));
  const log=E('div',{className:'garageEvidence'});
  for(const line of owned.disclosure)log.append(garageNote('揭露項目',line));
  a.append(log);
  if(fleetWear(s))a.append(E('p',{className:'state',textContent:'未做短租例行保養：目前寄售價會扣里程折讓 '+money(fleetDeduction(s))+'。'}));
  if(owned.saleQuote==null)return [option('請買方估價','30 分鐘。估價不收費，不是收入；不需要接受。','carQuote',{site},!away&&dutyAllowed(s,30),'primary'),travel('garage')];
  a.append(E('p',{className:'state',textContent:'目前寄售報價 '+money(owned.saleQuote)+'｜若成交，交易淨額 '+garageNet(owned.saleQuote-carCosts(v))+'。沒有先入帳。'}));
  return [option('同意寄售｜'+money(owned.saleQuote),away?awayNote:'兩個遊戲日後交車，交車才收款。','carSale',{site},!away,'primary'),travel('garage')];
 }
 if(site==='garage'){
  a.append(E('p',{className:'state',textContent:'獨立檢測所｜付費只取得所選項目的報告，不等於全車保證。'}));
  const row=E('div',{className:'garageChoiceRow'});
  for(const one of v.cars)row.append(carCard(one,c.id));
  a.append(row);
  evidenceList(a,c);
  const choices=Object.entries(c.checks).map(([kind,x])=>option(x.label+'｜'+money(x.fee),x.result?'已出報告。':'使用 '+x.minutes+' 分鐘；不含另一類檢查。','carCheck',{site,id:c.id,kind},!x.result&&s.cash>=x.fee&&dutyAllowed(s,x.minutes),'primary'));
  return [...choices,travel('dealer')];
 }
 const row=E('div',{className:'garageChoiceRow'});
 for(const one of v.cars)row.append(carCard(one,c.id));
 a.append(E('p',{textContent:'兩台車開價不同。你可以只查在意的疑點，或不買，把錢留給其他用處。'}),row,garageFacts(c));
 if(!v.caseLocked){
  const select=E('div',{className:'helpTabs garageCases'});select.setAttribute('aria-label','車行情境');
  for(const x of v.cases){
   const b=btn(option(x.name,'','carCase',{site,id:x.id}));
   b.setAttribute('aria-pressed',String(x.id===v.caseId));b.title=x.description;select.append(b);
  }
  a.append(select,E('p',{className:'garageNote',textContent:'在第一次查車前可以切換情境，之後不會重新抽車。'}));
 }
 evidenceList(a,c);
 const cards=[];
 cards.push(option('查保養紀錄','10 分鐘。交叉檢查賣家的說法。','carRecords',{site,id:c.id},!c.records&&dutyAllowed(s,10)));
 cards.push(option('安排試駕','25 分鐘。只描述症狀，不直接判定成因。','carDrive',{site,id:c.id},!c.drive&&dutyAllowed(s,25)));
 cards.push(travel('garage'));
 cards.push(option('用現有線索議價',c.negotiated?(c.discount?'已降 '+money(c.discount)+'。':'這輪沒有讓價。'):c.hasEvidence?'已掌握可以拿來談的線索。每台限一次。':'手上還沒有足夠線索，直接談可能白費一次。','carNegotiate',{site,id:c.id},!c.negotiated));
 const all=c.offer+v.fees.transfer;
 cards.push(option('買下 '+c.name+'｜'+money(all),'含過戶 '+money(v.fees.transfer)+'；尚未確認的車況不會自動變好。','carBuy',{site,id:c.id},s.cash>=all,'primary'));
 cards.push(option('兩台都不買','已付檢查費不退，繼續玩小鎮。','carAbort',{site},true,'destructive'));
 return cards;
}
