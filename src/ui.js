'use strict';
const $=id=>document.getElementById(id),E=(tag,props={})=>Object.assign(document.createElement(tag),props);
let s=newState(),p=mapSpawn.slice(),active=null,menu=null,auto=false,walking=null,walkTo=null,timer=null,msg='',frame=null,faceDir='down';
let pendingArrival=null,coopDesk=false;
let rx=mx(p[0]),ry=my(p[1]),toastTimer=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const names={empty:'待售',land:'我的空地',prep:'首期已付',build:'施工中',ready:'已完工',transferred:'買方持有'};
const pad={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
const km={ArrowUp:pad.u,ArrowLeft:pad.l,ArrowDown:pad.d,ArrowRight:pad.r,w:pad.u,a:pad.l,s:pad.d,d:pad.r};
const option=(title,hint,key,v,enabled=true,style='')=>({title,hint,key,v,enabled,style});
const travel=(id)=>option('去 '+nameOf(id),'步行不消耗遊戲時間。','travel',id,true,'primary');
const toward=(h,t)=>option(t+' '+hh(nextClock(s,h)),moment(nextClock(s,h))+'；途中照樣處理事件。','wait',nextClock(s,h));
const money=cashFmt;
const selfBusy=()=>blocksPlayer(s);
const townStatus=()=>getWorkState(s)?'你在麵包坊上班':s.open?.staff?'員工顧攤，你可自由行動':'你可以自由行動';
const tags={job:['工作委託','clerk'],market:['熟食與備料','neighbor'],shop:['24H 開店','service'],cover:['保障與理賠','agent'],hall:['小鎮事務','bookkeeper'],low:['地產','broker'],high:['地產','broker'],dealer:['車況與交易','mediator'],garage:['第三方檢測','doctor']};
const pinTags={job:'工',market:'貨',shop:'攤',cover:'保',hall:'所',low:'地',high:'地',dealer:'車',garage:'驗'};
function nameOf(k){if(k==='shop'&&s.shop.leased)return '我的攤位'; if(k==='high'&&storeLocked(s,k))return '坡地正式店'; if(k==='high'&&relayLock(s,k))return '坡地備援店'; if(floors[k]&&s.lots[k].stage==='ready'){const kind=s.lots[k].kind;return !kind||kind==='house'?(k==='low'?'河岸屋':'坡地屋'):(k==='low'?'河岸':'坡地')+(estateKinds[kind]?.label||'大樓');}return places[k].n;}

function saleBlock(){
 const t=E('div',{className:'saleBox'});
 if(s.open){const o=s.open;
  t.append(E('strong',{textContent:(o.storeConcept?'坡地正式店｜':o.site==='high'?'坡地備援店｜':'')+modes[o.m].name+'營業中'+(o.staff?'（員工顧攤）':'')+' · '+hh(s.t)}),E('p',{textContent:'這一輪有 '+o.cust+' 位來客｜售出 '+o.sold+' 份（熟食 '+o.soldReady+'、優選 '+o.soldPremium+'）｜進帳 '+money(o.total)+'｜尚有 '+(o.storeConcept?seasonStoreQty(s,o.m,s.t,s.shifts[o.m]):o.site==='high'?relayQty(s,o.m):riverQty(s,o.m))+' 份可售'}));
  if(o.counter){const q=o.counterResults;t.append(E('small',{textContent:'配菜｜平價 '+q.quick+'，招牌 '+q.signature+'，沒買 '+q.missed+' 位。'}));}
  if(o.storeConcept)t.append(E('small',{textContent:'室內服務 '+(o.storeCovers??0)+' 份，已併入實收。'}));
  if(o.street)t.append(E('small',{textContent:'戲院街｜原價 '+money(o.street.gross)+'，分成 '+money(o.street.fee)+'，上述進帳已扣分。'}));
 }
 return t;
}
function placeOptions(a,active){
 const explain=(txt)=>a.append(E('p',{textContent:txt}));
 const state=(txt)=>a.append(E('p',{className:'state',textContent:txt}));
 let opts=[];
 if(coopDesk&&['hall','market'].includes(active)&&coopPending(s)&&COOP_DEALS[coopPending(s).branch].site===active)return [...coopAt(a,active),option('回一般服務','','coopBack',{site:active})];
 if(active==='garage'&&bayletDesk&&!s.week)return bayletPane(a);
 if(active==='garage'&&managerDesk&&!s.week)return mgrDesk(a);
 if(active==='garage'&&depotDesk&&!s.week)return depotPane(a);
 if(active==='garage'&&capDesk&&!s.week)return capaSchedule(a);
 if((active==='shop'||active==='garage')&&crewDeskOpen&&!s.week)return crewPanel(a,active);
 if(active==='job'){
  explain('週一、三、五早班 05:30–07:30 可接。走完領麵包、分裝、交貨、回店簽收，才一次領 9,000。');
  state('等時間與接班都沒有薪水，錯過的班不補發。');
  const next=nextWorkClock(s);
  opts=[canStartWork(s)?option('接早班','占用 3 小時。先在麵包坊取貨。','work',null,true,'primary'):next!==null?option('等下一個排班：'+moment(next),'只推進時鐘，不會領錢。','wait',next):option('今天不開放接班','可先到公所做備援工作。','noop',null,false),travel('hall')];
 }else if(active==='garage'&&workshopOpen&&!s.week){
  return pledgeOpen?pledgePanel(a):growthOpen?growthPanel(a):workshopPanel(a);
 }else if(active==='dealer'||active==='garage'){
  if(active==='dealer')worldPulse(a,active);
  const parts=active==='dealer'&&!s.week?workshopParts(a):[];
  const open=active==='garage'&&!s.week?[option('去隔壁志偉修車廠','可接手、合夥或只接代修；仍是本局現金。','wsOpen',null,true,'primary')]:[];
  return [...parts,...open,...carPlace(a,active)];
 }else if(active==='market'){
  if(counterDesk&&storeOpen(s))return counterPanel(a);
  if(seasonDesk&&storeOpen(s))return seasonOpenPanel(a);
  if(pairDesk&&s.marketPair&&!s.week)return pairPane(a);
  if(eqOpen&&s.gear&&!s.week)return eqPanel(a);
  if(s.depot?.pending?.site==='market'&&!s.week)depotOrderView(a,s.depot.pending);
  worldPulse(a,active);supplyCard(a,active);
  return [...(storeOpen(s)?[option('看這餐怎麼配','按庫存選平價和招牌，不會自動付款。','counterOpen'),option('看小農限定菜','對照本檔客人偏好、預付價與現買價。','menuOpen')]:[]),...(!s.week&&s.marketPair?[pairEntry()]:[]),...coopAt(a,'market'),...eqEntry(),...marketPanel(a),shortcutTask(storeLocationLabel(),relaySite(s))];
 }else if(active==='shop'){
  worldPulse(a,active);supplyCard(a,active);streetAtStall(a);pairSummary(a);
  if(coopCanStall(s)&&!s.open)state('通勤合作｜已進貨才有專屬客，06:30–08:00 開門；過時不能賣給散客。');
  explain('開門後客人會走過來，時鐘每半小時推進。碰到食材售完、天氣變差或臨時關門，實際收入都會跟著變。');
  if(s.open?.site==='high'){
   opts=[shortcutTask('坡地員工顧攤｜去看營業','high'),shortcutTask('回批發市場','market')];
  }else if(s.open){
   if(s.open.staff)state('員工在營業；你可以離開去打工、施工或睡覺。時間前進時就會收銀。');
   a.append(saleBlock());
   opts=[option('提早收攤','已賣出的留在帳上。剩貨保留到保存期限。','stop',null,true,'primary')];
  }else if(!s.shop.leased){
   state('未承租｜開攤費 12,000，之後每週 3,000。河岸便宜，但會積水。');
   opts=[option('租攤位｜12,000','四種餐期共用一間攤位。每週租金從一週後開始扣。','lease',null,s.cash>=12000,'primary')];
  }else if(s.shop.damage){
   state('積水待修：'+money(s.shop.damage)+'。修好才可繼續營業。');
   opts=[...(relayCanServe(s)?[shortcutTask('原攤待修｜去坡地營業','high')]:[]),recLock(s,'shop')?shortcutTask('到公所排攤位修繕','hall',{arrival:'recovery'}):option('修復攤位｜'+money(s.shop.damage),'現金當下扣，推進 2 小時。','repair','shop',s.cash>=s.shop.damage),travel('cover')];
  }else{
   state(Object.keys(modes).map(k=>modes[k].name+' '+riverQty(s,k)+' 份').join('｜')+'。熟食按餐期販售，買到貨還不算收入。');
   for(const [k,m] of Object.entries(modes)){
     const w=fit(s,k),prep=shiftPrep(s,k),start=m.start-prep,has=riverQty(s,k)>0;
     const window=hh(m.start)+'–'+(m.end>=DAY?'翌日 ':'')+hh(m.end);
     const ready=w&&s.shifts[k]!==w.cycle,band=ready?weekBand(s,k,m,w.cycle,w.first,w.end):null;
     const booked=ready&&crewRows(s).some(x=>x.cycle===w.cycle&&x.m===k);
     if(booked){opts.push(option(m.name+'｜已排雅雯','如需改由自己或臨時工，先去排班簿撤班。','crewOpen'));continue;}
     opts.push(ready?option('備餐後開 '+m.name+'攤',window+'｜'+(!has?'缺貨，先去市場。':'準備 '+prep+' 分鐘，最快 '+hh(w.first)+' 接客。'+(band?' 剩餘時段預估 '+band.low+'–'+band.high+' 位。':'')+(dutyAllowed(s,w.end-s.t)?'':'需要先休息。')),'open',k,has&&dutyAllowed(s,w.end-s.t),has?'primary':''):toward(start,'等到'+m.name+'備餐'));
     if(ready&&has)opts.push(option('請員工開 '+m.name+'攤｜'+money(staffFee(s,k)),'先付班費；員工會從同一冰櫃用品項與人潮自動出貨。'+(k==='am'&&w.first%DAY>=480&&s.stock.some(b=>b.id===COOP_MEAL&&b.exp>s.t)?' 這班已過通勤取餐，不會售出合作飯糰。':'' ),'hire',k,s.cash>=staffFee(s,k)));
   }
   if(!s.shop.raised)opts.push(option('加高收納｜4,500','使用 2 小時。下次淹水的示例修繕費從 24,000 減到 12,000。','raise',null,s.cash>=4500&&dutyAllowed(s,120)));
   opts.push(shortcutTask('回批發市場','market'));
  }
  if(s.shop.leased&&!s.open)opts.push(...eqShop(a));
  if(!s.week&&crewIn(s,'shop'))opts.unshift(crewEntry());
  if(!opts.some(x=>x.key==='planGo'))opts.push(shortcutTask('回批發市場','market'));
  if(s.shop.leased&&!s.open&&!recLock(s,'shop'))opts.push(option('退租攤位','停止往後的攤租；開攤費不退，未修的損失仍列欠款。','release',null));
 }else if(['low','high'].includes(active)){
  const k=active,p=s.lots[k],v=floors[k],i=estateInfo(s,k);
  const storeSide=k==='high'?storeOptions(a):null;
  if(storeSide?.lock){pairSummary(a);return storeSide.opts;}
  if(storeSide)opts.unshift(...storeSide.opts);
  const auc=aucAtLot(a,k);if(auc)return auc;
  if(depotLock(s,k))return depotRoom(a,k);
  if(streetLock(s,k)){
   const side=streetAtProperty(a,k);
   if(i.damage)side.unshift(recLock(s,k)?shortcutTask('到公所排修繕','hall',{arrival:'recovery'}):option('修理｜'+money(i.damage),'修好才可能恢復交付。','repair',k,s.cash>=i.damage,'primary'));
   return side;
  }
  const side=k==='high'?relayOptions(a):null;
  if(side?.lock){pairSummary(a);return side.opts;}
  if(side)opts.push(...side.opts);
  const mode=estateKinds[i.kind]||estateKinds.house;
  explain(k==='low'?'河岸地便宜、人潮多；同一場暴雨會影響這區的建築。':'坡地成本高一點，但可避開這次河岸積水。');
  state((i.kind?i.label+' Lv.'+i.level+'｜':'')+(names[p.stage]||p.stage)+(i.tenant?(p.corp?.status==='setup'||p.corp?.status==='fitting'?' · 等待企業驗收':p.lease?.mode==='direct'&&!p.lease.careDone?' · 等待點交':' · 出租中'):'')+(i.damage?' · 待修 '+money(i.damage):''));
  if(p.stage==='transferred'){
    state('原租客由買方接手。建築仍在地圖上；本局不能買回，也不再收取這棟的租金。');
  }else if(i.listing){
    const ev=s.agenda.find(e=>e.target===k&&String(e.k).includes('sale'));
    const at=i.listing.at??ev?.at,quote=i.listing.amount??i.listing.price??i.saleValue;
    state('等整棟交割｜預估入帳 '+money(quote)+'；尚未收到現金。'+(i.listing.withTenant?' 租客由買方接手，交割前仍照舊約。':'')+(at!=null?' 預計 '+moment(at)+'。':''));
    if(at!=null)opts.push(option('等到整棟交割','大雨出現會先停下；到成交時才過帳。','wait',at));
  }else if(i.upgrade){
    const ev=s.agenda.find(e=>e.target===k&&String(e.k).includes('upgrade'));
    const at=i.upgrade.at??i.completionAt??ev?.at;
    state('正在升級。員工攤位、租金、休息可在等待時繼續。'+(at!=null?' 預計 '+moment(at)+'。':''));
    if(at!=null)opts.push(option('等到升級完成','可先去做其他事情，不必在這裡等。','wait',at));
  }else{
    if(p.stage==='empty')opts.push(option('買下空地｜'+money(v.price),'買了只是空地。用途、成本和能否出租由你決定。','lot',k,s.cash>=v.price,'primary'));
    if(p.stage==='land')for(const [kind,def] of Object.entries(estateKinds)){
      opts.push(option('開建 '+def.label+'｜'+money(def.prep),'總工程款 '+money(def.prep+def.build)+'（首期 '+money(def.prep)+'、第二期 '+money(def.build)+'）；未含地價。'+(s.cash<def.prep+def.build?' 現金不足以一次備齊兩期。':'')+(kind==='development'?'整棟待售，不用靠租金。':'完工後可收租或整棟出售。'),'build',{target:k,kind},s.cash>=def.prep&&dutyAllowed(s,60),kind==='house'?'primary':''));
    }
    if(p.stage==='prep'){
      opts.push(option('付第二期並開工｜'+money(i.nextCost),'付清後排入施工；可以離開做別的。','build',{target:k,kind:i.kind},s.cash>=i.nextCost&&dutyAllowed(s,60),'primary'));
      opts.push(option('取消首期建案｜退 '+money(i.cancelRefund),'首期其餘款項不退。停止未來持有費，保留空地，可另選建案或掛牌出售。','cancelPrep',k,true,'destructive'));
    }
    if(p.stage==='build'){
      const at=i.completionAt??s.agenda.find(x=>x.k==='build'&&x.target===k)?.at;
      if(at!=null)opts.push(option('等到完工',moment(at)+'；施工期間可先上班或休息。','wait',at));
    }
    if(i.damage)opts.push(recLock(s,k)?shortcutTask('到公所排出租屋修繕','hall',{arrival:'recovery'}):option('修理｜'+money(i.damage),'修好才能正常使用或收租。','repair',k,s.cash>=i.damage,'primary'));
    if(p.stage==='ready'&&!i.damage){
      if(i.canUpgrade&&!i.tenant)opts.push(option('升級 '+i.label+'｜'+money(i.upgradeCost),'施工後樓層與收益會變；不會當下完成。','upgrade',k,s.cash>=i.upgradeCost&&dutyAllowed(s,60),'primary'));
      if((s.week)&&!i.tenant&&i.rent>0)opts.push(option('掛出租招牌','第一筆 '+money(i.rent)+'／週不會現在入帳。','rent',k,true,'primary'));
      if((s.week)&&i.tenant)opts.push(option('停止出租','先結束租用，才能升級或整棟掛牌。','stopRent',k));
    }
    if(!s.week&&p.stage==='ready'){
      if(!p.district||p.district.phase==='closed')opts.push(...(corpPanel(a,k,i)||[]));
      opts.push(...districtPanel(a,k,i));
      if(!p.corp&&(!i.damage||i.tenant))opts.push(...cashRentOptions(a,k),...(tenantOptions(a,k,i)||[]));
    }
    const rentDue=(s.week)&&i.tenant&&!i.damage?s.agenda.find(e=>e.k==='tenant'&&e.target===k):null;
    if(rentDue)opts.push(option('等到下筆租金',moment(rentDue.at)+'；天災途中會先停。','wait',rentDue.at));
    if(['land','ready'].includes(p.stage)&&!i.tenant&&!recLock(s,k)&&(!p.district||p.district.phase==='closed'))opts.push(option(p.stage==='land'?'掛牌賣地｜'+money(i.saleValue):'整棟掛牌出售｜'+money(i.saleValue),'不是即時變現；交割才入帳，先確認你能等。','sell',k,!aucSellHold(s,k)));
    if(aucSellHold(s,k))state('標售持有條件｜'+moment(p.auctionResale)+' 後才可掛售。');
    if(p.stage==='ready')state(i.label+' Lv.'+i.level+(i.rent?'｜基準租金 '+money(i.rent)+'／週':'｜只作整棟出售')+'｜維護 '+money(i.hold||0)+'／週');
  }
 }else if(active==='cover'){
  explain('試玩保障：淹水直接損失減自負額 6,000、最高 20,000。不是營收補貼。投保隔天生效，申請後一週撥款。');
  const assets=[['shop','攤位',s.shop.leased,s.shop.policy],...Object.keys(floors).map(k=>[k,floors[k].name,s.lots[k].stage==='ready',s.lots[k].policy])];
  for(const [k,n,have,p] of assets)if(have){
   if(p&&s.t<p.until)state(n+'｜'+(p.from>s.t?'尚未生效，到 '+moment(p.from):'保障有效至 '+moment(p.until)));
   else opts.push(option('投保 '+n+'｜2,800','未來發生的合格事故才算，不能補保已發生的事。','cover',k,s.cash>=2800));
  }
  for(const c of s.damage){
   if(!c.claimed&&c.cover>0)opts.push(option('提出 '+money(c.cover)+' 理賠','一週後才是可使用的現金。此事故只申請一次。','claim',c.id,true,'primary'));
  }
  if(!opts.length)state('目前沒有可申請的事故或可投保的物件。');
  for(const c of s.claims)state('待入帳 '+money(c.amount)+'｜'+moment(c.at));
 }else if(active==='hall'){
  if(goalsDesk&&!s.week)return goalsPane(a);
  if(auctionDesk&&!s.week)return aucDesk(a);
  if(streetDesk&&!s.week)return streetPanel(a);
  if(recoveryOpen&&!s.week)return recoveryPanel(a);
  worldPulse(a,active);
  const rec=recoveryEntry(a);
  bridgePanel(a);
  explain('現金耗盡還能從這裡接免墊錢的工作。未付帳單不會因為關店或重談就消失。');
  state('備援班 3H／6,000。可用現金低於 18,000 時，每天一次、每週兩次。小額周轉 18,000，從一週後每週 3,500，共六期。');
  opts=[...coopAt(a,'hall'),...(!s.week&&day(s.t)>=28?[option('兩週經營目標','選你想兼顧的事；不另外開局，不必付費。','goalsOpen',null,true,'primary')]:[]),...(aucAvailable(s,aucH())?[aucEntry()]:[]),...(s.street||streetEligible(s,streetH())?[streetEntry()]:[]),...rec,
   option('接備援班｜＋6,000','自費 0，完成後入帳。','aid',null,canAid(s),'primary'),
   option('借入 18,000','債務會增加；六週總納 21,000，不是收入。','loan',null,(!s.loan||(!s.loan.left&&!s.loan.late))&&!s.due&&!bridgeActive(s)),
   option('補付未付帳單','以目前可用金額上限沖掉未付帳單。','pay',null,s.due>0&&s.cash>0)];
 }
 return opts;
}
function btn(x){
 const b=E('button',{type:'button',disabled:!x.enabled,className:x.style||''});
 b.append(document.createTextNode(x.title));if(x.hint)b.append(E('small',{textContent:x.hint}));
 b.dataset.key=x.key;
 if(typeof x.v==='string')b.dataset.value=x.v;
 if(x.v&&typeof x.v==='object'&&x.v.target&&['rent','tenantCare','tenantAuto','tenantDeal'].includes(x.key)){
  b.dataset.value=x.v.target;
  if(x.v.mode)b.dataset.mode=x.v.mode;
  if(x.v.route)b.dataset.route=x.v.route;
 }
 if((x.key.startsWith('pulse')||x.key.startsWith('supply'))&&x.v?.id)b.dataset.value=x.v.id;
 if(x.key==='pairBook')b.dataset.value=x.v.group+'-'+x.v.term;
 if(x.key==='pairPick')b.dataset.value=x.v.meal;
 if(x.key==='goalsStart'){b.dataset.value=x.v.kind;if(x.v.property)b.dataset.property=x.v.property;}
 if(x.key==='bayletSign')b.dataset.value=x.v.plan;
 if(x.key==='mgrSign'&&x.v?.plan)b.dataset.value=x.v.plan+(x.v.community?'-community':'');
 if(x.key==='coopChoose'&&x.v?.branch)b.dataset.value=x.v.branch;
 if(['storeFit','storeFlip'].includes(x.key))b.dataset.value=x.v.concept;
 if(['storeOpen','storeHire'].includes(x.key))b.dataset.value=x.v.m;
 if(['relayOpen','relayHire'].includes(x.key))b.dataset.value=x.v?.m;
 if(x.key.startsWith('auc')&&x.v?.amount)b.dataset.value=String(x.v.amount);
 if(x.key.startsWith('auc')&&x.v?.plan)b.dataset.value=x.v.plan;
 if(x.key==='capSign'&&x.v?.key)b.dataset.value=x.v.key;
 if(x.key.startsWith('crew')&&x.v?.id)b.dataset.value=x.v.id;
 if(x.key.startsWith('eq')&&x.v?.id)b.dataset.value=x.v.id;
 if(x.key.startsWith('corp')&&x.v){
  if(x.v.target)b.dataset.value=x.v.target;
  if(x.v.mode)b.dataset.mode=x.v.mode;
  if(x.v.by)b.dataset.by=x.v.by;
 }
 if(x.key==='buyMeal'){b.dataset.value=x.v.id;b.dataset.qty=x.v.n;}
 if(x.key.startsWith('ws')&&x.v&&typeof x.v==='object'){
  if(x.v.id)b.dataset.value=x.v.id;
  if(x.v.terms)b.dataset.terms=x.v.terms;
  if(x.v.parts)b.dataset.parts=x.v.parts;
  if(x.v.i!=null)b.dataset.idx=x.v.i;
  if(x.v.by)b.dataset.by=x.v.by;
 }
 if(x.key.startsWith('car')&&x.v&&typeof x.v==='object'){
  if(x.v.id)b.dataset.value=x.v.id;
  if(x.v.part)b.dataset.part=x.v.part;
  if(x.v.kind)b.dataset.kind=x.v.kind;
 }
 b.onclick=()=>perform(x.key,x.v);
 return b;
}



let lessonId=null, guideTab='lesson', guideSeen=new Set(), firstGuideHint=true;
function currentLesson(){
 if(!lessonId)return null;
 const v=guideStep(s,lessonId);if(!v)return null;
 if(v.done)guideSeen.add(lessonId);
 return guideSeen.has(lessonId)?{...v,done:true}:v;
}
function lessonMini(){
 const bar=$('lessonBar'),v=currentLesson();
 bar.hidden=!v&&!firstGuideHint;
 $('lessonTag').textContent=v?(v.done?'教學完成':'新手教學 '+v.step+'／'+v.total):'自由探索';
 $('lessonText').textContent=v?(v.done?(guideCards.find(x=>x.id===lessonId)?.title||'這一課')+'完成！':v.title):'想有人帶路？打開指南。';
 $('lessonNext').textContent=v?(v.done?'換課':v.target?'這步帶路':'看時鐘'):'看指南';
}
function guideSummary(a){
 const q=guideBrief(s),scope=(tag,value,desc)=>{
   const o=E('article',{className:'summaryBox'});
   o.append(E('span',{textContent:tag}),E('b',{textContent:value}),E('small',{textContent:desc}));a.append(o);
 };
 const when=q.bill?.at!=null?moment(q.bill.at):'暫無排定';
 scope('下一筆到期',q.bill?money(q.bill.total)+' ｜ '+when:when,q.bill?q.bill.items.map(x=>x.label+' '+money(x.amount)).join('、')+'。現有未付 '+money(q.gap.alreadyDue)+'。':'現有未付 '+money(s.due)+'。');
 scope('短期現金',q.gap.now?'算入下筆帳單，差 '+money(q.gap.now):'手頭可用 '+money(s.cash),q.cast.total?'待入帳理賠 '+money(q.cast.total)+'，到期前排定 '+money(q.cast.byBill)+'。未到帳不能花。':'預估不算尚未發生的收入或理賠。');
 const clock=q.storm?.at!=null?moment(q.storm.at):'尚無近期預報';
 const already=(s.shop.damage||0)+(s.lots.low.damage||0);
 scope('暴雨快看',q.storm?.active?'暴雨進行中':clock,(already?'目前需修繕 '+money(already)+'。':'')+(q.loss.items.length?q.loss.items.map(x=>x.label+'：下場雨直接損失試估 '+money(x.amount)+'，'+x.policyState).join('；')+'。不含停業或延租。':already?'尚未修好，不再重算同一筆。':'目前沒有需列入雨損預估的資產。'));
 if(q.payout.unfiled||q.payout.projected)scope('保單不是現金',q.payout.unfiled?'可申請、未送出 '+money(q.payout.unfiled):'可能覆蓋 '+money(q.payout.projected),'依事故資格、限額與生效日。未請領、未到帳均不算手頭。');
 return [
  option('去麵包坊','下一班看店裡的班表；到場再接，不會自動給薪。','guideGo','job'),
  option('去批發市場','早攤與宵夜的食材分開。','guideGo','market'),
  option('看我的攤位','查看庫存、人潮、收班、修理或退租。','guideGo','shop'),
  option('比較河岸／坡地','河岸便宜、租金高；坡地較貴，避開同一場積水。','compareLand',null),
  ...(!s.week?[option('問中古車行','比較留車、自用、商用短租和寄售。','guideGo','dealer'),option('看公所商圈公告','看客流、進貨和車行的新案；不會替你付款。','guideGo','hall')]:[]),
  option('看保障與理賠','只帶路，不會代你投保或請款。','guideGo','cover')
 ];
}
function guidePanel(a){
 const tabs=E('div',{className:'helpTabs'});
 for(const [id,label] of [['lesson','新手教學'],['brief','懶人包']]){
  const b=E('button',{type:'button',textContent:label});b.dataset.tab=id;b.setAttribute('aria-pressed',String(guideTab===id));b.onclick=()=>{guideTab=id;renderPanel(true);};tabs.append(b);
 }
 a.append(tabs);
 if(guideTab==='brief')return guideSummary(a);
 a.append(E('p',{textContent:'從你想學的玩法開始。每一步只告訴你去哪、做什麼；花錢、等時間和領薪都由你確認。'}));
 const v=currentLesson(), choices=[];
 if(v){
   a.append(E('p',{className:'state',textContent:(v.done?'✓ 完成｜':'目前第 '+v.step+'／'+v.total+' 步｜')+v.title+(v.detail?'：'+v.detail:'')}));
   if(!v.done&&v.target)choices.push(option('帶我去這一步',v.detail,'guideGo',v.target,true,'primary'));
   choices.push(option('暫停教學','繼續自由玩，不重置進度。','stopGuide',null));
 }
 for(const c of guideCards){
  if(s.week&&c.id==='carHire')continue;
  const cv=guideStep(s,c.id),checked=guideSeen.has(c.id)||cv?.done;
  choices.push(option((checked?'✓ ':'')+c.title,c.blurb,'pickGuide',c.id,true,c.id==='job'&&!lessonId?'primary':''));
 }
 return choices;
}
function guideVisit(k){
 if(selfBusy()){
   if(k===(s.open?.site??'shop')){active=k;openMenu('place');}
   else toast('營業中不能離攤。可先查看自己的攤位。');
   return;
 }visit(k);
}
function followLesson(){
 const v=currentLesson();
 if(!v||v.done){guideTab='lesson';openMenu('guide');return;}
 if(!v.target){openMenu('time');return;}
 guideVisit(v.target);
}

function stat(){
 $('dateText').textContent='第 '+day(s.t)+' 天 · 週'+['一','二','三','四','五','六','日'][(day(s.t)-1)%7];
 $('clock').textContent=hh(s.t);$('balance').textContent=money(s.cash);
 const f=forecast(s),news=weekNews(s),townPulse=pulseView(s,{DAY});
 $('forecast').textContent=news?news.label:f?'暴雨預報：第 '+day(f.at)+' 天':s.weather>s.t?weather(s):townPulse?.active?townPulse.def.title:weather(s);
 $('weekBtn').textContent=s.week?(s.week.report?'看七天結算':day(s.t)>7?'營運週・待結算':'營運週・第 '+day(s.t)+' 天'):'七天營運週';
 $('weekBtn').dataset.active=String(!!s.week&&!s.week.report);
 $('where').textContent=active?nameOf(active):'溪谷街區 · 自由養成';
 const nextLease=leaseFindJobs(s).find(j=>j.kind!=='owed'&&(j.kind==='care'||j.opens<=s.t));
 const nextHaul=haulDeadline(s);
 const leaseUrgent=nextLease&&nextLease.at-s.t<=DAY;
 const haulUrgent=nextHaul!==null&&nextHaul-s.t<=DAY;
 const nextCorp=corpAgenda(s).find(j=>j.kind==='fit');
 const corpUrgent=nextCorp&&nextCorp.at-s.t<=DAY;
 const hire=fleetBusy(s),carUrgent=hire&&hire.due-s.t<=DAY;
 const urgent=leaseUrgent||haulUrgent||corpUrgent||carUrgent;
 const corpFirst=corpUrgent&&(!leaseUrgent||nextCorp.at<=nextLease.at)&&(!haulUrgent||nextCorp.at<=nextHaul);
 const haulFirst=haulUrgent&&(!leaseUrgent||nextHaul<=nextLease.at);
 const timeMenu=document.querySelector('button[data-menu="time"]');
 timeMenu.dataset.due=String(!!urgent);
 timeMenu.setAttribute('aria-label',urgent?'時鐘與排程，有承諾即將到期':'時鐘與排程');
 const x=getWorkState(s),o=$('objective');o.hidden=!(x||walkTo||s.open||urgent);
 if(x)o.textContent='麵包坊早班 '+x.step+'／4｜'+x.label+' → '+nameOf(x.expectedSite)+(s.open?.staff?'；員工攤位已收 '+money(s.open.total):'');
 else if(s.open)o.textContent=(walkTo?'正往 '+nameOf(walkTo)+' · ':'')+(s.open.staff?'員工顧':'你的')+modes[s.open.m].name+'攤'+(s.open.site==='high'?'（坡地）':'')+'｜已收 '+money(s.open.total);
 else if(walkTo)o.textContent='正在前往 '+nameOf(walkTo);
 else if(corpFirst)o.textContent='企業驗收｜'+nameOf(nextCorp.target)+' '+moment(nextCorp.at)+' 前';
 else if(haulFirst)o.textContent='社區工單｜'+moment(nextHaul)+' 前交貨';
 else if(carUrgent&&(!leaseUrgent||hire.due<nextLease.at))o.textContent='還車待辦｜'+(hire.due<=s.t?'可到車行驗車':moment(hire.due));
 else if(leaseUrgent)o.textContent='房東待辦｜'+nameOf(nextLease.target)+(nextLease.kind==='care'?'點交 ':'續租 ')+moment(nextLease.at)+' 前';
 lessonMini();receiptSync();planButton();
}
function near(){
 let best=null,min=2;for(const k in mapSlots){const o=mapSlots[k],d=Math.abs(p[0]-o.x)+Math.abs(p[1]-o.y);if(d<min){min=d;best=k;}}return best;
}
function controls(){
 document.querySelectorAll('.pad button').forEach(b=>b.disabled=auto||selfBusy()||!!menu);
 const n=near(),b=$('interact');b.querySelector('strong').textContent=selfBusy()?'看營業':n?'互動':'找地點';b.disabled=!!menu;
 $('keysHelp').textContent=auto?'自動尋路｜點人物或用地點選單':'方向鍵／WASD 移動 · E 互動';
 $('game').dataset.menu=menu||'map';$('planBtn').dataset.active=String(menu==='plan');paintMinimap(s,p,walkTo);
}
function cues(){
 const n=near(),goal=getWorkState(s)?.expectedSite;
 for(const k in mapSlots){
  const b=$('pins').querySelector('[data-pin="'+k+'"]');if(!b)continue;
  b.disabled=selfBusy()||!!menu;b.className='pin'+(k===n?' nearby':'')+(k===goal?' task':'');
  if(b.dataset.label!==nameOf(k)){b.dataset.label=nameOf(k);b.replaceChildren(E('span',{textContent:pinTags[k]}),document.createTextNode(nameOf(k)));}
 }
}
function initPins(){
 $('pins').replaceChildren(...Object.keys(mapSlots).map(k=>{
   const b=E('button',{type:'button'});b.dataset.pin=k;b.setAttribute('aria-label','前往 '+places[k].n);b.onclick=()=>visit(k);return b;
 }));cues();
}
function view(){
 paintMinimap(s,p,walkTo);
 const W=$('viewport').clientWidth,H=$('viewport').clientHeight;
 const zoom=Math.max(W/WORLD_W,H/WORLD_H,(W<601?1.12:1.03)),ww=W/zoom,hh=H/zoom;
 const x0=Math.max(0,Math.min(WORLD_W-ww,rx-ww/2)),y0=Math.max(0,Math.min(WORLD_H-hh,ry-hh/2));
 $('world').querySelector('svg')?.setAttribute('viewBox',[x0,y0,ww,hh].join(' '));
 $('player')?.setAttribute('transform','translate('+rx+' '+ry+')');
 for(const k in mapSlots){
  const b=$('pins').querySelector('[data-pin="'+k+'"]');if(!b)continue;
  const o=mapSlots[k],x=(mx(o.x)-x0)*zoom,y=(my(o.y)-y0)*zoom;
  b.style.left=x+'px';b.style.top=(y-10)+'px';
  const close=Math.abs(p[0]-o.x)+Math.abs(p[1]-o.y)<(innerWidth<600?7:12);
  b.style.visibility=x>26&&x<W-26&&y>36&&y<H-15&&(close||walkTo===k||getWorkState(s)?.expectedSite===k)?'visible':'hidden';
 }
}
function pos(next,instant=false,ms=78){
 const dx=next[0]-p[0],dy=next[1]-p[1];if(dy)faceDir=dy>0?'down':'up';else if(dx)faceDir=dx>0?'right':'left';
 p=next;$('world').dataset.pos=p.join();
 const tx=mx(p[0]),ty=my(p[1]),actor=$('player');
 if(actor&&typeof townActor==='function'&&actor.dataset.faceDir!==faceDir){
  actor.dataset.faceDir=faceDir;actor.innerHTML=townActor('player',-13,-21,26,35,faceDir);
 }
 if(frame!==null)cancelAnimationFrame(frame);frame=null;
 if(instant||reduced){rx=tx;ry=ty;view();}else{
   const ax=rx,ay=ry,at=performance.now();
   const t=now=>{if(p!==next){frame=null;return;}const q=Math.max(0,Math.min(1,(now-at)/ms));rx=ax+(tx-ax)*q;ry=ay+(ty-ay)*q;view();frame=q<1?requestAnimationFrame(t):null;};
   frame=requestAnimationFrame(t);
 }
 cues();controls();
}
function terrain(){
 $('world').innerHTML=mapArt(s);$('world').dataset.pos=p.join();
 const g=$('patrons');if(g)g.innerHTML=crowd(s.open?.cust,s.open?.site);
 const actor=$('player');if(actor&&typeof townActor==='function')actor.innerHTML=townActor('player',-13,-21,26,35,faceDir);
 view();
}
function stopWalk(){if(walking!==null)clearTimeout(walking);walking=null;walkTo=null;pendingArrival=null;}
function arrive(k){
 const context=pendingArrival;stopWalk();active=k;openMenu('place',context);
}
function hop(path,k){
 if(!path.length){walking=null;arrive(k);return;}
 pos(path.shift());walking=setTimeout(()=>hop(path,k),reduced?18:88);
}
function visit(k,arrival=null){
 if(selfBusy()||!mapSlots[k])return;
 closeBox(false);stopWalk();pendingArrival=arrival;
 if(near()===k){arrive(k);return;}
 const o=mapSlots[k],way=route(p,[o.x,o.y]);
 if(!way?.length){pendingArrival=null;toast('現在走不到這裡。請從小鎮道路繞過去。');return;}
 walkTo=k;stat();hop(way,k);
}
function step(d){
 if(!d||auto||selfBusy()||menu)return false;
 const hadRoute=walkTo!==null;stopWalk();
 const q=[p[0]+d[0],p[1]+d[1]];
 if(!passable(...q)){if(hadRoute)stat();return false;}
 active=null;pos(q,false,62);stat();return true;
}
function toast(str){const a=$('toast');a.textContent=str;a.hidden=!str;if(toastTimer!==null)clearTimeout(toastTimer);if(str)toastTimer=setTimeout(()=>{a.hidden=true;toastTimer=null;},2800);}
function openMenu(k,context=null){
 if(k==='place'&&!active)return;stopWalk();msg='';
 if(k==='place')coopDesk=context?.arrival==='coop';
 if(k==='place'&&active==='market'){
  seasonDesk=context?.arrival==='season';
  counterDesk=context?.arrival==='counter'?counterDefault(s,context.ingredient):null;
  pairDesk=context?.arrival==='pair';
  if(context?.arrival==='equipment')eqOpen=true;
  else if(context){eqOpen=false;marketCategory=context.market??null;if(context.ingredient)ingredientMode=context.ingredient;}
  else marketCategory=null;
 }
 if(k==='place'&&(active==='shop'||active==='garage'))crewDeskOpen=context?.arrival==='crew';
 if(k==='place'&&active==='hall'){goalsDesk=context?.arrival==='goals';recoveryOpen=context?.arrival==='recovery';streetDesk=context?.arrival==='street';auctionDesk=context?.arrival==='auction';}
 if(k==='place'&&active==='garage'){bayletDesk=context?.arrival==='baylet';if(bayletDesk){workshopOpen=true;growthOpen=true;pledgeOpen=false;}managerDesk=context?.arrival==='manager';if(managerDesk){workshopOpen=true;growthOpen=true;pledgeOpen=false;}depotDesk=context?.arrival==='depot';if(depotDesk){workshopOpen=true;growthOpen=true;pledgeOpen=false;}capDesk=context?.arrival==='capacity';if(capDesk){workshopOpen=true;growthOpen=true;pledgeOpen=false;}}
 if(k==='place'&&active==='garage'&&['workshop','growth','pledge'].includes(context?.arrival)){workshopOpen=true;growthOpen=context.arrival!=='workshop';pledgeOpen=context.arrival==='pledge';}
 if(k==='bag'&&menu!=='bag'){bagTab='items';itemChoice=null;}
 if(k==='week'&&menu!=='week')choosingWeek=false;
 if(k==='notices'&&menu!=='notices'){noticeSelection=null;clearReceiptBanner();}
 menu=k;$('overlay').hidden=false;controls();cues();stat();renderPanel(true);
 setTimeout(()=>$('close').focus({preventScroll:true}),0);
}
function closeBox(focus=true){if(!menu)return;tooltipHide();menu=null;msg='';$('overlay').hidden=true;controls();cues();if(focus)$('interact').focus({preventScroll:true});}
function redraw(){stat();terrain();controls();cues();if(menu)renderPanel();}
function renderPanel(initial=false){
 const a=$('action'),top=a.scrollTop,prev=document.activeElement;
 const previous=a.contains(prev)?{key:prev.dataset.key,v:prev.dataset.value}:null;
 const hoverKey=tooltipFor?.matches(':hover')?tooltipFor.dataset.value:null;
 tooltipHide();a.replaceChildren();
 let t='',sub='',face=null,choices=[];
 if(menu==='place'){
  t=nameOf(active);[sub,face]=tags[active];
  if(active==='garage'&&workshopOpen&&!s.week){t=pledgeOpen?'客戶預約簿':growthOpen?'第二工位':'志偉修車廠';sub=pledgeOpen?'本人見證與客戶帳期':growthOpen?'工坊整備與客戶驗收':'小鎮生意與合約';face='doctor';}
  if(active==='high'&&storeLocked(s,'high')){t='坡地正式店';sub='自營餐飲與四餐排程';face='service';}
  if(active==='market'&&pairDesk&&s.marketPair){t='兩餐共用一車';sub='黃美珠的市場共車簿';face='neighbor';}
  if(active==='hall'&&goalsDesk&&!s.week){t='兩週想守住什麼';sub='吳秀芬的經營目標';face='bookkeeper';}
  if(active==='hall'&&recoveryOpen&&!s.week){t='暴雨共修';sub='同一位師傅與兩戶現金流';face='bookkeeper';}
  if(active==='garage'&&bayletDesk&&!s.week){t='工位暫讓簿';sub='曾正彥的現金與檔期';face='doctor';}
  if(active==='garage'&&managerDesk&&!s.week){t='把工坊交給店長';sub='方淑芬的授權與驗收';face='doctor';}
  if(active==='garage'&&depotDesk&&!s.week){t='備件採購與庫存';sub='現買、先付與空屋';face='doctor';}
  if(active==='garage'&&capDesk&&!s.week){t='工坊的三張約';sub='客戶、驗收和保證款';face='doctor';}
  if(active==='hall'&&auctionDesk&&!s.week){t='標到不等於到手';sub='查看、競價與現金流';face='bookkeeper';}
  if(active==='hall'&&streetDesk&&!s.week){t='戲院街的兩週';sub='施工、聯營與空間';face='bookkeeper';}
  if(crewDeskOpen&&(active==='shop'||active==='garage')&&!s.week){t='張雅雯的排班簿';sub='攤位與工坊共用人手';face='service';}
  if(active==='market'&&eqOpen&&s.gear&&!s.week){t='市場設備行';sub='查驗、代售與自用';face='neighbor';}
  if(active==='market'&&counterDesk&&storeOpen(s)){t='這餐怎麼配';sub='批發市場｜補貨與菜單';face='service';}
  const sh=getWorkState(s);
  if(s.open&&active===(s.open.site??'shop')&&!sh&&!crewDeskOpen){
   a.append(saleBlock());choices=[option('提早收攤',s.open.staff?'保留已售收入與剩貨；員工薪資不退。':'保留已售收入與剩貨。','stop',null,true,'primary')];
   if(active==='shop'&&s.open.staff&&!s.week&&crewIn(s,'shop'))choices.unshift(crewEntry());
  }else if(sh){
   a.append(E('p',{textContent:'當班差事正在進行。走完四個步驟才能領薪。'}),E('p',{className:'state',textContent:sh.label+'｜下一站：'+nameOf(sh.expectedSite)}));
   choices.push(active===sh.expectedSite?option(sh.label,'照順序完成。最後回麵包坊簽收才發薪。','workTask',active,true,'primary'):travel(sh.expectedSite));
   choices.push(option('取消本班','不領薪；今天這班不能重接。','abortWork',null,true,'destructive'));
  }else choices=placeOptions(a,active);
 }else if(menu==='travel'){
  t='附近的地點';sub='鄉里地圖';
  a.append(E('p',{textContent:'走路不推進時鐘。點目的地會走過去，或靠近建物再按 E。自由探索新增中古車行與獨立檢測所。'}));
  choices=Object.keys(places).map(k=>option(nameOf(k),tags[k][0],'travel',k,true));
  choices.push(option('自動尋路：'+(auto?'開':'關'),auto?'停用後恢復手動方向。':'開啟後優先引導差事下一站，不會替你領薪。','auto',null,true));
 }else if(menu==='notices'){
  const r=receiptsPanel(a);t=r.title;sub=r.sub;face='bookkeeper';choices=[option('看今日待辦','回看下一步，不改已讀狀態。','planOpen'),...r.choices];
 }else if(menu==='plan'){
  t='今日待辦';sub='從下一步直接帶路';face='bookkeeper';choices=plannerPanel(a);
 }else if(menu==='cashWeek'){
  t='七天現金表';sub='帳單與回款的先後';face='bookkeeper';choices=cashWeekPanel(a);
 }else if(menu==='week'){
  const w=weekPanel(a);t=w.title;sub=w.subtitle;face='bookkeeper';choices=w.opts;
 }else if(menu==='bag'){
  t='我的背包';sub='隨身物品與角色';face='player';choices=bagPanel(a);
 }else if(menu==='guide'){
  t=guideTab==='brief'?'理財懶人包':'新手教學';sub='溪谷小鎮指南';choices=guidePanel(a);
 }else if(menu==='landCompare'){
  t='哪塊地適合我？';sub='地產一覽';a.append(E('p',{textContent:'河岸空地 '+money(floors.low.price)+'｜租金 '+money(floors.low.rent)+'／週，暴雨時可能淹水。坡地 '+money(floors.high.price)+'｜租金 '+money(floors.high.rent)+'／週，本試玩可避開同一場積水。兩塊都需付兩期建造，完工招租才會有租金。'}));
  choices=[option('去看河岸空地','只看地，不付款。','guideGo','low'),option('去看坡地空地','只看地，不付款。','guideGo','high'),option('回懶人包','','backBrief',null)];
 }else if(menu==='time'){
  t='小鎮時鐘';sub='24 小時排程';
  const f=forecast(s),rain=s.agenda.find(e=>e.k==='storm');
  const rt=restStatus(s);
  a.append(E('p',{className:'state',textContent:townStatus()+'｜本輪已工作 '+(rt.used/60)+' 小時，還能親自工作 '+(rt.capacityLeft/60)+' 小時。'+(rt.required?'先休息再上工。':'')+(rt.restUntil>s.t?' 最早恢復：'+moment(rt.restUntil)+'。':'')}));

  a.append(E('p',{textContent:(f?'暴雨預報：'+moment(f.at)+'。':'現在 '+moment(s.t)+'。')+'快轉不會替你接班或給薪。'}));
  if(getWorkState(s))a.append(E('p',{className:'state',textContent:'麵包坊班中不能快轉。先做完或取消。'}));
  else if(selfBusy())a.append(E('p',{className:'state',textContent:'你正在顧攤，完成這班後可以休息；員工顧攤則不占你的時間。'}));
  else choices=[...tenantClock(a),...corpClock(a),...eqAgenda(a),...haulClock(a),...fleetClock(a),...workshopClock(a),...crewClock(),...streetClock(),...depotClock(),...aucClock(),...mgrClock(),...((s.marketPair?.open||storeOpen(s))&&s.open?.staff?[option('等員工收攤','仍會照實出貨、下雨或結算。','wait',s.open.end)]:[]),...(goalLive(s)?[option('等兩週目標結算','所有帳單與營運照原時間。','wait',s.goal.end)]:[]),...(bayletLive(s)?[option(s.baylet.state==='return'?'等到工位交回截止':'等工位允許點交','其他經營照原時鐘。','wait',s.baylet.state==='return'?s.baylet.cut:s.baylet.due)]:[]),s.week&&!s.week.report?option('等到七天結算','跳過這段工作與開攤機會；已排帳單照付。','wait',s.week.at):null,...(storeOpen(s)||s.marketPair?.open||fleetBusy(s)||haulDeadline(s)!=null||s.growth?.job?.windowOpen!=null||leaseFindJobs(s).some(j=>j.kind==='care')?[option('過 15 分鐘','需要安排兩件事時，用較短的時間慢慢排。','wait',s.t+15)]:[]),option('過 1 小時','途中照常處理事件。','wait',s.t+60),...(storeOpen(s)?[option('等一週同一時刻','只推進到七天後。費用照付，不替你開店。','wait',s.t+WEEK)]:[]),option('休息 6 小時','施工、租金、員工開店照常結算；你不接新工作。','rest',null),option('到明早 05:00','不會自動上班。','wait',nextClock(s,300)),rain?option('下場雨：第 '+day(rain.at)+' 天','暴雨出現時先停下。','wait',rain.at):null].filter(Boolean);
 }else{
  t='我的帳本';sub='錢袋與紀錄';
  const loan=s.loan?3500*s.loan.left+s.loan.late:0;
  carLedger(a);workshopLedger(a);growthLedger(a);pledgeLedger(a);recoveryLedger(a);bridgeLedger(a);corpLedger(a);eqLedger(a);
  a.append(E('p',{className:'state',textContent:'可用 '+money(s.cash)+'｜未付 '+money(s.due)+'｜待付週款 '+money(loan)+'｜待理賠 '+money(s.claims.reduce((sum,x)=>sum+x.amount,0))}));
  for(const e of s.log.slice(0,11)){const l=E('div',{className:'ledgerLine'});l.dataset.kind=e.k;l.append(E('small',{textContent:moment(e.t)}),E('span',{textContent:e.s}));a.append(l);}
  choices=[...(!s.week?[option('看七天現金表','把知道日期的帳單和付款放在一起；只查看。','cwOpen',null,true,'primary')]:[]),option('重開一局','離線原型沒有存檔。','restart',null,true,'destructive')];
 }
 $('dockGuide').hidden=menu==='guide'||menu==='landCompare';$('boxTag').textContent=sub;$('boxTitle').textContent=t;$('badge').innerHTML=face&&typeof sprite==='function'?sprite(face):'◆';
 a.dataset.at=menu==='place'?active:menu;
 if(menu==='place'&&active==='garage'&&workshopOpen&&pledgeOpen&&!s.week)a.dataset.detail='pledge';
 else if(menu==='place'&&active==='hall'&&recoveryOpen&&!s.week)a.dataset.detail='recovery';
 else if(menu==='cashWeek')a.dataset.detail='cashWeek';
 else if(menu==='place'&&active==='garage'&&managerDesk)a.dataset.detail='manager';
 else if(menu==='place'&&(active==='hall'&&auctionDesk||aucReserve(s,active)))a.dataset.detail='auction';
 else if(menu==='place'&&(active==='garage'&&depotDesk||depotLock(s,active)||active==='market'&&s.depot?.pending?.site==='market'))a.dataset.detail='depot';
 else if(menu==='place'&&active==='garage'&&capDesk)a.dataset.detail='capacity';
 else if(menu==='place'&&(active==='hall'&&streetDesk||streetLock(s,active)))a.dataset.detail='street';
 else if(menu==='place'&&crewDeskOpen&&(active==='shop'||active==='garage'))a.dataset.detail='crew';
 else if(menu==='place'&&active==='hall'&&!recoveryOpen&&a.querySelector('#bridge-card'))a.dataset.detail='bridge';
 else delete a.dataset.detail;
 if(msg){const note=E('p',{className:'message',textContent:msg});note.setAttribute('role','status');a.append(note);}
 if(choices.length){const row=E('div',{className:'commands'});row.append(...choices.map(btn));a.append(row);}
 a.scrollTop=initial?0:top;
 if(!initial&&previous?.key){
  const match=Array.from(a.querySelectorAll('button:enabled')).find(b=>b.dataset.key===previous.key&&b.dataset.value===previous.v);
  (match||a.querySelector('button:enabled')||$('close')).focus({preventScroll:true});
 }
 if(hoverKey&&menu==='bag'&&bagTab==='items'){
  const cell=Array.from(a.querySelectorAll('.filledSlot')).find(b=>b.dataset.value===hoverKey&&b.matches(':hover'));
  if(cell)tooltipShow(cell,inventoryItems(s).get(hoverKey));
 }
}
function saleMotion(){
 if(timer!==null)clearTimeout(timer);timer=null;if(!selfBusy())return;
 timer=setTimeout(()=>{shopTick(s);redraw();saleMotion();},reduced?95:255);
}
function playInteract(){
 if(menu){closeBox();return;}
 if(selfBusy()){active=s.open?.site??'shop';openMenu('place');return;}
 const k=near();if(k)arrive(k);else openMenu('travel');
}
function perform(key,v){
 firstGuideHint=false;
 if(key==='planOpen'){openMenu('plan');return;}
 if(['counterOpen','counterBack','counterMeal','counterPreset','counterStep','counterFresh'].includes(key)){
  if(menu!=='place'||active!=='market'||near()!=='market'||!storeOpen(s))return;
  if(key==='counterOpen'){counterDesk=counterDefault(s,v);seasonDesk=false;}
  else if(key==='counterBack')counterDesk=null;
  else if(key==='counterMeal')counterDesk=counterDefault(s,v);
  else{
   const d=counterDraft(counterDesk);if(!d)return;
   if(key==='counterPreset'&&COUNTER_PLANS[v])d.targets=[...COUNTER_PLANS[v]];
   if(key==='counterFresh'&&['early','whole'].includes(v))d.fresh=v;
   if(key==='counterStep'&&/^[01]:-?1$/.test(v)){
    const [i,dir]=v.split(':').map(Number),n=d.targets[i]+6*dir;
    if(n>=0&&n<=36&&(n||d.targets[1-i]))d.targets[i]=n;
   }
  }
  msg='';renderPanel(['counterOpen','counterBack','counterMeal'].includes(key));return;
 }
 if(key==='counterApply'||key==='counterDrop'){
  if(menu!=='place'||v?.site!==active||near()!==active||!storeOpen(s))return;
  if(key==='counterApply'){
   if(active!=='market'||counterDesk!==v.m)return;
   const q=counterQuote(s,v,counterH());
   if(!q||q.why){msg=q?.why??'時間已變，請更新這餐。';renderPanel();return;}
   if(q.pay&&!confirm('確定補 '+q.n+' 份、花 '+money(q.pay)+' 和本人 15 分鐘？照原時鐘報廢，不會替你開店。'))return;
  }
 }

 if(key==='menuOpen'||key==='menuBack'){
  if(menu!=='place'||active!=='market'||near()!=='market'||!storeOpen(s))return;
  seasonDesk=key==='menuOpen';msg='';renderPanel(true);return;
 }
 if(key.startsWith('menu')){
  if(menu!=='place'||active!=='market'||near()!=='market'||!seasonDesk||v?.site!=='market')return;
  const q=seasonQuote(s,key,v,seasonUIH());
  if(!q||q.why){msg=q?.why??'這檔已更新，請重看。';renderPanel();return;}
  if(key==='menuBook'&&!confirm('立刻付 '+money(q.cost)+' 訂 36 份。活動日要到市場領；逾時不退。確定？'))return;
 }
 if(key==='pairOpen'||key==='pairBack'){
  if(menu!=='place'||active!=='market'||near()!=='market'||s.week||!s.marketPair)return;
  pairDesk=key==='pairOpen';msg='';renderPanel(true);return;
 }
 if(key.startsWith('pair')){
  if(menu!=='place'||active!=='market'||near()!=='market'||s.week||!pairDesk||v?.site!=='market')return;
  if(key==='pairBook'){
   const why=pairBookWhy(s,v.group,v.term,pairH()),fee=PAIR_TERMS[v.term]?.fee;
   if(why||!confirm('現在付 '+money(fee)+' 留位費，不取貨也不退。明天另付實領貨款。確定？'))return;
  }
  if(key==='pairCancel'&&!confirm('留位費不退，不再扣貨款，14 天後可再留位。確定？'))return;
 }
 if(key==='goalsOpen'||key==='goalsBack'){
  if(menu!=='place'||active!=='hall'||near()!=='hall'||s.week||day(s.t)<28)return;
  goalsDesk=key==='goalsOpen';recoveryOpen=false;streetDesk=false;auctionDesk=false;msg='';renderPanel(true);return;
 }
 if(key==='goalsStart'||key==='goalsDrop'){
  if(menu!=='place'||active!=='hall'||near()!=='hall'||!goalsDesk||s.week||v?.site!=='hall')return;
  if(key==='goalsDrop'&&!confirm('只撤下這輪計分。之前的現金、庫存和合約不會退回，確定？'))return;
 }
 if(key==='cwOpen'){if(!s.week)openMenu('cashWeek');return;}
 if(key==='cwBack'){openMenu('ledger');return;}
 if(key==='cwGuard'){if(menu==='cashWeek'&&!s.week){s.cashweekGuard=!s.cashweekGuard;msg='';redraw();}return;}
 if(['brTake','brRenew','brPay'].includes(key)){
  if(menu!=='place'||active!=='hall'||v?.site!=='hall'||near()!=='hall'||s.week)return;
  const b=bridgeActive(s);
  if(key==='brTake'){const q=bridgeOpening(s,bridgeH());if(!q||!confirm('現在拿 '+money(q.funds)+'，到 '+moment(q.at)+' 要還 '+money(q.amount)+'。借款不算收入，確定簽？'))return;}
  if(key==='brRenew'){const q=bridgeRenewQuote(s,bridgeH());if(!q||!confirm('舊款 '+money(q.old)+' 換成新總額 '+money(q.amount)+'，口袋只多 '+money(q.funds)+'，新增費用 '+money(q.fee)+'。仍要換？'))return;}
  if(key==='brPay'&&(!b||!confirm('現在用口袋現金繳清 '+money(b.amount)+'。確定？')))return;
 }
 if(key==='mgrOpen'||key==='mgrBack'){
  if(menu!=='place'||active!=='garage'||s.week||!(mgrCanOffer(s)||s.manager)||getWorkState(s))return;
  managerDesk=key==='mgrOpen';depotDesk=false;capDesk=false;workshopOpen=true;growthOpen=true;pledgeOpen=false;crewDeskOpen=false;msg='';renderPanel(true);return;
 }
 if(key==='coopBack'&&menu==='place'&&active===v?.site){coopDesk=false;redraw();return;}
 if(key==='bayletOpen'||key==='bayletLeave'){
  if(menu!=='place'||active!=='garage'||near()!=='garage'||s.week||!(bayletCan(s)||s.baylet))return;
  bayletDesk=key==='bayletOpen';depotDesk=false;capDesk=false;managerDesk=false;workshopOpen=true;growthOpen=true;pledgeOpen=false;
  msg='';renderPanel(true);return;
 }
 if(key==='bayletSign'||key==='bayletBack'){
  if(menu!=='place'||!bayletDesk||active!=='garage'||near()!=='garage'||v?.site!=='garage'||s.week)return;
  if(key==='bayletSign'&&!confirm('現付 6,000 整理工位。這段不能提前收回自家工位；原租屋、攤位照常。確定？'))return;
 }
 if(['storeFit','storeOpen','storeHire','storeExit','storeFlip'].includes(key)){
  if(menu!=='place'||active!=='high'||near()!=='high'||v?.site!=='high'||s.week)return;
  if(key==='storeFit'&&!confirm('整裝費 28,000 不退，完工後每週 4,500。自用期間不能同時出租。確定？'))return;
  if(key==='storeFlip'&&!confirm('改定位需付 6,500，隔日生效；今天不回溯。確定？'))return;
  if(key==='storeExit'&&!confirm('舊整裝不退，停未來店維護，恢復出租資格。'+(s.store?.seasonPick?.state==='waiting'?'未取的整箱限定菜不退。':s.stock.some(b=>b.season)?'尚未售出的限定菜會報廢。':'')+'確定？'))return;
 }
 if(['relayFit','relayStrike','relayOpen','relayHire'].includes(key)){
  if(menu!=='place'||active!=='high'||near()!=='high'||v?.site!=='high'||s.week)return;
  if(key==='relayFit'&&!confirm('現付 '+money(RELAY_SETUP)+' 及本人一小時。兩天整裝，在用時這棟不收租。確定？'))return;
  if(key==='relayStrike'&&!confirm('撤出後不再付維護；整裝費不退、河岸修繕不消失。確定？'))return;
 }
 if(['coopChoose','coopClose','coopStock'].includes(key)){
  const spot=key==='coopChoose'?'garage':key==='coopStock'?'market':COOP_DEALS[coopPending(s)?.branch]?.site;
  if(!spot||menu!=='place'||active!==spot||near()!==spot||v?.site!==spot||s.week||key==='coopChoose'&&!managerDesk)return;
  if(key==='coopChoose'&&!confirm('這輪只能選一個。先付登記費 2,200 不退，明天到場才付尾款。確定？'))return;
  if(key==='coopClose'&&!confirm('現在支付尾款 '+money(COOP_DEALS[coopPending(s).branch].tail)+'，花 30 分鐘完成點交。確定？'))return;
 }
 if(['mgrSign','mgrMake','mgrCheck','mgrDecline','mgrExit'].includes(key)){
  if(menu!=='place'||active!=='garage'||near()!=='garage'||v?.site!=='garage'||s.week||!managerDesk)return;
  if(key==='mgrSign'&&!confirm('從下週起三週使用'+(v.community?'社區急件版（第 2 週改由本人提早驗收）':'普通試營客戶')+'。今天不扣錢，不與普通散案同時賺。確定？'))return;
  if(key==='mgrMake'&&!confirm('現在付 '+money((s.manager?.current?.kit??0)+MGR_SELF)+' 親自整備，還要留時間驗收。確定？'))return;
  if(key==='mgrExit'&&!confirm('結束後不再由店長扣款，既有應收照原日。確定退出？'))return;
 }
 if(key==='aucOpen'||key==='aucBack'){
  if(menu!=='place'||active!=='hall'||s.week||!aucAvailable(s,aucH())||getWorkState(s))return;
  auctionDesk=key==='aucOpen';streetDesk=false;recoveryOpen=false;msg='';renderPanel(true);return;
 }
 if(['aucRead','aucLook','aucBid','aucSkip','aucPay','aucKeys','aucFit'].includes(key)){
  const spot=['aucLook','aucKeys','aucFit'].includes(key)?v?.lot:'hall';
  if(menu!=='place'||active!==spot||v?.site!==spot||near()!==spot||s.week||spot==='hall'&&!auctionDesk)return;
  if(key==='aucBid'&&!confirm('現在扣 '+money(aucDeposit(v.amount))+'，中標後還要付 '+money(v.amount-aucDeposit(v.amount))+'。送件後不能撤回。確定？'))return;
  if(key==='aucPay'&&!confirm('現在付清尾款 '+money(s.auction?.tail??0)+'；只排點交，還不能收租。確定？'))return;
  if(key==='aucFit'&&!confirm('現在付 '+money(AUCTION_FIT[v.plan]?.cash??0)+' 整備；等完工才會開放。確定？'))return;
 }
 if(key==='dpOpen'||key==='dpBack'){
  if(menu!=='place'||active!=='garage'||!depotIn(s)||s.week||getWorkState(s))return;
  depotDesk=key==='dpOpen';capDesk=false;workshopOpen=true;growthOpen=true;pledgeOpen=false;crewDeskOpen=false;msg='';renderPanel(true);return;
 }
 if(['dpBuild','dpOrder','dpPickup','dpCancel','dpClose'].includes(key)){
  const spot=key==='dpPickup'?s.depot?.pending?.site:'garage';
  if(menu!=='place'||active!==spot||v?.site!==spot||near()!==spot||s.week||key!=='dpPickup'&&!depotDesk)return;
  if(key==='dpBuild'&&!confirm('現在付 42,000 整建，屋不能同時出租或出售。兩天完工，此後每週維護 3,900。確定？'))return;
  if(key==='dpOrder'){const d=depotQuote(s,v.mode,depotUiH());if(!d||d.why||!confirm('現在付 '+money(d.cost)+' 買 '+d.n+' 箱，'+moment(d.at)+' 才到；還要點收。確定？'))return;}
  if(key==='dpCancel'&&!confirm('取消扣物流保留費，其餘貨款退回。確定？'))return;
  if(key==='dpClose'&&!confirm('停止未來維護和佔用，整建費不退，剩貨按折價並在隔天才回款。確定？'))return;
 }
 if(key==='capJump'){
  if(menu==='place'&&active==='garage'&&capDesk&&['dealer','community'].includes(v)){
   const card=$('action').querySelector('[data-cap-choice="'+v+'"]');card?.scrollIntoView({block:'nearest'});card?.querySelector('button:enabled')?.focus({preventScroll:true});
  }
  return;
 }
 if(key==='capOpen'||key==='capBack'){
  if(menu!=='place'||active!=='garage'||s.week||!capAvailable(s)||getWorkState(s))return;
  capDesk=key==='capOpen';workshopOpen=true;growthOpen=true;pledgeOpen=false;crewDeskOpen=false;msg='';renderPanel(true);return;
 }
 if(['capSign','capMove','capExit'].includes(key)){
  if(menu!=='place'||active!=='garage'||v?.site!=='garage'||near()!=='garage'||s.week||!capDesk)return;
  if(key==='capSign'){const a=capQuote(s,v.key,capH());if(!a||a.why||!confirm('確定預留三個檔期，現在先付 '+money(a.amount)+' 保證款？要在指定時段由本人驗收。'))return;}
  if(key==='capMove'){const a=capMoveQuote(s,capH());if(!a||!confirm('改成 '+moment(a.from)+' 到 '+moment(a.to)+'，報價少 '+money(a.cut)+'，這期不能再改。確定？'))return;}
  if(key==='capExit'&&!confirm('提前退出要扣一筆 '+money(CAP_PLANS[capCurrent(s).key].loss)+' 的失約費（以剩餘保證款為限），其餘一天後退。確定？'))return;
 }
 if(key==='stOpen'||key==='stBack'){
  if(menu!=='place'||active!=='hall'||s.week||getWorkState(s))return;
  streetDesk=key==='stOpen';recoveryOpen=false;msg='';renderPanel(true);return;
 }
 if(['stRead','stSign','stDecline','stExit','stCheck','stBacker','stSwitch'].includes(key)){
  const site=key==='stCheck'?streetLeaseSite(s):'hall';
  if(menu!=='place'||s.week||active!==site||v?.site!==site||near()!==site||site==='hall'&&!streetDesk)return;
  if(key==='stSign'&&!confirm('確定簽下'+STREET_OFFERS[v.way].name+'？立即付 '+money(STREET_OFFERS[v.way].fee)+'；不保證收入。'))return;
  if(key==='stBacker'&&!confirm('確定現付 2,400 給第二週？至少要開一班售出 6 份，才有機會取得後續核定。'))return;
  if(key==='stSwitch'&&!confirm('確定現付 3,200 整理？第二週換成提供空間，不再享用指示牌。'))return;
  if(key==='stExit'&&!confirm('確定退出？已付的費用不退，已核定款照日入帳。'))return;
 }
 if(key==='crewOpen'||key==='crewBack'){
  if(menu!=='place'||!['shop','garage'].includes(active)||s.week||getWorkState(s))return;
  crewDeskOpen=key==='crewOpen';msg='';renderPanel(true);return;
 }
 if(key.startsWith('crew')){
  if(menu!=='place'||!crewDeskOpen||v?.site!==active||near()!==active||s.week)return;
  if(key==='crewSign'&&!confirm('現在付 '+money(CREW_BASE)+' 保留費，有效七天。班費另計，沒排班也不退。確定？'))return;
 }
 if(key==='cwAdvance'){
  if(menu!=='place'||active!==v?.k||near()!==active||s.week)return;
  const q=cashAdvanceQuote(s,v.k,cashWeekH());
  if(!q||!confirm('現在可收 '+money(q.credit)+'，少收 '+money(q.discount)+'，到原日期不會再收；屋況若仍不能住須退款。確定折價？'))return;
 }
 if(key==='planTrack'){
  if(menu!=='plan'||!planToggle(s,v))return;
  planPrefsExpanded=true;stat();renderPanel(true);return;
 }
 if(key==='planGo'){
  const dest=v?.target,shift=getWorkState(s);
  if(!dest||shift&&shift.expectedSite!==dest){toast('先完成麵包坊當班的下一步。');return;}
  if(selfBusy()){if(dest===(s.open?.site??'shop')){active=dest;openMenu('place');}return;}
  if(dest==='week'){openMenu('week');return;}
  if(!Object.hasOwn(places,dest))return;
  visit(dest,{arrival:v.arrival,market:v.market,ingredient:v.ingredient});return;
 }
 if(key==='recOpen'||key==='recBack'){
  if(menu!=='place'||active!=='hall'||s.week)return;
  recoveryOpen=key==='recOpen';msg='';renderPanel(true);return;
 }
 if(key.startsWith('rec')){
  if(menu!=='place'||active!=='hall'||v?.site!=='hall'||near()!=='hall')return;
  if(key==='recJoin'&&!confirm('共修啟動當晚，出租屋如果 20:00 還不能住，負擔臨住 4,200；原保單不賠這筆。確定免費登記？'))return;
 }
 if(key==='wsPledgeOpen'||key==='wsPledgeBack'){
  if(menu!=='place'||active!=='garage'||s.week||(!s.pledge&&!pledgeEligible(s)))return;
  pledgeOpen=key==='wsPledgeOpen';growthOpen=true;msg='';renderPanel(true);return;
 }
 if(key==='wsGrowOpen'||key==='wsGrowBack'||key==='wsGrowMaterial'||key==='wsGrowSource'){
  if(menu!=='place'||active!=='garage'||s.week||(!s.growth&&!growthEligible(s)))return;
  if(key==='wsGrowMaterial'){growthMaterial=v;renderPanel();return;}
  if(key==='wsGrowSource'){if(v==='cash'||v==='stock'&&depotKit(s))growthSource=v;renderPanel();return;}
  growthOpen=key==='wsGrowOpen';pledgeOpen=false;msg='';renderPanel(true);return;
 }
 if(key==='wsOpen'||key==='wsBack'){
  if(menu!=='place'||active!=='garage'||s.week)return;
  workshopOpen=key==='wsOpen';growthOpen=false;pledgeOpen=false;msg='';renderPanel(true);return;
 }
 if(key==='wsGo'){
  if(s.week)return;
  workshopOpen=true;growthOpen=false;pledgeOpen=false;visit('garage');return;
 }
 if(key.startsWith('ws')){
  if(menu!=='place'||v?.site!==active||near()!==active)return;
  if(key==='wsPledgeSign'){
   const d=pledgeView(s,{DAY,WEEK}),o=d?.jobs.find(x=>x.id===v.id),other=d?.jobs.find(x=>x.id!==v.id&&x.status==='signed');
   if(o&&other&&pledgeClash(o,other)&&!confirm('兩場都要你本人 45 分鐘，同一小時必有一場做不完。另一案先前付款不會退。仍要簽？'))return;
  }
  if(key==='wsGrowBuild'&&!confirm('施工費 92,000 立即扣除，完工後每週維護 3,600。建好不會自動有收入。確定？'))return;
  if(key==='wsGrowExit'&&!confirm('兩天後才收 40,000 並停止維護。本局不能再建，但仍可用協力工位。確定？'))return;
  if(key==='wsHaulSend'){
   const r=haulRoute(s,haulFocus(s),v.by,dutyAllowed), j=r?.leasing.find(x=>x.carLost&&x.hiredLost)??r?.leasing[0];
   if(j&&!confirm(nameOf(j.target)+'的點交在 '+moment(j.at)+' 截止；'+(j.carLost&&j.hiredLost?'照目前時間與現金，兩種點交方式都不可行。':j.carLost?'可能得改請師傅。':'可能得自己點交。')+'確定派車？'))return;
  }
  if(key==='wsHaulExtend'&&!confirm('實收會減少，下一張只可接小額試送。確定改期？'))return;
  if((key==='wsSign'||key==='wsExit'||key==='wsDelay')&&!confirm(key==='wsSign'?'確定照畫面條件選擇？這一局不能重簽起始條件。':key==='wsDelay'?'改期雖多兩天，總額減 3,200，回款也可能更晚。確定改期？':'兩天後才交割，既有訂單應收與未付款照算。確定退出？'))return;
 }
 if(key==='eqGo'){
  if(s.gear&&!s.week){eqOpen=true;visit('market');}
  return;
 }
 if(key==='eqOpen'||key==='eqBack'){
  if(menu!=='place'||active!=='market'||near()!=='market'||s.week)return;
  if(key==='eqOpen')msg=action(s,'eqStart',{site:'market'})||'';else msg='';
  eqOpen=key==='eqOpen';renderPanel(true);return;
 }
 if(key.startsWith('eq')){
  const site=['eqInstall','eqUninstall','eqResume'].includes(key)?'shop':'market';
  if(menu!=='place'||active!==site||v?.site!==site||near()!==site)return;
  if(key==='eqUninstall'&&!confirm('拆下冰櫃會讓尚存的食材失去額外保存期。確定嗎？'))return;
  if(key==='eqDeal'&&v.id==='buy'&&!confirm('確定買斷？設備是資產，不會立刻增加現金。'))return;
  if(key==='eqHire'&&!confirm('確定保留冰櫃出租？保養費先扣，兩週不能再拿去賣。'))return;
 }
 if(key.startsWith('district')){
  if(menu!=='place'||v!==active||near()!==active)return;
  if(key==='districtSale'&&!confirm('同意帶租約出售？三天後交割才收到款，租客屆時由買方接手。'))return;
  if(key==='districtSplit'&&!confirm('工程款現在就會扣，舊住戶有一次租金折讓。確定分區翻修？'))return;
  if(key==='districtClose'&&!confirm('停止新區後續收租與維護，工程款不退。確定停止？'))return;
 }
 if(key.startsWith('corp')){
  if(menu!=='place'||v?.target!==active||near()!==active)return;
  if(key==='corpFocus'){corpFocus=v;msg='';renderPanel(true);return;}
  if(key==='corpSign'){
   const i=estateInfo(s,v.target),d=corpOffer(s,i,v.mode);
   const f=corpForecast(s,v.target,d,estateInfo);
   const warning=f.first?' 按固定帳估算，'+moment(f.first.at)+' 時現金會差 '+money(-f.first.amount)+'。':'';
   if(!confirm('簽下「'+d.label+'」，現在先付 '+money(d.fitCost)+'。'+warning+'確定嗎？'))return;
   corpFocus=null;
  }
  if(key==='corpCancel'&&!confirm('撤回不退款，也不會收到租金。確定撤回？'))return;
 }
 if(key.startsWith('supply')){
  if(menu!=='place'||active!=='market'||v?.site!=='market'||near()!==active)return;
  const o=supplyOrder(s);
  if(key==='supplyReserve'){
   const d=supplyOptions(s,pulseUIHelpers()).find(x=>x.id===v.id);
   const warn=d?.id==='shared'?(d?.checked&&d.risky?'已查到同一班共車會延遲。':d?.checked?'已查過當日交貨。':'尚未查出貨單，可能錯過這餐。'):'備用車安排照現在約定。';
   if(!d||d.reason||!confirm('先付 '+money(d.deposit)+'，實際取貨再付 '+money(d.balance)+'。'+warn+'確定預留？'))return;
  }
  if(key==='supplyCancel'&&o&&!confirm('確定取消？'+(o.vendorDelay&&o.status!=='pending'?'供應商延遲可全退。':'依約扣 '+money(Math.min(o.deposit,SUPPLY_LOSS))+' 保留費。')))return;
  if(key==='supplySwap'&&!confirm('確定換同款 12 份現貨？原貨不再保留，訂金折抵。'))return;
 }
 if(key.startsWith('pulse')){
  if(menu!=='place'||v?.site!==active||near()!==active)return;
  if(key==='pulseBuy'){
   const o=pulseSources(s,pulseUIHelpers()).find(x=>x.id===v.id);
   if(!o||o.reason||!confirm('現在付 '+money(o.cost)+'，'+o.meal+' '+o.n+' 份到貨後只留一天。確定進貨？'))return;
  }
 }
 if(key==='carFocus'){garageFocus=v;msg='';renderPanel(true);return;}
 if(key.startsWith('car')){
  if(menu!=='place'||!v||v.site!==active||near()!==active)return;
  if(key==='carRent'){
   const d=fleetOffers(s,{DAY,WEEK,dutyAllowed}).find(x=>x.id===v.id);if(!d||d.reason)return;
   if(!confirm('現在先付 '+money(d.fee)+'；直到驗車前，這台車不能自用。'+fleetClash(d).join(' ')+'確定簽約？'))return;
  }
  if(key==='carBuy'&&!confirm('確定用本局現金成交？未確認車況仍有風險。'))return;
  if(key==='carAbort'&&!confirm('不買也能繼續生活。確定結束本次看車？已付檢測費不退。'))return;
  if(key==='carSale'&&!confirm('確定接受轉售條件？款項於交車時才入帳。'))return;
 }
 if(key==='cancelPrep'){
  if(menu!=='place'||active!==v||near()!==v)return;
  const i=estateInfo(s,v);
  if(!i?.cancelRefund||!confirm('只退 '+money(i.cancelRefund)+'，其餘首期沉沒。保留土地，停止後續持有費。確定取消？'))return;
 }
 if(key==='noticeBack'){noticeSelection=null;renderPanel(true);return;}
 if(key==='weekStart'){weekChange(v);return;}
 if(key==='weekReturn'){weekReturn();return;}
 if(key==='weekContinue'){closeBox();return;}
 if(key==='weekSelect'||key==='weekBack'){choosingWeek=key==='weekSelect';renderPanel(true);return;}
 if(key==='marketCategory'){
  if(menu!=='place'||active!=='market')return;
  const picked=marketCategory;
  marketCategory=v==='all'?null:v;
  if(v==='ingredients')ingredientMode='am';
  msg='';renderPanel(true);
  const next=marketCategory?'[data-key=marketCategory][data-value=all]':'[data-key=marketCategory][data-value='+picked+']';
  $('action').querySelector(next)?.focus({preventScroll:true});return;
 }
 if(key==='ingredientMode'||key==='bagTab'){
  if(key==='ingredientMode')ingredientMode=v;else bagTab=v;
  msg='';renderPanel(true);
  $('action').querySelector('[data-key="'+key+'"][data-value="'+v+'"]')?.focus({preventScroll:true});return;
 }
 if(key==='buyMeal'&&(menu!=='place'||active!=='market'))return;
 if(key==='pickGuide'){lessonId=v;lessonMini();renderPanel(true);return;}
 if(key==='stopGuide'){lessonId=null;lessonMini();renderPanel(true);return;}
 if(key==='guideGo'){guideVisit(v);return;}
 if(key==='compareLand'){openMenu('landCompare');return;}
 if(key==='backBrief'){guideTab='brief';openMenu('guide');return;}
 if(key==='travel'){visit(v);return;}
 if(key==='auto'){auto=!auto;stopWalk();controls();msg=auto?'自動尋路開啟。':'可以用方向鍵移動了。';renderPanel();return;}
 if(key==='restart'&&s.week){weekChange(s.week.id,true);return;}
 if(key==='restart'){
  if(!confirm('重開會清除這一局，確定嗎？'))return;
  if(timer!==null)clearTimeout(timer);timer=null;stopWalk();closeBox(false);s=newState();eqOpen=false;workshopOpen=false;growthOpen=false;pledgeOpen=false;recoveryOpen=false;growthMaterial='basic';p=mapSpawn.slice();rx=mx(p[0]);ry=my(p[1]);active=null;auto=false;lessonId=null;guideTab='lesson';guideSeen.clear();firstGuideHint=true;redraw();return;
 }
 if(['tenantCare','tenantExtend','tenantRenew','tenantAuto','tenantDeal','rent','stopRent'].includes(key)){
  const target=v?.target??v;
  if(menu!=='place'||target!==active||near()!==target)return;
  if(key==='tenantExtend'&&!confirm('改約多一天，但本期每週租金會減少。確定改約？'))return;
  if(key==='tenantDeal'&&v.mode==='upkeep'&&!confirm('整理費會立刻扣款，租金到期後才入帳。確定簽下新條件？'))return;
  if(key==='tenantCare'){
   const x=TENANCY_TRIP[v?.route],risk=x?haulAfterTask(s,x.minutes,x.cost):null;
   if(risk&&!risk.labels.length&&!confirm('現在點交，將無法按照原期限交修車廠工單。確定照常點交？'))return;
  }
 }
 if(!selfBusy()&&(key==='wait'||key==='rest')){
  const until=key==='wait'?v:s.t+360;
  const pause=key==='wait'?s.agenda.filter(e=>['storm','weekClose'].includes(e.k)&&e.at<=until).reduce((first,e)=>Math.min(first,e.at),Infinity):Infinity;
  const mg=s.manager?.current,mgDue=mgrDeadline(s);
  if(mgDue!=null&&mgDue<=Math.min(until,pause)&&!confirm('會跨過店長簿的期限。'+(mg.cost?'這筆已付 '+money(mg.cost)+' 不退；沒有驗收就不會收款。':'這張會作廢，沒有扣款。')+'確定？'))return;
  const laterWitness=mgrUpcomingWitness(s,mgrH());
  if(laterWitness!=null&&laterWitness<=Math.min(until,pause)&&!confirm('這次會跳過工坊尚未出現的本人驗收期限。若店長屆時已付料錢，未驗收不會收款。仍要繼續？'))return;
  const bt=s.baylet;
  if(bayletLive(s)&&bt.cut<=Math.min(until,pause)&&!confirm('會錯過親自點交。公所會代交並收 4,800。確定？'))return;
  const cp=coopPending(s);
  if(cp&&cp.cut<=Math.min(until,pause)&&!confirm('會錯過合作點交。已付 2,200 不退，尾款不扣，原業務不變。確定？'))return;
  const auction=s.auction;
  if(auction?.state==='won'&&auction.due<=Math.min(until,pause)&&!confirm('會超過店面尾款截止。保證款 '+money(auction.dep)+' 將沒收，不會交屋。確定？'))return;
  const parcel=s.depot?.pending;
  if(parcel&&parcel.keep<=Math.min(until,pause)&&!confirm('會跳過備件點收期限。只能扣物流保留費 '+money(parcel.fee)+' 後退款。確定？'))return;
  const capSkip=capProtectedSkip(until,pause);
  if(capSkip&&!confirm(capSkip))return;
  const streetSkip=streetSkipping(until,pause);
  if(streetSkip&&!confirm(streetSkip))return;
  const se=seasonView(s,seasonUIH());
  if(se?.pick?.state==='waiting'&&s.t<=se.cut-SEASON_WORK&&se.cut-SEASON_WORK<Math.min(until,pause)&&!confirm('會越過限定菜最後可開始取貨的時間；整箱 '+money(se.pick.cash)+' 已付不退。仍要等？'))return;
  const pair=s.marketPair?.open;
  if(pair){
   const k=(pair.term==='bundle'?pair.keys.slice(0,1):pair.keys).find(k=>{const q=pair.legs[k];return !q.picked&&s.t<=q.cut-15&&q.cut-15<Math.min(until,pause);});
   if(k&&!confirm('這次會跳過'+PAIR_MEALS[k].label+'共車點收。留位費不退，未領貨款不扣。仍要繼續？'))return;
  }
  const goods=supplyOrder(s);
  if(goods&&goods.keep<=until&&goods.keep<pause&&!confirm('會跳過預留貨期限。還未領貨，屆時將扣 1,200 保留費，其餘退回。確定繼續？'))return;
  const rented=fleetBusy(s);
  if(rented&&s.t+FLEET_RETURN<=rented.grace&&until+FLEET_RETURN>rented.grace&&rented.grace-FLEET_RETURN<pause&&!confirm('要跳過還車免逾期費期限？親自驗車會扣 2,000；等車行代收會扣 5,800。'))return;
  const missed=leaseFindJobs(s).find(j=>j.kind!=='owed'&&j.at<=until&&j.at<pause);
  const missedJob=wsUpcoming(s).find(j=>j.k==='ws-deadline'&&j.at<=until&&j.at<pause);
  const nextCorp=corpAgenda(s).find(j=>j.kind==='fit'&&s.lots[j.target].corp.status==='setup'&&j.at<=until&&j.at<pause);
  if(nextCorp&&!confirm('繼續會錯過'+nameOf(nextCorp.target)+'的企業驗收，已付訂料不退。還要跳過嗎？'))return;
  const pledgeLost=pledgeTimes(s,{DAY,WEEK}).filter(o=>o.deadline<=until&&o.deadline<=pause);
  if(pledgeLost.length&&!confirm('快轉會錯過'+pledgeLost.map(o=>o.short).join('、')+'的本人驗收。先前準備費不會退，確定繼續？'))return;
  const growthDue=s.growth?.job?.deadline;
  if(growthDue!=null&&growthDue<=until&&growthDue<=pause){
   const c=capCurrent(s),q=s.growth.job;
   const held=c?.state==='active'&&q.capSerial===c.serial?' 本約保證款另扣最多 '+money(Math.min(c.escrow,CAP_PLANS[c.key].loss))+'。':'';
   if(!confirm('會錯過「'+q.name+'」的親自驗收。不能收款，先前已付不退。'+held+'確定繼續？'))return;
  }
  const nextHaul=haulDeadline(s);
  if(nextHaul!=null&&nextHaul<=until&&nextHaul<pause&&!confirm('繼續會錯過社區工單交貨截止，買方將另找人。仍要繼續？'))return;
  if(missedJob&&!confirm('繼續會跨過「'+WS_JOBS[missedJob.job].name+'」的交件期限；已付零件費不退。還要跳過嗎？'))return;
  if(missed&&!confirm('跳過 '+moment(missed.at)+' 會錯過'+nameOf(missed.target)+(missed.kind==='care'?'的點交，租客將取消。':missed.kind==='block'?'的修繕期限，租約將不會續期。':'的續租期，租約將自然到期。')+'仍要繼續？'))return;
 }
 if((key==='sell'||key==='stopRent')&&!confirm(key==='sell'?'掛牌後要等成交，不會立即拿到現金。確定掛牌？':'確定按遊戲約定結束目前的出租安排？'))return;
 if(key==='release'&&!confirm('退租後不再扣租，開攤費不退。確定退租？'))return;
 if(key==='abortWork'&&!confirm('取消今天這班，不能領薪或重接。確定取消？'))return;
 if((key==='work'||key==='workTask')&&(near()!==active||key==='workTask'&&v!==active))return;
 const n=s.floods,hadWeekReport=s.week?.report;
 const cost=s.cashweekGuard&&!s.week?(key==='counterApply'?counterQuote(s,v,counterH())?.pay??0:key==='menuBook'||key==='menuSpot'?seasonQuote(s,key,v,seasonUIH())?.charge??0:key==='pairBook'?PAIR_TERMS[v.term]?.fee??0:key==='pairPick'?pairPickQuote(s,v.meal,pairH())?.amount??0:cashActionCost(s,key,v,cashWeekH())):0;
 if(cost>0&&cost<=s.cash){
  const base=cashWeekNow(),future=cashWeek(s,cashWeekH(),cost);
  if(future.first&&future.nextDue>base.nextDue&&!confirm('照現有帳期，這筆付款後 '+moment(future.first.when)+' 的'+future.first.n+'會先差 '+money(future.first.gap)+'。仍要支出 '+money(cost)+'？'))return;
 }
 const beforeCash=s.cash,beforeTime=s.t;
 msg=action(s,key,v);
 if(key==='wsGrowAccept'&&!msg){growthMaterial='basic';growthSource='cash';}
 if((key==='pairBook'||key==='pairCancel')&&!msg)$('action').scrollTop=0;
 if(!msg&&['counterApply','counterDrop'].includes(key))msg=key==='counterApply'?'這餐已安排，還沒開店。':'取消這班配菜；已買的貨不退。';
 if(!msg&&key==='menuBook')msg='已預付。到活動日的取貨時段回市場。';
 if(!msg&&(key==='menuPick'||key==='menuSpot'))msg='已入庫。到坡地按對應餐期開班。';
 if(key.startsWith('coop')&&!msg)msg=s.coop?.last?.detail||'';
 if(key.startsWith('mgr')&&!msg)msg=s.manager?.last?.detail||'';
 if(key.startsWith('auc')&&!msg)msg=s.log[0]?.s||'';
 if(key.startsWith('dp')&&!msg)msg=s.depot?.last?.detail||'';
 if(key==='repair'&&!msg){
  const x=v==='shop'?s.shop:s.lots[v];
  msg=x?.damage?'原有損傷處理完畢，但途中再遇暴雨，新損害 '+money(x.damage)+' 尚未修復。':'修好了，可以再營業或繼續出租。';
 }
 if(key.startsWith('eq')&&!msg)msg=s.gear?.note||'';
 if(['brTake','brRenew','brPay'].includes(key)&&!msg)msg=s.bridge?.last?.detail||'';
 if(['stRead','stSign','stDecline','stExit','stCheck','stBacker','stSwitch'].includes(key)&&!msg){msg=s.log[0]?.s||'';if(key==='stSign'||key==='stBacker'||key==='stSwitch')$('action').scrollTop=0;}
 if(['capSign','capMove','capExit'].includes(key)&&!msg){msg=s.capacity?.last?.detail||'';$('action').scrollTop=0;}
 if(key.startsWith('crew')&&!msg)msg=s.log[0]?.s||'';
 if(key==='cwAdvance'&&!msg)msg=s.log[0]?.s||'';
 if(key.startsWith('rec')&&!msg)msg=s.recovery?.last?.body||'';
 if((key.startsWith('pulse')||key.startsWith('supply'))&&!msg)msg=s.log[0]?.s||'';
 if(key.startsWith('district')&&!msg)msg=s.log[0]?.s||'';
 if(key.startsWith('corp')&&!msg)msg=s.log[0]?.s||'';
 if(key.startsWith('ws')&&!msg)msg=(key.startsWith('wsPledge')?s.pledge?.last?.body:key.startsWith('wsGrow')?s.growth?.last?.body:key.startsWith('wsHaul')?s.haul?.note:s.workshop?.log[0]?.msg)||'';
 if(key.startsWith('car')&&!msg)garageFeedback(key,beforeCash,s.cash);
 if(!msg&&['rent','stopRent','tenantCare','tenantRenew','tenantExtend','tenantAuto','tenantDeal'].includes(key))msg=s.log[0]?.s||'';
 if(key==='cancelPrep'&&!msg)msg='首期已取消。現金退款 '+money(s.cash-beforeCash)+'，土地仍是你的。';

 if(s.floods>n&&!msg)msg='暴雨到了。看看河岸和帳本。';
 if((key==='wait'||key==='rest')&&!msg&&s.log[0]?.t>=beforeTime&&/租期|租約|點交/.test(s.log[0]?.s??''))msg=s.log[0].s;
 if(!msg&&key==='work')msg='已接班。現在沒有入帳，先完成差事。';
 if(!msg&&key==='hire')msg='員工已到班。你可回地圖去工作、施工或休息。';
 if(!msg&&key==='buyMeal')msg='已進貨：'+MEALS[v.id].name+' '+v.n+' 份。到'+modes[MEALS[v.id].m].name+'時段開攤販售。';
 if(!msg&&key==='rest')msg='你休息了 6 小時，排好的營運照常結算。';
 if(!msg&&key==='workTask'){
   const nxt=getWorkState(s);
   if(nxt&&nxt.expectedSite!==active){closeBox(false);toast('差事完成。下一站：'+nameOf(nxt.expectedSite));if(auto)visit(nxt.expectedSite);}
   else if(!nxt&&s.lastShift?.status==='paid'){msg='這班已完成，薪資入帳一次。';toast(msg);}
 }
 redraw();
 if(s.week?.report&&!hadWeekReport)weekShowReport();
 if(['open','relayOpen','storeOpen'].includes(key)&&!msg)saleMotion();
 if(!s.open&&timer!==null){clearTimeout(timer);timer=null;}
}
$('receiptOpen').onclick=openReceiptBanner;$('receiptDismiss').onclick=clearReceiptBanner;
$('lessonNext').onclick=followLesson;
$('dockGuide').onclick=()=>{guideTab='lesson';openMenu('guide');};
document.querySelectorAll('[data-menu]').forEach(b=>b.onclick=()=>menu===b.dataset.menu?closeBox():openMenu(b.dataset.menu));
const movementInput=makeTownMovement({step,canMove:()=>!auto&&!selfBusy()&&!menu,buttons:document.querySelectorAll('.pad button'),dirs:pad});
$('close').onclick=()=>closeBox();$('interact').onclick=playInteract;
document.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 if(e.key==='Escape'&&menu){movementInput.clear();e.preventDefault();if(tooltipFor)tooltipHide();else closeBox();return;}
 if(e.isComposing||e.target.closest?.('input,textarea,select,[contenteditable]'))return;
 const v=e.key.length===1?e.key.toLowerCase():e.key,d=km[v];
 if(d&&!menu){e.preventDefault();movementInput.keydown(v,d,e.repeat);return;}
 if(v==='e'&&!e.repeat){movementInput.clear();e.preventDefault();playInteract();}
});
$('action').addEventListener('scroll',()=>{if(tooltipFor)tooltipPosition();},{passive:true});
window.addEventListener('resize',()=>{view();if(tooltipFor)tooltipPosition();});
initMinimap(visit);initPins();redraw();
let lifeTime=-1000;
function ambient(ts){if(typeof townLifeFrame==='function'&&!document.hidden&&ts-lifeTime>=84){lifeTime=ts;townLifeFrame($('world'),s,ts);}requestAnimationFrame(ambient);}
requestAnimationFrame(ambient);
