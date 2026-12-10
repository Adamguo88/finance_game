'use strict';
const BAYLET_FEE=6000,BAYLET_PREP=45,BAYLET_CHECK=60,BAYLET_LATE=4800;
const BAYLET_TERMS={
 early:{label:'現在先收｜讓 21 天',days:21,gross:24000,first:true,npc:'曾正彥包下整三週整理二手冷櫃。今天一次付清，你不能臨時把他趕走。'},
 later:{label:'較快收回｜讓 14 天',days:14,gross:30000,first:false,npc:'曾正彥有另一間分店可接手，兩週就還。你點清設備時才收全額；他不接受先拿貨款。'}
};
const bayletNum=n=>n.toLocaleString('zh-TW');
const bayletTime=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const bayletLive=s=>['occupied','return','checking'].includes(s.baylet?.state);
function bayletHold(s,t,preview=false){
 const x=s.baylet;
 return bayletLive(s)&&t>=x.start&&t<(preview?x.due+BAYLET_CHECK:x.cut);
}
function bayletCan(s){
 return !s.week&&s.growth?.bay==='open'&&s.growth.done>=3&&s.shop.leased&&
  Object.values(s.lots).some(p=>p.stage==='ready'&&p.tenant&&p.lease&&(p.lease.mode==='agent'||p.lease.careDone));
}
function bayletReason(s){
 if(!bayletCan(s))return '已有可營運的攤、實際租出一間房，以及已驗收三案的自有第二工位才會收到。';
 if(bayletLive(s))return '工位已有人使用。';
 if(s.t<(s.baylet?.again??0))return '上一段退場後要隔 42 天，並且再親自履約一次，不能一直空等收這筆。';
 if(s.growth.done<=(s.baylet?.baseDone??-1))return '要再驗收至少一件原委託，對方才會續談。';
 if(s.due||s.growth.job||s.manager?.state==='active'||s.capacity?.term?.state==='active')return '須先處理未付或手上的工位約；原應收不影響。';
 return '';
}
function bayletNote(s,h,title,detail,kind='news'){
 const x=s.baylet;
 x.note=(x.note??0)+1;x.last={title,detail,at:s.t};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'baylet:'+x.note,kind:'baylet',read:false,data:x.last});
 s.receipts=s.receipts.slice(0,24);
}
function bayletFinish(s,h,late){
 const x=s.baylet,spec=BAYLET_TERMS[x.plan];
 x.state='closed';x.closed=s.t;x.again=s.t+42*h.DAY;x.late=late;
 s.agenda=s.agenda.filter(e=>!e.k.startsWith('baylet-')||e.n!==x.n);
 if(!spec.first){
  const n=spec.gross-(late?BAYLET_LATE:0);
  h.income(s,n);x.received=n;s.growth.paid+=n;
 }else if(late){
  const paid=h.settle(s,BAYLET_LATE);s.growth.cost+=paid;s.growth.unpaid+=BAYLET_LATE-paid;
  x.fees+=paid;x.unpaid=BAYLET_LATE-paid;
 }
 const detail=late?'錯過本人點交，由公所還工位。'+(spec.first?'整理費 '+bayletNum(BAYLET_LATE)+'，實付 '+bayletNum(x.fees-BAYLET_FEE)+(x.unpaid?'、未付 '+bayletNum(x.unpaid):'')+'。':'整理費從應收扣，實入 '+bayletNum(x.received)+'。'):
  (spec.first?'先收的租用費不會再進帳。':'實收 '+bayletNum(x.received)+'，現在才可花。');
 bayletNote(s,h,late?'工位代交回':'工位親自點交',detail+' 今日起可再次用自己的工位，原租屋與攤位無轉移。',late?'bill':'good');
}
function bayletAction(s,k,v,h){
 if(!['bayletSign','bayletBack'].includes(k))return null;
 if(v?.site!=='garage'||s.week)return '請本人在自由探索的工坊辦。';
 if(k==='bayletSign'){
  if(!Object.hasOwn(BAYLET_TERMS,v.plan))return '選擇一個實際讓位方案。';
  const why=bayletReason(s);if(why)return why;
  if(!h.dutyAllowed(s,BAYLET_PREP)||!h.spend(s,BAYLET_FEE))return '要留本人 45 分鐘，另需現付 6,000。';
  const spec=BAYLET_TERMS[v.plan],t=s.t,start=t+BAYLET_PREP,n=(s.baylet?.n??0)+1;
  const x=s.baylet={n,plan:v.plan,state:'occupied',start,due:start+spec.days*h.DAY,cut:start+(spec.days+2)*h.DAY,
   fees:BAYLET_FEE,received:0,covered:0,baseDone:s.growth.done,note:s.baylet?.note??0};
  s.growth.cost+=BAYLET_FEE;
  h.event(s,'baylet:due:'+n,x.due,'baylet-due',{n});
  h.event(s,'baylet:cut:'+n,x.cut,'baylet-cut',{n});
  h.advance(s,start);h.duty(s,t,s.t);
  if(spec.first){h.income(s,spec.gross);s.growth.paid+=spec.gross;x.received=spec.gross;}
  bayletNote(s,h,'第二工位已暫讓',spec.label+'。已付整理 '+bayletNum(BAYLET_FEE)+'。'+(spec.first?'實收 '+bayletNum(spec.gross)+'，是暫讓費不是借款。':'尚未收款；交回後才計。')+' 到 '+bayletTime(x.due,h.DAY)+' 起可親自點交。','bill');
  return '';
 }
 const x=s.baylet;
 if(x?.n!==v.n||x.state!=='return'||s.t+BAYLET_CHECK>x.cut||!h.dutyAllowed(s,BAYLET_CHECK))return '須在交回窗口本人留一小時。';
 const t=s.t;x.state='checking';
 h.advance(s,t+BAYLET_CHECK);h.duty(s,t,s.t);
 bayletFinish(s,h,false);return '';
}
function bayletEvent(s,e,h){
 const x=s.baylet;if(x?.n!==e.n)return;
 if(e.k==='baylet-due'&&x.state==='occupied'){
  x.state='return';bayletNote(s,h,'工位可以點交','到 '+bayletTime(x.cut,h.DAY)+' 前留一小時本人辦；超時代交，要付 '+bayletNum(BAYLET_LATE)+'。');
 }else if(e.k==='baylet-cut'&&['occupied','return'].includes(x.state))bayletFinish(s,h,true);
}
if(typeof module!=='undefined')module.exports={BAYLET_TERMS,BAYLET_FEE,BAYLET_PREP,BAYLET_CHECK,BAYLET_LATE,bayletLive,bayletHold,bayletCan,bayletReason,bayletAction,bayletEvent};
