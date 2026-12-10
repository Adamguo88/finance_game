'use strict';
const DAY=1440, WEEK=7*DAY;
const weekApi=()=>typeof module!=='undefined'&&module.exports?require('./week.js'):{weekState,weekRecord,weekActive,weekSlot,weekReport,WEEK_FINAL_AT,WEEK_OPEN_CASH,WEEK_MID_BILL};
function newWeek(key){
 const w=weekApi(),s=w.weekState(newState(),key);
 s.log=[{t:s.t,k:'news',s:'七天營運週開跑。起始現金 '+cashFmt(w.WEEK_OPEN_CASH)+'；第 4 天中午付臨時家用，第 8 天清晨結算。'}];
 return s;
}
function measureWeek(s,k,n){if(s.week)weekApi().weekRecord(s,k,n);}
function batchValue(b){
 if(b.pair)return b.unitCost;
 if(b.q==='ready')return b.unitCost??mealApi().MEALS[b.id].cost;
 return b.q==='premium'?premiumCost(b.m):modes[b.m].cost;
}
const supplyApi=()=>typeof module!=='undefined'&&module.exports?require('./supply.js'):{supplyAction,supplyEvent};
const supplyHelpers=()=>({...pulseHelpers(),refund});
const pulseApi=()=>typeof module!=='undefined'&&module.exports?require('./pulse.js'):{pulseAction,pulseEvent,pulseTraffic};
const pulseHelpers=()=>({DAY,WEEK,MEALS:mealApi().MEALS,qty,event,say,spend,dutyAllowed,advance,duty});
const fleetApi=()=>typeof module!=='undefined'&&module.exports?require('./fleet.js'):{fleetAction,fleetEvent};
const carsApi=()=>typeof module!=='undefined'&&module.exports?require('./cars.js'):{carAction,carEvent};
function carHelpers(){return {DAY,WEEK,dutyAllowed,spend,income,settle,event,advance,duty,say};}
const mealApi=()=>typeof module!=='undefined'&&module.exports?require('./shop.js'):{MEALS,PREPARED_BUY_MINUTES,PREPARED_BATCHES};
const cashFmt=n=>new Intl.NumberFormat('zh-TW').format(Math.round(n));
const hh=t=>String(Math.floor((t%DAY)/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const day=t=>Math.floor(t/DAY)+1;
const moment=t=>'第 '+day(t)+' 天 '+hh(t);
const floors={low:{name:'河岸空地',price:22000,rent:4400,repair:18000},high:{name:'坡地空地',price:30000,rent:3200,repair:0}};
const modes={
 am:{name:'早餐',start:330,end:600,price:900,cost:380,prep:30,staff:2800,peak:m=>m>=390&&m<=510},
 noon:{name:'午餐',start:690,end:840,prep:15,staff:1800,peak:m=>m>=720&&m<=780},
 dinner:{name:'晚餐',start:1050,end:1230,prep:15,staff:2400,peak:m=>m>=1080&&m<=1170},
 pm:{name:'宵夜',start:1260,end:1560,price:1150,cost:520,prep:30,staff:3800,peak:m=>m>=1290||m<=60}
};
const places={job:{n:'麵包坊',x:3,y:3,i:'🧺'},market:{n:'批發市場',x:8,y:3,i:'🌽'},shop:{n:'河岸攤位',x:15,y:3,i:'🍳'},cover:{n:'互助保險所',x:20,y:3,i:'☂'},low:{n:'河岸空地',x:6,y:8,i:'🌱'},high:{n:'坡地空地',x:20,y:9,i:'🏡'},hall:{n:'小鎮公所',x:12,y:8,i:'🛎'},dealer:{n:'中古車行',i:'車'},garage:{n:'獨立檢測所',i:'驗'}};
const newState=()=>({t:300,cash:60000,due:0,agenda:[{id:'living:1',at:WEEK+300,k:'living'},{id:'storm:1',at:WEEK+540,k:'storm'}],claims:[],damage:[],weather:0,floods:0,power:0,stock:[],shop:{leased:false,damage:0,raised:false,policy:null},lots:{low:{stage:'empty',damage:0,tenant:false,policy:null},high:{stage:'empty',damage:0,tenant:false,policy:null}},open:null,shifts:{am:null,noon:null,dinner:null,pm:null},lastSale:null,receipts:[],lastWork:0,streak:0,workDay:0,shift:null,lastShift:null,aidDay:0,aidWeek:-1,aidCount:0,restUntil:0,loan:null,payroll:0,earn:0,paid:0,builds:0,log:[{t:300,s:'你帶著 60,000 來到溪谷小鎮。今天要先打工、開攤，還是看地？',k:'news'}],seen:0});
function say(s,txt,k='news'){s.log.unshift({t:s.t,s:txt,k});s.log=s.log.slice(0,60);}
function event(s,id,at,k,extra={}){if(!s.agenda.some(a=>a.id===id))s.agenda.push({id,at,k,...extra});}
function spend(s,n){if(s.cash<n)return false;s.cash-=n;s.paid+=n;return true;}
function income(s,n){s.cash+=n;s.earn+=n;}
function refund(s,n){s.cash+=n;s.paid-=n;}
function settle(s,n){const x=Math.min(s.cash,n);spend(s,x);s.due+=n-x;if(n>x&&s.goal)goalApi().goalRecordDebt(s);return x;}
function expire(s){
 const bad=s.stock.filter(b=>b.exp<=s.t&&b.n>0);
 if(bad.length&&s.week){
  measureWeek(s,'expired',bad.reduce((t,x)=>t+x.n,0));measureWeek(s,'waste',bad.reduce((t,x)=>t+x.n*batchValue(x),0));
 }
 s.stock=s.stock.filter(b=>b.exp>s.t&&b.n>0);
 seasonApi().seasonExpire(s,bad,saleSeasonH());
 const ready=bad.filter(x=>x.q==='ready'&&!x.season).reduce((a,b)=>a+b.n,0);
 const raw=bad.filter(x=>x.q!=='ready').reduce((a,b)=>a+b.n,0);
 if(raw)say(s,raw+' 份未售完的食材到期。已付貨款不回來。','bad');
 if(ready){
  const cc=coopApi(),lost=bad.filter(b=>b.id===cc.COOP_MEAL).reduce((n,b)=>n+b.n,0);
  if(lost&&s.coop)cc.coopNotice(s,coopHelpers(),'通勤批次未售報廢',lost+' 份沒有趕上取餐；先前已付持貨成本 '+cashFmt(lost*mealApi().MEALS[cc.COOP_MEAL].cost)+'，不是再扣一次。','shop','bad');
  say(s,ready+' 份熟食到期報廢，已付貨款不退。','bad');
  if(s.marketPulse&&!s.week){
   const cost=bad.filter(x=>x.q==='ready'&&!x.season).reduce((a,b)=>a+b.n*batchValue(b),0);
   const id='market-waste:'+(s.marketPulse.wasteSeq=(s.marketPulse.wasteSeq??0)+1);
   s.receipts.unshift({id,kind:'food-waste',read:false,data:{at:s.t,n:ready,cost}});
   s.receipts=s.receipts.slice(0,24);
  }
 }
}
function qty(s,m,q){return s.stock.filter(b=>b.exp>s.t&&(!m||b.m===m)&&(!q||(b.q||'basic')===q)).reduce((a,b)=>a+b.n,0);}
function sellStock(s,o,n,tier,wantedId=null,extra=0){
 const catalog=mealApi().MEALS;
 const batches=s.stock.filter(b=>b.m===o.m&&b.exp>s.t&&(tier==='season'?seasonApi().seasonLot(s,b,o.m,s.shifts[o.m],s.t):tier==='counter'?b.q==='ready'&&!b.season&&b.id===wantedId:!b.season&&(tier==='coop'?catalog[b.id]?.contract:tier==='premium'?b.q==='premium':b.q!=='premium'&&!catalog[b.id]?.contract))).sort((a,b)=>a.exp-b.exp);
 let sold=0;
 for(const b of batches){
   if(n<=0)break;
   const use=Math.min(n,b.n),item=b.q==='ready'?catalog[b.id]:null;
   const price=item?item.price:tier==='premium'?premiumPrice(o.m):modes[o.m].price;
   const cost=batchValue(b);
   b.n-=use;n-=use;sold+=use;
   if(item){o.soldReady+=use;o.byMeal[b.id]=(o.byMeal[b.id]||0)+use;}
   else if(tier==='premium')o.soldPremium+=use;
   else o.soldBasic+=use;
   const cover=storeApi().storeCover(o,s.t,DAY);
   if(cover)o.storeCovers=(o.storeCovers??0)+use;
   const net=streetApi().streetIncome(s,o,use,price+cover+extra);
   o.total+=net;o.cogs+=use*cost;income(s,net);
   if(b.season)seasonApi().seasonSold(s,b,use,net);
   if(b.pair)pairApi().pairSold(s,b,use,net);
   measureWeek(s,'sold',use);measureWeek(s,'sales',net);measureWeek(s,'cogs',use*cost);
 }
 s.stock=s.stock.filter(b=>b.n>0);
 return sold;
}
const premiumCost=m=>m==='am'?520:m==='pm'?720:0;
const premiumPrice=m=>m==='am'?1200:m==='pm'?1550:0;
const staffFee=(s,m)=>Object.hasOwn(modes,m)?modes[m].staff:0;
const shiftPrep=(s,m)=>qty(s,m,'ready')>0&&qty(s,m,'ready')===qty(s,m)?15:modes[m]?.prep??30;
const blocksPlayer=s=>!!s.open&&!s.open.staff;
function broke(s,target,amount){
 const o=target==='shop'?s.shop:s.lots[target];
 if(o.damage>0)return;
 o.damage=amount;
 if(target!=='shop'&&depotApi().depotLock(s,target))depotApi().depotRain(s,target,depotH());
 if(target==='shop'){equipmentApi().eqDropCold(s);expire(s);}
 const valid=o.policy&&s.t>=o.policy.from&&s.t<o.policy.until;
 s.damage.push({id:'storm:'+s.floods+':'+target,target,amount,cover:valid?Math.min(20000,Math.max(0,amount-6000)):0,claimed:false});
 say(s,(target==='shop'?'河岸攤位':floors[target].name)+'進水，需修繕 '+cashFmt(amount)+'。尚未扣修繕費。','bad');
}
function estateApi(){
 return typeof module!=='undefined'&&module.exports?require('./estate.js'):
   {estateInfo,estateDamage,estateAction,estateEvent};
}
function estateHelpers(){return {DAY,WEEK,dutyAllowed,spend,income,settle,event,advance,duty,say,expire,estateInfo:(s,k)=>estateApi().estateInfo(s,k)};}
function workshopApi(){return typeof module!=='undefined'&&module.exports?require('./workshop.js'):{wsAction,wsEvent};}
const storeApi=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{storeAction,storeEvent,storeRecord,storeLocked,storeOpen,storeBatches,storeTraffic,storeCover,STORE_STAFF};
const seasonApi=()=>typeof module!=='undefined'&&module.exports?require('./menu-season.js'):{seasonAction,seasonEvent,seasonForfeit,seasonExpire,seasonLot,seasonStoreQty,seasonDemand,seasonSold,seasonClose};
const counterApi=()=>typeof module!=='undefined'&&module.exports?require('./menu-counter.js'):{counterWindow,counterLive,counterApply,counterQty,counterSell};
const counterH=()=>({...storeHelpers(),MEALS:mealApi().MEALS,sell:sellStock});
const saleSeasonH=()=>({...storeHelpers(),MEALS:mealApi().MEALS});
const storeHelpers=()=>({...estateHelpers(),modes,qty});
const pairApi=()=>typeof module!=='undefined'&&module.exports?require('./pair.js'):{pairAction,pairEvent,pairSold,pairUnlock};
const pairHelpers=()=>({...estateHelpers(),qty,modes});
const goalApi=()=>typeof module!=='undefined'&&module.exports?require('./goal.js'):{goalAction,goalEvent,goalAfter,goalSale,goalRecordDebt,goalWages};
const bayletApi=()=>typeof module!=='undefined'&&module.exports?require('./baylet.js'):{bayletAction,bayletEvent,bayletLive};
const relayApi=()=>typeof module!=='undefined'&&module.exports?require('./relay.js'):{relayAction,relayEvent,relayLock,relayCanServe,relayQty,relayFlood,relayCloseSale};
const coopApi=()=>typeof module!=='undefined'&&module.exports?require('./coop.js'):{coopAction,coopEvent,coopSellSize,coopNotice,COOP_MEAL};
const coopHelpers=()=>({...estateHelpers(),qty});
const managerApi=()=>typeof module!=='undefined'&&module.exports?require('./manager.js'):{mgrAction,mgrEvent,mgrLock,mgrRunning};
const auctionApi=()=>typeof module!=='undefined'&&module.exports?require('./auction.js'):{aucAction,aucEvent,aucReserve,aucSellHold};
const auctionH=()=>({...estateHelpers(),refund});
const depotApi=()=>typeof module!=='undefined'&&module.exports?require('./depot.js'):{depotAction,depotEvent,depotLock,depotRain};
const depotH=()=>({...estateHelpers(),refund});
const capacityApi=()=>typeof module!=='undefined'&&module.exports?require('./capacity.js'):{capAction,capacityEvent};
const streetApi=()=>typeof module!=='undefined'&&module.exports?require('./street.js'):{streetTag,streetVisitCount,streetIncome,streetClose,streetAction,streetEvent,streetLock};
const crewApi=()=>typeof module!=='undefined'&&module.exports?require('./crew.js'):{crewAction,crewEvent,crewShopDone,crewReleaseSlots,crewRows};
const riverQty=(s,m)=>s.stock.filter(b=>b.exp>s.t&&(!m||b.m===m)&&!b.season).reduce((a,b)=>a+b.n,0);
const crewHelpers=()=>({...estateHelpers(),modes,qty:riverQty,openCrew:(s,m,fee,term)=>openShop(s,m,true,{fee,term})});
function bridgeAPI(){return typeof module!=='undefined'&&module.exports?require('./bridge.js'):{bridgeActive,bridgeAction,bridgeEvent};}
function cashWaveApi(){return typeof module!=='undefined'&&module.exports?require('./cashwave.js'):{cashAdvanceAction};}
function recoveryApi(){return typeof module!=='undefined'&&module.exports?require('./recovery.js'):{recCase,recEvent,recAction,recLock};}
function pledgeApi(){return typeof module!=='undefined'&&module.exports?require('./pledge.js'):{pledgeAction,pledgeEvent};}
function growthApi(){return typeof module!=='undefined'&&module.exports?require('./growth.js'):{growthAction,growthEvent};}
function haulApi(){return typeof module!=='undefined'&&module.exports?require('./haul.js'):{haulAction,haulEvent};}
function equipmentApi(){return typeof module!=='undefined'&&module.exports?require('./equipment.js'):{eqAction,eqEvent,eqCold,eqDropCold,eqRemove};}
function process(s,e){
 if(e.k==='goals-sample'){const g=s.goal;goalApi().goalEvent(s,e,estateHelpers());if(g?.closed===s.t&&g.state==='won')pairApi().pairUnlock(s,g,pairHelpers());return;}
 if(e.k.startsWith('menu-'))return seasonApi().seasonEvent(s,e,saleSeasonH());
 if(e.k.startsWith('store-'))return storeApi().storeEvent(s,e,storeHelpers());
 if(e.k.startsWith('pair-'))return pairApi().pairEvent(s,e,pairHelpers());
 if(e.k.startsWith('baylet-'))return bayletApi().bayletEvent(s,e,estateHelpers());
 if(e.k.startsWith('relay-'))return relayApi().relayEvent(s,e,estateHelpers());
 if(e.k.startsWith('coop-'))return coopApi().coopEvent(s,e,coopHelpers());
 if(e.k.startsWith('manager-'))return managerApi().mgrEvent(s,e,estateHelpers());
 if(e.k.startsWith('auction-'))return auctionApi().aucEvent(s,e,auctionH());
 if(e.k.startsWith('depot-'))return depotApi().depotEvent(s,e,depotH());
 if(e.k.startsWith('capacity-'))return capacityApi().capacityEvent(s,e,{...estateHelpers(),refund});
 if(e.k.startsWith('street-'))return streetApi().streetEvent(s,e,estateHelpers());
 if(e.k.startsWith('crew-'))return crewApi().crewEvent(s,e,crewHelpers());
 if(e.k==='bridge-due'&&bridgeAPI().bridgeEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('rec-')&&recoveryApi().recEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('pledge-')&&pledgeApi().pledgeEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('growth-')&&growthApi().growthEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('supply-')&&supplyApi().supplyEvent(s,e,supplyHelpers()))return;
 if(e.k.startsWith('pulse-')&&pulseApi().pulseEvent(s,e,pulseHelpers()))return;
 if(e.k.startsWith('eq-')&&equipmentApi().eqEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('haul-')&&haulApi().haulEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('ws-')&&workshopApi().wsEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('fleet-')&&fleetApi().fleetEvent(s,e,carHelpers()))return;
 if(e.k==='car-sale'&&carsApi().carEvent(s,e,carHelpers()))return;
 if(estateApi().estateEvent(s,e,estateHelpers()))return;
 switch(e.k){
 case 'weekHousehold':{
   const amount=weekApi().WEEK_MID_BILL,paid=settle(s,amount);
   say(s,'第 4 天臨時家用 '+cashFmt(amount)+'，實付 '+cashFmt(paid)+(paid<amount?'，差額列未付。':'。'),paid<amount?'bad':'bill');
   break;
 }
 case 'weekClose':{
   const r=weekApi().weekReport(s,s.stock.reduce((sum,b)=>sum+b.n*batchValue(b),0));
   if(r)say(s,'七天營運週結算：'+r.tag+'。小鎮仍可繼續遊玩。','news');
   break;
 }
 case 'staff-sale':if(s.open?.staff&&s.open.id===e.shiftId){if(e.at>=s.open.first)sellSlot(s);if(s.open&&e.at>=s.open.end)close(s);else if(s.open)queueStaff(s);}break;
 case 'bakery-expire':if(s.shift?.id===e.shiftId)finishWork(s,'expired');break;
 case 'living':{const paid=settle(s,8000);say(s,'每週生活費 8,000｜實付 '+cashFmt(paid)+(paid<8000?'，差額轉未付':'')+'。',paid<8000?'bad':'bill');event(s,'living:'+e.at,e.at+WEEK,'living');break;}
 case 'lease':if(s.shop.leased){const paid=settle(s,3000);measureWeek(s,'lease',paid);say(s,'每週攤租 3,000｜實付 '+cashFmt(paid)+'。','bill');event(s,'lease:'+e.at,e.at+WEEK,'lease');}break;
 case 'claim':income(s,e.amount);s.claims=s.claims.filter(c=>c.id!==e.id);say(s,'理賠真正入帳 +'+cashFmt(e.amount)+'，現在可以使用。','good');break;
 case 'loan':if(s.loan&&s.loan.left>0){
  const paid=settle(s,3500);s.loan.left--;s.loan.late+=3500-paid;
  say(s,'週款 3,500｜本期實付 '+cashFmt(paid)+(paid<3500?'，差額轉未付':'')+'。','bill');
  if(s.loan.left>0)event(s,'loan:'+e.at,e.at+WEEK,'loan');
 }break;
 case 'storm':{
   s.floods++;s.weather=s.t+780;s.seen++;
   say(s,'暴雨打進河岸，低地積水，客流也轉弱了。看看受影響的點。','storm');
   if(s.shop.leased)broke(s,'shop',s.shop.raised?12000:24000);
   const damage=estateApi().estateDamage(s,'low');
   if(damage)broke(s,'low',damage);
   if(s.open&&s.open.site!=='high'&&s.shop.damage)close(s,'雨水進攤，提前打烊。');
   relayApi().relayFlood(s,estateHelpers());
   recoveryApi().recCase(s,estateHelpers());
   event(s,'micro:'+s.floods,e.at+4*DAY,'marketday');
   event(s,'storm:'+(s.floods+1),e.at+(11+(s.floods*7)%8)*DAY,'storm');
   break;
 }
 case 'marketday':s.power=s.t+720;say(s,'鎮上辦晚市！接下來 12 小時，尚能營業的攤位人潮增加。','good');break;
 }
}
function weather(s){return s.weather>s.t?'暴雨｜河岸積水':s.power>s.t?'市集｜人潮增加':forecast(s)?'下週期有暴雨預報':'晴朗';}
function forecast(s){return s.agenda.find(e=>e.k==='storm'&&e.at>=s.t&&e.at-s.t<=2*DAY);}
function advance(s,to,stopStorm=false){
 if(to<s.t)return;
 while(true){
   const priority=e=>e.k==='goals-sample'?4:e.k==='baylet-cut'||e.k==='manager-due'||e.k==='manager-end'||e.k==='capacity-cut'||e.k==='street-mid'||e.k==='street-end'||e.k==='crew-end'||e.k==='weekClose'||e.k==='ws-review'||e.k==='corp-end'?3:e.k==='district-fit'||e.k==='district-rent'||e.k==='corp-check'||e.k==='corp-pay'||e.k==='eq-hire-pay'||e.k==='corp-fitted'||e.k==='crew-start'||e.k==='staff-sale'||e.k==='estateSale'||e.k==='tenant'||e.k==='tenant-care'?2:e.k==='storm'?1:0;
   const p=s.agenda.filter(e=>e.at<=to).sort((a,b)=>a.at-b.at||priority(a)-priority(b)||a.id.localeCompare(b.id))[0];
   if(!p)break;
   s.t=p.at;expire(s);s.agenda.splice(s.agenda.indexOf(p),1);
   if(s.goal?.state==='active'){
    const before=s.earn,level=s.lots[p.target]?.level;
    process(s,p);goalApi().goalAfter(s,p,before,level);
   }else process(s,p);
   if(stopStorm&&(p.k==='storm'||p.k==='weekClose'))return;
 }
 s.t=to;expire(s);
}
function nextClock(s,m){return Math.floor(s.t/DAY)*DAY+m+(s.t%DAY>=m?DAY:0);}
function restStatus(s){
 const used=s.t-s.lastWork<360?s.streak:0;
 const remaining=Math.max(0,s.restUntil-s.t);
 return {used,remaining,restUntil:remaining?s.restUntil:0,required:!!remaining,capacityLeft:Math.max(0,720-used)};
}
function dutyAllowed(s,mins){
 const r=restStatus(s);
 return !blocksPlayer(s)&&!r.required&&r.capacityLeft>=mins;
}
function duty(s,start,end){
 if(start-s.lastWork>=360)s.streak=0;
 s.streak+=end-start;s.lastWork=end;
 if(s.streak>=480)s.restUntil=Math.max(s.restUntil,end+360);
}
function fit(s,key,prepOverride){
 if(!Object.hasOwn(modes,key))return null;
 const m=modes[key],d=Math.floor(s.t/DAY),prep=prepOverride??shiftPrep(s,key);
 for(const n of [d-1,d]){
   const a=n*DAY+m.start,b=n*DAY+m.end;
   if(s.t>=a-prep&&s.t<=b-prep-90)return {first:Math.max(a,s.t+prep),end:b,begin:s.t,cycle:n};
 }
 return null;
}
const BAKERY_STEPS=[
 {site:'job',label:'取麵包托盤',mins:30},
 {site:'market',label:'到市場分裝麵包',mins:60},
 {site:'shop',label:'把麵包交給河岸攤位',mins:60},
 {site:'job',label:'回麵包坊結班',mins:30}
];
const bakeryDay=d=>[0,2,4].includes((d-1)%7);
function canStartWork(s){
 const m=s.t%DAY,d=day(s.t);
 return !s.shift&&bakeryDay(d)&&m>=330&&m<=450&&s.workDay!==d&&dutyAllowed(s,180);
}
function nextWorkClock(s){
 if(canStartWork(s))return s.t;
 let a=Math.floor(s.t/DAY)*DAY;
 for(let i=0;i<=14;i++,a+=DAY){
   const d=day(a);
   if(!bakeryDay(d)||d===s.workDay)continue;
   const start=Math.max(a+330,s.t,s.restUntil);
   for(let t=start;t<=a+450;t+=30){
     const used=t-s.lastWork>=360?0:s.streak;
     if(used+180<=720)return t;
   }
 }
 return null;
}
function getWorkState(s){return s.shift;}
function startWork(s){
 const d=day(s.t),m=s.t%DAY;
 if(!bakeryDay(d)||m<330||m>450)return '麵包坊早班只排星期一、三、五，05:30–07:30 開始。';
 if(s.workDay===d)return '今天的早班已排過，等下個班表日再來。';
 if(!canStartWork(s))return '這個時段需要先休息。';
 const id='bakery:'+d,startAt=s.t,endAt=s.t+240;
 s.workDay=d;
 s.shift={id,step:0,expectedSite:'job',label:BAKERY_STEPS[0].label,startAt,endAt,worked:0};
 event(s,'expire:'+id,endAt,'bakery-expire',{shiftId:id});
 say(s,'已排麵包坊早班，先領托盤。完成整趟差事並回店，才結算 9,000。','news');
 return '';
}
function finishWork(s,status){
 const w=s.shift;
 if(!w)return;
 s.shift=null;
 s.lastShift={id:w.id,status};
 s.agenda=s.agenda.filter(e=>e.id!=='expire:'+w.id);
 if(w.worked){
   duty(s,w.startAt,w.startAt+w.worked);
   s.lastWork=s.t;
 }
 if(status==='paid'){
   income(s,9000);s.payroll+=9000;if(s.goal)goalApi().goalWages(s,9000);
   say(s,'麵包坊確認送件，當班工資 +9,000。','good');
 }else{
   say(s,status==='aborted'?'取消麵包坊早班，當天不能再接，沒有領薪。':'早班已逾時，沒有領薪。','bad');
 }
}
function workTask(s,site){
 const w=s.shift;
 if(!w)return '目前沒有進行中的早班。';
 const step=BAKERY_STEPS[w.step];
 if(site!==step.site)return '還沒到正確地點：'+step.label+'。';
 if(s.t+step.mins>=w.endAt)return '來不及完成，請取消此班。';
 advance(s,s.t+step.mins);w.worked+=step.mins;w.step++;
 const next=BAKERY_STEPS[w.step];
 if(!next){finishWork(s,'paid');return '';}
 w.expectedSite=next.site;w.label=next.label;
 say(s,'完成：'+step.label+'。下一站：'+next.label+'。','news');
 return '';
}
function canAid(s){
 const d=day(s.t),week=Math.floor((d-1)/7);
 return s.cash<18000&&s.aidDay!==d&&(s.aidWeek!==week||s.aidCount<2)&&dutyAllowed(s,180);
}
function workAid(s){
 const d=day(s.t),week=Math.floor((d-1)/7);
 if(s.cash>=18000)return '備援班留給現金不足 18,000 的玩家。';
 if(s.aidWeek===week&&s.aidCount>=2)return '這週的兩次備援班已用完。';
 if(s.aidWeek!==week){s.aidWeek=week;s.aidCount=0;}
 if(!dutyAllowed(s,180))return '這個時段需要先休息。';
 if(s.aidDay===d)return '今天已領過備援班，明天還能來。';
 s.aidDay=d;s.aidCount++;
 const a=s.t;advance(s,a+180);duty(s,a,s.t);
 income(s,6000);s.payroll+=6000;if(s.goal)goalApi().goalWages(s,6000);
 say(s,'完成公所備援班 +6,000。晚了三個小時。','good');
 return '';
}
function close(s,why=''){
 if(!s.open)return;
 const x=s.open;
 s.open=null;
 if(x.coveredBy==='crew')crewApi().crewShopDone(s,x,crewHelpers());
 if(x.street)streetApi().streetClose(s,x,estateHelpers());
 if(x.site==='high'&&!x.storeConcept)relayApi().relayCloseSale(s,x);
 const menuClose=seasonApi().seasonClose(s,x,saleSeasonH());
 storeApi().storeRecord(s,x,storeHelpers());
 if(s.goal)goalApi().goalSale(s,x);
 if(x.staff)s.agenda=s.agenda.filter(e=>e.shiftId!==x.id||e.k!=='staff-sale');
 else{
   duty(s,x.begin,s.t);
   if(day(s.t)>day(x.begin))s.restUntil=Math.max(s.restUntil,s.t+360);
 }
 s.lastSale={m:x.m,sold:x.sold,soldBasic:x.soldBasic,soldPremium:x.soldPremium,
   soldReady:x.soldReady,byMeal:{...x.byMeal},cogs:x.cogs,total:x.total,at:s.t,why,staff:x.staff,fee:x.fee,...(x.site==='high'?{site:'high'}:{}),...(x.storeConcept?{store:{concept:x.storeConcept,seats:x.storeCovers??0}}:{}),...(x.street?{street:{...x.street}}:{}),...(menuClose?{season:menuClose}:{}),...(x.counter?{counter:{...x.counterResults,spent:x.counter.paid}}:{})};
 s.receipts.unshift({id:x.id,read:false,data:s.lastSale});s.receipts=s.receipts.slice(0,24);
 const bits=x.soldPremium?'（其中優選 '+x.soldPremium+' 份）':'';
 const ready=x.soldReady?'；熟食 '+x.soldReady+' 份':'';
 const paid=x.staff?'；已預扣工讀費 '+cashFmt(x.fee)+' 不退':'';
 say(s,(why||'這班結束。')+'售出 '+x.sold+' 份'+bits+'，實收 '+cashFmt(x.total)+'，剩下 '+qty(s,x.m)+' 份'+ready+paid+'。','good');
}
function queueStaff(s){
 const o=s.open;
 const at=nextSaleStep(s,o);
 event(s,'staff-sale:'+o.id+':'+at,at,'staff-sale',{shiftId:o.id});
}
function openShop(s,m,staff=false,crew=null,site='shop'){
 const hilly=site==='high',r=relayApi(),store=storeApi(),formal=hilly&&store.storeOpen(s),desk=counterApi();
 const chosen=formal?desk.counterLive(s,m,desk.counterWindow(s,m,counterH())?.cycle):null;
 const w=fit(s,m,crew?modes[m]?.prep:chosen?15:undefined),plan=chosen&&w?.cycle===chosen.cycle?chosen:null;
 if(s.open)return '這個攤位還有進行中的營業班。';
 if(!formal&&!s.shop.leased)return '先租下攤位。';
 if(hilly&&!formal&&!r.relayCanServe(s))return '須待坡地備援完工，且原河岸攤真的待修。';
 if(!hilly&&s.shop.damage)return '攤位還沒修好。';
 if(!w)return '現在不在這種攤的可開店時段。';
 if(!crew&&crewApi().crewRows(s).some(x=>x.cycle===w.cycle&&x.m===m))return '這餐已交張雅雯排班。可先到排班簿取消，再自己開或找臨時工。';
 if(s.shifts[m]===w.cycle)return '這個時段的攤已結帳，不能再開一次。';
 if(plan){
  const seasonal=s.stock.some(b=>seasonApi().seasonLot(s,b,m,w.cycle,w.first));
  if(!desk.counterQty(s,plan,w.first)&&!seasonal)return '這班配菜到開賣時沒有可用貨。到市場補貨，或撤下菜單再用普通貨。';
 }else if(!(formal?seasonApi().seasonStoreQty(s,m,w.first,w.cycle):hilly?r.relayQty(s,m,w.first):riverQty(s,m)))return '先到市場備可在這裡賣的貨。';
 if(!staff&&!dutyAllowed(s,w.end-s.t))return '這班會撞到休息。先休息、請人顧攤或再安排。';
 const fee=crew?.fee??(staff?staffFee(s,m)+(formal?store.STORE_STAFF:0):0);
 if(fee&&!spend(s,fee))return '現金不足以預付這班工讀費。';
 measureWeek(s,'staff',fee);measureWeek(s,'shifts',1);
 s.shifts[m]=w.cycle;
 s.open={id:'stall:'+m+':'+w.cycle,m,begin:s.t,first:w.first,end:w.end,sold:0,
   soldBasic:0,soldPremium:0,soldReady:0,byMeal:{},cogs:0,total:0,cust:0,staff,fee,...(hilly?{site}:{}),...(formal?{storeConcept:s.store.concept}:{}),...(crew?{coveredBy:'crew',crewTerm:crew.term}:{})};
 if(plan){s.open.counter={...plan,targets:[...plan.targets]};s.open.counterResults={quick:0,signature:0,switched:0,missed:0};}
 const street=!hilly&&streetApi().streetTag(s,m);if(street)s.open.street=street;
 if(staff)queueStaff(s);
 say(s,(hilly?'坡地':'')+modes[m].name+'攤開門，'+(staff?'工讀已接班，預付 '+cashFmt(fee)+'。':'先備餐，接著等人潮。'),'news');
 return '';
}
function sellSlot(s){
 const o=s.open,m=s.t%DAY,d=Math.floor(s.t/DAY);
 const peak=modes[o.m].peak(m);
 const wave=(d*13+Math.floor(m/30)*7)%3;
 let n=(s.week?weekApi().weekSlot(s,o.m,modes[o.m],s.shifts[o.m],s.t)?.actual:null)??((peak?4:1)+wave+(d%7>=5?1:0)+(weather(s).includes('市集')?2:0));
 n=Math.max(0,n+pulseApi().pulseTraffic(s,o.m,{DAY})+streetApi().streetVisitCount(s,o));
 if(o.site==='high')n=Math.max(0,n-1+storeApi().storeTraffic(o,s.t,DAY));
 if(s.weather>s.t)n=Math.max(0,n-(o.site==='high'?1:3));
 const premium=o.counter?0:sellStock(s,o,Math.floor(n*(peak?.60:.35)),'premium');
 const wanted=seasonApi().seasonDemand(s,o,n-premium,s.t);
 const special=wanted?sellStock(s,o,wanted,'season'):0;
 const standard=o.counter?counterApi().counterSell(s,o,n-premium-special,counterH()):sellStock(s,o,n-premium-special,'standard');
 const reserved=o.site==='high'?0:coopApi().coopSellSize(s,o,{DAY});
 const club=reserved?sellStock(s,o,reserved,'coop'):0;
 o.cust=n+club;o.sold+=premium+special+standard+club;
}
const nextSaleStep=(s,o)=>Math.min(o.end,s.t+30,s.t<o.first?o.first:Infinity);
function shopTick(s){
 const o=s.open;if(!o||o.staff)return;
 advance(s,nextSaleStep(s,o));
 if(s.open!==o)return;
 if(s.t>=o.first)sellSlot(s);
 if(s.t>=o.end)close(s);
}
function action(s,key,v){
 if(s.goal?.state!=='active')return actionCore(s,key,v);
 const before=s.due,result=actionCore(s,key,v);
 if(!result&&(s.due>before||['loan','brTake','brRenew'].includes(key)))goalApi().goalRecordDebt(s);
 return result;
}
function actionCore(s,key,v){
 if(blocksPlayer(s)&&key!=='stop')return '先完成這一班，或提早收攤。';
 if(key==='stop'){if(!s.open)return '現在沒有營業中的攤。';close(s,'你提早打烊了。');return '';}
 if(key==='workTask')return workTask(s,v);
 if(key==='abortWork'){
   if(!s.shift)return '目前沒有進行中的早班。';
   finishWork(s,'aborted');return '';
 }
 if(s.shift)return '先完成麵包坊差事，或取消這一班。';
 if(typeof key==='string'&&key.startsWith('br')){const a=bridgeAPI().bridgeAction(s,key,v,estateHelpers());if(a!==null)return a;}
 if(key==='relayOpen'||key==='relayHire')return v?.site==='high'?openShop(s,v.m,key==='relayHire',null,'high'):'只能到坡地備援店開門。';
 if(key.startsWith('relay')){const r=relayApi().relayAction(s,key,v,estateHelpers());if(r!==null)return r;}
 if(key==='storeOpen'||key==='storeHire')return v?.site==='high'&&storeApi().storeOpen(s)?openShop(s,v.m,key==='storeHire',null,'high'):'坡地正式店尚不可使用。';
 if(key.startsWith('store')){
  const q=storeApi().storeAction(s,key,v,storeHelpers());
  if(q!==null){if(!q&&key==='storeExit'){seasonApi().seasonForfeit(s,saleSeasonH(),'坡地正式店已撤出');const old=s.stock.filter(b=>b.season?.serial===s.store.id);s.stock=s.stock.filter(b=>!old.includes(b));seasonApi().seasonExpire(s,old,saleSeasonH());}return q;}
 }
 if(key.startsWith('counter')){const q=counterApi().counterApply(s,key,v,counterH());if(q!==null)return q;}
 if(key.startsWith('menu')){const q=seasonApi().seasonAction(s,key,v,saleSeasonH());if(q!==null)return q;}
 if(key.startsWith('pair')){const r=pairApi().pairAction(s,key,v,pairHelpers());if(r!==null)return r;}
 if(key.startsWith('goals')){const r=goalApi().goalAction(s,key,v,estateHelpers());if(r!==null)return r;}
 if(key.startsWith('baylet')){const r=bayletApi().bayletAction(s,key,v,estateHelpers());if(r!==null)return r;}
 if(bayletApi().bayletLive(s)&&['mgrSign','capSign','wsGrowExit'].includes(key))return '已把自有工位讓給別人，點清交回後才能使用。';
 if(key.startsWith('coop')){const r=coopApi().coopAction(s,key,v,coopHelpers());if(r!==null)return r;}
 if(key.startsWith('mgr')){const r=managerApi().mgrAction(s,key,v,estateHelpers());if(r!==null)return r;}
 if(managerApi().mgrLock(s)&&['capSign','wsGrowExit'].includes(key))return '店長試營仍保留工位，先結束才可交割或簽另一張約。';
 if(managerApi().mgrRunning(s)&&['wsGrowInspect','wsGrowAccept'].includes(key))return '試營已替換本週散案；請到店長簿看。';
 if(key.startsWith('auc')){const r=auctionApi().aucAction(s,key,v,auctionH());if(r!==null)return r;}
 if(key.startsWith('dp')){const r=depotApi().depotAction(s,key,v,depotH());if(r!==null)return r;}
 if(key.startsWith('cap')){const r=capacityApi().capAction(s,key,v,{...estateHelpers(),refund});if(r!==null)return r;}
 if(key.startsWith('st')){const r=streetApi().streetAction(s,key,v,estateHelpers());if(r!==null)return r;}
 if(key.startsWith('crew')){const r=crewApi().crewAction(s,key,v,crewHelpers());if(r!==null)return r;}
 if(key==='cwAdvance')return cashWaveApi().cashAdvanceAction(s,key,v,estateHelpers());
 if(typeof key==='string'&&key.startsWith('rec')){
  const a=recoveryApi().recAction(s,key,v,estateHelpers());if(a!==null)return a;
 }
 if(typeof key==='string'&&key.startsWith('supply')){
  const result=supplyApi().supplyAction(s,key,v,supplyHelpers());if(result!==null)return result;
 }
 if(typeof key==='string'&&key.startsWith('pulse')){
  const result=pulseApi().pulseAction(s,key,v,pulseHelpers());if(result!==null)return result;
 }
 if(typeof key==='string'&&key.startsWith('car')){
  if(s.week)return '回到自由探索後才能進行中古車交易。';
  const fleet=fleetApi().fleetAction(s,key,v,carHelpers());
  if(fleet!=null)return fleet;
  const answer=carsApi().carAction(s,key,v,carHelpers());
  if(answer!==null&&answer!==undefined)return answer;
 }
 if(typeof key==='string'&&key.startsWith('eq')){
  const result=equipmentApi().eqAction(s,key,v,estateHelpers());
  if(result!=null)return result;
 }
 if(typeof key==='string'&&key.startsWith('ws')){
  const pledge=pledgeApi().pledgeAction(s,key,v,estateHelpers());
  if(pledge!==null)return pledge;
  const growth=growthApi().growthAction(s,key,v,estateHelpers());
  if(growth!==null)return growth;
  const haul=haulApi().haulAction(s,key,v,estateHelpers());
  if(haul!=null)return haul;
  const result=workshopApi().wsAction(s,key,v,estateHelpers());
  if(result!=null)return result;
 }
 if(key==='wait'){if(!Number.isFinite(v)||v<s.t||v>s.t+31*DAY)return '時間不正確。';advance(s,v,true);return '';}
 if(key==='rest'){advance(s,s.t+360);s.restUntil=Math.min(s.restUntil,s.t);return '';}
 if(key==='work')return startWork(s);
 if(key==='aid')return workAid(s);
 if(key==='lease'){
   if(s.shop.leased)return '你已租下這個攤位。';
   if(!spend(s,12000))return '還缺開攤費。';
   s.shop.leased=true;measureWeek(s,'lease',12000);event(s,'lease:first',s.week&&!s.week.report?weekApi().WEEK_FINAL_AT:s.t+WEEK,'lease');say(s,'你租下河岸攤位，改掛上自己的招牌。','good');return '';
 }
 if(key==='release'){
   if(recoveryApi().recLock(s,'shop'))return '共修已啟動，先處理這次攤位損傷再退租。';
   if(!s.shop.leased)return '沒有正在承租的攤位。';
   if(s.open)return '請先收攤，再辦理退租。';
   const repair=s.shop.damage;
   if(repair)s.due+=repair;
   equipmentApi().eqRemove(s);expire(s);
   crewApi().crewReleaseSlots(s,crewHelpers());
   s.shop={leased:false,damage:0,raised:false,policy:null};
   s.agenda=s.agenda.filter(x=>x.k!=='lease');
   say(s,'已退租。未來不再扣攤租，開攤費不退。'+(repair?'現有修繕 '+cashFmt(repair)+' 列為未付。':''),'bill');return '';
 }
 if(key==='buyMeal'){
   const {MEALS,PREPARED_BUY_MINUTES,PREPARED_BATCHES}=mealApi();
   const {id,n}=v||{};
   if(typeof id!=='string'||!Object.hasOwn(MEALS,id)||(MEALS[id].contract||MEALS[id].special||MEALS[id].planOnly)||!storeApi().storeBatches(s).includes(n))return '找不到這項熟食與份數。';
   if(!dutyAllowed(s,PREPARED_BUY_MINUTES))return '需要先休息再進貨。';
   const m=MEALS[id];
   if(qty(s)+n>72)return '熟食與食材共用冰櫃，最多裝 72 份。';
   if(!spend(s,m.cost*n))return '可用現金不足。';
   measureWeek(s,'stock',m.cost*n);
   const at=s.t;advance(s,at+PREPARED_BUY_MINUTES);duty(s,at,s.t);
   s.stock.push({m:m.m,q:'ready',id,n,exp:s.t+DAY});
   say(s,'進貨 '+m.name+' '+n+' 份，支出 '+cashFmt(m.cost*n)+'。供'+modes[m.m].name+'攤販售。','bill');
   return '';
 }
 if(key==='stock'){
   const {m,n,q='basic'}=v||{};
   if(!['am','pm'].includes(m)||!['basic','premium'].includes(q)||!(q==='premium'?[12,24]:[12,24,36]).includes(n)||!dutyAllowed(s,30))return '可先休息，再選備貨量。';
   if(qty(s)+n>72)return '冰櫃最多裝 72 份。';
   const cost=(q==='premium'?premiumCost(m):modes[m].cost)*n;
   if(!spend(s,cost))return '手上的錢不夠配這批貨。';
   measureWeek(s,'stock',cost);
   const at=s.t;advance(s,s.t+30);duty(s,at,s.t);
   const cold=equipmentApi().eqCold(s),base=s.t+2*DAY;
   s.stock.push({m,n,q,exp:base+(cold?DAY:0),...(cold?{coldBase:base}:{})});
   say(s,'進了 '+n+' 份'+modes[m].name+(q==='premium'?'優選':'')+'食材，'+(cold?'冰櫃供電時可存三天。':'兩天內用掉。'),'bill');return '';
 }
 if(key==='open'||key==='hire')return openShop(s,v,key==='hire');
 if(key==='raise'){
   if(!s.shop.leased||s.shop.raised||s.shop.damage)return '須先有正常營業的攤位，避免重複施工。';
   if(!dutyAllowed(s,120)||!spend(s,4500))return '需要 4,500 和兩小時。';
   const at=s.t;advance(s,s.t+120);duty(s,at,s.t);s.shop.raised=true;say(s,'裝了高架收納，下次進水的修繕額降低。','good');return '';
 }
 if(key==='districtSale'&&s.lots[v?.target??v]?.lease?.prepaid)return '已收這期租金，先完成本期確認才可交割。';
 if((key==='sell'||key==='districtSale')&&(v?.target??v)==='low'&&recoveryApi().recLock(s,'low'))return '共修已啟動，先處理這次修繕再交割。';
 const estateTarget=v?.target??v;
 if(key==='lot'&&auctionApi().aucReserve(s,estateTarget))return '標售保留中，不能再按原空地價買這塊。';
 if(['sell','districtSale'].includes(key)&&auctionApi().aucSellHold(s,estateTarget))return '標售商辦啟用後前 14 天不得掛售。';
 if(storeApi().storeLocked(s,estateTarget)&&(['rent','sell','upgrade','corpSign','tenantDeal'].includes(key)||key.startsWith('district')))return '坡地屋是正式店，請撤出再轉用途。';
 if(relayApi().relayLock(s,estateTarget)&&(['rent','sell','upgrade','corpSign','tenantDeal'].includes(key)||key.startsWith('district')))return '坡地屋正作備援用途，請先撤出才能出租、改建或賣出。';
 if(depotApi().depotLock(s,estateTarget)&&(['rent','sell','upgrade','corpSign','tenantDeal'].includes(key)||key.startsWith('district')))return '備件倉占用房屋。先在工坊停用，之後才能出租、改建或出售。';
 if(streetApi().streetLock(s,estateTarget)&&(['rent','sell','upgrade','corpSign','tenantDeal'].includes(key)||key.startsWith('district')))return '戲院街暫用期間不可另租、翻修或賣出。可先去公所退出。';
 const estateResult=estateApi().estateAction(s,key,v,estateHelpers());
 if(estateResult!=null)return estateResult;
 if(key==='cover'){
   const p=v==='shop'?s.shop:s.lots[v];
   if(!p||(v==='shop'?!p.leased:p.stage!=='ready'))return '先持有可用物件。';
   if(p.policy&&s.t<p.policy.until)return '目前已購買這項保障。';
   if(!spend(s,2800))return '保費不足。';
   p.policy={from:s.t+DAY,until:s.t+15*DAY};
   say(s,'已投保，要等一天生效。只處理直接淹水損失。','news');return '';
 }
 if(key==='claim'){
   const p=s.damage.find(x=>x.id===v&&x.cover>0&&!x.claimed);if(!p)return '沒有這件可申請的理賠。';
   p.claimed=true;
   const e={id:'claim:'+p.id,at:s.t+WEEK,amount:p.cover};s.claims.push(e);event(s,e.id,e.at,'claim',{amount:e.amount});
   say(s,'已送 '+cashFmt(p.cover)+' 理賠，預計 '+moment(e.at)+' 入帳。','news');return '';
 }
 if(key==='repair'){
   if(recoveryApi().recLock(s,v))return '這次是共修案件，到公所安排同一位師傅，不能重複用舊修復。';
   const p=v==='shop'?s.shop:s.lots[v];if(!p||!p.damage)return '地點沒有待修。';
   if(!dutyAllowed(s,120))return '先安排休息，修理需要兩小時。';
   if(!spend(s,p.damage))return '現金不足。先等入帳、上班或找其他周轉。';
   const start=s.t;p.damage=0;advance(s,s.t+120);duty(s,start,s.t);
   if(p.damage) say(s,'原有損傷已修復，但施工途中再遇暴雨，新增 '+cashFmt(p.damage)+' 待修；目前仍不能營業或出租。','bad');
   else say(s,'修好了，可以再營業或繼續出租。','good');
   return '';
 }
 if(key==='loan'){
   if(bridgeAPI().bridgeActive(s))return '先還清短借才能使用原有週款，不能疊借。';   if(s.loan&&(s.loan.left>0||s.loan.late>0))return '之前的款還未清償。';
   if(s.due>0)return '你有未付款。先處理它，再申請新的周轉。';
   s.loan={left:6,late:0};income(s,18000);s.earn-=18000;event(s,'loan:first',s.t+WEEK,'loan');
   say(s,'收到周轉 18,000；自一週後每週 3,500，共 6 期。這不是收入。','bill');return '';
 }
 if(key==='pay'){
   if(s.due<=0||!s.cash)return '目前沒有可支付的未付項目。';
   const paid=Math.min(s.cash,s.due);spend(s,paid);s.due-=paid;
   if(s.loan)s.loan.late=Math.max(0,s.loan.late-paid);
   say(s,'補付 '+cashFmt(paid)+'，其餘不會被免除。','good');return '';
 }
 return '這個行動沒有開放。';
}
function resale(s,v){return estateApi().estateInfo(s,v)?.saleValue??0;}
if(typeof module!=='undefined')module.exports={newState,newWeek,action,shopTick,qty,cashFmt,hh,day,moment,nextClock,dutyAllowed,fit,weather,forecast,places,modes,floors,resale,DAY,WEEK,advance,canStartWork,nextWorkClock,getWorkState,canAid,blocksPlayer,restStatus,shiftPrep,staffFee,premiumCost,premiumPrice};
