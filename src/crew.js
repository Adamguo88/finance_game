'use strict';

// Optional, fixed-term help. Reservations are promises of *time*, not sales or
// purchases. One named person cannot cover a stall and a workbench together.
const CREW_NAME='張雅雯',CREW_BASE=3900,CREW_BENCH=3500,CREW_GAP=60;
const CREW_FEE={am:1150,noon:700,dinner:1050,pm:1450};
const crewMoney=n=>n.toLocaleString('zh-TW');
const crewActive=s=>s.crew?.state==='active'&&s.t<s.crew.end?s.crew:null;
const crewCanSign=s=>!s.week&&!crewActive(s)&&(s.shop.leased||s.growth?.bay==='open');
const crewOverlap=(a,b)=>a.start<b.end+CREW_GAP&&b.start<a.end+CREW_GAP;
const crewRows=s=>Object.values(crewActive(s)?.slots??{}).sort((a,b)=>a.start-b.start);
function crewClash(s,start,end){
 const c=crewActive(s);
 if(!c)return null;
 const work={start,end};
 if(c.busy&&end>c.busy.start-CREW_GAP&&start<c.busy.end+CREW_GAP)return c.busy;
 if(c.recoverUntil>start)return {label:'上一班後的休息與轉場',end:c.recoverUntil};
 return crewRows(s).find(x=>crewOverlap(work,x))??null;
}
function crewSlots(s,h){
 const c=crewActive(s);
 if(!c||!s.shop.leased)return [];
 const d=Math.floor(s.t/h.DAY);
 return Object.keys(CREW_FEE).map(m=>{
  const mode=h.modes[m],prep=mode.prep;
  const cycle=d+Number(s.t>=d*h.DAY+mode.start-prep||s.shifts[m]===d);
  const start=cycle*h.DAY+mode.start-prep,end=cycle*h.DAY+mode.end,fee=CREW_FEE[m],id=m+':'+cycle;
  const first=cycle*h.DAY+mode.start;
  const qty=s.stock.reduce((n,x)=>n+(x.m===m&&x.exp>first&&!x.season?x.n:0),0);
  const x={m,cycle,start,end,first,fee,id,qty,label:mode.name+'攤'},existing=c.slots[id];
  if(existing)return {...existing,qty,existing:true};
  const clash=crewClash(s,start,end);
  const reason=end>c.end?'這班會超過本期結束。':s.shop.damage?'攤位待修。':clash?'撞到 '+clash.label+'（含轉場休息）。':crewRows(s).length>=2?'最多先排兩班，等一班開始後再約。':'';
  return {...x,reason};
 });
}
function crewNotice(s,h,title,detail,target='shop',market){
 const c=s.crew,at=s.t;
 c.last={at,title,detail,target,market};
 s.receipts.unshift({id:'crew:'+c.id+':'+(++c.notice),kind:'crew',read:false,data:c.last});
 s.receipts=s.receipts.slice(0,24);h.say(s,detail,title.includes('未開')?'bad':'news');
}
function crewAction(s,k,v,h){
 if(!['crewSign','crewBook','crewCancel'].includes(k))return null;
 if(s.week||!v||!['shop','garage'].includes(v.site)||k!=='crewSign'&&v.site!=='shop')return '到店內安排這位協作夥伴。';
 const c=crewActive(s);
 if(k==='crewSign'){
  if(!crewCanSign(s)||!h.spend(s,CREW_BASE))return '須有可用攤位或工位，且本期未簽、現金能付保留費。';
  const id=(s.crew?.id??0)+1,end=s.t+h.WEEK;
  s.crew={id,state:'active',end,slots:{},busy:null,recoverUntil:s.t,started:0,missed:0,sold:0,cogs:0,sales:0,fees:CREW_BASE,bench:0,notice:0,last:null};
  h.event(s,'crew:end:'+id,end,'crew-end',{term:id});
  crewNotice(s,h,'協作本期開始','已付 '+crewMoney(CREW_BASE)+' 保留費。七天內自行排班，不會自動續約。',v.site);
  return '';
 }
 if(!c)return '沒有進行中的協作。';
 if(k==='crewCancel'){
  const x=c.slots[v.id];if(!x||x.start<=s.t)return '該班已開始或未預約。';
  delete c.slots[x.id];s.agenda=s.agenda.filter(e=>!(['crew-start','crew-remind'].includes(e.k)&&e.term===c.id&&e.slot===x.id));
  crewNotice(s,h,'代班已取消',x.label+'已取消，未扣班費，保留費不退。');
  return '';
 }
 const x=crewSlots(s,h).find(z=>z.id===v.id);
 if(!x||x.existing||x.reason)return x?.reason||'這班已預約或時間改了。';
 c.slots[x.id]=x;
 h.event(s,'crew:shift:'+c.id+':'+x.id,x.start,'crew-start',{term:c.id,slot:x.id});
 const reminder=x.start-120;
 if(reminder>s.t)h.event(s,'crew:remind:'+c.id+':'+x.id,reminder,'crew-remind',{term:c.id,slot:x.id});
 else crewRemind(s,x,h);
 h.say(s,'已預約 '+x.label+'；若到班能營業才扣 '+crewMoney(x.fee)+'，食材須你安排。');
 return '';
}
function crewBookBench(s,start,end){
 const c=crewActive(s);
 c.busy={label:'工坊整備',start,end,kind:'bench'};c.bench++;c.fees+=CREW_BENCH;
}
function crewBenchDone(s){
 const c=crewActive(s);
 if(c?.busy?.kind==='bench'&&c.busy.end<=s.t){c.busy=null;c.recoverUntil=s.t+CREW_GAP;}
}
function crewReleaseSlots(s,h){
 const c=crewActive(s);
 if(!c||!Object.keys(c.slots).length)return;
 c.slots={};s.agenda=s.agenda.filter(e=>!['crew-start','crew-remind'].includes(e.k)||e.term!==c.id);
 crewNotice(s,h,'退租取消排班','退租已取消未開始的代班，未扣班費。協作期限與已付保留費不變。');
}
function crewShopDone(s,open,h){
 const c=crewActive(s)??s.crew;
 if(!c||open.coveredBy!=='crew'||open.crewTerm!==c.id)return;
 c.sold+=open.sold;c.cogs+=open.cogs;c.sales+=open.total;
 c.busy=null;c.recoverUntil=s.t+CREW_GAP;
}
const crewUsable=(s,x)=>s.stock.filter(b=>b.m===x.m&&b.n>0&&b.exp>x.first);
function crewRemind(s,x,h){
 if(s.shop.damage)crewNotice(s,h,x.label+'即將到班','攤位仍待修。若到班時不能營業，不扣本班班費。');
 else if(!crewUsable(s,x).length)crewNotice(s,h,x.label+'快到班，還沒備貨','開門時還沒有能用的貨。帶路不會進貨或扣錢。','market',x.m);
}
function crewEvent(s,e,h){
 const c=s.crew;
 if(!c||e.term!==c.id||c.state!=='active')return;
 if(e.k==='crew-end'){
  c.state='ended';c.slots={};c.busy=null;
  crewNotice(s,h,'協作已到期','本期結束，沒有續約或扣新一筆費用。代過 '+c.started+' 班、工坊 '+c.bench+' 案。');
  return;
 }
 const x=c.slots[e.slot];if(!x)return;
 if(e.k==='crew-remind'){crewRemind(s,x,h);return;}
 if(x.start!==s.t)return;
 delete c.slots[x.id];
 const clash=crewClash(s,x.start,x.end);
 const stock=h.qty(s,x.m);
 const valid=crewUsable(s,x).length>0;
 const fail=clash?'人手仍在 '+clash.label+'。':s.shop.damage?'攤位仍待修。':!valid?'開門時沒有可用存貨。':h.openCrew(s,x.m,x.fee,c.id);
 if(fail){
  c.missed++;
  crewNotice(s,h,x.label+'未開',fail+' 這班未扣 '+crewMoney(x.fee)+'，保留費不退。',!valid&&s.shop.leased&&!s.shop.damage?'market':'shop',!valid?x.m:null);
 }else{
  c.started++;c.fees+=x.fee;c.busy={label:x.label,start:x.start,end:x.end,kind:'stall'};
  crewNotice(s,h,x.label+'已交班',CREW_NAME+'已到班，已付 '+crewMoney(x.fee)+'。冰櫃有 '+stock+' 份；售出前不是收入。');
 }
}
if(typeof module!=='undefined')module.exports={CREW_NAME,CREW_BASE,CREW_BENCH,CREW_FEE,crewActive,crewCanSign,crewRows,crewClash,crewSlots,crewAction,crewShopDone,crewReleaseSlots,crewBookBench,crewBenchDone,crewEvent};
