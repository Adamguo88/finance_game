'use strict';
let weekSavedTown=null;
const weekRuns=new Map();
function weekBandsFor(state,cycle){
 const tag=weekNews(state,cycle);
 if(!tag)return [];
 return WEEK_SESSIONS.map(k=>{
   const m=modes[k],a=cycle*DAY+m.start,z=cycle*DAY+m.end;
   return {key:k, name:m.name,...weekBand(state,k,m,cycle,a,z)};
 });
}
function weekForecastCard(state,cycle,label){
 const signal=weekNews(state,cycle);
 if(!signal)return null;
 const card=E('article',{className:'weekForecast'});
 card.append(E('span',{className:'weekEyebrow',textContent:label+' · 第 '+(cycle+1)+' 天'}),
   E('h3',{textContent:signal.label}),E('p',{textContent:signal.summary}));
 const grid=E('ul',{className:'weekDemand'});
 for(const x of weekBandsFor(state,cycle)){
  const row=E('li');row.setAttribute('data-week-band',x.key);
  row.append(E('span',{textContent:x.name}),E('b',{textContent:x.low+'–'+x.high+' 位'}));grid.append(row);
 }
 card.append(grid);return card;
}
function weekMetrics(a){
 const w=s.week,r=w.report;
 if(!r)return [];
 const totals=E('div',{className:'weekTotals'});
 function summary(tag,value,hint){
  const box=E('div',{className:'weekTotal'});box.append(E('small',{textContent:tag}),E('strong',{textContent:value}),E('p',{textContent:hint}));return box;
 }
 const signed=n=>(n>0?'+':'')+money(n);
 totals.append(
  summary('結算時的現金',money(r.cash),'比開局 '+signed(r.delta)+'；包含所有已入帳收支與借款。'),
  summary('開攤的現金收支',signed(r.stall),'銷售扣全部進貨、開攤費／攤租、員工班費。'),
  summary('未付帳單',money(r.due),'未到期貸款另有 '+money(r.futureLoan)+'，不算手頭現金。'),
  summary('存貨還有多少',money(r.stockValue),'按進價計，不是現金。報廢 '+r.expired+' 份，成本 '+money(r.waste)+'。'));
 a.append(E('p',{className:'state',textContent:r.tag+'｜固定在 '+moment(r.asOf)+' 的快照，繼續遊玩不會改寫。'}),totals);
 a.append(E('p',{className:'weekFootnote',textContent:'開攤 '+r.shifts+' 班・售出 '+r.sold+' 份・營收 '+money(r.sales)+'・已售毛利 '+money(r.sales-r.cogs)+'・打工實收 '+money(r.wages)+'。'}));
 const runs=weekRuns.get(w.id)||[],before=runs.at(-2);
 if(runs.at(-1)===r&&before)a.append(E('p',{className:'state',textContent:'同一情境上次：現金 '+money(before.cash)+'（這次 '+signed(r.cash-before.cash)+'），開攤收支 '+signed(before.stall)+'（這次 '+signed(r.stall-before.stall)+'）。'}));
 return [
  option('帶著成績繼續這局','回地圖，不重置資產和現金。','weekContinue',null,true,'primary'),
  option('重跑同一情境','同樣初始資源、人潮、天氣；可試不同做法。','weekStart',w.id),
  option('換一個情境','先回情境列表。','weekSelect',null),
  option('回原本的自由探索','恢復進營運週前的小鎮。','weekReturn',null)
 ];
}
let choosingWeek=false;
function weekPanel(a){
 if(!s.week||choosingWeek){
  a.append(E('p',{textContent:'同樣用 '+money(WEEK_OPEN_CASH)+' 開局，七天內自由選打工、開攤、囤貨或只存現金。選的是街區情境，不綁策略。'}));
  a.append(E('p',{className:'state',textContent:'第 4 天中午家用 '+money(WEEK_MID_BILL)+'；第 8 天 05:00 付例行生活費 8,000，仍租攤另付 3,000，再結算。結算後可繼續遊玩。'}));
  const opts=Object.entries(WEEK_SCENARIOS).map(([id,x])=>option(x.name,x.hint,'weekStart',id,true,id==='weekday'?'primary':''));
  if(choosingWeek)opts.push(option('返回這輪','','weekBack',null));
  return {title:'七天營運週',subtitle:'三種街區・同一規則',opts};
 }
 const w=s.week,name=WEEK_SCENARIOS[w.id].name;
 if(w.report)return {title:'七天營運週結算',subtitle:name,opts:weekMetrics(a)};
 const cycle=Math.floor(s.t/DAY);
 a.append(E('p',{className:'state',textContent:name+'｜'+(cycle<7?'第 '+(cycle+1)+' 天／7':'最後結算前')+'・現金 '+money(s.cash)+'。第 8 天 05:00 結算。'}));
 const grid=E('div',{className:'weekForecasts'});
 for(const [d,l] of [[cycle,'今天'],[cycle+1,'明天']]){
  const item=weekForecastCard(s,d,l);if(item)grid.append(item);
 }
 if(grid.childElementCount)a.append(grid);
 a.append(E('p',{className:'weekFootnote',textContent:'人潮是整個餐期的區間，不是保證成交；晚開、缺貨或商品選擇都會改變實際售出。'}));
 const remaining=s.agenda.find(x=>x.k==='weekHousehold');
 if(remaining)a.append(E('p',{className:'weekFootnote',textContent:'下一筆臨時家用：'+moment(remaining.at)+'，'+money(WEEK_MID_BILL)+'。'}));
 return {title:'七天營運週',subtitle:name,opts:[
  option('回地圖繼續經營','買貨、打工、開攤仍要到現場。','weekContinue',null,true,'primary'),
  option('同一情境重跑','重置這輪，不改原本的自由探索。','weekStart',w.id),
  option('換一個情境','','weekSelect',null),
  option('回原本的自由探索','離開這輪，恢復原本的進度。','weekReturn',null)
 ]};
}
function weekResetControl(){
 if(timer!==null)clearTimeout(timer);timer=null;stopWalk();closeBox(false);
 if(frame!==null)cancelAnimationFrame(frame);frame=null;
}
function weekChange(key,fromRestart=false){
 if(!Object.hasOwn(WEEK_SCENARIOS,key))return;
 if(s.week&&!s.week.report&&!confirm(fromRestart?'確定重開目前的七天營運週？':'這輪還未結算，確定重開或切換情境？'))return;
 if(!s.week)weekSavedTown={state:s,tile:p.slice(),dir:faceDir,active,auto,lessonId,guideTab,seen:[...guideSeen],firstGuideHint};
 weekResetControl();
 s=newWeek(key);p=mapSpawn.slice();faceDir='down';rx=mx(p[0]);ry=my(p[1]);active=null;auto=false;
 lessonId=null;guideTab='lesson';guideSeen.clear();firstGuideHint=false;choosingWeek=false;
 redraw();openMenu('week');
}
function weekReturn(){
 if(!weekSavedTown)return;
 if(!s.week.report&&!confirm('離開會放棄這輪未結算的營運週，確定返回自由探索？'))return;
 const old=weekSavedTown;
 weekResetControl();
 s=old.state;p=old.tile;faceDir=old.dir;rx=mx(p[0]);ry=my(p[1]);active=old.active;auto=old.auto;
 lessonId=old.lessonId;guideTab=old.guideTab;guideSeen=new Set(old.seen);firstGuideHint=old.firstGuideHint;
 weekSavedTown=null;choosingWeek=false;redraw();saleMotion();
}
function weekShowReport(){
 const w=s.week;
 if(!w?.report)return;
 const list=weekRuns.get(w.id)||[];
 if(list.at(-1)!==w.report){list.push(w.report);weekRuns.set(w.id,list.slice(-2));}
 choosingWeek=false;openMenu('week');
}
