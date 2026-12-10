'use strict';
// UI state only: switching between runs never replays an old notice.
const noticeSeen=new WeakMap();
let noticeSelection=null,noticeState=null,noticeTimer=null,noticeOpening=null;
function clearReceiptBanner(){
 if(noticeTimer!==null)clearTimeout(noticeTimer);
 noticeTimer=null;noticeOpening=null;$('receiptToast').hidden=true;
}
const noticeText=n=>(n.kind==='store'||n.kind==='season')?[n.data.title,n.data.detail]:n.kind==='pair'?[n.data.title,n.data.detail]:n.kind==='goals'?[n.data.title,n.data.detail]:n.kind==='baylet'?[n.data.title,n.data.detail]:n.kind==='relay'?[n.data.title,n.data.detail]:n.kind==='coop'?[n.data.title,n.data.detail]:n.kind==='manager'?[n.data.title,n.data.detail]:n.kind==='auction'?[n.data.title,n.data.detail]:n.kind==='depot'?[n.data.title,n.data.detail]:n.kind==='capacity'?[n.data.title,n.data.detail]:n.kind==='street'?[n.data.title,n.data.detail]:n.kind==='crew'?[n.data.title,n.data.detail]:n.kind==='bridge'?[n.data.title,n.data.detail]:n.kind==='cashweek'?[n.data.title,n.data.detail]:n.kind==='recovery'?['暴雨共修｜'+n.data.kind,n.data.body]:n.kind==='pledge'?['預約簿｜'+n.data.kind,n.data.body]:n.kind==='growth'?['工坊｜'+n.data.kind,n.data.body]:n.kind==='supplier'?['預留貨｜'+n.data.kind,n.data.body]:n.kind==='food-waste'?['未售熟食已報廢',n.data.n+' 份｜先前已付 '+money(n.data.cost)+'，不是再扣款']:n.kind==='market-bulletin'?['商圈'+n.data.kind+'｜'+n.data.title,'可查看人流、備貨與車行條件']:n.kind==='vehicle-due'?['短租車可以驗收','到車行驗車才收款｜'+moment(n.data.grace)+' 前免逾期費']:
 n.kind==='vehicle-paid'?['短租車款已入帳','實收 '+money(n.data.received)+'｜本單淨額 '+money(n.data.net)]:
 [(n.data.store?'正式店｜':n.data.site==='high'?'坡地':'')+modes[n.data.m].name+'攤已收攤','售出 '+n.data.sold+' 份｜實收 '+money(n.data.total)];
function receiptSync(){
 const current=s.receipts;
 if(noticeState!==s){noticeState=s;clearReceiptBanner();}
 const count=current.filter(x=>!x.read).length,tip=$('noticeBtn');
 tip.setAttribute('aria-label',count?'通知，'+count+' 則未讀':'通知');
 $('noticeCount').textContent=String(count);$('noticeCount').hidden=!count;
 const newest=current[0],known=noticeSeen.get(s);
 if(!newest||newest.id===known)return;
 const prior=known?current.findIndex(x=>x.id===known):-1;
 const added=prior>=0?prior:current.length;
 noticeSeen.set(s,newest.id);
 if(newest.read)return;
 clearReceiptBanner();
 noticeOpening=newest.id;
 const [title,detail]=noticeText(newest);
 $('receiptHeadline').textContent=added>1?'有 '+added+' 則新通知':title;
 $('receiptPreview').textContent=detail;
 $('receiptToast').hidden=false;
 noticeTimer=setTimeout(clearReceiptBanner,6000);
}
function readReceipt(id){
 const n=s.receipts.find(x=>x.id===id);
 if(!n)return;
 n.read=true;noticeSelection=n.id;
 clearReceiptBanner();receiptSync();renderPanel(true);
 $('action').querySelector('[data-key=noticeBack]')?.focus({preventScroll:true});
}
function openReceiptBanner(){
 const id=noticeOpening;
 if(!id)return;
 openMenu('notices');readReceipt(id);
}
function receiptsPanel(a){
 const n=s.receipts.find(x=>x.id===noticeSelection);
 if(!n){
   a.append(E('p',{className:'state',textContent:s.receipts.length?'收攤、驗車和實際收款的紀錄都在這裡。':'還沒有收攤通知。營業與短租的明細會保留在這裡。'}));
   const list=E('div',{className:'receiptList'});
   for(const item of s.receipts){
    const o=item.data,b=E('button',{type:'button',className:'receiptRow'+(item.read?'':' unread')});
    b.dataset.key='noticeRead';b.dataset.value=item.id;b.onclick=()=>readReceipt(item.id);
    const [heading,detail]=noticeText(item),body=E('span');
    const title=E('strong',{textContent:(item.kind?heading:(o.store?'正式店｜':o.site==='high'?'坡地':'')+modes[o.m].name+'攤收攤')+(item.read?'':' · 新')});
    body.append(title,E('small',{textContent:moment(o.at)+'｜'+(item.kind?detail:'售出 '+o.sold+' 份'+(o.staff?'・員工顧攤':''))}));
    b.append(body,E('span',{className:'receiptMoney',textContent:item.kind==='season'?'限定菜':item.kind==='store'?'正式店':item.kind==='pair'?'共車':item.kind==='goals'?'目標':item.kind==='baylet'?'暫讓':item.kind==='relay'?'備援':item.kind==='coop'?'合作':item.kind==='manager'?'店長':item.kind==='auction'?'標售':item.kind==='depot'?'備件':item.kind==='capacity'?'檔期':item.kind==='street'?'街區':item.kind==='crew'?'排班':item.kind==='bridge'?'還款':item.kind==='cashweek'?'帳期':item.kind==='recovery'?'共修':item.kind==='pledge'?'預約':item.kind==='growth'?'工坊':item.kind==='supplier'?'備貨':item.kind==='food-waste'?money(o.cost):item.kind==='market-bulletin'?'商情':item.kind==='vehicle-due'?'待驗':money(item.kind==='vehicle-paid'?o.received:o.total)}));list.append(b);
   }
   a.append(list);
   return {title:'小鎮通知',sub:'營業與財務明細',choices:[]};
 }
 const o=n.data;
 a.append(btn(option('‹ 回通知列表','','noticeBack',null)));
 if(n.kind==='season'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'批發市場｜限定菜',choices:[!storeOpen(s)?shortcutTask('去批發市場','market'):o.site==='high'?shortcutTask('去坡地正式店','high'):seasonMarket('去限定菜櫃台')]};
 }
 if(n.kind==='store'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'坡地正式店',choices:[shortcutTask('去坡地','high')]};
 }
 if(n.kind==='pair'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'市場共車',choices:[o.route==='stall'?shortcutTask('去目前攤位',relaySite(s)):shortcutTask('去共車簿','market',{arrival:'pair'})]};
 }
 if(n.kind==='goals'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'兩週經營目標',choices:[shortcutTask('去兩週目標簿','hall',{arrival:'goals'})]};
 }
 if(n.kind==='baylet'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'工位暫讓與現金',choices:[shortcutTask('去工位暫讓簿','garage',{arrival:'baylet'})]};
 }
 if(n.kind==='relay'){
  const v=o.site??'high';a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'小鎮備援',choices:[shortcutTask('去 '+nameOf(v),v)]};
 }
 if(n.kind==='coop'){
  const at=o.site??'garage';a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'小鎮合作',choices:[shortcutTask('前往 '+nameOf(at),at,{arrival:at==='garage'?'manager':coopPending(s)&&COOP_DEALS[coopPending(s).branch].site===at?'coop':undefined,market:at==='market'&&s.coop?.branch==='market'?'breakfast':undefined})]};
 }
 if(n.kind==='manager'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'工坊店長簿',choices:[shortcutTask('去店長簿','garage',{arrival:'manager'})]};
 }
 if(n.kind==='auction'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'店面標售通知',choices:[shortcutTask(o.target==='hall'?'去公所看標書':'到'+nameOf(o.target),o.target,{arrival:o.target==='hall'?'auction':undefined})]};
 }
 if(n.kind==='depot'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'備件與倉屋通知',choices:[shortcutTask(o.target==='garage'?'到工坊看備件簿':'去 '+nameOf(o.target),o.target,{arrival:o.target==='garage'?'depot':undefined})]};
 }
 if(n.kind==='capacity'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'工坊檔期通知',choices:[shortcutTask('去工坊看檔期','garage',{arrival:'capacity'})]};
 }
 if(n.kind==='street'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  return {title:o.title,sub:'戲院街公告',choices:[shortcutTask(o.target==='hall'?'到公所看合作':'去場地',o.target,{arrival:o.target==='hall'?'street':undefined})]};
 }
 if(n.kind==='crew'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}),E('p',{textContent:o.detail}));
  const food=PLAN_FOOD[o.market];
  return {title:o.title,sub:'小鎮排班通知',choices:[shortcutTask(o.target==='market'?'到市場看本餐備貨':'看排班簿',o.target,food?{market:food.market,ingredient:food.raw}:{arrival:'crew'})]};
 }
 if(n.kind==='bridge'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}));
  a.append(E('p',{textContent:o.detail}));
  return {title:o.title,sub:'公所週轉借據',choices:[shortcutTask('到公所看借據','hall'),option('看七天現金表','只查看。','cwOpen')]};
 }
 if(n.kind==='cashweek'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title}));
  a.append(E('p',{textContent:o.detail}));
  return {title:o.title,sub:'帳期與租金通知',choices:[option('看七天現金表','只查看帳期。','cwOpen')]};
 }
 if(n.kind==='recovery'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.kind}));
  a.append(E('p',{textContent:o.body}));
  return {title:'暴雨共修通知',sub:'修繕、臨住與原有理賠',choices:[shortcutTask('到公所查看共修','hall',{arrival:'recovery'})]};
 }
 if(n.kind==='pledge'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.kind}));
  a.append(E('p',{textContent:o.body}));
  return {title:'客戶驗收通知',sub:'本人見證與收款',choices:[shortcutTask('去客戶預約簿','garage',{arrival:'pledge'})]};
 }
 if(n.kind==='growth'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.kind}));
  a.append(E('p',{textContent:o.body}));
  return {title:'工坊通知',sub:'整備、驗收與回款',choices:[shortcutTask('去工坊查看','garage',{arrival:'growth'})]};
 }
 if(n.kind==='supplier'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.kind+'｜'+o.meal}));
  a.append(E('p',{textContent:o.body}));
  return {title:'市場預留貨',sub:'小鎮通知',choices:[shortcutTask('去市場查看目前訂單','market')]};
 }
 if(n.kind==='food-waste'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.n+' 份熟食已報廢，這批剩貨原本花了 '+money(o.cost)+'。'}));
  a.append(E('p',{textContent:'這筆款項在進貨時已付，報廢不會再扣第二次。收攤單的「已售貨成本」只看賣出去的量，算這次經營結果時也要算剩貨。'}));
  return {title:'剩貨報廢',sub:'小鎮通知',choices:[shortcutTask('看攤位與剩餘庫存',relaySite(s))]};
 }
 if(n.kind==='market-bulletin'){
  a.append(E('p',{className:'state',textContent:o.kind+'｜'+o.title+'｜'+moment(o.starts)}));
  a.append(E('p',{textContent:o.pitch+'。看目前公所公告以確認是否已結束；查看通知不會代你付款。'}));
  return {title:o.title,sub:'小鎮商圈公告',choices:[shortcutTask('去公所查目前商情','hall'),shortcutTask('去市場看備貨','market'),shortcutTask('去車行看新案','dealer')]};
 }
 if(n.kind==='vehicle-due'){
  const active=fleetBusy(s)?.serial===o.serial;
  a.append(E('p',{className:'state',textContent:o.title+'｜'+(active?'這筆還沒收錢。':'這筆車輛已領回，這是舊提醒。')}));
  if(active)a.append(E('p',{textContent:'先到車行驗車，需 45 分鐘。'+moment(o.grace)+' 前驗畢免逾期費；'+moment(o.autoAt)+' 車行代收，扣 '+money(FLEET_AGENT_FEE)+'。'}));
  return {title:'短租車可以驗收',sub:'小鎮通知',choices:active?[shortcutTask('去車行驗車','dealer')]:[]};
 }
 if(n.kind==='vehicle-paid'){
  a.append(E('p',{className:'state',textContent:moment(o.at)+'｜'+o.title+'｜'+(o.by==='agent'?'車行代收':'本人驗收')}));
  const sums=E('div',{className:'weekTotals receiptTotals'});
  for(const [label,amount] of [['約定租金',o.gross],['收車扣費',o.fee],['實際入帳',o.received],['交車預付',o.upfront],['本單淨額',o.net]]){
   const tile=E('div',{className:'weekTotal'});
   tile.append(E('small',{textContent:label}),E('strong',{textContent:money(amount)}));sums.append(tile);
  }
  a.append(sums,E('p',{className:'receiptNote',textContent:'本單淨額未扣前次購車及未來保養。重看不會再次入帳。'}));
  return {title:'短租車已結算',sub:'小鎮通知',choices:[]};
 }
 a.append(E('p',{className:'state',textContent:moment(o.at)+'｜售出 '+o.sold+' 份（熟食 '+o.soldReady+'、優選 '+o.soldPremium+'）'+(o.staff?'｜員工顧攤':'')+(o.why?'｜'+o.why:'')}));
 const sums=E('div',{className:'weekTotals receiptTotals'});
 const metric=(label,amount)=>{
   const tile=E('div',{className:'weekTotal'});
   tile.append(E('small',{textContent:label}),E('strong',{textContent:money(amount)}));return tile;
 };
 sums.append(metric('實收',o.total),metric('已售貨成本',o.cogs),metric('已售毛利',o.total-o.cogs));
 if(o.staff)sums.append(metric('已付員工班費',o.fee));
 if(o.store)sums.append(metric('其中室內服務',o.store.seats*STORE_COVER));
 if(o.street)sums.append(metric('原價合計',o.street.gross),metric('已扣聯營分成',o.street.fee));
 a.append(sums,E('p',{className:'receiptNote',textContent:'已售毛利未扣攤租、未售報廢'+(o.staff?'及員工班費':'')+'。查看通知不會重複入帳。'}));
 const sales=Object.entries(o.byMeal).map(([id,count])=>MEALS[id].name+' '+count+' 份');
 if(o.counter){
  const x=o.counter;
  a.append(E('p',{className:'receiptGoods',textContent:'配菜：平價售 '+x.quick+' 份（其中 '+x.switched+' 份是客人改點），招牌售 '+x.signature+' 份，'+x.missed+' 位沒買。為本班配菜簿另付貨款 '+money(x.spent)+'；已付舊貨不算新增支出。'}));
 }
 if(o.season){
  const q=o.season;
  a.append(E('p',{className:'receiptGoods',textContent:'限定菜：進 '+q.bought+' 份，實售 '+q.sold+'、報廢 '+q.discarded+'；實收 '+money(q.revenue)+'，整批貨款 '+money(q.cash)+'，差額 '+money(q.margin)+'（未扣班費與固定費）。'}));
 }
 if(sales.length)a.append(E('p',{className:'receiptGoods',textContent:'熟食售出：'+sales.join('、')+'。'}));
 return {title:(o.store?'正式店｜':o.site==='high'?'坡地':'')+modes[o.m].name+'攤收攤明細',sub:'小鎮通知',choices:o.store?[shortcutTask('去坡地正式店','high')]:[]};
}
