'use strict';

// A single fictional appliance case, in the main sandbox. Reopening the panel never resets the clock or claims.
const EQ_EVIDENCE={
 stamp:{label:'查上一手的維修單',minutes:20,fee:0,text:'原機號與帳單相符。上個月故障的是溫控；賣主換過門封，但沒有換溫控。賣家說「修過」並不等於修好。'},
 load:{label:'請檢測所做負載測試',minutes:35,fee:900,text:'測試判定：空機短試會冷，放滿後控制會停。機體可送修，報價 3,400；快買方可接受現況，民宿只收修好且有紀錄的機器。'}
};
const EQ_PRICE={ask:16500,negotiated:13600,repair:3400,hireCost:2400,hireRent:7800,valuation:4600,residual:11600,install:2000,powerBill:1600};
const eqCash=n=>n.toLocaleString('zh-TW');
const eqOwn=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
const eqKnown=g=>!!g&&g.seen.includes('stamp')&&g.seen.includes('load');
function eqNew(s,h){
 return {seen:[],first:s.t,fastBy:s.t+2*h.DAY,slowBy:s.t+4*h.DAY,mode:null,status:'open',repaired:false,
  fixedAt:0,quote:EQ_PRICE.ask,spent:0,received:0,unpaid:0,trust:false,followAt:0,followPaid:false,note:'',freight:null,hired:null};
}
function eqSend(s,g,h,msg,k='news'){
 g.note=msg;h.say(s,msg,k);
}
function eqCost(s,g,h,n){
 if(!h.spend(s,n))return false;
 g.spent+=n;return true;
}
function eqCredit(s,g,h,n){
 if(n<=0)return;
 h.income(s,n);g.received+=n;
}
function eqClock(s,h,n){
 const t=s.t;h.advance(s,t+n);h.duty(s,t,s.t);
}
function eqAdd(s,h,key,at,extra={}){
 h.event(s,'equipment:'+key+':'+at,at,'eq-'+key,extra);
}
function eqBuyer(s,g,id){
 if(!g||!['fast','slow'].includes(id)||!g.mode||g.status!=='holding')return null;
 const slow=id==='slow',mins=slow?50:45;
 const gross=slow?33600:g.repaired?24600:14400;
 const net=g.mode==='consign'?Math.floor(gross/4):gross;
 const end=s.t+mins,by=slow?g.slowBy:g.fastBy;
 const why=slow&&!eqKnown(g)?'民宿只收兩份查驗資料完整的設備。':slow&&!g.repaired?'先等修復。民宿不接未修機器。':end>=by?'交付會超過買家截止。':'';
 return {gross,net,end,by,mins,why};
}
function eqCold(s){
 return s.gear?.status==='installed'&&s.gear.power&&s.shop.leased&&!s.shop.damage;
}
function eqDropCold(s){
 let n=0;
 for(const b of s.stock||[])if(Number.isFinite(b.coldBase)){
  b.exp=Math.min(b.exp,b.coldBase);delete b.coldBase;n+=b.n;
 }
 return n;
}
function eqRemove(s){
 if(s.gear?.status!=='installed')return;
 s.gear.status='holding';s.gear.power=false;
 s.agenda=s.agenda.filter(e=>e.k!=='eq-power');
 eqDropCold(s);
}
function eqAction(s,key,v,h){
 if(!['eqStart','eqProbe','eqDeal','eqFix','eqSend','eqHire','eqExit','eqFollow','eqSalvage','eqInstall','eqUninstall','eqResume'].includes(key))return null;
 const inShop=['eqInstall','eqUninstall','eqResume'].includes(key);
 if(s.week||s.orders||v?.site!==(inShop?'shop':'market'))return inShop?'到自己的河岸攤位使用設備。':'設備盤商只在自由探索的批發市場。';
 if(key==='eqStart'){
  if(!s.gear)s.gear=eqNew(s,h);
  return '';
 }
 const g=s.gear,id=v.id;
 if(!g)return '先到市場和盤商談。';
 if(key==='eqInstall'){
  if(g.status!=='holding'||g.mode!=='buy'||!g.repaired||!eqKnown(g)||!s.shop.leased||s.shop.damage||s.open)return '要有已修且已查驗的自購冰櫃，攤位需正常且已收攤。';
  if(!h.dutyAllowed(s,60)||!eqCost(s,g,h,EQ_PRICE.install))return '需要 2,000 和一小時安裝。';
  eqClock(s,h,60);g.status='installed';g.power=true;
  eqAdd(s,h,'power',s.t+h.WEEK);
  eqSend(s,g,h,'冰櫃已裝上。之後買的生食材在遊戲可多存一天；電費每週 1,600。','good');return '';
 }
 if(key==='eqUninstall'){
  if(g.status!=='installed'||s.open||!h.dutyAllowed(s,30))return '必須收攤並留出 30 分鐘拆下設備。';
  eqRemove(s);h.expire(s);eqClock(s,h,30);
  eqSend(s,g,h,'冰櫃已拆，後續不付電費。舊批次失去額外保鮮。','bill');return '';
 }
 if(key==='eqResume'){
  if(g.status!=='installed'||g.power||s.due||s.shop.damage||!s.shop.leased)return '須補清未付並修好攤位。';
  g.power=true;eqAdd(s,h,'power',s.t+h.WEEK);
  eqSend(s,g,h,'重新供電。已失去的保存期不會回來。','good');return '';
 }
 if(key==='eqProbe'){
  if(!['open','holding'].includes(g.status)||!eqOwn(EQ_EVIDENCE,id)||g.seen.includes(id))return '這項資料已查，或已經交付。';
  const d=EQ_EVIDENCE[id];
  if(!h.dutyAllowed(s,d.minutes)||!eqCost(s,g,h,d.fee))return '時間或現金不足，還未查驗。';
  eqClock(s,h,d.minutes);g.seen.push(id);
  eqSend(s,g,h,d.text);return '';
 }
 if(key==='eqDeal'){
  if(g.status!=='open'||!['buy','consign'].includes(id))return '這台設備只能簽一種做法。';
  const price=id==='buy'?(eqKnown(g)?EQ_PRICE.negotiated:EQ_PRICE.ask):0;
  if(!eqCost(s,g,h,price))return '買款不足，還可選代售。';
  g.mode=id;g.status='holding';g.quote=price;
  eqSend(s,g,h,id==='buy'?'已結清買價 '+eqCash(price)+'；這是資產，還不是收入。':
   '受託代賣，不必墊買款。成交額 25% 才是你的收入，不是整筆售價。','bill');return '';
 }
 if(key==='eqExit'){
  if(!['open','holding'].includes(g.status)||g.mode==='buy')return '已買機器不能假裝退貨；已排交付也不能重開交易。';
  g.status='closed';eqSend(s,g,h,'你把委託還給攤商；花掉的檢查費或時間不退。');return '';
 }
 if(key==='eqSalvage'){
  if(g.status!=='kept')return '只在兩期租完收回後才可交給回收商。';
  if(!h.dutyAllowed(s,45))return '需要 45 分鐘搬回設備交給回收商。';
  g.status='salvage';g.salvageAt=s.t+45+2*h.DAY;
  eqAdd(s,h,'salvage',g.salvageAt);eqClock(s,h,45);
  eqSend(s,g,h,'回收商取走冰櫃；11,600 要等兩天才可使用。');return '';
 }
 if(key==='eqFollow'){
  if(!g.trust||g.status!=='paid'||g.followAt)return '要有如實交付且已收款的紀錄；估價費只可領一次。';
  if(!h.dutyAllowed(s,40))return '需要 40 分鐘查買家的下一份設備清單。';
  eqClock(s,h,40);g.followAt=s.t+2*h.DAY;
  eqAdd(s,h,'follow',g.followAt);
  eqSend(s,g,h,'已交估價表。4,600 兩天後入帳，不用再買一台機器。');return '';
 }
 if(g.status!=='holding')return '設備不在你手上，已排工、已租出或已完成。';
 if(key==='eqFix'){
  if(!g.seen.includes('load')||g.repaired||g.fixedAt)return '要有負載檢查紀錄，每台只修一次。';
  const owner=g.mode==='buy',prep=owner?120:30,finish=owner?120:h.DAY;
  if(!h.dutyAllowed(s,prep)||!eqCost(s,g,h,owner?EQ_PRICE.repair:0))return '要有現金與相應工作時間。';
  g.fixedAt=s.t+finish;
  eqAdd(s,h,'fixed',g.fixedAt);
  eqClock(s,h,prep);
  if(!owner)eqSend(s,g,h,'原主答應自費送修。你已花 30 分鐘安排，一天後才取回。');
  return '';
 }
 if(g.fixedAt&&!g.repaired)return '設備正在修，取回後才能交付或出租。';
 if(key==='eqSend'){
  const q=eqBuyer(s,g,id);
  if(!q||q.why)return q?.why||'這位買家沒有報價。';
  if(!h.dutyAllowed(s,q.mins))return '本人沒空交接，請先休息。';
  g.status='shipping';g.freight={id,gross:q.gross,net:q.net,delivered:q.end,payAt:null,proof:eqKnown(g)};
  eqAdd(s,h,'delivered',q.end);
  eqClock(s,h,q.mins);return '';
 }
 if(key==='eqHire'){
  if(g.mode!=='buy'||!g.repaired||!eqKnown(g))return '以租代賣要自己持有、機器已修，並有兩份報告。';
  if(!h.dutyAllowed(s,45))return '交租用設備需 45 分鐘。';
  g.status='hiring';
  const start=s.t+45;
  g.hired={start,end:start+14*h.DAY,period:0,received:0};
  for(let i=0;i<2;i++){
   eqAdd(s,h,'hire-fee',start+(3+i*7)*h.DAY,{period:i});
   eqAdd(s,h,'hire-pay',start+(7+i*7)*h.DAY,{period:i});
  }
  eqClock(s,h,45);
  eqSend(s,g,h,'已留給河岸攤商短租。保養費按約先付，租金分兩週到帳；設備不能再轉賣。');return '';
 }
 return null;
}
function eqEvent(s,e,h){
 if(!e.k.startsWith('eq-'))return false;
 const g=s.gear;
 if(!g)return true;
 if(e.k==='eq-fixed'&&g.status==='holding'&&g.fixedAt===e.at&&!g.repaired){
  g.repaired=true;eqSend(s,g,h,'設備修好可用。維修單已附上，買家可看原故障紀錄。','good');
 }else if(e.k==='eq-delivered'&&g.status==='shipping'&&g.freight?.delivered===e.at){
  const f=g.freight;
  if(f.id==='fast'){
   g.status='paid';eqCredit(s,g,h,f.net);g.trust=f.proof;
   eqSend(s,g,h,'設備已交，實際入帳 '+eqCash(f.net)+'。','good');
  }else{
   g.status='receivable';f.payAt=s.t+4*h.DAY;eqAdd(s,h,'paid',f.payAt);
   eqSend(s,g,h,'民宿完成驗收，待收 '+eqCash(f.net)+'；尚不能拿來付其他帳。');
  }
 }else if(e.k==='eq-paid'&&g.status==='receivable'&&g.freight?.payAt===e.at){
  g.status='paid';g.trust=g.freight.proof;eqCredit(s,g,h,g.freight.net);
  eqSend(s,g,h,'民宿款實際入帳 '+eqCash(g.freight.net)+'。','good');
 }else if(e.k==='eq-follow'&&g.followAt===e.at&&!g.followPaid){
  g.followPaid=true;eqCredit(s,g,h,EQ_PRICE.valuation);
  eqSend(s,g,h,'估價費 '+eqCash(EQ_PRICE.valuation)+' 已入帳。','good');
 }else if(e.k==='eq-power'&&g.status==='installed'&&g.power&&s.shop.leased){
  const d=EQ_PRICE.powerBill,paid=h.settle(s,d);
  g.spent+=paid;g.unpaid+=d-paid;
  if(paid<d){
   g.power=false;eqDropCold(s);h.expire(s);
   eqSend(s,g,h,'冰櫃電費未繳足，停止加長保存期；付清未付後才能重開。','bad');
  }else{
   eqAdd(s,h,'power',s.t+h.WEEK);
   eqSend(s,g,h,'付了自用冰櫃電費 '+eqCash(d)+'。','bill');
  }
 }else if(e.k==='eq-salvage'&&g.status==='salvage'&&g.salvageAt===e.at){
  g.status='retired';eqCredit(s,g,h,EQ_PRICE.residual);
  eqSend(s,g,h,'回收款 '+eqCash(EQ_PRICE.residual)+' 已入帳。','good');
 }else if(e.k==='eq-hire-fee'&&g.status==='hiring'){
  const x=EQ_PRICE.hireCost,paid=h.settle(s,x);g.unpaid+=x-paid;g.spent+=paid;
  eqSend(s,g,h,'冰櫃保養費 '+eqCash(x)+'，實付 '+eqCash(paid)+(paid<x?'；差額列未付。':'。'),'bill');
 }else if(e.k==='eq-hire-pay'&&g.status==='hiring'){
  const r=g.hired;r.period++;
  // The operator remains liable for maintenance while the unit is rented.
  if(s.weather>s.t){
   eqSend(s,g,h,'河岸營業受暴雨影響，依租約取消本週設備租金，保養費不退。','bad');
  }else{
   r.received+=EQ_PRICE.hireRent;eqCredit(s,g,h,EQ_PRICE.hireRent);
   eqSend(s,g,h,'設備租金實收 '+eqCash(EQ_PRICE.hireRent)+'。','good');
  }
  if(e.at>=r.end)g.status='kept';
 }
 return true;
}
function eqSchedule(s){
 return s.agenda.filter(e=>e.k.startsWith('eq-')).sort((a,b)=>a.at-b.at);
}
if(typeof module!=='undefined')module.exports={EQ_EVIDENCE,EQ_PRICE,eqKnown,eqBuyer,eqAction,eqEvent,eqSchedule,eqCold,eqDropCold,eqRemove};
