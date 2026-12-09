import {createDialoguePlayback} from './dialogue-playback.js';
import {formatMoney as money} from '../domain/money.js';
import {cycleEpisode} from '../domain/cycle-episodes.js';
import {cycleApply, cycleGoal, cycleHost, cycleMeet, cycleQuote, cycleStep, cycleStops, openings, seasonOf, startCycle, weekOf} from '../domain/market-cycle.js';
import {cycleCalendar, cycleCashEffect, cycleCommitments, cycleThread, renderCycle} from './cycle-ui.js';
import Town from '../domain/model.js';
import TownArt from './art.js';
import TownSide from '../domain/side.js';
import TownShops from '../domain/shops.js';
import ValleyRisk from '../domain/risk.js';
import RiskPanel from './risk-ui.js';
import TownWeather from '../physics/rain.js';
import {createMapEffects} from './map-effects.js';
import {destination, marketApply, seeOffer, startMarket} from '../domain/market.js';
import {commitments as marketCommitments, forecast as marketForecast, marketGoal, marketStops, renderMarket, timeline, upcoming as marketUpcoming, weekTitle} from './market-ui.js';
import {MARKET_WEEKS, nextConditions} from '../domain/night-market.js';
'use strict';
const {W,H,spawn,buildings,npcs,landmarks,trees,terrain,blocked,driveable,nearestPath,start,quest,options,quote,apply,note,target,phase,chapters,epilogue}=Town;
const {cast,sprite,portrait,building,vehicle}=TownArt;
const Side=TownSide,Shops=TownShops,Risk=ValleyRisk,RiskView=RiskPanel;
let challenge=null,riskPick=null,riskTool=null,riskEndingDismissed=false;
let marketRun=null,marketPick=null,marketEndingDismissed=false;
let cycleRun=null,cyclePick=null,cycleDismissed=false,cycleOrigin=null,cycleSceneEnter=false,cycleCashDelta=0;
const el=id=>document.getElementById(id), mapEl=el('map'),world=el('world'),dialog=el('dialog'),hint=el('hint'),hudEl=el('hud'),title=el('title-screen');
const rain=TownWeather(el('weather-canvas'));
const mapEffects=createMapEffects(mapEl,title,buildings,terrain,W,H);
const box=(x,y,w=1,h=1)=>'left:'+x/W*100+'%;top:'+y/H*100+'%;width:'+w/W*100+'%;height:'+h/H*100+'%';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
const speechPlayback=createDialoguePlayback(reduced);
const allSpots={...npcs,...Object.fromEntries(landmarks.map(x=>[x.id,x]))};
const near=(n,p=pos)=>Math.abs(n.x-p.x)+Math.abs(n.y-p.y)<=1;
const keys=new Map(), markers={};
const sq=32;
const keyRecent='valley-last-quests';
function makeRun(){
 let last;
 try{last=JSON.parse(sessionStorage.getItem(keyRecent)||'null');}catch{}
 const incidents=['detour','rush','lamps'].filter(x=>x!==last?.incident);
 const incident=incidents[Math.floor(Math.random()*incidents.length)];
 const game=Shops.newAssets(Side.newSide(start(undefined,incident),Math.random,last?.offers||[]));
 try{sessionStorage.setItem(keyRecent,JSON.stringify({incident,offers:game.side.offers}));}catch{}
 return game;
}
const openSide=()=>Side.visible(state,phase(state));
let sideFocus=null,sidePick=null,sideReceipt=null,expanded=false,shopPick=null,shopReceipt=null;
let carPos={...Shops.bay},driving=false,carFace='down',houseDrawn=null;
let state=makeRun(),pos={...spawn}, screen={...spawn}, active=null,selection=null,trails=[], face='down',drawnFace='',beat=0,chapterSeen=-1;
let player,worldDot,goalDot,unit=52,vw=0,vh=0,camera=null,step=null,auto=null,queuedDir=null,frame=0,last=0,lastActor='',lastCamera='',lastDot='';
const roleName={full:'付清修車・麵包店夜班',credit:'分期修車・麵包店夜班',walk:'暫不修車・早市白班'};
const nextNpc=()=>cycleRun?cycleGoal(cycleRun):marketRun?destination(marketRun):challenge?(!challenge.ended?Risk.scene(challenge)[0]:null):quest[state.step][0];
const vendors={grocery:'market',dealer:'dealer',office:'office'};
const isInsideLot=(x,y)=>x>=Shops.plot.x&&x<Shops.plot.x+Shops.plot.w&&y>=Shops.plot.y&&y<Shops.plot.y+Shops.plot.h;
const canMove=(x,y)=>!(state.estate.house&&isInsideLot(x,y))&&(driving?driveable(x,y):!blocked(x,y));


function paintGround(canvas){
 const c=canvas.getContext('2d',{alpha:false});if(!c)return;
 const colors={grass:'#869f6b',alt:'#88a06e',flowers:'#83a16c',road:'#c9b38a',water:'#558c96',bridge:'#a07e56'};
 const rect=(color,x,y,w,h)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const type=terrain(x,y),a=x*sq,b=y*sq;
  rect(colors[type],a,b,sq,sq);const rng=(x*13+y*37)%19;
  if(type==='water'){
    rect('#659da0',a+2,b+7+rng,12,2);rect('#6aa5a2',a+19,b+((rng+14)%28),10,1);
    if(x===18)rect('#9ca882',a,b,4,32);else rect('#769682',a+29,b,3,32);
  }else if(type==='bridge'){
    for(let i=0;i<sq;i+=6){rect('#705b47',a,b+i,32,2);rect('#ceae79',a,b+i+2,32,2);}
    if(y===8||y===16)rect('#695640',a,b,32,3);
    if(y===9||y===17)rect('#695640',a,b+29,32,3);
  }else if(type==='road'){
    rect('#b39d79',a+2+rng,b+(rng*7)%29,2,1);rect('#d5bf95',a+(rng*5)%27,b+17,3,2);
    for(const [dx,dy,ox,oy,w,h] of [[1,0,29,0,3,32],[-1,0,0,0,3,32],[0,-1,0,0,32,3],[0,1,0,29,32,3]]){
      if(!['road','bridge','water'].includes(terrain(x+dx,y+dy)))rect('#bda47b',a+ox,b+oy,w,h);
    }
  }else{
    rect('#778e62',a+4+rng,b+(rng*3)%29,4,2);rect('#75935e',a+5,b+23+rng%5,2,3);
    if(type==='flowers'){rect('#e0c581',a+9,b+17,3,3);rect('#dca180',a+15,b+22,3,2);rect('#e7d3ac',a+24,b+11,2,2);}
  }
 }
}
function map(){
 let html='<canvas id="ground" width="'+W*sq+'" height="'+H*sq+'" aria-hidden="true"></canvas>';
 html+=buildings.map(b=>'<div class="house '+b.key+'" style="'+box(b.x,b.y,b.w,b.h)+'">'+building(b.key)+'<span>'+b.name+'</span></div>').join('');
 html+=trees.map(([x,y],i)=>'<div class="tree tree'+i%3+'" aria-hidden="true" style="'+box(x,y,.95,.96)+'"></div>').join('');
 for(const [x,y] of [[5,11],[11,7],[13,8],[16,8],[20,8],[24,7],[28,8],[7,13],[11,16],[15,16],[17,17],[20,16],[23,13],[27,13],[28,20]])html+='<i class="lantern" aria-hidden="true" style="'+box(x,y)+'"></i>';
 for(const [x,y,typ] of [[2,10,'bed'],[8,4,'bench'],[9,7,'barrel'],[16,7,'crate'],[27,7,'bed'],[3,15,'crate'],[11,15,'crate'],[17,11,'reeds'],[20,11,'reeds'],[17,14,'reeds'],[21,15,'bench'],[26,12,'bed'],[29,15,'bed'],[23,19,'bench'],[8,20,'barrel']])html+='<i class="prop '+typ+'" aria-hidden="true" style="'+box(x,y)+'"></i>';
 for(const [id,n] of Object.entries(npcs))html+='<button type="button" class="actor" data-spot="'+id+'" aria-label="'+n.place+'：'+n.name+'" style="'+box(n.x,n.y)+'">'+sprite(id)+'<span class="npcName" aria-hidden="true">'+cast[id].name+'</span><span class="mark" aria-hidden="true">!</span><span class="side-mark" aria-hidden="true" hidden>◆</span></button>';
 for(const n of landmarks)html+='<button type="button" class="actor landmark" data-spot="'+n.id+'" aria-label="'+n.name+'告示" style="'+box(n.x,n.y)+'"><span aria-hidden="true">◆</span><span class="mark" aria-hidden="true" hidden>!</span><span class="side-mark" aria-hidden="true" hidden>◆</span></button>';
 const land=Shops.plot;
 html+='<div id="estatePlot" class="estatePlot" aria-hidden="true" style="'+box(land.x,land.y,land.w,land.h)+'"></div><button type="button" id="parkedTruck" class="actor parkedTruck" aria-label="走到自己的小貨車" hidden></button><div class="actor player" id="player" aria-hidden="true"></div>';

 world.innerHTML=html;
 paintGround(el('ground'));player=el('player');
 world.querySelectorAll('[data-spot]').forEach(b=>{markers[b.dataset.spot]=b;b.onclick=()=>walk(b.dataset.spot);});
 el('parkedTruck').onclick=()=>findVehicle();
 el('minimap').innerHTML='<svg role="img" aria-label="小鎮縮圖" viewBox="0 0 '+W+' '+H+'"><rect width="'+W+'" height="'+H+'" fill="#6a835b"/><rect x="18" width="2" height="'+H+'" fill="#517f94"/><path d="M0 9h31M0 17h31" stroke="#ad946a"/>'+buildings.map(b=>'<rect x="'+b.x+'" y="'+b.y+'" width="'+b.w+'" height="'+b.h+'" fill="#d0bd90" stroke="#4b5c4d" stroke-width=".25"/>').join('')+'<g id="side-dots"></g><circle id="goal-dot" r=".68" fill="#ffce6b" stroke="#4b4938" stroke-width=".25"/><circle id="world-dot" r=".57" fill="#fff9ee" stroke="#304d56" stroke-width=".25"/></svg>';
 worldDot=el('world-dot');goalDot=el('goal-dot');
}
function measure(){
 vw=mapEl.clientWidth;vh=mapEl.clientHeight;
 const small=vw<700;
 unit=small?Math.max(35,Math.min(48,Math.round(vw/10))):Math.max(56,Math.min(82,Math.max(Math.round(vw/23),Math.round(vh/15))));
 world.style.width=W*unit+'px';world.style.height=H*unit+'px';
 world.style.setProperty('--tile',unit+'px');
 player.style.width=unit+'px';player.style.height=unit+'px';rain.resize(vw,vh);mapEffects.resize(vw,vh);
 camera=null;renderPosition(0);
}
const clamp=(n,a,b)=>Math.min(Math.max(n,a),b);
function renderPosition(dt){
 const kind=(driving?'car':'foot')+face;if(drawnFace!==kind){player.innerHTML=driving?vehicle(face):sprite('player',face);player.classList.toggle('driving',driving);drawnFace=kind;}
 const wobble=step&&!reduced.matches?Math.sin(step.part*Math.PI*2)*1.7:0;
 const actorCSS='translate3d('+Math.round(screen.x*unit)+'px,'+Math.round(screen.y*unit+wobble)+'px,0)';
 if(actorCSS!==lastActor){player.style.transform=actorCSS;lastActor=actorCSS;}
 const iconX=Math.round((screen.x+.5)*12)/12,iconY=Math.round((screen.y+.5)*12)/12,icon=iconX+','+iconY;
 if(icon!==lastDot){worldDot.setAttribute('cx',iconX);worldDot.setAttribute('cy',iconY);lastDot=icon;}
 const tx=vw/2-(screen.x+.5)*unit,ty=vh*.52-(screen.y+.5)*unit;
 const target={x:W*unit<vw?(vw-W*unit)/2:clamp(tx,vw-W*unit,0),y:H*unit<vh?(vh-H*unit)/2:clamp(ty,vh-H*unit,0)};
 if(!camera||reduced.matches)camera={...target};
 else {const mix=1-Math.exp(-Math.max(dt,1)/68);camera.x+=(target.x-camera.x)*mix;camera.y+=(target.y-camera.y)*mix;}
 const cameraCSS='translate3d('+Math.round(camera.x)+'px,'+Math.round(camera.y)+'px,0)';
 if(cameraCSS!==lastCamera){world.style.transform=cameraCSS;lastCamera=cameraCSS;}
 mapEffects.sync(camera.x,camera.y,unit);
 return Math.abs(camera.x-target.x)+Math.abs(camera.y-target.y)>.55;
}
function reface(dx,dy){face=dx<0?'left':dx>0?'right':dy<0?'up':'down';}
function refreshInteraction(){
 el('interact').disabled=!Object.values(allSpots).some(n=>near(n))||state.step==='finish'||!!challenge?.ended||!!marketRun?.ending||!!cycleRun?.ended;
 const ctl=el('vehicle');ctl.hidden=!!challenge||!!marketRun||!!cycleRun||!state.estate.car||state.step==='finish';
 ctl.disabled=!driving&&!near(carPos);ctl.innerHTML=(driving?'下車':'上車')+' <kbd>V</kbd>';
}
function syncEstate(){
 const lot=el('estatePlot'),parked=el('parkedTruck'),a=state.estate;
 lot.classList.toggle('owned',a.plot);
 const stamp=a.house||String(a.plot);if(houseDrawn!==stamp||!lot.innerHTML){houseDrawn=stamp;lot.innerHTML=a.house?'<div class="house homebuilt">'+building(a.house)+'<span>'+(a.house==='timber'?'阿岑的木屋':'阿岑的磚瓦小宅')+'</span></div>':'<span>'+(a.plot?'你的河畔宅地':'河畔宅地')+'</span>';}
 parked.hidden=!a.car||driving;
 if(!parked.hidden){parked.style.cssText=box(carPos.x,carPos.y);parked.innerHTML=vehicle(carFace);}
}
function assets(){
 const items=Shops.names(state);
 el('asset-lines').innerHTML='<div class="possession"><b>本局持有</b><small>'+(items.length?items.join('、'):'還沒有購入資產或道具')+'</small></div>'+
   [['grocery','雜貨舖・道具'],['dealer','二手車行・小貨車'],['office','地政站・買地蓋屋'],['estate','走去河畔宅地']].map(([id,n])=>'<button type="button" class="side-route" data-shop-go="'+id+'">'+n+'</button>').join('')+
   (state.estate.car?'<button type="button" id="find-car" class="side-route">'+(driving?'目前正在開車':'走到我的小貨車')+'</button>':'');
 for(const b of el('asset-lines').querySelectorAll('[data-shop-go]'))b.onclick=()=>{el('asset-nav').open=false;walk(b.dataset.shopGo);};
 if(el('find-car'))el('find-car').onclick=()=>{el('asset-nav').open=false;if(!driving)findVehicle();};
}

function campaignNav(goal=nextNpc()){
 if(!challenge?.campaign)return;
 const button=el('walk');
 const npc=allSpots[goal]?.name.split('・').at(-1);
 const steps={接單:'談接單',備援:'談備援',交貨:'安排交貨',收款:'核對貨款',選貨:'談選貨',查證:'查證買家',交件:'安排交件',對帳:'對帳',排班:'談排班',調度:'安排人手',交班:'談交班',領薪:'核對薪資'};
 const verb=challenge.week===0?'談工作':steps[Risk.careerOf(challenge)?.steps[Risk.riskSeason(challenge).act]]??'談本週任務';
 button.textContent=challenge.ended?'看結局':auto?.goal===goal?'正在走去找'+npc:active===goal?'回到對話選項':npc?'找'+npc+verb:'找本週任務';
 button.disabled=!goal&&!challenge.ended;
 button.setAttribute('aria-disabled',String(!!goal&&auto?.goal===goal));
}
function environment(){
 const goal=nextNpc(),available=cycleRun?cycleStops(cycleRun).map(([spot])=>({spot})):marketRun?marketStops(marketRun).map(([spot])=>({spot})):challenge?[]:openSide(),locations=new Set(available.map(q=>q.spot));
 for(const [id,b] of Object.entries(markers)){
  const m=b.querySelector('.mark'),sm=b.querySelector('.side-mark');if(m)m.hidden=id!==goal;if(sm)sm.hidden=!locations.has(id)||id===goal;
  if(id===goal)b.setAttribute('aria-current','location');else b.removeAttribute('aria-current');
 }
 if(goal){goalDot.setAttribute('cx',allSpots[goal].x+.5);goalDot.setAttribute('cy',allSpots[goal].y+.5);}
 goalDot.style.display=goal?'':'none';
 el('side-dots').innerHTML=[...locations].map(id=>'<circle cx="'+(allSpots[id].x+.5)+'" cy="'+(allSpots[id].y+.5)+'" r=".66" fill="#e8b7f0" stroke="#4b414a" stroke-width=".25"/>').join('');
 el('walk').textContent=(challenge?.ended||marketRun?.ending||cycleRun?.ended)?'看結局':cycleRun?({story:'前往劇情',rescue:'尋找補款方案',settle:'前往本週結算',checkpoint:'看季末帳本'}[cycleStep(cycleRun).kind]):'前往任務';
 el('walk').disabled=!goal&&!challenge?.ended&&!marketRun?.ending&&!cycleRun?.ended;
 el('walk').removeAttribute('aria-disabled');campaignNav(goal);
 refreshInteraction();
}
function hardHud(){
 const s=challenge,w=Risk.windowOf(s);
 if(s.campaign){
  const figures=[['現金',Risk.money(s.cash),'手上可用'],['早上必付',w?Risk.money(w.need):'—','先扣'],['傍晚預計收',w?Risk.money(w.income):'—','晚點到帳'],['未清欠款',Risk.money(s.debt),'尚未還清']];
  hudEl.innerHTML=figures.map(([label,value,meaning])=>'<div><span>'+label+'</span><strong>'+value+'</strong><small>'+meaning+'</small></div>').join('');
  return;
 }
 const p=riskPick&&Risk.simulate(s,riskPick),pending=riskTool&&Risk.lever(s,riskTool);
 const stageVal=p?.cash??pending?.cash??s.cash;
 hudEl.innerHTML=[['現金 '+(p||pending?'試算':''),Risk.money(stageVal)],['早上需付',w?Risk.money(w.need):'—'],['傍晚未入帳',w?Risk.money(w.income):'—'],['信用／欠款',s.trust+' ／ '+Risk.money(pending?.debt??s.debt)]].map(([k,n])=>'<div class="'+(p||pending?'forecast':'')+'"><span>'+k+'</span><strong>'+n+'</strong></div>').join('');
}
function hardPanel(){
 speechPlayback.stop();
 const s=challenge, goal=nextNpc();
 if((!active&&!s.ended)||(s.ended&&riskEndingDismissed)){dialog.hidden=true;hint.hidden=false;hint.textContent=auto?'前往本週任務地點中':s.campaign?(s.week===0?'點「找林姨談工作」，就會看到第 1 週的任務和選項。':'點地圖上的任務按鈕，就能去找這週的人看選項。'):'金色 ! 是本週要面對的帳與決定。';return;}
 dialog.hidden=false;hint.hidden=true;
 if(!s.ended&&goal!==active){
  const place=allSpots[active];dialog.innerHTML='<div class="porthead"><h2>'+place.name+'</h2><button class="back close" id="risk-close">×</button></div><p class="message">本週的合約和帳單還沒處理。要繼續，先去 '+(allSpots[goal].place||allSpots[goal].name)+'。</p>';
  el('risk-close').onclick=closeDialog;return;
 }
 const view=RiskView.render(s,{pick:riskPick,tool:riskTool,name:goal?npcs[goal].name:'',portrait:goal?portrait(goal):'',compact:matchMedia('(max-width: 720px)').matches});
 const previous=dialog.scrollTop;dialog.innerHTML=view;dialog.scrollTop=previous;
 if(s.campaign)speechPlayback.mount(dialog);
 el('risk-close').onclick=()=>{if(s.ended){riskEndingDismissed=true;hardPanel();}else closeDialog();};
 if(el('risk-jump'))el('risk-jump').onclick=()=>{
  el('risk-choice-list').scrollIntoView({block:'start',behavior:reduced.matches?'instant':'smooth'});
  el('risk-choice-list').querySelector('button:not(:disabled)')?.focus({preventScroll:true});
 };

 if(s.ended){
  el('risk-replay').onclick=()=>resetHard(false);
  el('risk-roll').onclick=()=>resetHard(true);
  return;
 }
 for(const b of dialog.querySelectorAll('[data-risk]:not(:disabled)'))b.onclick=()=>{
  riskPick=b.dataset.risk;riskTool=null;hardHud();hardPanel();
  if(s.campaign){
   dialog.scrollTop=0;
   dialog.querySelector('[data-camp-player]')?.focus({preventScroll:true});
  }else el('risk-commit')?.scrollIntoView({block:'nearest'});
 };
 for(const b of dialog.querySelectorAll('[data-tool]'))b.onclick=()=>{riskTool=b.dataset.tool;riskPick=null;hardHud();hardPanel();el('risk-fund')?.scrollIntoView({block:'nearest'});};
 if(el('risk-cancel'))el('risk-cancel').onclick=()=>{
  riskTool=null;riskPick=null;hardHud();hardPanel();
  if(s.campaign&&!Risk.windowOf(s).gap)el('risk-jump')?.click();
 };
 if(el('risk-fund'))el('risk-fund').onclick=()=>{const n=Risk.lever(s,riskTool);if(n){challenge=n;riskTool=null;hardHud();hardPanel();}};
 const finishWeek=id=>{
  const result=Risk.commit(s,id);if(!result)return;
  challenge=result;active=null;riskPick=null;riskTool=null;dialog.scrollTop=0;paint();
  if(result.ended)dialog.querySelector('h2')?.focus({preventScroll:true});
  else el('walk').focus({preventScroll:true});
 };
 if(el('risk-commit'))el('risk-commit').onclick=()=>finishWeek(riskPick);
 if(el('risk-break'))el('risk-break').onclick=()=>finishWeek('break');
}
function paintHard(){
 hardHud();environment();
 const w=RiskView.week(challenge),cfg=Risk.scene(challenge),handoff=RiskView.handoff(challenge);
 const career=Risk.careerOf(challenge),season=Risk.isExtension(challenge)?Risk.riskSeason(challenge):null;
 world.className=challenge.campaign?(season?.act===2?'phase1':season?.act===3?'phase2':'phase0'):challenge.week>=5?'phase2':challenge.week>=2?'phase1':'phase0';
 rain.set(challenge.weather==='wet'&&(season ? !challenge.ended&&season.act===2&&season.needsSupply : challenge.week>=2&&challenge.week<7));
 el('weather').textContent=(challenge.campaign?(career?.title??'初來乍到'):'硬核篇')+'・第 '+w+' 週';
 syncEstate();
 const label=challenge.campaign?(career?career.title+'・第 '+season.season+' 章':'溪谷小鎮・序章'):'硬核合約'+(season?'・後續委託 '+season.season:'');
 const goal=season?season.name+'・壓力 '+season.level+'/5':challenge.campaign?'先和林姨聊聊，再選你想做的工作。':'八週現金 '+Risk.money(Risk.params.target)+'・信用 '+Risk.params.trust+'・無未清短借';
 if(challenge.campaign){
  el('task').innerHTML='<p class="kicker">'+(challenge.ended?'本局結算':'第 '+w+' 週任務')+'</p><b>'+(challenge.ended?'請看結算帳本':cfg[1])+'</b>'+(challenge.ended?'':'<p class="campaign-guide">接任務 <span aria-hidden="true">→</span> 看選項 <span aria-hidden="true">→</span> 確認</p>');
 }else el('task').innerHTML='<p class="kicker">'+label+'</p><b>'+(challenge.ended?'請看結算帳本':cfg[1])+'</b><p class="routeLabel">'+goal+'</p>'+(handoff?'<p class="routeLabel riskHandoff" role="status">'+handoff+'</p>':'');
 el('chapters').innerHTML='';el('journal-lines').innerHTML=(challenge.campaign?'<p><b>信用 '+challenge.trust+'</b>：守約或欠款會影響街坊願不願意再和你合作。</p>'+(handoff?'<p>'+handoff+'</p>':''):'')+RiskView.summaries(challenge)+Risk.outline(challenge).map(x=>'<p>'+x.replaceAll('**','')+'</p>').join('');
 hardPanel();
}
function resetHard(roll,campaign=!!challenge?.campaign){
 speechPlayback.reset();
 marketRun=null;cycleRun=null;cycleOrigin=null;
 keys.clear();auto=null;step=null;queuedDir=null;last=0;
 const old=challenge;state=makeRun();
 const startRun=campaign?Risk.startCampaign:Risk.start;
 challenge=!roll&&old?startRun(old.weather,old.client,old.seed):startRun();
 riskPick=null;riskTool=null;active=null;riskEndingDismissed=false;pos={...spawn};screen={...spawn};
 driving=false;camera=null;renderPosition(0);paint();
}
function marketPanel(){
 const run=marketRun;
 if((!active&&!run.ending)||(run.ending&&marketEndingDismissed)){
  dialog.hidden=true;hint.hidden=false;
  hint.textContent=auto?'前往任務地點中':run.ending?'可用「看結局」重開帳本。':'金色 ! 是本週主線，紫色 ◆ 是可選的下午行動。';
  return;
 }
 dialog.hidden=false;hint.hidden=true;
 dialog.innerHTML=renderMarket(run,{at:active,name:allSpots[active]?.name||'街坊',portrait:cast[active]?portrait(active):'',pick:marketPick});
 const bind=(id,fn)=>{if(el(id))el(id).onclick=fn;};
 const focus=sel=>dialog.querySelector(sel)?.focus({preventScroll:true});
 bind('market-close',()=>{if(run.ending)marketEndingDismissed=true;active=null;marketPick=null;marketPanel();el('walk').focus({preventScroll:true});});
 bind('market-cancel',()=>{const prev=marketPick;marketPick=null;marketPanel();focus('[data-market-choice="'+prev+'"]');});
 bind('market-replay',()=>resetMarket(false));
 bind('market-roll',()=>resetMarket(true));
 for(const mode of ['gap','spiral'])bind('market-continue-'+mode,()=>{
  const profile=run.booth==='coop'||run.booth==='shared'?'coop':run.booth==='steady'?'steady':'independent';
  enterCycle(mode,{cash:run.cash,profile,origin:'第一季結算'});
 });
 bind('market-commit',()=>{
  const next=marketApply(run,active,marketPick);if(!next)return;
  const moved=next.week!==run.week;
  marketRun=next;marketPick=null;if(moved||next.ending)active=null;
  dialog.scrollTop=0;paint();
  if(next.ending)focus('h2');
  else if(!moved)focus('h2');
  else el('walk').focus({preventScroll:true});
 });
 for(const b of dialog.querySelectorAll('[data-market-choice]'))b.onclick=()=>{
  marketPick=b.dataset.marketChoice;marketPanel();focus('#market-commit');
 };
}
function paintMarket(){
 const m=marketRun,f=marketUpcoming(m);
 hudEl.innerHTML=[['可用現金',money(m.cash)],['早上待付',money(!m.ending||m.ending==='failed'?f.need:0)],['傍晚待還',money(f.repay)],['累計已支',money(m.expense)]].map(([k,v],i)=>'<div class="'+(i===1&&f.gap&&!m.ending?'market-hud-gap':'')+'"><span>'+k+'</span><strong>'+v+'</strong></div>').join('');
 environment();syncEstate();world.className='phase'+(m.week===2||m.week===5&&m.marketWeather==='rain'?1:m.week>=4?2:0);
 rain.set(m.week===2||m.week===5&&m.marketWeather==='rain');
 el('weather').textContent='早市篇・第 '+m.week+' 週';
 el('task').innerHTML='<p class="kicker">早市翻身・第 '+m.week+'/'+MARKET_WEEKS+' 週</p><b>'+(m.ending?'請看結局帳本':weekTitle[m.week-1])+'</b><p class="routeLabel">'+marketGoal(m)+'</p>';
 el('chapters').innerHTML='';el('journal-lines').innerHTML=timeline(m)+marketCommitments(m)+marketForecast(m);
 const routes=marketStops(m);
 el('side-count').textContent=routes.length?'可用 '+routes.length+' 處':'';
 el('side-lines').innerHTML=routes.length?routes.map(([id,label])=>'<button type="button" class="side-route" data-market-go="'+id+'">'+label+'</button>').join(''):'<p class="muted">本週暫無其他可用行動。</p>';
 for(const b of el('side-lines').querySelectorAll('[data-market-go]'))b.onclick=()=>{el('side-nav').open=false;walk(b.dataset.marketGo);};
 marketPanel();
}
function resetMarket(roll){
 cycleRun=null;cycleOrigin=null;
 const prior=marketRun;
 const conditions=prior?(roll?nextConditions(prior.buyer,prior.marketWeather):[prior.buyer,prior.marketWeather]):[];
 marketRun=startMarket(...conditions);challenge=null;
 marketPick=null;marketEndingDismissed=false;resetScene();paint();el('walk').focus({preventScroll:true});
}
function enterCycle(opening,opts={}){
 marketRun=null;challenge=null;cycleRun=startCycle(opening,opts);
 cycleOrigin={opening,opts:{...opts,seed:cycleRun.seed}};
 cyclePick=null;cycleDismissed=false;cycleSceneEnter=false;cycleCashDelta=0;resetScene();paint();el('walk').focus({preventScroll:true});
}
function cyclePanel(){
 const s=cycleRun;
 if((!active&&!s.ended)||(s.ended&&cycleDismissed)){
  dialog.hidden=true;hint.hidden=false;
  hint.textContent=auto?'前往街坊地點中':s.ended?'可用「看結局」重開帳本。':'金色 ! 是下一個適合去的地點；紫色 ◆ 是其他能採取的行動。';
  return;
 }
 dialog.hidden=false;hint.hidden=true;
 dialog.innerHTML=renderCycle(s,active,allSpots[active]?.name||'街坊',cast[active]?portrait(active):'',cyclePick,cycleSceneEnter);
 cycleSceneEnter=false;
 const bind=(id,fn)=>{if(el(id))el(id).onclick=fn;};
 const focus=sel=>dialog.querySelector(sel)?.focus({preventScroll:true});
 bind('cycle-close',()=>{if(s.ended)cycleDismissed=true;active=null;cyclePick=null;cyclePanel();el('walk').focus({preventScroll:true});});
 bind('cycle-cancel',()=>{const prev=cyclePick;cyclePick=null;cyclePanel();
  const previous=dialog.querySelector('[data-cycle-choice="'+prev+'"]');
  if(previous?.closest('details')?.open===false)focus('[data-cycle-rescue]');else previous?.focus({preventScroll:true});
 });
 bind('cycle-confirm',()=>{
  const n=cycleApply(s,active,cyclePick);if(!n)return;
  const advanced=n.round!==s.round;
  cycleCashDelta=n.cash-s.cash;cycleSceneEnter=advanced&&n.nextCheckpoint;cycleRun=n;cyclePick=null;
  if(n.ended)active=null;
  else if(advanced||s.nextCheckpoint)active=n.nextCheckpoint?cycleHost(n):null;
  dialog.scrollTop=0;paint();
  if(n.ended||active)focus('h2');else el('walk').focus({preventScroll:true});
 });
 bind('cycle-replay',()=>enterCycle(cycleOrigin.opening,cycleOrigin.opts));
 bind('cycle-title',showModeMenu);
 for(const b of dialog.querySelectorAll('[data-cycle-rescue]'))b.onclick=()=>walk(b.dataset.cycleRescue);
 for(const b of dialog.querySelectorAll('[data-cycle-choice]'))b.onclick=()=>{
  cyclePick=b.dataset.cycleChoice;cyclePanel();dialog.scrollTop=0;
 const control=cyclePick==='close'&&cycleQuote(s).short?'#cycle-cancel':'#cycle-confirm';
 focus(control);dialog.querySelector(control)?.scrollIntoView({block:'nearest',inline:'nearest'});
 };
}
function paintCycle(){
 const s=cycleRun,q=cycleQuote(s),episode=cycleEpisode(s),task=cycleStep(s),d=weekOf(s)-(s.nextCheckpoint?1:0);
 hudEl.innerHTML=[['現金',money(s.cash)],['早上待付',money(q.need)],['未清總款',money(q.owed)],['本週到期息',money(q.interest)]].map(([k,v],i)=>'<div class="'+(i===1&&q.short?'market-hud-gap':'')+'"><span>'+k+'</span><strong>'+v+'</strong></div>').join('');
 environment();syncEstate();world.className='phase'+(s.plan.pressures.some(x=>x.id==='truck')?1:s.round%5===0?2:0);
 rain.set(s.plan.pressures.some(x=>x.id==='truck'));
 el('weather').textContent='續季經營・'+openings[s.opening].title;
 el('task').innerHTML='<p class="kicker">第 '+(s.nextCheckpoint?Math.max(1,seasonOf(s)-1):seasonOf(s))+' 季・第 '+d+' 週</p><b>'+
  (s.ended?'請看本局結算':s.nextCheckpoint?'季末可以續玩或轉行':task.kind==='rescue'?'早上差 '+money(q.short)+'，先找補款':episode.title)+'</b><p class="routeLabel">'+(!s.ended&&task.kind==='story'?'找 '+episode.name+'・':'')+'回合無上限・難度 '+s.plan.tier+'/4</p>'+cycleCashEffect(cycleCashDelta);
 cycleCashDelta=0;
 el('chapters').innerHTML='';el('journal-lines').innerHTML=cycleThread(episode,false,true)+cycleCalendar(s)+cycleCommitments(s);
 const routes=cycleStops(s);
 el('side-count').textContent=routes.length?'可查 '+routes.length+' 處':'';
 el('side-lines').innerHTML=routes.length?routes.map(([id,label])=>'<button type="button" class="side-route" data-cycle-go="'+id+'">'+label+'</button>').join(''):'<p class="muted">暫無其他安排。</p>';
 for(const b of el('side-lines').querySelectorAll('[data-cycle-go]'))b.onclick=()=>{el('side-nav').open=false;walk(b.dataset.cycleGo);};
 cyclePanel();
}
function resetScene(){
 keys.clear();auto=null;step=null;queuedDir=null;last=0;
 state=makeRun();carPos={...Shops.bay};carFace='down';driving=false;houseDrawn=null;
 shopPick=null;shopReceipt=null;sideFocus=null;sidePick=null;sideReceipt=null;expanded=false;
 pos={...spawn};screen={...spawn};face='down';chapterSeen=-1;active=null;selection=null;trails=[];camera=null;
 el('journal').open=false;el('side-nav').open=false;dialog.scrollTop=0;renderPosition(0);
}
function hud(){
 const p=shopPick?Shops.quote(state,shopPick,vendors[active]):sideFocus&&sidePick?Side.quote(state,sideFocus,sidePick,active,phase(state)):selection&&quote(state,selection),v=p||state;
 hudEl.innerHTML=[['現金',v.cash],['支出',v.expense],['負債',v.debt],['入帳',v.income]].map(([k,n])=>'<div class="'+(p?'forecast':'')+'"><span>'+k+(p?'<small>試算</small>':'')+'</span><strong>'+money(n)+'</strong></div>').join('');
}
const askLines={
 start:'機車修不修會決定你是去麵包店，還是另外找白班。',quote:'分期會讓今天先少付，但後面兩次各要繳 6,500。先不修就去早市，不排夜班。',workNight:'薪水進來時，也要扣下一期生活費 19,000。',workDay:'白班入帳時也會扣下一期生活費 19,000。',repay:'只付一期會留下 6,500 的債；提前付清則要多拿出 6,500。',fullClose:'一次付清沒有分期，但維護會減少你現在手上的現金。',dayClose:'也可以先不買雨具、不做長期承諾。',park:'自備物資可能多賺，但要先墊貨本；幫忙排班只需要時間。',breadPrep:'雨大人少，現場多備的貨會剩。預訂數量小，但有訂金。',marketPrep:'自己付貨本就得等賣掉；如果是排班，事先知道會領多少。',detour:'推車和便道會讓你不必花錢請車，也不用拋掉一部分貨。',rush:'確定有買家才算訂單；加單要先墊款，不能把每個詢問都當收入。',lamps:'用借到的備用品能保住收入；沒有的話再比較縮攤和買燈。',light:'實收先入帳。如果還欠最後一期修車款，回家再結清。',homeward:'先把欠款付完，再決定要不要多出一筆。'
};
const toolbar=()=>'<div class="dialogTools"><button id="zoom-dialog" class="back" aria-pressed="'+expanded+'">'+(expanded?'縮回':'放大對話')+'</button><button id="close-dialog" class="back close" aria-label="關閉對話">×</button></div>';
function bindPanel(){
 dialog.classList.toggle('expanded',expanded);
 const z=el('zoom-dialog'),c=el('close-dialog');
 if(z)z.onclick=()=>{expanded=!expanded;panel();el('zoom-dialog')?.focus({preventScroll:true});};
 if(c)c.onclick=closeDialog;
}
function head(n,p){
 return '<div class="porthead">'+(p?portrait(active):'')+'<div><p class="kicker">'+(n.place||'街區探索')+'</p><h2>'+n.name+'</h2>'+(p?'<p class="muted">'+p.role+'</p>':'')+'</div>'+toolbar()+'</div>';
}
function sideButtons(qs){
 return qs.length?'<div class="side-at"><p>這裡也有支線</p>'+qs.map(q=>'<button class="back side-pick" data-side="'+q.id+'">'+(q.stage?'繼續：':'聽聽：')+q.name+'</button>').join('')+'</div>':'';
}
function chooseSide(qs){
 for(const b of dialog.querySelectorAll('[data-side]'))b.onclick=()=>{sideFocus=b.dataset.side;sidePick=null;sideReceipt=null;selection=null;trails=[];hud();panel();};
}
function sidePanel(n,p){
 const q=openSide().find(x=>x.id===sideFocus&&x.spot===active);
 if(sideReceipt){
  const follow=openSide().find(x=>x.id===sideReceipt.id);
  dialog.innerHTML=head(n,p)+'<p class="kicker violet">'+sideReceipt.name+'</p><p class="message">'+sideReceipt.reply+'</p>'+
   (follow?'<p class="muted">下一站：'+follow.task+'</p><div class="choices"><button id="side-next">去支線地點</button></div>':'<p class="goalResult">支線完成。結果已記進任務手記。</p>');
  bindPanel();if(follow)el('side-next').onclick=()=>walk(follow.spot);return true;
 }
 if(!q)return false;
 const pick=sidePick&&Side.quote(state,q.id,sidePick,active,phase(state));
 dialog.innerHTML=head(n,p)+'<p class="kicker violet">支線・'+q.name+'</p><div class="dialogbody"><p class="message">'+q.line+'</p>'+
  (pick?'<p class="message me"><strong>你：</strong>'+pick.label+'</p><p class="message">這是試算。確認前不會入帳，也不會交出物品。</p>':'')+'</div><div class="choices">'+
  (pick?'<button id="side-confirm">確認支線選擇</button><button id="side-back" class="back">換個做法</button>':
    q.choices.map(o=>'<button data-side-opt="'+o.id+'" '+(Side.quote(state,q.id,o.id,active,phase(state)).can?'':'disabled')+'>'+o.label+'</button>').join(''))+'</div><button class="back leave-side" id="leave-side">先回原本的對話</button>';
 bindPanel();
 el('leave-side').onclick=()=>{sideFocus=null;sidePick=null;sideReceipt=null;hud();panel();};
 if(pick){
   el('side-back').onclick=()=>{sidePick=null;hud();panel();};
   el('side-confirm').onclick=()=>{
     const valid=Side.apply(state,q.id,sidePick,active,phase(state));if(!valid)return;
     state=valid;sidePick=null;
     sideReceipt={id:q.id,name:q.name,reply:pick.flag?'你收下了備品或消息。遇到相應的突發事件時，可以拿它來用。':q.stage?'街坊把答應你的那筆記進帳。':'對方把東西或消息託付給你。要到下一個地點，這件事才算做完。'};
     paint();
   };
 }else for(const b of dialog.querySelectorAll('[data-side-opt]'))b.onclick=()=>{sidePick=b.dataset.sideOpt;hud();panel();};
 return true;
}
function shopPanel(n,p){
 const shop=vendors[active];if(!shop)return false;
 const preview=shopPick&&Shops.quote(state,shopPick,shop);
 const greetings={market:'「都是街坊會用得到的東西。先把必要現金留好，再選哪一樣值得先帶走。」',dealer:'「這輛小貨車雖然舊，還能跑。買下就停在門外，之後可以自己開去河邊。」',office:'「河畔有一塊宅地。可先買地、再選屋型蓋，也能直接買已蓋好的成屋。」'};
 dialog.innerHTML=head(n,p)+'<p class="message">'+greetings[shop]+'</p>'+
  (shopReceipt?'<p class="goalResult" role="status">'+shopReceipt+'</p>':'')+
  (preview?'<div class="message me">你：想買「'+preview.name+'」。</div><p class="message">'+preview.desc+' 這筆是試算，確認後會從現金扣 '+money(preview.cost)+'。</p>'+
   '<div class="choices"><button id="confirm-buy">確認購買</button><button id="cancel-buy" class="back">先不買</button></div>':
   '<div class="choices shop-choices">'+Shops.goods(state,shop).map(g=>'<button type="button" class="back good" data-buy="'+g.id+'" '+(g.reason?'disabled':'')+'><strong>'+g.name+'</strong><span>'+money(g.cost)+'</span><small>'+g.desc+(g.reason?' '+g.reason:'')+'</small></button>').join('')+'</div>'+
   (shop==='dealer'&&state.estate.car?'<div class="choices"><button id="leave-for-truck">到自己的車旁</button></div>':'')+
   (shop==='office'&&state.estate.plot?'<div class="choices"><button id="leave-for-plot">去看自己的地</button></div>':''));
 bindPanel();
 if(preview){
  el('cancel-buy').onclick=()=>{shopPick=null;hud();panel();};
  el('confirm-buy').onclick=()=>{
   const before=state,out=Shops.buy(state,shopPick,shop);if(!out)return;
   state=out;if(!before.estate.car&&state.estate.car)carPos={...Shops.bay};
   shopReceipt='已購入 '+preview.name+'。'+(preview.id==='pickup'?'車已停在門外。':state.estate.house!==before.estate.house?'房子已在河畔宅地完工。':'已記進資產簿。');
   shopPick=null;paint();
  };
 }else{
  for(const b of dialog.querySelectorAll('[data-buy]:not(:disabled)'))b.onclick=()=>{shopPick=b.dataset.buy;hud();panel();};
  if(el('leave-for-truck'))el('leave-for-truck').onclick=findVehicle;
  if(el('leave-for-plot'))el('leave-for-plot').onclick=()=>walk('estate');
 }
 return true;
}
function findVehicle(){
 if(driving||!state.estate.car||state.step==='finish')return;
 walk('truck');
}
function toggleDrive(){
 if(!state.estate.car||state.step==='finish'||step||title.open)return;
 auto=null;keys.clear();queuedDir=null;
 if(driving){carPos={...pos};carFace=face;driving=false;}
 else {
  if(!near(carPos))return;
  pos={...carPos};screen={...pos};face=carFace;driving=true;
 }
 closeDialog();syncEstate();schedule();refreshInteraction();
 hint.textContent=driving?'正在開車：只走街道或橋面。按 V 可以下車。':'車停在原地。走到旁邊按 V 可再次上車。';
}
function panel(){
 if(cycleRun){cyclePanel();return;}
 if(marketRun){marketPanel();return;}
 if(challenge){hardPanel();return;}
 const [goal]=quest[state.step];
 if(state.step==='finish'){
  const balance=state.cash-state.debt;
  dialog.hidden=false;hint.hidden=true;
  dialog.innerHTML='<div class="porthead">'+portrait('home')+'<div><p class="kicker">第三章・完成</p><h2 tabindex="-1">燈留在門口</h2></div>'+toolbar()+'</div><div class="dialogbody">'+epilogue(state).map(x=>'<p class="message">'+x+'</p>').join('')+'</div><p class="goalResult">'+(balance>=target?'達成':'未達成')+'・扣除剩餘債務後 '+money(balance)+'｜完成支線 '+Side.done(state).length+' 件</p><details><summary>查看這趟收支</summary>'+state.ledger.map(([k,n])=>'<div class="entry"><span>'+k+'</span><span>'+money(n)+'</span></div>').join('')+'</details>';
  bindPanel();return;
 }
 if(!active){dialog.hidden=true;hint.hidden=false;hint.textContent=auto?'走路中，按方向鍵可自己控制':'金色「!」是主線，紫色「◆」是街坊委託。';return;}
 dialog.hidden=false;hint.hidden=true;
 const n=allSpots[active],person=cast[active],sideHere=openSide().filter(q=>q.spot===active);
 if(shopPanel(n,person))return;
 if(active==='estate'&&state.estate.plot){
  dialog.innerHTML=head(n,null)+'<p class="message">'+(state.estate.house?'這是你自己置下的住處。手上的現金和房屋是兩件事，房屋不會算進最後的現金目標。':'你買下這塊土地了。到地政站選屋型，完工後房子會出現在這裡。')+'</p>';bindPanel();return;
 }

 if((sideFocus||sideReceipt)&&sidePanel(n,person))return;
 if(active!==goal){
  dialog.innerHTML=head(n,person)+'<p class="message">'+(n.text||'「想繼續剛才的事，先到'+(allSpots[goal].place||allSpots[goal].name)+'找人吧。」')+'</p>'+sideButtons(sideHere);
  bindPanel();chooseSide(sideHere);return;
 }
 const hist=['<p class="message">'+note(state)+'</p>',...trails.map(([who,line])=>'<p class="message '+(who==='你'?'me':'')+'"><strong>'+who+'：</strong>'+line+'</p>')].join('');
 const preview=selection&&quote(state,selection);
 dialog.innerHTML=head(n,person)+'<div class="dialogbody">'+hist+'</div><div class="choices">'+
 (preview?'<button id="confirm">就照這個做</button><button class="back" id="backpick">再看看其他做法</button>':'<button class="back" id="ask">「這筆會影響下個月嗎？」</button>'+options(state).map(o=>'<button data-opt="'+o.id+'" '+(quote(state,o.id).can?'':'disabled title="現金不足以支付這個選項或下一筆必要開銷"')+'>'+o.text+'</button>').join(''))+'</div>'+(!preview?sideButtons(sideHere):'');
 const scroller=dialog.querySelector('.dialogbody');scroller.scrollTop=scroller.scrollHeight;
 bindPanel();chooseSide(sideHere);
 if(preview){
  el('confirm').onclick=()=>{const result=apply(state,selection);if(!result)return;state=result;active=null;selection=null;trails=[];paint();if(state.step==='finish')dialog.querySelector('h2').focus({preventScroll:true});};
  el('backpick').onclick=()=>{selection=null;trails.push(['你','我再考慮一下。']);hud();panel();};
 }else{
  el('ask').onclick=()=>{trails.push(['你','這筆會影響下個月嗎？'],[n.name,askLines[state.step]]);panel();};
  dialog.querySelectorAll('[data-opt]').forEach(b=>b.onclick=()=>{selection=b.dataset.opt;const p=quote(state,selection);
   trails.push(['你',p.text],[n.name,'先看看帳：'+(p.lines.length?p.lines.map(([k,v])=>k+' '+money(v)).join('，'):'這次不用付錢')+'。你還沒確認。']);hud();panel();});
 }
}
function paint(){
 document.body.classList.toggle('campaign-mode',!!challenge?.campaign);
 document.body.classList.toggle('hard-mode',!!challenge||!!marketRun||!!cycleRun);
 document.body.classList.toggle('market-mode',!!marketRun||!!cycleRun);
 document.body.classList.toggle('cycle-mode',!!cycleRun);
 if(cycleRun){paintCycle();return;}
 if(marketRun){paintMarket();return;}
 if(challenge){paintHard();return;}
 hud();environment();syncEstate();assets();
 const pending=openSide(),finished=Side.done(state).length;
 el('side-count').textContent=finished+' 已完成';
 el('side-lines').innerHTML=pending.length?pending.map(t=>'<button type="button" class="side-route" data-side-go="'+t.id+'"><b>'+t.name+'</b><small>'+(t.stage?'接下來：':'從這裡開始：')+t.task+'</small></button>').join(''):'<p class="muted">現在沒有新的委託。</p>';
 el('side-lines').querySelectorAll('[data-side-go]').forEach(b=>b.onclick=()=>{
  const q=pending.find(k=>k.id===b.dataset.sideGo);
  el('side-nav').open=false;walk(q.spot,q.id);
 });
 const s=phase(state),c=chapters[s];
 if(s!==chapterSeen){
  chapterSeen=s;const card=el('chapter-card');card.innerHTML='<span>第 '+(s+1)+' 章</span><strong>'+c.name+'</strong>';
  card.classList.remove('show');requestAnimationFrame(()=>card.classList.add('show'));
 }
 world.className='phase'+s;rain.set(s===1||s===2&&state.weather==='wet',s===1?1:.72);
 el('weather').textContent=s===2&&state.weather==='wet'?'入夜・細雨':c.when;
 el('task').innerHTML='<p class="kicker">'+c.name+'</p><b>'+quest[state.step][1]+'</b>'+(state.route?'<p class="routeLabel">'+roleName[state.route]+'</p>':'');
 el('chapters').innerHTML=chapters.map((x,i)=>'<div class="'+(i===s?'on':i<s?'done':'later')+'" '+(i===s?'aria-current="step"':'')+'><span>0'+(i+1)+'</span><b>'+x.name+'</b></div>').join('');
 el('journal-lines').innerHTML=(state.journal.length?state.journal.map(x=>'<p>'+x+'</p>').join(''):'<p>阿岑剛搬來溪谷，先去家門口找林姨。</p>')+'<p>最終目標：扣除剩餘欠款後至少有 '+money(target)+'。</p>';
 panel();
}
function closeDialog(){if(cycleRun){active=null;cyclePick=null;cyclePanel();return;}if(marketRun){active=null;marketPick=null;marketPanel();return;}if(challenge){active=null;riskPick=null;riskTool=null;hardHud();hardPanel();campaignNav();return;}if(state.step==='finish'){dialog.hidden=true;return;}active=null;selection=null;trails=[];sideFocus=null;sidePick=null;sideReceipt=null;shopPick=null;shopReceipt=null;hud();panel();}
function interact(id=null,branch=null){
 const n=id||Object.keys(allSpots).find(k=>near(allSpots[k]));
 if(cycleRun){
  if(n&&allSpots[n]&&near(allSpots[n])&&!cycleRun.ended){active=n;const nextCycle=cycleMeet(cycleRun,n);cycleSceneEnter=nextCycle!==cycleRun;cycleRun=nextCycle;cyclePick=null;auto=null;keys.clear();queuedDir=null;paint();dialog.querySelector('h2')?.focus({preventScroll:true});}
  return;
 }
 if(marketRun){
  if(n&&allSpots[n]&&near(allSpots[n])&&!marketRun.ending){active=n;marketRun=seeOffer(marketRun,n);marketPick=null;auto=null;keys.clear();queuedDir=null;paint();dialog.querySelector('h2')?.focus({preventScroll:true});}
  return;
 }
 if(challenge){
  if(n&&near(allSpots[n])&&!(challenge.campaign&&active===n&&!dialog.hidden)){
   active=n;riskPick=null;riskTool=null;auto=null;keys.clear();hardPanel();campaignNav();
   if(challenge.campaign&&!dialog.querySelector('h2')?.matches(':focus')){
    const heading=dialog.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}
   }
  }
  return;
 }
 if(n==='truck'){toggleDrive();return;}
 if(!n||!near(allSpots[n])||state.step==='finish')return;
 auto=null;keys.clear();queuedDir=null;
 if(active!==n||branch){active=n;trails=[];selection=null;sideFocus=branch;sidePick=null;sideReceipt=null;shopPick=null;shopReceipt=null;hud();}
 panel();dialog.querySelector('[data-opt], #close-dialog')?.focus({preventScroll:true});
}

function schedule(){if(!frame)frame=requestAnimationFrame(tick);}
function begin(x,y,automatic){
 if(!canMove(x,y))return false;
 if(active&&!near(allSpots[active],{x,y}))closeDialog();
 reface(x-pos.x,y-pos.y);step={from:{...pos},to:{x,y},elapsed:0,part:0,duration:driving?(automatic?55:70):(automatic?86:125)};
 return true;
}
function nextStep(){
 if(step)return true;
 const dir=queuedDir||Array.from(keys.values()).at(-1);
 if(dir){queuedDir=null;const [dx,dy]=dir;return begin(pos.x+dx,pos.y+dy,false);}
 if(auto){
  const next=auto.path.shift();
  if(next)return begin(next.x,next.y,true);
  const {goal,branch}=auto;auto=null;interact(goal,branch);
 }
 return false;
}
function tick(now){
 frame=0;const dt=last?Math.min(40,Math.max(0,now-last)):0;last=now;
 if(step){
  step.elapsed+=dt;step.part=Math.min(1,step.elapsed/step.duration);
  const t=step.part;screen={x:step.from.x+(step.to.x-step.from.x)*t,y:step.from.y+(step.to.y-step.from.y)*t};
  if(t===1){pos=step.to;step=null;refreshInteraction();}
 }
 const running=nextStep();
 const settling=renderPosition(dt);
 if(running||settling)schedule();else last=0;
}
function walk(id,branch=null){
 const n=id==='truck'?carPos:allSpots[id];if(!n||state.step==='finish'||marketRun?.ending||cycleRun?.ended)return;
 keys.clear();queuedDir=null;auto=null;
 if(!step&&near(n)){interact(id,branch);return;}
 closeDialog();
 const from=step?.to||pos;
 const goals=[[0,1],[-1,0],[1,0],[0,-1]].map(([dx,dy])=>({x:n.x+dx,y:n.y+dy}));
 const way=nearestPath(from,goals,canMove);
 if(!way){hint.textContent=driving?'車到不了那裡。下車後可以步行。':'這裡暫時沒有可走的路。';return;}
 auto={goal:id,path:way,branch};if(challenge){hardPanel();campaignNav();}else panel();
 nextStep();schedule();
}
function steer(k,dir){
 if(title.open||state.step==='finish'||challenge?.ended||marketRun?.ending||cycleRun?.ended)return;
 auto=null;keys.set(k,dir);campaignNav();
 if(!step)nextStep();
 schedule();
}
const binds={ArrowUp:[0,-1],w:[0,-1],ArrowDown:[0,1],s:[0,1],ArrowLeft:[-1,0],a:[-1,0],ArrowRight:[1,0],d:[1,0]};
const norm=k=>k.length===1?k.toLowerCase():k;
document.addEventListener('keydown',e=>{
 if(e.metaKey||e.ctrlKey||e.altKey||title.open)return;
 const k=norm(e.key),dir=binds[k];
 if(k==='Escape'&&active){e.preventDefault();closeDialog();return;}
 // Keep native keyboard scrolling and shortcuts while reading a panel or journal.
 if(e.target instanceof Element&&e.target.closest('#dialog, #journal, input, textarea, select, [contenteditable]'))return;
 if(dir){e.preventDefault();if(!keys.has(k))steer(k,dir);}
 else if(k==='v'&&!e.repeat){e.preventDefault();toggleDrive();}
 else if(k==='e'&&!e.repeat){e.preventDefault();if(!step)interact();}
});
document.addEventListener('keyup',e=>{const k=norm(e.key);keys.delete(k);});
window.addEventListener('blur',()=>{keys.clear();queuedDir=null;});
document.addEventListener('visibilitychange',()=>{if(document.hidden){keys.clear();queuedDir=null;}last=0;});
document.querySelectorAll('[data-move]').forEach(b=>{
 const dir=b.dataset.move.split(',').map(Number),key='touch'+b.dataset.move;
 b.addEventListener('pointerdown',e=>{if(e.button!==0)return;e.preventDefault();b.setPointerCapture(e.pointerId);steer(key,dir);});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])b.addEventListener(event,()=>keys.delete(key));
 b.addEventListener('click',e=>{if(e.detail===0&&!title.open&&state.step!=='finish'&&!marketRun?.ending&&!cycleRun?.ended){auto=null;queuedDir=dir;nextStep();schedule();}});
});
el('interact').onclick=()=>{if(!step)interact();};
el('walk').onclick=()=>{
 if(challenge?.campaign&&!challenge.ended){
  if(auto?.goal===nextNpc())return;
  if(active===nextNpc()&&!dialog.hidden){
   const choice=dialog.querySelector('#risk-commit:not(:disabled), #risk-fund:not(:disabled)')??dialog.querySelector('[data-risk]:not(:disabled), [data-tool]:not(:disabled), #risk-break')??dialog.querySelector('#risk-jump, h2');
   choice?.scrollIntoView({block:'nearest'});choice?.focus({preventScroll:true});return;
  }
 }
 if(cycleRun?.ended){cycleDismissed=false;cyclePanel();dialog.querySelector('h2')?.focus({preventScroll:true});}else if(marketRun?.ending){marketEndingDismissed=false;marketPanel();dialog.querySelector('h2')?.focus({preventScroll:true});}else if(challenge?.ended){riskEndingDismissed=false;hardPanel();}else walk(nextNpc());};
el('vehicle').onclick=toggleDrive;
el('restart').onclick=()=>{
 if(cycleRun){if(cycleRun.ended||confirm('用相同條件重開續季？本局帳本會清空。'))enterCycle(cycleOrigin.opening,cycleOrigin.opts);return;}
 if(marketRun){if(marketRun.ending||confirm('要清空五週帳本，用相同條件重玩嗎？'))resetMarket(false);return;}
 if(challenge){if(challenge.ended||confirm('無法回到上一週。要清空本局並以相同條件重新開始嗎？'))resetHard(false);return;}
 if(state.step!=='start'&&state.step!=='finish'&&!confirm('要重開嗎？這一局的進度會清空。'))return;
 keys.clear();auto=null;step=null;queuedDir=null;last=0;
 state=makeRun();carPos={...Shops.bay};carFace='down';driving=false;houseDrawn=null;shopPick=null;shopReceipt=null;sideFocus=null;sidePick=null;sideReceipt=null;expanded=false;pos={...spawn};screen={...spawn};face='down';chapterSeen=-1;active=null;selection=null;trails=[];camera=null;renderPosition(0);paint();
};
let pendingMode=null;
const coverParams=new URLSearchParams(location.search);
const preferred=coverParams.get('mode');
const legacyCover=coverParams.get('legacy')==='1'&&['town','hard','market','gap','spiral'].includes(preferred);
let enteredRun=false;
const clearModeChoice=()=>{pendingMode=null;el('cover-leave').hidden=true;el('enter-campaign').disabled=false;};
function showModeMenu(){
 clearModeChoice();keys.clear();auto=null;queuedDir=null;
 el('cover-return').hidden=false;
 title.showModal();
 el('cover-return').focus({preventScroll:true});
}
function requestModeChange(enter){
 const played=challenge?.campaign?!challenge.ended:cycleRun?!cycleRun.ended&&(cycleRun.paidRounds>0||cycleRun.log.length>0||cycleRun.sceneRound>0):
  marketRun?!marketRun.ending&&(marketRun.week>1||marketRun.facts.length>0):
  challenge?!challenge.ended&&(challenge.week>0||challenge.events.length>0):
  state.step!=='start'&&state.step!=='finish';
 if(!played){enter();return;}
 pendingMode=enter;
 el('enter-campaign').disabled=true;
 el('cover-leave').hidden=false;
 el('cover-cancel-switch').focus({preventScroll:true});
 el('cover-leave').scrollIntoView({block:'nearest',inline:'nearest'});
}
el('choose-mode').onclick=showModeMenu;
el('cover-return').onclick=()=>{clearModeChoice();title.close();el('choose-mode').focus({preventScroll:true});};
el('cover-cancel-switch').onclick=()=>{clearModeChoice();el('cover-return').focus({preventScroll:true});};
el('cover-confirm-switch').onclick=()=>{const enter=pendingMode;clearModeChoice();if(enter)enter();};
title.addEventListener('close',clearModeChoice);
title.addEventListener('cancel',e=>{if(!enteredRun){e.preventDefault();return;}if(pendingMode){e.preventDefault();clearModeChoice();el('cover-return').focus({preventScroll:true});}});
document.querySelector('.home-link').addEventListener('click',e=>{
 if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 e.preventDefault();showModeMenu();
});

map();measure();paint();
new ResizeObserver(measure).observe(mapEl);
if(typeof title.showModal==='function'){
 el('cover-start').hidden=legacyCover;
 el('cover-legacy').hidden=!legacyCover;
 el('cycle-entry').hidden=!legacyCover;
 el('choose-mode').textContent=legacyCover?'玩法':'封面';
 if(legacyCover)el('choose-mode').setAttribute('aria-label','切換玩法');
 title.showModal();
 const finishEntry=enter=>{
  enteredRun=true;clearModeChoice();title.close();enter();
  el('walk').focus({preventScroll:true});
 };
 el('enter-campaign').onclick=()=>requestModeChange(()=>{finishEntry(()=>resetHard(true,true));walk(nextNpc());});
 if(legacyCover){
  if(preferred==='hard'||preferred==='market'||preferred==='town')el('enter-'+preferred).focus({preventScroll:true});
  for(const mode of ['gap','spiral'])el('enter-'+mode).onclick=()=>requestModeChange(()=>finishEntry(()=>enterCycle(mode)));
  if(preferred==='gap'||preferred==='spiral'){el('cycle-entry').open=true;el('enter-'+preferred).focus({preventScroll:true});}
  el('enter-market').onclick=()=>requestModeChange(()=>finishEntry(()=>{marketRun=null;resetMarket(true);}));
  el('enter-hard').onclick=()=>requestModeChange(()=>finishEntry(()=>resetHard(true,false)));
  el('enter-town').onclick=()=>{
   const enter=()=>finishEntry(()=>{if(challenge||marketRun||cycleRun){challenge=null;marketRun=null;cycleRun=null;cycleOrigin=null;resetScene();paint();}});
   if(challenge||marketRun||cycleRun)requestModeChange(enter);else enter();
  };
 }
}
