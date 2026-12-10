'use strict';
const plannerHelpers=()=>({DAY,WEEK,modes,qty,fit,shiftPrep,getWorkState,nextWorkClock,canStartWork,leaseFindJobs,corpAgenda,wsUpcoming,wsView,haulFocus,eqSchedule,cashWeek,growthOffer,growthEventPlan,pledgeView,recActive,recLock,estateInfo,districtOffer:(s,k)=>districtView(s,k,estateInfo(s,k),{DAY,WEEK})});
let planPrefsExpanded=false;
function plannerCurrent(){return planBoard(s,plannerHelpers());}
function planButton(){
 const count=plannerCurrent().urgent,b=$('planBtn'),n=$('planCount');
 if(!b||!n)return;
 n.hidden=count===0;n.textContent=count>9?'9+':String(count);
 b.setAttribute('aria-label',count?'今日待辦，有 '+count+' 件要留意':'今日待辦');
}
function shortcutTask(title,site,extra={},explain=true){
 const w=getWorkState(s);
 return option(title,w&&w.expectedSite!==site?'正在上班，先完成當班下一站。':explain?'只帶路，不會快轉、接單或付款。':'','planGo',{target:site,...extra},(!selfBusy()||site===(s.open?.site??'shop'))&&(!w||w.expectedSite===site));
}
function plannerPanel(a){
 const {items,urgent}=plannerCurrent();
 const top=E('div',{className:'planSummary'});
 top.append(E('p',{className:'state',textContent:(urgent?'現在有 '+urgent+' 件可做或接近截止。':'現在沒有急著處理的事。')+' 按鈕只帶路，不扣錢、不跳時間。'}));
 const tools=E('div',{className:'commands planQuick'});
 tools.append(btn(shortcutTask(storeLocationLabel(),relaySite(s),{},false)),btn(shortcutTask('去批發市場','market',{},false)));
 if(!s.week){
  const v=cashWeekNow();
  tools.append(btn(option(v.first?'現金缺口 '+money(v.first.gap)+'｜看七天現金表':'看七天現金表','只查看已排現金流入與流出。','cwOpen')));
 }
 top.append(tools);a.append(top);
 const plans=E('details',{className:'summaryBox planMealToggles',open:planPrefsExpanded});
 plans.addEventListener('toggle',()=>{if(plans.isConnected)planPrefsExpanded=plans.open;});
 plans.append(E('summary',{textContent:'餐期提醒｜'+Object.keys(PLAN_FOOD).filter(k=>planTracked(s,k)).map(k=>modes[k].name).join('、').replace(/^$/,'尚未設定')}));
 const toggles=E('div',{className:'commands'});
 for(const k of Object.keys(PLAN_FOOD)){
  const on=planTracked(s,k),b=btn(option(modes[k].name+(on?' ✓':''),'開／關這個餐期的待辦。','planTrack',k));
  b.setAttribute('aria-pressed',String(on));toggles.append(b);
 }
 plans.append(toggles);a.append(plans);
 for(const [which,title] of [['now','現在要處理'],['food','餐期安排'],['calendar','下一步與截止'],['money','帳單與預計到帳']]){
  const list=items.filter(i=>i.group===which);
  if(!list.length)continue;
  const view=which==='money'?E('details',{className:'planDates'}):E('section',{className:'planGroup'});
  view.append(E(which==='money'?'summary':'h3',{textContent:title+(which==='money'?'｜'+list.length+' 項':'')}));
  for(const x of list){
   const card=E('article',{className:'planCard'});
   card.dataset.task=x.id;if(x.urgent)card.dataset.urgent='true';
   card.append(E('strong',{textContent:x.label}));
   if(Number.isFinite(x.at))card.append(E('small',{className:'planWhen',textContent:(x.at<=s.t?'現在':moment(x.at))+(x.passive?'｜原排程':'')}));
   card.append(E('small',{textContent:x.summary}));
   if(x.target){
    const caption=x.target==='week'?'打開營運週結算':x.arrival==='counter'?'去配菜簿補貨':x.arrival==='season'?'去限定菜櫃台':x.arrival==='pair'?'去共車簿':x.arrival==='goals'?'去兩週目標簿':x.arrival==='baylet'?'去工位暫讓簿':x.arrival==='manager'?'前往店長簿':x.arrival==='auction'?'前往標售公所':x.arrival==='depot'?'前往備件簿':x.arrival==='capacity'?'前往工坊檔期':x.arrival==='street'?'前往戲院街公告':x.arrival==='crew'?'前往排班簿':x.arrival==='equipment'?'前往市場設備行':x.arrival==='workshop'?'前往修車廠':x.arrival==='growth'?'前往第二工位':x.arrival==='pledge'?'前往客戶預約簿':x.arrival==='recovery'?'前往暴雨共修':'前往 '+nameOf(x.target);
    const o=btn(shortcutTask(caption,x.target,{arrival:x.arrival,market:x.market,ingredient:x.ingredient},false));
    card.append(o);
   }
   view.append(card);
  }
  a.append(view);
 }
 return [];
}
