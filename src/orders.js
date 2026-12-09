'use strict';

const ORDER_ROUTES=Object.freeze({bridge:{name:'北橋捷徑',minutes:45},detour:{name:'南橋繞行',minutes:80}});
const ORDER_CLIENTS=Object.freeze({
 school:{name:'學校總務・林雅雯',site:'hall',quantity:12,price:1080,deposit:0,deadline:645},
 night:{name:'夜市攤主・陳志宏',site:'shop',quantity:12,price:1240,deposit:3600,deadline:675}
});
const ORDER_BRIDGE={from:555,until:720};
const ORDER_DAY=1440, ORDER_WEEK=7*ORDER_DAY, ORDER_DAY4=3*ORDER_DAY+300;
const ORDER_DISCOUNT=140;
function orderNew(id,client,offer){
 const {site,quantity,price,deposit,deadline}=offer;
 return {id,client,site,quantity,price,deposit,deadline,originalDeadline:deadline,
  status:'offered',acceptedAt:null,delivered:0,inTransit:0,transitId:null,negotiated:false,depositHeld:0,
  depositReceived:0,depositApplied:0,refund:0,paid:0,receivableAt:null,receivable:0,invoices:[]};
}
function orderDeadline(s,o,h){
 h.event(s,'order-expire:'+o.id+':'+o.deadline,o.deadline+1,'order-expire',{orderId:o.id,deadline:o.deadline});
}
function startOrders(s){
 s.cash=28000;
 s.orders={items:Object.entries(ORDER_CLIENTS).map(([id,c])=>orderNew(id,id,c)),trust:{school:1,night:1},day4:null,serial:0,salvageDay:-1};
 for(const o of s.orders.items)s.agenda.push({id:'order-expire:'+o.id+':'+o.deadline,at:o.deadline+1,k:'order-expire',orderId:o.id,deadline:o.deadline});
 s.agenda.push({id:'order-day4',at:ORDER_DAY4,k:'orderReport'});
 s.log=[{t:s.t,k:'news',s:'兩家客人都在等便當。先到委託人處接單，市場採買後才能送貨。上午貨運橋將封閉。'}];
 return s;
}
function ordersInvites(s){
 return s.orders?.items.filter(o=>['offered','accepted'].includes(o.status)&&s.t<=o.deadline)||[];
}
const orderCopy=o=>({...o,invoices:o.invoices.map(x=>({...x}))});
function ordersMark(s){
 if(!s.orders)return null;
 return {at:s.t,day4At:ORDER_DAY4,day4:s.orders.day4,trust:{...s.orders.trust},
  orders:s.orders.items.map(orderCopy),salvageDay:s.orders.salvageDay,closure:{...ORDER_BRIDGE}};
}
function orderBatches(s,eta){
 return s.stock.filter(b=>b.m==='noon'&&b.q==='ready'&&b.id==='bento'&&b.n>0&&b.exp>eta).sort((a,b)=>a.exp-b.exp);
}
function takeOrderBatches(s,batches,n){
 for(const b of batches){
  const use=Math.min(b.n,n);
  b.n-=use;n-=use;
  if(!n)break;
 }
 s.stock=s.stock.filter(b=>b.n>0);
}
function ordersQuote(s,id,route,n){
 const o=s.orders?.items.find(x=>x.id===id);
 const minutes=Object.hasOwn(ORDER_ROUTES,route)?ORDER_ROUTES[route].minutes:0;
 const remaining=o?o.quantity-o.delivered-o.inTransit:0;
 const eta=s.t+minutes, requested=(n==null||n==='all')?remaining:n;
 const eligible=orderBatches(s,eta).reduce((sum,b)=>sum+b.n,0);
 // [s.t, eta) and [from, until) are half-open.
 const overlapsClosure=route==='bridge'&&s.t<ORDER_BRIDGE.until&&eta>ORDER_BRIDGE.from;
 let reason='';
 if(!o||o.status!=='accepted')reason='要先去委託人那裡接單。';
 else if(!minutes)reason='請選擇一條送貨路線。';
 else if(!Number.isInteger(requested)||requested<=0||requested>remaining||(requested!==6&&requested!==remaining))reason='每趟只能送 6 份或全部剩餘份數。';
 else if(overlapsClosure)reason='過橋行程與封橋重疊，改走南橋或等橋開放。';
 else if(eta>o.deadline)reason='這班到不了約定期限，請先和委託人商量。';
 else if(eligible<requested)reason='到貨仍保鮮的便當不足。';
 return {ok:!reason,reason,eta,minutes,n:requested,eligible,remaining,overlapsClosure,gross:o&&Number.isInteger(requested)?o.price*requested:0};
}
function orderRefund(s,o,h){
 const refund=o.depositHeld;
 o.depositHeld=0;
 if(refund){
  o.refund+=refund;
  const paid=h.settle(s,refund);
  h.say(s,'退回未交付的訂金 '+refund+(paid<refund?'，未付 '+(refund-paid)+' 已列欠款。':'。'),'bill');
 }
}
function orderTrust(s,o,delta){
 s.orders.trust[o.client]=Math.max(0,Math.min(3,s.orders.trust[o.client]+delta));
}
function ordersAction(s,key,v,h){
 if(!['orderAccept','orderShip','orderNegotiate','orderCancel','orderSalvage'].includes(key))return null;
 if(!s.orders)return '這份委託只在兩單撞期的試玩中。';
 if(key==='orderSalvage'){
  if(v?.site!=='market')return '請先到批發市場。';
  if(s.shift||!h.dutyAllowed(s,20))return '先完成現在的工作或休息。';
  if(!s.orders.items.some(o=>o.id===o.client&&['missed','cancelled'].includes(o.status)))return '只有原單失約或取消後才開放清貨。';
  const cycle=Math.floor(s.t/ORDER_DAY), n=v.n;
  if(s.orders.salvageDay===cycle)return '每天只能清貨一次。';
  if(n!==6&&n!==12)return '請選擇清貨 6 或 12 份。';
  const at=s.t, end=at+20, batches=orderBatches(s,end);
  if(batches.reduce((sum,b)=>sum+b.n,0)<n)return '到交接時仍保鮮的便當不足。';
  takeOrderBatches(s,batches,n);
  s.orders.salvageDay=cycle;
  h.advance(s,end);h.duty(s,at,end);h.income(s,n*490);
  h.say(s,'用折價清掉 '+n+' 份便當，實收 '+n*490+'；不算委託交貨。','good');
  return '';
 }
 const o=s.orders.items.find(x=>x.id===v?.id);
 if(!o)return '找不到這份委託。';
 if(v.site!==(key==='orderShip'?'market':o.site))return '請先到指定地點。';
 if(s.shift)return '請先完成或放棄現在的麵包坊班。';
 if(key==='orderAccept'){
  if(o.status!=='offered'||s.t>o.deadline)return '委託已接、撤銷或過期。';
  o.status='accepted';o.acceptedAt=s.t;o.depositHeld=o.depositReceived=o.deposit;
  s.cash+=o.deposit;
  h.say(s,'已接下'+ORDER_CLIENTS[o.client].name+'的 '+o.quantity+' 份委託。'+(o.deposit?'收到訂金 '+o.deposit+'，沒交的部分要退。':''),'news');
  return '';
 }
 if(o.status!=='accepted'||s.t>o.deadline||o.inTransit)return '目前不能處理這份委託。';
 if(key==='orderNegotiate'){
  if(o.negotiated||s.t>=o.originalDeadline||o.delivered)return '原期限前且尚未交貨，只能協商一次。';
  o.negotiated=true;o.deadline=Math.floor(o.originalDeadline/ORDER_DAY)*ORDER_DAY+1140;o.price-=ORDER_DISCOUNT;
  orderDeadline(s,o,h);h.say(s,'獲准延至 19:00，但每份少收 '+ORDER_DISCOUNT+'，準時交齊也不增加信任。','news');
  return '';
 }
 if(key==='orderCancel'){
  if(s.t>=o.deadline)return '已到期限，不能取消。';
  o.status='cancelled';orderTrust(s,o,-1);orderRefund(s,o,h);
  h.say(s,'已取消委託，剩餘商品仍在你手上，客戶信任下降。','bad');
  return '';
 }
 const quote=ordersQuote(s,o.id,v.route,v.n);
 if(!quote.ok)return quote.reason;
 if(!h.dutyAllowed(s,quote.minutes))return '現在無法親自出貨，請先完成正在做的工作或休息。';
 takeOrderBatches(s,orderBatches(s,quote.eta),quote.n);
 const start=s.t;
 o.inTransit=quote.n;
 o.transitId='order-arrive:'+o.id+':'+(++s.orders.serial);
 h.event(s,o.transitId,quote.eta,'order-arrive',{orderId:o.id,n:quote.n});
 h.advance(s,quote.eta);
 h.duty(s,start,quote.eta);
 return '';
}
function ordersEvent(s,e,h){
 if(!s.orders||!['order-arrive','order-expire','order-tail','orderReport'].includes(e.k))return false;
 const state=s.orders;
 if(e.k==='orderReport'){
  state.day4={at:e.at,cash:s.cash,due:s.due,trust:{...state.trust},orders:state.items.map(orderCopy)};
  for(const [client,trust] of Object.entries(state.trust)){
   const o=ORDER_CLIENTS[client];
   const tier=trust===0?'rebuild':trust===1?'standard':'priority';
   const quantity=tier==='rebuild'?6:12,price=o.price+(tier==='rebuild'?-100:tier==='priority'?180:0);
   const deposit=client==='night'?(tier==='rebuild'?1200:tier==='priority'?4800:3600):0;
   const next=orderNew(client+'-repeat',client,{site:o.site,quantity,price,deposit,deadline:3*ORDER_DAY+(client==='night'?1050:990)});
   next.tier=tier;state.items.push(next);orderDeadline(s,next,h);
  }
  h.say(s,'三天善後已記錄：回頭委託的數量與條件取決於個別客戶的信任。還能繼續遊玩。','news');
  return true;
 }
 const o=state.items.find(x=>x.id===e.orderId);
 if(!o)return true;
 if(e.k==='order-expire'){
  if(o.deadline!==e.deadline||!['offered','accepted'].includes(o.status))return true;
  const accepted=o.status==='accepted';
  o.status=accepted?'missed':'unclaimed';
  if(accepted){orderTrust(s,o,-1);orderRefund(s,o,h);h.say(s,'委託逾期，未送出的商品仍在庫存。','bad');}
  return true;
 }
 if(e.k==='order-tail'){
  const invoice=o.invoices.find(x=>x.id===e.id&&!x.paid);
  if(!invoice)return true;
  invoice.paid=true;
  o.receivable-=invoice.amount;o.paid+=invoice.amount;
  o.receivableAt=o.invoices.find(x=>!x.paid)?.at??null;
  h.income(s,invoice.amount);h.say(s,'本次簽收的尾款 '+invoice.amount+' 現在已入帳。','good');return true;
 }
 if(o.status!=='accepted'||o.transitId!==e.id||o.inTransit!==e.n)return true;
 const n=e.n, first=o.delivered, gross=n*o.price;
 o.delivered+=n;o.inTransit=0;o.transitId=null;
 const used=Math.floor(o.deposit*o.delivered/o.quantity)-Math.floor(o.deposit*first/o.quantity);
 o.depositHeld-=used;o.depositApplied+=used;s.earn+=used;
 const balance=gross-used;
 if(o.client==='night'){
  const at=e.at+ORDER_WEEK;
  if(balance){
   o.receivable+=balance;o.receivableAt=o.receivableAt??at;
   const id='order-tail:'+e.id;
   o.invoices.push({id,at,amount:balance,paid:false});
   h.event(s,id,at,'order-tail',{orderId:o.id,amount:balance});
  }
 }else if(balance){h.income(s,balance);o.paid+=balance;}
 if(o.delivered===o.quantity){o.status='fulfilled';if(!o.negotiated)orderTrust(s,o,1);}
 h.say(s,'已交付 '+n+' 份。'+(o.client==='night'?'尾款 '+balance+' 七天後入帳。':'現收 '+balance+'。'),'good');
 return true;
}
if(typeof module!=='undefined')module.exports={ORDER_ROUTES,ORDER_CLIENTS,startOrders,ordersAction,ordersEvent,ordersQuote,ordersInvites,ordersMark};
