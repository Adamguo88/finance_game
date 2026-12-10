'use strict';

const MGR_RESERVE=25000;
const MGR_PLANS={
 self:{label:'三週全自營',max:0,fee:0},
 lean:{label:'小額授權',max:32500,fee:4600},
 wide:{label:'較寬授權',max:49000,fee:7600}
};
const MGR_ROWS=[
 {name:'林佳玲｜洗衣店三台滾筒',kit:19000,lag:2,gross:64400,dialog:'佳玲只要兩間店輪流停機，規格已核對。可以由店長按清單整備並送交，價錢不是唯一的考量。'},
 {name:'許雅婷｜公寓備用泵',kit:33200,lag:5,gross:78600,dialog:'管委會一週只審一次帳。多 5,200 是證明和指定件，不簽也不缺信用；接了就得等較長帳期。'},
 {name:'陳建宏｜車行舉升台',kit:22800,lag:3,gross:71200,owner:true,dialog:'建宏：「我可以讓你的人備好，但我只接受你本人在場簽字。我還有一批車在門口等，錯過就換別家。」'}
];
const MGR_COMMUNITY={name:'許雅婷｜急件備用泵',kit:33400,lag:1,gross:80200,owner:true,cutDays:2,cutClock:270,dialog:'雅婷：「我另有緊急維護預算，驗收隔天就能撥款。可你要在這週第 3 天 09:30 前本人簽字，不然住戶臨時供水就要延誤。」'};
const mgrCommunity=s=>typeof module!=='undefined'&&module.exports?require('./coop.js').coopCommunity(s):coopCommunity(s);
function mgrRows(community){return community?[MGR_ROWS[0],MGR_COMMUNITY,MGR_ROWS[2]]:MGR_ROWS;}
const MGR_SETUP=6400,MGR_SELF=2600,MGR_PREP=160,MGR_WITNESS=45;
const mgrLegacy=()=>typeof module!=='undefined'&&module.exports?require('./capacity.js'):{capLive};
const mgrFmt=x=>x.toLocaleString('zh-TW');
const mgrTime=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
function mgrLock(s){return s.manager?.state==='active';}
function mgrRunning(s){const x=s.manager;return mgrLock(s)&&s.t>=x.start&&s.t<x.end;}
function mgrCanOffer(s){return !s.week&&s.growth?.bay==='open'&&s.growth.done>=3;}
function mgrCanSign(s){const held=typeof module!=='undefined'&&module.exports?require('./baylet.js').bayletLive(s):bayletLive(s);return !held&&mgrCanOffer(s)&&!mgrLock(s)&&!s.growth.job&&!s.due&&!mgrLegacy().capLive(s);}
function mgrDeadline(s){const j=s.manager?.current;return mgrLock(s)&&j&&(['approval','self','ready'].includes(j.phase)||j.phase==='making'&&j.owner)?j.due:null;}
function mgrPay(s,m,h,n){
 if(!h.spend(s,n))return false;
 m.cashOut+=n;s.growth.cost+=n;return true;
}
function mgrNotice(s,h,title,detail,kind='news'){
 const m=s.manager;
 m.last={title,detail,at:s.t};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'manager:'+(m.note=(m.note??0)+1),kind:'manager',read:false,data:m.last});
 s.receipts=s.receipts.slice(0,24);
}
function mgrQueue(s,h,key,t,m,extra={}){h.event(s,'manager:'+m.id+':'+key+':'+t,t,'manager-'+key,{round:m.id,...extra});}
function mgrStamp(j){return j.round+':'+j.i;}
function mgrEarned(s,h,m,j,how){
 const x=mgrStamp(j),at=s.t+j.lag*h.DAY;
 j.phase='receivable';j.at=at;m.done++;s.growth.done++;m.sales[x]={at,gross:j.gross,name:j.name};
 mgrQueue(s,h,'pay',at,m,{sale:x});
 mgrNotice(s,h,'工坊驗收完成',j.name+'由'+how+'完成。'+mgrTime(at,h.DAY)+' 才收 '+mgrFmt(j.gross)+'；此刻不能花。','good');
}
function mgrUpcomingWitness(s,h){
 const m=s.manager;
 if(!mgrLock(s)||(m.current&&m.current.i>=2))return null;
 if(m.community&&(!m.current||m.current.i<1))return m.start+h.WEEK+MGR_COMMUNITY.cutDays*h.DAY+MGR_COMMUNITY.cutClock;
 return m.start+2*h.WEEK+4*h.DAY+420;
}
function mgrCanSelf(s,j,h){
 return j&&['approval','self'].includes(j.phase)&&s.t+MGR_PREP+MGR_WITNESS<=j.due&&s.cash>=j.kit+MGR_SELF&&h.dutyAllowed(s,MGR_PREP);
}
function mgrAction(s,key,v,h){
 if(!['mgrSign','mgrMake','mgrCheck','mgrDecline','mgrExit'].includes(key))return null;
 if(s.week||v?.site!=='garage')return '請在自由探索的工坊親自設定。';
 const m=s.manager;
 if(key==='mgrSign'){
  if(!mgrCanSign(s)||!Object.hasOwn(MGR_PLANS,v.plan))return '須自有工位、至少三次驗收、沒有未付且不占既有檔期。';
  if(v.community&&!mgrCommunity(s))return '要先完成公所的社區合作，才可選這個版型。';
  const id=(m?.id??0)+1,start=s.growth.origin+(Math.floor((s.t-s.growth.origin)/h.WEEK)+1)*h.WEEK;
  const n=s.manager={id,plan:v.plan,community:!!v.community,start,end:start+3*h.WEEK,state:'active',current:null,results:[],sales:m?.sales??{},note:m?.note??0,done:0,missed:0,skips:0,cashOut:0,cashIn:0,npc:0,decisions:1,previous:m?.previous??0};
  for(let i=0;i<3;i++)mgrQueue(s,h,'start',start+i*h.WEEK,n,{i});
  mgrQueue(s,h,'end',n.end,n);
  mgrNotice(s,h,'已排三週店長試營','到 '+mgrTime(start,h.DAY)+' 才開始。今天不扣錢；可完成眼前工作，到試營開始才換掉普通週報價。');return '';
 }
 if(!mgrLock(s)||v.id!==m.id)return '授權已經結束，請重看目前一輪。';
 const j=m.current;
 if(key==='mgrExit'){
  if(j&&['making','ready','checking'].includes(j.phase))return '已承諾的整備先驗收或按原限期結束；不追回已付，也不抹掉應收。';
  if(j&&['approval','self'].includes(j.phase)){j.phase='skipped';m.skips++;}
  m.decisions++;m.state='closed';
  mgrNotice(s,h,'結束試營','之後不再由店長出費用；本週試營已開始就不再發第二張，下一週恢復原一般合作。已排款照樣會到帳。');return '';
 }
 if(!j||v.i!==j.i)return '不是現在這一週，請刷新授權簿。';
 if(key==='mgrDecline'){
  if(!['approval','self'].includes(j.phase))return '手上的工作已開始，不能當作沒有接過。';
  j.phase='skipped';m.skips++;m.decisions++;
  mgrNotice(s,h,'這週不接','這張沒有扣料、也不會入帳；下週仍按原授權。');return '';
 }
 if(key==='mgrMake'){
  if(!mgrCanSelf(s,j,h)||!mgrPay(s,m,h,j.kit+MGR_SELF))return '需付自營成本，並留足準備、驗收時間；現有現金才可用。';
  j.cost=j.kit+MGR_SELF;j.phase='making';j.by='self';m.decisions++;
  const t=s.t;j.finish=s.t+MGR_PREP;
  mgrQueue(s,h,'ready',j.finish,m,{i:j.i});
  h.advance(s,j.finish);h.duty(s,t,s.t);
  return '';
 }
 if(key==='mgrCheck'){
  if(j.phase!=='ready'||s.t+MGR_WITNESS>j.due||!h.dutyAllowed(s,MGR_WITNESS))return '需在截止前本人留 45 分鐘完成。';
  j.phase='checking';m.decisions++;
  const t=s.t;h.advance(s,s.t+MGR_WITNESS);h.duty(s,t,s.t);
  mgrEarned(s,h,m,j,'你本人');return '';
 }
}
function mgrEvent(s,e,h){
 const m=s.manager;
 if(!m)return;
 if(e.k==='manager-pay'){
  const p=m.sales[e.sale];
  if(p?.at!==e.at)return;
  delete m.sales[e.sale];h.income(s,p.gross);s.growth.paid+=p.gross;
  if(e.round===m.id)m.cashIn+=p.gross;else m.previous+=p.gross;
  mgrNotice(s,h,'店長簿的實收',p.name+' 實收 '+mgrFmt(p.gross)+'，現在才進錢包。','good');return;
 }
 if(e.round!==m.id||m.state!=='active')return;
 if(e.k==='manager-end'){
  m.state='closed';mgrNotice(s,h,'三週試營結算','完成 '+m.done+'、不接 '+m.skips+'、失約 '+m.missed+'。已付 '+mgrFmt(m.cashOut)+'，已入袋 '+mgrFmt(m.cashIn)+'，舊應收照原日。'+(m.done===3?' 方淑芬留了一個下次合作的窗口，可到店長簿看。':''));return;
 }
 const old=m.current;
 if(e.k==='manager-start'){
  const i=e.i,p=mgrRows(m.community)[i],plan=MGR_PLANS[m.plan];
  // Reserve the ordinary offer exactly once, even if this week's member
  // declines or cancels. The old workshop offer returns on the next period.
  s.growth.used=Math.floor((s.t-s.growth.origin)/h.WEEK);
  const j=m.current={...p,round:m.id,i,due:s.t+(p.cutDays??4)*h.DAY+(p.cutClock??420),phase:'self',cost:0};
  m.results.push(j);
  mgrQueue(s,h,'due',j.due,m,{i});
  if(m.plan==='self'){
   mgrNotice(s,h,'本週全自營',j.name+'。先自己備料施工，再安排本人驗收。');
   return;
  }
  const cost=p.kit+MGR_SETUP+plan.fee;
  j.quote=cost;
  const over=cost>plan.max,pocket=s.cash-cost<MGR_RESERVE;
  if(over||pocket||s.due||s.growth.job){
   j.phase='approval';
   const why=over?'成本超過本週授權上限':pocket?'支付後會低於 '+mgrFmt(MGR_RESERVE)+' 安全金':s.due?'目前有未付帳單':'原工單仍占用工位';
   j.why=why;
   mgrNotice(s,h,'店長暫不付款',j.name+'，'+why+'。沒有扣款；可親自接、或保留現金。','bill');
   return;
  }
  if(!mgrPay(s,m,h,cost))return;
  j.cost=cost;j.by='manager';j.phase='making';j.finish=s.t+h.DAY+240;m.npc++;
  mgrQueue(s,h,'ready',j.finish,m,{i});
  mgrNotice(s,h,'店長按上限開工',j.name+'已付 '+mgrFmt(cost)+(p.owner?'；會通知你本人最後驗收。':'。她會按時處理驗收；入帳前不可花。'),'bill');return;
 }
 if(!old||old.i!==e.i)return;
 if(e.k==='manager-ready'&&old.phase==='making'){
  if(old.by==='manager'&&!old.owner)mgrEarned(s,h,m,old,'店長');
  else{
   old.phase='ready';
   mgrNotice(s,h,'須本人驗收',old.name+'已備好；到 '+mgrTime(old.due,h.DAY)+' 前留 45 分鐘；未驗收不收款。');
  }
 }else if(e.k==='manager-due'){
  if(['making','ready'].includes(old.phase)){
   old.phase='missed';m.missed++;s.growth.missed++;
   mgrNotice(s,h,'忘了驗收，這批不付款',old.name+'已付 '+mgrFmt(old.cost)+' 不退。沒有自動借款或加扣。','bad');
  }else if(['approval','self'].includes(old.phase)){
   old.phase='skipped';m.skips++;
   mgrNotice(s,h,'未承諾的工作已作廢',old.name+'沒扣料，也沒有收入。');
  }
 }
}
if(typeof module!=='undefined')module.exports={MGR_PLANS,MGR_ROWS,MGR_COMMUNITY,mgrRows,MGR_RESERVE,MGR_SETUP,MGR_SELF,MGR_PREP,MGR_WITNESS,mgrLock,mgrRunning,mgrCanOffer,mgrCanSign,mgrDeadline,mgrUpcomingWitness,mgrCanSelf,mgrAction,mgrEvent};
