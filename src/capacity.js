'use strict';

// Predictable client terms layered on the actual shared growth workshop.
// Retainers are earmarked cash; they are not revenue on return.
const CAP_PLANS={
 dealer:{name:'陳建宏｜車行保留檔期',nick:'車行',deposit:18000,loss:6000,delay:2,move:5400,
  stages:[
   {title:'第一批交車整備台',line:'買家當天看車。陳建宏會親自到場，不接受提前驗收。',gross:89200,day:2,from:540,to:660,type:2},
   {title:'換車展用的亮燈設備',line:'這次要等車行午休結束。上午做完也得等下午本人試機。',gross:92700,day:1,from:840,to:960,type:0},
   {title:'月底盤點前交還設備',line:'檔期縮到早晨，今天要趕上月底交車。先把規格和人手排好。',gross:94100,day:2,from:510,to:630,type:2}
  ]},
 community:{name:'許雅婷｜公寓保養預留',nick:'社區',deposit:12000,loss:4000,delay:5,move:2800,
  stages:[
   {title:'第一棟公寓的排風設備',line:'要等大家下班回家才開放現勘，但比車行多留幾小時。',gross:79900,day:3,from:780,to:1140,type:1},
   {title:'第二棟公寓的公共洗衣間',line:'住戶願把公共區房門留一個下午。請按時段來，管理室不是全天有人。',gross:77600,day:3,from:660,to:1020,type:0},
   {title:'最後一棟的備用設備',line:'完成點交後還要交委員會核帳；現金沒有跟著設備一起到。',gross:83500,day:4,from:780,to:1080,type:1}
  ]}
};
const CAP_REVISITS={
 dealer:[
  {title:'外縣市車隊的隔日整備',line:'客人從外縣市來，隔日上午取車。這次現場時間更集中，沒辦法拖到午休。',gross:90600,day:1,from:540,to:630,type:2,risky:false},
  {title:'車商聯展的測試櫃',line:'聯展與舊店用的批號不同，先看料再決定；下午才有人驗。',gross:98400,day:2,from:780,to:960,type:0,risky:true},
  {title:'車行換季試駕的備件台',line:'把上次整備台做成備用，不必照上一批的用料買。試駕前留一個半小時。',gross:95800,day:3,from:510,to:600,type:2,risky:false}
 ],
 community:[
  {title:'屋委會借用的地下室設備',line:'下午停車位要開放。先查看這棟的紀錄，別把用過的零件當新規格。',gross:80400,day:2,from:720,to:960,type:1,risky:false},
  {title:'住戶自辦活動的燈具',line:'老師傅習慣的配件和這棟不同；正常是活動前的下午，時間不合要先談改期。',gross:86200,day:3,from:720,to:1080,type:0,risky:true},
  {title:'屋委會年度保全的備援箱',line:'月底委員開會才會核款，留條動線給回家的人。',gross:84900,day:4,from:840,to:1140,type:1,risky:false}
 ]
};
const CAP_COOLOFF=2;
const capMoney=n=>n.toLocaleString('zh-TW');
const capCurrent=s=>s.capacity?.term??null;
const capIdx=(s,h)=>Math.floor((s.t-s.growth.origin)/h.WEEK);
const capLive=s=>capCurrent(s)?.state==='active';
function capSlots(s,h){
 const c=capCurrent(s);
 return c?c.slots??[]:[];
}
function capQuote(s,key,h){
 const g=s.growth,p=CAP_PLANS[key];
 if(!g||!Object.hasOwn(CAP_PLANS,key))return null;
 const i=capIdx(s,h),startIdx=i+1,old=capCurrent(s),trust=s.capacity?.standing[key]??0;
 const referral=key==='community'&&(s.street?.paid??0)>=13800?1500:0;
 const amount=Math.max(6000,p.deposit-trust*1500-referral);
 const count=s.capacity?.counts?.[key]??0,tasks=count%2?CAP_REVISITS[key]:p.stages;
 const slots=tasks.map((x,n)=>{
  const i=startIdx+n,open=g.origin+i*h.WEEK,d=Math.floor(open/h.DAY)*h.DAY+x.day*h.DAY;
  return {...x,n,i,open,from:d+x.from,to:d+x.to,contractAt:d+x.from-45,moved:false,result:null,penalty:0,verified:0};
 });
 const held=typeof module!=='undefined'&&module.exports?require('./baylet.js').bayletLive(s):bayletLive(s);
 const why=held?'已讓位，須把自有工位交回再簽。':s.week||g.bay!=='open'||g.done<2?'需要自有工位已完工，並完成至少兩批。':
  old&&old.state!=='closed'?'已有合約或退款待入帳。':
  old&&i<old.nextAt?'要先讓工坊恢復兩輪自由排程。':g.job?'先完成手上的案子。':
  s.due>0?'有未付帳單時不能新扣保證款。':
  s.cash<amount?'現金不足以預留押金。':'';
 return {p,trust,amount,referral,slots,why,round:count+1};
}
function capOffer(s,i){
 const c=capCurrent(s);
 return capLive(s)&&c.slots.find(x=>x.i===i)||null;
}
function capNotice(s,h,title,detail){
 const pack=s.capacity;
 const v={at:s.t,title,detail};
 pack.last=v;h.say(s,detail,title.includes('失')?'bad':'news');
 s.receipts.unshift({id:'capacity-note:'+ ++pack.notice,kind:'capacity',read:false,data:v});
 s.receipts=s.receipts.slice(0,24);
}
function capQueue(s,h,key,at,extra={}){
 const c=capCurrent(s);
 h.event(s,'capacity:'+c.serial+':'+key+':'+at,at,'capacity-'+key,{serial:c.serial,...extra});
}
function capMoveQuote(s,h){
 const c=capCurrent(s),g=s.growth;
 if(!c||!capLive(s)||c.moved||!g)return null;
 const q=capOffer(s,capIdx(s,h));
 if(!q||q.result||s.t>=q.to||g.used===q.i&&g.job?.i!==q.i)return null;
 const to=q.to+h.DAY;
 if(to>=q.open+h.WEEK)return null;
 return {q,from:q.from+h.DAY,to,cut:CAP_PLANS[c.key].move};
}
function capAction(s,k,v,h){
 if(!['capSign','capMove','capExit'].includes(k))return null;
 if(v?.site!=='garage'||s.week||!s.growth)return '只能在工坊現場處理這張合約。';
 if(k==='capSign'){
  const x=capQuote(s,v.key,h);
  if(!x||x.why||x.slots[0].i!==v.i)return x?.why||'工位、價格或日期已變，請重新看報價。';
  if(!h.spend(s,x.amount))return '沒有扣到保證款。';
  s.capacity??={serial:0,notice:0,standing:{dealer:0,community:0},counts:{dealer:0,community:0},term:null,last:null};
  const sa=s.capacity;sa.counts[v.key]++;
  sa.term={serial:++sa.serial,key:v.key,round:x.round,initial:x.amount,escrow:x.amount,missed:0,done:0,moved:false,state:'active',refundAt:null,returned:0,nextAt:0,slots:x.slots};
  for(const q of x.slots)capQueue(s,h,'cut',q.to,{i:q.i});
  capNotice(s,h,'檔期已保留','已扣 '+capMoney(x.amount)+' 保證款，不是設備或收入。從下一輪開始連續三週取代普通報價，仍要接案與驗收。');
  return '';
 }
 if(!capLive(s))return '沒有有效的保留檔期。';
 const c=capCurrent(s);
 if(k==='capMove'){
  const x=capMoveQuote(s,h);
  if(!x||x.q.i!==v.i)return '要在期限前，且單期只可改一次。';
  const q=x.q,g=s.growth;
  s.agenda=s.agenda.filter(e=>!(e.k==='capacity-cut'&&e.serial===c.serial&&e.i===q.i)&&!(e.k==='growth-deadline'&&g.job?.i===q.i&&e.i===q.i));
  q.from=x.from;q.to=x.to;q.contractAt+=h.DAY;q.gross-=x.cut;q.moved=true;c.moved=true;
  capQueue(s,h,'cut',q.to,{i:q.i});
  if(g.job?.i===q.i){
   Object.assign(g.job,{windowOpen:q.from,deadline:q.to,offerEnd:q.contractAt,gross:q.gross});
   h.event(s,'growth:deadline:'+q.i+':'+q.to,q.to,'growth-deadline',{i:q.i});
  }
  capNotice(s,h,'已改期一天','這一批改成同時段隔日驗收，報價少 '+capMoney(x.cut)+'。沒有重新買料，下一批維持原日期。');return '';
 }
 if(s.growth.job)return '先結束進行中的整備，不能用退出刪掉工單。';
 const q=c.slots.find(q=>!q.result);
 if(q)capOutcome(s,q.i,false,h);
 if(capLive(s))capFinish(s,h,'提早退出，先扣一筆失約，下一個工作週回到自由排程。');
 return '';
}
function capFinish(s,h,detail){
 const c=capCurrent(s);
 if(!capLive(s))return;
 c.state='returning';c.refundAt=s.t+h.DAY;c.nextAt=capIdx(s,h)+CAP_COOLOFF+1;
 for(const q of c.slots)if(!q.result)q.result='cancelled';
 s.agenda=s.agenda.filter(e=>e.k!=='capacity-cut'||e.serial!==c.serial);
 capQueue(s,h,'release',c.refundAt);
 capNotice(s,h,'檔期已結算',detail+' 尚餘 '+capMoney(c.escrow)+' 保證款，一天後才退到口袋。客戶既有應收照舊。');
}
function capOutcome(s,i,ok,h){
 const c=capCurrent(s),q=capOffer(s,i);
 if(!q||q.result)return;
 const p=CAP_PLANS[c.key],r=s.capacity.standing;
 q.result=ok?'done':'miss';r[c.key]=Math.max(-2,Math.min(3,r[c.key]+(ok?1:-1)));
 if(ok){c.done++;q.verified=q.gross;}
 else{
  c.missed++;q.penalty=Math.min(c.escrow,p.loss);c.escrow-=q.penalty;s.growth.cost+=q.penalty;
  capNotice(s,h,p.nick+'檔期失約','這週沒有在約定時段完成，保證款扣 '+capMoney(q.penalty)+'，這位客戶信任降 1。');
 }
 if(c.missed>=2)capFinish(s,h,'已失約兩次，客戶取消剩餘檔期。');
 else if(c.done+c.missed>=3)capFinish(s,h,'三個檔期已結束。');
}
function capacityEvent(s,e,h){
 const c=capCurrent(s),g=s.growth;
 if(!c||e.serial!==c.serial)return;
 if(e.k==='capacity-release'){
  if(c.state!=='returning'||c.refundAt!==e.at)return;
  c.returned=c.escrow;if(c.returned)h.refund(s,c.returned);
  c.escrow=0;c.state='closed';
  capNotice(s,h,'保證款已退回','這期實退 '+capMoney(c.returned)+'，退還自己的保證款不是所得。');return;
 }
 const q=capOffer(s,e.i);
 if(!q||q.to!==e.at||q.result)return;
 if(g.job?.i===q.i&&g.job.status==='checking')return;
 if(g.used<q.i)g.used=q.i;
 capOutcome(s,q.i,false,h);
}
if(typeof module!=='undefined')module.exports={CAP_PLANS,CAP_COOLOFF,capCurrent,capIdx,capLive,capSlots,capQuote,capOffer,capMoveQuote,capAction,capOutcome,capacityEvent};
