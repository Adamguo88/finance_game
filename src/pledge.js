'use strict';

// A signature reserves a deadline, not the player's time. Witnessed handover
// always uses real game time and can't be bought from a helper.
const PLEDGE_MINS=45,PLEDGE_TALK=25,PLEDGE_DISCOUNT=6000,PLEDGE_PERIOD=5;
const PLEDGE_CLIENTS={
 neighbor:{name:'許雅婷｜公寓更新',short:'公寓',cost:11000,gross:35000,lag:1,
  pitch:'電梯前的住戶公告已貼好。你若接下，她要親自看到你試機並簽收；配合得好，下輪還願意幫你挪時段。'},
 fleet:{name:'陳建宏｜車行急件',short:'車行',cost:26000,gross:61000,lag:5,
  pitch:'買方只在鎮上停留一小時，不能請師傅代簽。單價高，但會計要等文件寄回才付款。'}
};
const pledgeN=n=>n.toLocaleString('zh-TW');
const pledgeEligible=s=>!s.week&&!!s.growth&&s.growth.done>=2;
function pledgeView(s,h){
 const p=s.pledge;
 if(!p)return null;
 const period=h.WEEK*PLEDGE_PERIOD,i=Math.floor((s.t-p.epoch)/period);
 const start=p.epoch+period*i,day0=Math.floor(start/h.DAY)*h.DAY;
 const hand=day0+(i%2?3:2)*h.DAY+(i%2?840:900);
 return {p,i,signBy:day0+1*h.DAY+1020,hand,early:hand-90,window:60,duration:PLEDGE_MINS,
  next:start+period,canMove:i%2===0,terms:i%2?'整修期：兩場都從下午兩點開始，社區施工到見證前，這輪沒有提前場。':'旺季：兩場見證人都只在下午三點到四點。',
  jobs:Object.entries(PLEDGE_CLIENTS).map(([id,d])=>{
   const looked=p.asked===i,early=id==='neighbor'&&p.retimed===i,
    at=early?hand-90:hand,deadline=at+60;
   const promo=i%2?(id==='fleet'?4400:1800):0;
   const loss=Math.min(p.bad[id]*2400,7200);
   const ref=p.pattern?.i===i&&p.pattern.jobs[id];
   return {id,...d,i,at,deadline,looked,early,
    cost:d.cost+(i%2&&id==='fleet'?3200:0),gross:d.gross+promo-loss-(early?PLEDGE_DISCOUNT:0),loss,
    lag:d.lag+(i%2&&id==='fleet'?1:0),...(ref||{}),status:ref?.status||(s.t>=day0+h.DAY+1020?'expired':'offer')};
  })};
}
function pledgeTimes(s,h){
 const v=pledgeView(s,h);
 if(!v||v.p.pattern?.i!==v.i)return [];
 return v.jobs.filter(o=>['signed','checking'].includes(o.status));
}
function pledgeNotify(s,h,kind,body,show=true){
 const p=s.pledge;p.last={at:s.t,kind,body};
 h.say(s,body,kind==='失約'?'bad':kind==='真實入帳'?'good':'news');
 if(show){s.receipts.unshift({id:'pledge:'+(++p.serial),kind:'pledge',read:false,data:p.last});s.receipts=s.receipts.slice(0,24);}
}
function pledgeQueue(s,h,k,o,t){
 h.event(s,'pledge:'+k+':'+o.i+':'+o.id,t,'pledge-'+k,{code:o.i+':'+o.id,i:o.i,job:o.id});
}
function pledgeTime(s,h,m){
 const t=s.t;h.advance(s,t+m);h.duty(s,t,s.t);
}
function pledgeClash(o,j){
 if(!o||!j)return false;
 // The jobs take 45 minutes. For both to fit, either ordering must leave a full
 // contiguous handover in each window, including the possibility of touching.
 const fits=(a,b)=>Math.max(a.at+PLEDGE_MINS,b.at)+PLEDGE_MINS<=b.deadline;
 return !fits(o,j)&&!fits(j,o);
}
function pledgeAction(s,k,v,h){
 if(!['wsPledgeJoin','wsPledgeAsk','wsPledgeMove','wsPledgeSign','wsPledgeCheck'].includes(k))return null;
 if(s.week||v?.site!=='garage')return '只在自由探索的修車廠可辦。';
 if(k==='wsPledgeJoin'){
  if(s.pledge||!pledgeEligible(s))return '須先完成第二工位的兩批驗收，只能登記一次。';
  s.pledge={epoch:s.t,serial:0,asked:-1,retimed:-1,trust:1,bad:{neighbor:0,fleet:0},pattern:null,
   ar:{},cashIn:0,cashOut:0,passed:0,failed:0,counts:{neighbor:0,fleet:0},last:null};
  pledgeNotify(s,h,'名單已登記','每五週可選擇一次見證驗收。公寓回款快，車行報價高；同窗不可能都由你完成。',false);return '';
 }
 const t=pledgeView(s,h),p=t?.p;
 if(!p||v.i!==t.i)return '這一輪名單已刷新或還沒開放。';
 if(k==='wsPledgeAsk'){
  if(p.asked===t.i||s.t+PLEDGE_TALK>=t.signBy||!h.dutyAllowed(s,PLEDGE_TALK))return '已談過，或沒有足夠時間在簽約前談。';
  pledgeTime(s,h,PLEDGE_TALK);p.asked=t.i;
  pledgeNotify(s,h,'問到備用時段',p.trust<=0?'先前你已對公寓失約。她只給原時段，可先完成一筆公寓案再重建信用。':!t.canMove?'工班在見證前才會撤出，這輪不能提早。即使信用夠也只能挑一邊。':'許雅婷願意找人提早 90 分鐘見證，前提是你還沒簽公寓案，且願意折讓 6,000。',false);return '';
 }
 if(k==='wsPledgeMove'){
  if(!t.canMove||p.asked!==t.i||p.retimed===t.i||p.trust<=0||t.jobs[0].status!=='offer'||s.t>=t.signBy)return '先談過、有公寓信用，並在簽公寓案以前才可確定改期。';
  p.retimed=t.i;
  pledgeNotify(s,h,'公寓驗收提早','公寓的 60 分鐘驗收窗提早 90 分鐘，報價少 6,000。其他案與帳期規則不變。',false);return '';
 }
 const o=t.jobs.find(j=>j.id===v.id);
 if(!o)return '找不到這個客戶。';
 if(k==='wsPledgeSign'){
  if(o.status!=='offer'||s.t>=t.signBy||!h.spend(s,o.cost))return '已簽、截止，或手上現金不足以付準備費。';
  if(p.pattern?.i!==t.i)p.pattern={i:t.i,jobs:{}};
  const signed=p.pattern.jobs[o.id]={...o,status:'signed'};
  p.cashOut+=o.cost;
  pledgeQueue(s,h,'open',signed,signed.at);
  pledgeQueue(s,h,'end',signed,signed.deadline);
  pledgeNotify(s,h,'承諾成立','已付 '+pledgeN(o.cost)+'，並承諾本人到場。沒有預收，不能看成已賺。',false);return '';
 }
 if(o.status!=='signed'||s.t<o.at||s.t+PLEDGE_MINS>o.deadline||!h.dutyAllowed(s,PLEDGE_MINS))return '需在該客戶時段內留足 45 分鐘，本人才能完成驗收。';
 const j=p.pattern.jobs[o.id];j.status='checking';pledgeTime(s,h,PLEDGE_MINS);j.status='receivable';
 p.passed++;p.counts[o.id]++;
 if(o.id==='neighbor')p.trust=Math.min(3,p.trust+1);
 p.bad[o.id]=Math.max(0,p.bad[o.id]-1);
 const code=o.i+':'+o.id;
 p.ar[code]={at:s.t+o.lag*h.DAY,id:o.id,gross:o.gross,name:o.name,cost:o.cost};
 pledgeQueue(s,h,'pay',o,p.ar[code].at);
 pledgeNotify(s,h,'驗收簽完',o.short+'已簽收，待收 '+pledgeN(o.gross)+'，'+o.lag+' 天後才可花。');
 return '';
}
function pledgeEvent(s,e,h){
 if(!e.k.startsWith('pledge-'))return false;
 const p=s.pledge;
 if(!p)return true;
 const j=p.pattern?.i===e.i?p.pattern.jobs[e.job]:null;
 if(e.k==='pledge-open'&&j?.status==='signed'&&e.at===j.at){
  pledgeNotify(s,h,'驗收時段開始',j.name+'可以驗收，必須本人操作 45 分鐘。');
 }else if(e.k==='pledge-end'&&j?.status==='signed'&&e.at===j.deadline){
  j.status='missed';p.failed++;p.bad[j.id]=Math.min(3,p.bad[j.id]+1);
  if(j.id==='neighbor')p.trust=0;
  pledgeNotify(s,h,'失約',j.short+'見證人已離開。準備費 '+pledgeN(j.cost)+' 不退、沒有收入；下輪報價降低。'+(j.id==='neighbor'?'需先恢復公寓信用才可再談時段。':''));
 }else if(e.k==='pledge-pay'&&p.ar[e.code]?.at===e.at){
  const a=p.ar[e.code];delete p.ar[e.code];h.income(s,a.gross);
  if(j?.status==='receivable')j.status='paid';
  p.cashIn+=a.gross;
  pledgeNotify(s,h,'真實入帳',a.name+'收款 '+pledgeN(a.gross)+'，扣本案準備費淨增加 '+pledgeN(a.gross-a.cost)+'。');
 }
 return true;
}
if(typeof module!=='undefined')module.exports={PLEDGE_MINS,PLEDGE_DISCOUNT,PLEDGE_CLIENTS,pledgeEligible,pledgeView,pledgeTimes,pledgeClash,pledgeAction,pledgeEvent};
