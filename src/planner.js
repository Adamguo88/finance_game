'use strict';

// Read-only derivation unless a player explicitly toggles a meal plan.
// No planner task can advance clocks, buy, accept a contract, or settle accounts.
const PLAN_FOOD={am:{market:'ingredients',raw:'am'},noon:{market:'lunch'},dinner:{market:'dinner'},pm:{market:'ingredients',raw:'pm'}};
const plannerPair=()=>typeof module!=='undefined'&&module.exports?require('./pair.js'):{PAIR_MEALS,PAIR_MIN};
const plannerGoals=()=>typeof module!=='undefined'&&module.exports?require('./goal.js'):{goalLive,goalRows,GOAL_LABEL};
const plannerBaylet=()=>typeof module!=='undefined'&&module.exports?require('./baylet.js'):{bayletLive,bayletHold};
const plannerSeason=()=>typeof module!=='undefined'&&module.exports?require('./menu-season.js'):{seasonView,seasonStoreQty,SEASON_WORK};
const plannerShop=()=>typeof module!=='undefined'&&module.exports?require('./shop.js'):{MEALS};
const plannerCounter=()=>typeof module!=='undefined'&&module.exports?require('./menu-counter.js'):{counterLive,counterQty,counterWindow};
const plannerStore=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{storeOpen};
const plannerRelay=()=>typeof module!=='undefined'&&module.exports?require('./relay.js'):{relayCanServe,relayQty};
const plannerAuction=()=>typeof module!=='undefined'&&module.exports?require('./auction.js'):{aucReadOK,AUCTION_DAY};
const plannerStreet=()=>typeof module!=='undefined'&&module.exports?require('./street.js'):{streetPhase,streetLeaseSite,streetEligible,STREET_START_DAY};
const plannerPulse=()=>typeof module!=='undefined'&&module.exports?require('./pulse.js'):{pulseView};
const plannerCrew=()=>typeof module!=='undefined'&&module.exports?require('./crew.js'):{crewRows};
const planNum=n=>n.toLocaleString('zh-TW');
function planTracked(s,k){
 if(Object.hasOwn(s.mealPlan??{},k))return s.mealPlan[k];
 return s.open?.m===k||s.shifts[k]!=null||!!s.store?.counter?.[k]||s.stock.some(b=>b.m===k&&b.n>0&&b.exp>s.t);
}
function planToggle(s,k){
 if(!Object.hasOwn(PLAN_FOOD,k))return false;
 const value=!planTracked(s,k);
 s.mealPlan??={};s.mealPlan[k]=value;return true;
}
function planMeal(s,k,h){
 const now=s.t,m=h.modes[k],day=Math.floor(now/h.DAY),open=s.open,relay=plannerRelay(),fallback=relay.relayCanServe(s),formal=plannerStore().storeOpen(s),site=fallback||formal?'high':'shop';
 const high=site==='high';
 if(open?.m===k)return {id:'food:'+k,group:'food',label:m.name+'｜'+(open.staff?'員工正在顧攤':'本人正在顧攤'),
  summary:'今天這班已收 '+planNum(open.total)+'。員工班可離開；自己顧攤要先完成。',at:open.end,target:open.site??'shop'};
 if(!s.shop.leased&&!formal){
  return {id:'food:'+k,group:'food',label:m.name+'｜先看攤位',summary:'還沒租攤位。帶路不會簽租約。',target:'shop',urgent:true};
 }
 if(s.shop.damage&&!high){
  return {id:'food:'+k,group:'food',label:m.name+'｜攤位待修',summary:'積水修好才可開門。仍可先查帳或安排其他事。',target:'shop'};
 }
 const booked=plannerCrew().crewRows(s).find(x=>x.m===k);
 if(booked&&high)return {id:'crew:'+k,group:'food',label:m.name+'｜原班仍排在河岸',summary:'到原排班簿取消後，再到坡地開。這一班不會自己轉到坡地。',at:booked.start,target:'shop',arrival:'crew',urgent:true};
 if(booked){
  const n=s.stock.reduce((sum,b)=>sum+(b.m===k&&!b.season&&b.exp>booked.first?b.n:0),0),shop=PLAN_FOOD[k];
  return {id:'crew:'+k,group:'food',label:m.name+'｜雅雯已排班'+(n?'':'，需補貨'),summary:n?'預計可用 '+n+' 份，能開門才扣班費 '+planNum(booked.fee)+'。':'到開門時存貨不足，不會替你買貨。',
   at:booked.start,target:n?'shop':'market',arrival:n?'crew':null,market:n?null:shop.market,ingredient:n?null:shop.raw,urgent:booked.start-now<=180};
 }
 const desk=plannerCounter(),wplan=formal?desk.counterWindow(s,k,h):null,menu=wplan?desk.counterLive(s,k,wplan.cycle):null;
 const window=h.fit(s,k,menu?15:undefined);
 const ready=window&&s.shifts[k]!==window.cycle;
 let targetAt=ready?now:null,first=ready?window.first:null;
 if(targetAt===null){
  const prep=menu?15:h.shiftPrep(s,k);
  for(let cycle=day-1;cycle<=day+2;cycle++){
   const earliest=cycle*h.DAY+m.start-prep,latest=cycle*h.DAY+m.end-prep-90;
   if(s.shifts[k]===cycle||latest<now)continue;
   targetAt=Math.max(now,earliest);first=Math.max(cycle*h.DAY+m.start,targetAt+prep);break;
  }
 }
 if(targetAt===null)return null;
 const targetCycle=window?.cycle??Math.floor((first-m.start)/h.DAY);
 const qty=menu?desk.counterQty(s,menu,first)+s.stock.filter(b=>b.season?.cycle===targetCycle&&b.season?.serial===s.store.id&&b.m===k&&b.exp>first).reduce((sum,b)=>sum+b.n,0):formal?plannerSeason().seasonStoreQty(s,k,first,targetCycle):high?relay.relayQty(s,k,first):s.stock.filter(b=>b.m===k&&!b.season&&b.exp>first&&(b.id!=='commuter'||first%h.DAY<480)).reduce((n,b)=>n+b.n,0);
 if(!qty)return {id:'food:'+k,group:'food',label:m.name+'｜先補貨',summary:'開攤時沒有可用存貨。查看對應餐期的商品；已有過期前的貨，要留意保存期。',
  target:'market',arrival:menu?'counter':null,market:PLAN_FOOD[k].market,ingredient:menu?k:PLAN_FOOD[k].raw,at:targetAt,urgent:targetAt-now<=180};
 if(ready)return {id:'food:'+k,group:'food',label:m.name+'｜可以準備開攤',summary:(formal?'去坡地正式店。':fallback?'河岸待修，去坡地。':'')+'到開門時預計有 '+qty+' 份可用。開攤或付員工由你決定。',
  target:site,at:now,urgent:true};
 return {id:'food:'+k,group:'food',label:m.name+'｜已備 '+qty+' 份',summary:'這班尚未到備餐時間；也可以先處理別的事。',target:site,at:targetAt};
}
function planBoard(s,h){
 const out=[],now=s.t,soon=now+h.DAY;
 const add=(id,group,label,summary,target,at=null,opts={})=>out.push({id,group,label,summary,target,at,...opts});
 const next=(k)=>s.agenda.find(x=>x.k===k)?.at;
 const streetAPI=plannerStreet(),street=s.street,stage=streetAPI.streetPhase(s);
 if(!street&&streetAPI.streetEligible(s,h))add('street-invite','calendar','戲院街有新的施工案','先去公所看既有生意、留在原址與參與選項；不用先付費或簽約。','hall',null,{arrival:'street',urgent:Math.floor(now/h.DAY)+1===streetAPI.STREET_START_DAY});
 if(['intro','first','second'].includes(stage)){
  const at={intro:street.start,first:street.mid,second:street.end}[stage];
  const site=plannerStreet().streetLeaseSite(s),check=site&&stage!=='intro'&&!street.check[stage==='first'?0:1];
  const key=stage==='intro'?'開工前選擇':stage==='first'?'首週結算':'兩週結束';
  add('street','calendar','戲院街｜'+(check?'需要本人到場':key),check?'屋況合格並預留 45 分鐘。看待辦不會代你交付。':'看簽約、已做份數及實收，不改原有時間。',check?site:'hall',at,{urgent:at-now<=h.DAY,arrival:check?null:'street'});
 }
 for(const pay of Object.values(street?.ar??{}))add('street-pay:'+pay.at,'money','街區款已核定 '+planNum(pay.amount),'照日實際入帳，尚不可用。','hall',pay.at,{passive:true,arrival:'street'});
 const homes={low:'河岸物件',high:'坡地物件'};
 const town=plannerPulse().pulseView(s,h);
 if(town){
  if(town.active)add('market-pulse','calendar',town.def.title+'｜人流與用車',town.def.pitch,'hall',town.end,{urgent:town.end<=soon});
  else if(town.visible)add('market-pulse','calendar','公所預告｜'+town.nextDef.title,town.nextDef.pitch,'hall',town.nextAt,{urgent:town.nextAt<=soon});
  const next=s.stock.filter(b=>b.q==='ready'&&b.n>0&&b.exp>now).sort((a,b)=>a.exp-b.exp)[0];
  if(next){
   const dayCount=s.stock.filter(b=>b.q==='ready'&&b.exp>now&&b.exp<=now+h.DAY).reduce((n,b)=>n+b.n,0);
   add('food-expiry','calendar','熟食｜最早下一批到期',
    dayCount+' 份將在 24 小時內到期。能趕上營業才販售；帶路不會領貨或開店。',next.id==='commuter'?'shop':plannerStore().storeOpen(s)||plannerRelay().relayCanServe(s)?'high':'shop',next.exp,{urgent:next.exp<=now+180});
  }
 }
 const season=plannerSeason(),deal=season.seasonView(s,{...h,MEALS:plannerShop().MEALS}),choice=deal?.pick;
 if(choice?.state==='waiting'){
  const at=deal.cut-season.SEASON_WORK;
  add('season-pick','calendar','限定菜｜'+(now<deal.from?'等市場出貨':'已付整箱，要親領'),
   deal.meal.name+' 36 份已付 '+planNum(choice.cash)+'，取貨要空出 36 格與 15 分鐘。逾時不退。',
   'market',now<deal.from?deal.from:at,{arrival:'season',urgent:now>=deal.from});
 }else if(choice?.state==='picked'){
  add('season-sell','food','限定菜｜到坡地開'+h.modes[deal.m].name,
   deal.meal.name+' 只能在這班賣，收攤就報廢；不會替你開店。','high',deal.cut,{urgent:deal.cut-now<=180});
 }else if(deal&&!choice&&now>=deal.announce&&now+season.SEASON_WORK<=deal.spotCut){
  add('season-look','calendar','限定菜｜'+deal.pattern.name,'可看本檔預告，先比較整箱與現買，也可以不參加。','market',
   now<deal.base?deal.base:deal.spotCut,{arrival:'season',urgent:false});
 }
 const reserved=s.supplier?.order;
 if(reserved){
  const status=reserved.status==='ready'?'可以取貨':reserved.status==='delayed'?'交貨延遲，可改選':'等待出貨';
  const at=reserved.status==='ready'?reserved.keep:reserved.status==='delayed'?reserved.ready:reserved.promise;
  add('supply','calendar','市場｜'+status,
   reserved.name+' '+reserved.n+' 份，已付 '+planNum(reserved.deposit)+'、尚需 '+planNum(reserved.balance)+'。未領不算庫存。',
   'market',at,{urgent:reserved.status!=='pending'||at-now<=180});
 }
 const shift=h.getWorkState(s);
 if(shift)add('job','now','麵包坊｜'+shift.label,'當班進度 '+shift.step+'／4；做完並回店才會領薪。',shift.expectedSite,shift.endAt,{urgent:true});
 else{
  const t=h.nextWorkClock(s);
  if(t!==null)add('job-next','calendar','麵包坊｜下一個早班','要親自接班；不會代領工資。','job',t,{urgent:t===now&&h.canStartWork(s)});
 }
 if(s.due>0)add('overdue','now','公所｜未付 '+planNum(s.due),'依現有現金補繳，不會在這裡自動扣款。','hall',now,{urgent:true});
 if(s.shop.damage&&!h.recLock?.(s,'shop'))add('stalled-shop','now','河岸攤位｜待修 '+planNum(s.shop.damage),'修好後才能開攤。看帳或辦理保障不等於修復。','shop',null,{urgent:true});
 const cashEvents=[['living','生活費','hall',8000],['lease','攤租','shop',3000],['loan','週款','hall',3500]];
 for(const [k,n,target,amount] of cashEvents){
  const at=next(k);
  if(at==null)continue;
  const short=at<=soon&&s.cash<amount;
  add('bill:'+k,short?'now':'money',n+' '+planNum(amount),short?'24 小時內到期，照目前現金還差 '+planNum(amount-s.cash)+'。其他未入帳先不算。':'固定帳，到期照原規則扣。',target,at,{urgent:short,passive:!short});
 }
 for(const c of s.damage)if(!c.claimed&&c.cover>0)add('claim:'+c.id,'now','保障｜可申請 '+planNum(c.cover),'申請後要等理賠入帳，不是手頭現金。','cover',null,{urgent:true});
 for(const c of s.claims)add('pending:'+c.id,'money','保障｜待收 '+planNum(c.amount),'理賠入帳前不可花。','cover',c.at,{passive:true});
 const leaseJobs=h.leaseFindJobs(s);
 for(const [site,p] of Object.entries(s.lots)){
  const name=homes[site];
  if(p.damage&&!h.recLock?.(s,site))add('prop-fix:'+site,'now',name+'｜待修 '+planNum(p.damage),'未修會影響出租與驗收。',site,null,{urgent:true});
  if(p.stage==='prep')add('prop-prep:'+site,'now',name+'｜第二期尚未開工','可帶路查看工程費或原條件下的撤案，不會自動付款。',site);
  if(p.completionAt||p.upgrade?.at)add('prop-build:'+site,'calendar',name+'｜施工完工','施工在背景進行，可先忙別件事。',site,p.upgrade?.at??p.completionAt,{passive:true});
  if(p.listing)add('prop-sale:'+site,'money',name+'｜'+(p.listing.withTenant?'帶租約交割':'等待交割'),'掛售不是已收現金。',site,p.listing.at,{passive:true});
  const zone=p.district;
  if(zone?.phase==='works')add('district:'+site,'calendar',name+'｜分區交場','背景施工中；沒有預收租金，原住戶不用搬。',site,zone.at,{passive:true});
  if(zone?.phase==='active')add('district:'+site,'money',name+'｜新區租金 '+planNum(zone.rate),'與原租金分開，到期且屋況可用才過帳。',site,zone.rentAt,{passive:true});
  if(zone?.phase==='paused')add('district:'+site,'now',name+'｜新區待複驗',p.damage?'先修復雨損，再回來排複驗。':'可帶路安排複驗；不再扣除原工程費。',site,null,{urgent:true});
  if(!zone&&p.districtSurvey?.done&&p.districtSurvey.leaseID===p.lease?.id&&!p.listing&&h.districtOffer){
   const offer=h.districtOffer(s,site);
   if(offer?.seen&&offer.ready)add('district:'+site,'calendar',name+'｜新用途回覆','可保留原租約、出售或分區；逾期不會自動簽。',site,offer.by,{urgent:offer.by-now<=soon});
  }
  if(p.rentAt&&p.tenant)add('prop-rent:'+site,'money',name+'｜到期收租','屋況和點交狀態會影響實收。',site,p.rentAt,{passive:true});
  const hold=h.estateInfo?.(s,site)?.hold??0;
  const holdAt=hold>0?s.agenda.find(e=>e.k==='estateHold'&&e.target===site)?.at:null;
  if(Number.isFinite(holdAt)){
   const short=holdAt<=soon&&s.cash<hold,extra=zone?.phase==='active'?'（含新區維護 '+planNum(zone.hold)+'）':'';
   add('prop-hold:'+site,short?'now':'money',name+'｜持有費 '+planNum(hold)+extra,
    short?'24 小時內到期，照現在的現金還差 '+planNum(hold-s.cash)+'，待收租金先不算。':'在既有帳單日期扣除；新區施工未交場不加費。',site,holdAt,{passive:!short,urgent:short});
  }
 }
 for(const j of leaseJobs){
  const leaseLabels={care:'入住點交',end:'續租期限',talk:'租客改新條件',block:'修好才會續租',owed:'延付租金 '+planNum(j.amount??0)};
  const leaseNotes={care:'可自用車點交、請師傅或看是否可改期。',end:'最後一週可找租客談，由你決定。',
   talk:(j.opens>now?'最後一週可談，':'已能洽談，')+(j.reason==='timing'?'延付或當週折扣收款，要看你是否需要現金。':'整理先付費，或接受低租金。'),
   block:'屋況不變就不會自動續期，請在期末前決定是否修繕。',owed:'這筆要等下週入帳，不能當成手頭現金。'};
  const urgent=j.kind==='care'?j.at<=soon:j.kind!=='owed'&&j.opens<=now;
  add(j.kind==='owed'?'lease-owed:'+j.target:'lease:'+j.target,j.kind==='owed'?'money':'calendar',
   homes[j.target]+'｜'+leaseLabels[j.kind],leaseNotes[j.kind],j.target,j.at,{urgent,passive:j.kind==='owed'});
 }
 for(const j of h.corpAgenda(s))add('corp:'+j.target,j.kind==='fit'?'calendar':'money',homes[j.target]+'｜'+(j.kind==='fit'?'企業租約驗收':'企業租金到期'),
  j.kind==='fit'?'未驗收不計租金，可查看進度與交工方式。':'企業租金未入帳前不可動用。',j.target,j.at,{urgent:j.kind==='fit'&&j.at<=soon,passive:j.kind==='pay'});
 const car=s.carsTrial?.owned;
 if(car?.saleAt&&!car.sold)add('car','money','中古車｜等待寄售交割','交車才入帳，不能提早花。','dealer',car.saleAt,{passive:true});
 const rental=s.fleet?.active,f=s.fleet;
 if(rental){
  add('fleet-return',rental.due<=now?'now':'calendar','車行｜'+(rental.due<=now?'現在可驗車領回':'短租還車日期'),
   '本人驗車 45 分鐘才收款；驗車前不能同時用車。','dealer',rental.due,{urgent:rental.due<=soon});
  add('fleet-late','calendar','車行｜免逾期費期限','過期本人驗車會扣 2,000；代收再多扣。','dealer',rental.grace,{urgent:rental.grace<=soon&&rental.grace>=now});
  add('fleet-agent','money','車行｜最晚代收日','若尚未領車，車行驗車後扣 5,800 才將餘款入帳。','dealer',rental.autoAt,{passive:true});
 }else if(car&&!car.sold&&!car.saleAt&&f?.nextAt>now){
  add('fleet-next','calendar','車行｜下一組短租客戶','不是固定收入；可以保留自用，不會替你續租。','dealer',f.nextAt);
 }
 if(!rental&&car&&!car.sold&&!car.saleAt&&f?.wear>=4)add('fleet-service','calendar','檢測所｜可做短租保養','里程 '+f.wear+'／6。保養 3,900，先確認下一單是否值得。','garage');
 const shop=s.workshop;
 if(shop?.mode&&!shop.closed&&!shop.exitAt&&!shop.report){
  for(const d of h.wsView(s).defs){
   if(d.status!=='accepted')continue;
   const need=!d.parts,where=need&&!d.outside?'dealer':'garage';
   add('workshop:'+d.id,'calendar',d.name+'｜'+(need?'先備料':d.lift&&!shop.fixed?'先整備設備':'安排完工'),d.delay?'驗收後按帳期收款。':'完成驗收才算收入。',where,d.deadline,{urgent:d.deadline<=soon,arrival:where==='garage'?'workshop':null});
  }
 }
 for(const e of h.wsUpcoming(s)){
  const tag={'ws-invoice':'零件款到期','ws-hold':'工位費','ws-receipt':'客戶付款','ws-complete':'預計完工','ws-exit':'退出交割'}[e.k];
  if(tag)add('ws:'+e.id,'money','修車廠｜'+tag,'已在排程中，不用到這裡領取；可帶路查條件。','garage',e.at,{passive:true,arrival:'workshop'});
 }
 const manager=s.manager,md=manager?.current;
 const gd=plannerGoals();
 if(gd.goalLive(s)){
  const rs=gd.goalRows(s),g=s.goal;
  add('goals-now','now','兩週目標｜'+gd.GOAL_LABEL[g.kind],rs.filter(x=>x.ok).length+'／'+rs.length+'；看還缺哪些實際進帳或營運。','hall',g.end,{arrival:'goals',urgent:g.end<=soon});
 }else if(!s.week&&now>=27*h.DAY&&s.goal)
  add('goals-review','calendar','兩週目標｜看上輪結果或再選','回看不付錢，不會重播先前的收款。','hall',null,{arrival:'goals'});

 const store=s.store;
 if(!s.week&&s.storeInvite&&!store)add('store-invite','calendar','坡地正式店｜有資格評估','先看固定成本與原屋租金，再決定；不會自動開店。','high');
 if(store?.state==='building')add('store-ready','calendar','坡地正式店｜整裝中','等完工才可用，原攤照常。','high',store.at,{urgent:store.at<=soon});
 if(store?.change)add('store-menu','calendar','坡地正式店｜待換菜單','已開的班用舊定位。','high',store.change.at);
 const px=s.marketPair,po=px?.open;
 if(!s.week&&po){
  const {PAIR_MEALS,PAIR_MIN}=plannerPair();
  const pick=(po.term==='bundle'?po.keys.slice(0,1):po.keys).find(k=>!po.legs[k].picked&&now<=po.legs[k].cut-15);
  const stock=po.keys.filter(k=>po.legs[k].picked&&po.legs[k].sold<PAIR_MIN&&s.stock.some(b=>b.pair===po.id&&b.m===k&&b.exp>now&&b.n>0));
  if(pick){const l=po.legs[pick];add('pair-pick','food','共車｜'+(po.term==='bundle'?'兩餐':PAIR_MEALS[pick].label)+'點收','保留 15 分鐘。帶路只去批發市場，不會付貨款。','market',l.cut-15,{arrival:'pair',urgent:l.start<=now});}
  if(stock.length){const relay=plannerRelay(),dest=s.open?.site??(relay.relayCanServe(s)||plannerStore().storeOpen(s)?'high':'shop');
   add('pair-stall','food','共車｜'+stock.map(k=>PAIR_MEALS[k].label).join('、')+'待售','需由原攤或坡地備援實際賣出；普通批次不充數。',dest,
    Math.min(...stock.map(k=>po.base+h.modes[k].end)),{urgent:stock.some(k=>po.base+h.modes[k].start-60<=now)});}
  if(!pick&&!stock.length)add('pair-close','calendar','共車｜等對帳','原市場仍可正常進貨；這份共車不會自動續。','market',po.close,{arrival:'pair'});
 }else if(!s.week&&px&&now>=px.next)add('pair-offer','calendar','市場新合作｜兩餐共用一車','可選一起領或分時領；帶路不會簽。','market',null,{arrival:'pair'});
 const y=s.baylet,hold=plannerBaylet();
 if(hold.bayletLive(s)){
  if(y.state==='occupied')add('baylet-start','calendar','工位暫讓｜等交回','這段普通案可借別人的工位；不會自動收回。','garage',y.due,{arrival:'baylet',passive:true});
  if(y.state==='return')add('baylet-back','now','工位暫讓｜本人點交','要留一小時，超過會由公所代辦並收 4,800。','garage',y.cut,{arrival:'baylet',urgent:true});
 }
 if(s.relay?.state==='building')add('relay-build','calendar','坡地｜備援整裝中','原屋還不能出租，備援也尚不能開。','high',s.relay.at,{passive:true});
 if(plannerRelay().relayCanServe(s))add('relay-open','now','河岸待修｜可在坡地備援','早午晚宵夜仍依原餐期，原攤的損傷不會消失。','high',null,{urgent:true});

 const sync=typeof module!=='undefined'&&module.exports?require('./coop.js'):{coopOffer,COOP_DEALS};
 const cp=s.coop?.pending;
 if(cp)add('coop-check','now','合作｜親自點交','要留 30 分鐘，到期只損失登記費 2,200。',sync.COOP_DEALS[cp.branch].site,cp.cut,{urgent:cp.cut<=soon,arrival:'coop'});
 else if(sync.coopOffer(s,h))add('coop-lead','calendar','工坊｜挑一個未來合作','市場早餐、社區急件，或保持原本生意。','garage',null,{arrival:'manager'});
 if(s.coop?.branch==='market'&&s.mealPlan?.am!==false&&s.shop.leased&&!s.shop.damage){
  const base=Math.floor(now/h.DAY)*h.DAY,m=now-base,stocked=s.coop.stockDay===base;
  if(m<=360&&!stocked&&s.shifts.am!==Math.floor(now/h.DAY)&&s.open?.m!=='am')add('coop-buy','now','早餐合作｜清晨到市場進貨','06:00 最晚取貨，先買再開早餐。','market',base+360,{market:'breakfast',urgent:true});
  if(stocked&&m<480&&s.shifts.am!==Math.floor(now/h.DAY))add('coop-open','now','早餐合作｜回攤開門','06:30–08:00 來取餐；10:00 剩貨報廢。','shop',base+480,{urgent:true});
 }
 if(manager?.state==='active'){
  if(s.t<manager.start)add('manager-start','calendar','工坊｜店長試營開跑','不代接其他案；需看設定與資金條件。','garage',manager.start,{arrival:'manager',passive:true});
  if(md&&['self','approval','ready'].includes(md.phase))add('manager-owner','now','店長簿｜'+(md.phase==='ready'?'須本人驗收':'等待你決定'),md.name+'；先確認時間與現金。','garage',md.due,{arrival:'manager',urgent:md.due<=soon});
 }
 for(const [id,p] of Object.entries(manager?.sales??{}))add('manager-pay:'+id,'money','店長簿｜等付款 '+planNum(p.gross),'實收前仍不能花。','garage',p.at,{arrival:'manager',passive:true});
 const auction=s.auction,auc=plannerAuction();
 if(auc.aucReadOK(s,h))add('auction-invite','calendar','店面標售｜先查交割和屋況','領標書、到現場看場、再選擇是否出價；可以回原來的生活。','hall',null,{arrival:'auction',urgent:Math.floor(now/h.DAY)+1===auc.AUCTION_DAY});
 if(auction?.state==='open'||auction?.state==='bid')add('auction-open','calendar','標售｜'+(auction.state==='bid'?'已送件，等開標':'開標前可場勘或送件'),'一輪只能送一次，送件才扣保證款。','hall',auction.result,{arrival:'auction',passive:auction.state==='bid'});
 if(auction?.state==='won')add('auction-pay','now','標售｜繳尾款 '+planNum(auction.tail),'須到公所繳清；超時保證款不退，不會自動借款。','hall',auction.due,{arrival:'auction',urgent:auction.due<=soon});
 if(auction?.state==='outbid')add('auction-refund','money','標售｜等待實退 '+planNum(auction.dep),'退的是保證款，不是收入。','hall',auction.refundAt,{arrival:'auction',passive:true});
 if(auction?.state==='settled')add('auction-keys','calendar','標售｜親自拿鑰匙','到物件點交 30 分鐘。已付不等於可出租。',auction.lot,auction.keyAt,{urgent:auction.keyAt<=now});
 if(auction?.state==='vacant'||auction?.state==='fitting')add('auction-fit','calendar','標售｜'+(auction.state==='vacant'?'選擇整備':'等整備完成'),'新的租金還未產生。',auction.lot,auction.complete??null,{passive:auction.state==='fitting'});
 const depot=s.depot,parcel=depot?.pending;
 if(parcel)add('depot-parcel','calendar','備件｜'+(now>=parcel.at?'到貨待點收':'已付，等到貨'),parcel.n+' 箱仍未入庫；需 '+parcel.pick+' 分鐘本人點收。',parcel.site,now>=parcel.at?parcel.keep:parcel.at,{urgent:now>=parcel.at||parcel.at-now<=180});
 if(depot?.state==='building')add('depot-build','calendar','備件倉｜施工中','完工後也要先預購與點收，不會自動進貨。',depot.where,depot.at,{passive:true});
 if(depot?.salvage)add('depot-clear','money','備件｜清倉待入款 '+planNum(depot.salvage.total),'尚未收款。','garage',depot.salvage.at,{passive:true,arrival:'depot'});
 const term=s.capacity?.term;
 if(term?.state==='active'){
  const x=term.slots.find(q=>!q.result);
  if(x)add('capacity','calendar','工坊｜下一個保留驗收窗',x.title+'；在約定時間本人驗收，未達成會扣保證款。','garage',x.to,{arrival:'capacity',urgent:x.to-now<=h.DAY});
 }
 if(term?.state==='returning')add('capacity-refund','money','工坊｜等待退回保證款 '+planNum(term.escrow),'仍未入帳；退還保證款不是所得。','garage',term.refundAt,{arrival:'capacity',passive:true});
 const growth=s.growth;
 if(growth&&h.growthOffer){
  const j=growth.job,o=h.growthOffer(s,h);
  if(j){
   const label={signed:'備料與工位',working:'預計完工',ready:'需要本人試機',rework:'重作才可交付'}[j.status];
   if(label)add('growth-job',j.status==='ready'||j.status==='rework'?'now':'calendar','工坊｜'+label,
     j.name+'；本人驗收至 '+(j.windowOpen!=null?'指定時段':j.deadline%h.DAY>=1080?'當日 18:00':'約定時間')+'。未驗收不能收錢。','garage',
     j.status==='working'?j.ends:j.deadline,{arrival:'growth',urgent:(j.status==='ready'||j.status==='rework')&&j.deadline<=soon});
  }else if(!(manager?.state==='active'&&now>=manager.start&&now<manager.end)&&!o.taken&&o.offerEnd>now){
   add('growth-offer','calendar','工坊｜本週新報價',o.name+'；可先看規格，不自動簽。','garage',o.offerEnd,{arrival:'growth',urgent:o.offerEnd<=soon});
  }
  for(const e of h.growthEventPlan(s)){
   if(!['growth-hold','growth-pay','growth-build','growth-sold'].includes(e.k)||e.k==='growth-hold'&&hold.bayletHold(s,e.at,true))continue;
   const label={'growth-hold':'工位週維護 3,600','growth-pay':'等客戶付款','growth-build':'第二工位完工','growth-sold':'工位交割'}[e.k];
   add('grow:'+e.id,'money','工坊｜'+label,e.k==='growth-pay'?'未入帳不可花。':'原排程，不會幫你押新款。','garage',e.at,{arrival:'growth',passive:true,urgent:e.k==='growth-hold'&&e.at<=soon&&s.cash<3600});
  }
 }
 const recovery=h.recActive?.(s);
 if(recovery){
  for(const j of Object.values(recovery.jobs)){
   if(!h.recLock(s,j.k))continue;
   const site=j.k==='low'?'出租屋':'攤位';
   add('rec:'+j.k,j.phase==='waiting'?'now':'calendar',site+'｜'+(j.phase==='waiting'?'等待共修':'師傅施工中'),
      j.phase==='waiting'?'備款 '+planNum(j.cost)+'，待理賠不能先花。兩戶不能共用同一時段。':'已排完工；原本帳單及理賠照原時間。',
      'hall',j.fin??null,{arrival:'recovery',urgent:j.phase==='waiting'&&!recovery.busy});
  }
  if(recovery.lodge==='pending')add('rec:lodge','calendar','出租屋｜臨住 4,200 的判斷點',
   '晚上仍未修復才扣；不含在直接淹水的理賠。','hall',recovery.lodgeAt,{arrival:'recovery',urgent:true});
 }
 const appointment=s.pledge&&h.pledgeView?.(s,h);
 if(appointment){
  const signed=appointment.jobs.filter(o=>o.status==='signed');
  for(const o of signed)add('pledge:'+o.id,'calendar',o.short+'｜'+(now<o.at?'等待見證':'現在要本人驗收'),
   '這場必須本人做滿 45 分鐘。'+(signed.some(j=>j.id!==o.id&&j.at===o.at)?'另一張約同時開始，不能都做完。':'不會自動幫你簽收。'),'garage',
   now<o.at?o.at:o.deadline,{urgent:o.at<=soon,arrival:'pledge'});
  if(!signed.length&&appointment.jobs.some(o=>o.status==='offer'))
   add('pledge-offers','calendar','工坊｜優先挑哪位客戶？','看準備費、見證和實收日，沒簽不會扣信用。','garage',appointment.signBy,{arrival:'pledge'});
  for(const [label,o] of Object.entries(appointment.p.ar))
   add('pledge-ar:'+label,'money',o.name+'｜待收 '+planNum(o.gross),'未入帳不可花。','garage',o.at,{arrival:'pledge',passive:true});
 }
 const haul=h.haulFocus(s);
 if(haul){
  if(haul.status==='accepted')add('haul','calendar','社區工單｜安排出貨','先看交期與同一台車的點交安排。','garage',haul.until,{urgent:haul.until<=soon,arrival:'workshop'});
  if(haul.status==='shipping'||haul.status==='receivable')add('haul','money','社區工單｜'+(haul.status==='shipping'?'預計簽收':'待收款'),
   '已進排程；尚未付款不得當現金。','garage',haul.status==='shipping'?haul.end:haul.payAt,{passive:true,arrival:'workshop'});
 }
 const gear=s.gear;
 if(gear&&['open','holding'].includes(gear.status)){
  const activeDue=[gear.fastBy,gear.slowBy].filter(at=>at>now).sort((a,b)=>a-b)[0]??null;
  if(!(gear.fixedAt>now))add('gear-offer','calendar','設備行｜'+(gear.mode?'查看買方或留用':'查看查驗和代售條件'),
   '設備成交不等於收入；選擇代售或買斷由你決定。','market',activeDue,{arrival:'equipment',urgent:activeDue!==null&&activeDue<=soon});
 }
 for(const e of h.eqSchedule(s)){
  const name={'eq-fixed':'設備修復','eq-delivered':'設備交機','eq-paid':'民宿付款','eq-follow':'估價款','eq-hire-fee':'設備保養費','eq-hire-pay':'設備租金','eq-salvage':'回收款','eq-power':'自用冰櫃電費'}[e.k];
  if(name)add('eq:'+e.id,'money',name,'照原時鐘處理。','market',e.at,{passive:true,arrival:'equipment'});
 }
 if(s.week?.report)add('week','now','七天營運週｜可看結算','固定快照，可以繼續、換題或回原本自由探索。','week',null,{urgent:true});
 const bookedMeals=new Set(plannerCrew().crewRows(s).map(x=>x.m));
 const food=Object.keys(PLAN_FOOD).filter(k=>bookedMeals.has(k)||planTracked(s,k)).map(k=>planMeal(s,k,h)).filter(Boolean);
 const ordered=[...out,...food].sort((a,b)=>(b.urgent?1:0)-(a.urgent?1:0)||(a.at??Infinity)-(b.at??Infinity));
 return {items:ordered,food,urgent:ordered.filter(x=>x.urgent).length};
}
if(typeof module!=='undefined')module.exports={PLAN_FOOD,planTracked,planToggle,planMeal,planBoard};
