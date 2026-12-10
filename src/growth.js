'use strict';

// Long-running workshop. One offer per seven-day period; a receivable isn't cash
// or a shop-slot reservation. Inputs/outputs are fictional, not repair guidance.
const growthBaylet=()=>typeof module!=='undefined'&&module.exports?require('./baylet.js'):{bayletLive,bayletHold};
const growthDepot=()=>typeof module!=='undefined'&&module.exports?require('./depot.js'):{depotKit,depotUse};
const growthCap=()=>typeof module!=='undefined'&&module.exports?require('./capacity.js'):{capOffer,capCurrent,capLive,capOutcome};
const growthCrew=()=>typeof module!=='undefined'&&module.exports?require('./crew.js'):{CREW_BENCH,crewActive,crewClash,crewBookBench,crewBenchDone};
const GROW_BAY=92000,GROW_HOLD=3600,GROW_EXIT=40000,GROW_INSPECT=35,GROW_CHECK=45;
const GROW_CLIENTS=[
 {name:'張月華的洗衣店設備',pitch:'週末要開門，不能同時停三台。舊維修單寫著「替代件」，但沒寫新舊是否通用。',
  high:'三台中有一批不同規格。標準料能裝上，但試機時會被退回。',low:'三台設備同一規格，標準料足夠。',gross:65200,kit:19000,extra:5200,partner:10900,ownMins:150,rentMins:245,lag:2,pickEnd:4,slot:[600,900]},
 {name:'許雅婷的公寓設備',pitch:'住戶只能等到公告的停機日。舊工單沒有留下本棟的接件資料；社區要等委員核對才會付。',
  high:'現場留的是上一代零件，普通組合無法通過點交測試。',low:'近期已更新同批設備；普通組合就符合點交。',gross:79400,kit:26000,extra:8100,partner:14500,ownMins:210,rentMins:300,lag:5,pickEnd:5,slot:[840]},
 {name:'陳建宏的車行整備台',pitch:'下批中古車提早來。老張說翻新料最划算，但報告有兩個批號還沒有對。',
  high:'兩個批號不能共用。先分批備料能過驗收，事後重作會用到更多料。',low:'核對批號後發現是同批標準品，不必升級。',gross:77200,kit:24000,extra:6900,partner:13200,ownMins:180,rentMins:255,lag:3,pickEnd:3,slot:[570,930]}
];
const growthFmt=n=>n.toLocaleString('zh-TW');
const growthEligible=s=>!s.week&&!!s.workshop?.report&&s.workshop.report.client>=1&&!s.workshop.closed&&!s.workshop.exitAt;
const growthState=s=>({origin:s.t,bay:'none',bayAt:null,used:-1,inspected:-1,job:null,ar:{},paid:0,cost:0,unpaid:0,done:0,missed:0,rework:0,by:{rent:0,self:0,helper:0,crew:0},last:null,notice:0});
function growthOffer(s,h){
 const g=s.growth;
 if(!g)return null;
 const i=Math.floor((s.t-g.origin)/h.WEEK);
 // Calendar rotates clients; actual batch mix differs on their next visits.
 const c=growthCap().capOffer(s,i),type=c?.type??i%3,d=GROW_CLIENTS[type],day0=Math.floor((g.origin+i*h.WEEK)/h.DAY)*h.DAY;
 const gross=d.gross-Math.min(4200,g.missed*1400);
 if(c)return {...d,name:(growthCap().capCurrent(s).key==='dealer'?'陳建宏':'許雅婷')+'｜'+c.title,pitch:c.line,
  gross:c.gross,i,type,deadline:c.to,windowOpen:c.from,offerEnd:c.contractAt,lag:growthCap().capCurrent(s).key==='dealer'?2:5,
  capSerial:growthCap().capCurrent(s).serial,capPhase:c.n,risky:c.risky??c.n!==1,looked:g.inspected===i,taken:g.used===i||!!c.result};
 return {...d,gross,i,type,deadline:day0+d.pickEnd*h.DAY+1080,
  offerEnd:day0+(d.pickEnd-1)*h.DAY+1020,risky:(i+Math.floor(i/3)*2)%5!==1&&(i+Math.floor(i/3)*2)%5!==4,
  looked:g.inspected===i,taken:g.used===i};
}
function growthRentAt(t,slots,h){
 const today=Math.floor(t/h.DAY)*h.DAY;
 return [...slots.map(m=>today+m),today+h.DAY+slots[0]].find(x=>x>=t);
}
function growthRun(s,o,by,parts,h,source='cash'){
 const g=s.growth;
 if(!g||!o||!['rent','self','helper','crew'].includes(by)||!['basic','matched'].includes(parts)||!['cash','stock'].includes(source))return null;
 const prep=by==='self'?o.ownMins:by==='rent'?20:15;
 const start=by==='rent'?growthRentAt(s.t+prep,o.slot,h):s.t;
 const end=start+(by==='rent'?o.rentMins:by==='helper'?o.ownMins+40:by==='crew'?o.ownMins+25:o.ownMins);
 const bench=by==='rent'?o.partner:by==='helper'?6800:by==='crew'?growthCrew().CREW_BENCH:2600;
 const kit=source==='stock'?growthDepot().depotKit(s):null;
 const cost=(kit?0:o.kit)+(parts==='matched'?o.extra:0)+bench;
 let why='';
 if(source==='stock'&&!kit)why='沒有可領用的備件箱；已預付但未點收、雨損或到期不算。';
 else if(by!=='rent'&&growthBaylet().bayletLive(s))why='自己工位已暫讓，本案可借外部工位。';
 else if(by!=='rent'&&g.bay!=='open')why='需要已完工的自有工位。';
 else if(['helper','crew'].includes(by)&&g.done<2)why='先完成兩批，師傅才願接你的工。';
 else if(by==='crew'&&(!growthCrew().crewActive(s)||end>growthCrew().crewActive(s).end))why='需要有效協作且處理時間在本期內。';
 else if(by==='crew'&&growthCrew().crewClash(s,start,end))why='雅雯撞到 '+growthCrew().crewClash(s,start,end).label+'；可改自己、外借或取消未到班的攤位。';
 else if(end+GROW_CHECK>o.deadline)why='工位做完已來不及親自驗收。';
 else if(!h.dutyAllowed(s,prep))why='你現在需要休息或沒有足夠的親自處理時間。';
 else if(s.cash<cost)why='手頭現金不足，待收款不能先花。';
 return {by,parts,prep,start,end,bench,cost,why,kit,prepaid:kit?.unit??0,source};
}
function growthEventPlan(s){
 const g=s.growth;
 if(!g)return [];
 return s.agenda.filter(e=>e.k.startsWith('growth-')&&
  (e.k!=='growth-deadline'||g.job?.i===e.i)&&
  (e.k!=='growth-done'||g.job?.i===e.i)).sort((a,b)=>a.at-b.at);
}
function growthAlert(s,h,kind,body,unread=true){
 const g=s.growth;g.last={at:s.t,kind,body};
 h.say(s,body,kind==='失約'||kind==='試機不合'?'bad':kind==='確實收款'?'good':'news');
 if(unread){
  s.receipts.unshift({id:'growth:'+(++g.notice),kind:'growth',read:false,data:g.last});
  s.receipts=s.receipts.slice(0,24);
 }
}
function growthQueue(s,h,k,i,at){
 h.event(s,'growth:'+k+':'+i+':'+at,at,'growth-'+k,{i});
}
function growthPay(s,h,amount){
 if(!h.spend(s,amount))return false;
 s.growth.cost+=amount;return true;
}
function growthTime(s,h,mins){
 const t=s.t;h.advance(s,t+mins);h.duty(s,t,s.t);
}
function growthAction(s,k,v,h){
 if(!['wsGrowJoin','wsGrowBuild','wsGrowExit','wsGrowInspect','wsGrowAccept','wsGrowStart','wsGrowRework','wsGrowCheck'].includes(k))return null;
 if(s.week||v?.site!=='garage')return '在自由探索的志偉修車廠才能辦理。';
 const g=s.growth;
 if(k==='wsGrowJoin'){
  if(g||!growthEligible(s))return '完成首輪回顧且有履約紀錄後才可開通；同局只開一次。';
  s.growth=growthState(s);
  growthAlert(s,h,'登記完成','已開通工坊長期合作。每週一份報價；不買工位也能先接。',false);return '';
 }
 if(!g)return '先到工坊登記。';
 if(k==='wsGrowBuild'){
  if(g.bay!=='none'||s.due>0||!growthPay(s,h,GROW_BAY))return '須有足額現金、沒有逾期款且這局未買過工位。';
  g.bay='building';g.bayAt=s.t+2*h.DAY;
  growthQueue(s,h,'build',0,g.bayAt);
  growthAlert(s,h,'工位施工','已支出 '+growthFmt(GROW_BAY)+'，兩天後才完工；施工中仍可用協力工位。',false);return '';
 }
 if(k==='wsGrowExit'){
  if(growthBaylet().bayletLive(s))return '暫讓期間不能掛售；先點清交回。';
  if(growthCap().capLive(s))return '先結束保留檔期，才能賣掉已承諾的工位。';
  if(g.bay!=='open'||g.job)return '先完成或結束手上的案子，才能安排工位交割。';
  g.bay='selling';g.bayAt=s.t+2*h.DAY;
  growthQueue(s,h,'sold',0,g.bayAt);
  growthAlert(s,h,'安排交割','兩天後才收 '+growthFmt(GROW_EXIT)+'。期間維護照算，原應收款照原日期。',false);return '';
 }
 const o=growthOffer(s,h);
 if(k==='wsGrowInspect'){
  if(g.job||o.looked||o.taken||s.t+GROW_INSPECT>=o.offerEnd||!h.dutyAllowed(s,GROW_INSPECT))return '這輪已看過、已截止、手上仍有舊案，或要先休息。';
  growthTime(s,h,GROW_INSPECT);g.inspected=o.i;
  growthAlert(s,h,'看過現場',o.risky?o.high:o.low,false);return '';
 }
 if(k==='wsGrowAccept'){
  if(g.job||o.taken||s.t>=o.offerEnd||v.i!==o.i)return '該報價已過期、已接，或手上仍有案子。';
  g.used=o.i;g.job={...o,status:'signed',spent:0,supervise:null};
  growthQueue(s,h,'deadline',o.i,o.deadline);
  growthAlert(s,h,'合作已簽','簽了 '+o.name+'，尚無收入。過手動驗收才開始算帳期。',false);return '';
 }
 const j=g.job;
 if(!j||j.i!==v.i||s.t>=j.deadline)return '這筆合作已結束或不是手上的合約。';
 if(k==='wsGrowStart'){
  if(j.status!=='signed')return '這批已備料，不能重買、換工位或多領一份款。';
  const r=growthRun(s,j,v.by,v.parts,h,v.source??'cash');
  if(!r||r.why||!growthPay(s,h,r.cost))return r?.why||'未排到工位。';
  if(r.by==='crew')growthCrew().crewBookBench(s,r.start,r.end);
  if(r.kit)growthDepot().depotUse(s,r.kit);
  j.status='working';j.spent+=r.cost+r.prepaid;j.run={...r,kit:null};j.ends=r.end;j.supervise=r.by;
  growthQueue(s,h,'done',j.i,r.end);
  growthAlert(s,h,'已備料排工','現付 '+growthFmt(r.cost)+(r.prepaid?'，用掉已購的備件箱 '+growthFmt(r.prepaid)+'（不再扣款）':'')+'，完工還必須回來驗收。',false);
  growthTime(s,h,r.prep);return '';
 }
 if(k==='wsGrowRework'){
  const extra=j.extra+5000,mins=95;
  if(j.status!=='rework'||s.t+mins+GROW_CHECK>j.deadline||!h.dutyAllowed(s,mins)||!growthPay(s,h,extra))return '重作需要現金、95 分鐘和驗收的 45 分鐘；超過截止不能救。';
  j.status='ready';j.fixed=true;j.spent+=extra;g.rework++;
  growthTime(s,h,mins);growthAlert(s,h,'重作完成','補料現付 '+growthFmt(extra)+'，還要再親自試機。',false);return '';
 }
 if(j.windowOpen!=null&&s.t<j.windowOpen)return '客戶尚未到場，請在約定窗口本人驗收。';
 if(j.status!=='ready'||s.t+GROW_CHECK>j.deadline||!h.dutyAllowed(s,GROW_CHECK))return '要先完工，並在截止前留下 45 分鐘親自驗收。';
 // At exact deadline the player already started a valid 45-minute check; the
 // deadline event must let it resolve, including a failed attempt right at cutoff.
 j.status='checking';growthTime(s,h,GROW_CHECK);
 if(j.risky&&j.run.parts==='basic'&&!j.fixed){
  if(s.t>=j.deadline){growthMiss(s,h,j,'試機失敗且沒有留下重作時間。');return '';}
  j.status='rework';growthAlert(s,h,'試機不合','標準件通不過試機；現場重作多付 '+growthFmt(j.extra+5000)+'，還要再驗一次。已付原料及工費不退。');return '';
 }
 const payAt=s.t+j.lag*h.DAY;
 g.ar[j.i]={at:payAt,gross:j.gross,name:j.name,spent:j.spent,by:j.supervise};
 g.job=null;g.done++;g.by[j.supervise]++;
 s.agenda=s.agenda.filter(e=>!(e.k==='growth-deadline'&&e.i===j.i));
 growthQueue(s,h,'pay',j.i,payAt);
 if(j.capSerial===growthCap().capCurrent(s)?.serial&&j.capSerial!=null)growthCap().capOutcome(s,j.i,true,h);
 growthAlert(s,h,'驗收完成',j.name+'驗收完成，待收 '+growthFmt(j.gross)+'。這筆不在現在的錢包。');
 return '';
}
function growthMiss(s,h,j,reason){
 const g=s.growth;
 g.job=null;g.missed++;s.agenda=s.agenda.filter(e=>!(e.i===j.i&&['growth-done','growth-deadline'].includes(e.k)));
 if(j.capSerial===growthCap().capCurrent(s)?.serial&&j.capSerial!=null)growthCap().capOutcome(s,j.i,false,h);
 growthAlert(s,h,'失約',j.name+'：'+reason+'沒有入帳，已付 '+growthFmt(j.spent)+' 不退；後續報價每次失約少 1,400，最多少 4,200。');
}
function growthEvent(s,e,h){
 if(!e.k.startsWith('growth-'))return false;
 const g=s.growth;if(!g)return true;
 const j=g.job,x=e.i;
 if(e.k==='growth-build'&&g.bay==='building'&&g.bayAt===s.t){
  g.bay='open';g.bayAt=null;
  growthQueue(s,h,'hold',0,s.t+h.WEEK);
  growthAlert(s,h,'工位完工','自家工位可用。第一筆固定維護 '+growthFmt(GROW_HOLD)+' 一週後到期；沒接案也要付。');
 }else if(e.k==='growth-hold'&&['open','selling'].includes(g.bay)){
  if(growthBaylet().bayletHold(s,s.t)){
   s.baylet.covered+=GROW_HOLD;growthQueue(s,h,'hold',0,s.t+h.WEEK);
   h.say(s,'自有工位本週維護由讓位方負擔 '+growthFmt(GROW_HOLD)+'；沒有從你的現金扣。','news');
   return true;
  }
  const paid=h.settle(s,GROW_HOLD),gap=GROW_HOLD-paid;
  g.cost+=paid;g.unpaid+=gap;growthQueue(s,h,'hold',0,s.t+h.WEEK);
  growthAlert(s,h,gap?'維護不足':'週維護','工位維護 '+growthFmt(GROW_HOLD)+'，實付 '+growthFmt(paid)+(gap?'，未付 '+growthFmt(gap)+'。':'。'),!!gap);
 }else if(e.k==='growth-sold'&&g.bay==='selling'&&g.bayAt===s.t){
  g.bay='sold';g.bayAt=null;h.income(s,GROW_EXIT);g.paid+=GROW_EXIT;
  s.agenda=s.agenda.filter(e=>e.k!=='growth-hold');
  growthAlert(s,h,'工位交割','工位確實收回 '+growthFmt(GROW_EXIT)+'，後續維護停止。原客戶應收照舊。');
 }else if(e.k==='growth-deadline'&&j?.i===x&&j.status!=='checking'){
  growthMiss(s,h,j,'超過親自驗收期限。');
 }else if(e.k==='growth-done'&&j?.i===x&&j.status==='working'){
  j.status='ready';
  if(j.supervise==='crew')growthCrew().crewBenchDone(s);
  growthAlert(s,h,'可以驗收',j.name+'已完工，回修車廠親自試機才會結算帳期。');
 }else if(e.k==='growth-pay'&&g.ar[x]?.at===e.at){
  const o=g.ar[x];delete g.ar[x];h.income(s,o.gross);g.paid+=o.gross;
  growthAlert(s,h,'確實收款',o.name+'實收 '+growthFmt(o.gross)+'，扣本案已付 '+growthFmt(o.spent)+'，本案淨額 '+growthFmt(o.gross-o.spent)+'，未扣工位資本與固定維護。');
 }
 return true;
}
if(typeof module!=='undefined')module.exports={GROW_BAY,GROW_HOLD,GROW_EXIT,GROW_INSPECT,GROW_CHECK,GROW_CLIENTS,growthEligible,growthOffer,growthRun,growthEventPlan,growthAction,growthEvent};
