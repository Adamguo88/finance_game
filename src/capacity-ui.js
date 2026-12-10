'use strict';

let capDesk=false;
const capH=()=>({DAY,WEEK,dutyAllowed});
const capOpt=(title,hint,key,details={},ok=true,style='')=>option(title,hint,key,{site:'garage',...details},ok,style);
const capStatus=q=>({done:'已完成',miss:'失約',cancelled:'已取消'})[q.result]||'未結算';
const capAvailable=s=>!s.week&&s.growth&&(s.growth.bay==='open'||!!capCurrent(s))&&s.growth.done>=2;
const capEntry=()=>option('看三週客戶檔期','比較保證款與到場時間，不簽也可繼續接普通單。','capOpen');
function capaSchedule(a){
 const q=capCurrent(s),h=capH(),back=option('回工坊','','capBack');
 const top=workShopCard(a,'工坊的三張約',[
  '陳建宏：「我給你快收錢的價，但客人交車前只有兩小時。你晚到，後面兩台也要另外安排。」',
  '許雅婷：「社區有比較長的點交窗，預留款較小；委員會核帳慢，不會因為急著付料款就先給你錢。」',
  '不簽仍可按週接普通報價。簽後三週由這組客戶取代普通報價，不會自動做案，也不會排掉你原本的其他承諾。'
 ]);
 top.id='cap-board';
 if(!q||q.state==='closed')workshopJobActions(top,[
  option('車行｜快收但窗口短','看報價、保證款和三個驗收窗。','capJump','dealer'),
  option('社區｜窗口長但晚收','先看五天帳期與保證款。','capJump','community'),
  option('保持自由接案','不簽、不扣保證款。','capBack')
 ]);
 workShopCard(a,'往來信任與保證款',Object.keys(CAP_PLANS).map(k=>{
  const a=capQuote(s,k,h),p=CAP_PLANS[k];
  return p.nick+'信任 '+a.trust+'｜本次報價需留 '+money(a.amount)+(a.referral?'（計入戲院街合作減 1,500）':'')+'。';
 }));
 if(q){
  const z=CAP_PLANS[q.key];
  const t=workShopCard(a,z.name+'・第 '+q.round+' 期',[
   (q.state==='active'?'已簽，未來檔期已留。':q.state==='returning'?'檔期已結束；保證款還沒退。':'檔期已結束，這次實退 '+money(q.returned)+'。')+' 履約 '+q.done+'／3；失約 '+q.missed+'。',
   '已付 '+money(q.initial)+'｜現仍留在外面 '+money(q.escrow)+'｜已扣失約 '+money(q.slots.reduce((n,j)=>n+j.penalty,0))+'。退回不是收入。',
   ...(q.state==='returning'?['預計 '+moment(q.refundAt)+' 退回。原工作應收照舊。']:[])
  ]);
  t.id='cap-term';
  for(const x of q.slots){
   const pending=s.growth.ar[x.i];
   const amount=x.result==='done'?(pending?'已驗收，'+moment(pending.at)+' 才收 '+money(pending.gross)+'。':'已入帳 '+money(x.verified)+'。'):
    x.result==='miss'?'未能驗收，已扣 '+money(x.penalty)+' 保證款。':x.result==='cancelled'?'沒有執行，不產生應收。':'報價 '+money(x.gross)+'；通過驗收 '+z.delay+' 天後才付。';
   const row=workShopCard(t,'第 '+(x.n+1)+' 約｜'+x.title,[
    moment(x.from)+' 至 '+moment(x.to)+' 本人驗收；'+capStatus(x)+(x.moved?'（已改期）':'')+'。',
    amount
   ]);
   row.dataset.capSlot=String(x.n);
  }
  if(q.state==='active'){
   const s0=q.slots.find(x=>!x.result);
   if(s0?.open>s.t)workshopJobActions(t,[option('到這一約可以接案',moment(s0.open)+'；只是推進時鐘、沒有接案或購料。','wait',s0.open)]);
   if(s0&&s0.open<=s.t&&s0.to>s.t)workshopJobActions(t,[option('到這一約驗收截止',moment(s0.to)+'；未完成會照原約扣款。','wait',s0.to)]);
   const m=capMoveQuote(s,h);
   if(m)workshopJobActions(t,[capOpt('改到隔天同一時間','僅此一期一次，報價少 '+money(m.cut)+'，原料與人手照舊。','capMove',{i:m.q.i})]);
   workshopJobActions(t,[capOpt('退出剩餘檔期','須先結束進行中的班。扣一筆失約，上次應收照收。','capExit',{},!s.growth.job,'destructive')]);
  }
  if(q.state==='returning')workshopJobActions(t,[option('等保證款實退','等到 '+moment(q.refundAt)+'。途中帳單與天氣照常。','wait',q.refundAt)]);
 }
 if(!q||q.state==='closed'){
  for(const key of Object.keys(CAP_PLANS)){
   const x=capQuote(s,key,h),z=x.p;
   const box=workShopCard(a,z.name+'・第 '+x.round+' 期',[
    '預留 '+money(x.amount)+'，每個未履約的窗扣最多 '+money(z.loss)+'；兩次取消後面。完成驗收 '+z.delay+' 天後入帳。',
    ...x.slots.map(r=>'第 '+(r.n+1)+' 檔｜'+r.title+'：'+moment(r.from)+' 至 '+moment(r.to)+'，報價 '+money(r.gross)+'。')
   ]);
   box.dataset.capChoice=key;
   workshopJobActions(box,[capOpt('簽三週｜'+money(x.amount),x.why||'即時付保證款。從下週開始，現場仍要備料、等窗口、本人驗收。','capSign',{key,i:x.slots[0].i},!x.why,'primary')]);
  }
 }
 return [back];
}
function capConflictLines(s,j){
 if(j.windowOpen==null)return [];
 const preview=[];
 if(s.shop.leased&&!s.shop.damage){
  const d=Math.floor(j.windowOpen/DAY);
  for(const [k,m] of Object.entries(modes))for(const i of [d-1,d]){
   const begin=i*DAY+m.start-m.prep,end=i*DAY+m.end;
   if(qty(s,k)>0&&begin<j.deadline&&end>j.windowOpen&&end+GROW_CHECK>j.deadline)
    preview.push('若自己顧'+m.name+'到 '+hh(end)+'，會來不及留下 45 分鐘驗收。可請人、提早收攤或談改期。');
  }
 }
 for(const [k,p] of Object.entries(s.lots)){
  if(p.lease?.careAt>=j.windowOpen&&p.lease.careAt<=j.deadline&&!p.lease.careDone)
   preview.push(nameOf(k)+'同一時段點交。可親自分開處理或看原租約能否改請師傅。');
 }
 for(const x of crewRows(s))if(x.start<j.deadline&&x.end>j.windowOpen)
  preview.push('雅雯在'+x.label+'。驗收仍須本人；外包加工也不會代驗。');
 return preview;
}
function capProtectedSkip(until,pause){
 const c=capCurrent(s);
 if(!capLive(s))return '';
 const rows=c.slots.filter(q=>!q.result&&q.to<=Math.min(until,pause)&&s.t<q.to&&s.growth.job?.i!==q.i);
 if(!rows.length)return '';
 const fees=Math.min(c.escrow,Math.min(rows.length,2-c.missed)*CAP_PLANS[c.key].loss);
 return '會跳過尚未交付的「'+rows[0].title+'」'+(rows.length>1?'等 '+rows.length+' 個時段':'')+'，保證款將扣最多 '+money(fees)+'；第二次失約會取消其餘檔期。確定？';
}
