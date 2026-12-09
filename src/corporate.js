'use strict';

// Optional three-week corporate agreements. All figures and obligations belong to the game.
const CORP_TERM=21;
const CORP_TERMS={
 quick:{label:'林柏宏・工作室短租',ratio:88,days:[1,8,15],fit:false},
 premium:{label:'許雅婷・企業整層包租',ratio:132,days:[21],fit:true},
 split:{label:'許雅婷・分段回款',ratio:132,days:[3,21],fit:true}
};
const CORP_FIT={
 self:{minutes:120,prep:120,cash:0},
 crew:{minutes:360,prep:15,cash:4000}
};
const corpN=n=>n.toLocaleString('zh-TW');
function corpEligible(s,target,i){
 const p=s.lots[target];
 return !s.week&&!s.orders&&i.stage==='ready'&&i.level===2&&['office','tower'].includes(i.kind)&&
  !p.damage&&!p.listing&&!p.upgrade&&!p.lease&&!p.tenant&&!(p.vacantUntil>s.t);
}
function corpTrusted(s){
 return [s.haul?.contract,...(s.haul?.history??[])].some(x=>x?.id==='supply'&&x.status==='paid'&&!x.delayed);
}
function corpOffer(s,i,k,day=1440){
 const d=CORP_TERMS[k],gross=Math.floor(i.rent*d.ratio/100)*3;
 const fitCost=d.fit?(i.kind==='tower'?28000:22000):3000;
 const receipts=k==='quick'?[gross/3,gross/3,gross/3]:k==='premium'?[gross]:[15000,gross-15000-4800];
 return {...d,key:k,fitCost,receipts,gross:receipts.reduce((n,x)=>n+x,0),can:k!=='split'||corpTrusted(s),at:d.days.map(n=>s.t+n*day)};
}
function corpForecast(s,target,offer,peek,day=1440){
 const W=7*day,end=s.t+CORP_TERM*day;
 const rows=[],add=(at,amount,label,order=0)=>rows.push({at,amount,label,order});
 for(const e of s.agenda){
  if(e.at<=s.t||e.at>end)continue;
  let amount=0,label='';
  if(e.k==='living'){amount=8000;label='生活費';}
  if(e.k==='lease'&&s.shop.leased){amount=3000;label='攤位租金';}
  if(e.k==='estateHold'){amount=peek(s,e.target)?.hold||0;label=e.target===target?'本棟持有費':'另一棟持有費';}
  if(e.k==='loan'&&s.loan?.left){amount=3500;label='貸款週款';}
  if(e.k==='ws-invoice'&&!s.workshop?.invoice?.[e.job]?.paid){amount=s.workshop?.invoice?.[e.job]?.amount||0;label='修車零件到期款';}
  if(e.k==='eq-power'&&s.gear?.status==='installed'&&s.gear.power){amount=1600;label='自用冰櫃電費';}
  if(e.k==='eq-hire-fee'&&s.gear?.status==='hiring'){amount=2400;label='設備保養費';}
  if(e.k==='ws-hold'&&!s.workshop?.closed){amount=s.workshop?.mode==='sole'?6000:s.workshop?.mode==='partner'?3500:0;label='工位費';}
  if(!amount)continue;
  const series=['living','lease','estateHold','loan','eq-power'].includes(e.k);
  const count=e.k==='loan'?s.loan.left:series?4:1;
  for(let n=0;n<count&&e.at+n*W<=end;n++)add(e.at+n*W,-amount,label);
 }
 offer.at.forEach((a,i)=>add(a,offer.receipts[i],i===0?'企業首款':'企業後續租金',1));
 rows.sort((a,b)=>a.at-b.at||a.order-b.order);
 let cash=s.cash-offer.fitCost,min=cash,first=null;
 if(cash<0)first={at:s.t,amount:cash,label:'簽約支出'};
 for(const r of rows){cash+=r.amount;min=Math.min(min,cash);if(cash<0&&!first)first={at:r.at,amount:cash,label:r.label};}
 return {rows,open:s.cash-offer.fitCost,min,close:cash,first};
}
function corpQueue(s,h,target,c,k,at,more={}){
 h.event(s,'corp:'+target+':'+c.id+':'+k+':'+at,at,'corp-'+k,{target,bid:c.id,...more});
}
function corpClose(s,h,target,reason){
 const p=s.lots[target],c=p.corp;
 if(!c)return;
 p.corpLast={mode:c.mode,received:c.received,spent:c.spent,reason,t:s.t,skipped:c.skipped,returned:c.returned,returnDue:c.returnDue};
 p.corp=null;p.tenant=false;p.rentAt=null;p.vacantUntil=s.t+2*h.DAY;
 s.agenda=s.agenda.filter(e=>!(e.target===target&&e.bid===c.id&&e.k.startsWith('corp-')));
 h.say(s,reason+' 已收 '+corpN(c.received)+'｜已付 '+corpN(c.spent)+'；兩天後可再招租。',c.received?'news':'bill');
}
function corpSlot(s,target,t,method,h){
 const p=s.lots[target],c=p.corp,q=CORP_FIT[method];
 if(!c||c.status!=='setup'||!q||!Object.hasOwn(CORP_FIT,method))return '目前不需或不能再次安排進場。';
 if(p.damage)return '先處理積水；屋況不符，不能驗收。';
 if(s.t+q.minutes>=c.fitBy)return '這個安排會錯過驗收截止。';
 if(!h.dutyAllowed(s,q.prep))return '需要留出本人的工作時間。';
 if(!h.spend(s,q.cash))return '現金不足，不能請工班。';
 c.spent+=q.cash;c.status='fitting';c.fitAt=s.t+q.minutes;
 corpQueue(s,h,target,c,'fitted',c.fitAt);
 if(method==='crew')h.say(s,'工班已出發，約六小時回報。現在可以先處理別的生意。','bill');
 h.advance(s,t+q.prep);h.duty(s,t,s.t);
 return '';
}
function corpAction(s,key,v,h,i){
 if(!['corpSign','corpFit','corpCancel'].includes(key))return null;
 if(s.week||s.orders)return '此企業租約只在自由探索。';
 const t=v?.target,p=s.lots[t];
 if(!p)return '找不到這項物業。';
 const c=p.corp,k=v.mode;
 if(key==='corpSign'){
  if(!corpEligible(s,t,i)||!Object.hasOwn(CORP_TERMS,k))return '需完整的二級商辦或大樓空房；不可重複簽。';
  const d=corpOffer(s,i,k,h.DAY);
  if(!d.can)return '未有準時交貨且已回款的合作紀錄。';
  if(!h.spend(s,d.fitCost))return '可用現金不足，尚未簽約。';
  const id=s.corpId=(s.corpId??0)+1;
  const u=p.corp={id,mode:k,status:d.fit?'setup':'running',fitBy:d.fit?s.t+2*h.DAY:null,
   ends:s.t+CORP_TERM*h.DAY,rents:d.at.map((at,i)=>({at,amount:d.receipts[i],status:'unpaid'})),
   received:0,spent:d.fitCost,skipped:0,returned:0,returnDue:0};
  if(d.fit){
   u.weekValue=Math.floor(i.rent*d.ratio/100);
   for(let n=1;n<=3;n++)corpQueue(s,h,t,u,'check',s.t+n*h.WEEK);
  }
  p.tenant=true;
  u.rents.forEach((q,idx)=>corpQueue(s,h,t,u,'pay',q.at,{receipt:idx}));
  corpQueue(s,h,t,u,'end',u.ends);
  if(u.fitBy)corpQueue(s,h,t,u,'fitby',u.fitBy);
  h.say(s,'已簽「'+d.label+'」，現付 '+corpN(u.spent)+(d.fit?'。須在兩天內完成驗收。':'。首租明天才入帳。'),'bill');return '';
 }
 if(key==='corpCancel'){
  if(!c||c.status!=='setup')return '未開工才能撤回；已入住或施工中的租約按原約處理。';
  corpClose(s,h,t,'已撤回未開工的企業租約；訂料不退。');return '';
 }
 return corpSlot(s,t,s.t,v.by,h);
}
function corpEvent(s,e,h){
 if(!e.k.startsWith('corp-'))return false;
 const p=s.lots[e.target],c=p?.corp;
 if(!c||c.id!==e.bid)return true;
 if(e.k==='corp-fitted'&&c.status==='fitting'&&c.fitAt===e.at){
  if(p.damage){
   c.status='setup';c.fitAt=null;
   h.say(s,'進場遇到積水，驗收沒過。修好後可再排；已付費不退。','bad');
  }else{
   c.status='running';
   h.say(s,'企業驗收完成，租金依原排程入帳；不是當下現金。','good');
  }
 }else if(e.k==='corp-fitby'&&c.status!=='running'){
  corpClose(s,h,e.target,'未在約定日驗收，企業改找別棟，租金未收。');
 }else if(e.k==='corp-check'&&c.status==='running'&&p.damage){
  const tail=c.rents.at(-1);
  c.skipped+=c.weekValue;tail.amount-=c.weekValue;
  h.say(s,'包租例行檢查時建物還在積水，本週 '+corpN(c.weekValue)+' 從期末款扣掉；修好不追補本週。','bad');
 }else if(e.k==='corp-pay'){
  const r=c.rents[e.receipt];
  if(r?.status!=='unpaid'||r.at!==e.at)return true;
  const finalLong=c.mode!=='quick'&&e.receipt===c.rents.length-1;
  if(c.status!=='running'||p.damage&&!finalLong){
   r.status='skipped';
   if(c.mode==='split'){
    c.rents.at(-1).amount+=r.amount;
    h.say(s,'提前款當天無法使用，未先撥。其金額改與期末款一起結算，仍需扣除期間停用。','bill');
   }else{
    c.skipped+=r.amount;
    h.say(s,'收租當日建物仍不能使用，企業不付本期 '+corpN(r.amount)+'。','bad');
   }
  }else{
   r.status='posted';
   if(r.amount>=0){
    h.income(s,r.amount);c.received+=r.amount;
    h.say(s,'企業租金入帳 '+corpN(r.amount)+'，現在是可用現金。','good');
   }else{
    const refund=Math.min(c.received, -r.amount),paid=h.settle(s,refund);
    c.returned+=paid;c.returnDue+=refund-paid;
    h.say(s,'停用扣款超過尾款，須退已領的提前租金 '+corpN(refund)+'；實付 '+corpN(paid)+(refund>paid?'，差額列未付。':'。'),'bad');
   }
  }
 }else if(e.k==='corp-end'){
  corpClose(s,h,e.target,'三週企業租期結束。');
 }
 return true;
}
function corpAgenda(s){
 return Object.entries(s.lots).flatMap(([target,p])=>{
  const c=p.corp;
  if(!c)return [];
  if(c.status!=='running')return [{target,at:c.fitBy,kind:'fit'}];
  const next=c.rents.find(r=>r.status==='unpaid');
  return next?[{target,at:next.at,kind:'pay'}]:[];
 }).sort((a,b)=>a.at-b.at);
}
if(typeof module!=='undefined')module.exports={CORP_FIT,CORP_TERMS,corpEligible,corpOffer,corpForecast,corpAction,corpEvent,corpAgenda};
