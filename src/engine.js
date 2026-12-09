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
 if(b.q==='ready')return mealApi().MEALS[b.id].cost;
 return b.q==='premium'?premiumCost(b.m):modes[b.m].cost;
}
const orderApi=()=>typeof module!=='undefined'&&module.exports?require('./orders.js'):{startOrders,ordersAction,ordersEvent};
function newOrderTrial(){const s=newState();orderApi().startOrders(s);return s;}
function orderHelpers(){return {DAY,WEEK,dutyAllowed,spend,income,settle,event,advance,duty,say,qty};}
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
function settle(s,n){const x=Math.min(s.cash,n);spend(s,x);s.due+=n-x;return x;}
function expire(s){
 const bad=s.stock.filter(b=>b.exp<=s.t&&b.n>0);
 if(bad.length&&s.week){
  measureWeek(s,'expired',bad.reduce((t,x)=>t+x.n,0));measureWeek(s,'waste',bad.reduce((t,x)=>t+x.n*batchValue(x),0));
 }
 s.stock=s.stock.filter(b=>b.exp>s.t&&b.n>0);
 const ready=bad.filter(x=>x.q==='ready').reduce((a,b)=>a+b.n,0);
 const raw=bad.filter(x=>x.q!=='ready').reduce((a,b)=>a+b.n,0);
 if(raw)say(s,raw+' 份未售完的食材到期。已付貨款不回來。','bad');
 if(ready)say(s,ready+' 份熟食到期報廢，已付貨款不退。','bad');
}
function qty(s,m,q){return s.stock.filter(b=>b.exp>s.t&&(!m||b.m===m)&&(!q||(b.q||'basic')===q)).reduce((a,b)=>a+b.n,0);}
function sellStock(s,o,n,tier){
 const catalog=mealApi().MEALS;
 const batches=s.stock.filter(b=>b.m===o.m&&b.exp>s.t&&(tier==='premium'?b.q==='premium':b.q!=='premium')).sort((a,b)=>a.exp-b.exp);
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
   o.total+=use*price;o.cogs+=use*cost;income(s,use*price);
   measureWeek(s,'sold',use);measureWeek(s,'sales',use*price);measureWeek(s,'cogs',use*cost);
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
 if(target==='shop'){equipmentApi().eqDropCold(s);expire(s);}
 const valid=o.policy&&s.t>=o.policy.from&&s.t<o.policy.until;
 s.damage.push({id:'storm:'+s.floods+':'+target,target,amount,cover:valid?Math.min(20000,Math.max(0,amount-6000)):0,claimed:false});
 say(s,(target==='shop'?'河岸攤位':floors[target].name)+'進水，需修繕 '+cashFmt(amount)+'。尚未扣修繕費。','bad');
}
function estateApi(){
 return typeof module!=='undefined'&&module.exports?require('./estate.js'):
   {estateInfo,estateDamage,estateAction,estateEvent};
}
function estateHelpers(){return {DAY,WEEK,dutyAllowed,spend,income,settle,event,advance,duty,say,expire};}
function workshopApi(){return typeof module!=='undefined'&&module.exports?require('./workshop.js'):{wsAction,wsEvent};}
function haulApi(){return typeof module!=='undefined'&&module.exports?require('./haul.js'):{haulAction,haulEvent};}
function equipmentApi(){return typeof module!=='undefined'&&module.exports?require('./equipment.js'):{eqAction,eqEvent,eqCold,eqDropCold,eqRemove};}
function process(s,e){
 if(e.k.startsWith('eq-')&&equipmentApi().eqEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('haul-')&&haulApi().haulEvent(s,e,estateHelpers()))return;
 if(e.k.startsWith('ws-')&&workshopApi().wsEvent(s,e,estateHelpers()))return;
 if(e.k==='car-sale'&&carsApi().carEvent(s,e,carHelpers()))return;
 if(s.orders&&orderApi().ordersEvent(s,e,orderHelpers()))return;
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
   if(s.open&&s.shop.damage)close(s,'雨水進攤，提前打烊。');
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
   const priority=e=>e.k==='weekClose'||e.k==='orderReport'||e.k==='ws-review'||e.k==='corp-end'?3:e.k==='corp-check'||e.k==='corp-pay'||e.k==='eq-hire-pay'||e.k==='corp-fitted'||e.k==='staff-sale'||e.k==='estateSale'||e.k==='tenant'||e.k==='tenant-care'?2:e.k==='storm'?1:0;
   const p=s.agenda.filter(e=>e.at<=to).sort((a,b)=>a.at-b.at||priority(a)-priority(b)||a.id.localeCompare(b.id))[0];
   if(!p)break;
   s.t=p.at;expire(s);s.agenda.splice(s.agenda.indexOf(p),1);process(s,p);
   if(stopStorm&&(p.k==='storm'||p.k==='weekClose'||p.k==='orderReport'))return;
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
function fit(s,key){
 if(!Object.hasOwn(modes,key))return null;
 const m=modes[key],d=Math.floor(s.t/DAY),prep=shiftPrep(s,key);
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
   income(s,9000);s.payroll+=9000;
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
 income(s,6000);s.payroll+=6000;
 say(s,'完成公所備援班 +6,000。晚了三個小時。','good');
 return '';
}
function close(s,why=''){
 if(!s.open)return;
 const x=s.open;
 s.open=null;
 if(x.staff)s.agenda=s.agenda.filter(e=>e.shiftId!==x.id||e.k!=='staff-sale');
 else{
   duty(s,x.begin,s.t);
   if(day(s.t)>day(x.begin))s.restUntil=Math.max(s.restUntil,s.t+360);
 }
 s.lastSale={m:x.m,sold:x.sold,soldBasic:x.soldBasic,soldPremium:x.soldPremium,
   soldReady:x.soldReady,byMeal:{...x.byMeal},cogs:x.cogs,total:x.total,at:s.t,why,staff:x.staff,fee:x.fee};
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
function openShop(s,m,staff=false){
 const w=fit(s,m);
 if(s.open)return '這個攤位還有進行中的營業班。';
 if(!s.shop.leased)return '先租下攤位。';
 if(s.shop.damage)return '攤位還沒修好。';
 if(!w)return '現在不在這種攤的可開店時段。';
 if(s.shifts[m]===w.cycle)return '這個時段的攤已結帳，不能再開一次。';
 if(!qty(s,m))return '先到市場備這一種貨。';
 if(!staff&&!dutyAllowed(s,w.end-s.t))return '這班會撞到休息。先休息、請人顧攤或再安排。';
 const fee=staff?staffFee(s,m):0;
 if(fee&&!spend(s,fee))return '現金不足以預付這班工讀費。';
 measureWeek(s,'staff',fee);measureWeek(s,'shifts',1);
 s.shifts[m]=w.cycle;
 s.open={id:'stall:'+m+':'+w.cycle,m,begin:s.t,first:w.first,end:w.end,sold:0,
   soldBasic:0,soldPremium:0,soldReady:0,byMeal:{},cogs:0,total:0,cust:0,staff,fee};
 if(staff)queueStaff(s);
 say(s,modes[m].name+'攤開門，'+(staff?'工讀已接班，預付 '+cashFmt(fee)+'。':'先備餐，接著等人潮。'),'news');
 return '';
}
function sellSlot(s){
 const o=s.open,m=s.t%DAY,d=Math.floor(s.t/DAY);
 const peak=modes[o.m].peak(m);
 const wave=(d*13+Math.floor(m/30)*7)%3;
 let n=(s.week?weekApi().weekSlot(s,o.m,modes[o.m],s.shifts[o.m],s.t)?.actual:null)??((peak?4:1)+wave+(d%7>=5?1:0)+(weather(s).includes('市集')?2:0));
 if(s.weather>s.t)n=Math.max(0,n-3);
 const premium=sellStock(s,o,Math.floor(n*(peak?.60:.35)),'premium');
 const standard=sellStock(s,o,n-premium,'standard');
 o.cust=n;o.sold+=premium+standard;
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
 if(blocksPlayer(s)&&key!=='stop')return '先完成這一班，或提早收攤。';
 if(key==='stop'){if(!s.open)return '現在沒有營業中的攤。';close(s,'你提早打烊了。');return '';}
 if(key==='workTask')return workTask(s,v);
 if(key==='abortWork'){
   if(!s.shift)return '目前沒有進行中的早班。';
   finishWork(s,'aborted');return '';
 }
 if(s.shift)return '先完成麵包坊差事，或取消這一班。';
 if(typeof key==='string'&&key.startsWith('car')){
  if(s.week||s.orders)return '回到自由探索後才能進行中古車交易。';
  const answer=carsApi().carAction(s,key,v,carHelpers());
  if(answer!==null&&answer!==undefined)return answer;
 }
 if(typeof key==='string'&&key.startsWith('eq')){
  const result=equipmentApi().eqAction(s,key,v,estateHelpers());
  if(result!=null)return result;
 }
 if(typeof key==='string'&&key.startsWith('ws')){
  const haul=haulApi().haulAction(s,key,v,estateHelpers());
  if(haul!=null)return haul;
  const result=workshopApi().wsAction(s,key,v,estateHelpers());
  if(result!=null)return result;
 }
 if(s.orders&&key.startsWith('order')){
  const result=orderApi().ordersAction(s,key,v,orderHelpers());
  if(result!==null&&result!==undefined)return result;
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
   if(!s.shop.leased)return '沒有正在承租的攤位。';
   if(s.open)return '請先收攤，再辦理退租。';
   const repair=s.shop.damage;
   if(repair)s.due+=repair;
   equipmentApi().eqRemove(s);expire(s);
   s.shop={leased:false,damage:0,raised:false,policy:null};
   s.agenda=s.agenda.filter(x=>x.k!=='lease');
   say(s,'已退租。未來不再扣攤租，開攤費不退。'+(repair?'現有修繕 '+cashFmt(repair)+' 列為未付。':''),'bill');return '';
 }
 if(key==='buyMeal'){
   const {MEALS,PREPARED_BUY_MINUTES,PREPARED_BATCHES}=mealApi();
   const {id,n}=v||{};
   if(typeof id!=='string'||!Object.hasOwn(MEALS,id)||!PREPARED_BATCHES.includes(n))return '找不到這項熟食與份數。';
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
   const p=v==='shop'?s.shop:s.lots[v];if(!p||!p.damage)return '地點沒有待修。';
   if(!dutyAllowed(s,120))return '先安排休息，修理需要兩小時。';
   if(!spend(s,p.damage))return '現金不足。先等入帳、上班或找其他周轉。';
   const start=s.t;p.damage=0;advance(s,s.t+120);duty(s,start,s.t);
   if(p.damage) say(s,'原有損傷已修復，但施工途中再遇暴雨，新增 '+cashFmt(p.damage)+' 待修；目前仍不能營業或出租。','bad');
   else say(s,'修好了，可以再營業或繼續出租。','good');
   return '';
 }
 if(key==='loan'){
   if(s.loan&&(s.loan.left>0||s.loan.late>0))return '之前的款還未清償。';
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
if(typeof module!=='undefined')module.exports={newState,newWeek,newOrderTrial,action,shopTick,qty,cashFmt,hh,day,moment,nextClock,dutyAllowed,fit,weather,forecast,places,modes,floors,resale,DAY,WEEK,advance,canStartWork,nextWorkClock,getWorkState,canAid,blocksPlayer,restStatus,shiftPrep,staffFee,premiumCost,premiumPrice};
