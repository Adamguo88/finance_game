'use strict';

// Physical backup pieces, not a financial balance shortcut. A paid order is
// not inventory; once received, the base kit can be charged to one real job.
const DEPOT_START=42,DEPOT_SETUP=42000,DEPOT_HOLD=3900,DEPOT_SALVAGE=5500;
const DEPOT_ORDERS={
 small:{name:'市場合單',n:1,unit:16500,fee:1800,lead:1,life:10,pick:20},
 bulk:{name:'整批送倉',n:3,unit:12800,fee:6800,lead:2,life:18,pick:30}
};
const depotNum=n=>n.toLocaleString('zh-TW');
const depotStreet=()=>typeof module!=='undefined'&&module.exports?require('./street.js'):{streetLock};
const depotActive=s=>['building','open'].includes(s.depot?.state);
const depotLock=(s,k)=>typeof k==='string'&&depotActive(s)&&s.depot.where===k;
const depotEligible=(s,h)=>!s.week&&s.t>=(DEPOT_START-1)*h.DAY&&s.growth?.done>=2;
function depotSpace(s,k){
 const p=s.lots[k];
 return !!(p&&!(k==='high'&&(['building','ready'].includes(s.relay?.state)||['building','ready'].includes(s.store?.state)))&&['low','high'].includes(k)&&p.stage==='ready'&&!p.damage&&!p.tenant&&!p.lease&&!p.listing&&!p.upgrade&&!p.corp&&(!p.district||p.district.phase==='closed')&&['house','office'].includes(p.kind??'house')&&!depotStreet().streetLock(s,k));
}
function depotState(s){
 return s.depot??=( {where:null,state:'none',at:null,stock:[],pending:null,units:0,bought:0,setup:0,hold:0,unpaid:0,used:0,expired:0,rain:0,expense:0,salvage:null,salvaged:0,seq:0,notice:0,last:null} );
}
function depotNotify(s,h,title,detail,target='garage'){
 const w=depotState(s);
 w.last={at:s.t,title,detail,target};
 h.say(s,detail,title.includes('無法')||title.includes('雨損')||title.includes('折價')?'bad':'news');
 s.receipts.unshift({id:'depot-note:'+ ++w.notice,kind:'depot',read:false,data:w.last});
 s.receipts=s.receipts.slice(0,24);
}
function depotQuote(s,k,h){
 if(!Object.hasOwn(DEPOT_ORDERS,k))return null;
 const d=DEPOT_ORDERS[k],w=s.depot,site=k==='small'?'market':w?.where,cost=d.n*d.unit;
 let why='';
 if(!depotEligible(s,h))why='工坊經營滿兩批並進入中期後才提供。';
 else if(w?.pending)why='上一筆還沒點收或取消。';
 else if(k==='bulk'&&(w?.state!=='open'||!site||s.lots[site]?.damage))why='先要有已完工、未受損的備件倉。';
 else if(w?.stock.some(x=>x.mode===k&&x.n&&x.until>s.t))why=k==='bulk'?'先用完或處理現有整批；同一庫只放三箱。':'先用完或處理上一次領的一箱。';
 else if(s.cash<cost)why='手頭現金不足以先買；可用原本的臨時備料。';
 return {...d,k,site,cost,why,at:s.t+d.lead*h.DAY,keep:s.t+(d.lead+2)*h.DAY};
}
function depotStock(s){
 const w=s.depot;
 return (w?.stock??[]).filter(x=>x.n>0&&x.until>s.t).sort((a,b)=>a.until-b.until||a.id-b.id);
}
function depotKit(s){
 return depotStock(s).find(x=>x.mode==='small'||(s.depot.state==='open'&&!s.lots[s.depot.where]?.damage))??null;
}
function depotUse(s,kit){
 const w=s.depot;
 if(!kit||!w||kit!==depotKit(s))return 0;
 kit.n--;w.used++;
 w.stock=w.stock.filter(x=>x.n>0);
 return kit.unit;
}
function depotQueue(s,h,k,at,extra={}){
 h.event(s,'depot:'+k+':'+at+':'+(extra.parcel??''),at,'depot-'+k,extra);
}
function depotLostOrder(s,h,order,expiry){
 const w=s.depot;
 w.pending=null;
 s.agenda=s.agenda.filter(e=>!['depot-arrive','depot-unclaimed'].includes(e.k)||e.parcel!==order.id);
 const fee=Math.min(order.cost,order.fee),refund=order.cost-fee;
 if(refund)h.refund(s,refund);
 w.expense+=fee;w.bought-=refund;
 depotNotify(s,h,expiry?'未點收到期｜折價退回':'已取消｜折價退回','退回 '+depotNum(refund)+'，物流保留費 '+depotNum(fee)+' 不退。未領的貨不進庫存。');
}
function depotAction(s,k,v,h){
 if(!['dpBuild','dpOrder','dpPickup','dpCancel','dpClose'].includes(k))return null;
 if(!v||s.week||!depotEligible(s,h)||k!=='dpPickup'&&v.site!=='garage')return '從原工坊或指定點收地點辦理。';
 const w=depotState(s);
 if(k==='dpBuild'){
  if(w.state!=='none'||!depotSpace(s,v.k)||w.pending?.mode==='bulk'||s.due>0)return '需要自有空置屋、沒有未付且未開過本局的備件倉。';
  if(!h.spend(s,DEPOT_SETUP))return '手頭現金不足以完成整建。';
  w.where=v.k;w.setup=DEPOT_SETUP;w.state='building';w.at=s.t+2*h.DAY;
  depotQueue(s,h,'build',w.at);
  depotNotify(s,h,'備件倉開始整建','現付 '+depotNum(DEPOT_SETUP)+'；兩天後才可訂整批。已保留屋子，不會同時收租或賣屋。',v.k);
  return '';
 }
 if(k==='dpOrder'){
  const q=depotQuote(s,v.mode,h);
  if(!q||q.why||!h.spend(s,q.cost))return q?.why||'這筆沒有成立。';
  const id=++w.seq;
  w.pending={...q,mode:q.k,id};
  w.bought+=q.cost;
  depotQueue(s,h,'arrive',q.at,{parcel:id});
  depotQueue(s,h,'unclaimed',q.keep,{parcel:id});
  depotNotify(s,h,'備料已付，還沒收到','預付 '+depotNum(q.cost)+'。'+q.n+' 箱到指定地點後，仍要自己點收；不算可用庫存。',q.site);
  return '';
 }
 if(k==='dpClose'){
  if(w.state!=='open'&&w.state!=='building')return '沒有可停用的備件倉。';
  if(w.pending?.mode==='bulk')return '先把運送中整批處理掉，再恢復原屋用途。';
  const bulk=depotStock(s).filter(x=>x.mode==='bulk');
  const n=bulk.reduce((a,x)=>a+x.n,0);
  const at=s.t+h.DAY,total=n*DEPOT_SALVAGE;
  w.stock=w.stock.filter(x=>x.mode!=='bulk');w.state='closed';w.at=null;
  s.agenda=s.agenda.filter(e=>e.k!=='depot-hold'&&e.k!=='depot-build');
  if(total){w.salvage={at,total};depotQueue(s,h,'clear',at);}
  depotNotify(s,h,'備件倉停用','週維護已停止，屋可恢復原用途。整建費不退。'+(n?'剩 '+n+' 箱折價處理，明天實收 '+depotNum(total)+'。':'沒有清倉回款。'),w.where);
  return '';
 }
 const o=w.pending;
 if(!o||o.id!==v.id)return '沒有這筆預購，或已點收。';
 if(k==='dpCancel'){depotLostOrder(s,h,o,false);return '';}
 if(o.site!==v.site||s.t<o.at||s.t+o.pick>=o.keep||!h.dutyAllowed(s,o.pick))return '要到對應處、已到貨且在期限前留下足夠的點收時間。';
 if(o.mode==='bulk'&&(w.state!=='open'||s.lots[o.site].damage))return '倉屋還不能使用。可先修或取消；不會讓箱子進水後又算可用。';
 const first=s.t;h.advance(s,first+o.pick);h.duty(s,first,s.t);
 if(w.pending?.id!==o.id||o.mode==='bulk'&&s.lots[o.site].damage)return '點收途中現場條件有變，尚未移入庫存。';
 w.pending=null;
 const until=s.t+o.life*h.DAY;
 w.stock.push({id:o.id,mode:o.mode,unit:o.unit,n:o.n,until});
 w.units+=o.n;
 depotQueue(s,h,'age',until,{parcel:o.id});
 s.agenda=s.agenda.filter(e=>e.k!=='depot-unclaimed'||e.parcel!==o.id);
 depotNotify(s,h,'備件已點收','已把 '+o.n+' 箱列為可用庫存；開工仍要選用備件。標準料以外的規格件與工費另計。');
 return '';
}
function depotEvent(s,e,h){
 const w=s.depot;if(!w)return;
 if(e.k==='depot-build'&&w.state==='building'&&w.at===s.t){
  w.state='open';w.at=null;depotQueue(s,h,'hold',s.t+h.WEEK);
  depotNotify(s,h,'空屋整建完成','已可安排整批送倉，但倉還是空的。首筆維護 '+depotNum(DEPOT_HOLD)+' 在一週後到期。',w.where);
 }else if(e.k==='depot-hold'&&w.state==='open'){
  const paid=h.settle(s,DEPOT_HOLD),gap=DEPOT_HOLD-paid;w.hold+=paid;w.unpaid+=gap;
  depotQueue(s,h,'hold',s.t+h.WEEK);
  if(gap)depotNotify(s,h,'備件倉維護不足','維護實付 '+depotNum(paid)+'；短少 '+depotNum(gap)+' 已列未付。');
 }else if(e.k==='depot-arrive'&&w.pending?.id===e.parcel){
  const o=w.pending;
  depotNotify(s,h,'預購已到指定地點','到場親自點收才有 '+o.n+' 箱。過期會扣物流保留費。',o.site);
 }else if(e.k==='depot-unclaimed'&&w.pending?.id===e.parcel){
  depotLostOrder(s,h,w.pending,true);
 }else if(e.k==='depot-age'){
  const a=w.stock.find(x=>x.id===e.parcel&&x.until===e.at);
  if(a?.n){w.expired+=a.n;w.expense+=a.n*a.unit;w.stock=w.stock.filter(x=>x!==a);
   depotNotify(s,h,'備件存放到期','有 '+a.n+' 箱未使用作折耗，已付料款不會再扣，也不會退還。');}
 }else if(e.k==='depot-clear'&&w.salvage?.at===e.at){
  const amount=w.salvage.total;w.salvage=null;w.salvaged+=amount;h.income(s,amount);
  depotNotify(s,h,'清倉款已入帳','剩貨清倉實收 '+depotNum(amount)+'，不再列為工坊可用料。');
 }
}
function depotRain(s,k,h){
 const w=s.depot;
 if(!depotLock(s,k)||w.state!=='open')return;
 const hit=depotStock(s).find(x=>x.mode==='bulk');
 if(hit){hit.n--;w.rain++;w.expense+=hit.unit;w.stock=w.stock.filter(x=>x.n>0);}
 depotNotify(s,h,'備件倉雨損',hit?'最低層受損一箱已報廢，不退買料款。屋未修前其餘倉存不能領用。自保理賠只看原建物。':'屋況待修，仍在運送的貨不視為進水，但修好才能到屋點收。',k);
}
if(typeof module!=='undefined')module.exports={DEPOT_START,DEPOT_SETUP,DEPOT_HOLD,DEPOT_SALVAGE,DEPOT_ORDERS,depotActive,depotLock,depotEligible,depotSpace,depotQuote,depotStock,depotKit,depotUse,depotAction,depotEvent,depotRain};
