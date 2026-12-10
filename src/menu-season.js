'use strict';

const SEASON_MEALS={am:'seasonRice',noon:'seasonLunch',dinner:'seasonFish',pm:'seasonSoup'};
const SEASON_PATTERNS=[
 {name:'老街節・旺場',reason:'老街活動將人潮集中到正餐。早開、班做完整才有機會賣完一箱。',ask:'一般客人多數願意換成限定菜',add:190,spot:24},
 {name:'產量少・社區平日',reason:'市場通知：這批量少，主要是熟客點菜，普通餐需求仍在。',ask:'每個半小時最多 2 位點限定菜',add:280,spot:12},
 {name:'散場客・後段才到',reason:'文化館活動結束才有客人，別把前段走過的客人算進去。',ask:'餐期最後 90 分鐘才有人點限定菜',add:140,spot:24}
];
const SEASON_CASE=36,SEASON_WORK=15,SEASON_INTERVAL=14,SEASON_START=8,SEASON_STEPS=[6,12,24];
const seasonApiStore=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{storeOpen};
const seasonMoney=n=>n.toLocaleString('zh-TW');
const seasonLive=(s,cycle)=>s.store?.seasonPick?.cycle===cycle?s.store.seasonPick:null;
function seasonView(s,h){
 if(!seasonApiStore().storeOpen(s))return null;
 const {DAY,modes,MEALS}=h,x=s.store,day0=Math.floor(x.at/DAY)+SEASON_START;
 let i=Math.max(0,Math.floor((Math.floor(s.t/DAY)-day0)/SEASON_INTERVAL));
 const get=()=>{
  const cycle=day0+i*SEASON_INTERVAL,m=Object.keys(SEASON_MEALS)[i%4],base=cycle*DAY,
    pref=(i+Math.floor(i/4))%SEASON_PATTERNS.length,pattern=SEASON_PATTERNS[pref],id=SEASON_MEALS[m],meal=MEALS[id],band=modes[m];
  const from=base+band.start-90,cut=base+band.start,end=base+band.end;
  return {i,cycle,m,id,meal,pref,pattern,base,from,cut,end,announce:base-2*DAY,spotCut:cut+45,pick:seasonLive(s,cycle)};
 };
 const before=get();
 if(s.t<before.end+1)return before;
 i++;return get();
}
function seasonQuote(s,key,v,h){
 const o=seasonView(s,h);
 if(!o||v?.site!=='market'||v.cycle!==o.cycle)return null;
 let n=key==='menuBook'||key==='menuPick'?SEASON_CASE:v.n,unit=o.meal.cost;
 const p=o.pick,spot=key==='menuSpot',book=key==='menuBook';
 if(spot)unit+=o.pattern.add;
 const cost=n*unit;
 let why='';
 if(book){
  if(p)why='本檔已選整箱或現買。';
  else if(s.t<o.announce||s.t+SEASON_WORK>o.base)why='限公告後、活動日前完成預購。';
 }else{
  const cut=spot?o.spotCut:o.cut;
  if(s.t<o.from||s.t+SEASON_WORK>cut)why='不在市場取貨時間內。';
  else if(s.shifts[o.m]===o.cycle)why='這一班已開過，不能再領限定貨。';
  else if(spot&&(p?.mode==='box'||!SEASON_STEPS.includes(n)||n>o.pattern.spot-(p?.bought??0)))why='已選整箱或此檔現貨不足。';
  else if(!spot&&(!p||p.mode!=='box'||p.state!=='waiting'))why='這檔沒有待領整箱。';
  else if(h.qty(s)+n>72)why='冰櫃空間不足，熟食食材共用 72 份。';
 }
 if(!why&&(s.shift||!h.dutyAllowed(s,SEASON_WORK)))why='先完成當班或休息，需要本人 15 分鐘。';
 const charge=book||spot?cost:0;
 if(!why&&s.cash<charge)why='現金不足。';
 return {...o,key,n,unit,cost,charge,why};
}
function seasonNotice(s,h,title,detail,site='market',kind='news'){
 const n=s.seasonNote=(s.seasonNote??0)+1;
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'menu:'+n,kind:'season',read:false,data:{title,detail,site,at:s.t}});
 s.receipts=s.receipts.slice(0,24);
}
function seasonAction(s,key,v,h){
 if(!['menuBook','menuPick','menuSpot'].includes(key))return null;
 const q=seasonQuote(s,key,v,h);if(!q||q.why)return q?.why??'請到批發市場櫃台看目前檔期。';
 if(q.charge&&!h.spend(s,q.charge))return '現金不足。';
 const x=s.store,t=s.t,ev='menu:'+x.id+':'+q.cycle;
 if(key==='menuBook'){
  x.seasonPick={cycle:q.cycle,mode:'box',state:'waiting',cash:q.cost,bought:SEASON_CASE,sold:0,revenue:0};
  h.event(s,ev+':ready',q.from,'menu-ready',{serial:x.id,cycle:q.cycle});
  // A collection that finishes exactly at the cutoff is allowed, including its own advance.
  h.event(s,ev+':miss',q.cut+1,'menu-miss',{serial:x.id,cycle:q.cycle});
  h.advance(s,t+SEASON_WORK);h.duty(s,t,s.t);
  seasonNotice(s,h,'限定菜整箱已付款',q.meal.name+' 36 份，已付 '+seasonMoney(q.cost)+'。活動日要到市場取貨，沒領不退款。','market','bill');
  return '';
 }
 if(key==='menuPick')x.seasonPick.state='picked';
 else{
  const p=x.seasonPick??null;
  if(p?.cycle!==q.cycle)x.seasonPick={cycle:q.cycle,mode:'spot',state:'picked',cash:0,bought:0,sold:0,revenue:0};
  x.seasonPick.cash+=q.cost;x.seasonPick.bought+=q.n;
 }
 h.advance(s,t+SEASON_WORK);h.duty(s,t,s.t);
 s.stock.push({id:q.id,m:q.m,n:q.n,q:'ready',exp:q.end+1,unitCost:q.unit,season:{serial:x.id,cycle:q.cycle,pref:q.pref,end:q.end}});
 seasonNotice(s,h,key==='menuPick'?'限定菜整箱已入庫':'限定菜現買已入庫',q.meal.name+' '+q.n+' 份，'+(key==='menuPick'?'先前已付，這次不再扣。':'本次實付 '+seasonMoney(q.cost)+'。')+'只能在坡地的這一班販售，收店後不能留到下個檔。','high',key==='menuPick'?'good':'bill');
 return '';
}
function seasonEvent(s,e,h){
 const x=s.store,p=x?.seasonPick;
 if(x?.id!==e.serial||x.state!=='ready'||p?.cycle!==e.cycle||p.state!=='waiting')return;
 if(e.k==='menu-ready')seasonNotice(s,h,'限定菜取貨開始','整箱已付款。到市場親領，不會自動入庫；請在公告截止前留 15 分鐘。');
 if(e.k==='menu-miss')seasonForfeit(s,h,'錯過取貨截止');
}
function seasonForfeit(s,h,why){
 const x=s.store,p=x?.seasonPick;
 if(p?.state!=='waiting')return;
 p.state='missed';
 s.agenda=s.agenda.filter(e=>!(e.k.startsWith('menu-')&&e.serial===x.id&&e.cycle===p.cycle));
 seasonNotice(s,h,'整箱預付未能取貨',why+'，損失先前支付 '+seasonMoney(p.cash)+'，沒有入庫或再次扣款。','market','bad');
}
const seasonLot=(s,b,m,cycle,first)=>!!b.season&&b.m===m&&b.exp>first&&b.season.serial===s.store?.id&&b.season.cycle===cycle;
function seasonStoreQty(s,m,first,cycle){
 return s.stock.reduce((sum,b)=>sum+(b.m===m&&b.exp>first&&b.id!=='commuter'&&(!b.season||seasonLot(s,b,m,cycle,first))?b.n:0),0);
}
function seasonDemand(s,o,n,at){
 if(!o.storeConcept||!n)return 0;
 const b=s.stock.find(b=>seasonLot(s,b,o.m,s.shifts[o.m],at));
 if(!b)return 0;
 const {pref,end}=b.season;
 return Math.min(n,pref===1?2:pref===2&&at<end-90?0:pref===2?8:10);
}
function seasonSold(s,b,n,revenue){
 const p=seasonLive(s,b.season.cycle);if(!p||p.state!=='picked')return;
 p.sold+=n;p.revenue+=revenue;
}
function seasonClose(s,o,h){
 if(!o.storeConcept)return null;
 const p=seasonLive(s,s.shifts[o.m]);
 if(!p||p.state!=='picked'||!s.stock.some(b=>seasonLot(s,b,o.m,p.cycle,s.t))&&!Object.keys(o.byMeal).some(k=>k===SEASON_MEALS[o.m]))return null;
 const special=s.stock.filter(b=>seasonLot(s,b,o.m,p.cycle,s.t));
 const discarded=special.reduce((n,b)=>n+b.n,0);
 s.stock=s.stock.filter(b=>!special.includes(b));
 p.state='settled';
 const margin=p.revenue-p.cash;
 const detail='進 '+p.bought+' 份，實售 '+p.sold+' 份、報廢 '+discarded+' 份。實收 '+seasonMoney(p.revenue)+' 減整批貨款 '+seasonMoney(p.cash)+' ＝ '+seasonMoney(margin)+'（未扣班費與維護）。';
 seasonNotice(s,h,'限定菜結算',detail,'high',margin<0?'bad':'good');
 return {mode:p.mode,sold:p.sold,bought:p.bought,revenue:p.revenue,cash:p.cash,discarded,margin};
}
function seasonExpire(s,goods,h){
 const lots=goods.filter(b=>b.season);
 if(!lots.length)return;
 const p=seasonLive(s,lots[0].season.cycle);
 const n=lots.reduce((t,b)=>t+b.n,0),cost=lots.reduce((t,b)=>t+b.n*b.unitCost,0);
 if(p?.state==='picked')p.state='unsold';
 seasonNotice(s,h,'限定菜未售報廢','剩 '+n+' 份，貨值 '+seasonMoney(cost)+' 已在進貨時付過，不會再扣。','high','bad');
}
if(typeof module!=='undefined')module.exports={SEASON_MEALS,SEASON_PATTERNS,SEASON_CASE,SEASON_WORK,SEASON_STEPS,seasonView,seasonQuote,seasonLive,seasonEvent,seasonAction,seasonForfeit,seasonLot,seasonStoreQty,seasonDemand,seasonSold,seasonClose,seasonExpire};
