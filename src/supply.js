'use strict';

// Fictional market orders, not day trading or real purchases. A reservation is
// constrained by a single seasonal slot and has separate deposit/outstanding stock.
const SUPPLY_UNITS=24,SUPPLY_PICKUP=15,SUPPLY_LOSS=1200;
const supplyNum=n=>n.toLocaleString('zh-TW');
const supplyPulse=()=>typeof module!=='undefined'&&module.exports?require('./pulse.js'):{pulseView};
const supplyStall=s=>s.shop.leased&&!s.shop.damage||(typeof module!=='undefined'&&module.exports?require('./store.js').storeOpen(s):storeOpen(s));
function supplyQuote(s,h){
 const p=supplyPulse().pulseView(s,h);
 if(!p?.active||s.week||!supplyStall(s))return null;
 const book=s.supplier,day=Math.floor(s.t/h.DAY),base=day*h.DAY;
 const m=h.MEALS[p.def.meal],promised=base+(m.m==='noon'?660:960),late=base+(m.m==='noon'?860:1215);
 if(promised-s.t<30||book?.phase===p.i||book?.order)return null;
 const weather=s.agenda.some(e=>e.k==='storm'&&e.at<=promised+120&&e.at>=s.t);
 const risky=p.i===0&&day===Math.floor(p.start/h.DAY)||weather||s.weather>s.t||(day+p.i*2)%5===0;
 const checked=book?.evidence?.day===day&&book.evidence.phase===p.i;
 const trust=book?.trust??0;
 return {phase:p.i,day,promised,late:risky?late:null,checked,risky,name:m.name,meal:p.def.meal,mode:m.m,n:SUPPLY_UNITS,trust,
  deals:{shared:{unit:p.def.unit-120,deposit:(p.def.unit-120)*8},
   priority:{unit:p.def.unit+100,deposit:(p.def.unit+100)*(trust>=2?8:SUPPLY_UNITS)}}};
}
const supplyOptions=(s,h)=>{const q=supplyQuote(s,h);if(!q)return [];
 return Object.entries(q.deals).map(([id,d])=>({...q,...d,id,gross:q.n*d.unit,balance:q.n*d.unit-d.deposit,
  reason:s.cash<d.deposit?'現金不足以先付這筆。':!h.dutyAllowed(s,15)?'先休息或完成目前的工作。':''}));
};
const supplyOrder=s=>s.supplier?.order??null;
function supplyNotice(s,id,kind,o,body){
 s.receipts.unshift({id:'supply:'+o.serial+':'+id,kind:'supplier',read:false,data:{kind,at:s.t,meal:o.name,n:o.n,body}});
 s.receipts=s.receipts.slice(0,24);
}
const supplyState=s=>s.supplier??(s.supplier={serial:0,trust:0,phase:-1,order:null,last:null,evidence:null});
function supplyTime(s,h,minutes){const a=s.t;h.advance(s,a+minutes);h.duty(s,a,s.t);}
function supplyClose(s,o,h,status,amount,sent){
 const f=s.supplier;
 f.order=null;f.last={kind:status,at:s.t,amount,serial:o.serial,name:o.name,deposit:o.deposit};
 s.agenda=s.agenda.filter(e=>!(e.k.startsWith('supply-')&&e.serial===o.serial));
 supplyNotice(s,'closed',status,o,sent);h.say(s,sent,status==='取貨完成'?'good':'news');
}
function supplyFulfill(s,o,h,swap){
 const n=swap?12:o.n,unit=swap?h.MEALS[o.meal].cost:o.unit,gross=unit*n,remaining=gross-o.deposit;
 if(!supplyStall(s))return '攤位目前不能供餐。可取消並查看可退的款。';
 if(s.t+SUPPLY_PICKUP>=o.keep)return '來不及在保留截止前領貨。';
 if(h.qty(s)+n>72)return '沒有足夠的冷藏空間，最多 72 份。';
 if(!h.dutyAllowed(s,SUPPLY_PICKUP))return '先休息再處理。';
 if(remaining>0&&!h.spend(s,remaining))return '現金付不起尾款，訂金還鎖在這批。';
 if(remaining<0)h.refund(s,-remaining);
 // The boundary above keeps this action strictly before expiry. Record the receipt at completion.
 const f=s.supplier;
 if(!swap)f.trust=Math.min(f.trust+1,5);
 const story='完成取貨：'+o.name+' '+n+' 份，總貨款 '+supplyNum(gross)+'；'+
   (remaining>0?'實付尾款 '+supplyNum(remaining):remaining<0?'退回多收 '+supplyNum(-remaining):'沒有尾款')+'。';
 supplyTime(s,h,SUPPLY_PICKUP);
 s.stock.push({m:o.mode,q:'ready',id:o.meal,n,unitCost:unit,exp:s.t+h.DAY});
 supplyClose(s,o,h,'取貨完成',gross,story);
 return '';
}
function supplyAction(s,key,v,h){
 if(!['supplyCheck','supplyReserve','supplyPick','supplySwap','supplyCancel'].includes(key))return null;
 if(s.week||v?.site!=='market')return '請在自由探索到批發市場查看。';
 if(key==='supplyCheck'){
  const q=supplyQuote(s,h);
  if(!q||q.checked||!h.dutyAllowed(s,10)||q.promised-s.t<40)return '現在沒有可查的新批次，或已經驗過。';
  supplyState(s).evidence={day:q.day,phase:q.phase};
  supplyTime(s,h,10);
  h.say(s,q.risky?'已查到共車首段會卡住，同日稍晚才到。現在尚未付款。':'已查到共車可照原交期到貨。現在尚未付款。','news');return '';
 }
 if(key==='supplyReserve'){
  const q=supplyOptions(s,h).find(x=>x.id===v.id);
  if(!q||q.reason)return q?.reason||'沒有這批保留貨。';
  if(!h.spend(s,q.deposit))return '未扣款，訂單不成立。';
  const f=supplyState(s),serial=++f.serial;
  f.phase=q.phase;
  const o=f.order={serial,id:q.id,status:'pending',meal:q.meal,name:q.name,mode:q.mode,n:q.n,
   unit:q.unit,deposit:q.deposit,balance:q.balance,promise:q.promised,ready:q.id==='shared'&&q.risky?q.late:q.promised,
   vendorDelay:q.id==='shared'&&q.risky};
  o.keep=o.ready+4*60;
  h.event(s,'supply:promise:'+serial,o.promise,'supply-promise',{serial});
  if(o.ready!==o.promise)h.event(s,'supply:ready:'+serial,o.ready,'supply-ready',{serial});
  h.event(s,'supply:close:'+serial,o.keep,'supply-close',{serial});
  supplyTime(s,h,15);
  h.say(s,'保留貨款已付 '+supplyNum(o.deposit)+'。這批還沒到，沒有可以賣的存貨。','bill');return '';
 }
 const o=supplyOrder(s);if(!o)return '沒有正在保留的貨。';
 if(key==='supplyPick'){
  if(o.status!=='ready')return '尚未到貨；預訂單不是庫存。';
  return supplyFulfill(s,o,h,false);
 }
 if(key==='supplySwap'){
  if(!o.vendorDelay||o.status!=='delayed')return '僅限供應商今天誤期且原貨未到的替代方案。';
  return supplyFulfill(s,o,h,true);
 }
 if(key==='supplyCancel'){
  const noPenalty=o.vendorDelay&&o.status!=='pending';
  const amount=o.deposit-(noPenalty?0:Math.min(SUPPLY_LOSS,o.deposit));
  h.refund(s,amount);
  supplyClose(s,o,h,'已取消',amount,'取消保留貨：實退 '+supplyNum(amount)+'；'+(noPenalty?'供應商異動，未扣你的信用。':'扣保留費 '+supplyNum(o.deposit-amount)+'，退款不算營收。'));
  return '';
 }
 return null;
}
function supplyEvent(s,e,h){
 if(!e.k.startsWith('supply-'))return false;
 const o=supplyOrder(s);if(!o||o.serial!==e.serial)return true;
 if(e.k==='supply-close'&&e.at===o.keep){
  const amount=o.deposit-Math.min(SUPPLY_LOSS,o.deposit);
  s.supplier.trust=Math.max(0,s.supplier.trust-1);
  h.refund(s,amount);
  supplyClose(s,o,h,'逾期結案',amount,'到貨後未在保留期限領貨，扣保留費 '+supplyNum(o.deposit-amount)+'、退 '+supplyNum(amount)+'，合作信用下降。');
 }else if(e.k==='supply-promise'&&e.at===o.promise&&o.vendorDelay&&o.status==='pending'){
  o.status='delayed';
  supplyNotice(s,'late','供應商延遲',o,'共車未到；可全退、換 12 份現貨，或等稍晚再領。');
  h.say(s,'供應商確認延遲。訂金仍占現金；可拿回、換小批或等貨。','news');
 }else if((e.k==='supply-promise'||e.k==='supply-ready')&&e.at===o.ready&&o.status!=='ready'){
  o.status='ready';
  supplyNotice(s,'ready','已可領貨',o,'帶到市場付尾款 '+supplyNum(o.balance)+'；逾期不會自動入庫。');
  h.say(s,'市場保留貨已到。付尾款及完成取貨才入庫。','news');
 }
 return true;
}
if(typeof module!=='undefined')module.exports={SUPPLY_UNITS,SUPPLY_PICKUP,SUPPLY_LOSS,supplyQuote,supplyOptions,supplyOrder,supplyAction,supplyEvent};
