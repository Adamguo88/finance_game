'use strict';

const WS_DEALS={
 sole:{label:'全買修車廠',price:58000,fix:18000,hold:6000,slice:1},
 partner:{label:'和原老闆合夥',price:30000,fix:9000,hold:3500,slice:.75},
 broker:{label:'只接代修案',price:0,fix:0,hold:0,slice:1}
};
const WS_EVIDENCE={
 ledger:{label:'查應收款明細',minutes:25,result:'帳上有一批老客戶的舊款，但不會轉給你。新車隊每單要驗收七天後才付現。'},
 lift:{label:'看工位和升降架',minutes:35,result:'小保養可用現有工位；要做車隊底盤單，必須先整備升降架。'},
 staff:{label:'和技師黃志偉談',minutes:20,result:'他願留任，但需在簽約三天內付本期 4,500。要他派工便不能同時塞兩單。'}
};
const WS_JOBS={
 local:{name:'里長的小保養',gross:13000,parts:6000,duration:120,horizon:6,delay:0},
 fleet:{name:'陳經理的車隊保養',gross:28000,parts:12500,duration:180,horizon:5,delay:7,lift:true},
 referral:{name:'轉介社區代修',gross:16000,parts:8000,duration:120,horizon:6,delay:4,outside:true},
 repeat:{name:'信任回訪：社區巡檢',gross:15000,parts:6500,duration:120,horizon:13,delay:2}
};
const wsHas=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const wsMoney=n=>n.toLocaleString('zh-TW');
function wsState(){
 return {seen:[],mode:null,opened:null,soleQuote:58000,negotiated:false,reviewAt:null,report:null,fixed:false,staff:false,busyUntil:0,
  supplier:0,client:0,received:0,spent:0,unpaid:0,closed:false,exitAt:null,orders:{},invoice:{},log:[]};
}
function wsUnlock(w,id){
 if(w.mode==='broker')return id==='referral';
 if(id==='repeat')return !!w.orders.repeat||w.client>=1;
 return ['local','fleet'].includes(id);
}
function wsView(s){
 const w=s.workshop??wsState();
 const defs=Object.entries(WS_JOBS).filter(([id])=>wsUnlock(w,id)&&w.mode).map(([id,def])=>{
  const state=w.orders[id]??{status:'offer',parts:false,deadline:w.opened+def.horizon*1440};
  const deal=WS_DEALS[w.mode];
  return {id,...def,...state,partsPrice:def.parts,net:state.net??Math.floor(def.gross*deal.slice),canCredit:w.seen.includes('ledger')&&w.supplier>=0&&!Object.values(w.invoice).some(x=>!x.paid), credit:def.parts+1000};
 });
 return {w,defs};
}
function wsUpcoming(s){
 const w=s.workshop;
 if(!w?.mode)return [];
 return s.agenda.filter(e=>['ws-hold','ws-invoice','ws-deadline','ws-receipt','ws-complete','ws-exit'].includes(e.k)&&
   (e.k!=='ws-deadline'||w.orders[e.job]?.status==='accepted')&&
   (e.k!=='ws-hold'||!w.closed)).sort((a,b)=>a.at-b.at);
}
function wsSay(s,w,h,msg,key='news'){
 w.log.unshift({at:s.t,msg});if(w.log.length>12)w.log.pop();h.say(s,msg,key);
}
function wsSpend(s,w,h,n){
 if(!h.spend(s,n))return false;w.spent+=n;return true;
}
function wsTime(s,h,mins){
 const start=s.t;h.advance(s,start+mins);h.duty(s,start,s.t);
}
function wsQueue(s,h,k,id,at){
 h.event(s,'ws:'+k+':'+id,at,'ws-'+k,{job:id});
}
function wsBook(s,w,h,id,amount){
 if(amount<=0)return;
 h.income(s,amount);w.received+=amount;
 wsSay(s,w,h,(WS_JOBS[id]?.name||'工位交割')+'實際入帳 '+wsMoney(amount)+'。','good');
}
function wsComplete(s,w,h,id){
 const def=WS_JOBS[id],o=w.orders[id];
 if(o?.status!=='working')return;
 o.status=def.delay?'receivable':'paid';
 w.client++;w.busyUntil=0;
 if(def.delay){
  o.payAt=s.t+def.delay*h.DAY;
  wsQueue(s,h,'receipt',id,o.payAt);
  wsSay(s,w,h,def.name+'已驗收；'+wsMoney(o.net)+' 還未收到，等帳期。','good');
 }else wsBook(s,w,h,id,o.net);
}
function wsAction(s,key,arg,h){
 if(!['wsProbe','wsNegotiate','wsSign','wsFix','wsRetain','wsAccept','wsParts','wsWork','wsDelay','wsExit'].includes(key))return null;
 if(s.week||s.orders)return '只在自由探索開放，不改動其他試玩的起始條件。';
 if(arg?.site!==(key==='wsParts'&&arg.id!=='referral'?'dealer':'garage'))return '到指定地點才能處理。';
 const w=s.workshop??(s.workshop=wsState()),id=arg?.id;
 if(key==='wsProbe'){
  if(w.mode||w.closed||!wsHas(WS_EVIDENCE,id)||w.seen.includes(id))return '這項資料已經查過，或是已完成簽約。';
  const q=WS_EVIDENCE[id];
  if(!h.dutyAllowed(s,q.minutes))return '要先休息才有空去查。';
  wsTime(s,h,q.minutes);w.seen.push(id);wsSay(s,w,h,q.result);return '';
 }
 if(key==='wsNegotiate'){
  if(w.mode||w.closed||w.negotiated||!w.seen.includes('ledger')||!w.seen.includes('lift'))return '對過帳、查過設備才有議價籌碼，限一次。';
  if(!h.dutyAllowed(s,40))return '議價需要 40 分鐘。';
  wsTime(s,h,40);w.negotiated=true;w.soleQuote=54000;
  wsSay(s,w,h,'周老闆同意折價，買下報價改成 54,000；設備整備仍由你付。','good');return '';
 }
 if(key==='wsSign'){
  if(w.mode||w.closed||!wsHas(WS_DEALS,id))return '每局只可選一個方式；不能重置領錢。';
  if(id==='partner'&&!w.seen.includes('ledger'))return '要先和老闆對過帳，他才願意合夥。';
  const d=WS_DEALS[id];
  if(!wsSpend(s,w,h,id==='sole'?w.soleQuote:d.price))return '現金不足；不必買下整間才能做生意。';
  w.mode=id;w.opened=s.t;w.reviewAt=s.t+14*h.DAY;
  wsQueue(s,h,'review','once',w.reviewAt);
  if(d.hold)for(let i=1;i<=2;i++)wsQueue(s,h,'hold',String(i),s.t+i*h.WEEK);
  wsSay(s,w,h,'選擇'+d.label+'；原有舊款不會轉給你。本局的生活費與其他資產照常。','news');return '';
 }
 if(!w.mode||w.closed||w.exitAt)return '修車廠尚未營運、正在退出，或已經交接。';
 if(key==='wsExit'){
  if(w.busyUntil>s.t)return '先等已派工的工作完成。';
  if(w.mode==='broker')return '代修不需持續付工位費，不必辦理退場。';
  w.exitAt=s.t+2*h.DAY;
  const gross=(w.mode==='sole'?16000:9000)+(w.fixed?5000:0);
  wsQueue(s,h,'exit','once',w.exitAt);
  for(const o of Object.values(w.orders))if(o.status==='accepted')o.status='withdrawn';
  wsSay(s,w,h,'已安排退出，預計交割 '+wsMoney(gross)+'。交割前仍扣當期費用，原本零件款及客戶應收保留。','bill');return '';
 }
 if(w.report)return '已完成本次營運回顧，後續會照既有帳期過帳，暫不開新工作。';
 if(key==='wsFix'){
  if(w.mode==='broker'||w.fixed)return '不需整備，或已經整備過。';
  const fee=WS_DEALS[w.mode].fix;
  if(!h.dutyAllowed(s,120)||!wsSpend(s,w,h,fee))return '要有足夠現金和兩小時。';
  wsTime(s,h,120);w.fixed=true;wsSay(s,w,h,'已整備升降架，支出 '+wsMoney(fee)+'；車隊單可以動工。','bill');return '';
 }
 if(key==='wsRetain'){
  if(!w.seen.includes('staff')||w.mode==='broker'||w.staff||s.t>=w.opened+3*h.DAY)return '先前要談過留任，並於三天內一次付費。';
  if(!wsSpend(s,w,h,4500))return '留任費不足。';
  w.staff=true;wsSay(s,w,h,'黃志偉留下兩週。可以把一張保養單交給他，同時去做別的工作。','good');return '';
 }
 if(!wsHas(WS_JOBS,id)||!wsUnlock(w,id))return '這個客戶還沒開放。';
 const def=WS_JOBS[id],o=w.orders[id];
 const limit=w.opened+def.horizon*h.DAY;
 if(key==='wsAccept'){
  if(o||limit<=s.t)return '此委託已接、已過期或不可重跑。';
  w.orders[id]={status:'accepted',parts:false,deadline:limit,net:Math.floor(def.gross*WS_DEALS[w.mode].slice)};
  wsQueue(s,h,'deadline',id,limit);
  wsSay(s,w,h,'已接 '+def.name+'。完工驗收後才認列收入。','news');return '';
 }
 if(o?.status!=='accepted'||s.t>=o.deadline)return '這單未承接、已結束，或已超過截止。';
 if(key==='wsDelay'){
  if(id!=='fleet'||o.delayed||w.client<1)return '陳經理只對有履約紀錄的人開放一次改期。';
  o.delayed=true;o.deadline+=2*h.DAY;o.net-=Math.round(3200*WS_DEALS[w.mode].slice);
  s.agenda=s.agenda.filter(e=>!(e.k==='ws-deadline'&&e.job===id));
  wsQueue(s,h,'deadline',id,o.deadline);
  wsSay(s,w,h,'有熟客履約紀錄，陳經理同意多兩天，但改了實收和回款時點。','bill');return '';
 }
 if(key==='wsParts'){
  if(o.parts)return '這單的料已買。';
  const credit=arg.terms==='credit';
  if(credit&&(def.outside||!w.seen.includes('ledger')||w.supplier<0||Object.values(w.invoice).some(x=>!x.paid)))return '先對過帳、維持供應商信用並繳清前一筆，才可再月結。';
  if(!h.dutyAllowed(s,30)||s.t+30>=o.deadline)return '現在不適合進料，先檢查時程。';
  if(!credit&&!wsSpend(s,w,h,def.parts))return '現金不足，不會先給材料。';
  wsTime(s,h,30);o.parts=true;
  if(credit){
   const invoice={amount:def.parts+1000,at:s.t+4*h.DAY,paid:false};
   w.invoice[id]=invoice;wsQueue(s,h,'invoice',id,invoice.at);
   wsSay(s,w,h,'零件先拿未付，四天後付 '+wsMoney(invoice.amount)+'。沒有現金進帳。','bill');
  }else wsSay(s,w,h,'本單材料已付 '+wsMoney(def.parts)+'。','bill');
  return '';
 }
 if(!o.parts||def.lift&&!w.fixed)return '先備好材料；車隊單還須整備升降架。';
 if(w.busyUntil>s.t)return '工位還在使用，同時間只能做一單。';
 const by=arg.by;
 if(by==='staff'&&!w.staff)return '技師沒有留任。';
 if(def.outside&&by!=='outside'||!def.outside&&!['self','staff'].includes(by))return '此委託不支援這種派工方式。';
 if(s.t+def.duration>=o.deadline)return '按照這個工時會超過本單截止。';
 if(!h.dutyAllowed(s,by==='self'?def.duration:15))return '需要留出本人的工作時間。';
 if(by==='self'){
  o.status='working';w.busyUntil=s.t+def.duration;wsTime(s,h,def.duration);wsComplete(s,w,h,id);
 }else{
  o.status='working';w.busyUntil=s.t+def.duration;wsQueue(s,h,'complete',id,w.busyUntil);
  wsTime(s,h,15);wsSay(s,w,h,'已安排'+(by==='outside'?'外包':'技師')+'。剩餘時間可離開去做其他事。','news');
 }
 return '';
}
function wsEvent(s,e,h){
 if(!e.k.startsWith('ws-'))return false;
 const w=s.workshop;
 if(!w)return true;
 const id=e.job,o=w.orders[id];
 if(e.k==='ws-review'&&!w.report){
  w.report={t:s.t,mode:w.mode,received:w.received,spent:w.spent,unpaid:w.unpaid,client:w.client,supplier:w.supplier,due:s.due,
   state:Object.fromEntries(Object.entries(w.orders).map(([k,v])=>[k,v.status]))};
  wsSay(s,w,h,'兩週營運快照已結算。其他生意和已排應收不會結束。');
 }else if(e.k==='ws-hold'&&!w.closed){
  const fee=WS_DEALS[w.mode].hold,paid=h.settle(s,fee);
  w.spent+=paid;w.unpaid+=fee-paid;
  wsSay(s,w,h,'本期工位費 '+wsMoney(fee)+'，實付 '+wsMoney(paid)+(paid<fee?'，差額列未付。':'。'),paid<fee?'bad':'bill');
 }else if(e.k==='ws-deadline'&&o?.status==='accepted'&&e.at===o.deadline){
  o.status='missed';w.client--;
  wsSay(s,w,h,WS_JOBS[id].name+'未在截止前完成，沒有收入。原先的貨款不退。','bad');
 }else if(e.k==='ws-complete'&&o?.status==='working')wsComplete(s,w,h,id);
 else if(e.k==='ws-receipt'&&o?.status==='receivable'&&o.payAt===e.at){
  o.status='paid';wsBook(s,w,h,id,o.net);
 }else if(e.k==='ws-invoice'&&w.invoice[id]&&!w.invoice[id].paid){
  const inv=w.invoice[id],paid=h.settle(s,inv.amount),gap=inv.amount-paid;
  inv.paid=true;inv.gap=gap;w.spent+=paid;w.unpaid+=gap;w.supplier+=gap?-1:1;
  wsSay(s,w,h,'零件款 '+wsMoney(inv.amount)+' 到期，實付 '+wsMoney(paid)+(gap?'；未付 '+wsMoney(gap)+'，供應商收緊帳期。':'，供應商信用增加。'),gap?'bad':'good');
 }else if(e.k==='ws-exit'&&w.exitAt===e.at&&!w.closed){
  w.closed=true;wsBook(s,w,h,'exit',(w.mode==='sole'?16000:9000)+(w.fixed?5000:0));
 }
 return true;
}
if(typeof module!=='undefined')module.exports={WS_DEALS,WS_EVIDENCE,WS_JOBS,wsView,wsUpcoming,wsAction,wsEvent};
