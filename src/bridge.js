'use strict';

// Fictional game contract. New money is a liability, never wages or sales.
const BRIDGE_CASH=4000,BRIDGE_FEE=480,BRIDGE_DAYS=8,BRIDGE_EXTRA=2000,BRIDGE_RATES=[15,18];
const bridgeNum=n=>n.toLocaleString('zh-TW');
const bridgeActive=s=>s.bridge?.state==='active'?s.bridge:null;
const bridgeApiCash=()=>typeof module!=='undefined'&&module.exports?require('./cashwave.js'):{cashWeek};
function bridgeOpening(s,h){
 if(s.week||bridgeActive(s)||s.due>0||s.loan?.left>0||s.loan?.late>0||s.t<(s.bridge?.again??0))return null;
 const p=bridgeApiCash().cashWeek(s,h);
 if(!p.first)return null;
 return {funds:BRIDGE_CASH,amount:BRIDGE_CASH+BRIDGE_FEE,fee:BRIDGE_FEE,at:s.t+BRIDGE_DAYS*h.DAY,gap:p.first};
}
function bridgeRenewQuote(s,h){
 const b=bridgeActive(s);
 if(!b||s.t>=b.at||b.roll>=BRIDGE_RATES.length)return null;
 const rate=BRIDGE_RATES[b.roll],newPrincipal=b.amount+BRIDGE_EXTRA,fee=Math.ceil(newPrincipal*rate/100);
 return {funds:BRIDGE_EXTRA,old:b.amount,amount:newPrincipal+fee,fee,at:b.at+h.WEEK,rate};
}
function bridgePreview(s,h,q){
 // Simulate the same queued maturity with the same priority as the live clock.
 const existing=s.agenda.filter(e=>e.k!=='bridge-due');
 const state={...s,cash:s.cash+(q.funds??0),bridge:{state:'active',amount:q.amount,at:q.at,serial:(s.bridge?.serial??0)+1}};
 state.agenda=[...existing,{id:'bridge:due:'+state.bridge.serial,k:'bridge-due',at:q.at,serial:state.bridge.serial}];
 return bridgeApiCash().cashWeek(state,h,0,Math.max(14,Math.ceil((q.at-s.t)/h.DAY)+1));
}
function bridgeNote(s,h,title,detail,bad=false){
 const b=s.bridge; b.last={at:s.t,title,detail};
 h.say(s,detail,bad?'bad':'bill');
 const read=(s.bridgeNotice??0)+1;s.bridgeNotice=read;
 s.receipts.unshift({id:'bridge:'+read,kind:'bridge',read:false,data:b.last});
 s.receipts=s.receipts.slice(0,24);
}
function bridgeBook(s,h,b){
 h.event(s,'bridge:due:'+b.serial,b.at,'bridge-due',{serial:b.serial});
}
function bridgeFinish(s,h,auto){
 const b=bridgeActive(s);if(!b)return false;
 if(!auto&&s.cash<b.amount)return false;
 const amount=b.amount,paid=auto?h.settle(s,amount):(h.spend(s,amount)?amount:0),gap=amount-paid;
 if(!auto&&!paid)return false;
 b.state=gap?'missed':'paid';b.paid=paid;b.short=gap;b.doneAt=s.t;b.again=s.t+4*h.WEEK;
 s.agenda=s.agenda.filter(e=>e.k!=='bridge-due');
 bridgeNote(s,h,gap?'週轉到期未付':'週轉已清償',
  '這期合計應還 '+bridgeNum(amount)+'，實際付 '+bridgeNum(paid)+(gap?'，剩 '+bridgeNum(gap)+' 轉入帳本未付，只轉一次。':'。沒有重複扣款。'),!!gap);
 return true;
}
function bridgeAction(s,k,v,h){
 if(!['brTake','brRenew','brPay'].includes(k))return null;
 if(v?.site!=='hall'||s.week)return '只有在自由探索到公所才可簽或清償。';
 if(k==='brTake'){
  const q=bridgeOpening(s,h);
  if(!q||v.at!==q.at)return '沒有已排的短缺、已有其他債務或要先結清舊帳。這不是固定收入。';
  const serial=(s.bridge?.serial??0)+1;
  const b=s.bridge={state:'active',at:q.at,amount:q.amount,serial,roll:0,lent:q.funds,fees:q.fee,
   history:[{at:s.t,...q}],again:null};
  s.cash+=q.funds;bridgeBook(s,h,b);
  bridgeNote(s,h,'週轉入袋','實際拿到 '+bridgeNum(q.funds)+'，應還 '+bridgeNum(q.amount)+'。這不是收入；下一次結算仍須真的有錢。');
  return '';
 }
 const b=bridgeActive(s);
 if(!b)return '沒有還在進行的短借。';
 if(k==='brPay')return bridgeFinish(s,h,false)?'':'袋裡不夠繳清，未入帳的款還不能用。';
 const q=bridgeRenewQuote(s,h);
 if(!q||v.at!==q.at||v.amount!==q.amount)return '到期前才可換約；最多兩次，這期條件不能重複套用。';
 const old=b.amount;
 // Satisfy the old paper contract and create its replacement. The payoff goes
 // to the lender; only the disclosed extra money touches the player's pocket.
 s.agenda=s.agenda.filter(e=>e.k!=='bridge-due');
 b.at=q.at;b.amount=q.amount;b.roll++;b.serial++;b.lent+=q.funds;b.fees+=q.fee;b.history.push({at:s.t,...q});
 s.cash+=q.funds;bridgeBook(s,h,b);
 bridgeNote(s,h,'換新借據','舊借據 '+bridgeNum(old)+' 由新借據結清，不算已賺到現金。你只多拿 '+bridgeNum(q.funds)+'，另加費 '+bridgeNum(q.fee)+'，新總應還 '+bridgeNum(q.amount)+'。');
 return '';
}
function bridgeEvent(s,e,h){
 if(e.k!=='bridge-due')return false;
 const b=bridgeActive(s);
 if(b&&b.at===e.at&&b.serial===e.serial)bridgeFinish(s,h,true);
 return true;
}
if(typeof module!=='undefined')module.exports={BRIDGE_CASH,BRIDGE_FEE,BRIDGE_DAYS,BRIDGE_EXTRA,BRIDGE_RATES,bridgeActive,bridgeOpening,bridgeRenewQuote,bridgePreview,bridgeAction,bridgeEvent};
