'use strict';

// An opt-in local agreement, not an insurance benefit. It applies only when
// one actual rainfall newly damages both enrolled places.
const REC_START=780,REC_FINISH=960,REC_LODGE_AT=1200,REC_LODGE=4200,REC_DESK=25;
const REC_LABEL={low:'河岸出租屋',shop:'河岸攤位'};
const recAmount=n=>n.toLocaleString('zh-TW');
const recPlace=(s,k)=>k==='shop'?s.shop:k==='low'?s.lots.low:null;
const recEligible=s=>!s.week&&!!s.shop.leased&&s.lots.low.stage==='ready'&&!!s.lots.low.lease&&
 s.lots.low.tenant&&(s.lots.low.lease.mode==='agent'||s.lots.low.lease.careDone)&&!s.shop.damage&&!s.lots.low.damage;
function recLock(s,k){
 const c=s.recovery?.case,j=c?.jobs[k];
 return !!j&&(j.phase==='waiting'||j.phase==='booked')&&!!recPlace(s,k)?.damage;
}
function recQueued(s,k){return s.recovery?.case?.jobs[k]?.phase==='booked';}
function recActive(s){
 const c=s.recovery?.case;
 return c&&(['low','shop'].some(k=>recLock(s,k))||c.lodge==='pending')?c:null;
}
function recQuote(s,k,h){
 const c=recActive(s),j=c?.jobs[k];
 if(!j||j.phase!=='waiting')return null;
 const today=Math.floor(s.t/h.DAY)*h.DAY;
 const slot=Math.max(today+(s.t+REC_DESK<=today+REC_START?0:h.DAY),c.nextDay);
 const start=slot+REC_START,fin=slot+REC_FINISH;
 const why=c.busy?'目前的師傅還在處理第一個地方。':!h.dutyAllowed(s,REC_DESK)?'本人要留 25 分鐘聯絡及交鑰匙。':
  s.cash<j.cost?'現金差 '+recAmount(j.cost-s.cash)+'；待理賠不能先花。':'';
 return {...j,start,fin,why};
}
function recNote(s,h,kind,body,show=true){
 const r=s.recovery;
 r.last={at:s.t,kind,body};
 h.say(s,body,kind==='補貼已扣'?'bill':kind==='師傅完工'?'good':'news');
 if(show){
  s.receipts.unshift({id:'recovery:'+(++r.serial),kind:'recovery',read:false,data:r.last});
  s.receipts=s.receipts.slice(0,24);
 }
}
function recCase(s,h){
 const r=s.recovery;
 if(!r?.on||s.week||recActive(s))return;
 const rent=s.lots.low;
 if(!s.shop.leased||!rent.tenant||!rent.lease||(rent.lease.mode!=='agent'&&!rent.lease.careDone))return;
 const i=s.floods,token='storm:'+i+':';
 const damaged=Object.fromEntries(Object.keys(REC_LABEL).map(k=>[k,s.damage.find(x=>x.id===token+k)]));
 if(!damaged.low||!damaged.shop)return;
 const c=r.case={i,opened:s.t,nextDay:Math.floor(s.t/h.DAY)*h.DAY,lodgeAt:Math.floor(s.t/h.DAY)*h.DAY+REC_LODGE_AT,
  lodge:'pending',roomPay:0,roomDue:0,spent:0,finished:0,busy:null,order:[],
  jobs:Object.fromEntries(Object.keys(damaged).map(k=>[k,{k,phase:'waiting',cost:damaged[k].amount,cover:damaged[k].cover,damage:damaged[k].id}]))
 };
 h.event(s,'rec:lodge:'+i,c.lodgeAt,'rec-lodge',{i});
 recNote(s,h,'兩處同時進水','今天只能派一次工。20:00 出租屋仍不安全就按原約負擔 4,200 臨住費；理賠不能讓攤位開門。');
}
function recAction(s,k,v,h){
 if(!['recJoin','recOff','recBook'].includes(k))return null;
 if(s.week||v?.site!=='hall')return '只在自由探索到公所處理共修。';
 const r=s.recovery;
 if(k==='recJoin'){
  if(r?.on||!recEligible(s))return '須有正常的河岸攤位與出租屋（租客已入住）。';
  if(!r)s.recovery={on:true,case:null,last:null,serial:0,completed:0,spend:0,lodge:0,lodgeDue:0};
  else r.on=true;
  recNote(s,h,'已登記共修','只有這兩處同場新淹水才進共修。登記前已同意：晚上 20:00 未修復出租屋，負擔 4,200 臨住。',false);return '';
 }
 if(k==='recOff'){
  if(!r?.on||recActive(s))return '這場仍有修繕或臨住責任；結清此案才能退出。';
  r.on=false;recNote(s,h,'退出共修','未來恢復原有修繕方式，不會免除已發生的責任。',false);return '';
 }
 const c=recActive(s),j=c?.jobs[v?.k],q=recQuote(s,v?.k,h);
 if(!c||v.i!==c.i||!j||!q||q.why||!h.spend(s,j.cost))return q?.why||'這一區未待修、同一格已排過或沒有可約時段。';
 j.phase='booked';j.start=q.start;j.fin=q.fin;
 c.busy=j.k;c.nextDay=q.start-REC_START+h.DAY;c.spent+=j.cost;r.spend+=j.cost;c.order.push(j.k);
 h.event(s,'rec:done:'+c.i+':'+j.k,j.fin,'rec-done',{i:c.i,target:j.k});
 recNote(s,h,'師傅已安排',REC_LABEL[j.k]+'已先付 '+recAmount(j.cost)+'。接下來由師傅處理，完工前仍不能營業或收取受損房租。',false);
 const t=s.t;h.advance(s,t+REC_DESK);h.duty(s,t,s.t);return '';
}
function recEvent(s,e,h){
 if(!e.k.startsWith('rec-'))return false;
 const r=s.recovery,c=r?.case;
 if(!c||c.i!==e.i)return true;
 if(e.k==='rec-done'){
  const j=c.jobs[e.target],p=recPlace(s,e.target);
  if(j?.phase==='booked'&&j.fin===e.at){
   const latest=[...s.damage].reverse().find(x=>x.target===e.target);
   if(p&&p.damage===j.cost&&latest?.id===j.damage)p.damage=0;
   j.phase='done';c.busy=null;c.finished++;
   recNote(s,h,'師傅完工',REC_LABEL[j.k]+'本場工程已完工。'+(p?.damage?'另有新的損傷，仍不可用。':'現可恢復原本使用。')+(j.k==='shop'?'還需要按原營業時間開店，不會自動開始賣。':'租金仍按原租約才會結算。'));
   if(c.finished===2)r.completed++;
  }
 }else if(e.k==='rec-lodge'&&c.lodge==='pending'){
  if(!s.lots.low.damage||c.jobs.low.phase==='done'){
   c.lodge='avoided';recNote(s,h,'出租屋安全','出租屋在 20:00 前完成，不扣臨住費。');
  }else{
   const n=h.settle(s,REC_LODGE);c.roomPay=n;c.roomDue=REC_LODGE-n;c.lodge='charged';
   r.lodge+=n;r.lodgeDue+=c.roomDue;
   recNote(s,h,'補貼已扣','出租屋晚上仍不能入住，按登記條件負擔 '+recAmount(REC_LODGE)+'；實付 '+recAmount(n)+(c.roomDue?'、未付 '+recAmount(c.roomDue)+'。':'。')+'這不是保單理賠項目。');
  }
 }
 return true;
}
if(typeof module!=='undefined')module.exports={REC_LABEL,REC_LODGE,REC_DESK,recEligible,recCase,recActive,recLock,recQueued,recQuote,recAction,recEvent};
