'use strict';
const $=id=>document.getElementById(id),E=(tag,props={})=>Object.assign(document.createElement(tag),props);
let s=newState(),p=mapSpawn.slice(),active=null,menu=null,auto=false,walking=null,walkTo=null,timer=null,msg='',frame=null,faceDir='down';
let rx=mx(p[0]),ry=my(p[1]),toastTimer=null;
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const names={empty:'待售',land:'我的空地',prep:'首期已付',build:'施工中',ready:'已完工'};
const pad={u:[0,-1],d:[0,1],l:[-1,0],r:[1,0]};
const km={ArrowUp:pad.u,ArrowLeft:pad.l,ArrowDown:pad.d,ArrowRight:pad.r,w:pad.u,a:pad.l,s:pad.d,d:pad.r};
const option=(title,hint,key,v,enabled=true,style='')=>({title,hint,key,v,enabled,style});
const travel=(id)=>option('去 '+places[id].n,'步行不消耗遊戲時間。','travel',id,true,'primary');
const toward=(h,t)=>option(t+' '+hh(nextClock(s,h)),moment(nextClock(s,h))+'；途中照樣處理事件。','wait',nextClock(s,h));
const money=cashFmt;
const selfBusy=()=>blocksPlayer(s);
const townStatus=()=>getWorkState(s)?'你在麵包坊上班':s.open?.staff?'員工顧攤，你可自由行動':'你可以自由行動';
const tags={job:['工作委託','clerk'],market:['熟食與備料','neighbor'],shop:['24H 開店','service'],cover:['保障與理賠','agent'],hall:['小鎮事務','bookkeeper'],low:['地產','broker'],high:['地產','broker']};
const pinTags={job:'工',market:'貨',shop:'攤',cover:'保',hall:'所',low:'地',high:'地'};
function nameOf(k){if(k==='shop'&&s.shop.leased)return '我的攤位'; if(floors[k]&&s.lots[k].stage==='ready'){const kind=s.lots[k].kind;return !kind||kind==='house'?(k==='low'?'河岸屋':'坡地屋'):(k==='low'?'河岸':'坡地')+(estateKinds[kind]?.label||'大樓');}return places[k].n;}

function saleBlock(){
 const t=E('div',{className:'saleBox'});
 if(s.open){const o=s.open;
  t.append(E('strong',{textContent:modes[o.m].name+'營業中'+(o.staff?'（員工顧攤）':'')+' · '+hh(s.t)}),E('p',{textContent:'這一輪有 '+o.cust+' 位來客｜售出 '+o.sold+' 份（熟食 '+o.soldReady+'、優選 '+o.soldPremium+'）｜進帳 '+money(o.total)+'｜尚有 '+qty(s,o.m)+' 份'}));
 }
 return t;
}
function placeOptions(a,active){
 const explain=(txt)=>a.append(E('p',{textContent:txt}));
 const state=(txt)=>a.append(E('p',{className:'state',textContent:txt}));
 let opts=[];
 if(active==='job'){
  explain('週一、三、五早班 05:30–07:30 可接。走完領麵包、分裝、交貨、回店簽收，才一次領 9,000。');
  state('等時間與接班都沒有薪水，錯過的班不補發。');
  const next=nextWorkClock(s);
  opts=[canStartWork(s)?option('接早班','占用 3 小時。先在麵包坊取貨。','work',null,true,'primary'):next!==null?option('等下一個排班：'+moment(next),'只推進時鐘，不會領錢。','wait',next):option('今天不開放接班','可先到公所做備援工作。','noop',null,false),travel('hall')];
 }else if(active==='market'){
  return marketPanel(a);
 }else if(active==='shop'){
  explain('開門後客人會走過來，時鐘每半小時推進。碰到食材售完、天氣變差或臨時關門，實際收入都會跟著變。');
  if(s.open){
   if(s.open.staff)state('員工在營業；你可以離開去打工、施工或睡覺。時間前進時就會收銀。');
   a.append(saleBlock());
   opts=[option('提早收攤','已賣出的留在帳上。剩貨保留到保存期限。','stop',null,true,'primary')];
  }else if(!s.shop.leased){
   state('未承租｜開攤費 12,000，之後每週 3,000。河岸便宜，但會積水。');
   opts=[option('租攤位｜12,000','四種餐期共用一間攤位。每週租金從一週後開始扣。','lease',null,s.cash>=12000,'primary')];
  }else if(s.shop.damage){
   state('積水待修：'+money(s.shop.damage)+'。修好才可繼續營業。');
   opts=[option('修復攤位｜'+money(s.shop.damage),'現金當下扣，推進 2 小時。','repair','shop',s.cash>=s.shop.damage),travel('cover')];
  }else{
   state(Object.keys(modes).map(k=>modes[k].name+' '+qty(s,k)+' 份').join('｜')+'。熟食按餐期販售，買到貨還不算收入。');
   for(const [k,m] of Object.entries(modes)){
     const w=fit(s,k),prep=shiftPrep(s,k),start=m.start-prep,has=qty(s,k)>0;
     const window=hh(m.start)+'–'+(m.end>=DAY?'翌日 ':'')+hh(m.end);
     const ready=w&&s.shifts[k]!==w.cycle,band=ready?weekBand(s,k,m,w.cycle,w.first,w.end):null;
     opts.push(ready?option('備餐後開 '+m.name+'攤',window+'｜'+(!has?'缺貨，先去市場。':'準備 '+prep+' 分鐘，最快 '+hh(w.first)+' 接客。'+(band?' 剩餘時段預估 '+band.low+'–'+band.high+' 位。':'')+(dutyAllowed(s,w.end-s.t)?'':'需要先休息。')),'open',k,has&&dutyAllowed(s,w.end-s.t),has?'primary':''):toward(start,'等到'+m.name+'備餐'));
     if(ready&&has)opts.push(option('請員工開 '+m.name+'攤｜'+money(staffFee(s,k)),'先付班費；員工會從同一冰櫃用品項與人潮自動出貨。','hire',k,s.cash>=staffFee(s,k)));
   }
   if(!s.shop.raised)opts.push(option('加高收納｜4,500','使用 2 小時。下次淹水的示例修繕費從 24,000 減到 12,000。','raise',null,s.cash>=4500&&dutyAllowed(s,120)));
   opts.push(travel('market'));
  }
  if(s.shop.leased&&!s.open)opts.push(option('退租攤位','停止往後的攤租；開攤費不退，未修的損失仍列欠款。','release',null));
 }else if(['low','high'].includes(active)){
  const k=active,p=s.lots[k],v=floors[k],i=estateInfo(s,k);
  const mode=estateKinds[i.kind]||estateKinds.house;
  explain(k==='low'?'河岸地便宜、人潮多；同一場暴雨會影響這區的建築。':'坡地成本高一點，但可避開這次河岸積水。');
  state((i.kind?i.label+' Lv.'+i.level+'｜':'')+(names[p.stage]||p.stage)+(i.tenant?' · 出租中':'')+(i.damage?' · 待修 '+money(i.damage):''));
  if(i.listing){
    const ev=s.agenda.find(e=>e.target===k&&String(e.k).includes('sale'));
    const at=i.listing.at??ev?.at,quote=i.listing.amount??i.listing.price??i.saleValue;
    state('等整棟交割｜預估入帳 '+money(quote)+'；尚未收到現金。'+(at!=null?' 預計 '+moment(at)+'。':''));
    if(at!=null)opts.push(option('等到整棟交割','大雨出現會先停下；到成交時才過帳。','wait',at));
  }else if(i.upgrade){
    const ev=s.agenda.find(e=>e.target===k&&String(e.k).includes('upgrade'));
    const at=i.upgrade.at??i.completionAt??ev?.at;
    state('正在升級。員工攤位、租金、休息可在等待時繼續。'+(at!=null?' 預計 '+moment(at)+'。':''));
    if(at!=null)opts.push(option('等到升級完成','可先去做其他事情，不必在這裡等。','wait',at));
  }else{
    if(p.stage==='empty')opts.push(option('買下空地｜'+money(v.price),'買了只是空地。用途、成本和能否出租由你決定。','lot',k,s.cash>=v.price,'primary'));
    if(p.stage==='land')for(const [kind,def] of Object.entries(estateKinds)){
      opts.push(option('開建 '+def.label+'｜'+money(def.prep),'首期 '+money(def.prep)+'，第二期 '+money(def.build)+'。'+(kind==='development'?'整棟待售，不用靠租金。':'完工後可收租或整棟出售。'),'build',{target:k,kind},s.cash>=def.prep&&dutyAllowed(s,60),kind==='house'?'primary':''));
    }
    if(p.stage==='prep')opts.push(option('付第二期並開工｜'+money(i.nextCost),'付清後排入施工；可以離開做別的。','build',{target:k,kind:i.kind},s.cash>=i.nextCost&&dutyAllowed(s,60),'primary'));
    if(p.stage==='build'){
      const at=i.completionAt??s.agenda.find(x=>x.k==='build'&&x.target===k)?.at;
      if(at!=null)opts.push(option('等到完工',moment(at)+'；施工期間可先上班或休息。','wait',at));
    }
    if(i.damage)opts.push(option('修理｜'+money(i.damage),'修好才能正常使用或收租。','repair',k,s.cash>=i.damage,'primary'));
    if(p.stage==='ready'&&!i.damage){
      if(i.canUpgrade&&!i.tenant)opts.push(option('升級 '+i.label+'｜'+money(i.upgradeCost),'施工後樓層與收益會變；不會當下完成。','upgrade',k,s.cash>=i.upgradeCost&&dutyAllowed(s,60),'primary'));
      if(!i.tenant&&i.rent>0)opts.push(option('掛出租招牌','第一筆 '+money(i.rent)+'／週不會現在入帳。','rent',k,true,'primary'));
      if(i.tenant)opts.push(option('停止出租','先結束租用，才能升級或整棟掛牌。','stopRent',k));
    }
    const rentDue=i.tenant&&!i.damage?s.agenda.find(e=>e.k==='tenant'&&e.target===k):null;
    if(rentDue)opts.push(option('等到下筆租金',moment(rentDue.at)+'；天災途中會先停。','wait',rentDue.at));
    if(['land','ready'].includes(p.stage)&&!i.tenant)opts.push(option(p.stage==='land'?'掛牌賣地｜'+money(i.saleValue):'整棟掛牌出售｜'+money(i.saleValue),'不是即時變現；交割才入帳，先確認你能等。','sell',k));
    if(p.stage==='ready')state(i.label+' Lv.'+i.level+(i.rent?'｜租金 '+money(i.rent)+'／週':'｜只作整棟出售')+'｜維護 '+money(i.hold||0)+'／週');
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
  explain('現金耗盡還能從這裡接免墊錢的工作。未付帳單不會因為關店或重談就消失。');
  state('備援班 3H／6,000。可用現金低於 18,000 時，每天一次、每週兩次。小額周轉 18,000，從一週後每週 3,500，共六期。');
  opts=[
   option('接備援班｜＋6,000','自費 0，完成後入帳。','aid',null,canAid(s),'primary'),
   option('借入 18,000','債務會增加；六週總納 21,000，不是收入。','loan',null,(!s.loan||(!s.loan.left&&!s.loan.late))&&!s.due),
   option('補付未付帳單','以目前可用金額上限沖掉未付帳單。','pay',null,s.due>0&&s.cash>0)];
 }
 return opts;
}
function btn(x){
 const b=E('button',{type:'button',disabled:!x.enabled,className:x.style||''});
 b.append(document.createTextNode(x.title));if(x.hint)b.append(E('small',{textContent:x.hint}));
 b.dataset.key=x.key;
 if(typeof x.v==='string')b.dataset.value=x.v;
 if(x.key==='buyMeal'){b.dataset.value=x.v.id;b.dataset.qty=x.v.n;}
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
  const cv=guideStep(s,c.id),checked=guideSeen.has(c.id)||cv?.done;
  choices.push(option((checked?'✓ ':'')+c.title,c.blurb,'pickGuide',c.id,true,c.id==='job'&&!lessonId?'primary':''));
 }
 return choices;
}
function guideVisit(k){
 if(selfBusy()){
   if(k==='shop'){active='shop';openMenu('place');}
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
 const f=forecast(s),news=weekNews(s);
 $('forecast').textContent=news?news.label:f?'暴雨預報：第 '+day(f.at)+' 天':weather(s);
 $('weekBtn').textContent=s.week?(s.week.report?'看七天結算':day(s.t)>7?'營運週・待結算':'營運週・第 '+day(s.t)+' 天'):'七天營運週';
 $('weekBtn').dataset.active=String(!!s.week&&!s.week.report);
 $('where').textContent=active?nameOf(active):'溪谷街區 · 自由養成';
 const x=getWorkState(s),o=$('objective');o.hidden=!(x||walkTo||s.open);
 if(x)o.textContent='麵包坊早班 '+x.step+'／4｜'+x.label+' → '+nameOf(x.expectedSite)+(s.open?.staff?'；員工攤位已收 '+money(s.open.total):'');
 else if(s.open)o.textContent=(walkTo?'正往 '+nameOf(walkTo)+' · ':'')+(s.open.staff?'員工顧':'你的')+modes[s.open.m].name+'攤｜已收 '+money(s.open.total);
 else if(walkTo)o.textContent='正在前往 '+nameOf(walkTo);
 lessonMini();receiptSync();
}
function near(){
 let best=null,min=2;for(const k in mapSlots){const o=mapSlots[k],d=Math.abs(p[0]-o.x)+Math.abs(p[1]-o.y);if(d<min){min=d;best=k;}}return best;
}
function controls(){
 document.querySelectorAll('.pad button').forEach(b=>b.disabled=auto||selfBusy()||!!menu);
 const n=near(),b=$('interact');b.querySelector('strong').textContent=selfBusy()?'看營業':n?'互動':'找地點';b.disabled=!!menu;
 $('keysHelp').textContent=auto?'自動尋路｜點人物或用地點選單':'方向鍵／WASD 移動 · E 互動';
 $('game').dataset.menu=menu||'map';paintMinimap(s,p,walkTo);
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
 const g=$('patrons');if(g)g.innerHTML=crowd(s.open?.cust);
 const actor=$('player');if(actor&&typeof townActor==='function')actor.innerHTML=townActor('player',-13,-21,26,35,faceDir);
 view();
}
function stopWalk(){if(walking!==null)clearTimeout(walking);walking=null;walkTo=null;}
function arrive(k){stopWalk();active=k;openMenu('place');}
function hop(path,k){
 if(!path.length){walking=null;arrive(k);return;}
 pos(path.shift());walking=setTimeout(()=>hop(path,k),reduced?18:88);
}
function visit(k){
 if(selfBusy()||!mapSlots[k])return;
 closeBox(false);stopWalk();
 if(near()===k){arrive(k);return;}
 const o=mapSlots[k],way=route(p,[o.x,o.y]);
 if(!way?.length){toast('現在走不到這裡。請從小鎮道路繞過去。');return;}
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
function openMenu(k){
 if(k==='place'&&!active)return;stopWalk();msg='';
 if(k==='place'&&active==='market')marketCategory=null;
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
  const sh=getWorkState(s);
  if(s.open&&active==='shop'&&!sh){
   a.append(saleBlock());choices=[option('提早收攤',s.open.staff?'保留已售收入與剩貨；員工薪資不退。':'保留已售收入與剩貨。','stop',null,true,'primary')];
  }else if(sh){
   a.append(E('p',{textContent:'當班差事正在進行。走完四個步驟才能領薪。'}),E('p',{className:'state',textContent:sh.label+'｜下一站：'+nameOf(sh.expectedSite)}));
   choices.push(active===sh.expectedSite?option(sh.label,'照順序完成。最後回麵包坊簽收才發薪。','workTask',active,true,'primary'):travel(sh.expectedSite));
   choices.push(option('取消本班','不領薪；今天這班不能重接。','abortWork',null,true,'destructive'));
  }else choices=placeOptions(a,active);
 }else if(menu==='travel'){
  t='附近的地點';sub='鄉里地圖';
  a.append(E('p',{textContent:'走路不推進時鐘。點目的地會走過去，或靠近建物再按 E。'}));
  choices=Object.keys(places).map(k=>option(nameOf(k),tags[k][0],'travel',k,true));
  choices.push(option('自動尋路：'+(auto?'開':'關'),auto?'停用後恢復手動方向。':'開啟後優先引導差事下一站，不會替你領薪。','auto',null,true));
 }else if(menu==='notices'){
  const r=receiptsPanel(a);t=r.title;sub=r.sub;face='bookkeeper';choices=r.choices;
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
  else choices=[s.week&&!s.week.report?option('等到七天結算','跳過這段工作與開攤機會；已排帳單照付。','wait',s.week.at):null,option('過 1 小時','途中照常處理事件。','wait',s.t+60),option('休息 6 小時','施工、租金、員工開店照常結算；你不接新工作。','rest',null),option('到明早 05:00','不會自動上班。','wait',nextClock(s,300)),rain?option('下場雨：第 '+day(rain.at)+' 天','暴雨出現時先停下。','wait',rain.at):null].filter(Boolean);
 }else{
  t='我的帳本';sub='錢袋與紀錄';
  const loan=s.loan?3500*s.loan.left+s.loan.late:0;
  a.append(E('p',{className:'state',textContent:'可用 '+money(s.cash)+'｜未付 '+money(s.due)+'｜待付週款 '+money(loan)+'｜待理賠 '+money(s.claims.reduce((sum,x)=>sum+x.amount,0))}));
  for(const e of s.log.slice(0,11)){const l=E('div',{className:'ledgerLine'});l.dataset.kind=e.k;l.append(E('small',{textContent:moment(e.t)}),E('span',{textContent:e.s}));a.append(l);}
  choices=[option('重開一局','離線原型沒有存檔。','restart',null,true,'destructive')];
 }
 $('dockGuide').hidden=menu==='guide'||menu==='landCompare';$('boxTag').textContent=sub;$('boxTitle').textContent=t;$('badge').innerHTML=face&&typeof sprite==='function'?sprite(face):'◆';
 a.dataset.at=menu==='place'?active:menu;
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
 if(selfBusy()){active='shop';openMenu('place');return;}
 const k=near();if(k)arrive(k);else openMenu('travel');
}
function perform(key,v){
 firstGuideHint=false;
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
  if(timer!==null)clearTimeout(timer);timer=null;stopWalk();closeBox(false);s=newState();p=mapSpawn.slice();rx=mx(p[0]);ry=my(p[1]);active=null;auto=false;lessonId=null;guideTab='lesson';guideSeen.clear();firstGuideHint=true;redraw();return;
 }
 if((key==='sell'||key==='stopRent')&&!confirm(key==='sell'?'掛牌後要等成交，不會立即拿到現金。確定掛牌？':'確定按遊戲約定結束目前的出租安排？'))return;
 if(key==='release'&&!confirm('退租後不再扣租，開攤費不退。確定退租？'))return;
 if(key==='abortWork'&&!confirm('取消今天這班，不能領薪或重接。確定取消？'))return;
 if((key==='work'||key==='workTask')&&(near()!==active||key==='workTask'&&v!==active))return;
 const n=s.floods,hadWeekReport=s.week?.report;msg=action(s,key,v);
 if(s.floods>n&&!msg)msg='暴雨到了。看看河岸和帳本。';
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
 if(key==='open'&&!msg)saleMotion();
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
