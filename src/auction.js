'use strict';

// Fictional town program. A bid reserves a place, not a ready-to-use property.
const AUCTION_DAY=49;
const AUCTION_SITES={
 low:{label:'河岸舊商辦',floor:40000,rival:44000,wait:7,move:'原使用人依本次交接條件保留到點交日；之前不能進場、收租或收買賣款。'},
 high:{label:'坡地空商辦',floor:82000,rival:88000,wait:1,move:'無占用；全付後次日可到場拿鑰匙，不用付整備款。'}
};
const AUCTION_FIT={standard:{label:'標準整備',cash:26000,days:3},fast:{label:'趕工整備',cash:36500,days:1}};
const aucNum=n=>n.toLocaleString('zh-TW');
const aucWhen=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const aucTrack=(t,k)=>t?.state===k;
const aucTime=(t,d,m,h)=>(Math.floor(t/h.DAY)+d)*h.DAY+m;
function aucAvailable(s,h){return !s.week&&s.t>=(AUCTION_DAY-1)*h.DAY;}
function aucReserve(s,k){
 const t=s.auction;
 return !!(t?.lot===k&&['bid','won','settled','vacant','fitting'].includes(t.state));
}
function aucSellHold(s,k){return (s.lots[k]?.auctionResale??0)>s.t;}
function aucRival(t,lot){
 const a=AUCTION_SITES[lot];return a.rival+([0,2000,-2000][(t.id-1)%3]??0);
}
function aucChoices(k){return [0,4000,8000,12000].map(x=>AUCTION_SITES[k].floor+x);}
function aucReadOK(s,h){
 return aucAvailable(s,h)&&['low','high'].some(k=>s.lots[k].stage==='empty')&&
  (!s.auction||['owned','missed','skipped','over','returned'].includes(s.auction.state)&&s.t>=s.auction.next);
}
function aucNotice(s,h,title,detail,target='hall',kind='news'){
 const x=s.auction;
 x.seq=(x.seq??0)+1;x.last={title,detail};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'auction:'+x.id+':'+x.seq,kind:'auction',read:false,data:{at:s.t,title,detail,target}});
 s.receipts=s.receipts.slice(0,24);
}
function aucQueue(s,h,t,k,at){h.event(s,'auction:'+t.id+':'+k,at,'auction-'+k,{round:t.id});}
function aucDeposit(n){return n/5;}
function aucBidOK(s,k,n){
 const t=s.auction;
 return !!(t?.state==='open'&&s.t<t.result&&Object.hasOwn(AUCTION_SITES,k)&&t.read[k]&&
   t.looked[k]&&s.lots[k].stage==='empty'&&aucChoices(k).includes(n)&&!s.due&&s.cash>=aucDeposit(n));
}
function aucAsset(s,k,h){
 const t=s.auction,old=s.lots[k],id=(old.revision??0)+1;
 s.lots[k]={stage:'ready',kind:'office',level:1,revision:id,damage:0,tenant:false,policy:null,auctionResale:s.t+h.WEEK*2};
 t.state='owned';t.usable=s.t;s.builds++;
 const at=s.t+h.WEEK;
 h.event(s,'estateHold:'+k+':'+id+':'+at,at,'estateHold',{target:k,token:id});
 aucNotice(s,h,'商辦已可使用','空間可走原本的出租與企業路線；'+aucWhen(s.t+h.WEEK*2,h.DAY)+' 後才可掛售。每週持有費 2,100。',k,'good');
}
function aucAction(s,key,v,h){
 if(!['aucRead','aucLook','aucBid','aucSkip','aucPay','aucKeys','aucFit'].includes(key))return null;
 if(!aucAvailable(s,h))return '自由探索到第 49 天才有店面標售。';
 const cur=s.auction;
 if(key==='aucRead'){
  if(v?.site!=='hall'||!aucReadOK(s,h))return '到公所領本輪標書；至少有一塊空地，且前輪已結束。';
  const id=(cur?.id??0)+1,result=aucTime(s.t,2,660,h),next=aucTime(s.t,21,540,h);
  const t=s.auction={id,result,next,state:'open',read:Object.fromEntries(Object.keys(AUCTION_SITES).map(k=>[k,s.lots[k].stage==='empty'])),looked:{}};
  aucQueue(s,h,t,'result',result);
  h.say(s,'領到第 '+id+' 輪店面標書；還未出價，也沒有扣款。','news');return '';
 }
 const t=cur;
 if(!t||v?.id!==t.id)return '標書已換輪次，請重看條件。';
 const k=v.lot,a=Object.hasOwn(AUCTION_SITES,k)?AUCTION_SITES[k]:null;
 if(key==='aucLook'){
  if(!a||v.site!==k||!t.read[k]||!aucTrack(t,'open')||s.lots[k].stage!=='empty'||t.looked[k]||
   s.t+30>=t.result||!h.dutyAllowed(s,30))return '請在開標前親自留 30 分鐘看場。';
  const begin=s.t;h.advance(s,s.t+30);h.duty(s,begin,s.t);
  t.looked[k]=true;h.say(s,'看過'+a.label+'；現在可回公所比價或不出價。','news');return '';
 }
 if(key==='aucSkip'){
  if(v.site!=='hall'||!aucTrack(t,'open'))return '已送件後不能撤標；未送件才可放棄。';
  t.state='skipped';h.say(s,'這輪不出價，不扣錢。不影響原有工作。','news');return '';
 }
 if(key==='aucBid'){
  if(v.site!=='hall'||!aucBidOK(s,k,v.amount))return '請到公所，先看場、核對未付帳單及保證款，且仍在收件期限。';
  const dep=aucDeposit(v.amount);
  if(!h.spend(s,dep))return '保證款不足。';
  Object.assign(t,{state:'bid',lot:k,amount:v.amount,dep,tail:v.amount-dep});
  aucNotice(s,h,'標書已送','實扣保證款 '+aucNum(dep)+'。'+aucWhen(t.result,h.DAY)+' 開標；目前沒有拿到物件。');return '';
 }
 if(v.lot!==t.lot||!a)return '請重看本輪的物件。';
 if(key==='aucPay'){
  if(v.site!=='hall'||!aucTrack(t,'won')||s.t>=t.due)return '只能在公所於繳款期限前付一次中標尾款。';
  if(!h.spend(s,t.tail))return '現金不夠。尾款須一次繳清；不會代墊或自動借款。';
  t.keyAt=aucTime(s.t,a.wait,600,h);t.state='settled';
  aucQueue(s,h,t,'keys',t.keyAt);
  aucNotice(s,h,'尾款已繳，仍等點交','已實付 '+aucNum(t.amount)+'，原保證款抵價；'+aucWhen(t.keyAt,h.DAY)+' 後要去物件現場，才可拿鑰匙。',k,'bill');return '';
 }
 if(key==='aucKeys'){
  if(v.site!==k||!aucTrack(t,'settled')||s.t<t.keyAt||!h.dutyAllowed(s,30))return '交屋日到了才可在現場留 30 分鐘拿鑰匙。';
  const begin=s.t;h.advance(s,s.t+30);h.duty(s,begin,s.t);
  if(k==='high')aucAsset(s,k,h);
  else{
   t.state='vacant';aucNotice(s,h,'已拿鑰匙，不能直接出租','原使用人已交還。要標準整備 26,000 和三天，或趕工 36,500 和一天；不會自動扣錢。',k);
  }
  return '';
 }
 if(key==='aucFit'){
  const fit=Object.hasOwn(AUCTION_FIT,v.plan)?AUCTION_FIT[v.plan]:null;
  if(v.site!==k||k!=='low'||!aucTrack(t,'vacant')||!fit||!h.dutyAllowed(s,60))return '請在已拿鑰匙的河岸屋準備一小時辦整備。';
  if(!h.spend(s,fit.cash))return '錢不夠，先保留空屋，沒有扣款。';
  t.fitPaid=fit.cash;
  const begin=s.t;h.advance(s,s.t+60);h.duty(s,begin,s.t);
  t.complete=s.t+fit.days*h.DAY;t.state='fitting';
  aucQueue(s,h,t,'fit',t.complete);
  aucNotice(s,h,'商辦整備開工','整備已實付 '+aucNum(fit.cash)+'；'+aucWhen(t.complete,h.DAY)+' 才可以使用，不會先收租。',k,'bill');return '';
 }
}
function aucEvent(s,e,h){
 const t=s.auction;if(t?.id!==e.round)return;
 if(e.k==='auction-result'){
  if(aucTrack(t,'open')){t.state='over';return;}
  if(!aucTrack(t,'bid'))return;
  t.other=aucRival(t,t.lot);
  if(t.amount<=t.other){
   t.state='outbid';t.refundAt=aucTime(s.t,1,660,h);aucQueue(s,h,t,'refund',t.refundAt);
   aucNotice(s,h,'這輪沒得標','對方出 '+aucNum(t.other)+'（同價先登記方優先）。'+aucWhen(t.refundAt,h.DAY)+' 退回 '+aucNum(t.dep)+'，還不能花這筆錢。');return;
  }
  t.state='won';t.due=aucTime(s.t,2,960,h);
  aucQueue(s,h,t,'due',t.due);
  aucQueue(s,h,t,'due-remind',t.due-h.DAY);
  aucNotice(s,h,'得標，但還沒拿到房','對方出 '+aucNum(t.other)+'。在 '+aucWhen(t.due,h.DAY)+' 前付尾款 '+aucNum(t.tail)+'，否則保證款 '+aucNum(t.dep)+' 不退。');return;
 }
 if(e.k==='auction-refund'&&aucTrack(t,'outbid')){
  h.refund(s,t.dep);t.state='returned';
  aucNotice(s,h,'標售保證款已實退','退回 '+aucNum(t.dep)+'；這是自己的錢，不是收入。','hall','good');
 }
 if(e.k==='auction-due-remind'&&aucTrack(t,'won'))aucNotice(s,h,'標售尾款剩一天','手裡現金 '+aucNum(s.cash)+'。'+aucWhen(t.due,h.DAY)+' 前需親自繳 '+aucNum(t.tail)+'；不繳將沒收保證款。');
 if(e.k==='auction-due'&&aucTrack(t,'won')){
  t.state='missed';
  aucNotice(s,h,'尾款逾期，標售解約','不再欠尾款；已付保證款 '+aucNum(t.dep)+' 沒收。不會交屋，也不會再扣一次。','hall','bad');
 }
 if(e.k==='auction-keys'&&aucTrack(t,'settled'))aucNotice(s,h,'標售可點交','到'+AUCTION_SITES[t.lot].label+'親自點交，才可拿到鑰匙。',t.lot);
 if(e.k==='auction-fit'&&aucTrack(t,'fitting'))aucAsset(s,t.lot,h);
}
if(typeof module!=='undefined')module.exports={AUCTION_DAY,AUCTION_SITES,AUCTION_FIT,aucAction,aucEvent,aucAvailable,aucReserve,aucSellHold,aucRival,aucChoices,aucBidOK,aucReadOK,aucDeposit};
