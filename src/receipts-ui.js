'use strict';
// UI state only: switching between runs never replays an old notice.
const noticeSeen=new WeakMap();
let noticeSelection=null,noticeState=null,noticeTimer=null,noticeOpening=null;
function clearReceiptBanner(){
 if(noticeTimer!==null)clearTimeout(noticeTimer);
 noticeTimer=null;noticeOpening=null;$('receiptToast').hidden=true;
}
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
 const d=newest.data;
 $('receiptHeadline').textContent=added>1?'有 '+added+' 則新的收攤通知':modes[d.m].name+'攤已收攤';
 $('receiptPreview').textContent='售出 '+d.sold+' 份｜實收 '+money(d.total);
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
   a.append(E('p',{className:'state',textContent:s.receipts.length?'收攤後的明細都在這裡。選一則，查看收入、成本和售出的商品。':'還沒有收攤通知。營業結束後會在這裡保留明細。'}));
   const list=E('div',{className:'receiptList'});
   for(const item of s.receipts){
    const o=item.data,b=E('button',{type:'button',className:'receiptRow'+(item.read?'':' unread')});
    b.dataset.key='noticeRead';b.dataset.value=item.id;b.onclick=()=>readReceipt(item.id);
    const body=E('span'),title=E('strong',{textContent:modes[o.m].name+'攤收攤'+(item.read?'':' · 新')});
    body.append(title,E('small',{textContent:moment(o.at)+'｜售出 '+o.sold+' 份'+(o.staff?'・員工顧攤':'')}));
    b.append(body,E('span',{className:'receiptMoney',textContent:money(o.total)}));list.append(b);
   }
   a.append(list);
   return {title:'小鎮通知',sub:'收攤明細',choices:[]};
 }
 const o=n.data;
 a.append(btn(option('‹ 回通知列表','','noticeBack',null)));
 a.append(E('p',{className:'state',textContent:moment(o.at)+'｜售出 '+o.sold+' 份（熟食 '+o.soldReady+'、優選 '+o.soldPremium+'）'+(o.staff?'｜員工顧攤':'')+(o.why?'｜'+o.why:'')}));
 const sums=E('div',{className:'weekTotals receiptTotals'});
 const metric=(label,amount)=>{
   const tile=E('div',{className:'weekTotal'});
   tile.append(E('small',{textContent:label}),E('strong',{textContent:money(amount)}));return tile;
 };
 sums.append(metric('實收',o.total),metric('已售貨成本',o.cogs),metric('已售毛利',o.total-o.cogs));
 if(o.staff)sums.append(metric('已付員工班費',o.fee));
 a.append(sums,E('p',{className:'receiptNote',textContent:'已售毛利未扣攤租、未售報廢'+(o.staff?'及員工班費':'')+'。查看通知不會重複入帳。'}));
 const sales=Object.entries(o.byMeal).map(([id,count])=>MEALS[id].name+' '+count+' 份');
 if(sales.length)a.append(E('p',{className:'receiptGoods',textContent:'熟食售出：'+sales.join('、')+'。'}));
 return {title:modes[o.m].name+'攤收攤明細',sub:'小鎮通知',choices:[]};
}
